// Cœur du pointage RFID : transforme un scan de badge en présence, calcule
// le statut, met à jour le point d'accès, diffuse en temps réel et déclenche les alertes.
import { db } from "./db/adapter.js";
import { broadcast } from "./realtime.js";
import { verifierSeuilsAbsences } from "./alertEngine.js";
import { getConfigAlertes } from "./parametres.js";

// Heure limite d'arrivée (au-delà = RETARD), configurable par l'admin système.
function estEnRetard(date, heureLimite) {
  const [h, m] = String(heureLimite || "07:45").split(":").map(Number);
  const limite = new Date(date);
  limite.setHours(h, m, 0, 0);
  return date > limite;
}

// --- Mode enrôlement : mémorise le dernier badge scanné (pour l'admin système) ---
// Une borne envoie un scan en mode "enrolement" ; l'écran d'admin le récupère.
let dernierScan = null; // { badgeUid, at }
export function enregistrerScanEnrolement(badgeUid) {
  dernierScan = { badgeUid: String(badgeUid).trim(), at: new Date().toISOString() };
  broadcast({ type: "scan_enrolement", ...dernierScan });
  return dernierScan;
}
export function getDernierScan() {
  return dernierScan;
}
export function resetDernierScan() {
  dernierScan = null;
}

// Résout un badge UID -> { type, id, nom } parmi élèves puis personnel.
export async function resoudreBadge(badgeUid) {
  const eleve = await db.get("SELECT * FROM eleves WHERE badge_uid = ?", [badgeUid]);
  if (eleve) {
    return { type: "eleve", id: String(eleve.id), nom: `${eleve.nom} ${eleve.prenom}`, classe: eleve.classe };
  }
  const pers = await db.get("SELECT * FROM personnel WHERE badge_uid = ?", [badgeUid]);
  if (pers) {
    return { type: "personnel", id: String(pers.id), nom: `${pers.nom} ${pers.prenom}` };
  }
  return null;
}

// Trouve (ou nomme) le point d'accès.
async function resoudrePoint(pointId) {
  if (pointId) {
    const p = await db.get("SELECT * FROM points_acces WHERE id = ?", [pointId]);
    if (p) return p;
  }
  // Par défaut : le premier point d'accès (entrée principale).
  return db.get("SELECT * FROM points_acces ORDER BY id LIMIT 1", []);
}

/**
 * Enregistre un pointage.
 * @param {object} scan { badgeUid, pointAccesId?, type? ('ARRIVEE'|'DEPART'), dateHeure? }
 * @returns {object} résultat { ok, refus?, presence?, alertes? }
 */
export async function enregistrerPointage(scan) {
  const badgeUid = scan.badgeUid?.trim();
  if (!badgeUid) return { ok: false, refus: "Badge manquant." };

  const personne = await resoudreBadge(badgeUid);
  if (!personne) {
    const evt = { type: "pointage_refuse", badgeUid, raison: "Badge inconnu", at: new Date().toISOString() };
    broadcast(evt);
    return { ok: false, refus: "Badge inconnu." };
  }

  const date = scan.dateHeure ? new Date(scan.dateHeure) : new Date();
  const typePointage = scan.type === "DEPART" ? "DEPART" : "ARRIVEE";
  const point = await resoudrePoint(scan.pointAccesId);

  // Statut : à l'arrivée on évalue le retard (heure limite configurable).
  const { heureLimite } = await getConfigAlertes();
  let statut = "PRESENT";
  if (typePointage === "ARRIVEE" && estEnRetard(date, heureLimite)) statut = "RETARD";

  const info = await db.run(
    `INSERT INTO presences
       (utilisateur_id, utilisateur_nom, utilisateur_type, date_heure, type, statut, point_acces_id, point_acces_nom, synchro)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1) RETURNING id`,
    [
      personne.id,
      personne.nom,
      personne.type,
      date.toISOString(),
      typePointage,
      statut,
      point ? String(point.id) : null,
      point ? point.libelle : null,
    ]
  );

  // Le passage ouvre brièvement le point d'accès (trace du dernier événement).
  if (point) {
    await db.run("UPDATE points_acces SET dernier_evenement = ? WHERE id = ?", [
      date.toISOString(),
      point.id,
    ]);
  }

  const presence = {
    id: String(info.lastInsertRowid),
    utilisateurId: personne.id,
    utilisateurNom: personne.nom,
    utilisateurType: personne.type,
    dateHeure: date.toISOString(),
    type: typePointage,
    statut,
    pointAccesId: point ? String(point.id) : null,
    pointAccesNom: point ? point.libelle : null,
    classe: personne.classe,
  };

  // Diffusion temps réel immédiate.
  broadcast({ type: "pointage", presence, at: new Date().toISOString() });

  // Déclenche le moteur d'alertes (best-effort, ne bloque pas le pointage).
  let alertes = [];
  try {
    const res = await verifierSeuilsAbsences();
    alertes = res.crees;
    if (alertes.length) {
      broadcast({ type: "alertes", crees: alertes, at: new Date().toISOString() });
    }
  } catch (err) {
    console.error(`[pointage] Moteur d'alertes : ${err.message}`);
  }

  console.log(`[pointage] ${personne.type} ${personne.nom} → ${statut} (${typePointage}) @ ${point?.libelle || "?"}`);
  return { ok: true, presence, alertes };
}

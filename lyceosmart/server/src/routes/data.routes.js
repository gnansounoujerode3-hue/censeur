// API des données métier (lecture + écriture).
// Lecture : tout utilisateur connecté ; écriture : censeur (sauf cahier de texte).
import express from "express";
import { db } from "../db/adapter.js";
import { requireAuth, requireRole } from "../auth.js";
import { envoyerAlerte } from "../notify.js";
import { verifierSeuilsAbsences, getConfigSeuils } from "../alertEngine.js";
import { buildReport, REPORT_TYPES } from "../reports/datasets.js";
import { streamReportPdf } from "../reports/pdf.js";
import { streamReportExcel } from "../reports/excel.js";
import { ah } from "./asyncHandler.js";

const router = express.Router();
router.use(requireAuth);

const censeurOnly = requireRole("censeur");
const num = (v) => Number(v) || 0;
// Seul l'admin système voit / modifie les UID de badges.
const isAdmin = (req) => req.user?.role === "admin";

// ---------- Mappers DB -> front (camelCase) ----------
const mapClasse = (r) => ({ id: String(r.id), nom: r.nom, niveau: r.niveau, effectif: r.effectif });

// Le badge_uid n'est exposé qu'à l'administrateur système (includeBadge).
const mapEleve = (r, includeBadge = false) => ({
  id: String(r.id),
  matricule: r.matricule,
  nom: r.nom,
  prenom: r.prenom,
  classe: r.classe,
  dateNaissance: r.date_naissance,
  contactParent: { telephone: r.parent_tel, email: r.parent_email, nomParent: r.parent_nom },
  badgeUid: includeBadge ? r.badge_uid : undefined,
  photo: r.photo || undefined,
});

const mapPersonnel = (r, includeBadge = false) => ({
  id: String(r.id),
  nom: r.nom,
  prenom: r.prenom,
  email: r.email,
  grade: r.grade,
  type: r.type,
  volumeHebdo: r.volume_hebdo,
  badgeUid: includeBadge ? r.badge_uid : undefined,
  matieres: r.matieres ? JSON.parse(r.matieres) : undefined,
  photo: r.photo || undefined,
});

const mapPresence = (r) => ({
  id: String(r.id),
  utilisateurId: r.utilisateur_id,
  utilisateurNom: r.utilisateur_nom,
  utilisateurType: r.utilisateur_type,
  dateHeure: r.date_heure,
  type: r.type,
  statut: r.statut,
  pointAccesId: r.point_acces_id,
  pointAccesNom: r.point_acces_nom,
  synchro: !!r.synchro,
});

const mapAlerte = (r) => ({
  id: String(r.id),
  eleveId: r.eleve_id,
  eleveNom: r.eleve_nom,
  classe: r.classe,
  message: r.message,
  canal: r.canal,
  dateEnvoi: r.date_envoi,
  accuseReception: !!r.accuse_reception,
  nombreAbsences: r.nombre_absences,
  origine: r.origine,
  statutEnvoi: r.statut_envoi,
  emailEnvoye: !!r.email_envoye,
  smsEnvoye: !!r.sms_envoye,
  detailEnvoi: r.detail_envoi || undefined,
  seuil: r.seuil ?? undefined,
});

const mapEdt = (r) => ({
  id: String(r.id),
  enseignantId: r.enseignant_id,
  enseignantNom: r.enseignant_nom,
  classeId: r.classe_id,
  classeNom: r.classe_nom,
  matiere: r.matiere,
  salle: r.salle,
  jour: r.jour,
  heureDebut: r.heure_debut,
  heureFin: r.heure_fin,
});

const mapCahier = (r) => ({
  id: String(r.id),
  enseignantId: r.enseignant_id,
  classeId: r.classe_id,
  matiere: r.matiere,
  date: r.date,
  contenu: r.contenu,
  referenceProgram: r.reference_program,
  pourcentageAvancement: r.pourcentage_avancement,
});

const mapDevoir = (r) => ({
  id: String(r.id),
  classeId: r.classe_id,
  classeNom: r.classe_nom,
  matiere: r.matiere,
  date: r.date,
  nombreCopies: r.nombre_copies,
  resultatsSaisis: !!r.resultats_saisis,
});

const mapPoint = (r) => ({
  id: String(r.id),
  libelle: r.libelle,
  etat: r.etat,
  dernierEvenement: r.dernier_evenement || undefined,
});

// ============================ CLASSES ============================
router.get("/classes", ah(async (_req, res) => {
  const rows = await db.all("SELECT * FROM classes ORDER BY nom", []);
  res.json({ data: rows.map(mapClasse) });
}));

// ============================ ÉLÈVES ============================
router.get("/eleves", ah(async (req, res) => {
  const rows = req.query.classe
    ? await db.all("SELECT * FROM eleves WHERE classe = ? ORDER BY nom", [req.query.classe])
    : await db.all("SELECT * FROM eleves ORDER BY nom", []);
  res.json({ data: rows.map((r) => mapEleve(r, isAdmin(req))) });
}));

router.get("/eleves/:id", ah(async (req, res) => {
  const r = await db.get("SELECT * FROM eleves WHERE id = ?", [req.params.id]);
  if (!r) return res.status(404).json({ error: "Élève introuvable." });
  res.json({ data: mapEleve(r, isAdmin(req)) });
}));

router.post("/eleves", censeurOnly, ah(async (req, res) => {
  const b = req.body || {};
  if (!b.matricule || !b.nom || !b.prenom || !b.classe) {
    return res.status(400).json({ error: "matricule, nom, prénom et classe sont requis." });
  }
  // Seul l'admin peut définir le badge à la création ; sinon on l'ignore.
  const badgeIn = isAdmin(req) ? (b.badgeUid ?? null) : null;
  try {
    const info = await db.run(
      `INSERT INTO eleves
        (matricule, nom, prenom, classe, date_naissance, parent_tel, parent_email, parent_nom, badge_uid, photo)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
      [
        b.matricule, b.nom, b.prenom, b.classe, b.dateNaissance ?? null,
        b.contactParent?.telephone ?? null, b.contactParent?.email ?? null,
        b.contactParent?.nomParent ?? null, badgeIn, b.photo ?? null,
      ]
    );
    const r = await db.get("SELECT * FROM eleves WHERE id = ?", [info.lastInsertRowid]);
    res.status(201).json({ data: mapEleve(r, isAdmin(req)) });
  } catch (e) {
    if (/unique/i.test(String(e.message))) return res.status(409).json({ error: "Matricule déjà utilisé." });
    throw e;
  }
}));

router.put("/eleves/:id", censeurOnly, ah(async (req, res) => {
  const r = await db.get("SELECT * FROM eleves WHERE id = ?", [req.params.id]);
  if (!r) return res.status(404).json({ error: "Élève introuvable." });
  const b = req.body || {};
  // Le censeur ne peut pas modifier le badge : on ignore le champ (null = COALESCE garde l'existant).
  const badgeIn = isAdmin(req) ? (b.badgeUid ?? null) : null;
  await db.run(
    `UPDATE eleves SET
      nom = COALESCE(?, nom), prenom = COALESCE(?, prenom), classe = COALESCE(?, classe),
      date_naissance = COALESCE(?, date_naissance), parent_tel = COALESCE(?, parent_tel),
      parent_email = COALESCE(?, parent_email), parent_nom = COALESCE(?, parent_nom),
      badge_uid = COALESCE(?, badge_uid)
      WHERE id = ?`,
    [
      b.nom ?? null, b.prenom ?? null, b.classe ?? null, b.dateNaissance ?? null,
      b.contactParent?.telephone ?? null, b.contactParent?.email ?? null,
      b.contactParent?.nomParent ?? null, badgeIn, req.params.id,
    ]
  );
  res.json({ data: mapEleve(await db.get("SELECT * FROM eleves WHERE id = ?", [req.params.id]), isAdmin(req)) });
}));

router.delete("/eleves/:id", censeurOnly, ah(async (req, res) => {
  const info = await db.run("DELETE FROM eleves WHERE id = ?", [req.params.id]);
  if (!info.changes) return res.status(404).json({ error: "Élève introuvable." });
  res.json({ ok: true });
}));

// ============================ PERSONNEL ============================
router.get("/personnel", ah(async (req, res) => {
  const rows = await db.all("SELECT * FROM personnel ORDER BY nom", []);
  res.json({ data: rows.map((r) => mapPersonnel(r, isAdmin(req))) });
}));

// Ponctualité du personnel : stats calculées à partir des présences.
router.get("/personnel/ponctualite", ah(async (_req, res) => {
  const rows = await db.all("SELECT * FROM personnel ORDER BY nom", []);
  const data = [];
  for (const r of rows) {
    const p = mapPersonnel(r);
    const presRows = await db.all(
      "SELECT statut FROM presences WHERE utilisateur_type='personnel' AND utilisateur_id = ?",
      [String(r.id)]
    );
    const retards = presRows.filter((x) => x.statut === "RETARD").length;
    const absences = presRows.filter((x) => x.statut === "ABSENT").length;
    const heuresEffectuees = Math.max(p.volumeHebdo - retards, 0);
    data.push({ ...p, heuresEffectuees, retards, absences });
  }
  res.json({ data });
}));

router.post("/personnel", censeurOnly, ah(async (req, res) => {
  const b = req.body || {};
  if (!b.nom || !b.prenom || !b.type) {
    return res.status(400).json({ error: "nom, prénom et type sont requis." });
  }
  const badgeIn = isAdmin(req) ? (b.badgeUid ?? null) : null;
  const info = await db.run(
    `INSERT INTO personnel (nom, prenom, email, grade, type, volume_hebdo, badge_uid, matieres)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    [
      b.nom, b.prenom, b.email ?? null, b.grade ?? null, b.type,
      b.volumeHebdo ?? 0, badgeIn,
      b.matieres ? JSON.stringify(b.matieres) : null,
    ]
  );
  res.status(201).json({ data: mapPersonnel(await db.get("SELECT * FROM personnel WHERE id = ?", [info.lastInsertRowid]), isAdmin(req)) });
}));

router.put("/personnel/:id", censeurOnly, ah(async (req, res) => {
  const r = await db.get("SELECT * FROM personnel WHERE id = ?", [req.params.id]);
  if (!r) return res.status(404).json({ error: "Personnel introuvable." });
  const b = req.body || {};
  const badgeIn = isAdmin(req) ? (b.badgeUid ?? null) : null;
  await db.run(
    `UPDATE personnel SET
      nom = COALESCE(?, nom), prenom = COALESCE(?, prenom), email = COALESCE(?, email),
      grade = COALESCE(?, grade), type = COALESCE(?, type), volume_hebdo = COALESCE(?, volume_hebdo),
      badge_uid = COALESCE(?, badge_uid), matieres = COALESCE(?, matieres)
      WHERE id = ?`,
    [
      b.nom ?? null, b.prenom ?? null, b.email ?? null, b.grade ?? null, b.type ?? null,
      b.volumeHebdo ?? null, badgeIn,
      b.matieres ? JSON.stringify(b.matieres) : null, req.params.id,
    ]
  );
  res.json({ data: mapPersonnel(await db.get("SELECT * FROM personnel WHERE id = ?", [req.params.id]), isAdmin(req)) });
}));

router.delete("/personnel/:id", censeurOnly, ah(async (req, res) => {
  const info = await db.run("DELETE FROM personnel WHERE id = ?", [req.params.id]);
  if (!info.changes) return res.status(404).json({ error: "Personnel introuvable." });
  res.json({ ok: true });
}));

// ============================ PRÉSENCES ============================
router.get("/presences", ah(async (req, res) => {
  const rows = req.query.type
    ? await db.all("SELECT * FROM presences WHERE utilisateur_type = ? ORDER BY date_heure DESC", [req.query.type])
    : await db.all("SELECT * FROM presences ORDER BY date_heure DESC", []);
  res.json({ data: rows.map(mapPresence) });
}));

router.post("/presences", censeurOnly, ah(async (req, res) => {
  const b = req.body || {};
  const info = await db.run(
    `INSERT INTO presences
     (utilisateur_id, utilisateur_nom, utilisateur_type, date_heure, type, statut, point_acces_id, point_acces_nom, synchro)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    [
      b.utilisateurId, b.utilisateurNom, b.utilisateurType,
      b.dateHeure ?? new Date().toISOString(), b.type ?? "ARRIVEE", b.statut ?? "PRESENT",
      b.pointAccesId ?? null, b.pointAccesNom ?? null, b.synchro === false ? 0 : 1,
    ]
  );
  res.status(201).json({ data: mapPresence(await db.get("SELECT * FROM presences WHERE id = ?", [info.lastInsertRowid])) });
}));

// ============================ ALERTES ============================
router.get("/alertes", ah(async (_req, res) => {
  const rows = await db.all("SELECT * FROM alertes ORDER BY date_envoi DESC", []);
  res.json({ data: rows.map(mapAlerte) });
}));

router.get("/alertes/config", ah(async (_req, res) => {
  res.json({ data: await getConfigSeuils() });
}));

// Création MANUELLE d'une alerte -> envoi réel immédiat (email/SMS).
router.post("/alertes", censeurOnly, ah(async (req, res) => {
  const b = req.body || {};
  if (!b.eleveNom || !b.message || !b.canal) {
    return res.status(400).json({ error: "eleveNom, message et canal sont requis." });
  }
  const info = await db.run(
    `INSERT INTO alertes
     (eleve_id, eleve_nom, classe, message, canal, date_envoi, accuse_reception, nombre_absences, origine)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'MANUELLE') RETURNING id`,
    [
      b.eleveId ?? "", b.eleveNom, b.classe ?? null, b.message, b.canal,
      b.dateEnvoi ?? new Date().toISOString(), b.accuseReception ? 1 : 0, b.nombreAbsences ?? 0,
    ]
  );
  try {
    await envoyerAlerte(info.lastInsertRowid);
  } catch (err) {
    console.error(`[alertes] Envoi échoué : ${err.message}`);
  }
  res.status(201).json({ data: mapAlerte(await db.get("SELECT * FROM alertes WHERE id = ?", [info.lastInsertRowid])) });
}));

router.post("/alertes/:id/renvoyer", censeurOnly, ah(async (req, res) => {
  const r = await db.get("SELECT * FROM alertes WHERE id = ?", [req.params.id]);
  if (!r) return res.status(404).json({ error: "Alerte introuvable." });
  await envoyerAlerte(req.params.id);
  res.json({ data: mapAlerte(await db.get("SELECT * FROM alertes WHERE id = ?", [req.params.id])) });
}));

router.post("/alertes/verifier-seuils", censeurOnly, ah(async (_req, res) => {
  const result = await verifierSeuilsAbsences();
  res.json({ data: result });
}));

router.put("/alertes/:id", censeurOnly, ah(async (req, res) => {
  const r = await db.get("SELECT * FROM alertes WHERE id = ?", [req.params.id]);
  if (!r) return res.status(404).json({ error: "Alerte introuvable." });
  const b = req.body || {};
  await db.run(
    "UPDATE alertes SET accuse_reception = COALESCE(?, accuse_reception) WHERE id = ?",
    [b.accuseReception === undefined ? null : b.accuseReception ? 1 : 0, req.params.id]
  );
  res.json({ data: mapAlerte(await db.get("SELECT * FROM alertes WHERE id = ?", [req.params.id])) });
}));

// ============================ EMPLOI DU TEMPS ============================
router.get("/emploi-temps", ah(async (req, res) => {
  const rows = req.query.enseignantId
    ? await db.all("SELECT * FROM emploi_temps WHERE enseignant_id = ?", [req.query.enseignantId])
    : await db.all("SELECT * FROM emploi_temps", []);
  res.json({ data: rows.map(mapEdt) });
}));

// ============================ CAHIERS DE TEXTE ============================
router.get("/cahiers-texte", ah(async (req, res) => {
  const rows = req.query.enseignantId
    ? await db.all("SELECT * FROM cahiers_texte WHERE enseignant_id = ? ORDER BY date DESC", [req.query.enseignantId])
    : await db.all("SELECT * FROM cahiers_texte ORDER BY date DESC", []);
  res.json({ data: rows.map(mapCahier) });
}));

router.post("/cahiers-texte", requireRole("censeur", "enseignant"), ah(async (req, res) => {
  const b = req.body || {};
  if (!b.enseignantId || !b.classeId || !b.matiere) {
    return res.status(400).json({ error: "enseignantId, classeId et matiere sont requis." });
  }
  const info = await db.run(
    `INSERT INTO cahiers_texte
     (enseignant_id, classe_id, matiere, date, contenu, reference_program, pourcentage_avancement)
     VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    [
      b.enseignantId, b.classeId, b.matiere, b.date ?? new Date().toISOString(),
      b.contenu ?? null, b.referenceProgram ?? null, b.pourcentageAvancement ?? 0,
    ]
  );
  res.status(201).json({ data: mapCahier(await db.get("SELECT * FROM cahiers_texte WHERE id = ?", [info.lastInsertRowid])) });
}));

// ============================ DEVOIRS SURVEILLÉS ============================
router.get("/devoirs-surveilles", ah(async (_req, res) => {
  const rows = await db.all("SELECT * FROM devoirs_surveilles ORDER BY date DESC", []);
  res.json({ data: rows.map(mapDevoir) });
}));

// ============================ POINTS D'ACCÈS ============================
router.get("/points-acces", ah(async (_req, res) => {
  const rows = await db.all("SELECT * FROM points_acces", []);
  res.json({ data: rows.map(mapPoint) });
}));

router.put("/points-acces/:id", censeurOnly, ah(async (req, res) => {
  const r = await db.get("SELECT * FROM points_acces WHERE id = ?", [req.params.id]);
  if (!r) return res.status(404).json({ error: "Point d'accès introuvable." });
  const etat = req.body?.etat;
  if (etat && !["OUVERT", "FERME"].includes(etat)) {
    return res.status(400).json({ error: "État invalide." });
  }
  await db.run(
    "UPDATE points_acces SET etat = COALESCE(?, etat), dernier_evenement = ? WHERE id = ?",
    [etat ?? null, new Date().toISOString(), req.params.id]
  );
  res.json({ data: mapPoint(await db.get("SELECT * FROM points_acces WHERE id = ?", [req.params.id])) });
}));

// ============================ STATISTIQUES (calculées) ============================
router.get("/stats/jour", ah(async (_req, res) => {
  const totalEleves = num((await db.get("SELECT COALESCE(SUM(effectif),0) s FROM classes", [])).s);
  const totalPersonnel = num((await db.get("SELECT COUNT(*) c FROM personnel", [])).c);

  const presEleves = await db.all("SELECT statut, COUNT(*) c FROM presences WHERE utilisateur_type='eleve' GROUP BY statut", []);
  const presPers = await db.all("SELECT statut, COUNT(*) c FROM presences WHERE utilisateur_type='personnel' GROUP BY statut", []);
  const g = (rows, s) => num(rows.find((r) => r.statut === s)?.c);

  const presentsEleves = g(presEleves, "PRESENT") + g(presEleves, "RETARD");
  const retardsEleves = g(presEleves, "RETARD");
  const presentsPersonnel = g(presPers, "PRESENT") + g(presPers, "RETARD");
  const retardsPersonnel = g(presPers, "RETARD");
  const alertesEnvoyees = num((await db.get("SELECT COUNT(*) c FROM alertes", [])).c);

  res.json({
    data: {
      presentsEleves,
      absentsEleves: Math.max(totalEleves - presentsEleves, 0),
      retardsEleves,
      totalEleves,
      presentsPersonnel,
      absentsPersonnel: Math.max(totalPersonnel - presentsPersonnel, 0),
      retardsPersonnel,
      totalPersonnel,
      alertesEnvoyees,
      tauxPresenceEleves: totalEleves ? Math.round((presentsEleves / totalEleves) * 100) : 0,
      tauxPonctualitePersonnel: presentsPersonnel
        ? Math.round(((presentsPersonnel - retardsPersonnel) / presentsPersonnel) * 100)
        : 0,
    },
  });
}));

// ============================ RAPPORTS (export PDF / Excel) ============================
router.get("/reports/:type", censeurOnly, ah(async (req, res) => {
  const { type } = req.params;
  const format = (req.query.format || "pdf").toLowerCase();

  if (!REPORT_TYPES.includes(type)) {
    return res.status(400).json({ error: "Type de rapport inconnu." });
  }

  let dataset;
  try {
    dataset = await buildReport(type, {
      classe: req.query.classe,
      dateDebut: req.query.dateDebut,
      dateFin: req.query.dateFin,
    });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const base = `lyceosmart_${type}_${stamp}`;

  try {
    if (format === "excel" || format === "xlsx") {
      await streamReportExcel(res, dataset, `${base}.xlsx`);
    } else {
      streamReportPdf(res, dataset, `${base}.pdf`);
    }
  } catch (err) {
    if (!res.headersSent) res.status(500).json({ error: err.message });
    else res.end();
  }
}));

export default router;

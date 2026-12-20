// Moteur de détection automatique sur seuil d'absences.
// Les seuils et le canal sont configurables par l'administrateur système
// (table parametres, via le module parametres.js).
import { db } from "./db/adapter.js";
import { envoyerAlerte } from "./notify.js";
import { getConfigAlertes } from "./parametres.js";

async function compterAbsences(eleve) {
  const nomComplet = `${eleve.nom} ${eleve.prenom}`;
  const row = await db.get(
    `SELECT COUNT(*) c FROM presences
       WHERE utilisateur_type = 'eleve' AND statut = 'ABSENT'
       AND (utilisateur_nom = ? OR utilisateur_id = ?)`,
    [nomComplet, String(eleve.id)]
  );
  return Number(row.c);
}

function seuilFranchi(nbAbsences, seuils) {
  let s = null;
  for (const seuil of seuils) if (nbAbsences >= seuil) s = seuil;
  return s;
}

async function alerteDejaEnvoyee(eleveId, seuil) {
  const row = await db.get(
    `SELECT 1 AS x FROM alertes WHERE origine = 'AUTO' AND eleve_id = ? AND seuil = ? LIMIT 1`,
    [String(eleveId), seuil]
  );
  return !!row;
}

function messagePourSeuil(seuil) {
  return `${seuil} absences détectées. Une régularisation est requise auprès du censorat.`;
}

// Vérifie tous les élèves et déclenche les alertes nécessaires.
export async function verifierSeuilsAbsences() {
  const { seuils, canal } = await getConfigAlertes();
  if (seuils.length === 0) return { seuils: [], crees: [] };

  const eleves = await db.all("SELECT * FROM eleves", []);
  const crees = [];

  for (const eleve of eleves) {
    const nbAbsences = await compterAbsences(eleve);
    const seuil = seuilFranchi(nbAbsences, seuils);
    if (!seuil) continue;
    if (await alerteDejaEnvoyee(eleve.id, seuil)) continue;

    const info = await db.run(
      `INSERT INTO alertes
         (eleve_id, eleve_nom, classe, message, canal, nombre_absences, origine, seuil)
         VALUES (?, ?, ?, ?, ?, ?, 'AUTO', ?) RETURNING id`,
      [
        String(eleve.id),
        `${eleve.nom} ${eleve.prenom}`,
        eleve.classe,
        messagePourSeuil(seuil),
        canal,
        nbAbsences,
        seuil,
      ]
    );

    const res = await envoyerAlerte(info.lastInsertRowid);
    crees.push({
      id: info.lastInsertRowid,
      eleve: `${eleve.nom} ${eleve.prenom}`,
      seuil,
      nombreAbsences: nbAbsences,
      ...res,
    });
  }

  return { seuils, crees };
}

// Config courante (lecture) — utilisée par l'API.
export async function getConfigSeuils() {
  const { seuils, canal } = await getConfigAlertes();
  return { seuils, canal };
}

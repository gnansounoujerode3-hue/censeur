// Insère les données métier de démonstration dans la base.
// À lancer : npm run seed:business  (idempotent : vide puis réinsère).
import "dotenv/config";
import { db } from "./db/adapter.js";
import { initDb } from "./db/init.js";

await initDb();

const nowISO = () => new Date().toISOString();
const timeISO = (h, m) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};
const daysAgoISO = (n) => new Date(Date.now() - n * 86400000).toISOString();

// --- Nettoyage (réinsertion propre) ---
const tables = [
  "presences", "alertes", "emploi_temps", "cahiers_texte", "devoirs_surveilles",
  "points_acces", "personnel", "eleves", "classes",
];
for (const t of tables) await db.run(`DELETE FROM ${t}`, []);

// Helper d'insertion en masse.
async function bulk(sql, rows) {
  for (const r of rows) await db.run(sql, r);
}

await bulk("INSERT INTO classes (nom, niveau, effectif) VALUES (?, ?, ?)", [
  ["2nde A", "Seconde", 45], ["2nde B", "Seconde", 42], ["2nde C", "Seconde", 44],
  ["1ère D", "Première", 38], ["1ère C", "Première", 40],
  ["Tle A", "Terminale", 35], ["Tle D", "Terminale", 36], ["Tle C", "Terminale", 32],
]);

await bulk(
  `INSERT INTO eleves (matricule, nom, prenom, classe, date_naissance, parent_tel, parent_email, parent_nom, badge_uid)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  [
    ["ELV-2024-001", "ADJAKOU", "Koffi", "2nde A", "2008-03-15", "+229 97 12 34 56", "parent.adjakou@email.com", "M. ADJAKOU Paul", "A1B2C3D4"],
    ["ELV-2024-002", "BANKOLE", "Amina", "2nde A", "2008-07-22", "+229 96 23 45 67", "bankole.famille@email.com", "Mme BANKOLE Marie", "B2C3D4E5"],
    ["ELV-2024-003", "DOSSOU", "Patrick", "1ère D", "2007-11-30", "+229 95 34 56 78", "dossou.p@email.com", "M. DOSSOU Jean", "C3D4E5F6"],
    ["ELV-2024-004", "HOUENOU", "Esther", "Tle D", "2006-05-18", "+229 94 45 67 89", "houenou.famille@email.com", "Mme HOUENOU Claire", "D4E5F6G7"],
    ["ELV-2024-005", "AGOSSOU", "Marc", "2nde B", "2008-09-10", "+229 97 56 78 90", "agossou.m@email.com", "M. AGOSSOU Pierre", "E5F6G7H8"],
    ["ELV-2024-006", "ZOUNON", "Félicité", "1ère C", "2007-02-28", "+229 96 67 89 01", "zounon.f@email.com", "Mme ZOUNON Adèle", "F6G7H8I9"],
  ]
);

await bulk(
  `INSERT INTO personnel (nom, prenom, email, grade, type, volume_hebdo, badge_uid, matieres)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  [
    ["AHOUANDJINOU", "Mathieu", "ahouandjinou.m@lycee.bj", "Professeur Certifié", "PROF_CERTIFIE", 18, "P1A2B3C4", JSON.stringify(["Mathématiques"])],
    ["GANGBE", "Solange", "gangbe.s@lycee.bj", "Professeur Adjoint", "PROF_ADJOINT", 20, "P2B3C4D5", JSON.stringify(["Français", "Philosophie"])],
    ["KOUDJO", "Emmanuel", "koudjo.e@lycee.bj", "Conseiller Pédagogique", "CP", 14, "P3C4D5E6", JSON.stringify(["Sciences Physiques"])],
    ["HOUNTON", "Béatrice", "hounton.b@lycee.bj", "Administratif", "ADMINISTRATIF", 47.5, "P4D5E6F7", null],
    ["DJOSSOU", "Rodrigue", "djossou.r@lycee.bj", "Professeur Certifié", "PROF_CERTIFIE", 18, "P5E6F7G8", JSON.stringify(["Anglais"])],
    ["TOGBE", "Aristide", "togbe.a@lycee.bj", "Professeur Adjoint", "PROF_ADJOINT", 20, "P6F7G8H9", JSON.stringify(["Histoire-Géographie"])],
  ]
);

await bulk("INSERT INTO points_acces (libelle, etat, dernier_evenement) VALUES (?, ?, ?)", [
  ["Entrée Principale", "OUVERT", timeISO(7, 55)],
  ["Laboratoire Sciences", "FERME", timeISO(17, 30)],
  ["Salle Informatique", "FERME", timeISO(16, 45)],
  ["Bibliothèque", "OUVERT", timeISO(8, 15)],
  ["Atelier Technique", "FERME", timeISO(18, 0)],
]);

await bulk(
  `INSERT INTO presences (utilisateur_id, utilisateur_nom, utilisateur_type, date_heure, type, statut, point_acces_id, point_acces_nom, synchro)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  [
    ["1", "ADJAKOU Koffi", "eleve", timeISO(7, 25), "ARRIVEE", "PRESENT", "1", "Entrée Principale", 1],
    ["2", "BANKOLE Amina", "eleve", timeISO(7, 42), "ARRIVEE", "RETARD", "1", "Entrée Principale", 1],
    ["1", "AHOUANDJINOU Mathieu", "personnel", timeISO(7, 20), "ARRIVEE", "PRESENT", "1", "Entrée Principale", 1],
    ["3", "DOSSOU Patrick", "eleve", timeISO(7, 30), "ARRIVEE", "PRESENT", "1", "Entrée Principale", 1],
    ["4", "HOUENOU Esther", "eleve", timeISO(7, 55), "ARRIVEE", "RETARD", "1", "Entrée Principale", 0],
    ["2", "GANGBE Solange", "personnel", timeISO(7, 35), "ARRIVEE", "PRESENT", "1", "Entrée Principale", 1],
  ]
);

await bulk(
  `INSERT INTO alertes (eleve_id, eleve_nom, classe, message, canal, date_envoi, accuse_reception, nombre_absences)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  [
    ["5", "AGOSSOU Marc", "2nde B", "3 absences consécutives non justifiées détectées", "BOTH", daysAgoISO(2), 1, 3],
    ["6", "ZOUNON Félicité", "1ère C", "6 absences dans le mois - Alerte renforcée", "BOTH", daysAgoISO(1), 0, 6],
    ["2", "BANKOLE Amina", "2nde A", "Retard répété - 4ème retard ce mois", "EMAIL", nowISO(), 0, 0],
  ]
);

await bulk(
  `INSERT INTO emploi_temps (enseignant_id, enseignant_nom, classe_id, classe_nom, matiere, salle, jour, heure_debut, heure_fin)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  [
    ["1", "AHOUANDJINOU Mathieu", "1", "2nde A", "Mathématiques", "Salle 101", "Lundi", "08:00", "10:00"],
    ["2", "GANGBE Solange", "1", "2nde A", "Français", "Salle 102", "Lundi", "10:15", "12:15"],
    ["5", "DJOSSOU Rodrigue", "1", "2nde A", "Anglais", "Salle 103", "Lundi", "15:00", "17:00"],
    ["1", "AHOUANDJINOU Mathieu", "4", "1ère D", "Mathématiques", "Salle 201", "Mardi", "08:00", "10:00"],
    ["6", "TOGBE Aristide", "4", "1ère D", "Histoire-Géo", "Salle 105", "Mardi", "10:15", "12:15"],
    ["3", "KOUDJO Emmanuel", "7", "Tle D", "Physique-Chimie", "Labo Sciences", "Mercredi", "08:00", "10:00"],
    ["1", "AHOUANDJINOU Mathieu", "7", "Tle D", "Mathématiques", "Salle 301", "Mercredi", "10:15", "12:15"],
    ["2", "GANGBE Solange", "6", "Tle A", "Philosophie", "Salle 302", "Jeudi", "08:00", "10:00"],
    ["5", "DJOSSOU Rodrigue", "2", "2nde B", "Anglais", "Salle 104", "Jeudi", "10:15", "12:15"],
    ["6", "TOGBE Aristide", "1", "2nde A", "Histoire-Géo", "Salle 101", "Vendredi", "08:00", "10:00"],
  ]
);

await bulk(
  `INSERT INTO cahiers_texte (enseignant_id, classe_id, matiere, date, contenu, reference_program, pourcentage_avancement)
   VALUES (?, ?, ?, ?, ?, ?, ?)`,
  [
    ["1", "1", "Mathématiques", daysAgoISO(1), "Introduction aux équations du second degré. Définition et forme canonique.", "Chapitre 4 - Algèbre", 35],
    ["2", "1", "Français", daysAgoISO(1), 'Étude du roman "Le vieux nègre et la médaille" de Ferdinand Oyono. Contexte historique.', "Littérature africaine", 20],
    ["3", "7", "Physique-Chimie", nowISO(), "TP: Dosage acido-basique. Manipulation et analyse des résultats.", "Chapitre 6 - Chimie", 55],
  ]
);

await bulk(
  `INSERT INTO devoirs_surveilles (classe_id, classe_nom, matiere, date, nombre_copies, resultats_saisis)
   VALUES (?, ?, ?, ?, ?, ?)`,
  [
    ["1", "2nde A", "Mathématiques", "2024-11-25", 42, 1],
    ["4", "1ère D", "Français", "2024-11-28", 38, 0],
    ["7", "Tle D", "Physique-Chimie", "2024-12-02", 0, 0],
  ]
);

console.log("✔ Données métier insérées :");
for (const t of tables) {
  const row = await db.get(`SELECT COUNT(*) c FROM ${t}`, []);
  console.log(`   ${t}: ${row.c}`);
}
process.exit(0);

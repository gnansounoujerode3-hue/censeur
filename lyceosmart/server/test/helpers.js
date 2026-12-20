// Utilitaires partagés par les tests.
// IMPORTANT : ce module doit être importé APRÈS avoir fixé les variables
// d'environnement de test (LYCEO_DB_PATH, LYCEO_TEST...).
import { db } from "../src/db/adapter.js";
import { initDb } from "../src/db/init.js";
import { hashPassword } from "../src/auth.js";

// Garantit que le schéma existe (appelé une fois en début de suite).
export async function ensureSchema() {
  await initDb();
}

const BUSINESS_TABLES = [
  "presences", "alertes", "emploi_temps", "cahiers_texte",
  "devoirs_surveilles", "points_acces", "personnel", "eleves", "classes",
  "parametres",
];
const AUTH_TABLES = ["password_resets", "refresh_tokens", "users"];

// Vide toutes les tables (ordre respectant les FK) et remet les compteurs à zéro.
export async function resetDb() {
  for (const t of [...BUSINESS_TABLES, ...AUTH_TABLES]) {
    await db.run(`DELETE FROM ${t}`, []);
  }
  // Réinitialise les compteurs pour des id déterministes entre tests.
  try {
    await db.run("DELETE FROM sqlite_sequence", []);
  } catch {
    /* table absente (Postgres) : on remet les séquences ci-dessous */
  }
}

// Crée un utilisateur et renvoie ses infos (mot de passe en clair conservé).
export async function createUser({ email, password = "Passw0rd!", role = "censeur", nom = "TEST", prenom = "User", actif = 1 }) {
  const hash = await hashPassword(password);
  const info = await db.run(
    `INSERT INTO users (email, password_hash, role, nom, prenom, actif)
     VALUES (?, ?, ?, ?, ?, ?) RETURNING id`,
    [email, hash, role, nom, prenom, actif]
  );
  return { id: info.lastInsertRowid, email, password, role, nom, prenom };
}

// Insère un jeu de données métier minimal et déterministe.
export async function seedBusiness() {
  await db.run("INSERT INTO classes (nom, niveau, effectif) VALUES ('2nde A','Seconde',30)", []);
  await db.run(
    `INSERT INTO eleves (matricule, nom, prenom, classe, parent_tel, parent_email, parent_nom, badge_uid)
     VALUES ('ELV-001','ADJAKOU','Koffi','2nde A','+229 11','p@e.bj','M. ADJAKOU','BADGE-ELV-1')`,
    []
  );
  await db.run(
    `INSERT INTO personnel (nom, prenom, email, grade, type, volume_hebdo, badge_uid, matieres)
     VALUES ('AHOUANDJINOU','Mathieu','prof@lycee.bj','Prof','PROF_CERTIFIE',18,'BADGE-PERS-1','["Maths"]')`,
    []
  );
  await db.run("INSERT INTO points_acces (libelle, etat) VALUES ('Entrée Principale','OUVERT')", []);
}

// Connexion via l'API : renvoie { accessToken, cookies }.
export async function login(request, app, email, password) {
  const res = await request(app).post("/api/auth/login").send({ email, password });
  return {
    status: res.status,
    accessToken: res.body.accessToken,
    user: res.body.user,
    cookies: res.headers["set-cookie"],
    body: res.body,
  };
}

export function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}

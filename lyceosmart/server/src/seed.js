// Crée des comptes de démonstration (un par rôle) avec mots de passe hachés.
// À lancer une fois : npm run seed
import "dotenv/config";
import { db } from "./db/adapter.js";
import { initDb } from "./db/init.js";
import { hashPassword } from "./auth.js";

await initDb();

const demoUsers = [
  { email: "admin@lyceosmart.bj", password: "Admin@2024", role: "admin", nom: "DEV", prenom: "Administrateur" },
  { email: "censeur@lycee.bj", password: "Censeur@2024", role: "censeur", nom: "HOUNSA", prenom: "Pierre" },
  { email: "enseignant@lycee.bj", password: "Prof@2024", role: "enseignant", nom: "AHOUANDJINOU", prenom: "Mathieu" },
  { email: "parent@lycee.bj", password: "Parent@2024", role: "parent", nom: "ADJAKOU", prenom: "Paul" },
];

for (const u of demoUsers) {
  const password_hash = await hashPassword(u.password);
  // ON CONFLICT compatible SQLite et PostgreSQL.
  await db.run(
    `INSERT INTO users (email, password_hash, role, nom, prenom)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (email) DO UPDATE SET
       password_hash = excluded.password_hash,
       role = excluded.role,
       nom = excluded.nom,
       prenom = excluded.prenom`,
    [u.email, password_hash, u.role, u.nom, u.prenom]
  );
  console.log(`✔ Compte prêt : ${u.email}  (mot de passe : ${u.password})`);
}

console.log("\nSeed terminé.");
process.exit(0);

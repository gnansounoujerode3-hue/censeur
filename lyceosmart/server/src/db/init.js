// Initialise le schéma de la base (idempotent). À appeler au démarrage
// du serveur et dans les scripts de seed.
import { db } from "./adapter.js";
import { initSchema } from "./schema.js";

export async function initDb() {
  await initSchema(db);
  return db;
}

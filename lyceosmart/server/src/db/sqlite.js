// Implémentation SQLite (better-sqlite3) de l'adaptateur asynchrone.
// Les appels better-sqlite3 sont synchrones : on les enveloppe dans des
// promesses résolues pour offrir la même API que le backend Postgres.
import Database from "better-sqlite3";
import { fileURLToPath } from "url";
import path from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath =
  process.env.LYCEO_DB_PATH ||
  path.join(__dirname, "..", "..", "data.sqlite");

const raw = new Database(dbPath);
if (dbPath !== ":memory:") raw.pragma("journal_mode = WAL");
raw.pragma("foreign_keys = ON");

// Détecte si une requête INSERT ... RETURNING renvoie une ligne.
function isReturning(sql) {
  return /\breturning\b/i.test(sql);
}

function makeRunner(handle) {
  return {
    dialect: "sqlite",

    async get(sql, params = []) {
      return handle.prepare(sql).get(...params);
    },

    async all(sql, params = []) {
      return handle.prepare(sql).all(...params);
    },

    async run(sql, params = []) {
      const stmt = handle.prepare(sql);
      if (isReturning(sql)) {
        // RETURNING -> on récupère la ligne (souvent { id })
        const row = stmt.get(...params);
        return { changes: 1, lastInsertRowid: row?.id, row };
      }
      const info = stmt.run(...params);
      return { changes: info.changes, lastInsertRowid: info.lastInsertRowid };
    },

    async exec(sql) {
      handle.exec(sql);
    },
  };
}

const base = makeRunner(raw);

export const db = {
  ...base,

  // Transaction synchrone (better-sqlite3) exposée en async.
  async tx(fn) {
    const txn = raw.transaction((arg) => arg); // placeholder, on gère manuellement
    // better-sqlite3 ne supporte pas les callbacks async dans .transaction(),
    // on émule une transaction via BEGIN/COMMIT explicites.
    raw.exec("BEGIN");
    try {
      const result = await fn(makeRunner(raw));
      raw.exec("COMMIT");
      return result;
    } catch (err) {
      raw.exec("ROLLBACK");
      throw err;
    }
    void txn;
  },

  // Accès brut (tests : reset autoincrement, etc.)
  _raw: raw,
};

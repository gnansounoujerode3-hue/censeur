// Implémentation basée sur le module SQLite INTÉGRÉ à Node.js (node:sqlite),
// disponible à partir de Node 22+. Aucune compilation native requise
// (contrairement à better-sqlite3) → idéal sur Windows sans Visual Studio.
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "url";
import path from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath =
  process.env.LYCEO_DB_PATH ||
  path.join(__dirname, "..", "..", "data.sqlite");

const raw = new DatabaseSync(dbPath);
raw.exec("PRAGMA foreign_keys = ON;");

function isReturning(sql) {
  return /\breturning\b/i.test(sql);
}

// node:sqlite renvoie les BigInt pour les entiers : on les normalise en Number.
function normalize(row) {
  if (!row) return row;
  const out = {};
  for (const k of Object.keys(row)) {
    const v = row[k];
    out[k] = typeof v === "bigint" ? Number(v) : v;
  }
  return out;
}

function makeRunner(handle) {
  return {
    dialect: "sqlite",

    async get(sql, params = []) {
      const stmt = handle.prepare(sql);
      return normalize(stmt.get(...params));
    },

    async all(sql, params = []) {
      const stmt = handle.prepare(sql);
      return stmt.all(...params).map(normalize);
    },

    async run(sql, params = []) {
      const stmt = handle.prepare(sql);
      if (isReturning(sql)) {
        const row = normalize(stmt.get(...params));
        return { changes: 1, lastInsertRowid: row?.id, row };
      }
      const info = stmt.run(...params);
      return {
        changes: Number(info.changes),
        lastInsertRowid: Number(info.lastInsertRowid),
      };
    },

    async exec(sql) {
      handle.exec(sql);
    },
  };
}

const base = makeRunner(raw);

export const db = {
  ...base,

  async tx(fn) {
    raw.exec("BEGIN");
    try {
      const result = await fn(makeRunner(raw));
      raw.exec("COMMIT");
      return result;
    } catch (err) {
      raw.exec("ROLLBACK");
      throw err;
    }
  },

  _raw: raw,
};

// Implémentation PostgreSQL (pg) de l'adaptateur asynchrone.
import pg from "pg";

const { Pool } = pg;

// Connexion : DATABASE_URL prioritaire, sinon variables PG* standard.
const pool = new Pool(
  process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.PGSSL === "true" ? { rejectUnauthorized: false } : undefined,
      }
    : {
        host: process.env.PGHOST || "localhost",
        port: Number(process.env.PGPORT || 5432),
        user: process.env.PGUSER || "postgres",
        password: process.env.PGPASSWORD || "postgres",
        database: process.env.PGDATABASE || "lyceosmart",
      }
);

// Convertit les placeholders "?" (style SQLite) en "$1, $2…" (style Postgres).
function convert(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

function makeRunner(executor) {
  return {
    dialect: "postgres",

    async get(sql, params = []) {
      const res = await executor.query(convert(sql), params);
      return res.rows[0];
    },

    async all(sql, params = []) {
      const res = await executor.query(convert(sql), params);
      return res.rows;
    },

    async run(sql, params = []) {
      const res = await executor.query(convert(sql), params);
      const row = res.rows[0];
      return {
        changes: res.rowCount,
        lastInsertRowid: row?.id,
        row,
      };
    },

    async exec(sql) {
      // pg accepte plusieurs instructions séparées par ";" dans une seule query.
      await executor.query(sql);
    },
  };
}

const base = makeRunner(pool);

export const db = {
  ...base,

  async tx(fn) {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const result = await fn(makeRunner(client));
      await client.query("COMMIT");
      return result;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  },

  _pool: pool,
};

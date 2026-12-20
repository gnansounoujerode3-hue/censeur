// Couche d'abstraction base de données : une API asynchrone unifiée
// (get / all / run / exec / tx) au-dessus de SQLite OU PostgreSQL.
//
// Choix du moteur via DB_CLIENT :
//   - "sqlite"   (défaut) → better-sqlite3 si installé, sinon node:sqlite
//                           (module intégré à Node 22+, aucune compilation)
//   - "postgres"           → pg (production)
//
// Convention SQL portable côté appelant :
//   - placeholders "?" (convertis en $1,$2… pour Postgres)
//   - INSERT ... RETURNING id  pour récupérer l'identifiant créé
//
// Méthodes :
//   db.get(sql, params)  -> 1 ligne (objet) ou undefined
//   db.all(sql, params)  -> tableau de lignes
//   db.run(sql, params)  -> { changes, lastInsertRowid }
//   db.exec(sql)         -> exécute un script (DDL)
//   db.tx(async (t) => …)-> transaction (t a les mêmes get/all/run)
//   db.dialect           -> "sqlite" | "postgres"
//   db.init()            -> prépare le schéma (idempotent)

const CLIENT = (process.env.DB_CLIENT || "sqlite").toLowerCase();

// Sélectionne l'implémentation SQLite disponible :
// 1) better-sqlite3 (rapide, mais nécessite une compilation native)
// 2) à défaut, node:sqlite (intégré à Node 22+, zéro compilation)
async function loadSqlite() {
  try {
    const mod = await import("./sqlite.js"); // utilise better-sqlite3
    console.log("[db] SQLite via better-sqlite3");
    return mod;
  } catch (err) {
    if (process.env.DB_DEBUG) console.warn("[db] better-sqlite3 indisponible :", err.message);
    try {
      const mod = await import("./node-sqlite.js"); // module intégré à Node
      console.log("[db] SQLite via node:sqlite (module intégré)");
      return mod;
    } catch (err2) {
      throw new Error(
        "Aucun moteur SQLite disponible. Installez better-sqlite3, " +
          "ou utilisez Node 22+ (node:sqlite), ou passez à PostgreSQL (DB_CLIENT=postgres).\n" +
          `Détails : ${err.message} | ${err2.message}`
      );
    }
  }
}

let impl;
if (CLIENT === "postgres" || CLIENT === "pg") {
  impl = await import("./postgres.js");
  console.log("[db] PostgreSQL via pg");
} else {
  impl = await loadSqlite();
}

export const db = impl.db;
export const dialect = db.dialect;

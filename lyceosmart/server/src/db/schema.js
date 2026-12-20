// Schéma complet (auth + métier) portable SQLite / PostgreSQL.
// Les différences de dialecte sont injectées via des fragments.
import { dialect } from "./adapter.js";

function fragments() {
  if (dialect === "postgres") {
    return {
      pk: "SERIAL PRIMARY KEY",
      now: "now()",
      // En Postgres on type les booléens en INTEGER pour rester compatible
      // avec le code existant (0/1). On garde donc INTEGER.
    };
  }
  return {
    pk: "INTEGER PRIMARY KEY AUTOINCREMENT",
    now: "(datetime('now'))",
  };
}

export async function initSchema(db) {
  const { pk, now } = fragments();

  // ---- Authentification ----
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            ${pk},
      email         TEXT    NOT NULL UNIQUE,
      password_hash TEXT    NOT NULL,
      role          TEXT    NOT NULL CHECK (role IN ('admin','censeur','enseignant','parent')),
      nom           TEXT    NOT NULL,
      prenom        TEXT    NOT NULL,
      actif         INTEGER NOT NULL DEFAULT 1,
      totp_secret   TEXT,
      totp_enabled  INTEGER NOT NULL DEFAULT 0,
      cree_le       TEXT    NOT NULL DEFAULT ${now}
    );
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id          ${pk},
      user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash  TEXT    NOT NULL UNIQUE,
      expire_le   TEXT    NOT NULL,
      revoque     INTEGER NOT NULL DEFAULT 0,
      cree_le     TEXT    NOT NULL DEFAULT ${now},
      user_agent  TEXT
    );
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS password_resets (
      id          ${pk},
      user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash  TEXT    NOT NULL UNIQUE,
      expire_le   TEXT    NOT NULL,
      utilise     INTEGER NOT NULL DEFAULT 0,
      cree_le     TEXT    NOT NULL DEFAULT ${now}
    );
  `);

  await db.exec(`CREATE INDEX IF NOT EXISTS idx_refresh_user ON refresh_tokens(user_id);`);
  await db.exec(`CREATE INDEX IF NOT EXISTS idx_reset_user ON password_resets(user_id);`);

  // ---- Métier ----
  await db.exec(`
    CREATE TABLE IF NOT EXISTS classes (
      id       ${pk},
      nom      TEXT NOT NULL,
      niveau   TEXT NOT NULL,
      effectif INTEGER NOT NULL DEFAULT 0
    );
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS eleves (
      id              ${pk},
      matricule       TEXT NOT NULL UNIQUE,
      nom             TEXT NOT NULL,
      prenom          TEXT NOT NULL,
      classe          TEXT NOT NULL,
      date_naissance  TEXT,
      parent_tel      TEXT,
      parent_email    TEXT,
      parent_nom      TEXT,
      badge_uid       TEXT,
      photo           TEXT,
      cree_le         TEXT NOT NULL DEFAULT ${now}
    );
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS personnel (
      id           ${pk},
      nom          TEXT NOT NULL,
      prenom       TEXT NOT NULL,
      email        TEXT,
      grade        TEXT,
      type         TEXT NOT NULL CHECK (type IN ('PROF_ADJOINT','PROF_CERTIFIE','CP','ADMINISTRATIF')),
      volume_hebdo REAL NOT NULL DEFAULT 0,
      badge_uid    TEXT,
      matieres     TEXT,
      photo        TEXT,
      cree_le      TEXT NOT NULL DEFAULT ${now}
    );
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS points_acces (
      id                ${pk},
      libelle           TEXT NOT NULL,
      etat              TEXT NOT NULL DEFAULT 'FERME' CHECK (etat IN ('OUVERT','FERME')),
      dernier_evenement TEXT
    );
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS presences (
      id                ${pk},
      utilisateur_id    TEXT NOT NULL,
      utilisateur_nom   TEXT NOT NULL,
      utilisateur_type  TEXT NOT NULL CHECK (utilisateur_type IN ('eleve','personnel')),
      date_heure        TEXT NOT NULL,
      type              TEXT NOT NULL CHECK (type IN ('ARRIVEE','DEPART')),
      statut            TEXT NOT NULL CHECK (statut IN ('PRESENT','ABSENT','RETARD')),
      point_acces_id    TEXT,
      point_acces_nom   TEXT,
      synchro           INTEGER NOT NULL DEFAULT 1
    );
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS alertes (
      id               ${pk},
      eleve_id         TEXT NOT NULL,
      eleve_nom        TEXT NOT NULL,
      classe           TEXT,
      message          TEXT NOT NULL,
      canal            TEXT NOT NULL CHECK (canal IN ('SMS','EMAIL','BOTH')),
      date_envoi       TEXT NOT NULL DEFAULT ${now},
      accuse_reception INTEGER NOT NULL DEFAULT 0,
      nombre_absences  INTEGER NOT NULL DEFAULT 0,
      origine          TEXT NOT NULL DEFAULT 'MANUELLE' CHECK (origine IN ('MANUELLE','AUTO')),
      statut_envoi     TEXT NOT NULL DEFAULT 'EN_ATTENTE' CHECK (statut_envoi IN ('EN_ATTENTE','ENVOYE','PARTIEL','ECHEC')),
      email_envoye     INTEGER NOT NULL DEFAULT 0,
      sms_envoye       INTEGER NOT NULL DEFAULT 0,
      detail_envoi     TEXT,
      seuil            INTEGER
    );
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS emploi_temps (
      id              ${pk},
      enseignant_id   TEXT NOT NULL,
      enseignant_nom  TEXT,
      classe_id       TEXT NOT NULL,
      classe_nom      TEXT,
      matiere         TEXT NOT NULL,
      salle           TEXT,
      jour            TEXT NOT NULL,
      heure_debut     TEXT NOT NULL,
      heure_fin       TEXT NOT NULL
    );
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS cahiers_texte (
      id                     ${pk},
      enseignant_id          TEXT NOT NULL,
      classe_id              TEXT NOT NULL,
      matiere                TEXT NOT NULL,
      date                   TEXT NOT NULL,
      contenu                TEXT,
      reference_program      TEXT,
      pourcentage_avancement INTEGER NOT NULL DEFAULT 0
    );
  `);

  await db.exec(`
    CREATE TABLE IF NOT EXISTS devoirs_surveilles (
      id               ${pk},
      classe_id        TEXT NOT NULL,
      classe_nom       TEXT,
      matiere          TEXT NOT NULL,
      date             TEXT NOT NULL,
      nombre_copies    INTEGER NOT NULL DEFAULT 0,
      resultats_saisis INTEGER NOT NULL DEFAULT 0
    );
  `);

  await db.exec(`CREATE INDEX IF NOT EXISTS idx_presences_type ON presences(utilisateur_type);`);
  await db.exec(`CREATE INDEX IF NOT EXISTS idx_edt_enseignant ON emploi_temps(enseignant_id);`);
  await db.exec(`CREATE INDEX IF NOT EXISTS idx_cahier_enseignant ON cahiers_texte(enseignant_id);`);

  // ---- Administration système ----
  // Paramètres globaux (clé/valeur) : seuils d'alerte, heure limite, canal…
  await db.exec(`
    CREATE TABLE IF NOT EXISTS parametres (
      cle        TEXT PRIMARY KEY,
      valeur     TEXT,
      maj_le     TEXT NOT NULL DEFAULT ${now}
    );
  `);

  // Les données biométriques ne sont plus collectées par LycéoSmart. Les bases
  // mises à niveau peuvent conserver leur ancienne table, désormais inutilisée.

  // Photos enregistrées depuis le flux de la caméra du portail.
  await db.exec(`
    CREATE TABLE IF NOT EXISTS captures (
      id          ${pk},
      camera_id   TEXT,
      libelle     TEXT,
      date_heure  TEXT NOT NULL DEFAULT ${now},
      nb_images   INTEGER NOT NULL DEFAULT 0,
      gif_path    TEXT,
      vue         INTEGER NOT NULL DEFAULT 0
    );
  `);
  await db.exec(`CREATE INDEX IF NOT EXISTS idx_captures_date ON captures(date_heure);`);

  // ---- Migrations (bases existantes) ----
  await migrerRoleAdmin(db);
}

// Autorise le rôle 'admin' sur les bases déjà créées avec l'ancien CHECK.
async function migrerRoleAdmin(db) {
  if (dialect === "postgres") {
    // On remplace la contrainte CHECK si elle n'inclut pas déjà 'admin'.
    const row = await db.get(
      `SELECT pg_get_constraintdef(c.oid) AS def
         FROM pg_constraint c
         JOIN pg_class t ON t.oid = c.conrelid
        WHERE t.relname = 'users' AND c.contype = 'c'
          AND pg_get_constraintdef(c.oid) ILIKE '%role%'
        LIMIT 1`,
      []
    );
    if (row?.def && !/admin/i.test(row.def)) {
      // Le nom de la contrainte est généralement users_role_check.
      await db.exec(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;`);
      await db.exec(
        `ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('admin','censeur','enseignant','parent'));`
      );
    }
    return;
  }

  // SQLite : un CHECK ne se modifie pas ; on teste s'il accepte 'admin'.
  // On le détecte via la définition stockée dans sqlite_master.
  const def = await db.get(
    "SELECT sql FROM sqlite_master WHERE type='table' AND name='users'",
    []
  );
  if (def?.sql && !/admin/i.test(def.sql)) {
    // Reconstruction de la table avec le nouveau CHECK (préserve les données).
    await db.exec("PRAGMA foreign_keys=OFF;");
    await db.exec("BEGIN;");
    try {
      await db.exec(`
        CREATE TABLE users_new (
          id            INTEGER PRIMARY KEY AUTOINCREMENT,
          email         TEXT    NOT NULL UNIQUE,
          password_hash TEXT    NOT NULL,
          role          TEXT    NOT NULL CHECK (role IN ('admin','censeur','enseignant','parent')),
          nom           TEXT    NOT NULL,
          prenom        TEXT    NOT NULL,
          actif         INTEGER NOT NULL DEFAULT 1,
          totp_secret   TEXT,
          totp_enabled  INTEGER NOT NULL DEFAULT 0,
          cree_le       TEXT    NOT NULL DEFAULT (datetime('now'))
        );
      `);
      await db.exec(`INSERT INTO users_new SELECT id, email, password_hash, role, nom, prenom, actif, totp_secret, totp_enabled, cree_le FROM users;`);
      await db.exec("DROP TABLE users;");
      await db.exec("ALTER TABLE users_new RENAME TO users;");
      await db.exec("COMMIT;");
      console.log("[db] Migration : rôle 'admin' autorisé (table users mise à jour).");
    } catch (err) {
      await db.exec("ROLLBACK;");
      throw err;
    } finally {
      await db.exec("PRAGMA foreign_keys=ON;");
    }
  }
}

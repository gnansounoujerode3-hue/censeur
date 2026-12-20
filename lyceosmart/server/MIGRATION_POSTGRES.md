# Migration SQLite → PostgreSQL

LycéoSmart supporte **deux moteurs de base** via une couche d'abstraction
asynchrone. On bascule de l'un à l'autre par une simple variable d'environnement,
sans toucher au code métier.

## Architecture

```
Code métier (routes, pointage, alertes, rapports…)
        │  db.get() / db.all() / db.run() / db.exec() / db.tx()   (API async unifiée)
        ▼
   src/db/adapter.js   ── choisit le backend selon DB_CLIENT
     ├── src/db/sqlite.js     (better-sqlite3, dev / tests)
     └── src/db/postgres.js   (pg + pool, production)
   src/db/schema.js    ── schéma portable (fragments adaptés au dialecte)
   src/db/init.js      ── initialise le schéma (idempotent)
```

Conventions SQL portables côté appelant :
- placeholders `?` (convertis en `$1, $2…` pour Postgres) ;
- `INSERT … RETURNING id` pour récupérer l'identifiant créé
  (`info.lastInsertRowid`).

## Choisir le moteur

`server/.env` :

### SQLite (par défaut — développement / tests)
```env
DB_CLIENT=sqlite
# Optionnel : chemin du fichier (LYCEO_DB_PATH). Défaut : server/data.sqlite
```

### PostgreSQL (production)
```env
DB_CLIENT=postgres
DATABASE_URL=postgresql://user:password@host:5432/lyceosmart
# OU variables séparées :
# PGHOST=localhost
# PGPORT=5432
# PGUSER=postgres
# PGPASSWORD=postgres
# PGDATABASE=lyceosmart
# PGSSL=true   # pour un hébergeur managé (Neon, Supabase, RDS…)
```

## Mettre en route PostgreSQL

```bash
# 1. Créer la base
createdb lyceosmart

# 2. Configurer .env (DB_CLIENT=postgres + DATABASE_URL)

# 3. Initialiser le schéma + données de démo
cd server
npm run seed:all     # crée les tables (idempotent) puis insère les données

# 4. Démarrer
npm start
```

Au démarrage, le serveur affiche le moteur actif : `[db] Moteur : postgres`.

## Notes techniques
- Le schéma est **idempotent** (`CREATE TABLE IF NOT EXISTS`), rejouable sans risque.
- Différences de dialecte gérées automatiquement : `SERIAL`/`AUTOINCREMENT`,
  `now()`/`datetime('now')`, placeholders, `RETURNING`.
- Les comptes (`COUNT`, `SUM`) renvoyés en texte par `pg` sont normalisés en nombres.
- `ON CONFLICT (email) DO UPDATE` fonctionne sur les deux moteurs (seed des comptes).
- Les tests tournent sur SQLite (rapides, isolés) ; la CI vérifie en plus que le
  schéma + seed s'appliquent sur un vrai PostgreSQL.

## Validation effectuée
- ✅ 35 tests backend au vert sur SQLite via l'adaptateur async.
- ✅ Smoke test complet sur **PostgreSQL 17** : login, CRUD, contrainte unique (409),
  pointage RFID + calcul de statut, moteur d'alertes, statistiques, export PDF.

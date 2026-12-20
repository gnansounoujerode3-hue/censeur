# Tests automatisés — LycéoSmart

## Lancer les tests

### Backend (`server/`)
```bash
cd server
npm test            # exécute toute la suite (node:test)
npm run test:watch  # mode surveillance
```
- Runner : **`node:test`** natif (Node 20), zéro framework lourd.
- Isolation : chaque exécution utilise une base SQLite **temporaire** (`LYCEO_DB_PATH`),
  jamais `data.sqlite`. Les envois email/SMS sont **désactivés** en test (`LYCEO_TEST=1`).
- Préchargé via `test/setup.js` (variables d'environnement de test).

### Frontend (`/`)
```bash
npm test            # Vitest (jsdom)
npm run test:watch
```

## Couverture

### Backend (35 tests)
| Fichier | Domaine |
|---|---|
| `auth.unit.test.js` | Hachage mot de passe, JWT access/refresh, hashToken |
| `pointage.test.js` | Résolution badge, statut PRESENT/RETARD, refus, persistance |
| `alertEngine.test.js` | Seuils d'absences, création, idempotence, seuil supérieur |
| `reports.test.js` | Jeux de données des 4 rapports, calcul du taux, filtres |
| `api.integration.test.js` | HTTP bout-en-bout : auth, RBAC (403/401), CRUD, doublon 409, pointage, export PDF |

### Frontend (10 tests)
| Fichier | Domaine |
|---|---|
| `utils/cn.test.ts` | Fusion de classes Tailwind |
| `lib/data.test.ts` | Construction URL/nom de fichier des exports |
| `components/ui/Modal.test.tsx` | Rendu conditionnel + fermeture |

## Intégration continue
`.github/workflows/ci.yml` exécute, à chaque push/PR :
- backend : `npm test`
- frontend : `tsc --noEmit`, `npm test`, `npm run build`

## Bonnes pratiques pour ajouter un test
- Backend : importer `db.js` **après** le préchargement de `test/setup.js`
  (les modules de test font des imports dynamiques dans `before()`).
- Utiliser `resetDb()` + `seedBusiness()` dans `beforeEach` pour un état propre.

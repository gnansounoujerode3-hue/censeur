# Déploiement en production — LycéoSmart

Stack conteneurisée complète : **PostgreSQL + API + Frontend + reverse proxy
Caddy (HTTPS auto) + monitoring Prometheus/Grafana**. L’API inclut FFmpeg pour
relayer le flux RTSP de la caméra TP-Link TL-IPC633-A4 au portail.

## Architecture

```
                 Internet (HTTPS 443)
                        │
                  ┌─────▼─────┐   certificats Let's Encrypt automatiques
                  │   Caddy   │   (reverse proxy + TLS)
                  └─────┬─────┘
        /api /ws /healthz │ tout le reste
            ┌────────────┼────────────┐
            ▼                          ▼
      ┌──────────┐               ┌───────────┐
      │ backend  │──────────────▶│ frontend  │ (nginx, SPA)
      │ (API)    │   PostgreSQL  └───────────┘
      └────┬─────┘
           ▼
      ┌──────────┐      ┌────────────┐   ┌─────────┐
      │ Postgres │      │ Prometheus │──▶│ Grafana │
      └──────────┘      └────────────┘   └─────────┘
```

Tous les services communiquent sur un réseau Docker interne ; **seuls Caddy
(80/443) et Grafana (3000) sont exposés**. L'API et la base ne sont pas
accessibles directement depuis l'extérieur.

## Prérequis
- Docker + Docker Compose v2
- Un serveur avec un domaine pointant dessus (pour le HTTPS public)
- Ports 80 et 443 ouverts

## Mise en route

```bash
# 1. Configurer les variables
cp .env.deploy.example .env.deploy
nano .env.deploy   # domaine, secrets JWT, mot de passe DB, etc.

# 2. Générer les secrets JWT
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"  # JWT_ACCESS_SECRET
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"  # JWT_REFRESH_SECRET

# 3. Démarrer toute la stack
docker compose --env-file .env.deploy up -d --build

# 4. Créer les comptes + données de démo (première fois)
docker compose exec backend npm run seed:all
```

L'application est accessible sur `https://VOTRE_DOMAINE`.
Caddy obtient et renouvelle le certificat TLS automatiquement.

## Variables importantes (`.env.deploy`)
| Variable | Rôle |
|---|---|
| `DOMAIN` | Domaine public (ou `localhost` en local) |
| `ACME_EMAIL` | Email Let's Encrypt |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | **Obligatoires**, aléatoires |
| `PGPASSWORD` | Mot de passe PostgreSQL |
| `DEVICE_API_KEY` | Clé d'authentification des bornes |
| `SMTP_*`, `TWILIO_*`, `MQTT_URL` | Email/SMS/MQTT (optionnels) |
| `TP_LINK_CAMERA_RTSP_URL` | URL privée du flux caméra du portail (optionnelle) |
| `GRAFANA_PASSWORD` | Mot de passe admin Grafana |

> `COOKIE_SECURE=true` est forcé en production (cookies envoyés uniquement en HTTPS).

## Caméra du portail

Pour afficher la caméra dans LycéoSmart, le conteneur backend doit pouvoir joindre
la TP-Link sur le réseau de l’établissement. Configurez `TP_LINK_CAMERA_RTSP_URL`
dans `.env.deploy` ; le binaire FFmpeg est installé dans l’image du backend. Les
photos sauvegardées sont conservées dans le volume Docker `media_data`.

Le chemin RTSP exact doit être confirmé dans les réglages de la caméra. Ne mettez
jamais les identifiants caméra dans le frontend ou dans Git. La capture depuis
l’interface est manuelle pour le moment ; la capture automatique sur événement
nécessite une validation sur l’équipement réel.

## Sondes de santé
- `GET /healthz` — liveness (le process répond)
- `GET /readyz` — readiness (la base répond) → utilisé par l'orchestrateur
- `GET /metrics` — métriques Prometheus

Chaque conteneur a un `HEALTHCHECK` Docker ; `backend` attend que `db` soit
*healthy* avant de démarrer.

## Monitoring
- **Prometheus** scrape l'API (`backend:4000/metrics`) toutes les 15 s.
- **Grafana** : `http://VOTRE_SERVEUR:3000` (admin / `GRAFANA_PASSWORD`).
  Source de données et tableau de bord « Vue d'ensemble » provisionnés
  automatiquement (req/s, statuts HTTP, mémoire, uptime).

> En production, restreindre l'accès à Grafana (firewall, VPN, ou le passer
> derrière Caddy avec authentification).

## Exploitation courante
```bash
docker compose ps                      # état des services
docker compose logs -f backend         # logs de l'API
docker compose --env-file .env.deploy up -d --build backend   # redéployer l'API
docker compose down                    # tout arrêter (volumes conservés)
```

## Sauvegarde de la base
```bash
docker compose exec db pg_dump -U "$PGUSER" "$PGDATABASE" > backup_$(date +%F).sql
# Restauration :
cat backup.sql | docker compose exec -T db psql -U "$PGUSER" -d "$PGDATABASE"
```

## Sécurité (production)
- [x] HTTPS automatique + HSTS (Caddy)
- [x] Cookies `Secure` + `httpOnly`
- [x] Conteneurs en utilisateur non-root (backend)
- [x] Base et API non exposées publiquement
- [x] En-têtes de sécurité (nosniff, frame-options, referrer-policy)
- [ ] À faire selon le contexte : sauvegardes automatisées, WAF, limites de débit,
      restriction d'accès Grafana, rotation des secrets.
```

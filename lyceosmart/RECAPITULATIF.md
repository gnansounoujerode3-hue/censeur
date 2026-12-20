# LycéoSmart — Récapitulatif du projet

LycéoSmart est une plateforme web de gestion scolaire pour les lycées béninois. L’architecture actuelle associe **pointage RFID en classe** et **surveillance du portail par caméra TP-Link TL-IPC633-A4**. Les empreintes digitales et l’ESP32-CAM sont abandonnés.

## Architecture

```text
Borne RFID en classe ──HTTP / MQTT──▶ Backend Express ──▶ Présences / alertes / temps réel
                                                  └────▶ Frontend React

TP-Link TL-IPC633-A4 ──RTSP──▶ Backend + FFmpeg ──▶ Espace Surveillance LycéoSmart
```

La caméra se connecte au backend, qui relaie le flux à la page Surveillance. L’utilisateur peut enregistrer une image fixe depuis la plateforme. La prise automatique de photos à chaque passage devra être raccordée et testée avec le mécanisme d’événement/mouvement du modèle.

## Fonctionnalités

### Censeur
Tableau de bord · élèves et personnel · présences RFID · emplois du temps · alertes · rapports PDF/Excel · points d’accès · surveillance du portail · comptes et paramètres.

### Enseignant
Cours du jour · classes · cahier de texte · emploi du temps.

### Parent
Suivi de l’enfant · présences · alertes reçues.

## Stack technique

- **Frontend :** React, TypeScript, Vite, Tailwind.
- **Backend :** Node.js / Express, authentification JWT, WebSocket, MQTT facultatif.
- **Base :** SQLite en développement ou PostgreSQL en production.
- **Surveillance :** flux RTSP, FFmpeg installé côté serveur, historique persistant.
- **Déploiement :** Docker Compose, Caddy/HTTPS, Prometheus et Grafana.

## Configuration caméra

Configurer `TP_LINK_CAMERA_RTSP_URL` dans l’environnement privé du backend et installer FFmpeg. Le flux RTSP doit être accessible depuis la machine qui exécute l’API. Ne jamais exposer les identifiants caméra dans le frontend ni les committer.

## Démarrage

Les instructions complètes sont dans [`DEMARRAGE.md`](DEMARRAGE.md). Les protocoles de pointage RFID sont décrits dans [`firmware/README.md`](firmware/README.md), et le déploiement Docker dans [`DEPLOIEMENT.md`](DEPLOIEMENT.md).

## Données biométriques héritées

La version actuelle n’enregistre ni ne consulte de données d’empreintes et n’expose plus d’API biométrique. Une base déjà utilisée peut cependant contenir l’ancienne table ; elle n’est pas exploitée par la nouvelle version. Sauvegarder la base avant toute suppression manuelle.

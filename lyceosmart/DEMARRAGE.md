# Démarrer LycéoSmart

## Prérequis

- Node.js 20 ou plus récent.
- FFmpeg uniquement si vous voulez afficher la caméra dans l’interface.
- Pour le direct caméra : serveur capable de joindre la TP-Link TL-IPC633-A4 sur le réseau et URL RTSP configurée.

## Installation locale

Depuis le dossier `lyceosmart/` :

```bash
# Terminal 1 — API et base locale
cd server
npm install
cp .env.example .env
# Compléter TP_LINK_CAMERA_RTSP_URL si la caméra est accessible.
npm run seed:all
npm start # API sur le port 4100 par défaut
```

Dans un second terminal, depuis `lyceosmart/` :

```bash
npm install
cp .env.example .env
npm run dev -- --host 0.0.0.0
```

Ouvrez l’application sur `http://localhost:4000`. Le proxy Vite transmet `/api` et `/ws` au backend sur le port 4100. Ne renseignez pas l’URL RTSP côté frontend.

## Accès de démonstration

Les identifiants et comptes sont ceux définis dans `server/src/seed.js`. Changez tous les mots de passe de démonstration avant de déployer.

## Tester le pointage sans matériel

```bash
cd server
npm run simulateur
```

Les scans RFID simulés apparaissent dans l’application. L’espace Surveillance est réservé au censeur et à l’administrateur. Sans `TP_LINK_CAMERA_RTSP_URL`, il affiche les instructions de configuration ; avec le flux actif, il montre le direct et permet d’enregistrer une image dans l’historique.

## Caméra

Dans `server/.env`, définissez côté backend :

```env
TP_LINK_CAMERA_RTSP_URL=rtsp://utilisateur:mot_de_passe@ADRESSE_IP/chemin_du_flux
FFMPEG_PATH=ffmpeg
MEDIA_DIR=./media
```

L’URL n’est qu’un exemple de format : vérifiez le chemin RTSP dans la configuration réelle de la caméra. Gardez le compte caméra dédié, les identifiants hors de Git et le serveur sur un réseau autorisé à joindre l’appareil.

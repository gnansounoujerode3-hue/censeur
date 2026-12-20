# LycéoSmart

LycéoSmart est une plateforme de gestion des présences et de suivi scolaire pour les lycées béninois.

## Architecture actuelle

- **Classes :** lecteurs RFID pour pointer les élèves et le personnel.
- **Portail :** caméra réseau TP-Link **TL-IPC633-A4**. LycéoSmart relaie son flux RTSP dans l’espace de surveillance et permet d’enregistrer des photos dans un historique.
- **Pas d’empreinte digitale ni d’ESP32-CAM** dans l’architecture actuelle.
- Espaces censeur, enseignant et parent, alertes, rapports et suivi des présences.

Le code de l’application est dans [`lyceosmart/`](lyceosmart/). La configuration et le démarrage sont décrits dans [`lyceosmart/DEMARRAGE.md`](lyceosmart/DEMARRAGE.md). La documentation fonctionnelle et matérielle se trouve dans [`docs/DOCUMENTATION_PROJET.md`](docs/DOCUMENTATION_PROJET.md).

## Surveillance caméra

Pour afficher le direct, le serveur doit pouvoir joindre la caméra sur le réseau et avoir FFmpeg installé. Configurez `TP_LINK_CAMERA_RTSP_URL` dans l’environnement du **backend seulement**. Ne mettez pas l’adresse ni les identifiants de la caméra dans le frontend ou dans Git.

La version actuelle prend en charge le direct RTSP et l’enregistrement manuel d’une image depuis la plateforme. La capture automatique à chaque entrée nécessite encore la configuration et la validation du mécanisme d’événement/mouvement de la caméra.

> L’archive ZIP présente dans le dépôt est la copie d’origine, antérieure aux changements d’architecture. Utilisez les sources extraites dans `lyceosmart/` comme version de travail.

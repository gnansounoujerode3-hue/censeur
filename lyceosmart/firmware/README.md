# Matériel actif — pointage RFID en classe

LycéoSmart utilise des lecteurs **RFID** pour enregistrer les passages en classe. Il n'y a plus de capteur d'empreintes. La surveillance du portail utilise une caméra réseau **TP-Link TL-IPC633-A4**, reliée directement au serveur ; aucun module ESP32-CAM n'est prévu.

## Architecture

```text
Lecteur RFID / borne ESP32 en classe ──HTTP ou MQTT──▶ API LycéoSmart
                                                        ├─ présence / retard
                                                        ├─ alertes aux parents
                                                        └─ tableau de bord en temps réel

Caméra TP-Link au portail ──RTSP──▶ FFmpeg sur le serveur ──▶ espace Surveillance
```

## Lecteurs de classe

Le firmware de référence RFID est `02_pointage_wifi.ino` (envoi HTTP par Wi-Fi). Le fichier `borne_esp32.ino` est également un exemple RFID uniquement. Configurez l'adresse du serveur, le point d'accès et la clé d'appareil avant le téléversement.

Le pointage peut aussi passer par MQTT (`lyceosmart/pointage`) ou être testé avec le simulateur :

```bash
cd server
npm run simulateur
```

Exemple de données envoyées :

```json
{ "badgeUid": "A1B2C3D4", "pointAccesId": "1", "type": "ARRIVEE" }
```

## Caméra du portail

Le serveur doit être sur le même réseau que la caméra (ou disposer d'un accès réseau sécurisé), avec FFmpeg installé et une URL RTSP configurée dans `server/.env` sous `TP_LINK_CAMERA_RTSP_URL`. Le flux est relayé par le backend ; les identifiants de la caméra ne sont jamais transmis au navigateur.

La plateforme affiche le direct et permet d'enregistrer une photo dans l'historique. La détection automatique de chaque passage nécessite encore l'activation/configuration des événements de mouvement compatibles avec la caméra.

## Anciennes esquisses

Les fichiers `03_*` à `12_*` qui portent explicitement les mentions **empreinte**, **biométrie** ou **ESP32-CAM** sont des prototypes historiques. Ils ne font pas partie de l'installation actuelle et ne doivent pas être téléversés pour ce système.

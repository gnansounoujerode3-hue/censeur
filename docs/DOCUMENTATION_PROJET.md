# LycéoSmart — Documentation actualisée

**Version de l’architecture :** pointage RFID en classe et caméra réseau TP-Link au portail. Les empreintes digitales et l’ESP32-CAM ne font plus partie du système.

## 1. Présentation

LycéoSmart est une plateforme web de gestion du censorat pour les lycées béninois. Elle centralise les élèves, le personnel, les présences, les alertes aux parents, les emplois du temps et les rapports. L’interface de surveillance de LycéoSmart remplace l’application de consultation de la caméra pour les usages prévus par le projet.

### Architecture retenue

```text
Lecteurs RFID dans les classes ──HTTP / MQTT──▶ API LycéoSmart
                                                    ├─ suivi des présences en temps réel
                                                    ├─ alertes et rapports
                                                    └─ espaces Censeur / Enseignant / Parent

Caméra TP-Link TL-IPC633-A4 au portail ──RTSP──▶ FFmpeg (backend)
                                                    └─ direct et historique dans LycéoSmart
```

- **Dans les classes :** lecture du badge RFID, puis transmission de l’UID à l’API.
- **Au portail :** caméra IP TP-Link **TL-IPC633-A4**, reliée au serveur par le flux réseau de la caméra. Le flux vidéo est relayé par le backend, puis affiché dans la page Surveillance.
- **Empreintes digitales :** non utilisées.
- **ESP32-CAM :** non utilisé.

## 2. Matériel

### 2.1 Borne de pointage RFID en classe

![Lecteur RC522](images/rc522.jpg)

Une borne peut utiliser un ESP32 et un lecteur RC522. Le badge RFID identifie la personne ; le serveur enregistre le pointage et calcule le statut (présent ou en retard).

| RC522 | ESP32 |
|---|---|
| SDA (SS) | GPIO 5 |
| SCK | GPIO 18 |
| MOSI | GPIO 23 |
| MISO | GPIO 19 |
| RST | GPIO 22 |
| 3.3V | 3V3 |
| GND | GND |

Le RC522 doit être alimenté en **3,3 V**. Chaque élève ou membre du personnel possède un badge dont l’UID est enregistré dans LycéoSmart.

![Carte ESP32](images/esp32.png)

La borne transmet le pointage au serveur par HTTP ou MQTT. Les firmwares RFID de référence sont documentés dans [`lyceosmart/firmware/README.md`](../lyceosmart/firmware/README.md).

### 2.2 Caméra de surveillance du portail

- **Modèle communiqué : TP-Link TL-IPC633-A4.**
- La caméra surveille le portail et fournit le flux vidéo au serveur.
- Le serveur et la caméra doivent être sur le même réseau local, ou reliés par une liaison réseau privée correctement sécurisée.
- Le backend utilise **FFmpeg** pour convertir le flux réseau en images consultables dans le navigateur.
- L’URL RTSP, le nom d’utilisateur et le mot de passe sont des secrets du backend ; ils ne doivent jamais être inclus dans le frontend, les captures d’écran, le dépôt Git ou les messages.

Le chemin exact du flux RTSP doit être vérifié dans la configuration du modèle et du firmware installés. Le navigateur ne se connecte pas directement à la caméra.

## 3. Fonctionnement de la plateforme

### 3.1 Pointage RFID en classe

1. L’élève ou l’employé présente son badge au lecteur de la classe.
2. Le lecteur transmet l’UID au backend par HTTP ou MQTT.
3. Le serveur associe l’UID à la personne et crée une présence.
4. Une arrivée après l’heure limite définie dans les paramètres est marquée **RETARD**.
5. Le pointage est diffusé en temps réel sur les tableaux de bord et peut déclencher les alertes configurées.

### 3.2 Surveillance du portail

1. Le backend se connecte au flux RTSP de la TP-Link TL-IPC633-A4.
2. Le backend FFmpeg relaie le flux dans la page **Surveillance** accessible au personnel autorisé.
3. Depuis la plateforme, un utilisateur autorisé peut enregistrer une image fixe dans l’historique et consulter ou supprimer les images enregistrées.

La capture automatique d’une photo pour **chaque personne qui entre** n’est pas encore garantie par la version actuelle : elle nécessite que le mode d’événement/mouvement de la caméra soit accessible et puisse être relié au backend. Cette intégration devra être testée sur le réseau et le firmware réels avant d’être considérée comme opérationnelle.

### 3.3 Rôles

- **Censeur :** tableau de bord, élèves, personnel, présences, emplois du temps, alertes, rapports, points d’accès et surveillance du portail.
- **Enseignant :** cours, classes, cahier de texte et emploi du temps.
- **Parent :** suivi de l’enfant, présences et alertes reçues.

## 4. Configuration du flux caméra

1. Activer/configurer le flux RTSP dans les réglages de la caméra et créer un compte caméra dédié, avec les droits minimum nécessaires.
2. Vérifier que le serveur peut joindre l’adresse IP de la caméra et que FFmpeg est installé.
3. Dans l’environnement du serveur, définir :

```env
TP_LINK_CAMERA_RTSP_URL=rtsp://utilisateur:mot_de_passe@ADRESSE_IP/chemin_du_flux
FFMPEG_PATH=ffmpeg
MEDIA_DIR=./media
```

Le chemin RTSP ci-dessus est un **exemple de format**, pas une URL confirmée pour ce modèle. Ne partagez pas le mot de passe de la caméra dans le dépôt ou dans une conversation.

Avec Docker Compose, configurez `TP_LINK_CAMERA_RTSP_URL` dans le fichier d’environnement de déploiement et conservez le volume `media_data` afin de préserver l’historique.

## 5. Logiciels

| Élément | Rôle |
|---|---|
| Frontend React / Vite | Interface Censeur, Enseignant, Parent et surveillance |
| Backend Node.js / Express | Authentification, API, logique de présence et relais caméra |
| SQLite / PostgreSQL | Données de l’établissement |
| FFmpeg | Relais RTSP vers l’interface web |
| Lecteurs RFID | Pointage dans les classes |
| Caméra TP-Link TL-IPC633-A4 | Surveillance du portail |

## 6. Confidentialité et sécurité

- Limiter la surveillance aux personnes habilitées et protéger les comptes par authentification.
- Garder les secrets caméra uniquement dans l’environnement privé du serveur.
- Définir une durée de conservation appropriée pour les photos et contrôler les suppressions.
- Informer les personnes concernées de la présence de la caméra et appliquer les règles locales de protection des données.
- Les anciennes bases peuvent encore contenir une table biométrique héritée ; la nouvelle version n’y enregistre aucune donnée et n’expose plus d’API biométrique. Sauvegarder la base avant toute opération de nettoyage.

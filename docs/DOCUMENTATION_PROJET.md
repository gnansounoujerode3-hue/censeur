# LycéoSmart — Documentation du projet (matériel et fonctionnement)

Système intelligent de gestion et de sécurisation du censorat pour les lycées béninois :
pointage **biométrique et RFID**, suivi des présences **en temps réel**, **surveillance
caméra** des passages pendant les cours et **alertes automatiques** (email ou SMS) aux parents.

> Remarque : l'archive du projet ne contenait aucune image. Les photos ci-dessous sont
> des photos d'illustration des composants utilisés (trouvées sur le web). Le schéma
> d'architecture a été généré par IA à partir du code.

![Architecture](images/architecture.png)

---

## 1. Les équipements

### 1.1 ESP32 DevKit : le cerveau de la borne
![ESP32](images/esp32.png)

- Microcontrôleur double cœur à 240 MHz, avec **Wi-Fi** et Bluetooth intégrés.
- Il lit le badge RFID et l'empreinte, pilote les LED et le buzzer, puis envoie le
  pointage au serveur par Wi-Fi (**HTTP** avec la clé `X-Device-Key`, ou **MQTT**
  sur le topic `lyceosmart/pointage`).
- Alimentation par USB (5 V). Programmation avec l'Arduino IDE (pilote CP210x/CH340).

### 1.2 Lecteur RFID RC522, avec cartes et badges
![RC522](images/rc522.jpg)

- Lecteur de badges **13,56 MHz (MIFARE)**. Chaque élève ou membre du personnel possède
  un badge dont l'UID (par ex. `A1B2C3D4`) est enregistré en base.
- Communication **SPI**. ⚠️ Alimentation en **3,3 V uniquement** (le 5 V le détruit).

| RC522 | ESP32 |
|---|---|
| SDA (SS) | GPIO 5 |
| SCK | GPIO 18 |
| MOSI | GPIO 23 |
| MISO | GPIO 19 |
| RST | GPIO 22 |
| 3.3V | 3V3 |
| GND | GND |

### 1.3 Capteur d'empreintes digitales FPM10A / AS608
![FPM10A](images/fpm10a.jpg)

- Capteur optique qui **enregistre et compare les empreintes** en interne (jusqu'à
  environ 160 modèles d'empreintes). Il confirme que le porteur du badge en est bien le propriétaire (pas de
  pointage par un camarade).
- Communication **UART à 57600 bauds**. Alimentation en 3,3 V.

| FPM10A | ESP32 |
|---|---|
| V (rouge) | 3V3 |
| G (noir) | GND |
| TX | GPIO 16 (RX2) |
| RX | GPIO 17 (TX2) |

### 1.4 LED verte, LED rouge et buzzer : le retour à l'utilisateur
![LED](images/leds.jpg)

- **LED verte (GPIO 25)** : pointage accepté.
- **LED rouge (GPIO 26)** : badge inconnu, empreinte refusée ou erreur.
- **Buzzer (GPIO 27)** : un bip court signale un succès, des bips longs ou répétés signalent un échec.
- Chaque LED se branche avec une résistance d'environ 220 Ω en série.

### 1.5 ESP32-CAM AI-Thinker (caméra OV2640) : surveillance des portes
![ESP32-CAM](images/esp32cam.jpg)

- Module **séparé** de la borne, installé au-dessus d'une porte (un module par porte).
- **Pendant les heures de cours seulement** (`COURS_PLAGES`, `COURS_JOURS`), il détecte
  le mouvement en comparant les images successives, prend une **rafale de 6 photos** et l'envoie
  au serveur. Le serveur en fait un **GIF animé** visible dans le menu *Surveillance*,
  ce qui permet de repérer les élèves qui s'échappent.
- Il demande une **alimentation 5 V solide**.

### 1.6 Adaptateur FTDI USB-TTL (outil de programmation)
![FTDI](images/ftdi.webp)

- Sert uniquement à **programmer l'ESP32-CAM**, qui n'a pas de port USB.
- Câblage : 5V→5V, GND→GND, TX→U0R, RX→U0T, et **GPIO0 relié à GND pendant le
  téléversement** (le retirer ensuite, puis appuyer sur RESET).

### 1.7 Partie informatique
| Élément | Rôle |
|---|---|
| Serveur (PC ou VPS) avec Node.js 20 / Express | API, logique de pointage, alertes, rapports PDF/Excel |
| Base SQLite (développement) / PostgreSQL (production) | 12 tables : élèves, personnel, présences, alertes… |
| Broker MQTT (Mosquitto), optionnel | Reçoit les messages des bornes |
| Interface web React | Tableaux de bord Censeur, Enseignant et Parent |
| Caddy + Docker, Prometheus + Grafana | HTTPS, déploiement, supervision |

---

## 2. Fonctionnement

### 2.1 Pointage à l'entrée
1. L'élève **présente son badge** au RC522, et l'ESP32 lit l'UID.
2. La borne demande l'**empreinte digitale**, que le FPM10A compare au modèle enregistré.
3. Si tout est valide, l'ESP32 envoie au serveur :
   `{ "badgeUid": "A1B2C3D4", "pointAccesId": "1", "type": "ARRIVEE", "biometrie": true }`
4. Le serveur **identifie la personne** (élève ou personnel) et fixe le statut :
   **RETARD** si l'arrivée est postérieure à l'heure limite (`07:45` par défaut), sinon **PRÉSENT**.
5. La présence est enregistrée, puis **diffusée instantanément** (WebSocket) sur le
   tableau de bord du censeur (étiquette « LIVE »).
6. La borne répond par la **LED verte et un bip**, ou par la **LED rouge** en cas de refus.

### 2.2 Enrôlement
Le censeur lance l'enrôlement depuis la page *Enrôlement*. La borne associe alors un
nouveau badge et l'empreinte de l'élève à sa fiche (firmware `09_borne_enrolement_auto`).

### 2.3 Surveillance
L'ESP32-CAM interroge le serveur toutes les 2 secondes pour savoir si l'on est en heures de cours.
Si c'est le cas et qu'elle détecte un mouvement, elle envoie une rafale de photos. Le serveur crée le GIF et une alerte en temps réel.

### 2.4 Alertes aux parents
Quand un élève dépasse le **seuil d'absences**, le moteur d'alertes envoie automatiquement
un **email et/ou un SMS** au parent. Le parent peut aussi suivre les présences dans son espace.

### 2.5 Les rôles
- **Censeur** : tableau de bord, élèves, personnel, présences, emplois du temps, alertes,
  rapports PDF/Excel, points d'accès, surveillance, comptes.
- **Enseignant** : cours du jour, classes, cahier de texte, emploi du temps.
- **Parent** : suivi de l'enfant, présences, alertes reçues.

### 2.6 Tester sans matériel
`cd server && npm run simulateur` simule des passages de badges.

---

## 3. Liste du matériel (par borne)
| Qté | Composant |
|---|---|
| 1 | ESP32 DevKit V1 + câble USB de données |
| 1 | Lecteur RFID RC522 + badges/cartes MIFARE (1 par personne) |
| 1 | Capteur d'empreintes FPM10A / AS608 |
| 1 + 1 | LED verte et LED rouge, avec 2 résistances de 220 Ω |
| 1 | Buzzer actif |
| — | Plaque d'essai et fils Dupont |
| 1 par porte | ESP32-CAM AI-Thinker + alimentation 5 V 2 A |
| 1 | Adaptateur FTDI USB-TTL (programmation) |
| 1 | Serveur (PC / Raspberry Pi / VPS) + réseau Wi-Fi |

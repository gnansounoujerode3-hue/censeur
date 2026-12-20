# Guide débutant — Pointage RFID en classe

L’installation actuelle utilise un lecteur **RFID RC522** avec un ESP32 pour le pointage en classe. Elle n’utilise ni capteur d’empreintes ni ESP32-CAM. La caméra de surveillance du portail est la TP-Link TL-IPC633-A4 et ne se raccorde pas à l’ESP32.

## Matériel et logiciel

- ESP32 Dev Module avec câble USB de données.
- Lecteur RFID RC522 et badges MIFARE.
- Arduino IDE et bibliothèque `MFRC522`.

## 1. Câbler le lecteur

| RC522 | ESP32 |
|---|---|
| SDA (SS) | GPIO 5 |
| SCK | GPIO 18 |
| MOSI | GPIO 23 |
| MISO | GPIO 19 |
| RST | GPIO 22 |
| 3.3V | 3V3 |
| GND | GND |

**Important :** alimenter le RC522 en 3,3 V seulement.

## 2. Vérifier le badge

Ouvrir `01_test_rfid.ino`, choisir la carte ESP32 Dev Module, téléverser le programme puis ouvrir le moniteur série à 115200 bauds. Présenter un badge : son UID doit s’afficher.

## 3. Envoyer le pointage au serveur

1. Démarrer le backend LycéoSmart et vérifier qu’il est joignable depuis le Wi-Fi de la borne.
2. Ouvrir `02_pointage_wifi.ino` et renseigner le nom et mot de passe Wi-Fi, l’adresse IP du serveur, la clé `DEVICE_API_KEY` et l’identifiant du point d’accès.
3. Téléverser le programme et présenter un badge associé à une personne dans LycéoSmart.
4. Vérifier l’apparition du pointage dans le tableau de bord.

Le payload de pointage contient l’UID, l’identifiant du point d’accès et le type d’événement. Aucun champ d’empreinte n’est envoyé. Voir `README.md` pour l’architecture et les autres modes d’intégration.

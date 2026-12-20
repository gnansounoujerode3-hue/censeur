# 👆 Étape 4 — Capteur d'empreinte FPM10A

Bravo, le RFID marche ! On ajoute maintenant la **biométrie**. Le FPM10A
(compatible R307/ZFM-20, bibliothèque Adafruit Fingerprint) fonctionne en UART
(série) — différent du RC522 qui est en SPI. Les deux peuvent cohabiter.

On avance en 3 sous-étapes :
- **4A** — Brancher + tester le capteur (l'empreinte se lit ?)
- **4B** — Enrôler des empreintes (apprendre un doigt, lui donner un numéro)
- **4C** — Combiner RFID + empreinte + envoi au serveur

---

## 🔌 Branchement du FPM10A sur l'ESP32

Le FPM10A a **4 fils utiles** (parfois 6, on n'utilise que 4) :

| FPM10A | ESP32 | Rôle |
|---|---|---|
| **V (rouge)** | **3V3** | Alimentation 3.3V |
| **G (noir)** | **GND** | Masse |
| **TX (vert/jaune)** | **GPIO 16** (RX2) | Le capteur parle → l'ESP32 écoute |
| **RX (blanc/bleu)** | **GPIO 17** (TX2) | L'ESP32 parle → le capteur écoute |

> 🧠 Règle UART : **TX du capteur va sur RX de l'ESP32, et inversement** (ils se
> croisent). Si ça ne répond pas, **inverse TX et RX** — c'est l'erreur n°1.

> ⚠️ Le FPM10A s'alimente en **3.3V**. (Certains modules acceptent 5V, mais
> 3.3V est sûr sur l'ESP32.)

> ✅ Le RC522 reste branché comme avant (SPI sur 5/18/23/19/22). Les deux
> capteurs n'utilisent pas les mêmes broches, aucun conflit.

```
   FPM10A                ESP32
  ┌────────┐          ┌──────────┐
  │ V  (+) ├──────────┤ 3V3      │
  │ G  (-) ├──────────┤ GND      │
  │ TX     ├──────────┤ GPIO16   │  (RX2)
  │ RX     ├──────────┤ GPIO17   │  (TX2)
  └────────┘          └──────────┘
```

---

## 📚 Bibliothèque à installer

Arduino IDE → Outils → Gérer les bibliothèques → cherche
**« Adafruit Fingerprint Sensor Library »** → Installer.

---

## 🧪 4A — Test : le capteur répond-il ?

1. Ouvre **`04_test_empreinte.ino`**.
2. Téléverse, ouvre le moniteur série (**57600 bauds** — attention, pas 115200 !).
3. Tu dois voir : `Capteur d'empreinte detecte !`

❌ Si tu vois `Capteur introuvable` :
- Inverse les fils **TX ↔ RX** (erreur la plus fréquente)
- Vérifie 3.3V et GND
- Vérifie que le capteur s'allume (petite lumière quand on pose le doigt)

---

## 📝 4B — Enrôler une empreinte

1. Ouvre **`05_enrolement_empreinte.ino`**, téléverse.
2. Moniteur série à **57600 bauds**.
3. Le programme demande un **numéro d'ID** (1 à 127) : tape un numéro et Entrée.
4. Suis les instructions : pose le doigt, retire-le, repose le même doigt.
5. `Empreinte enregistree !` → c'est mémorisé dans le capteur.

> Chaque personne = un numéro d'ID dans le capteur. On notera la
> correspondance "ID capteur ↔ élève" côté logiciel ensuite.

---

## 🔗 4C — Combiner RFID + empreinte (double vérification)

Une fois 4A et 4B réussis, on utilisera **`06_borne_complete.ino`** :
1. L'élève **badge** (RFID lit l'UID).
2. Le capteur demande l'**empreinte** pour confirmer que c'est bien lui.
3. Si les deux correspondent → pointage envoyé au serveur avec `biometrie: true`.

Ce fichier sera fourni quand tu auras validé 4A et 4B.

---

## 🆘 Dépannage

| Symptôme | Solution |
|---|---|
| `Capteur introuvable` | Inverse TX/RX, vérifie 3.3V/GND, baud = 57600 |
| Lecture incohérente | Doigt bien à plat, propre et sec ; nettoie la vitre du capteur |
| `Erreur de communication` | Mauvais GPIO : TX capteur→16, RX capteur→17 |
| Rien sur le moniteur | Mauvaise vitesse : mets **57600 bauds** |

# 💡 Étape 5 — Borne avec retour visuel et sonore (LEDs + buzzer)

On améliore la borne complète : l'élève voit/entend **immédiatement** le résultat.

| Situation | Voyant + buzzer |
|---|---|
| ✨ Au démarrage | rouge puis verte + 1 bip (test du câblage) |
| 🟢 Pointage accepté | LED verte + **1 bip court** |
| 🎫 Badge ou empreinte **enrôlé(e)** | LED verte + **2 bips** |
| 👆 « Pose ton doigt » (enrôlement) | LED verte fixe + petit bip |
| 🔴 Refus / erreur | LED rouge + **3 bips** |

> Ces comportements sont gérés par le firmware **`09_borne_enrolement_auto.ino`**
> (pointage + enrôlement automatique badge & empreinte, avec voyants/buzzer).
> Le firmware `08` reste une version plus simple (pointage + feedback uniquement).

> Tu peux ne brancher qu'une partie (juste les LEDs, ou juste le buzzer) :
> laisse simplement les fils manquants non connectés, le code fonctionne quand même.

---

## 🛒 Composants (très bon marché)
- 1 LED **verte** + 1 LED **rouge** (LED 5 mm classiques)
- 2 résistances **220 Ω** (une par LED — protège la LED)
- 1 **buzzer actif** (celui qui bipe tout seul quand on l'alimente, pas le "passif")
- Quelques fils

---

## 🔌 Branchement (en plus du RC522 et du FPM10A déjà en place)

| Composant | Patte | ESP32 |
|---|---|---|
| LED verte | + (longue patte) → résistance 220Ω → | **GPIO 25** |
| LED verte | − (courte patte) | **GND** |
| LED rouge | + (longue patte) → résistance 220Ω → | **GPIO 26** |
| LED rouge | − (courte patte) | **GND** |
| Buzzer | + (souvent marqué) | **GPIO 27** |
| Buzzer | − | **GND** |

```
ESP32 GPIO25 ──[résistance 220Ω]──▶|── (LED verte) ──┐
ESP32 GPIO26 ──[résistance 220Ω]──▶|── (LED rouge) ──┤
ESP32 GPIO27 ───────────────────── Buzzer (+) ───────┤
                                                       └── GND (commun)
```

> 🧠 Le sens de la LED compte : la **patte longue (+)** côté résistance/GPIO,
> la **patte courte (−)** côté GND. Si une LED ne s'allume pas, retourne-la.
>
> ⚠️ Ne JAMAIS brancher une LED sans résistance (elle grillerait).
>
> Les broches GND : tu peux utiliser n'importe quelle broche GND de l'ESP32
> (il y en a plusieurs) ou une plaque d'essai avec un rail GND commun.

---

## ▶️ Le firmware
Ouvre **`08_borne_feedback.ino`**. C'est `06_borne_complete.ino` enrichi :
- LED verte + bip court quand le pointage est accepté
- LED rouge + 3 bips quand c'est refusé
- (Tu modifies les mêmes 4 lignes Wi-Fi/IP qu'avant.)

Téléverse, et teste :
- Bon badge + bon doigt → 🟢 + bip
- Badge inconnu → 🔴 + 3 bips

---

## 🆘 Dépannage
| Souci | Solution |
|---|---|
| LED ne s'allume pas | Retourne-la (sens des pattes), vérifie la résistance |
| LED toujours allumée | Patte longue/courte inversée, ou mauvais GPIO |
| Buzzer muet | Vérifie que c'est un buzzer **actif** ; teste les fils + et − |
| Buzzer grésille en continu | C'est un buzzer **passif** : il faut `tone()` (dis-le moi, je t'adapte le code) |

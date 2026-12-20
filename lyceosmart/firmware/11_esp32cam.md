# 📷 ESP32-CAM — Surveillance des passages (fuyards)

Une **ESP32-CAM AI-Thinker** placée au-dessus d'une porte filme (rafale de photos)
les passages **pendant les heures de cours**. Le serveur assemble ces photos en
**GIF animé** consultable dans l'interface (menu *Surveillance*).

> ⚠️ L'ESP32-CAM est un module **séparé** de ta borne de pointage (ESP32 + RC522 +
> FPM10A). Tu peux avoir plusieurs ESP32-CAM, une par porte.

---

## 🧰 Matériel
- **ESP32-CAM AI-Thinker** (caméra OV2640)
- **Adaptateur FTDI / USB-TTL** (l'ESP32-CAM n'a pas de port USB pour programmer)
- Quelques fils

## 🔌 Câblage pour PROGRAMMER (avec l'adaptateur FTDI)

| FTDI | ESP32-CAM |
|---|---|
| 5V | 5V |
| GND | GND |
| TX | U0R (RX) |
| RX | U0T (TX) |
| — | **GPIO0 relié à GND** (pour téléverser uniquement !) |

> 🔑 **Important** :
> - Relie **GPIO0 à GND** AVANT de téléverser, appuie sur RESET.
> - Après le téléversement, **débranche GPIO0 de GND** et appuie sur RESET pour
>   lancer le programme.
> - Alimente bien en **5V** (la caméra consomme beaucoup ; une alim faible = plantages).

---

## ⚙️ Logiciel (Arduino IDE)
1. Outils → Type de carte → **AI Thinker ESP32-CAM**
2. Aucune bibliothèque externe à installer (la caméra est gérée par le core ESP32).
3. Ouvre **`12_esp32cam_surveillance.ino`**, modifie le Wi-Fi + l'IP du serveur.
4. Téléverse (GPIO0→GND), puis débranche GPIO0 et RESET.

---

## 🎯 Fonctionnement
1. Toutes les ~2 s, l'ESP32-CAM demande au serveur : *« est-on en heures de cours ? »*
2. Si **oui**, elle compare deux images : si elle détecte un **mouvement**, elle
   prend une **rafale** de photos.
3. Elle envoie la rafale au serveur, qui crée un **GIF animé** et l'affiche dans
   le menu *Surveillance* (avec date/heure + alerte temps réel).
4. Hors heures de cours, elle ne fait rien (économie + respect de la vie privée).

Les plages horaires se règlent côté serveur (`.env`) :
```
COURS_PLAGES=07:30-12:30,14:00-18:00
COURS_JOURS=1,2,3,4,5,6      # 1=lundi … 7=dimanche
```

---

## 🆘 Dépannage
| Souci | Solution |
|---|---|
| « Camera init failed » | Mauvaise alim (utilise 5V solide), ou mauvais modèle de carte sélectionné |
| Téléversement impossible | GPIO0 doit être relié à GND + RESET pendant l'upload |
| Rien ne s'enregistre | Vérifie qu'on est dans une plage `COURS_PLAGES` ; regarde le moniteur série |
| Trop/pas assez sensible | Ajuste `SEUIL_MOUVEMENT` dans le firmware |
| Image sombre/floue | Règle l'orientation/mise au point de la lentille, éclairage suffisant |

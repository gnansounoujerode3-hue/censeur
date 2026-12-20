# ⚡ Enrôlement automatique — un seul bouton

Désormais, enrôler une empreinte se fait **en un clic** depuis l'interface :
plus besoin du moniteur série ni de saisir un numéro à la main des deux côtés.

## Comment ça marche

```
  Admin (navigateur)          Serveur               Borne (ESP32)
        │                        │                       │
  1. Choisit l'élève            │                       │
  2. Clique "Enrôler            │                       │
     automatiquement" ─────────▶│ crée une tâche        │
        │                        │◀── interroge (toutes les 2 s)
        │                        │── "enrôle le doigt n°5"
        │                        │                       │ capteur apprend le doigt
        │                        │◀── "fait !"           │ (pose x2)
        │◀── "✅ enrôlé"  ◀──────│ enregistre #5 en base │
```

## Pour l'utiliser

1. **Téléverse `09_borne_enrolement_auto.ino`** sur l'ESP32
   (remplace `08_borne_feedback.ino` : il fait le pointage **+** l'enrôlement auto).
   Pense à régler le Wi-Fi et l'IP du serveur comme d'habitude.
2. Sur le PC, connecte-toi en **admin** → page **Enrôlement**.
3. Choisis la personne, vérifie le **numéro proposé** (auto), clique
   **« Enrôler automatiquement »**.
4. L'écran affiche « 👆 pose le doigt sur la borne » : la personne pose son
   doigt **2 fois** (la LED verte de la borne s'allume pour l'inviter).
5. ✅ « Empreinte enrôlée et enregistrée ! » — c'est fini, des deux côtés.

## Détails

- Le **numéro (slot)** est choisi automatiquement (prochain libre) ; il est le
  même dans le capteur et dans le logiciel — plus de risque de décalage.
- Si la personne ne pose pas le doigt à temps (60 s) ou si les deux empreintes
  ne correspondent pas, l'opération échoue proprement (message + LED rouge) ;
  il suffit de recommencer.
- La **saisie manuelle** reste disponible (section « avancé ») si tu as enrôlé
  le doigt directement via le firmware `05`.

## Le pointage, lui, n'a pas changé
La même borne (`09`) fait le **pointage quotidien** : badge + empreinte →
présence en temps réel, comme avant.

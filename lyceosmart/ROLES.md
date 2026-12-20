# Rôles et permissions — LycéoSmart

Les autorisations sensibles sont vérifiées côté serveur (`requireRole`) ; l’interface masque en complément les actions non accessibles.

| Capacité | Admin système | Censeur | Enseignant | Parent |
|---|:---:|:---:|:---:|:---:|
| Se connecter (2FA possible) | ✅ | ✅ | ✅ | ✅ |
| Tableau de bord, présences et rapports | ✅ | ✅ | — | — |
| Gestion des élèves et du personnel | ✅ | ✅ | — | — |
| Alertes manuelles et automatiques | ✅ | ✅ | — | — |
| Cahier de texte | ✅ | ✅ | ✅ | — |
| Suivi de son enfant | ✅ | — | — | ✅ |
| Consultation et gestion de la caméra du portail | ✅ | ✅ | — | — |
| Gestion des comptes ordinaires | ✅ | ✅ | — | — |
| Voir / modifier / supprimer un compte administrateur | ✅ | ❌ | — | — |
| Attribuer le rôle administrateur | ✅ | ❌ | — | — |
| Gérer les badges RFID | ✅ | ❌ | — | — |
| Paramétrer les seuils d’alerte | ✅ | ❌ | — | — |
| Espace technique système | ✅ | ❌ | — | — |

Le compte **admin système** est un super-rôle : il dispose des permissions censeur et des fonctions techniques. Le censeur gère les utilisateurs ordinaires, mais ne voit pas et ne peut pas modifier les comptes administrateurs.

## Enregistrement RFID

L’administrateur peut associer l’UID d’un badge à un élève ou à un membre du personnel. Les bornes transmettent les scans au backend, qui applique les règles de pointage. Aucun enrôlement biométrique n’est prévu dans l’architecture actuelle.

## Surveillance caméra

L’accès au flux et à l’historique de la TP-Link TL-IPC633-A4 est réservé au censeur et à l’administrateur. Les autres rôles n’ont pas accès à la route de surveillance.

## Garde-fous

- Impossible de supprimer son propre compte.
- Impossible de supprimer, rétrograder ou désactiver le dernier administrateur actif.
- Seul un administrateur peut attribuer le rôle `admin`.
- Les UID de badge sont accessibles par l’administration seulement.

Les identifiants de démonstration, si les données de seed sont utilisées, doivent être changés avant un déploiement réel.

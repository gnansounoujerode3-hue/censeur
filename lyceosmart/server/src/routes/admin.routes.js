// Administration des comptes utilisateurs — réservée au censeur (et à l'admin
// développeur, qui est un super-rôle géré par requireRole).
import express from "express";
import os from "os";
import { db } from "../db/adapter.js";
import { hashPassword, requireAuth, requireRole } from "../auth.js";
import { dialect } from "../db/adapter.js";
import { getConfigAlertes, setConfigAlertes } from "../parametres.js";
import { getDernierScan, resetDernierScan } from "../pointage.js";
import { activerCaptureBadge, desactiverCaptureBadge } from "../enrolement.js";
import { ah } from "./asyncHandler.js";

const router = express.Router();

// Accès réservé au censeur ; l'admin passe automatiquement (super-rôle).
router.use(requireAuth, requireRole("censeur"));

// Rôles valides. La règle "seul un admin peut assigner admin" est vérifiée
// dans chaque handler (création / mise à jour).
const ROLES = ["censeur", "enseignant", "parent", "admin"];

function publicUser(u) {
  return {
    id: u.id,
    email: u.email,
    role: u.role,
    nom: u.nom,
    prenom: u.prenom,
    actif: !!u.actif,
    totp_enabled: !!u.totp_enabled,
    cree_le: u.cree_le,
  };
}

// Nombre d'administrateurs ACTIFS — sert à ne jamais se retrouver sans admin.
async function countActiveAdmins() {
  const row = await db.get(
    "SELECT COUNT(*) c FROM users WHERE role = 'admin' AND actif = 1",
    []
  );
  return Number(row.c);
}

// Liste des comptes. Le censeur ne voit PAS les comptes administrateurs
// (ni ne peut interagir avec eux) ; seul un admin voit tout le monde.
router.get(
  "/users",
  ah(async (req, res) => {
    const rows =
      req.user.role === "admin"
        ? await db.all(
            "SELECT id, email, role, nom, prenom, actif, totp_enabled, cree_le FROM users ORDER BY cree_le DESC",
            []
          )
        : await db.all(
            "SELECT id, email, role, nom, prenom, actif, totp_enabled, cree_le FROM users WHERE role <> 'admin' ORDER BY cree_le DESC",
            []
          );
    res.json({ users: rows.map(publicUser) });
  })
);

// Création d'un compte.
router.post(
  "/users",
  ah(async (req, res) => {
    const { email, password, role, nom, prenom } = req.body || {};
    if (!email || !password || !role || !nom || !prenom) {
      return res.status(400).json({ error: "Tous les champs sont requis." });
    }
    if (!ROLES.includes(role)) {
      return res.status(400).json({ error: "Rôle invalide." });
    }
    if (role === "admin" && req.user.role !== "admin") {
      return res.status(403).json({ error: "Seul un administrateur peut créer un compte administrateur." });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ error: "Mot de passe trop court (min. 8 caractères)." });
    }
    const exists = await db.get("SELECT 1 AS x FROM users WHERE email = ?", [
      String(email).toLowerCase(),
    ]);
    if (exists) return res.status(409).json({ error: "Cet email est déjà utilisé." });

    const password_hash = await hashPassword(password);
    const info = await db.run(
      `INSERT INTO users (email, password_hash, role, nom, prenom)
       VALUES (?, ?, ?, ?, ?) RETURNING id`,
      [String(email).toLowerCase(), password_hash, role, nom, prenom]
    );

    const user = await db.get("SELECT * FROM users WHERE id = ?", [info.lastInsertRowid]);
    res.status(201).json({ user: publicUser(user) });
  })
);

// Mise à jour (rôle, nom, prénom, actif, et mot de passe optionnel).
router.put(
  "/users/:id",
  ah(async (req, res) => {
    const id = Number(req.params.id);
    const user = await db.get("SELECT * FROM users WHERE id = ?", [id]);
    if (!user) return res.status(404).json({ error: "Compte introuvable." });

    // Un censeur ne peut pas toucher à un compte administrateur.
    if (user.role === "admin" && req.user.role !== "admin") {
      return res.status(403).json({ error: "Seul un administrateur peut modifier un compte administrateur." });
    }

    const { role, nom, prenom, actif, password } = req.body || {};
    if (role && !ROLES.includes(role)) {
      return res.status(400).json({ error: "Rôle invalide." });
    }
    if (role === "admin" && req.user.role !== "admin") {
      return res.status(403).json({ error: "Seul un administrateur peut attribuer le rôle administrateur." });
    }

    // Garde-fou : ne pas rétrograder ni désactiver le dernier administrateur actif.
    if (user.role === "admin") {
      const retrograde = role && role !== "admin";
      const desactive = actif === false;
      if ((retrograde || desactive) && (await countActiveAdmins()) <= 1) {
        return res.status(400).json({
          error: "Impossible : c'est le dernier administrateur actif. Créez-en un autre d'abord.",
        });
      }
    }

    await db.run(
      `UPDATE users SET
         role   = COALESCE(?, role),
         nom    = COALESCE(?, nom),
         prenom = COALESCE(?, prenom),
         actif  = COALESCE(?, actif)
       WHERE id = ?`,
      [
        role ?? null,
        nom ?? null,
        prenom ?? null,
        actif === undefined ? null : actif ? 1 : 0,
        id,
      ]
    );

    if (password) {
      if (String(password).length < 8) {
        return res.status(400).json({ error: "Mot de passe trop court (min. 8 caractères)." });
      }
      const password_hash = await hashPassword(password);
      await db.run("UPDATE users SET password_hash = ? WHERE id = ?", [password_hash, id]);
      await db.run("UPDATE refresh_tokens SET revoque = 1 WHERE user_id = ?", [id]);
    }

    const updated = await db.get("SELECT * FROM users WHERE id = ?", [id]);
    res.json({ user: publicUser(updated) });
  })
);

// Suppression (avec garde-fou : ne pas supprimer son propre compte).
router.delete(
  "/users/:id",
  ah(async (req, res) => {
    const id = Number(req.params.id);
    if (id === req.user.sub) {
      return res.status(400).json({ error: "Vous ne pouvez pas supprimer votre propre compte." });
    }
    // Un censeur ne peut pas supprimer un compte administrateur.
    const aSupprimer = await db.get("SELECT role FROM users WHERE id = ?", [id]);
    if (aSupprimer?.role === "admin" && req.user.role !== "admin") {
      return res.status(403).json({ error: "Seul un administrateur peut supprimer un compte administrateur." });
    }
    // Garde-fou : ne pas supprimer le dernier administrateur actif.
    const cible = await db.get("SELECT role, actif FROM users WHERE id = ?", [id]);
    if (cible?.role === "admin" && cible.actif && (await countActiveAdmins()) <= 1) {
      return res.status(400).json({
        error: "Impossible : c'est le dernier administrateur actif.",
      });
    }
    const info = await db.run("DELETE FROM users WHERE id = ?", [id]);
    if (info.changes === 0) return res.status(404).json({ error: "Compte introuvable." });
    res.json({ ok: true });
  })
);

// ============================================================================
//  ADMINISTRATION SYSTÈME (réservée à l'admin)
// ============================================================================

// ---- 4) Paramètres : seuils d'alerte, canal, heure limite de pointage ----
router.get(
  "/parametres",
  requireRole("admin"),
  ah(async (_req, res) => {
    res.json({ data: await getConfigAlertes() });
  })
);

router.put(
  "/parametres",
  requireRole("admin"),
  ah(async (req, res) => {
    try {
      const data = await setConfigAlertes(req.body || {});
      res.json({ data });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  })
);

// ---- 2) Enrôlement RFID ----
// Active le mode "capture du prochain badge" sur les bornes.
router.post(
  "/scan/capture",
  requireRole("admin"),
  ah(async (_req, res) => {
    resetDernierScan();        // on repart propre
    activerCaptureBadge();
    res.json({ ok: true });
  })
);
router.delete(
  "/scan/capture",
  requireRole("admin"),
  ah(async (_req, res) => {
    desactiverCaptureBadge();
    res.json({ ok: true });
  })
);

// Récupérer le dernier badge scanné par une borne (mode capture).
router.get(
  "/scan/dernier",
  requireRole("admin"),
  ah(async (_req, res) => {
    res.json({ data: getDernierScan() });
  })
);

router.delete(
  "/scan/dernier",
  requireRole("admin"),
  ah(async (_req, res) => {
    resetDernierScan();
    res.json({ ok: true });
  })
);

// Assigner un badge RFID à un élève ou un membre du personnel.
router.put(
  "/badge",
  requireRole("admin"),
  ah(async (req, res) => {
    const { personneType, personneId, badgeUid } = req.body || {};
    if (!["eleve", "personnel"].includes(personneType) || !personneId || !badgeUid) {
      return res.status(400).json({ error: "personneType, personneId et badgeUid sont requis." });
    }
    const table = personneType === "eleve" ? "eleves" : "personnel";
    // Unicité : un badge ne doit pas déjà être attribué ailleurs.
    const dejaEleve = await db.get("SELECT id FROM eleves WHERE badge_uid = ?", [badgeUid]);
    const dejaPers = await db.get("SELECT id FROM personnel WHERE badge_uid = ?", [badgeUid]);
    const conflit =
      (dejaEleve && !(personneType === "eleve" && String(dejaEleve.id) === String(personneId))) ||
      (dejaPers && !(personneType === "personnel" && String(dejaPers.id) === String(personneId)));
    if (conflit) return res.status(409).json({ error: "Ce badge est déjà attribué à une autre personne." });

    const info = await db.run(`UPDATE ${table} SET badge_uid = ? WHERE id = ?`, [badgeUid, personneId]);
    if (!info.changes) return res.status(404).json({ error: "Personne introuvable." });
    res.json({ ok: true });
  })
);

// ---- Espace technique (réservé à l'admin développeur) ----
// Informations système et statistiques globales de la base.
router.get(
  "/system",
  requireRole("admin"),
  ah(async (_req, res) => {
    const tables = [
      "users", "classes", "eleves", "personnel", "presences",
      "alertes", "emploi_temps", "cahiers_texte", "devoirs_surveilles", "points_acces",
    ];
    const counts = {};
    for (const t of tables) {
      const row = await db.get(`SELECT COUNT(*) c FROM ${t}`, []);
      counts[t] = Number(row.c);
    }
    const roles = await db.all("SELECT role, COUNT(*) c FROM users GROUP BY role", []);
    res.json({
      data: {
        db: dialect,
        node: process.version,
        uptimeSeconds: Math.round(process.uptime()),
        memoryMb: Math.round(process.memoryUsage().rss / 1048576),
        hostname: os.hostname(),
        platform: `${os.type()} ${os.release()}`,
        counts,
        roles: roles.reduce((acc, r) => ({ ...acc, [r.role]: Number(r.c) }), {}),
      },
    });
  })
);

export default router;

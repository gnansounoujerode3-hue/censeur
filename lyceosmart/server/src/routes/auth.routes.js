// Routes d'authentification : login (+2FA), refresh, logout, me,
// mot de passe oublié/réinitialisation, et gestion de la 2FA.
import express from "express";
import crypto from "crypto";
import { authenticator } from "otplib";
import qrcode from "qrcode";
import { db } from "../db/adapter.js";
import { sendMail, resetPasswordEmail, passwordChangedEmail } from "../mailer.js";
import {
  hashPassword,
  verifyPassword,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  refreshExpiryDate,
  setRefreshCookie,
  clearRefreshCookie,
  requireAuth,
  REFRESH_COOKIE,
} from "../auth.js";
import { ah } from "./asyncHandler.js";

const router = express.Router();

const TOTP_ISSUER = process.env.TOTP_ISSUER || "LyceoSmart";
const RESET_TTL_MIN = 30;

// Anti-bruteforce simple en mémoire.
const attempts = new Map();
const MAX_ATTEMPTS = 5;
const LOCK_MS = 5 * 60 * 1000;

function publicUser(u) {
  return { id: u.id, email: u.email, role: u.role, nom: u.nom, prenom: u.prenom };
}

// Émet access token + dépose refresh cookie + enregistre le hash en base.
async function issueSession(res, user, userAgent) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  await db.run(
    `INSERT INTO refresh_tokens (user_id, token_hash, expire_le, user_agent)
     VALUES (?, ?, ?, ?)`,
    [user.id, hashToken(refreshToken), refreshExpiryDate(), userAgent || null]
  );
  setRefreshCookie(res, refreshToken);
  return accessToken;
}

// ───────────────────────── LOGIN ─────────────────────────
router.post(
  "/login",
  ah(async (req, res) => {
    const { email, password, totp } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: "Email et mot de passe requis." });
    }
    const key = String(email).toLowerCase();

    const lock = attempts.get(key);
    if (lock && lock.until > Date.now()) {
      return res.status(429).json({ error: "Trop de tentatives. Réessayez plus tard." });
    }

    const user = await db.get("SELECT * FROM users WHERE email = ? AND actif = 1", [key]);

    const fail = () => {
      const cur = attempts.get(key) || { count: 0 };
      cur.count += 1;
      cur.until = cur.count >= MAX_ATTEMPTS ? Date.now() + LOCK_MS : 0;
      attempts.set(key, cur);
      return res.status(401).json({ error: "Identifiants incorrects." });
    };

    if (!user) return fail();
    const ok = await verifyPassword(password, user.password_hash);
    if (!ok) return fail();

    // 2FA activée : exiger un code TOTP valide.
    if (user.totp_enabled) {
      if (!totp) {
        return res.status(200).json({ twoFactorRequired: true });
      }
      const valid = authenticator.verify({ token: String(totp), secret: user.totp_secret });
      if (!valid) return res.status(401).json({ error: "Code de vérification invalide." });
    }

    attempts.delete(key);
    const accessToken = await issueSession(res, user, req.headers["user-agent"]);
    res.json({ accessToken, user: publicUser(user) });
  })
);

// ───────────────────────── REFRESH ─────────────────────────
router.post(
  "/refresh",
  ah(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) return res.status(401).json({ error: "Aucune session." });

    let payload;
    try {
      payload = verifyRefreshToken(token);
    } catch {
      clearRefreshCookie(res);
      return res.status(401).json({ error: "Session invalide." });
    }

    const row = await db.get("SELECT * FROM refresh_tokens WHERE token_hash = ?", [
      hashToken(token),
    ]);

    if (!row || row.revoque || new Date(row.expire_le) < new Date()) {
      clearRefreshCookie(res);
      return res.status(401).json({ error: "Session expirée." });
    }

    const user = await db.get("SELECT * FROM users WHERE id = ? AND actif = 1", [payload.sub]);
    if (!user) {
      clearRefreshCookie(res);
      return res.status(401).json({ error: "Compte introuvable." });
    }

    // Rotation : révoquer l'ancien, émettre un nouveau.
    await db.run("UPDATE refresh_tokens SET revoque = 1 WHERE id = ?", [row.id]);
    const accessToken = await issueSession(res, user, req.headers["user-agent"]);
    res.json({ accessToken, user: publicUser(user) });
  })
);

// ───────────────────────── LOGOUT ─────────────────────────
router.post(
  "/logout",
  ah(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (token) {
      await db.run("UPDATE refresh_tokens SET revoque = 1 WHERE token_hash = ?", [
        hashToken(token),
      ]);
    }
    clearRefreshCookie(res);
    res.json({ ok: true });
  })
);

// ───────────────────────── ME ─────────────────────────
router.get(
  "/me",
  requireAuth,
  ah(async (req, res) => {
    const user = await db.get(
      "SELECT id, email, role, nom, prenom, totp_enabled FROM users WHERE id = ?",
      [req.user.sub]
    );
    if (!user) return res.status(404).json({ error: "Utilisateur introuvable." });
    res.json({ user: { ...user, totp_enabled: !!user.totp_enabled } });
  })
);

// ───────────── MOT DE PASSE OUBLIÉ ─────────────
router.post(
  "/forgot-password",
  ah(async (req, res) => {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ error: "Email requis." });

    const user = await db.get("SELECT * FROM users WHERE email = ? AND actif = 1", [
      String(email).toLowerCase(),
    ]);

    if (user) {
      const rawToken = crypto.randomBytes(32).toString("hex");
      const expire = new Date(Date.now() + RESET_TTL_MIN * 60 * 1000).toISOString();
      await db.run(
        "INSERT INTO password_resets (user_id, token_hash, expire_le) VALUES (?, ?, ?)",
        [user.id, hashToken(rawToken), expire]
      );

      const link = `${process.env.CLIENT_ORIGIN || "http://localhost:4000"}/reset-password?token=${rawToken}`;
      try {
        const mail = resetPasswordEmail({ prenom: user.prenom, link, ttlMinutes: RESET_TTL_MIN });
        await sendMail({ to: user.email, ...mail });
      } catch (err) {
        console.error(`[forgot-password] Échec d'envoi à ${user.email} : ${err.message}`);
      }
    }

    res.json({
      message: "Si un compte existe pour cet email, un lien de réinitialisation a été envoyé.",
    });
  })
);

// ───────────── RÉINITIALISATION ─────────────
router.post(
  "/reset-password",
  ah(async (req, res) => {
    const { token, password } = req.body || {};
    if (!token || !password) {
      return res.status(400).json({ error: "Token et nouveau mot de passe requis." });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ error: "Le mot de passe doit faire au moins 8 caractères." });
    }

    const row = await db.get("SELECT * FROM password_resets WHERE token_hash = ?", [
      hashToken(token),
    ]);

    if (!row || row.utilise || new Date(row.expire_le) < new Date()) {
      return res.status(400).json({ error: "Lien invalide ou expiré." });
    }

    const password_hash = await hashPassword(password);
    await db.run("UPDATE users SET password_hash = ? WHERE id = ?", [password_hash, row.user_id]);
    await db.run("UPDATE password_resets SET utilise = 1 WHERE id = ?", [row.id]);
    await db.run("UPDATE refresh_tokens SET revoque = 1 WHERE user_id = ?", [row.user_id]);

    const user = await db.get("SELECT email, prenom FROM users WHERE id = ?", [row.user_id]);
    if (user) {
      try {
        const mail = passwordChangedEmail({ prenom: user.prenom });
        await sendMail({ to: user.email, ...mail });
      } catch (err) {
        console.error(`[reset-password] Échec d'envoi de confirmation : ${err.message}`);
      }
    }

    res.json({ message: "Mot de passe réinitialisé. Vous pouvez vous connecter." });
  })
);

// ───────────── 2FA : configuration ─────────────
router.post(
  "/2fa/setup",
  requireAuth,
  ah(async (req, res) => {
    const user = await db.get("SELECT * FROM users WHERE id = ?", [req.user.sub]);
    if (user.totp_enabled) {
      return res.status(400).json({ error: "La 2FA est déjà activée." });
    }
    const secret = authenticator.generateSecret();
    await db.run("UPDATE users SET totp_secret = ? WHERE id = ?", [secret, user.id]);

    const otpauth = authenticator.keyuri(user.email, TOTP_ISSUER, secret);
    const qrDataUrl = await qrcode.toDataURL(otpauth);
    res.json({ secret, qrDataUrl });
  })
);

router.post(
  "/2fa/enable",
  requireAuth,
  ah(async (req, res) => {
    const { totp } = req.body || {};
    const user = await db.get("SELECT * FROM users WHERE id = ?", [req.user.sub]);
    if (!user.totp_secret) {
      return res.status(400).json({ error: "Aucune configuration 2FA en cours." });
    }
    const valid = authenticator.verify({ token: String(totp || ""), secret: user.totp_secret });
    if (!valid) return res.status(400).json({ error: "Code invalide." });

    await db.run("UPDATE users SET totp_enabled = 1 WHERE id = ?", [user.id]);
    res.json({ message: "Double authentification activée." });
  })
);

router.post(
  "/2fa/disable",
  requireAuth,
  ah(async (req, res) => {
    const { password } = req.body || {};
    const user = await db.get("SELECT * FROM users WHERE id = ?", [req.user.sub]);
    const ok = await verifyPassword(String(password || ""), user.password_hash);
    if (!ok) return res.status(401).json({ error: "Mot de passe incorrect." });

    await db.run("UPDATE users SET totp_enabled = 0, totp_secret = NULL WHERE id = ?", [user.id]);
    res.json({ message: "Double authentification désactivée." });
  })
);

export default router;

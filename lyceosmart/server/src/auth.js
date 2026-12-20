// Cœur de l'authentification : hachage, JWT access/refresh, cookies, middlewares.
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || "dev-access-secret";
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "dev-refresh-secret";
const ACCESS_TTL = process.env.ACCESS_TOKEN_TTL || "15m";
const REFRESH_TTL_DAYS = parseInt(process.env.REFRESH_TOKEN_TTL_DAYS || "7", 10);
const COOKIE_SECURE = String(process.env.COOKIE_SECURE).toLowerCase() === "true";

export const REFRESH_COOKIE = "lyceo_rt";

// --- Mots de passe ---
export async function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
}
export async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

// --- Access token (court, envoyé au front dans le corps JSON) ---
export function signAccessToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    ACCESS_SECRET,
    { expiresIn: ACCESS_TTL }
  );
}
export function verifyAccessToken(token) {
  return jwt.verify(token, ACCESS_SECRET);
}

// --- Refresh token (long, stocké en cookie httpOnly + hash en base) ---
export function signRefreshToken(user) {
  // jti aléatoire : garantit l'unicité du token (et donc de son hash),
  // même lors d'une rotation effectuée dans la même seconde.
  const jti = crypto.randomBytes(16).toString("hex");
  return jwt.sign({ sub: user.id, jti }, REFRESH_SECRET, {
    expiresIn: `${REFRESH_TTL_DAYS}d`,
  });
}
export function verifyRefreshToken(token) {
  return jwt.verify(token, REFRESH_SECRET);
}

// Hash SHA-256 pour stocker tokens de refresh / reset (jamais le brut en base).
export function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function refreshExpiryDate() {
  const d = new Date();
  d.setDate(d.getDate() + REFRESH_TTL_DAYS);
  return d.toISOString();
}

// Dépose le refresh token dans un cookie httpOnly sécurisé.
export function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: COOKIE_SECURE,
    sameSite: "lax",
    path: "/api/auth",
    maxAge: REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}
export function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE, { path: "/api/auth" });
}

// --- Middlewares ---
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Authentification requise." });
  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    return res.status(401).json({ error: "Session expirée." });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    // L'admin (développeur) est un super-rôle : il a accès partout.
    if (req.user && req.user.role === "admin") return next();
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Accès refusé pour ce rôle." });
    }
    next();
  };
}

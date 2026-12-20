// Gestion des paramètres globaux configurables par l'administrateur système.
// Stockés en base (table parametres) avec repli sur les valeurs d'environnement.
import { db } from "./db/adapter.js";

// Valeurs par défaut (utilisées si non définies en base).
const DEFAULTS = {
  absence_seuils: process.env.ABSENCE_SEUILS || "3,6,10",
  alerte_canal: (process.env.ALERTE_CANAL || "BOTH").toUpperCase(),
  pointage_heure_limite: process.env.POINTAGE_HEURE_LIMITE || "07:45",
};

export async function getParam(cle) {
  const row = await db.get("SELECT valeur FROM parametres WHERE cle = ?", [cle]);
  return row?.valeur ?? DEFAULTS[cle] ?? null;
}

export async function setParam(cle, valeur) {
  // Timestamp passé en paramètre pour rester portable SQLite / PostgreSQL.
  const now = new Date().toISOString();
  await db.run(
    `INSERT INTO parametres (cle, valeur, maj_le) VALUES (?, ?, ?)
     ON CONFLICT (cle) DO UPDATE SET valeur = excluded.valeur, maj_le = excluded.maj_le`,
    [cle, String(valeur), now]
  );
}

// Renvoie la configuration des alertes (parsée).
export async function getConfigAlertes() {
  const seuilsStr = await getParam("absence_seuils");
  const canal = (await getParam("alerte_canal")) || "BOTH";
  const heureLimite = await getParam("pointage_heure_limite");
  const seuils = String(seuilsStr)
    .split(",")
    .map((s) => parseInt(s.trim(), 10))
    .filter((n) => Number.isFinite(n) && n > 0)
    .sort((a, b) => a - b);
  return { seuils, canal: canal.toUpperCase(), heureLimite };
}

export async function setConfigAlertes({ seuils, canal, heureLimite }) {
  if (seuils !== undefined) {
    const clean = Array.isArray(seuils) ? seuils : String(seuils).split(",");
    const norm = clean
      .map((s) => parseInt(String(s).trim(), 10))
      .filter((n) => Number.isFinite(n) && n > 0)
      .sort((a, b) => a - b);
    await setParam("absence_seuils", norm.join(","));
  }
  if (canal !== undefined) {
    const c = String(canal).toUpperCase();
    if (!["EMAIL", "SMS", "BOTH"].includes(c)) throw new Error("Canal invalide (EMAIL, SMS ou BOTH).");
    await setParam("alerte_canal", c);
  }
  if (heureLimite !== undefined) {
    if (!/^\d{2}:\d{2}$/.test(String(heureLimite))) throw new Error("Heure limite invalide (format HH:MM).");
    await setParam("pointage_heure_limite", String(heureLimite));
  }
  return getConfigAlertes();
}

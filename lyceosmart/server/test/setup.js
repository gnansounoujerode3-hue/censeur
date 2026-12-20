// Préchargé avant tous les tests (via --import).
// Configure l'environnement de test AVANT que db.js ne soit importé :
// base SQLite en mémoire + court-circuit des envois email/SMS.
import os from "os";
import path from "path";
import fs from "fs";

// Fichier temporaire unique (meilleure compat que :memory: entre modules).
const tmp = path.join(os.tmpdir(), `lyceo-test-${process.pid}-${Date.now()}.sqlite`);
process.env.LYCEO_DB_PATH = tmp;
process.env.LYCEO_TEST = "1";
process.env.JWT_ACCESS_SECRET = "test-access-secret";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
process.env.ACCESS_TOKEN_TTL = "15m";
process.env.DEVICE_API_KEY = "test-device-key";
process.env.ABSENCE_SEUILS = "3,6";
process.env.ALERTE_CANAL = "BOTH";
process.env.POINTAGE_HEURE_LIMITE = "07:45";

// Nettoyage du fichier de base à la fin du process de test.
process.on("exit", () => {
  for (const suffix of ["", "-wal", "-shm"]) {
    try { fs.unlinkSync(tmp + suffix); } catch { /* ignore */ }
  }
});

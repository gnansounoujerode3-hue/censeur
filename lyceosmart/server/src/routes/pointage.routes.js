// Endpoint HTTP de pointage pour les bornes (et le simulateur).
// Authentification par clé d'appareil (header X-Device-Key), distincte des
// comptes utilisateurs. Permet à une borne sans MQTT d'envoyer ses scans.
import express from "express";
import { enregistrerPointage, enregistrerScanEnrolement } from "../pointage.js";
import { mqttStatus } from "../mqtt.js";
import { clientsCount } from "../realtime.js";
import { requireAuth } from "../auth.js";
import { getConfigAlertes } from "../parametres.js";
import { captureBadgeActive, desactiverCaptureBadge } from "../enrolement.js";

const router = express.Router();

const DEVICE_KEY = process.env.DEVICE_API_KEY || "borne-dev-key";

function requireDeviceKey(req, res, next) {
  const key = req.headers["x-device-key"];
  if (key !== DEVICE_KEY) {
    return res.status(401).json({ error: "Clé d'appareil invalide." });
  }
  next();
}

// POST /api/pointage  (borne -> backend)
router.post("/pointage", requireDeviceKey, async (req, res) => {
  try {
    const result = await enregistrerPointage(req.body || {});
    if (!result.ok) return res.status(422).json({ error: result.refus });
    res.status(201).json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/pointage/scan  (borne en mode enrôlement -> rapporte un badge)
router.post("/pointage/scan", requireDeviceKey, (req, res) => {
  const badgeUid = req.body?.badgeUid;
  if (!badgeUid) return res.status(400).json({ error: "badgeUid requis." });
  // Un badge capturé suffit : on désactive le mode capture.
  desactiverCaptureBadge();
  res.status(201).json({ data: enregistrerScanEnrolement(badgeUid) });
});

// La borne vérifie si le prochain badge doit être capturé pour l'attribution RFID.
router.get("/enrolement/tache", requireDeviceKey, (_req, res) => {
  res.json({ tache: null, captureBadge: captureBadgeActive() });
});

// GET /api/pointage/status (état du système temps réel) — utilisateur connecté.
router.get("/pointage/status", requireAuth, async (_req, res) => {
  const { heureLimite } = await getConfigAlertes();
  res.json({
    data: {
      mqtt: mqttStatus(),
      wsClients: clientsCount(),
      heureLimite,
    },
  });
});

export default router;

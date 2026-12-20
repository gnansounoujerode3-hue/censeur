// Routes de surveillance du portail via la caméra réseau TP-Link.
import express from "express";
import fs from "fs";
import { spawn } from "node:child_process";
import { requireAuth, requireRole } from "../auth.js";
import { db } from "../db/adapter.js";
import {
  enregistrerCapture,
  cheminGif,
} from "../surveillance.js";
import { ah } from "./asyncHandler.js";

const router = express.Router();
const MAX_CAMERA_STREAMS = 3;
let activeCameraStreams = 0;
router.use(requireAuth, requireRole("censeur"));

// ---- Caméra TP-Link TL-IPC633-A4 ----
// L'URL RTSP reste exclusivement côté serveur : aucun identifiant caméra n'est
// transmis au navigateur. ffmpeg relaie le flux sous forme de JPEG successifs.
router.get("/surveillance/camera/status", (_req, res) => {
  const rtspUrl = process.env.TP_LINK_CAMERA_RTSP_URL || "";
  res.json({
    data: {
      model: "TL-IPC633-A4",
      configured: /^rtsps?:\/\//i.test(rtspUrl),
      protocol: /^rtsps?:\/\//i.test(rtspUrl) ? "RTSP" : null,
    },
  });
});

router.get("/surveillance/camera/live", (req, res) => {
  const rtspUrl = process.env.TP_LINK_CAMERA_RTSP_URL || "";
  if (!/^rtsps?:\/\//i.test(rtspUrl)) {
    return res.status(503).json({ error: "Le flux RTSP de la caméra n'est pas configuré sur le serveur." });
  }
  if (activeCameraStreams >= MAX_CAMERA_STREAMS) {
    return res.status(429).json({ error: "Trop de connexions vidéo simultanées. Réessayez plus tard." });
  }
  activeCameraStreams++;
  let released = false;
  const releaseStreamSlot = () => {
    if (!released) {
      released = true;
      activeCameraStreams = Math.max(0, activeCameraStreams - 1);
    }
  };

  const ffmpeg = process.env.FFMPEG_PATH || "ffmpeg";
  const args = [
    "-nostdin", "-hide_banner", "-loglevel", "error",
    "-rtsp_transport", "tcp", "-i", rtspUrl,
    "-an", "-vf", "fps=8,scale=w='min(1280,iw)':h=-2",
    "-q:v", "7", "-f", "image2pipe", "-vcodec", "mjpeg", "pipe:1",
  ];
  const child = spawn(ffmpeg, args, { stdio: ["ignore", "pipe", "ignore"] });
  let started = false;
  let closed = false;
  const failIfNotStarted = (status, message) => {
    if (started || closed) return;
    closed = true;
    res.status(status).json({ error: message });
  };
  const startTimeout = setTimeout(() => {
    child.kill("SIGTERM");
    failIfNotStarted(504, "La caméra ne répond pas au flux RTSP.");
  }, 15000);
  startTimeout.unref();

  child.stdout.on("data", (chunk) => {
    if (!started) {
      started = true;
      clearTimeout(startTimeout);
      res.status(200);
      res.set({
        "Content-Type": "application/octet-stream",
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "X-Accel-Buffering": "no",
      });
      res.flushHeaders();
    }
    if (!res.write(chunk)) child.stdout.pause();
  });
  res.on("drain", () => child.stdout.resume());
  child.once("error", () => {
    clearTimeout(startTimeout);
    failIfNotStarted(503, "Le relais vidéo ffmpeg est indisponible sur le serveur.");
  });
  child.once("close", () => {
    releaseStreamSlot();
    clearTimeout(startTimeout);
    if (!started) failIfNotStarted(502, "Impossible d'ouvrir le flux de la caméra.");
    else if (!res.writableEnded) res.end();
  });
  res.once("close", () => {
    releaseStreamSlot();
    closed = true;
    clearTimeout(startTimeout);
    if (child.exitCode === null && !child.killed) child.kill("SIGTERM");
  });
});

// Une image du direct peut être enregistrée depuis la plateforme.
router.post(
  "/surveillance/camera/capture",
  express.raw({ type: "image/jpeg", limit: "5mb" }),
  ah(async (req, res) => {
    const image = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (image.length < 4 || image[0] !== 0xff || image[1] !== 0xd8) {
      return res.status(400).json({ error: "Image JPEG absente ou invalide." });
    }
    try {
      const capture = await enregistrerCapture({
        cameraId: "tl-ipc633-a4",
        libelle: "Portail du lycée",
        jpegs: [image],
        delayMs: 1000,
      });
      res.status(201).json({ data: capture });
    } catch {
      res.status(400).json({ error: "Impossible de décoder cette image JPEG." });
    }
  })
);

// ---- Côté interface (censeur / admin) ----

const mapCapture = (r) => ({
  id: String(r.id),
  cameraId: r.camera_id,
  libelle: r.libelle,
  dateHeure: r.date_heure,
  nbImages: r.nb_images,
  gif: r.gif_path,
  vue: !!r.vue,
});

// Liste des captures (récentes d'abord).
router.get(
  "/surveillance/captures",
  ah(async (_req, res) => {
    const rows = await db.all("SELECT * FROM captures ORDER BY date_heure DESC LIMIT 200", []);
    res.json({ data: rows.map(mapCapture) });
  })
);

// Récupère le GIF d'une capture (image animée).
router.get(
  "/surveillance/captures/:id/gif",
  ah(async (req, res) => {
    const r = await db.get("SELECT * FROM captures WHERE id = ?", [req.params.id]);
    if (!r || !r.gif_path) return res.status(404).json({ error: "Capture introuvable." });
    const p = cheminGif(r.gif_path);
    if (!fs.existsSync(p)) return res.status(404).json({ error: "Fichier introuvable." });
    // Marque comme vue.
    await db.run("UPDATE captures SET vue = 1 WHERE id = ?", [req.params.id]);
    res.setHeader("Content-Type", "image/gif");
    fs.createReadStream(p).pipe(res);
  })
);

// Suppression d'une capture.
router.delete(
  "/surveillance/captures/:id",
  ah(async (req, res) => {
    const r = await db.get("SELECT * FROM captures WHERE id = ?", [req.params.id]);
    if (!r) return res.status(404).json({ error: "Capture introuvable." });
    if (r.gif_path) { try { fs.unlinkSync(cheminGif(r.gif_path)); } catch { /* déjà absent */ } }
    await db.run("DELETE FROM captures WHERE id = ?", [req.params.id]);
    res.json({ ok: true });
  })
);

export default router;

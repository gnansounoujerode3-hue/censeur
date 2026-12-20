// Construction de l'application Express (sans démarrage du serveur).
// Séparée de index.js pour pouvoir être importée par les tests (supertest)
// sans ouvrir de port, ni démarrer le WebSocket / MQTT.
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import dataRoutes from "./routes/data.routes.js";
import pointageRoutes from "./routes/pointage.routes.js";
import surveillanceRoutes from "./routes/surveillance.routes.js";
import { requireAuth, requireRole } from "./auth.js";
import { db } from "./db/adapter.js";
import { metricsMiddleware, renderMetrics } from "./metrics.js";

export function createApp() {
  const app = express();

  // Derrière un reverse proxy (Caddy/Nginx) : fait confiance au X-Forwarded-*.
  app.set("trust proxy", 1);

  app.use(express.json());
  app.use(cookieParser());
  app.use(metricsMiddleware);

  // CORS : liste d'origines autorisées (séparées par des virgules dans CLIENT_ORIGIN).
  const allowed = (process.env.CLIENT_ORIGIN || "http://localhost:4000")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  // Arena relaie l'aperçu de l'application sur https://4000-{sandboxId}.e2b.app.
  // On autorise seulement ce port et ce domaine, sans ouvrir CORS à toutes les origines.
  const arenaPreviewOrigin = /^https:\/\/4000-[a-z0-9-]+\.e2b\.app$/i;
  app.use(
    cors({
      origin(origin, cb) {
        // Pas d'origine (curl, same-origin), origine configurée ou aperçu Arena -> OK.
        if (!origin || allowed.includes(origin) || allowed.includes("*") || arenaPreviewOrigin.test(origin)) return cb(null, true);
        cb(new Error("Origine non autorisée par CORS."));
      },
      credentials: true,
    })
  );

  // ---- Sondes de santé (pour Docker / orchestrateur / monitoring) ----
  // Liveness : le process répond.
  app.get(["/healthz", "/api/health"], (_req, res) => res.json({ ok: true }));

  // Readiness : la base répond.
  app.get("/readyz", async (_req, res) => {
    try {
      await db.get("SELECT 1 AS ok", []);
      res.json({ ok: true, db: db.dialect });
    } catch (err) {
      res.status(503).json({ ok: false, error: err.message });
    }
  });

  // Métriques Prometheus.
  app.get("/metrics", (_req, res) => {
    res.set("Content-Type", "text/plain; version=0.0.4");
    res.send(renderMetrics());
  });

  // ---- Routes applicatives ----
  app.use("/api/auth", authRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/data", dataRoutes);
  app.use("/api", pointageRoutes);
  app.use("/api", surveillanceRoutes);

  app.get("/api/censeur/ping", requireAuth, requireRole("censeur"), (_req, res) =>
    res.json({ message: "Bonjour Censeur, accès autorisé." })
  );

  // 404 JSON pour les routes API inconnues.
  app.use("/api", (_req, res) => res.status(404).json({ error: "Route introuvable." }));

  // Gestionnaire d'erreurs centralisé (capte les rejets des handlers async).
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    console.error("[error]", err.message);
    if (res.headersSent) return;
    res.status(err.status || 500).json({ error: err.message || "Erreur serveur." });
  });

  return app;
}

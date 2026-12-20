// Point d'entrée : bootstrap du serveur HTTP + WebSocket + MQTT.
import "dotenv/config";
import http from "http";
import { createApp } from "./app.js";
import { verifyMailer } from "./mailer.js";
import { verifySms } from "./sms.js";
import { initRealtime } from "./realtime.js";
import { initMqtt, mqttStatus } from "./mqtt.js";
import { initDb } from "./db/init.js";
import { dialect } from "./db/adapter.js";

const PORT = process.env.PORT || 4100;

// On initialise le schéma AVANT de servir des requêtes.
await initDb();
console.log(`[db] Moteur : ${dialect}`);

const app = createApp();

// Serveur HTTP explicite pour partager le port entre Express et le WebSocket.
const server = http.createServer(app);
initRealtime(server);

server.listen(PORT, () => {
  console.log(`API LycéoSmart à l'écoute sur http://localhost:${PORT}`);
  verifyMailer();
  verifySms();
  initMqtt();
  console.log(`[mqtt] Statut : ${mqttStatus()}`);
});

// Arrêt propre (SIGTERM envoyé par Docker/orchestrateur lors d'un stop).
function shutdown(signal) {
  console.log(`\n[${signal}] Arrêt en cours…`);
  server.close(() => {
    console.log("Serveur HTTP fermé. Au revoir.");
    process.exit(0);
  });
  // Filet de sécurité si la fermeture traîne.
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// Diffusion temps réel des événements (pointages, points d'accès) via WebSocket.
// Le front s'y connecte pour afficher les pointages en direct.
import { WebSocketServer } from "ws";

let wss = null;

export function initRealtime(httpServer) {
  // On greffe le WebSocket sur le même serveur HTTP, chemin /ws.
  wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (socket) => {
    socket.send(JSON.stringify({ type: "hello", message: "Connecté au flux temps réel LycéoSmart." }));
  });

  console.log("[realtime] WebSocket prêt sur /ws");
}

// Diffuse un événement à tous les clients connectés.
export function broadcast(event) {
  if (!wss) return;
  const payload = JSON.stringify(event);
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(payload);
  }
}

export function clientsCount() {
  return wss ? wss.clients.size : 0;
}

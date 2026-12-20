// Hook de connexion au flux temps réel (WebSocket) du serveur.
// Reçoit les événements de pointage / alertes et les expose au composant.
import { useEffect, useRef, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL ?? "";
const WS_URL = API_URL
  ? new URL("/ws", API_URL).toString().replace(/^http/, "ws")
  : `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws`;

export interface PointageEvent {
  type: "pointage" | "pointage_refuse" | "alertes" | "hello" | "capture" | "scan_enrolement";
  presence?: {
    id: string;
    utilisateurNom: string;
    utilisateurType: "eleve" | "personnel";
    statut: "PRESENT" | "RETARD" | "ABSENT";
    type: "ARRIVEE" | "DEPART";
    pointAccesNom?: string | null;
    dateHeure: string;
  };
  capture?: { id: string; libelle: string | null; cameraId: string | null; nbImages: number };
  badgeUid?: string;
  raison?: string;
  crees?: Array<{ eleve: string; seuil: number }>;
  at?: string;
}

export function useRealtime() {
  const [connected, setConnected] = useState(false);
  const [events, setEvents] = useState<PointageEvent[]>([]);
  const [lastAlertes, setLastAlertes] = useState<PointageEvent | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let stopped = false;
    let retry: ReturnType<typeof setTimeout>;

    const connect = () => {
      if (stopped) return;
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => setConnected(true);
      ws.onclose = () => {
        setConnected(false);
        if (!stopped) retry = setTimeout(connect, 3000); // reconnexion auto
      };
      ws.onerror = () => ws.close();
      ws.onmessage = (msg) => {
        try {
          const data = JSON.parse(msg.data) as PointageEvent;
          if (data.type === "pointage" || data.type === "pointage_refuse" || data.type === "capture") {
            setEvents((prev) => [data, ...prev].slice(0, 50));
          } else if (data.type === "alertes") {
            setLastAlertes(data);
          }
        } catch {
          /* message ignoré */
        }
      };
    };

    connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      wsRef.current?.close();
    };
  }, []);

  return { connected, events, lastAlertes };
}

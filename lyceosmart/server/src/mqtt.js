// Connexion au broker MQTT : le backend s'abonne aux topics des bornes
// et transforme chaque scan reçu en pointage.
//
// Topic attendu (configurable) : lyceosmart/pointage
// Payload JSON publié par une borne RFID :
//   { "badgeUid": "A1B2C3D4", "pointAccesId": "1", "type": "ARRIVEE" }
//
// Si MQTT_URL n'est pas défini, le module reste inactif (le pointage se fait
// alors via l'API HTTP /api/pointage ou le simulateur en mode HTTP).
import mqtt from "mqtt";
import { enregistrerPointage } from "./pointage.js";

const MQTT_URL = process.env.MQTT_URL || "";
const TOPIC = process.env.MQTT_TOPIC || "lyceosmart/pointage";
const STATUS_TOPIC = process.env.MQTT_STATUS_TOPIC || "lyceosmart/statut";

let client = null;

export function initMqtt() {
  if (!MQTT_URL) {
    console.log("[mqtt] MQTT_URL non défini → broker désactivé (pointage via HTTP/simulateur).");
    return;
  }

  client = mqtt.connect(MQTT_URL, {
    username: process.env.MQTT_USERNAME || undefined,
    password: process.env.MQTT_PASSWORD || undefined,
    reconnectPeriod: 3000,
    clientId: `lyceosmart-server-${Math.random().toString(16).slice(2, 8)}`,
  });

  client.on("connect", () => {
    console.log(`[mqtt] Connecté à ${MQTT_URL}`);
    client.subscribe([TOPIC, STATUS_TOPIC], (err) => {
      if (err) console.error(`[mqtt] Abonnement échoué : ${err.message}`);
      else console.log(`[mqtt] Abonné aux topics : ${TOPIC}, ${STATUS_TOPIC}`);
    });
  });

  client.on("message", async (topic, message) => {
    let payload;
    try {
      payload = JSON.parse(message.toString());
    } catch {
      console.warn(`[mqtt] Message non-JSON ignoré sur ${topic}`);
      return;
    }

    if (topic === TOPIC) {
      try {
        const res = await enregistrerPointage(payload);
        if (!res.ok) console.warn(`[mqtt] Pointage refusé : ${res.refus}`);
      } catch (err) {
        console.error(`[mqtt] Erreur de pointage : ${err.message}`);
      }
    }
  });

  client.on("error", (err) => console.error(`[mqtt] Erreur : ${err.message}`));
  client.on("reconnect", () => console.log("[mqtt] Reconnexion…"));
}

export function mqttStatus() {
  if (!MQTT_URL) return "désactivé";
  return client?.connected ? "connecté" : "déconnecté";
}

// Simulateur de borne de pointage RFID.
// Émule des élèves/personnel qui badgent à l'entrée, soit via MQTT (si MQTT_URL
// défini), soit via l'API HTTP /api/pointage. Utile pour tester sans matériel.
//
// Usage :
//   node src/simulateur.js            # une vague de pointages
//   node src/simulateur.js --loop     # en continu (toutes les ~4 s)
import "dotenv/config";
import { db } from "./db/adapter.js";

const HTTP_URL = `http://localhost:${process.env.PORT || 4100}/api/pointage`;
const DEVICE_KEY = process.env.DEVICE_API_KEY || "borne-dev-key";
const MQTT_URL = process.env.MQTT_URL || "";
const TOPIC = process.env.MQTT_TOPIC || "lyceosmart/pointage";

const loop = process.argv.includes("--loop");

// Récupère tous les badges connus (élèves + personnel).
async function tousLesBadges() {
  const eleves = await db.all("SELECT badge_uid, nom, prenom FROM eleves WHERE badge_uid IS NOT NULL", []);
  const pers = await db.all("SELECT badge_uid, nom, prenom FROM personnel WHERE badge_uid IS NOT NULL", []);
  return [...eleves, ...pers].map((r) => ({ badgeUid: r.badge_uid, nom: `${r.nom} ${r.prenom}` }));
}

let mqttClient = null;
async function envoyer(scan) {
  if (MQTT_URL) {
    mqttClient.publish(TOPIC, JSON.stringify(scan));
    console.log(`[sim] MQTT → ${scan.badgeUid}`);
    return;
  }
  // Mode HTTP
  try {
    const res = await fetch(HTTP_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Device-Key": DEVICE_KEY },
      body: JSON.stringify(scan),
    });
    const data = await res.json();
    if (res.ok) console.log(`[sim] ✓ ${scan.badgeUid} → ${data.presence?.statut} (${data.presence?.utilisateurNom})`);
    else console.log(`[sim] ✗ ${scan.badgeUid} → ${data.error}`);
  } catch (err) {
    console.error(`[sim] Erreur HTTP : ${err.message}. Le serveur est-il démarré ?`);
  }
}

async function vague() {
  const badges = await tousLesBadges();
  // Ajoute parfois un badge inconnu pour tester le refus.
  if (Math.random() < 0.3) badges.push({ badgeUid: "DEADBEEF", nom: "Inconnu" });

  for (const b of badges) {
    await envoyer({
      badgeUid: b.badgeUid,
      pointAccesId: "1",
      type: "ARRIVEE",
    });
    await new Promise((r) => setTimeout(r, 250));
  }
}

async function main() {
  if (MQTT_URL) {
    const mqtt = (await import("mqtt")).default;
    mqttClient = mqtt.connect(MQTT_URL, {
      username: process.env.MQTT_USERNAME || undefined,
      password: process.env.MQTT_PASSWORD || undefined,
    });
    await new Promise((resolve) => mqttClient.on("connect", resolve));
    console.log(`[sim] Connecté au broker MQTT ${MQTT_URL}`);
  } else {
    console.log(`[sim] Mode HTTP → ${HTTP_URL}`);
  }

  await vague();
  if (loop) {
    setInterval(vague, 4000);
  } else {
    if (mqttClient) setTimeout(() => mqttClient.end(), 500);
    setTimeout(() => process.exit(0), 600);
  }
}

main();

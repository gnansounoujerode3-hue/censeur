// Service d'envoi de SMS.
// - Si Twilio est configuré (TWILIO_*) : envoi réel via l'API REST Twilio.
// - Sinon : mode console (le SMS est loggé), pratique en développement.
const {
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_FROM,
} = process.env;

const smsConfigured = Boolean(TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN && TWILIO_FROM);

export function smsStatus() {
  return smsConfigured ? "twilio" : "console";
}

export function verifySms() {
  if (smsConfigured) {
    console.log(`[sms] Twilio configuré (expéditeur ${TWILIO_FROM}).`);
  } else {
    console.log("[sms] Twilio non configuré → mode console (SMS loggés, non envoyés).");
  }
}

// Envoi d'un SMS. Retourne { sent: boolean, error?: string }.
export async function sendSms({ to, body }) {
  if (process.env.LYCEO_TEST === "1") return { sent: false, test: true };
  if (!to) return { sent: false, error: "Numéro de téléphone manquant." };

  if (!smsConfigured) {
    console.log(`\n[sms:console] SMS NON envoyé (Twilio absent).\n  À: ${to}\n  Message: ${body}\n`);
    return { sent: false, error: "SMS non configuré (mode console)." };
  }

  try {
    // Appel direct de l'API REST Twilio (pas de dépendance supplémentaire).
    const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`;
    const params = new URLSearchParams({ To: to, From: TWILIO_FROM, Body: body });
    const auth = Buffer.from(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`).toString("base64");

    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    if (!res.ok) {
      const errBody = await res.text();
      console.error(`[sms] Échec Twilio (${res.status}) : ${errBody.slice(0, 200)}`);
      return { sent: false, error: `Twilio ${res.status}` };
    }
    const data = await res.json();
    console.log(`[sms] SMS envoyé à ${to} (sid ${data.sid}).`);
    return { sent: true };
  } catch (err) {
    console.error(`[sms] Erreur d'envoi : ${err.message}`);
    return { sent: false, error: err.message };
  }
}

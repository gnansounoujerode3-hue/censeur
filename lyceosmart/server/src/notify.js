// Envoi effectif d'une alerte à un parent (email et/ou SMS) selon le canal,
// puis mise à jour de la traçabilité dans la table alertes.
import { db } from "./db/adapter.js";
import { sendMail, alerteAbsenceEmail, alerteAbsenceSms } from "./mailer.js";
import { sendSms } from "./sms.js";

// Récupère les coordonnées du parent à partir de l'élève (par id, sinon par nom).
async function findEleveContact({ eleveId, eleveNom }) {
  let row = null;
  if (eleveId) row = await db.get("SELECT * FROM eleves WHERE id = ?", [eleveId]);
  if (!row && eleveNom) {
    // "NOM Prénom" -> tente une correspondance simple sur le nom.
    row = await db.get(
      "SELECT * FROM eleves WHERE (nom || ' ' || prenom) = ? OR nom = ?",
      [eleveNom, eleveNom.split(" ")[0]]
    );
  }
  return row;
}

// Envoie une alerte déjà enregistrée (par id) et met à jour son statut d'envoi.
// Retourne { statut_envoi, email_envoye, sms_envoye, detail }.
export async function envoyerAlerte(alerteId) {
  const a = await db.get("SELECT * FROM alertes WHERE id = ?", [alerteId]);
  if (!a) throw new Error("Alerte introuvable.");

  const eleve = await findEleveContact({ eleveId: a.eleve_id, eleveNom: a.eleve_nom });
  const detail = [];
  let emailEnvoye = 0;
  let smsEnvoye = 0;

  const wantEmail = a.canal === "EMAIL" || a.canal === "BOTH";
  const wantSms = a.canal === "SMS" || a.canal === "BOTH";

  // --- Email ---
  if (wantEmail) {
    const to = eleve?.parent_email;
    if (!to) {
      detail.push("Email: aucune adresse parent.");
    } else {
      try {
        const mail = alerteAbsenceEmail({
          nomParent: eleve?.parent_nom,
          eleveNom: a.eleve_nom,
          classe: a.classe,
          message: a.message,
          nombreAbsences: a.nombre_absences,
        });
        const r = await sendMail({ to, ...mail });
        if (r.sent) { emailEnvoye = 1; detail.push(`Email: envoyé à ${to}.`); }
        else detail.push(`Email: non envoyé (${to}) — mode console / SMTP absent.`);
      } catch (err) {
        detail.push(`Email: échec — ${err.message}`);
      }
    }
  }

  // --- SMS ---
  if (wantSms) {
    const to = eleve?.parent_tel;
    if (!to) {
      detail.push("SMS: aucun numéro parent.");
    } else {
      const body = alerteAbsenceSms({ eleveNom: a.eleve_nom, message: a.message });
      const r = await sendSms({ to, body });
      if (r.sent) { smsEnvoye = 1; detail.push(`SMS: envoyé à ${to}.`); }
      else detail.push(`SMS: non envoyé (${to}) — ${r.error || "indisponible"}.`);
    }
  }

  // --- Statut global ---
  const attendus = (wantEmail ? 1 : 0) + (wantSms ? 1 : 0);
  const reussis = emailEnvoye + smsEnvoye;
  let statut = "ECHEC";
  if (reussis > 0 && reussis === attendus) statut = "ENVOYE";
  else if (reussis > 0) statut = "PARTIEL";

  await db.run(
    `UPDATE alertes SET statut_envoi = ?, email_envoye = ?, sms_envoye = ?, detail_envoi = ? WHERE id = ?`,
    [statut, emailEnvoye, smsEnvoye, detail.join(" "), alerteId]
  );

  return { statut_envoi: statut, email_envoye: emailEnvoye, sms_envoye: smsEnvoye, detail: detail.join(" ") };
}

// Service d'envoi d'emails via SMTP (Nodemailer).
// - Si SMTP_HOST est configuré : envoi réel.
// - Sinon : mode "console" (le contenu est loggé), pratique en développement.
import nodemailer from "nodemailer";

const {
  SMTP_HOST,
  SMTP_PORT = "587",
  SMTP_SECURE = "false",
  SMTP_USER,
  SMTP_PASS,
  SMTP_FROM = "LycéoSmart <no-reply@lyceosmart.bj>",
} = process.env;

const smtpConfigured = Boolean(SMTP_HOST);

let transporter = null;
if (smtpConfigured) {
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: String(SMTP_SECURE).toLowerCase() === "true",
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined,
  });
}

// Vérifie la connexion SMTP au démarrage (log informatif, non bloquant).
export async function verifyMailer() {
  if (!smtpConfigured) {
    console.log("[mailer] SMTP non configuré → mode console (emails loggés, non envoyés).");
    return;
  }
  try {
    await transporter.verify();
    console.log(`[mailer] SMTP prêt (${SMTP_HOST}:${SMTP_PORT}).`);
  } catch (err) {
    console.warn(`[mailer] ⚠ Connexion SMTP impossible : ${err.message}`);
    console.warn("[mailer] Les emails seront loggés en console à la place.");
    transporter = null; // bascule en mode console si la connexion échoue
  }
}

// Envoi générique. Retourne { sent: boolean }.
export async function sendMail({ to, subject, html, text }) {
  // En mode test, on n'émet rien et on ne log rien (sortie de test propre).
  if (process.env.LYCEO_TEST === "1") return { sent: false, test: true };
  if (!transporter) {
    // Mode console (dev ou SMTP indisponible).
    console.log(
      `\n[mailer:console] Email NON envoyé (SMTP absent).\n  À: ${to}\n  Objet: ${subject}\n  Texte:\n${text || "(html uniquement)"}\n`
    );
    return { sent: false };
  }
  const info = await transporter.sendMail({ from: SMTP_FROM, to, subject, html, text });
  console.log(`[mailer] Email envoyé à ${to} — "${subject}".`);
  // Avec un SMTP de test (Ethereal), une URL de prévisualisation est disponible.
  const preview = nodemailer.getTestMessageUrl?.(info);
  if (preview) console.log(`[mailer] Prévisualisation : ${preview}`);
  return { sent: true, preview };
}

// ---------- Templates ----------
const brandWrap = (title, bodyHtml) => `
  <div style="background:#f1f5f9;padding:32px 0;font-family:Segoe UI,Arial,sans-serif;">
    <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
      <div style="background:linear-gradient(135deg,#10b981,#0d9488);padding:24px 28px;">
        <h1 style="margin:0;color:#fff;font-size:20px;">🎓 LycéoSmart</h1>
        <p style="margin:4px 0 0;color:#d1fae5;font-size:13px;">Système de gestion scolaire</p>
      </div>
      <div style="padding:28px;color:#334155;font-size:15px;line-height:1.6;">
        <h2 style="margin:0 0 12px;font-size:18px;color:#0f172a;">${title}</h2>
        ${bodyHtml}
      </div>
      <div style="padding:16px 28px;background:#f8fafc;border-top:1px solid #e2e8f0;color:#94a3b8;font-size:12px;">
        © ${new Date().getFullYear()} LycéoSmart — Bénin. Cet email est automatique, merci de ne pas y répondre.
      </div>
    </div>
  </div>`;

export function resetPasswordEmail({ prenom, link, ttlMinutes }) {
  const subject = "Réinitialisation de votre mot de passe LycéoSmart";
  const html = brandWrap(
    "Réinitialisation du mot de passe",
    `<p>Bonjour ${prenom || ""},</p>
     <p>Vous avez demandé à réinitialiser votre mot de passe. Cliquez sur le bouton ci-dessous
     (lien valable <strong>${ttlMinutes} minutes</strong>) :</p>
     <p style="text-align:center;margin:28px 0;">
       <a href="${link}" style="background:#10b981;color:#fff;text-decoration:none;padding:12px 24px;border-radius:10px;font-weight:600;display:inline-block;">
         Réinitialiser mon mot de passe
       </a>
     </p>
     <p style="font-size:13px;color:#64748b;">Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :<br>
     <a href="${link}" style="color:#0d9488;word-break:break-all;">${link}</a></p>
     <p style="font-size:13px;color:#64748b;">Si vous n'êtes pas à l'origine de cette demande, ignorez cet email :
     votre mot de passe restera inchangé.</p>`
  );
  const text =
    `Bonjour ${prenom || ""},\n\n` +
    `Réinitialisez votre mot de passe (lien valable ${ttlMinutes} min) :\n${link}\n\n` +
    `Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.`;
  return { subject, html, text };
}

export function passwordChangedEmail({ prenom }) {
  const subject = "Votre mot de passe LycéoSmart a été modifié";
  const html = brandWrap(
    "Mot de passe modifié",
    `<p>Bonjour ${prenom || ""},</p>
     <p>Nous vous confirmons que votre mot de passe vient d'être <strong>modifié avec succès</strong>.
     Par sécurité, toutes vos sessions ont été déconnectées.</p>
     <p style="font-size:13px;color:#64748b;">Si vous n'êtes pas à l'origine de ce changement,
     contactez immédiatement l'administration de votre établissement.</p>`
  );
  const text =
    `Bonjour ${prenom || ""},\n\n` +
    `Votre mot de passe LycéoSmart a été modifié avec succès. Toutes vos sessions ont été déconnectées.\n\n` +
    `Si vous n'êtes pas à l'origine de ce changement, contactez l'administration.`;
  return { subject, html, text };
}

export function alerteAbsenceEmail({ nomParent, eleveNom, classe, message, nombreAbsences }) {
  const subject = `Alerte absences — ${eleveNom}`;
  const html = brandWrap(
    "Alerte d'absence",
    `<p>Bonjour ${nomParent || "cher parent"},</p>
     <p>Nous vous informons d'une situation concernant votre enfant
     <strong>${eleveNom}</strong>${classe ? ` (classe ${classe})` : ""} :</p>
     <p style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:12px 16px;color:#b91c1c;">
       ${message}
     </p>
     ${nombreAbsences ? `<p>Nombre d'absences cumulées : <strong>${nombreAbsences}</strong>.</p>` : ""}
     <p>Nous vous remercions de prendre contact avec le censorat afin de régulariser la situation.</p>`
  );
  const text =
    `Bonjour ${nomParent || "cher parent"},\n\n` +
    `Situation concernant votre enfant ${eleveNom}${classe ? ` (${classe})` : ""} :\n` +
    `${message}\n` +
    (nombreAbsences ? `Absences cumulées : ${nombreAbsences}.\n` : "") +
    `\nMerci de contacter le censorat pour régulariser la situation.`;
  return { subject, html, text };
}

export function alerteAbsenceSms({ eleveNom, message }) {
  return `LyceoSmart - Alerte: ${eleveNom}. ${message} Merci de contacter le censorat.`;
}

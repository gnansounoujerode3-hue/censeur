// Construit les jeux de données des rapports à partir de la base réelle.
// Chaque builder (async) renvoie { title, periode, columns, rows, summary }.
import { db } from "../db/adapter.js";

const TYPE_LABELS = {
  PROF_ADJOINT: "Prof. Adjoint",
  PROF_CERTIFIE: "Prof. Certifié",
  CP: "Conseiller Péd.",
  ADMINISTRATIF: "Administratif",
};

const num = (v) => Number(v) || 0;

function periodeLabel(dateDebut, dateFin) {
  if (dateDebut && dateFin) return `Du ${dateDebut} au ${dateFin}`;
  return `Généré le ${new Date().toLocaleDateString("fr-FR")}`;
}

function presenceWhere(dateDebut, dateFin) {
  const cond = [];
  const params = [];
  if (dateDebut) { cond.push("date_heure >= ?"); params.push(`${dateDebut}T00:00:00.000Z`); }
  if (dateFin) { cond.push("date_heure <= ?"); params.push(`${dateFin}T23:59:59.999Z`); }
  return { clause: cond.length ? "AND " + cond.join(" AND ") : "", params };
}

// 1) Rapport mensuel de présence (par élève, filtrable par classe).
async function presenceMensuelle({ classe, dateDebut, dateFin }) {
  const eleves =
    classe && classe !== "all"
      ? await db.all("SELECT * FROM eleves WHERE classe = ? ORDER BY nom", [classe])
      : await db.all("SELECT * FROM eleves ORDER BY classe, nom", []);

  const { clause, params } = presenceWhere(dateDebut, dateFin);
  const rows = [];
  for (const e of eleves) {
    const nomComplet = `${e.nom} ${e.prenom}`;
    const stat = await db.all(
      `SELECT statut, COUNT(*) c FROM presences
       WHERE utilisateur_type='eleve' AND (utilisateur_nom = ? OR utilisateur_id = ?) ${clause}
       GROUP BY statut`,
      [nomComplet, String(e.id), ...params]
    );
    const g = (s) => num(stat.find((x) => x.statut === s)?.c);
    const presents = g("PRESENT");
    const retards = g("RETARD");
    const absents = g("ABSENT");
    const total = presents + retards + absents;
    const taux = total ? Math.round(((presents + retards) / total) * 100) : 0;
    rows.push([e.matricule, nomComplet, e.classe, presents, retards, absents, `${taux}%`]);
  }

  const totAbs = rows.reduce((a, r) => a + r[5], 0);
  const totRet = rows.reduce((a, r) => a + r[4], 0);
  return {
    title: "Rapport mensuel de présence",
    periode: periodeLabel(dateDebut, dateFin) + (classe && classe !== "all" ? ` — Classe ${classe}` : " — Toutes classes"),
    columns: ["Matricule", "Élève", "Classe", "Présents", "Retards", "Absents", "Taux"],
    rows,
    summary: [
      ["Élèves", String(rows.length)],
      ["Total retards", String(totRet)],
      ["Total absences", String(totAbs)],
    ],
  };
}

// 2) Relevé de ponctualité du personnel.
async function ponctualitePersonnel() {
  const personnel = await db.all("SELECT * FROM personnel ORDER BY nom", []);
  const rows = [];
  for (const p of personnel) {
    const pres = await db.all(
      "SELECT statut FROM presences WHERE utilisateur_type='personnel' AND utilisateur_id = ?",
      [String(p.id)]
    );
    const retards = pres.filter((x) => x.statut === "RETARD").length;
    const absences = pres.filter((x) => x.statut === "ABSENT").length;
    const heuresEffectuees = Math.max(p.volume_hebdo - retards, 0);
    const ecart = heuresEffectuees - p.volume_hebdo;
    rows.push([
      `${p.nom} ${p.prenom}`,
      TYPE_LABELS[p.type] || p.type,
      `${p.volume_hebdo}h`,
      `${heuresEffectuees}h`,
      `${ecart >= 0 ? "+" : ""}${ecart}h`,
      String(retards),
      String(absences),
    ]);
  }
  return {
    title: "Relevé de ponctualité du personnel",
    periode: periodeLabel(),
    columns: ["Personnel", "Type", "Vol. obligatoire", "Heures effectuées", "Écart", "Retards", "Absences"],
    rows,
    summary: [["Effectif", String(rows.length)]],
  };
}

// 3) Statistiques d'accès (points d'accès).
async function statistiquesAcces() {
  const points = await db.all("SELECT * FROM points_acces", []);
  const rows = points.map((p) => [
    p.libelle,
    p.etat,
    p.dernier_evenement ? new Date(p.dernier_evenement).toLocaleString("fr-FR") : "—",
  ]);
  const ouverts = points.filter((p) => p.etat === "OUVERT").length;
  return {
    title: "Statistiques d'accès",
    periode: periodeLabel(),
    columns: ["Point d'accès", "État", "Dernier événement"],
    rows,
    summary: [
      ["Points d'accès", String(points.length)],
      ["Ouverts", String(ouverts)],
      ["Fermés", String(points.length - ouverts)],
    ],
  };
}

// 4) Tableau de bord synthétique (indicateurs clés).
async function synthese({ dateDebut, dateFin }) {
  const totalEleves = num((await db.get("SELECT COALESCE(SUM(effectif),0) s FROM classes", [])).s);
  const totalPersonnel = num((await db.get("SELECT COUNT(*) c FROM personnel", [])).c);
  const totalClasses = num((await db.get("SELECT COUNT(*) c FROM classes", [])).c);
  const { clause, params } = presenceWhere(dateDebut, dateFin);
  const presE = await db.all(
    `SELECT statut, COUNT(*) c FROM presences WHERE utilisateur_type='eleve' ${clause} GROUP BY statut`,
    params
  );
  const g = (s) => num(presE.find((x) => x.statut === s)?.c);
  const presents = g("PRESENT") + g("RETARD");
  const alertes = num((await db.get("SELECT COUNT(*) c FROM alertes", [])).c);
  const alertesEnvoyees = num(
    (await db.get("SELECT COUNT(*) c FROM alertes WHERE statut_envoi IN ('ENVOYE','PARTIEL')", [])).c
  );

  const rows = [
    ["Nombre de classes", String(totalClasses)],
    ["Effectif élèves", String(totalEleves)],
    ["Effectif personnel", String(totalPersonnel)],
    ["Pointages élèves (présents/retards)", String(presents)],
    ["Absences élèves enregistrées", String(g("ABSENT"))],
    ["Alertes créées", String(alertes)],
    ["Alertes envoyées", String(alertesEnvoyees)],
  ];
  return {
    title: "Tableau de bord synthétique",
    periode: periodeLabel(dateDebut, dateFin),
    columns: ["Indicateur", "Valeur"],
    rows,
    summary: [],
  };
}

const BUILDERS = {
  "presence-mensuelle": presenceMensuelle,
  "ponctualite-personnel": ponctualitePersonnel,
  "statistiques-acces": statistiquesAcces,
  "synthese": synthese,
};

export async function buildReport(type, opts = {}) {
  const builder = BUILDERS[type];
  if (!builder) throw new Error(`Type de rapport inconnu : ${type}`);
  return builder(opts);
}

export const REPORT_TYPES = Object.keys(BUILDERS);

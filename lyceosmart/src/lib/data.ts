// Couche d'accès aux données métier via l'API (remplace mockData.ts).
import { apiFetch, downloadFile, fetchBlobUrl } from "./api";
import type {
  Eleve, Personnel, Presence, Alerte, ClasseScolaire,
  EmploiDuTemps, CahierTexte, DevoirSurveille, PointAcces, StatistiquesJour,
} from "../types";

// Toutes les réponses ont la forme { data: ... }
async function get<T>(path: string): Promise<T> {
  const res = await apiFetch<{ data: T }>(path);
  return res.data;
}

// ---- Lectures ----
export const fetchClasses = () => get<ClasseScolaire[]>("/api/data/classes");
export const fetchEleves = (classe?: string) =>
  get<Eleve[]>(`/api/data/eleves${classe ? `?classe=${encodeURIComponent(classe)}` : ""}`);
export const fetchEleve = (id: string) => get<Eleve>(`/api/data/eleves/${id}`);
export const fetchPersonnel = () => get<Personnel[]>("/api/data/personnel");

export interface PersonnelPonctualite extends Personnel {
  heuresEffectuees: number;
  retards: number;
  absences: number;
}
export const fetchPonctualitePersonnel = () =>
  get<PersonnelPonctualite[]>("/api/data/personnel/ponctualite");
export const fetchPresences = (type?: "eleve" | "personnel") =>
  get<Presence[]>(`/api/data/presences${type ? `?type=${type}` : ""}`);
export const fetchAlertes = () => get<Alerte[]>("/api/data/alertes");
export const fetchEmploiTemps = (enseignantId?: string) =>
  get<EmploiDuTemps[]>(`/api/data/emploi-temps${enseignantId ? `?enseignantId=${enseignantId}` : ""}`);
export const fetchCahiersTexte = (enseignantId?: string) =>
  get<CahierTexte[]>(`/api/data/cahiers-texte${enseignantId ? `?enseignantId=${enseignantId}` : ""}`);
export const fetchDevoirsSurveilles = () => get<DevoirSurveille[]>("/api/data/devoirs-surveilles");
export const fetchPointsAcces = () => get<PointAcces[]>("/api/data/points-acces");
export const fetchStatsJour = () => get<StatistiquesJour>("/api/data/stats/jour");

// ---- Écritures (censeur sauf cahier de texte: censeur+enseignant) ----
export const createEleve = (body: Partial<Eleve>) =>
  apiFetch<{ data: Eleve }>("/api/data/eleves", { method: "POST", body: JSON.stringify(body) });
export const updateEleve = (id: string, body: Partial<Eleve>) =>
  apiFetch<{ data: Eleve }>(`/api/data/eleves/${id}`, { method: "PUT", body: JSON.stringify(body) });
export const deleteEleve = (id: string) =>
  apiFetch(`/api/data/eleves/${id}`, { method: "DELETE" });

export const createPersonnel = (body: Partial<Personnel>) =>
  apiFetch<{ data: Personnel }>("/api/data/personnel", { method: "POST", body: JSON.stringify(body) });
export const updatePersonnel = (id: string, body: Partial<Personnel>) =>
  apiFetch<{ data: Personnel }>(`/api/data/personnel/${id}`, { method: "PUT", body: JSON.stringify(body) });
export const deletePersonnel = (id: string) =>
  apiFetch(`/api/data/personnel/${id}`, { method: "DELETE" });

export const createAlerte = (body: Partial<Alerte>) =>
  apiFetch<{ data: Alerte }>("/api/data/alertes", { method: "POST", body: JSON.stringify(body) });
export const updateAlerte = (id: string, body: Partial<Alerte>) =>
  apiFetch<{ data: Alerte }>(`/api/data/alertes/${id}`, { method: "PUT", body: JSON.stringify(body) });
export const renvoyerAlerte = (id: string) =>
  apiFetch<{ data: Alerte }>(`/api/data/alertes/${id}/renvoyer`, { method: "POST" });

export interface VerifSeuilsResult {
  seuils: number[];
  crees: Array<{
    id: number; eleve: string; seuil: number; nombreAbsences: number;
    statut_envoi: string; email_envoye: number; sms_envoye: number; detail: string;
  }>;
}
export const verifierSeuils = () =>
  apiFetch<{ data: VerifSeuilsResult }>("/api/data/alertes/verifier-seuils", { method: "POST" });

export const createCahierTexte = (body: Partial<CahierTexte>) =>
  apiFetch<{ data: CahierTexte }>("/api/data/cahiers-texte", { method: "POST", body: JSON.stringify(body) });

export const updatePointAcces = (id: string, etat: "OUVERT" | "FERME") =>
  apiFetch<{ data: PointAcces }>(`/api/data/points-acces/${id}`, { method: "PUT", body: JSON.stringify({ etat }) });

// ---- Export de rapports (PDF / Excel) ----
export type ReportType =
  | "presence-mensuelle"
  | "ponctualite-personnel"
  | "statistiques-acces"
  | "synthese";

export interface ReportOptions {
  format: "pdf" | "excel";
  classe?: string;
  dateDebut?: string;
  dateFin?: string;
}

export function downloadReport(type: ReportType, opts: ReportOptions): Promise<void> {
  const params = new URLSearchParams({ format: opts.format });
  if (opts.classe && opts.classe !== "all") params.set("classe", opts.classe);
  if (opts.dateDebut) params.set("dateDebut", opts.dateDebut);
  if (opts.dateFin) params.set("dateFin", opts.dateFin);
  const ext = opts.format === "excel" ? "xlsx" : "pdf";
  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `lyceosmart_${type}_${stamp}.${ext}`;
  return downloadFile(`/api/data/reports/${type}?${params.toString()}`, filename);
}

// ---- Espace technique (admin développeur) ----
export interface SystemInfo {
  db: string;
  node: string;
  uptimeSeconds: number;
  memoryMb: number;
  hostname: string;
  platform: string;
  counts: Record<string, number>;
  roles: Record<string, number>;
}
export const fetchSystemInfo = () =>
  apiFetch<{ data: SystemInfo }>("/api/admin/system").then((r) => r.data);

// ---- Administration système (admin) ----
export interface ConfigAlertes { seuils: number[]; canal: string; heureLimite: string; }
export const fetchParametres = () =>
  apiFetch<{ data: ConfigAlertes }>("/api/admin/parametres").then((r) => r.data);
export const updateParametres = (body: { seuils?: string; canal?: string; heureLimite?: string }) =>
  apiFetch<{ data: ConfigAlertes }>("/api/admin/parametres", { method: "PUT", body: JSON.stringify(body) });

export const fetchDernierScan = () =>
  apiFetch<{ data: { badgeUid: string; at: string } | null }>("/api/admin/scan/dernier").then((r) => r.data);
// Active/désactive le mode "capture du prochain badge" sur les bornes.
export const activerCaptureBadge = () =>
  apiFetch("/api/admin/scan/capture", { method: "POST" });
export const desactiverCaptureBadge = () =>
  apiFetch("/api/admin/scan/capture", { method: "DELETE" });
export const assignerBadge = (personneType: "eleve" | "personnel", personneId: string, badgeUid: string) =>
  apiFetch("/api/admin/badge", { method: "PUT", body: JSON.stringify({ personneType, personneId, badgeUid }) });

// ---- Surveillance (caméra TP-Link du portail) ----
export interface CameraStatus {
  model: string;
  configured: boolean;
  protocol: string | null;
}
export const fetchCameraStatus = () =>
  apiFetch<{ data: CameraStatus }>("/api/surveillance/camera/status").then((r) => r.data);
export const sauvegarderCaptureCamera = (image: Blob) =>
  apiFetch<{ data: Capture }>("/api/surveillance/camera/capture", {
    method: "POST",
    headers: { "Content-Type": "image/jpeg" },
    body: image,
  });

export interface Capture {
  id: string; cameraId: string | null; libelle: string | null;
  dateHeure: string; nbImages: number; gif: string; vue: boolean;
}
export const fetchCaptures = () =>
  apiFetch<{ data: Capture[] }>("/api/surveillance/captures").then((r) => r.data);
export const captureGifUrl = (id: string) =>
  fetchBlobUrl(`/api/surveillance/captures/${id}/gif`);
export const supprimerCapture = (id: string) =>
  apiFetch(`/api/surveillance/captures/${id}`, { method: "DELETE" });

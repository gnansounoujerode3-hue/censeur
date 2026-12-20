// Types pour le système de gestion du censorat

export type UserRole = 'ADMIN' | 'CENSEUR' | 'ENSEIGNANT' | 'PARENT';
export type PersonnelType = 'PROF_ADJOINT' | 'PROF_CERTIFIE' | 'CP' | 'ADMINISTRATIF';
export type PresenceType = 'ARRIVEE' | 'DEPART';
export type PresenceStatus = 'PRESENT' | 'ABSENT' | 'RETARD';
export type AlertChannel = 'SMS' | 'EMAIL' | 'BOTH';

export interface User {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  role: UserRole;
  avatar?: string;
}

export interface Eleve {
  id: string;
  matricule: string;
  nom: string;
  prenom: string;
  classe: string;
  dateNaissance: string;
  contactParent: {
    telephone: string;
    email: string;
    nomParent: string;
  };
  badgeUid: string;
  photo?: string;
}

export interface Personnel {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  grade: string;
  type: PersonnelType;
  volumeHebdo: number;
  badgeUid: string;
  matieres?: string[];
  photo?: string;
}

export interface Presence {
  id: string;
  utilisateurId: string;
  utilisateurNom: string;
  utilisateurType: 'eleve' | 'personnel';
  dateHeure: string;
  type: PresenceType;
  statut: PresenceStatus;
  pointAccesId: string;
  pointAccesNom: string;
  synchro: boolean;
}

export interface Alerte {
  id: string;
  eleveId: string;
  eleveNom: string;
  classe: string;
  message: string;
  canal: AlertChannel;
  dateEnvoi: string;
  accuseReception: boolean;
  nombreAbsences: number;
  origine?: 'MANUELLE' | 'AUTO';
  statutEnvoi?: 'EN_ATTENTE' | 'ENVOYE' | 'PARTIEL' | 'ECHEC';
  emailEnvoye?: boolean;
  smsEnvoye?: boolean;
  detailEnvoi?: string;
  seuil?: number;
}

export interface ClasseScolaire {
  id: string;
  nom: string;
  niveau: string;
  effectif: number;
}

export interface EmploiDuTemps {
  id: string;
  enseignantId: string;
  enseignantNom: string;
  classeId: string;
  classeNom: string;
  matiere: string;
  salle: string;
  jour: 'Lundi' | 'Mardi' | 'Mercredi' | 'Jeudi' | 'Vendredi' | 'Samedi';
  heureDebut: string;
  heureFin: string;
}

export interface CahierTexte {
  id: string;
  enseignantId: string;
  classeId: string;
  matiere: string;
  date: string;
  contenu: string;
  referenceProgram: string;
  pourcentageAvancement: number;
}

export interface DevoirSurveille {
  id: string;
  classeId: string;
  classeNom: string;
  matiere: string;
  date: string;
  nombreCopies: number;
  resultatsSaisis: boolean;
}

export interface PointAcces {
  id: string;
  libelle: string;
  etat: 'OUVERT' | 'FERME';
  dernierEvenement?: string;
}

export interface StatistiquesJour {
  presentsEleves: number;
  absentsEleves: number;
  retardsEleves: number;
  totalEleves: number;
  presentsPersonnel: number;
  absentsPersonnel: number;
  retardsPersonnel: number;
  totalPersonnel: number;
  alertesEnvoyees: number;
  tauxPresenceEleves: number;
  tauxPonctualitePersonnel: number;
}

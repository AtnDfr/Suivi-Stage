/** Date au format ISO `YYYY-MM-DD`. */
export type DateISO = string;

export type PlayId = string;
export type TuteurId = string;
export type SujetId = string;
export type StagiaireId = string;
export type StageId = string;

export interface Personne {
  nom: string;
  /** Adresse e-mail, absente tant qu'elle n'est pas connue. */
  email?: string;
}

export interface Play {
  /** Identifiant stable (le slug d'URL du Playstore). Jamais le libellé. */
  id: PlayId;
  nom: string;
  leaders: Personne[];
  /** Mention affichée quand le play n'a pas de leader nommé. */
  noteLeaders?: string;
}

export interface Tuteur {
  id: TuteurId;
  personne: Personne;
  /** Un tuteur peut être rattaché à plusieurs plays. */
  plays: PlayId[];
  /** Nombre maximal de stagiaires simultanés. `null` = non renseigné. */
  capacite: number | null;
  /** Date à partir de laquelle le tuteur est disponible. `null` = non renseignée. */
  dateDispo: DateISO | null;
  /** Mots-clés d'expertise (scope ou sous-play), servent au classement. */
  expertise: string[];
  actif: boolean;
}

export type StatutSujet = 'brouillon' | 'ouvert' | 'pourvu' | 'cloture';

export interface Sujet {
  id: SujetId;
  titre: string;
  description: string;
  playId: PlayId;
  motsCles: string[];
  statut: StatutSujet;
}

export interface Stagiaire {
  id: StagiaireId;
  nom: string;
  prenom: string;
  ecole: string;
  dateDebut: DateISO;
  dateFin: DateISO;
}

export type StatutStage = 'propose' | 'confirme' | 'annule';

/** Attribution d'un sujet et d'un tuteur à un stagiaire. */
export interface Stage {
  id: StageId;
  stagiaireId: StagiaireId;
  sujetId: SujetId;
  tuteurId: TuteurId;
  statut: StatutStage;
  /** Vrai dès que la convention a été générée côté CAB : toute modification devient sensible. */
  conventionGeneree: boolean;
}

/** Profils attribuables à un utilisateur ; ils se cumulent. */
export type Profil = 'admin' | 'rh' | 'responsable';

/** Droits élémentaires. Chaque profil en regroupe plusieurs (voir `Config.profils`). */
export type Droit = 'piloter' | 'attribuer' | 'gererSujets' | 'gererTuteurs' | 'administrer';

export interface DefinitionProfil {
  libelle: string;
  droits: Droit[];
  /** `tous` : sur tous les plays ; `sesPlays` : limité aux plays de l'utilisateur. */
  portee: 'tous' | 'sesPlays';
}

export interface Utilisateur {
  email: string;
  nom: string;
  profils: Profil[];
  /** Plays de l'utilisateur, qui bornent les profils de portée `sesPlays`. */
  plays: PlayId[];
}

export interface Config {
  /** Capacité appliquée quand celle du tuteur n'est pas renseignée. */
  capaciteParDefaut: number;
  /** Fenêtre (en jours) des « arrivées prochaines » dans les KPI. */
  joursArriveesProchaines: number;
  /** Fenêtre glissante (en jours) sur laquelle on compte les places libres des tuteurs. */
  horizonDisponibiliteJours: number;
  /** Ce que chaque profil permet. Réglable sans toucher au code. */
  profils: Record<Profil, DefinitionProfil>;
}

/** Instantané complet des données, tel que fourni par une source de données. */
export interface Donnees {
  plays: Play[];
  tuteurs: Tuteur[];
  sujets: Sujet[];
  stagiaires: Stagiaire[];
  stages: Stage[];
  utilisateurs: Utilisateur[];
}

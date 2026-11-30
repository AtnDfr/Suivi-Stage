import type { Donnees, Stage, Stagiaire, Sujet, Tuteur, Utilisateur } from '../types';

/**
 * Accès aux données. Deux implémentations prévues : `MockDataSource` (démo, en mémoire)
 * et `SharePointDataSource` (listes SharePoint, lot 3).
 * Chaque `enregistrer*` est un upsert sur l'identifiant : jamais de ligne en double.
 */
export interface DataSource {
  charger(): Promise<Donnees>;
  enregistrerStage(stage: Stage): Promise<void>;
  enregistrerTuteur(tuteur: Tuteur): Promise<void>;
  enregistrerSujet(sujet: Sujet): Promise<void>;
  enregistrerStagiaire(stagiaire: Stagiaire): Promise<void>;
  /** Upsert sur l'e-mail ; `emailAvant` permet de corriger une adresse. */
  enregistrerUtilisateur(utilisateur: Utilisateur, emailAvant?: string): Promise<void>;
  supprimerUtilisateur(email: string): Promise<void>;
  nouvelId(prefixe: string): string;
}

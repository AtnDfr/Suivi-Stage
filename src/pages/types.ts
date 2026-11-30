import type { DataSource } from '../adapters/DataSource';
import type { Config, DateISO, Donnees, Utilisateur } from '../types';

/** Ce que chaque page reçoit de l'application. */
export interface ContextePage {
  donnees: Donnees;
  config: Config;
  source: DataSource;
  utilisateur: Utilisateur;
  aujourdhui: DateISO;
  recharger: () => Promise<void>;
}

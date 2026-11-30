import type { Donnees, Stage, Stagiaire, Sujet, Tuteur, Utilisateur } from '../types';
import type { DataSource } from './DataSource';

function upsert<T extends { id: string }>(liste: T[], element: T): T[] {
  return liste.some((e) => e.id === element.id)
    ? liste.map((e) => (e.id === element.id ? element : e))
    : [...liste, element];
}

/** Source en mémoire pour la démo et les tests d'intégration. */
export class MockDataSource implements DataSource {
  private donnees: Donnees;
  private compteur = 0;

  constructor(initiales: Donnees) {
    this.donnees = structuredClone(initiales);
  }

  async charger(): Promise<Donnees> {
    return structuredClone(this.donnees);
  }

  async enregistrerStage(stage: Stage): Promise<void> {
    this.donnees = { ...this.donnees, stages: upsert(this.donnees.stages, stage) };
  }

  async enregistrerTuteur(tuteur: Tuteur): Promise<void> {
    this.donnees = { ...this.donnees, tuteurs: upsert(this.donnees.tuteurs, tuteur) };
  }

  async enregistrerSujet(sujet: Sujet): Promise<void> {
    this.donnees = { ...this.donnees, sujets: upsert(this.donnees.sujets, sujet) };
  }

  async enregistrerStagiaire(stagiaire: Stagiaire): Promise<void> {
    this.donnees = { ...this.donnees, stagiaires: upsert(this.donnees.stagiaires, stagiaire) };
  }

  async enregistrerUtilisateur(utilisateur: Utilisateur, emailAvant?: string): Promise<void> {
    const cle = (emailAvant ?? utilisateur.email).toLowerCase();
    const autres = this.donnees.utilisateurs.filter((u) => u.email.toLowerCase() !== cle);
    const index = this.donnees.utilisateurs.findIndex((u) => u.email.toLowerCase() === cle);
    const utilisateurs = [...autres];
    utilisateurs.splice(index === -1 ? autres.length : index, 0, utilisateur);
    this.donnees = { ...this.donnees, utilisateurs };
  }

  async supprimerUtilisateur(email: string): Promise<void> {
    const cle = email.toLowerCase();
    this.donnees = { ...this.donnees, utilisateurs: this.donnees.utilisateurs.filter((u) => u.email.toLowerCase() !== cle) };
  }

  nouvelId(prefixe: string): string {
    this.compteur += 1;
    return `${prefixe}-${Date.now().toString(36)}-${this.compteur}`;
  }
}

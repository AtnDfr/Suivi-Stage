import type { Play, PlayId, Utilisateur } from '../types';

/**
 * Habilitations côté appli. Elles servent l'ergonomie (ce que chacun voit et peut faire) :
 * la sécurité réelle reste portée par les permissions du site SharePoint.
 */

export function trouverUtilisateur(email: string, utilisateurs: Utilisateur[]): Utilisateur | undefined {
  const cible = email.trim().toLowerCase();
  return utilisateurs.find((u) => u.email.toLowerCase() === cible);
}

export function playsVisibles(utilisateur: Utilisateur, plays: Play[]): Play[] {
  if (utilisateur.role === 'rh') return plays;
  return plays.filter((p) => utilisateur.plays.includes(p.id));
}

/** Gérer un play = ajouter ou modifier ses sujets et ses tuteurs. */
export function peutGererPlay(utilisateur: Utilisateur, playId: PlayId): boolean {
  return utilisateur.role === 'rh' || utilisateur.plays.includes(playId);
}

/** Attribuer un stagiaire à un sujet et un tuteur est réservé à la RH. */
export function peutAttribuer(utilisateur: Utilisateur): boolean {
  return utilisateur.role === 'rh';
}

import type { Sujet, Tuteur } from '../types';

/** Contrôles de saisie d'une fiche tuteur. Renvoie la liste des problèmes (vide = valide). */
export function validerFicheTuteur(tuteur: Tuteur): string[] {
  const erreurs: string[] = [];
  if (tuteur.personne.nom.trim() === '') erreurs.push('Le nom est obligatoire.');
  if (tuteur.plays.length === 0) erreurs.push('Au moins un play est obligatoire.');
  if (tuteur.capacite !== null && (!Number.isInteger(tuteur.capacite) || tuteur.capacite < 1)) {
    erreurs.push('La capacité doit être un entier supérieur ou égal à 1.');
  }
  return erreurs;
}

export function validerFicheSujet(sujet: Sujet): string[] {
  const erreurs: string[] = [];
  if (sujet.titre.trim() === '') erreurs.push('Le titre est obligatoire.');
  if (sujet.playId === '') erreurs.push('Le play est obligatoire.');
  return erreurs;
}

/** « AIOps, AI for Data » → ['AIOps', 'AI for Data'] (sans vides ni doublons). */
export function decouperMotsCles(texte: string): string[] {
  return [...new Set(texte.split(',').map((m) => m.trim()).filter((m) => m !== ''))];
}

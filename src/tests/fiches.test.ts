import { describe, expect, it } from 'vitest';
import { decouperMotsCles, validerFicheSujet, validerFicheTuteur } from '../engine';
import { sujet, tuteur } from './fixtures';

describe('Fiches', () => {
  it('une fiche tuteur valide ne remonte aucune erreur, capacité vide comprise', () => {
    expect(validerFicheTuteur(tuteur('t1', { capacite: null }))).toEqual([]);
  });

  it('refuse un tuteur sans nom, sans play ou avec une capacité invalide', () => {
    expect(validerFicheTuteur(tuteur('t1', { personne: { nom: ' ' }, plays: [], capacite: 0 }))).toHaveLength(3);
    expect(validerFicheTuteur(tuteur('t1', { capacite: 1.5 }))).toHaveLength(1);
  });

  it('refuse un sujet sans titre', () => {
    expect(validerFicheSujet(sujet('s1', { titre: '' }))).toEqual(['Le titre est obligatoire.']);
  });

  it('découpe les mots-clés saisis', () => {
    expect(decouperMotsCles(' AIOps, AI for Data,, AIOps ')).toEqual(['AIOps', 'AI for Data']);
  });
});

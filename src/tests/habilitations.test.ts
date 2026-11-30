import { describe, expect, it } from 'vitest';
import { aLeDroit, peutRetirer, playsAvecDroit, playsVisibles, validerUtilisateur } from '../engine';
import plays from '../data/plays.json';
import type { Play, Utilisateur } from '../types';
import { config } from './fixtures';

const tous = plays as Play[];
const u = (profils: Utilisateur['profils'], playsIds: string[] = [], email = 'x@exemple.fr'): Utilisateur => ({
  email,
  nom: 'X',
  profils,
  plays: playsIds,
});

describe('Droits par profil', () => {
  it('la RH pilote et attribue sur tous les plays, mais ne saisit pas les sujets', () => {
    const rh = u(['rh']);
    expect(aLeDroit(rh, 'attribuer', config, 'semantic-layer')).toBe(true);
    expect(aLeDroit(rh, 'piloter', config)).toBe(true);
    expect(aLeDroit(rh, 'gererSujets', config, 'semantic-layer')).toBe(false);
    expect(aLeDroit(rh, 'administrer', config)).toBe(false);
    expect(playsVisibles(rh, tous, config)).toHaveLength(14);
  });

  it('un responsable gère sujets et tuteurs de ses plays seulement, et n’attribue pas', () => {
    const resp = u(['responsable'], ['agent-security']);
    expect(aLeDroit(resp, 'gererSujets', config, 'agent-security')).toBe(true);
    expect(aLeDroit(resp, 'gererSujets', config, 'semantic-layer')).toBe(false);
    expect(aLeDroit(resp, 'attribuer', config)).toBe(false);
    expect(aLeDroit(resp, 'piloter', config)).toBe(false);
    expect(playsVisibles(resp, tous, config).map((p) => p.id)).toEqual(['agent-security']);
  });

  it('un responsable sans play n’a aucun droit', () => {
    expect(aLeDroit(u(['responsable']), 'gererSujets', config)).toBe(false);
  });

  it('l’admin a tous les droits partout', () => {
    const admin = u(['admin']);
    for (const d of ['piloter', 'attribuer', 'gererSujets', 'gererTuteurs', 'administrer'] as const) {
      expect(aLeDroit(admin, d, config, 'ai-for-all')).toBe(true);
    }
  });

  it('les profils se cumulent : RH partout + sujets sur son seul play', () => {
    const cumul = u(['rh', 'responsable'], ['km-unstructured-data']);
    expect(aLeDroit(cumul, 'attribuer', config, 'semantic-layer')).toBe(true);
    expect(playsAvecDroit(cumul, 'gererSujets', tous, config).map((p) => p.id)).toEqual(['km-unstructured-data']);
  });
});

describe('Gestion des utilisateurs', () => {
  const existants = [u(['admin'], [], 'admin@exemple.fr'), u(['rh'], [], 'rh@exemple.fr')];

  it('accepte un nouveau responsable avec ses plays', () => {
    expect(validerUtilisateur(u(['responsable'], ['agent-security'], 'n@exemple.fr'), existants, config)).toEqual([]);
  });

  it('refuse un responsable sans play, un e-mail invalide, l’absence de profil', () => {
    expect(validerUtilisateur(u(['responsable'], [], 'n@exemple.fr'), existants, config)).toEqual([
      'Choisissez au moins un play pour ce profil.',
    ]);
    expect(validerUtilisateur(u([], [], 'pas-un-email'), existants, config)).toHaveLength(2);
  });

  it('refuse un doublon d’e-mail, sauf pour la personne elle-même', () => {
    expect(validerUtilisateur(u(['rh'], [], 'RH@exemple.fr'), existants, config)).toEqual(['Cet utilisateur existe déjà.']);
    expect(validerUtilisateur(u(['rh'], [], 'rh@exemple.fr'), existants, config, 'rh@exemple.fr')).toEqual([]);
  });

  it('il doit toujours rester un admin', () => {
    expect(validerUtilisateur(u(['rh'], [], 'admin@exemple.fr'), existants, config, 'admin@exemple.fr')).toEqual([
      'Il doit rester au moins un admin.',
    ]);
    expect(peutRetirer('admin@exemple.fr', existants)).toBe(false);
    expect(peutRetirer('rh@exemple.fr', existants)).toBe(true);
  });
});

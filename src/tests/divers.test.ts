import { describe, expect, it } from 'vitest';
import { kpisPlay, kpisRH, normaliserCapacite, peutAttribuer, peutGererPlay, playsVisibles } from '../engine';
import plays from '../data/plays.json';
import type { Play, Utilisateur } from '../types';
import { config, donnees, stage, stagiaire, sujet, tuteur } from './fixtures';

describe('Reprise des capacités saisies en texte libre', () => {
  it.each([
    ['1', 1],
    ['2', 2],
    ['1 max', 1],
    ['un', 1],
    ['Un seul', 1],
    ['une seule', 1],
    ['deux', 2],
    ['Deux max', 2],
  ])('« %s » → %s', (texte, attendu) => {
    expect(normaliserCapacite(texte)).toBe(attendu);
  });

  it.each(['pas spécifié', 'Non', '', 'un chacun', '0'])('« %s » → non reconnu, à compléter', (texte) => {
    expect(normaliserCapacite(texte)).toBeNull();
  });

  it('une valeur absente reste absente', () => {
    expect(normaliserCapacite(null)).toBeNull();
  });
});

describe('Habilitations', () => {
  const tous = plays as Play[];
  const rh: Utilisateur = { email: 'rh@x', nom: 'RH', role: 'rh', plays: [] };
  const resp: Utilisateur = { email: 'r@x', nom: 'R', role: 'responsable', plays: ['agent-security'] };

  it('la RH voit les 14 plays et peut attribuer', () => {
    expect(playsVisibles(rh, tous)).toHaveLength(14);
    expect(peutAttribuer(rh)).toBe(true);
  });

  it('un responsable ne voit et ne gère que ses plays, et n’attribue pas', () => {
    expect(playsVisibles(resp, tous).map((p) => p.id)).toEqual(['agent-security']);
    expect(peutGererPlay(resp, 'agent-security')).toBe(true);
    expect(peutGererPlay(resp, 'semantic-layer')).toBe(false);
    expect(peutAttribuer(resp)).toBe(false);
  });
});

describe('Référentiel des plays', () => {
  it('contient 14 plays aux identifiants uniques', () => {
    expect(plays).toHaveLength(14);
    expect(new Set(plays.map((p) => p.id)).size).toBe(14);
  });

  it('chaque play a au moins un leader ou une mention explicite', () => {
    for (const p of plays as Play[]) expect(p.leaders.length > 0 || p.noteLeaders !== undefined).toBe(true);
  });
});

describe('KPI', () => {
  const d = donnees({
    plays: [{ id: 'play-a', nom: 'A', leaders: [] }],
    tuteurs: [tuteur('t1', { capacite: 1 }), tuteur('t2', { capacite: 2, dateDispo: null })],
    sujets: [sujet('s1'), sujet('s2'), sujet('s3', { statut: 'brouillon' })],
    stagiaires: [
      stagiaire('a', { dateDebut: '2027-01-10', dateFin: '2027-06-30' }),
      stagiaire('b', { dateDebut: '2027-02-04', dateFin: '2027-07-31' }),
    ],
    stages: [
      stage('st1', { stagiaireId: 'a', sujetId: 's1', tuteurId: 't1' }),
      stage('st2', { stagiaireId: 'b', sujetId: 's2', tuteurId: 't2', statut: 'propose' }),
    ],
  });
  const aujourdhui = '2027-02-01';

  it('par play : statuts, stages en cours, arrivées sous 7 jours, places libres', () => {
    const k = kpisPlay('play-a', d, config, aujourdhui);
    expect(k.sujetsParStatut).toEqual({ brouillon: 1, ouvert: 1, pourvu: 1, cloture: 0 });
    expect(k.stagesEnCours.map((s) => s.stage.id)).toEqual(['st1']);
    expect(k.arriveesProchaines.map((s) => s.stage.id)).toEqual(['st2']);
    expect(k.sujetsSansStagiaire).toEqual([]);
    expect(k.tuteurs.map((t) => [t.tuteur.id, t.placesLibres])).toEqual([
      ['t1', 0],
      ['t2', 1],
    ]);
  });

  it('global RH : tuteurs pleins, avec place, fiches à compléter', () => {
    const k = kpisRH(d, config, aujourdhui);
    expect([k.tuteursPleins, k.tuteursAvecPlace]).toEqual([1, 1]);
    expect(k.fichesACompleter.map((t) => t.id)).toEqual(['t2']);
  });
});

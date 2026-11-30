import { describe, expect, it } from 'vitest';
import { evaluerTuteur, evaluerTuteurs, libelleMotif, repartirTuteurs } from '../engine';
import { config, donnees, stagiaire, sujet, tuteur } from './fixtures';

const ctx = { sujet: sujet('s1', { motsCles: ['AIOps', 'Use case development'] }), stagiaire: stagiaire('a') };

describe('Filtres d’éligibilité', () => {
  it('exclut un tuteur disponible seulement après l’arrivée du stagiaire', () => {
    const ev = evaluerTuteur(tuteur('t1', { dateDispo: '2027-03-01' }), ctx, donnees(), config);
    expect(ev.eligible).toBe(false);
    expect(ev.motifs).toEqual([{ code: 'indisponible', dateDispo: '2027-03-01' }]);
    expect(libelleMotif(ev.motifs[0]!)).toBe('disponible à partir du 01/03/2027');
  });

  it('accepte un tuteur disponible le jour même de l’arrivée', () => {
    expect(evaluerTuteur(tuteur('t1', { dateDispo: '2027-02-01' }), ctx, donnees(), config).eligible).toBe(true);
  });

  it('exclut un tuteur qui n’est pas sur le play du sujet', () => {
    const ev = evaluerTuteur(tuteur('t1', { plays: ['play-b'] }), ctx, donnees(), config);
    expect(ev.motifs).toEqual([{ code: 'hors_play' }]);
  });

  it('exclut un tuteur inactif', () => {
    expect(evaluerTuteur(tuteur('t1', { actif: false }), ctx, donnees(), config).motifs).toEqual([{ code: 'inactif' }]);
  });

  it('capacité et dispo non renseignées : capacité par défaut, éligible, fiche à compléter', () => {
    const ev = evaluerTuteur(tuteur('t1', { capacite: null, dateDispo: null }), ctx, donnees(), config);
    expect(ev.eligible).toBe(true);
    expect(ev.capacite).toBe(1);
    expect(ev.aCompleter).toEqual(['capacite', 'dateDispo']);
  });

  it('cumule les motifs plutôt que de s’arrêter au premier', () => {
    const ev = evaluerTuteur(tuteur('t1', { plays: ['play-b'], dateDispo: '2028-01-01' }), ctx, donnees(), config);
    expect(ev.motifs.map((m) => m.code)).toEqual(['hors_play', 'indisponible']);
  });
});

describe('Classement des tuteurs', () => {
  it('à éligibilité égale, l’expertise qui correspond au sujet passe devant', () => {
    const d = donnees({
      tuteurs: [
        tuteur('t1', { personne: { nom: 'Alpha' } }),
        tuteur('t2', { personne: { nom: 'Bravo' }, expertise: ['aiops'] }),
        tuteur('t3', { personne: { nom: 'Charlie' }, expertise: ['AIOps', 'Use case development'] }),
      ],
    });
    expect(evaluerTuteurs(ctx, d, config).map((e) => e.tuteur.id)).toEqual(['t3', 't2', 't1']);
  });

  it('puis le nombre de places restantes', () => {
    const d = donnees({ tuteurs: [tuteur('t1', { capacite: 1 }), tuteur('t2', { capacite: 3 })] });
    expect(evaluerTuteurs(ctx, d, config).map((e) => e.tuteur.id)).toEqual(['t2', 't1']);
  });
});

describe('Tuteurs proposés', () => {
  it('écarte les tuteurs hors play et inactifs, met à part les indisponibles du play', () => {
    const d = donnees({
      tuteurs: [
        tuteur('ok'),
        tuteur('futur', { dateDispo: '2027-06-01' }),
        tuteur('ailleurs', { plays: ['play-b'] }),
        tuteur('parti', { actif: false }),
      ],
    });
    const r = repartirTuteurs(evaluerTuteurs(ctx, d, config));
    expect(r.eligibles.map((e) => e.tuteur.id)).toEqual(['ok']);
    expect(r.indisponiblesDuPlay.map((e) => e.tuteur.id)).toEqual(['futur']);
  });
});

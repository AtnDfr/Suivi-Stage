import { describe, expect, it } from 'vitest';
import { evaluerTuteur, evaluerTuteurs, validerAttribution, changerStatutStage } from '../engine';
import { config, donnees, stage, stagiaire, sujet, tuteur } from './fixtures';

describe('Capacité tuteur — le bug de l’ancienne appli', () => {
  const d = donnees({
    tuteurs: [tuteur('t1', { capacite: 1 })],
    sujets: [sujet('s1'), sujet('s2')],
    stagiaires: [stagiaire('a'), stagiaire('b')],
    stages: [stage('st1', { stagiaireId: 'a', sujetId: 's1', tuteurId: 't1' })],
  });

  it('un tuteur à capacité 1 déjà pris n’est plus éligible sur la même période', () => {
    const ev = evaluerTuteur(d.tuteurs[0]!, { sujet: d.sujets[1]!, stagiaire: d.stagiaires[1]! }, d, config);
    expect(ev.eligible).toBe(false);
    expect(ev.motifs).toContainEqual({ code: 'complet', charge: 1, capacite: 1 });
  });

  it('la seconde attribution est refusée', () => {
    const r = validerAttribution({ stagiaireId: 'b', sujetId: 's2', tuteurId: 't1' }, d, config);
    expect(r.ok).toBe(false);
    expect(r.erreurs.map((e) => e.code)).toContain('tuteur_non_eligible');
  });

  it('il reste visible dans la liste, mais après les éligibles', () => {
    const d2 = { ...d, tuteurs: [...d.tuteurs, tuteur('t2')] };
    const liste = evaluerTuteurs({ sujet: d.sujets[1]!, stagiaire: d.stagiaires[1]! }, d2, config);
    expect(liste.map((e) => [e.tuteur.id, e.eligible])).toEqual([
      ['t2', true],
      ['t1', false],
    ]);
  });

  it('une annulation libère la place', () => {
    const d2 = { ...d, stages: changerStatutStage(d.stages, 'st1', 'annule') };
    const r = validerAttribution({ stagiaireId: 'b', sujetId: 's2', tuteurId: 't1' }, d2, config);
    expect(r.ok).toBe(true);
  });

  it('une capacité de 2 accepte un second stagiaire, pas un troisième', () => {
    const d2 = { ...d, tuteurs: [tuteur('t1', { capacite: 2 })], sujets: [...d.sujets, sujet('s3')] };
    d2.stagiaires = [...d.stagiaires, stagiaire('c')];
    expect(validerAttribution({ stagiaireId: 'b', sujetId: 's2', tuteurId: 't1' }, d2, config).ok).toBe(true);
    d2.stages = [...d2.stages, stage('st2', { stagiaireId: 'b', sujetId: 's2', tuteurId: 't1' })];
    expect(validerAttribution({ stagiaireId: 'c', sujetId: 's3', tuteurId: 't1' }, d2, config).ok).toBe(false);
  });

  it('la capacité s’entend sur des périodes qui se chevauchent : un stage qui suit est accepté', () => {
    const d2 = { ...d, stagiaires: [stagiaire('a'), stagiaire('b', { dateDebut: '2027-09-01', dateFin: '2028-02-28' })] };
    expect(validerAttribution({ stagiaireId: 'b', sujetId: 's2', tuteurId: 't1' }, d2, config).ok).toBe(true);
  });

  it('un tuteur multi-plays est compté globalement, tous plays confondus', () => {
    const d2 = donnees({
      tuteurs: [tuteur('t1', { capacite: 1, plays: ['play-a', 'play-b'] })],
      sujets: [sujet('s1', { playId: 'play-a' }), sujet('s2', { playId: 'play-b' })],
      stagiaires: [stagiaire('a'), stagiaire('b')],
      stages: [stage('st1', { stagiaireId: 'a', sujetId: 's1', tuteurId: 't1' })],
    });
    const r = validerAttribution({ stagiaireId: 'b', sujetId: 's2', tuteurId: 't1' }, d2, config);
    expect(r.erreurs).toContainEqual({ code: 'tuteur_non_eligible', motifs: [{ code: 'complet', charge: 1, capacite: 1 }] });
  });

  it('un stage simplement proposé compte déjà dans la charge', () => {
    const d2 = { ...d, stages: changerStatutStage(d.stages, 'st1', 'propose') };
    expect(validerAttribution({ stagiaireId: 'b', sujetId: 's2', tuteurId: 't1' }, d2, config).ok).toBe(false);
  });
});

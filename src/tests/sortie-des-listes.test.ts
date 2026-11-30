import { describe, expect, it } from 'vitest';
import {
  appliquerAttribution,
  changerStatutStage,
  evaluerTuteurs,
  playsAvecSujetsAttribuables,
  repartirStagiaires,
  repartirTuteurs,
  sujetsAttribuables,
} from '../engine';
import type { Donnees } from '../types';
import { config, donnees, stagiaire, sujet, tuteur } from './fixtures';

const base = donnees({
  plays: [
    { id: 'play-a', nom: 'A', leaders: [] },
    { id: 'play-b', nom: 'B', leaders: [] },
  ],
  tuteurs: [tuteur('solo', { capacite: 1 }), tuteur('duo', { capacite: 2 })],
  sujets: [sujet('s1'), sujet('s2'), sujet('s3'), sujet('b1', { playId: 'play-b' })],
  stagiaires: [stagiaire('x'), stagiaire('y'), stagiaire('z')],
});

const eligibles = (d: Donnees, sujetId: string, stagiaireId: string) =>
  repartirTuteurs(
    evaluerTuteurs(
      { sujet: d.sujets.find((s) => s.id === sujetId)!, stagiaire: d.stagiaires.find((s) => s.id === stagiaireId)! },
      d,
      config,
    ),
  ).eligibles.map((e) => e.tuteur.id);

describe('Un sujet attribué sort de la liste', () => {
  it('dès qu’il est attribué (même seulement proposé), et y revient si le stage est annulé', () => {
    const d = { ...base, stages: appliquerAttribution({ stagiaireId: 'x', sujetId: 's1', tuteurId: 'duo' }, base.stages, 'st1') };
    expect(sujetsAttribuables(d).map((s) => s.id)).not.toContain('s1');
    const annule = { ...d, stages: changerStatutStage(d.stages, 'st1', 'annule') };
    expect(sujetsAttribuables(annule).map((s) => s.id)).toContain('s1');
  });
});

describe('Un tuteur attribué sort de la liste quand sa capacité est atteinte', () => {
  it('capacité 1 : il sort dès la première attribution', () => {
    expect(eligibles(base, 's2', 'y')).toContain('solo');
    const d = { ...base, stages: appliquerAttribution({ stagiaireId: 'x', sujetId: 's1', tuteurId: 'solo' }, base.stages, 'st1') };
    expect(eligibles(d, 's2', 'y')).not.toContain('solo');
  });

  it('capacité 2 : il reste après la première, sort après la seconde', () => {
    let stages = appliquerAttribution({ stagiaireId: 'x', sujetId: 's1', tuteurId: 'duo' }, base.stages, 'st1');
    expect(eligibles({ ...base, stages }, 's2', 'y')).toContain('duo');
    stages = appliquerAttribution({ stagiaireId: 'y', sujetId: 's2', tuteurId: 'duo' }, stages, 'st2');
    expect(eligibles({ ...base, stages }, 's3', 'z')).not.toContain('duo');
  });
});

describe('Attribution en deux étapes : play, puis sujet', () => {
  it('ne propose que les plays qui ont encore un sujet libre', () => {
    const stages = appliquerAttribution({ stagiaireId: 'x', sujetId: 'b1', tuteurId: 'duo' }, base.stages, 'st1');
    const r = playsAvecSujetsAttribuables({ ...base, stages });
    expect(r.map((p) => p.playId)).toEqual(['play-a']);
    expect(r[0]!.sujets.map((s) => s.id)).toEqual(['s1', 's2', 's3']);
  });
});

describe('Rangement des stagiaires', () => {
  it('à attribuer, à confirmer, confirmés ; un stage annulé remet le stagiaire à attribuer', () => {
    let stages = appliquerAttribution({ stagiaireId: 'x', sujetId: 's1', tuteurId: 'duo' }, base.stages, 'st1');
    stages = appliquerAttribution({ stagiaireId: 'y', sujetId: 's2', tuteurId: 'duo' }, stages, 'st2');
    stages = changerStatutStage(stages, 'st2', 'confirme');
    const r = repartirStagiaires(base.stagiaires, stages);
    expect([r.aAttribuer, r.aConfirmer, r.confirmes].map((l) => l.map((s) => s.id))).toEqual([['z'], ['x'], ['y']]);
    const r2 = repartirStagiaires(base.stagiaires, changerStatutStage(stages, 'st1', 'annule'));
    expect(r2.aAttribuer.map((s) => s.id)).toEqual(['x', 'z']);
  });
});

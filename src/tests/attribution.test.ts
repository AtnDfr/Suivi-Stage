import { describe, expect, it } from 'vitest';
import { appliquerAttribution, statutEffectifSujet, sujetsAttribuables, validerAttribution } from '../engine';
import { config, donnees, stage, stagiaire, sujet, tuteur } from './fixtures';

const base = donnees({
  tuteurs: [tuteur('t1', { capacite: 1 }), tuteur('t2', { capacite: 1 })],
  sujets: [sujet('s1'), sujet('s2'), sujet('s3', { statut: 'brouillon' })],
  stagiaires: [stagiaire('a'), stagiaire('b')],
  stages: [stage('st1', { stagiaireId: 'a', sujetId: 's1', tuteurId: 't1' })],
});

describe('Un sujet = un stage', () => {
  it('un sujet déjà attribué n’est plus proposé', () => {
    expect(sujetsAttribuables(base).map((s) => s.id)).toEqual(['s2']);
  });

  it('attribuer un sujet déjà pris est refusé', () => {
    const r = validerAttribution({ stagiaireId: 'b', sujetId: 's1', tuteurId: 't2' }, base, config);
    expect(r.erreurs.map((e) => e.code)).toEqual(['sujet_pris']);
  });

  it('un sujet en brouillon ne peut pas être attribué', () => {
    const r = validerAttribution({ stagiaireId: 'b', sujetId: 's3', tuteurId: 't2' }, base, config);
    expect(r.erreurs).toEqual([{ code: 'sujet_non_ouvert', statut: 'brouillon' }]);
  });

  it('un sujet ouvert avec un stage confirmé s’affiche « pourvu »', () => {
    expect(statutEffectifSujet(base.sujets[0]!, base.stages)).toBe('pourvu');
    expect(statutEffectifSujet(base.sujets[1]!, base.stages)).toBe('ouvert');
  });
});

describe('Un stagiaire = un stage actif', () => {
  it('un stagiaire déjà affecté ne peut pas recevoir un second stage', () => {
    const r = validerAttribution({ stagiaireId: 'a', sujetId: 's2', tuteurId: 't2' }, base, config);
    expect(r.erreurs.map((e) => e.code)).toEqual(['stagiaire_deja_affecte']);
  });
});

describe('Modifier = mettre à jour la ligne', () => {
  it('changer de tuteur met à jour le stage existant, sans en créer un second', () => {
    const demande = { stageId: 'st1', stagiaireId: 'a', sujetId: 's1', tuteurId: 't2' };
    expect(validerAttribution(demande, base, config).ok).toBe(true);
    const stages = appliquerAttribution(demande, base.stages, 'nouveau');
    expect(stages).toHaveLength(1);
    expect(stages[0]).toMatchObject({ id: 'st1', tuteurId: 't2', statut: 'confirme' });
  });

  it('le stage modifié ne compte pas dans la charge de son propre tuteur', () => {
    const demande = { stageId: 'st1', stagiaireId: 'a', sujetId: 's2', tuteurId: 't1' };
    expect(validerAttribution(demande, base, config).ok).toBe(true);
  });

  it('une création ajoute une ligne « proposée »', () => {
    const stages = appliquerAttribution({ stagiaireId: 'b', sujetId: 's2', tuteurId: 't2' }, base.stages, 'st2');
    expect(stages).toHaveLength(2);
    expect(stages[1]).toEqual({
      id: 'st2',
      stagiaireId: 'b',
      sujetId: 's2',
      tuteurId: 't2',
      statut: 'propose',
      conventionGeneree: false,
    });
  });

  it('modifier un stage dont la convention est générée avertit, sans bloquer', () => {
    const d = { ...base, stages: [{ ...base.stages[0]!, conventionGeneree: true }] };
    const r = validerAttribution({ stageId: 'st1', stagiaireId: 'a', sujetId: 's1', tuteurId: 't2' }, d, config);
    expect(r.ok).toBe(true);
    expect(r.avertissements).toContainEqual({ code: 'convention_generee' });
  });

  it('modifier un stage inconnu est refusé', () => {
    const r = validerAttribution({ stageId: 'x', stagiaireId: 'b', sujetId: 's2', tuteurId: 't2' }, base, config);
    expect(r.erreurs.map((e) => e.code)).toContain('stage_inconnu');
  });
});

describe('Données tuteur incomplètes', () => {
  it('l’attribution passe mais signale la fiche à compléter', () => {
    const d = { ...base, tuteurs: [tuteur('t3', { capacite: null })] };
    const r = validerAttribution({ stagiaireId: 'b', sujetId: 's2', tuteurId: 't3' }, d, config);
    expect(r.ok).toBe(true);
    expect(r.avertissements).toEqual([{ code: 'donnees_tuteur_a_completer', champs: ['capacite'] }]);
  });
});

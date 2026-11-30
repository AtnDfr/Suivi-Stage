import { describe, expect, it } from 'vitest';
import { MockDataSource } from '../adapters/MockDataSource';
import { attribuer, changerStatut } from '../adapters/operations';
import { donneesDemo } from '../data/mock/donneesDemo';
import { evaluerTuteurs } from '../engine';
import { config } from './fixtures';

const aujourdhui = '2026-12-01';

describe('Opérations sur la source de données', () => {
  it('attribuer enregistre une seule ligne, et le tuteur pris disparaît des éligibles', async () => {
    const source = new MockDataSource(donneesDemo(aujourdhui));
    const r = await attribuer(source, { stagiaireId: 'c', sujetId: 'su2', tuteurId: 't1' }, config);
    // t1 porte déjà st1 (stagiaire a) sur une période qui chevauche celle de c.
    expect(r.ok).toBe(false);

    const ok = await attribuer(source, { stagiaireId: 'c', sujetId: 'su2', tuteurId: 't2' }, config);
    expect(ok.ok).toBe(true);
    const d = await source.charger();
    expect(d.stages.filter((s) => s.stagiaireId === 'c')).toHaveLength(1);

    // t2 a une capacité de 2 : il porte st2 et le nouveau stage, il est désormais complet.
    const sujet = d.sujets.find((s) => s.id === 'su3')!;
    const paul = d.stagiaires.find((s) => s.id === 'd')!;
    const t2 = evaluerTuteurs({ sujet, stagiaire: paul }, d, config).find((e) => e.tuteur.id === 't2')!;
    expect(t2.eligible).toBe(false);
  });

  it('la relecture avant écriture bloque une attribution devenue invalide', async () => {
    const source = new MockDataSource(donneesDemo(aujourdhui));
    // t5 (capacité 1) est libéré, puis deux attributions visent t5 l'une après l'autre :
    // la seconde relit les données, voit t5 complet et échoue.
    await changerStatut(source, 'st3', 'annule');
    const premiere = await attribuer(source, { stagiaireId: 'c', sujetId: 'su6', tuteurId: 't5' }, config);
    const seconde = await attribuer(source, { stagiaireId: 'd', sujetId: 'su3', tuteurId: 't5' }, config);
    expect(premiere.ok).toBe(true);
    expect(seconde.ok).toBe(false);
  });

  it('modifier un stage met à jour la ligne et avertit si la convention est partie', async () => {
    const source = new MockDataSource(donneesDemo(aujourdhui));
    const r = await attribuer(source, { stageId: 'st1', stagiaireId: 'a', sujetId: 'su1', tuteurId: 't2' }, config);
    expect(r.ok).toBe(true);
    expect(r.avertissements).toContainEqual({ code: 'convention_generee' });
    const d = await source.charger();
    expect(d.stages.filter((s) => s.stagiaireId === 'a')).toEqual([
      expect.objectContaining({ id: 'st1', tuteurId: 't2' }),
    ]);
  });
});

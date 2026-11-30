import { appliquerAttribution, validerAttribution, type DemandeAttribution, type ResultatValidation } from '../engine';
import type { Config, StageId, StatutStage } from '../types';
import type { DataSource } from './DataSource';

/**
 * Attribue (ou modifie) un stage en relisant les données juste avant d'écrire :
 * si quelqu'un d'autre a pris le tuteur ou le sujet entre-temps, la validation échoue
 * au lieu d'écrire une attribution devenue invalide.
 */
export async function attribuer(
  source: DataSource,
  demande: DemandeAttribution,
  config: Config,
): Promise<ResultatValidation & { stageId?: StageId }> {
  const fraiches = await source.charger();
  const resultat = validerAttribution(demande, fraiches, config);
  if (!resultat.ok) return resultat;

  const id = demande.stageId ?? source.nouvelId('stage');
  const stages = appliquerAttribution(demande, fraiches.stages, id);
  const stage = stages.find((s) => s.id === id);
  if (stage !== undefined) await source.enregistrerStage(stage);
  return { ...resultat, stageId: id };
}

export async function changerStatut(source: DataSource, stageId: StageId, statut: StatutStage): Promise<void> {
  const { stages } = await source.charger();
  const stage = stages.find((s) => s.id === stageId);
  if (stage !== undefined) await source.enregistrerStage({ ...stage, statut });
}

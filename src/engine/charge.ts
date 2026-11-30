import type { Config, Donnees, Stage, StageId, Stagiaire, Tuteur, TuteurId } from '../types';
import { chevauchent, type Periode } from './dates';

/** Un stage compte dans la charge tant qu'il n'est pas annulé. */
export function estActif(stage: Stage): boolean {
  return stage.statut !== 'annule';
}

export function periodeDuStagiaire(stagiaire: Stagiaire): Periode {
  return { debut: stagiaire.dateDebut, fin: stagiaire.dateFin };
}

export function capaciteEffective(tuteur: Tuteur, config: Config): number {
  return tuteur.capacite ?? config.capaciteParDefaut;
}

/**
 * Stages actifs du tuteur dont la période chevauche `periode`.
 * La charge n'est jamais saisie : elle est toujours recalculée depuis les stages.
 * `stageExclu` permet d'ignorer le stage en cours de modification.
 */
export function stagesDuTuteurSur(
  tuteurId: TuteurId,
  periode: Periode,
  donnees: Pick<Donnees, 'stages' | 'stagiaires'>,
  stageExclu?: StageId,
): Stage[] {
  const stagiaires = new Map(donnees.stagiaires.map((s) => [s.id, s]));
  return donnees.stages.filter((stage) => {
    if (stage.id === stageExclu || stage.tuteurId !== tuteurId || !estActif(stage)) return false;
    const stagiaire = stagiaires.get(stage.stagiaireId);
    return stagiaire !== undefined && chevauchent(periodeDuStagiaire(stagiaire), periode);
  });
}

export function chargeSur(
  tuteurId: TuteurId,
  periode: Periode,
  donnees: Pick<Donnees, 'stages' | 'stagiaires'>,
  stageExclu?: StageId,
): number {
  return stagesDuTuteurSur(tuteurId, periode, donnees, stageExclu).length;
}

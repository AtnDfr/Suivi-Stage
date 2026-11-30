import type {
  Config,
  Donnees,
  Stage,
  StageId,
  StagiaireId,
  StatutStage,
  StatutSujet,
  Sujet,
  SujetId,
  TuteurId,
} from '../types';
import { estActif } from './charge';
import { evaluerTuteur, type MotifExclusion } from './eligibilite';

/** Création (pas de `stageId`) ou modification (avec `stageId`) d'une attribution. */
export interface DemandeAttribution {
  stageId?: StageId;
  stagiaireId: StagiaireId;
  sujetId: SujetId;
  tuteurId: TuteurId;
}

export type ErreurAttribution =
  | { code: 'stage_inconnu' }
  | { code: 'stagiaire_inconnu' }
  | { code: 'sujet_inconnu' }
  | { code: 'tuteur_inconnu' }
  | { code: 'stage_annule' }
  | { code: 'sujet_non_ouvert'; statut: StatutSujet }
  | { code: 'sujet_pris' }
  | { code: 'stagiaire_deja_affecte' }
  | { code: 'tuteur_non_eligible'; motifs: MotifExclusion[] };

export type AvertissementAttribution =
  | { code: 'convention_generee' }
  | { code: 'donnees_tuteur_a_completer'; champs: string[] };

export interface ResultatValidation {
  ok: boolean;
  erreurs: ErreurAttribution[];
  avertissements: AvertissementAttribution[];
}

/** Stage actif portant sur ce sujet, hors stage exclu. */
export function stageActifDuSujet(sujetId: SujetId, stages: Stage[], stageExclu?: StageId): Stage | undefined {
  return stages.find((s) => s.sujetId === sujetId && s.id !== stageExclu && estActif(s));
}

/** Statut affiché : un sujet ouvert qui a un stage confirmé est considéré pourvu. */
export function statutEffectifSujet(sujet: Sujet, stages: Stage[]): StatutSujet {
  if (sujet.statut !== 'ouvert') return sujet.statut;
  const stage = stageActifDuSujet(sujet.id, stages);
  return stage?.statut === 'confirme' ? 'pourvu' : 'ouvert';
}

/** Sujets qu'on peut proposer à un stagiaire : ouverts et sans stage actif (un sujet = un stage). */
export function sujetsAttribuables(donnees: Pick<Donnees, 'sujets' | 'stages'>, stageExclu?: StageId): Sujet[] {
  return donnees.sujets.filter(
    (s) => s.statut === 'ouvert' && stageActifDuSujet(s.id, donnees.stages, stageExclu) === undefined,
  );
}

export function validerAttribution(
  demande: DemandeAttribution,
  donnees: Pick<Donnees, 'tuteurs' | 'sujets' | 'stagiaires' | 'stages'>,
  config: Config,
): ResultatValidation {
  const erreurs: ErreurAttribution[] = [];
  const avertissements: AvertissementAttribution[] = [];

  const existant = demande.stageId === undefined ? undefined : donnees.stages.find((s) => s.id === demande.stageId);
  if (demande.stageId !== undefined && existant === undefined) erreurs.push({ code: 'stage_inconnu' });
  if (existant?.statut === 'annule') erreurs.push({ code: 'stage_annule' });

  const stagiaire = donnees.stagiaires.find((s) => s.id === demande.stagiaireId);
  const sujet = donnees.sujets.find((s) => s.id === demande.sujetId);
  const tuteur = donnees.tuteurs.find((t) => t.id === demande.tuteurId);
  if (stagiaire === undefined) erreurs.push({ code: 'stagiaire_inconnu' });
  if (sujet === undefined) erreurs.push({ code: 'sujet_inconnu' });
  if (tuteur === undefined) erreurs.push({ code: 'tuteur_inconnu' });

  const sujetInchange = existant !== undefined && existant.sujetId === demande.sujetId;
  if (sujet !== undefined && !sujetInchange) {
    if (sujet.statut !== 'ouvert') erreurs.push({ code: 'sujet_non_ouvert', statut: sujet.statut });
    else if (stageActifDuSujet(sujet.id, donnees.stages, demande.stageId)) erreurs.push({ code: 'sujet_pris' });
  }

  const autreStage = donnees.stages.find(
    (s) => s.stagiaireId === demande.stagiaireId && s.id !== demande.stageId && estActif(s),
  );
  if (autreStage !== undefined) erreurs.push({ code: 'stagiaire_deja_affecte' });

  if (tuteur !== undefined && sujet !== undefined && stagiaire !== undefined) {
    const evaluation = evaluerTuteur(
      tuteur,
      demande.stageId === undefined ? { sujet, stagiaire } : { sujet, stagiaire, stageExclu: demande.stageId },
      donnees,
      config,
    );
    if (!evaluation.eligible) erreurs.push({ code: 'tuteur_non_eligible', motifs: evaluation.motifs });
    if (evaluation.aCompleter.length > 0) {
      avertissements.push({ code: 'donnees_tuteur_a_completer', champs: evaluation.aCompleter });
    }
  }

  const changeSujetOuTuteur =
    existant !== undefined && (existant.sujetId !== demande.sujetId || existant.tuteurId !== demande.tuteurId);
  if (existant?.conventionGeneree && changeSujetOuTuteur) avertissements.push({ code: 'convention_generee' });

  return { ok: erreurs.length === 0, erreurs, avertissements };
}

/**
 * Applique une attribution déjà validée. Une modification met à jour la ligne existante,
 * elle n'en ajoute jamais une seconde (cause des doublons côté CAB dans l'ancienne appli).
 */
export function appliquerAttribution(demande: DemandeAttribution, stages: Stage[], nouvelId: StageId): Stage[] {
  if (demande.stageId !== undefined) {
    return stages.map((s) =>
      s.id === demande.stageId
        ? { ...s, stagiaireId: demande.stagiaireId, sujetId: demande.sujetId, tuteurId: demande.tuteurId }
        : s,
    );
  }
  return [
    ...stages,
    {
      id: nouvelId,
      stagiaireId: demande.stagiaireId,
      sujetId: demande.sujetId,
      tuteurId: demande.tuteurId,
      statut: 'propose',
      conventionGeneree: false,
    },
  ];
}

export function changerStatutStage(stages: Stage[], stageId: StageId, statut: StatutStage): Stage[] {
  return stages.map((s) => (s.id === stageId ? { ...s, statut } : s));
}

export function libelleErreur(e: ErreurAttribution): string {
  switch (e.code) {
    case 'stage_inconnu':
      return 'Stage introuvable.';
    case 'stagiaire_inconnu':
      return 'Stagiaire introuvable.';
    case 'sujet_inconnu':
      return 'Sujet introuvable.';
    case 'tuteur_inconnu':
      return 'Tuteur introuvable.';
    case 'stage_annule':
      return 'Ce stage est annulé.';
    case 'sujet_non_ouvert':
      return `Le sujet n'est pas ouvert (statut : ${e.statut}).`;
    case 'sujet_pris':
      return 'Ce sujet est déjà attribué à un autre stagiaire.';
    case 'stagiaire_deja_affecte':
      return 'Ce stagiaire a déjà un stage actif.';
    case 'tuteur_non_eligible':
      return `Tuteur non éligible : ${e.motifs.map((m) => m.code).join(', ')}.`;
  }
}

export interface PlayAvecSujets {
  playId: string;
  sujets: Sujet[];
}

/** Plays qui ont au moins un sujet attribuable, avec ces sujets : première étape de l'attribution. */
export function playsAvecSujetsAttribuables(
  donnees: Pick<Donnees, 'plays' | 'sujets' | 'stages'>,
  stageExclu?: StageId,
): PlayAvecSujets[] {
  const sujets = sujetsAttribuables(donnees, stageExclu);
  return donnees.plays
    .map((p) => ({ playId: p.id, sujets: sujets.filter((s) => s.playId === p.id) }))
    .filter((p) => p.sujets.length > 0);
}

export interface StagiairesParEtape<T> {
  /** Sans stage actif. */
  aAttribuer: T[];
  /** Stage proposé, en attente de confirmation. */
  aConfirmer: T[];
  /** Stage confirmé. */
  confirmes: T[];
}

/** Range les stagiaires selon l'action qui les attend. */
export function repartirStagiaires<T extends { id: StagiaireId }>(stagiaires: T[], stages: Stage[]): StagiairesParEtape<T> {
  const statut = (id: StagiaireId) => stages.find((s) => s.stagiaireId === id && estActif(s))?.statut;
  return {
    aAttribuer: stagiaires.filter((s) => statut(s.id) === undefined),
    aConfirmer: stagiaires.filter((s) => statut(s.id) === 'propose'),
    confirmes: stagiaires.filter((s) => statut(s.id) === 'confirme'),
  };
}

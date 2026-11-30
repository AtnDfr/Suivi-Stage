import type { Config, DateISO, Donnees, StageId, Stagiaire, Sujet, Tuteur } from '../types';
import { capaciteEffective, chargeSur, periodeDuStagiaire } from './charge';

export type MotifExclusion =
  | { code: 'inactif' }
  | { code: 'hors_play' }
  | { code: 'indisponible'; dateDispo: DateISO }
  | { code: 'complet'; charge: number; capacite: number };

export type ChampACompleter = 'capacite' | 'dateDispo';

export interface EvaluationTuteur {
  tuteur: Tuteur;
  eligible: boolean;
  motifs: MotifExclusion[];
  /** Stages déjà portés sur la période du stagiaire. */
  charge: number;
  /** Capacité retenue (celle du tuteur, ou la valeur par défaut). */
  capacite: number;
  aCompleter: ChampACompleter[];
  /** Nombre de mots-clés du sujet présents dans l'expertise du tuteur. */
  scoreExpertise: number;
}

export interface ContexteEvaluation {
  sujet: Sujet;
  stagiaire: Stagiaire;
  /** Stage en cours de modification : il ne compte pas dans la charge. */
  stageExclu?: StageId;
}

function normaliser(mot: string): string {
  return mot
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();
}

export function scoreExpertise(sujet: Sujet, tuteur: Tuteur): number {
  const expertise = new Set(tuteur.expertise.map(normaliser));
  return sujet.motsCles.filter((m) => expertise.has(normaliser(m))).length;
}

export function evaluerTuteur(
  tuteur: Tuteur,
  ctx: ContexteEvaluation,
  donnees: Pick<Donnees, 'stages' | 'stagiaires'>,
  config: Config,
): EvaluationTuteur {
  const motifs: MotifExclusion[] = [];
  const aCompleter: ChampACompleter[] = [];
  const periode = periodeDuStagiaire(ctx.stagiaire);
  const capacite = capaciteEffective(tuteur, config);
  const charge = chargeSur(tuteur.id, periode, donnees, ctx.stageExclu);

  if (tuteur.capacite === null) aCompleter.push('capacite');
  if (tuteur.dateDispo === null) aCompleter.push('dateDispo');

  if (!tuteur.actif) motifs.push({ code: 'inactif' });
  if (!tuteur.plays.includes(ctx.sujet.playId)) motifs.push({ code: 'hors_play' });
  if (tuteur.dateDispo !== null && tuteur.dateDispo > ctx.stagiaire.dateDebut) {
    motifs.push({ code: 'indisponible', dateDispo: tuteur.dateDispo });
  }
  if (charge >= capacite) motifs.push({ code: 'complet', charge, capacite });

  return {
    tuteur,
    eligible: motifs.length === 0,
    motifs,
    charge,
    capacite,
    aCompleter,
    scoreExpertise: scoreExpertise(ctx.sujet, tuteur),
  };
}

/**
 * Évalue tous les tuteurs pour un sujet et un stagiaire.
 * Les non-éligibles restent dans la liste (avec leurs motifs) pour être affichés grisés.
 * Tri : éligibles d'abord, puis expertise, puis places restantes, puis nom.
 */
export function evaluerTuteurs(
  ctx: ContexteEvaluation,
  donnees: Pick<Donnees, 'tuteurs' | 'stages' | 'stagiaires'>,
  config: Config,
): EvaluationTuteur[] {
  return donnees.tuteurs
    .map((t) => evaluerTuteur(t, ctx, donnees, config))
    .sort(
      (a, b) =>
        Number(b.eligible) - Number(a.eligible) ||
        b.scoreExpertise - a.scoreExpertise ||
        b.capacite - b.charge - (a.capacite - a.charge) ||
        a.tuteur.personne.nom.localeCompare(b.tuteur.personne.nom, 'fr'),
    );
}

export function libelleMotif(motif: MotifExclusion): string {
  switch (motif.code) {
    case 'inactif':
      return 'inactif';
    case 'hors_play':
      return 'hors du play du sujet';
    case 'indisponible':
      return `disponible à partir du ${motif.dateDispo.split('-').reverse().join('/')}`;
    case 'complet':
      return `complet ${motif.charge}/${motif.capacite}`;
  }
}

export interface TuteursProposes {
  /** Tuteurs sélectionnables, dans l'ordre de classement. */
  eligibles: EvaluationTuteur[];
  /** Tuteurs du play, actifs, mais complets ou pas encore disponibles : affichés sur demande, avec le motif. */
  indisponiblesDuPlay: EvaluationTuteur[];
}

/** Les tuteurs hors du play ou inactifs ne sont pas des options : ils sont écartés. */
export function repartirTuteurs(evaluations: EvaluationTuteur[]): TuteursProposes {
  const pertinent = (e: EvaluationTuteur) => !e.motifs.some((m) => m.code === 'hors_play' || m.code === 'inactif');
  return {
    eligibles: evaluations.filter((e) => e.eligible),
    indisponiblesDuPlay: evaluations.filter((e) => !e.eligible && pertinent(e)),
  };
}

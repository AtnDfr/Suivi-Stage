import type { Config, DateISO, Donnees, PlayId, Stage, Stagiaire, StatutSujet, Sujet, Tuteur } from '../types';
import { statutEffectifSujet } from './attribution';
import { capaciteEffective, chargeSur, estActif } from './charge';
import { ajouterJours, contient } from './dates';
import type { ChampACompleter } from './eligibilite';

export interface SituationTuteur {
  tuteur: Tuteur;
  /** Stages actifs sur la fenêtre [aujourd'hui, aujourd'hui + horizon]. */
  charge: number;
  capacite: number;
  placesLibres: number;
  aCompleter: ChampACompleter[];
}

export interface StageDetaille {
  stage: Stage;
  stagiaire: Stagiaire;
  sujet: Sujet;
  tuteur: Tuteur | undefined;
}

export interface KpisPlay {
  playId: PlayId;
  sujetsParStatut: Record<StatutSujet, number>;
  /** Sujets ouverts sans aucun stage actif. */
  sujetsSansStagiaire: Sujet[];
  tuteurs: SituationTuteur[];
  stagesEnCours: StageDetaille[];
  arriveesProchaines: StageDetaille[];
}

export function aCompleter(tuteur: Tuteur): ChampACompleter[] {
  const champs: ChampACompleter[] = [];
  if (tuteur.capacite === null) champs.push('capacite');
  if (tuteur.dateDispo === null) champs.push('dateDispo');
  return champs;
}

export function situationTuteur(
  tuteur: Tuteur,
  donnees: Pick<Donnees, 'stages' | 'stagiaires'>,
  config: Config,
  aujourdhui: DateISO,
): SituationTuteur {
  const fenetre = { debut: aujourdhui, fin: ajouterJours(aujourdhui, config.horizonDisponibiliteJours) };
  const charge = chargeSur(tuteur.id, fenetre, donnees);
  const capacite = capaciteEffective(tuteur, config);
  return { tuteur, charge, capacite, placesLibres: Math.max(0, capacite - charge), aCompleter: aCompleter(tuteur) };
}

export function stagesDetailles(donnees: Pick<Donnees, 'stages' | 'stagiaires' | 'sujets' | 'tuteurs'>): StageDetaille[] {
  const stagiaires = new Map(donnees.stagiaires.map((s) => [s.id, s]));
  const sujets = new Map(donnees.sujets.map((s) => [s.id, s]));
  const tuteurs = new Map(donnees.tuteurs.map((t) => [t.id, t]));
  const resultat: StageDetaille[] = [];
  for (const stage of donnees.stages) {
    const stagiaire = stagiaires.get(stage.stagiaireId);
    const sujet = sujets.get(stage.sujetId);
    if (stagiaire === undefined || sujet === undefined) continue;
    resultat.push({ stage, stagiaire, sujet, tuteur: tuteurs.get(stage.tuteurId) });
  }
  return resultat;
}

export function kpisPlay(playId: PlayId, donnees: Donnees, config: Config, aujourdhui: DateISO): KpisPlay {
  const sujets = donnees.sujets.filter((s) => s.playId === playId);
  const sujetsParStatut: Record<StatutSujet, number> = { brouillon: 0, ouvert: 0, pourvu: 0, cloture: 0 };
  for (const s of sujets) sujetsParStatut[statutEffectifSujet(s, donnees.stages)] += 1;

  const actifsDuPlay = stagesDetailles(donnees).filter((d) => d.sujet.playId === playId && estActif(d.stage));
  const sujetsAvecStage = new Set(actifsDuPlay.map((d) => d.sujet.id));
  const finFenetre = ajouterJours(aujourdhui, config.joursArriveesProchaines);

  return {
    playId,
    sujetsParStatut,
    sujetsSansStagiaire: sujets.filter((s) => s.statut === 'ouvert' && !sujetsAvecStage.has(s.id)),
    tuteurs: donnees.tuteurs
      .filter((t) => t.actif && t.plays.includes(playId))
      .map((t) => situationTuteur(t, donnees, config, aujourdhui)),
    stagesEnCours: actifsDuPlay.filter((d) =>
      contient({ debut: d.stagiaire.dateDebut, fin: d.stagiaire.dateFin }, aujourdhui),
    ),
    arriveesProchaines: actifsDuPlay.filter((d) =>
      contient({ debut: aujourdhui, fin: finFenetre }, d.stagiaire.dateDebut),
    ),
  };
}

export interface KpisRH {
  parPlay: KpisPlay[];
  tuteursAvecPlace: number;
  tuteursPleins: number;
  fichesACompleter: Tuteur[];
  stagesEnCours: number;
  arriveesProchaines: StageDetaille[];
  sujetsSansStagiaire: number;
}

export function kpisRH(donnees: Donnees, config: Config, aujourdhui: DateISO): KpisRH {
  const parPlay = donnees.plays.map((p) => kpisPlay(p.id, donnees, config, aujourdhui));
  const actifs = donnees.tuteurs.filter((t) => t.actif);
  const situations = actifs.map((t) => situationTuteur(t, donnees, config, aujourdhui));
  // Un stage n'appartient qu'à un play (celui de son sujet) : la somme par play ne double rien.
  return {
    parPlay,
    tuteursAvecPlace: situations.filter((s) => s.placesLibres > 0).length,
    tuteursPleins: situations.filter((s) => s.placesLibres === 0).length,
    fichesACompleter: actifs.filter((t) => aCompleter(t).length > 0),
    stagesEnCours: parPlay.reduce((n, k) => n + k.stagesEnCours.length, 0),
    arriveesProchaines: parPlay.flatMap((k) => k.arriveesProchaines),
    sujetsSansStagiaire: parPlay.reduce((n, k) => n + k.sujetsSansStagiaire.length, 0),
  };
}

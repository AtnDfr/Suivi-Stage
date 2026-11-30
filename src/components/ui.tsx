import type { ReactNode } from 'react';
import type { DateISO, Play, PlayId, StatutStage, StatutSujet } from '../types';

export function formatDate(date: DateISO | null): string {
  if (date === null) return '—';
  const [a, m, j] = date.split('-');
  return `${j}/${m}/${a}`;
}

export const LIBELLES_STATUT_SUJET: Record<StatutSujet, string> = {
  brouillon: 'Brouillon',
  ouvert: 'Ouvert',
  pourvu: 'Pourvu',
  cloture: 'Clôturé',
};

export const LIBELLES_STATUT_STAGE: Record<StatutStage, string> = {
  propose: 'Proposé',
  confirme: 'Confirmé',
  annule: 'Annulé',
};

export const LIBELLES_A_COMPLETER: Record<string, string> = {
  capacite: 'capacité',
  dateDispo: 'date de dispo',
};

export function nomPlay(plays: Play[], id: PlayId): string {
  return plays.find((p) => p.id === id)?.nom ?? id;
}

type Ton = 'neutre' | 'ok' | 'alerte' | 'danger' | 'info';

export function Badge({ ton = 'neutre', children }: { ton?: Ton; children: ReactNode }) {
  return <span className={`badge badge-${ton}`}>{children}</span>;
}

/** Jauge charge / capacité. */
export function Jauge({ charge, capacite }: { charge: number; capacite: number }) {
  const ratio = capacite === 0 ? 1 : Math.min(1, charge / capacite);
  const ton = charge >= capacite ? 'danger' : charge > 0 ? 'alerte' : 'ok';
  return (
    <span className="jauge" title={`${charge} stagiaire(s) pour une capacité de ${capacite}`}>
      <span className="jauge-piste">
        <span className={`jauge-barre jauge-${ton}`} style={{ width: `${ratio * 100}%` }} />
      </span>
      <span className="jauge-texte">
        {charge}/{capacite}
      </span>
    </span>
  );
}

export function Kpi({ valeur, libelle, ton = 'neutre' }: { valeur: number | string; libelle: string; ton?: Ton }) {
  return (
    <div className={`kpi kpi-${ton}`}>
      <div className="kpi-valeur">{valeur}</div>
      <div className="kpi-libelle">{libelle}</div>
    </div>
  );
}

export function Vide({ children }: { children: ReactNode }) {
  return <p className="vide">{children}</p>;
}

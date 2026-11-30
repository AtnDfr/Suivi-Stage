import type { DateISO } from '../types';

export interface Periode {
  debut: DateISO;
  fin: DateISO;
}

/** Deux périodes (bornes incluses) se chevauchent-elles ? Les dates ISO se comparent comme des chaînes. */
export function chevauchent(a: Periode, b: Periode): boolean {
  return a.debut <= b.fin && b.debut <= a.fin;
}

export function ajouterJours(date: DateISO, jours: number): DateISO {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + jours);
  return d.toISOString().slice(0, 10);
}

export function contient(p: Periode, date: DateISO): boolean {
  return p.debut <= date && date <= p.fin;
}

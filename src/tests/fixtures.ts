import configJson from '../data/config.json';
import type { Config, Donnees, Stage, Stagiaire, Sujet, Tuteur } from '../types';

export const config: Config = { ...(configJson as Config), capaciteParDefaut: 1, joursArriveesProchaines: 7, horizonDisponibiliteJours: 180 };

export function tuteur(id: string, surcharge: Partial<Tuteur> = {}): Tuteur {
  return {
    id,
    personne: { nom: `Tuteur ${id}` },
    plays: ['play-a'],
    capacite: 1,
    dateDispo: '2026-01-01',
    expertise: [],
    actif: true,
    ...surcharge,
  };
}

export function sujet(id: string, surcharge: Partial<Sujet> = {}): Sujet {
  return { id, titre: `Sujet ${id}`, description: '', playId: 'play-a', motsCles: [], statut: 'ouvert', ...surcharge };
}

export function stagiaire(id: string, surcharge: Partial<Stagiaire> = {}): Stagiaire {
  return { id, nom: id, prenom: 'Test', ecole: 'École', dateDebut: '2027-02-01', dateFin: '2027-07-31', ...surcharge };
}

export function stage(id: string, surcharge: Partial<Stage> & Pick<Stage, 'stagiaireId' | 'sujetId' | 'tuteurId'>): Stage {
  return { id, statut: 'confirme', conventionGeneree: false, ...surcharge };
}

export function donnees(surcharge: Partial<Donnees> = {}): Donnees {
  return { plays: [], tuteurs: [], sujets: [], stagiaires: [], stages: [], utilisateurs: [], ...surcharge };
}

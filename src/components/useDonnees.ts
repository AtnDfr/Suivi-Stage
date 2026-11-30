import { useCallback, useEffect, useState } from 'react';
import type { DataSource } from '../adapters/DataSource';
import type { Donnees } from '../types';

/** Charge les données depuis la source et expose un rechargement après chaque écriture. */
export function useDonnees(source: DataSource) {
  const [donnees, setDonnees] = useState<Donnees | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  const recharger = useCallback(async () => {
    try {
      setDonnees(await source.charger());
      setErreur(null);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : String(e));
    }
  }, [source]);

  useEffect(() => {
    void recharger();
  }, [recharger]);

  return { donnees, erreur, recharger };
}

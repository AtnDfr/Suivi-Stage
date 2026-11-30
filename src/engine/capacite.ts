/**
 * Convertit une capacité saisie en texte libre dans l'ancienne liste (« un seul », « 1 max »,
 * « pas spécifié »…) en nombre. Sert à la reprise des données. Ce qui n'est pas reconnu
 * renvoie `null` : la fiche sera « à compléter », la valeur n'est jamais devinée.
 */
export function normaliserCapacite(texte: string | null | undefined): number | null {
  if (texte === null || texte === undefined) return null;
  const t = texte
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
  if (t === '') return null;

  const chiffres = t.match(/^\D*(\d+)\D*$/);
  if (chiffres?.[1] !== undefined) {
    const n = Number(chiffres[1]);
    return n > 0 ? n : null;
  }

  const mots: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3 };
  const formes = [/^(un|une)( seule?)?( max(imum)?)?$/, /^(deux|trois)( max(imum)?)?$/];
  for (const forme of formes) {
    const m = t.match(forme);
    if (m?.[1] !== undefined) return mots[m[1]] ?? null;
  }
  return null;
}

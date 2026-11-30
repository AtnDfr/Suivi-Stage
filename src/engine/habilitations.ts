import type { Config, Droit, Play, PlayId, Profil, Utilisateur } from '../types';

/**
 * Habilitations côté appli : chaque utilisateur cumule des profils, chaque profil donne des droits,
 * sur tous les plays ou sur les seuls plays de l'utilisateur (voir `config.profils`).
 * Cela sert l'ergonomie (ce que chacun voit et peut faire) ; la sécurité réelle reste portée
 * par les permissions du site SharePoint.
 */

type ConfigProfils = Pick<Config, 'profils'>;

export function trouverUtilisateur(email: string, utilisateurs: Utilisateur[]): Utilisateur | undefined {
  const cible = email.trim().toLowerCase();
  return utilisateurs.find((u) => u.email.toLowerCase() === cible);
}

/**
 * L'utilisateur a-t-il ce droit ?
 * - avec `playId` : sur ce play précis ;
 * - sans `playId` : sur au moins un play (sert à afficher un onglet ou un bouton).
 */
export function aLeDroit(utilisateur: Utilisateur, droit: Droit, config: ConfigProfils, playId?: PlayId): boolean {
  return utilisateur.profils.some((profil) => {
    const def = config.profils[profil];
    if (!def.droits.includes(droit)) return false;
    if (def.portee === 'tous') return true;
    return playId === undefined ? utilisateur.plays.length > 0 : utilisateur.plays.includes(playId);
  });
}

/** Plays sur lesquels l'utilisateur a ce droit. */
export function playsAvecDroit(utilisateur: Utilisateur, droit: Droit, plays: Play[], config: ConfigProfils): Play[] {
  return plays.filter((p) => aLeDroit(utilisateur, droit, config, p.id));
}

/** Plays que l'utilisateur peut consulter : ceux sur lesquels il a au moins un droit. */
export function playsVisibles(utilisateur: Utilisateur, plays: Play[], config: ConfigProfils): Play[] {
  const droits: Droit[] = ['piloter', 'attribuer', 'gererSujets', 'gererTuteurs', 'administrer'];
  return plays.filter((p) => droits.some((d) => aLeDroit(utilisateur, d, config, p.id)));
}

/** Contrôles avant d'enregistrer un utilisateur. `existants` = la liste actuelle (avant modification). */
export function validerUtilisateur(
  utilisateur: Utilisateur,
  existants: Utilisateur[],
  config: ConfigProfils,
  emailAvant?: string,
): string[] {
  const erreurs: string[] = [];
  const email = utilisateur.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) erreurs.push("L'adresse e-mail n'est pas valide.");
  if (utilisateur.nom.trim() === '') erreurs.push('Le nom est obligatoire.');
  if (utilisateur.profils.length === 0) erreurs.push('Au moins un profil est obligatoire.');

  const borne = utilisateur.profils.some((p) => config.profils[p].portee === 'sesPlays');
  if (borne && utilisateur.plays.length === 0) erreurs.push('Choisissez au moins un play pour ce profil.');

  const avant = emailAvant?.trim().toLowerCase();
  if (email !== avant && existants.some((u) => u.email.toLowerCase() === email)) {
    erreurs.push('Cet utilisateur existe déjà.');
  }

  const restantsAdmin = existants.filter((u) => u.email.toLowerCase() !== avant && u.profils.includes('admin'));
  if (avant !== undefined && !utilisateur.profils.includes('admin') && restantsAdmin.length === 0) {
    const etaitAdmin = existants.some((u) => u.email.toLowerCase() === avant && u.profils.includes('admin'));
    if (etaitAdmin) erreurs.push('Il doit rester au moins un admin.');
  }
  return erreurs;
}

/** On ne peut pas retirer l'accès du dernier admin. */
export function peutRetirer(email: string, existants: Utilisateur[]): boolean {
  const cible = existants.find((u) => u.email.toLowerCase() === email.toLowerCase());
  if (cible === undefined || !cible.profils.includes('admin')) return true;
  return existants.filter((u) => u.profils.includes('admin')).length > 1;
}

export function libellesProfils(profils: Profil[], config: ConfigProfils): string {
  return profils.map((p) => config.profils[p].libelle).join(', ');
}

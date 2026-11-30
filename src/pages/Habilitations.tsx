import { useState } from 'react';
import { libellesProfils, peutRetirer, validerUtilisateur } from '../engine';
import type { Profil, Utilisateur } from '../types';
import { Badge, nomPlay } from '../components/ui';
import type { ContextePage } from './types';

const PROFILS: Profil[] = ['responsable', 'rh', 'admin'];
const VIDE: Utilisateur = { email: '', nom: '', profils: [], plays: [] };

export function Habilitations(ctx: ContextePage) {
  const { donnees, config, source, utilisateur: moi, recharger } = ctx;
  const [emailAvant, setEmailAvant] = useState<string | null | undefined>(undefined); // undefined = fermé, null = nouveau
  const [brouillon, setBrouillon] = useState<Utilisateur>(VIDE);
  const [erreurs, setErreurs] = useState<string[]>([]);
  const [aRetirer, setARetirer] = useState<string | null>(null);

  const ouvert = emailAvant !== undefined;
  const avecPlays = brouillon.profils.some((p) => config.profils[p].portee === 'sesPlays');

  function ouvrir(u: Utilisateur | null) {
    setEmailAvant(u ? u.email : null);
    setBrouillon(u ? structuredClone(u) : VIDE);
    setErreurs([]);
    setARetirer(null);
  }

  async function enregistrer() {
    const u: Utilisateur = {
      ...brouillon,
      email: brouillon.email.trim(),
      nom: brouillon.nom.trim(),
      plays: avecPlays ? brouillon.plays : [],
    };
    const pb = validerUtilisateur(u, donnees.utilisateurs, config, emailAvant ?? undefined);
    setErreurs(pb);
    if (pb.length > 0) return;
    await source.enregistrerUtilisateur(u, emailAvant ?? undefined);
    setEmailAvant(undefined);
    await recharger();
  }

  async function retirer(email: string) {
    await source.supprimerUtilisateur(email);
    setARetirer(null);
    await recharger();
  }

  const basculer = <K extends 'profils' | 'plays'>(cle: K, valeur: Utilisateur[K][number]) =>
    setBrouillon((b) => {
      const liste = b[cle] as string[];
      const suivante = liste.includes(valeur) ? liste.filter((v) => v !== valeur) : [...liste, valeur];
      return { ...b, [cle]: suivante };
    });

  return (
    <section>
      <h2>Habilitations</h2>
      <p className="sous-titre">Qui a accès à l'appli, avec quel profil et sur quels plays. Les profils se cumulent.</p>

      <div className="table-scroll" style={{ marginBottom: 16 }}>
        <table>
          <thead>
            <tr>
              <th>Profil</th>
              <th>Ce qu'il permet</th>
              <th>Portée</th>
            </tr>
          </thead>
          <tbody>
            {PROFILS.map((p) => (
              <tr key={p}>
                <td>{config.profils[p].libelle}</td>
                <td className="doux">{config.profils[p].droits.map((d) => LIBELLES_DROITS[d]).join(' · ')}</td>
                <td className="doux">{config.profils[p].portee === 'tous' ? 'Tous les plays' : 'Ses plays'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="ligne" style={{ marginBottom: 12 }}>
        <button className="bouton" onClick={() => ouvrir(null)}>
          Ajouter un utilisateur
        </button>
      </div>

      {ouvert && (
        <div className="carte" style={{ marginBottom: 16 }}>
          <h3 style={{ marginTop: 0 }}>{emailAvant === null ? 'Nouvel utilisateur' : 'Modifier les accès'}</h3>
          <div className="formulaire">
            <label className="champ">
              Nom
              <input id="hab-nom" value={brouillon.nom} onChange={(e) => setBrouillon({ ...brouillon, nom: e.target.value })} />
            </label>
            <label className="champ">
              E-mail
              <input
                id="hab-email"
                value={brouillon.email}
                onChange={(e) => setBrouillon({ ...brouillon, email: e.target.value })}
              />
            </label>
          </div>
          <p className="doux">Profils</p>
          <div className="ligne">
            {PROFILS.map((p) => (
              <label key={p}>
                <input type="checkbox" checked={brouillon.profils.includes(p)} onChange={() => basculer('profils', p)} />{' '}
                {config.profils[p].libelle}
              </label>
            ))}
          </div>
          {avecPlays && (
            <>
              <p className="doux">Plays gérés</p>
              <div className="ligne">
                {donnees.plays.map((p) => (
                  <label key={p.id} className="doux">
                    <input type="checkbox" checked={brouillon.plays.includes(p.id)} onChange={() => basculer('plays', p.id)} />{' '}
                    {p.nom}
                  </label>
                ))}
              </div>
            </>
          )}
          {erreurs.length > 0 && <div className="message message-erreur">{erreurs.join(' ')}</div>}
          <div className="ligne" style={{ marginTop: 12 }}>
            <button className="bouton" onClick={() => void enregistrer()}>
              Enregistrer
            </button>
            <button className="bouton bouton-secondaire" onClick={() => setEmailAvant(undefined)}>
              Annuler
            </button>
          </div>
        </div>
      )}

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Utilisateur</th>
              <th>Profils</th>
              <th>Plays</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {donnees.utilisateurs.map((u) => (
              <tr key={u.email}>
                <td>
                  {u.nom}
                  <div className="doux">{u.email}</div>
                </td>
                <td>{libellesProfils(u.profils, config)}</td>
                <td>
                  {u.plays.length === 0 ? (
                    <span className="doux">—</span>
                  ) : (
                    u.plays.map((p) => <Badge key={p}>{nomPlay(donnees.plays, p)}</Badge>)
                  )}
                </td>
                <td>
                  <div className="ligne">
                    <button className="bouton-lien" onClick={() => ouvrir(u)}>
                      Modifier
                    </button>
                    {aRetirer === u.email ? (
                      <>
                        <button className="bouton" onClick={() => void retirer(u.email)}>
                          Confirmer le retrait
                        </button>
                        <button className="bouton-lien" onClick={() => setARetirer(null)}>
                          Garder
                        </button>
                      </>
                    ) : (
                      peutRetirer(u.email, donnees.utilisateurs) &&
                      u.email !== moi.email && (
                        <button className="bouton-lien" onClick={() => setARetirer(u.email)}>
                          Retirer l'accès
                        </button>
                      )
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const LIBELLES_DROITS: Record<string, string> = {
  piloter: 'pilotage global',
  attribuer: 'attribution sujet + tuteur',
  gererSujets: 'saisie des sujets',
  gererTuteurs: 'fiches tuteur',
  administrer: 'habilitations',
};

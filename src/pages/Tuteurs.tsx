import { useState } from 'react';
import { aLeDroit, decouperMotsCles, playsAvecDroit, playsVisibles, situationTuteur, validerFicheTuteur } from '../engine';
import type { Tuteur } from '../types';
import { Badge, formatDate, Jauge, LIBELLES_A_COMPLETER, nomPlay, Vide } from '../components/ui';
import type { ContextePage } from './types';

interface Brouillon {
  nom: string;
  email: string;
  plays: string[];
  capacite: string;
  dateDispo: string;
  expertise: string;
  actif: boolean;
}

function versBrouillon(t: Tuteur): Brouillon {
  return {
    nom: t.personne.nom,
    email: t.personne.email ?? '',
    plays: t.plays,
    capacite: t.capacite === null ? '' : String(t.capacite),
    dateDispo: t.dateDispo ?? '',
    expertise: t.expertise.join(', '),
    actif: t.actif,
  };
}

function depuisBrouillon(id: string, b: Brouillon): Tuteur {
  const email = b.email.trim();
  return {
    id,
    personne: email ? { nom: b.nom.trim(), email } : { nom: b.nom.trim() },
    plays: b.plays,
    capacite: b.capacite.trim() === '' ? null : Number(b.capacite),
    dateDispo: b.dateDispo === '' ? null : b.dateDispo,
    expertise: decouperMotsCles(b.expertise),
    actif: b.actif,
  };
}

const VIDE: Brouillon = { nom: '', email: '', plays: [], capacite: '1', dateDispo: '', expertise: '', actif: true };

export function Tuteurs(ctx: ContextePage) {
  const { donnees, config, source, utilisateur, aujourdhui, recharger } = ctx;
  const [filtre, setFiltre] = useState<'tous' | 'a-completer'>('tous');
  const [playFiltre, setPlayFiltre] = useState('');
  const [enEdition, setEnEdition] = useState<string | null>(null);
  const [brouillon, setBrouillon] = useState<Brouillon>(VIDE);
  const [erreurs, setErreurs] = useState<string[]>([]);

  const mesPlays = playsVisibles(utilisateur, donnees.plays, config);
  const playsGerables = playsAvecDroit(utilisateur, 'gererTuteurs', donnees.plays, config);
  const peutModifier = (t: Tuteur) => t.plays.some((p) => aLeDroit(utilisateur, 'gererTuteurs', config, p));

  const situations = donnees.tuteurs
    .filter((t) => t.plays.some((p) => mesPlays.some((mp) => mp.id === p)))
    .filter((t) => playFiltre === '' || t.plays.includes(playFiltre))
    .map((t) => situationTuteur(t, donnees, config, aujourdhui))
    .filter((s) => filtre === 'tous' || s.aCompleter.length > 0)
    .sort((a, b) => a.tuteur.personne.nom.localeCompare(b.tuteur.personne.nom, 'fr'));

  function ouvrir(t: Tuteur | null) {
    setEnEdition(t ? t.id : 'nouveau');
    setBrouillon(t ? versBrouillon(t) : { ...VIDE, plays: playsGerables.length === 1 && playsGerables[0] ? [playsGerables[0].id] : [] });
    setErreurs([]);
  }

  async function enregistrer() {
    if (enEdition === null) return;
    const id = enEdition === 'nouveau' ? source.nouvelId('tuteur') : enEdition;
    const tuteur = depuisBrouillon(id, brouillon);
    const pb = validerFicheTuteur(tuteur);
    setErreurs(pb);
    if (pb.length > 0) return;
    await source.enregistrerTuteur(tuteur);
    setEnEdition(null);
    await recharger();
  }

  const basculerPlay = (id: string) =>
    setBrouillon((b) => ({ ...b, plays: b.plays.includes(id) ? b.plays.filter((p) => p !== id) : [...b.plays, id] }));

  return (
    <section>
      <h2>Tuteurs</h2>
      <p className="sous-titre">
        La charge est calculée sur les {config.horizonDisponibiliteJours} prochains jours, tous plays confondus. Une
        capacité vide vaut {config.capaciteParDefaut} par défaut.
      </p>

      <div className="ligne" style={{ marginBottom: 12 }}>
        <select value={filtre} onChange={(e) => setFiltre(e.target.value as 'tous' | 'a-completer')}>
          <option value="tous">Tous les tuteurs</option>
          <option value="a-completer">Fiches à compléter</option>
        </select>
        <select value={playFiltre} onChange={(e) => setPlayFiltre(e.target.value)}>
          <option value="">Tous les plays</option>
          {mesPlays.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nom}
            </option>
          ))}
        </select>
        {playsGerables.length > 0 && (
          <button className="bouton" onClick={() => ouvrir(null)}>
            Ajouter un tuteur
          </button>
        )}
      </div>

      {enEdition !== null && (
        <div className="carte" style={{ marginBottom: 16 }}>
          <h3 style={{ marginTop: 0 }}>{enEdition === 'nouveau' ? 'Nouveau tuteur' : 'Modifier le tuteur'}</h3>
          <div className="formulaire">
            <label className="champ">
              Nom
              <input value={brouillon.nom} onChange={(e) => setBrouillon({ ...brouillon, nom: e.target.value })} />
            </label>
            <label className="champ">
              E-mail
              <input value={brouillon.email} onChange={(e) => setBrouillon({ ...brouillon, email: e.target.value })} />
            </label>
            <label className="champ">
              Capacité (stagiaires simultanés)
              <input
                type="number"
                min={1}
                value={brouillon.capacite}
                placeholder="à compléter"
                onChange={(e) => setBrouillon({ ...brouillon, capacite: e.target.value })}
              />
            </label>
            <label className="champ">
              Disponible à partir du
              <input
                type="date"
                value={brouillon.dateDispo}
                onChange={(e) => setBrouillon({ ...brouillon, dateDispo: e.target.value })}
              />
            </label>
            <label className="champ">
              Expertise (séparée par des virgules)
              <input
                value={brouillon.expertise}
                onChange={(e) => setBrouillon({ ...brouillon, expertise: e.target.value })}
              />
            </label>
            <label className="champ">
              <span>
                <input
                  type="checkbox"
                  checked={brouillon.actif}
                  onChange={(e) => setBrouillon({ ...brouillon, actif: e.target.checked })}
                />{' '}
                Actif
              </span>
            </label>
          </div>
          <p className="doux">Plays</p>
          <div className="ligne">
            {donnees.plays
              .filter((p) => playsGerables.includes(p) || brouillon.plays.includes(p.id))
              .map((p) => (
                <label key={p.id} className="doux">
                  <input
                    type="checkbox"
                    checked={brouillon.plays.includes(p.id)}
                    disabled={!playsGerables.includes(p)}
                    onChange={() => basculerPlay(p.id)}
                  />{' '}
                  {p.nom}
                </label>
              ))}
          </div>
          {erreurs.length > 0 && <div className="message message-erreur">{erreurs.join(' ')}</div>}
          <div className="ligne" style={{ marginTop: 12 }}>
            <button className="bouton" onClick={() => void enregistrer()}>
              Enregistrer
            </button>
            <button className="bouton bouton-secondaire" onClick={() => setEnEdition(null)}>
              Annuler
            </button>
          </div>
        </div>
      )}

      {situations.length === 0 ? (
        <Vide>Aucun tuteur.</Vide>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Tuteur</th>
                <th>Plays</th>
                <th>Charge</th>
                <th>Dispo</th>
                <th>Expertise</th>
                <th>Fiche</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {situations.map((s) => (
                <tr key={s.tuteur.id} className={s.tuteur.actif ? '' : 'grise'}>
                  <td>
                    {s.tuteur.personne.nom}
                    {!s.tuteur.actif && <span className="doux"> (inactif)</span>}
                  </td>
                  <td>
                    {s.tuteur.plays.map((p) => (
                      <Badge key={p}>{nomPlay(donnees.plays, p)}</Badge>
                    ))}
                  </td>
                  <td>
                    <Jauge charge={s.charge} capacite={s.capacite} />
                  </td>
                  <td>{formatDate(s.tuteur.dateDispo)}</td>
                  <td className="doux">{s.tuteur.expertise.join(', ')}</td>
                  <td>
                    {s.aCompleter.length === 0 ? (
                      <Badge ton="ok">Complète</Badge>
                    ) : (
                      s.aCompleter.map((c) => (
                        <Badge key={c} ton="alerte">
                          {LIBELLES_A_COMPLETER[c]}
                        </Badge>
                      ))
                    )}
                  </td>
                  <td>
                    {peutModifier(s.tuteur) && (
                      <button className="bouton-lien" onClick={() => ouvrir(s.tuteur)}>
                        Modifier
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

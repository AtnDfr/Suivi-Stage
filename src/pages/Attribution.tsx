import { useState } from 'react';
import { attribuer, changerStatut } from '../adapters/operations';
import {
  estActif,
  evaluerTuteurs,
  libelleErreur,
  libelleMotif,
  playsAvecSujetsAttribuables,
  repartirStagiaires,
  repartirTuteurs,
  validerAttribution,
  type EvaluationTuteur,
  type ResultatValidation,
} from '../engine';
import type { Stage, Stagiaire } from '../types';
import {
  Badge,
  formatDate,
  Jauge,
  LIBELLES_A_COMPLETER,
  LIBELLES_STATUT_STAGE,
  nomPlay,
  Vide,
} from '../components/ui';
import type { ContextePage } from './types';

function Avertissements({ resultat }: { resultat: ResultatValidation }) {
  return (
    <>
      {resultat.avertissements.map((a) =>
        a.code === 'convention_generee' ? (
          <div key={a.code} className="message message-alerte">
            La convention de ce stage est déjà générée côté CAB. La modification sera enregistrée ici, mais il
            faut la signaler au CAB.
          </div>
        ) : (
          <div key={a.code} className="message message-alerte">
            Fiche tuteur à compléter : {a.champs.map((c) => LIBELLES_A_COMPLETER[c] ?? c).join(', ')}.
          </div>
        ),
      )}
    </>
  );
}

function TableTuteurs({
  evaluations,
  tuteurId,
  choisir,
}: {
  evaluations: EvaluationTuteur[];
  tuteurId: string;
  choisir: (id: string) => void;
}) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th />
            <th>Tuteur</th>
            <th>Charge sur la période</th>
            <th>Dispo</th>
            <th>Expertise</th>
            <th>Statut</th>
          </tr>
        </thead>
        <tbody>
          {evaluations.map((ev) => (
            <tr key={ev.tuteur.id} className={ev.eligible ? '' : 'grise'}>
              <td>
                <input
                  type="radio"
                  name="tuteur"
                  aria-label={ev.tuteur.personne.nom}
                  disabled={!ev.eligible}
                  checked={tuteurId === ev.tuteur.id}
                  onChange={() => choisir(ev.tuteur.id)}
                />
              </td>
              <td>{ev.tuteur.personne.nom}</td>
              <td>
                <Jauge charge={ev.charge} capacite={ev.capacite} />
              </td>
              <td>{formatDate(ev.tuteur.dateDispo)}</td>
              <td>
                {ev.scoreExpertise > 0 && <Badge ton="ok">{ev.scoreExpertise} mot(s)-clé(s)</Badge>}
                <span className="doux">{ev.tuteur.expertise.join(', ')}</span>
              </td>
              <td>
                {ev.motifs.map((m) => (
                  <Badge key={m.code} ton="danger">
                    {libelleMotif(m)}
                  </Badge>
                ))}
                {ev.aCompleter.map((c) => (
                  <Badge key={c} ton="alerte">
                    {LIBELLES_A_COMPLETER[c]} à compléter
                  </Badge>
                ))}
                {ev.eligible && ev.aCompleter.length === 0 && <Badge ton="ok">Éligible</Badge>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Attribution(ctx: ContextePage) {
  const { donnees, config, source, recharger } = ctx;
  const [stagiaireId, setStagiaireId] = useState<string | null>(null);
  const [edition, setEdition] = useState(false);
  const [playId, setPlayId] = useState('');
  const [sujetId, setSujetId] = useState('');
  const [voirConfirmes, setVoirConfirmes] = useState(false);
  const [tuteurId, setTuteurId] = useState('');
  const [voirIndispo, setVoirIndispo] = useState(false);
  const [retour, setRetour] = useState<{ ton: 'ok' | 'erreur'; texte: string } | null>(null);

  const stageActif = (s: Stagiaire): Stage | undefined =>
    donnees.stages.find((st) => st.stagiaireId === s.id && estActif(st));

  const { aAttribuer, aConfirmer, confirmes } = repartirStagiaires(donnees.stagiaires, donnees.stages);
  const stagiaire = donnees.stagiaires.find((s) => s.id === stagiaireId);
  const stage = stagiaire === undefined ? undefined : stageActif(stagiaire);
  const stageExclu = edition ? stage?.id : undefined;

  // Étape 1 : les plays qui ont encore un sujet libre ; étape 2 : les sujets libres du play choisi.
  const playsOuverts = playsAvecSujetsAttribuables(donnees, stageExclu);
  const sujetsDuPlay = playsOuverts.find((p) => p.playId === playId)?.sujets ?? [];

  const sujet = donnees.sujets.find((s) => s.id === sujetId);
  const { eligibles, indisponiblesDuPlay } = repartirTuteurs(
    sujet && stagiaire
      ? evaluerTuteurs(stageExclu ? { sujet, stagiaire, stageExclu } : { sujet, stagiaire }, donnees, config)
      : [],
  );

  const demande =
    stagiaire && sujetId && tuteurId
      ? { ...(stageExclu ? { stageId: stageExclu } : {}), stagiaireId: stagiaire.id, sujetId, tuteurId }
      : undefined;
  const apercu = demande ? validerAttribution(demande, donnees, config) : undefined;

  function choisirStagiaire(s: Stagiaire) {
    setStagiaireId(s.id);
    setEdition(false);
    setPlayId('');
    setSujetId('');
    setTuteurId('');
    setRetour(null);
  }

  function commencerEdition() {
    if (!stage) return;
    setEdition(true);
    setPlayId(donnees.sujets.find((s) => s.id === stage.sujetId)?.playId ?? '');
    setSujetId(stage.sujetId);
    setTuteurId(stage.tuteurId);
    setRetour(null);
  }

  async function valider() {
    if (!demande) return;
    const r = await attribuer(source, demande, config);
    if (r.ok) {
      setRetour({ ton: 'ok', texte: edition ? 'Stage mis à jour.' : 'Stage créé (statut : proposé).' });
      setEdition(false);
      setPlayId('');
      setSujetId('');
      setTuteurId('');
    } else {
      setRetour({ ton: 'erreur', texte: r.erreurs.map(libelleErreur).join(' ') });
    }
    await recharger();
  }

  async function statut(statut: 'confirme' | 'annule') {
    if (!stage) return;
    await changerStatut(source, stage.id, statut);
    setRetour({ ton: 'ok', texte: statut === 'confirme' ? 'Stage confirmé.' : 'Stage annulé : sujet et tuteur libérés.' });
    await recharger();
  }

  const nomTuteur = (id: string) => donnees.tuteurs.find((t) => t.id === id)?.personne.nom ?? id;
  const titreSujet = (id: string) => donnees.sujets.find((s) => s.id === id)?.titre ?? id;

  const ligneStagiaire = (s: Stagiaire) => {
    const st = stageActif(s);
    return (
      <li key={s.id}>
        <button type="button" aria-pressed={s.id === stagiaireId} onClick={() => choisirStagiaire(s)}>
          {s.prenom} {s.nom}
          <span className="meta">
            Arrivée {formatDate(s.dateDebut)} · {s.ecole}
            {st && ` · ${LIBELLES_STATUT_STAGE[st.statut]}`}
          </span>
        </button>
      </li>
    );
  };

  return (
    <section>
      <h2>Attribution</h2>
      <p className="sous-titre">Choisir un stagiaire, puis un play et un de ses sujets libres : les tuteurs disponibles sont proposés.</p>

      <div className="etapes">
        <div>
          <h3>À attribuer ({aAttribuer.length})</h3>
          {aAttribuer.length ? <ul className="liste-choix">{aAttribuer.map(ligneStagiaire)}</ul> : <Vide>Aucun.</Vide>}
          {aConfirmer.length > 0 && (
            <>
              <h3>À confirmer ({aConfirmer.length})</h3>
              <ul className="liste-choix">{aConfirmer.map(ligneStagiaire)}</ul>
            </>
          )}
          {confirmes.length > 0 && (
            <p>
              <button className="bouton-lien" onClick={() => setVoirConfirmes(!voirConfirmes)}>
                {voirConfirmes ? 'Masquer' : 'Voir'} les {confirmes.length} stage(s) confirmé(s)
              </button>
            </p>
          )}
          {voirConfirmes && <ul className="liste-choix">{confirmes.map(ligneStagiaire)}</ul>}
        </div>

        <div>
          {!stagiaire && <Vide>Sélectionnez un stagiaire.</Vide>}
          {retour && <div className={`message message-${retour.ton}`}>{retour.texte}</div>}

          {stagiaire && stage && !edition && (
            <div className="carte">
              <h3 style={{ marginTop: 0 }}>
                {stagiaire.prenom} {stagiaire.nom}
              </h3>
              <p>
                <strong>{titreSujet(stage.sujetId)}</strong>
                <br />
                Tuteur : {nomTuteur(stage.tuteurId)}
              </p>
              <p className="ligne">
                <Badge ton={stage.statut === 'confirme' ? 'ok' : 'info'}>{LIBELLES_STATUT_STAGE[stage.statut]}</Badge>
                {stage.conventionGeneree && <Badge ton="alerte">Convention générée</Badge>}
              </p>
              <div className="ligne">
                {stage.statut === 'propose' && (
                  <button className="bouton" onClick={() => void statut('confirme')}>
                    Confirmer
                  </button>
                )}
                <button className="bouton bouton-secondaire" onClick={commencerEdition}>
                  Modifier
                </button>
                <button className="bouton bouton-secondaire" onClick={() => void statut('annule')}>
                  Annuler le stage
                </button>
              </div>
            </div>
          )}

          {stagiaire && (!stage || edition) && (
            <div className="carte">
              <h3 style={{ marginTop: 0 }}>
                {edition ? 'Modifier le stage de ' : 'Attribuer un stage à '}
                {stagiaire.prenom} {stagiaire.nom}
              </h3>
              <p className="doux">
                Du {formatDate(stagiaire.dateDebut)} au {formatDate(stagiaire.dateFin)}
              </p>

              <div className="formulaire">
                <label className="champ">
                  1. Play
                  <select
                    id="attr-play"
                    value={playId}
                    onChange={(e) => {
                      setPlayId(e.target.value);
                      setSujetId('');
                      setTuteurId('');
                      setVoirIndispo(false);
                    }}
                  >
                    <option value="">— choisir un play —</option>
                    {playsOuverts.map((p) => (
                      <option key={p.playId} value={p.playId}>
                        {nomPlay(donnees.plays, p.playId)} ({p.sujets.length} sujet{p.sujets.length > 1 ? 's' : ''})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="champ">
                  2. Sujet
                  <select
                    id="attr-sujet"
                    value={sujetId}
                    disabled={playId === ''}
                    onChange={(e) => {
                      setSujetId(e.target.value);
                      setTuteurId('');
                      setVoirIndispo(false);
                    }}
                  >
                    <option value="">{playId === '' ? 'choisir d’abord un play' : '— choisir un sujet —'}</option>
                    {sujetsDuPlay.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.titre}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {playsOuverts.length === 0 && <Vide>Aucun sujet ouvert et libre pour le moment.</Vide>}

              {sujet && (
                <>
                  <h3>
                    3. Tuteur
                    {sujet.motsCles.length > 0 && <span className="doux"> · mots-clés : {sujet.motsCles.join(', ')}</span>}
                  </h3>
                  {eligibles.length > 0 ? (
                    <TableTuteurs evaluations={eligibles} tuteurId={tuteurId} choisir={setTuteurId} />
                  ) : (
                    <div className="message message-alerte">Aucun tuteur disponible du play pour cette période.</div>
                  )}
                  {indisponiblesDuPlay.length > 0 && (
                    <p>
                      <button className="bouton-lien" onClick={() => setVoirIndispo(!voirIndispo)}>
                        {voirIndispo ? 'Masquer' : 'Voir'} les {indisponiblesDuPlay.length} tuteur(s) du play indisponible(s)
                      </button>
                    </p>
                  )}
                  {(voirIndispo || eligibles.length === 0) && indisponiblesDuPlay.length > 0 && (
                    <TableTuteurs evaluations={indisponiblesDuPlay} tuteurId={tuteurId} choisir={setTuteurId} />
                  )}
                </>
              )}

              {apercu && <Avertissements resultat={apercu} />}
              {apercu && !apercu.ok && (
                <div className="message message-erreur">{apercu.erreurs.map(libelleErreur).join(' ')}</div>
              )}

              <div className="ligne" style={{ marginTop: 12 }}>
                <button className="bouton" disabled={!apercu?.ok} onClick={() => void valider()}>
                  {edition ? 'Enregistrer la modification' : 'Attribuer'}
                </button>
                {edition && (
                  <button className="bouton bouton-secondaire" onClick={() => setEdition(false)}>
                    Annuler
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

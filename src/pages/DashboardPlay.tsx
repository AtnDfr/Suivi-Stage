import { useState } from 'react';
import { aLeDroit, decouperMotsCles, kpisPlay, playsVisibles, statutEffectifSujet, validerFicheSujet } from '../engine';
import type { StatutSujet, Sujet } from '../types';
import { Badge, formatDate, Jauge, Kpi, LIBELLES_A_COMPLETER, LIBELLES_STATUT_STAGE, LIBELLES_STATUT_SUJET, Vide } from '../components/ui';
import type { ContextePage } from './types';

const STATUTS_SAISIS: StatutSujet[] = ['brouillon', 'ouvert', 'cloture'];

export function DashboardPlay(ctx: ContextePage & { playInitial?: string }) {
  const { donnees, config, source, utilisateur, aujourdhui, recharger } = ctx;
  const mesPlays = playsVisibles(utilisateur, donnees.plays, config);
  const [playId, setPlayId] = useState(ctx.playInitial ?? mesPlays[0]?.id ?? '');
  const [titre, setTitre] = useState('');
  const [motsCles, setMotsCles] = useState('');
  const [erreurs, setErreurs] = useState<string[]>([]);

  const play = mesPlays.find((p) => p.id === playId) ?? mesPlays[0];
  if (!play) return <Vide>Aucun play rattaché à votre profil.</Vide>;

  const k = kpisPlay(play.id, donnees, config, aujourdhui);
  const gerable = aLeDroit(utilisateur, 'gererSujets', config, play.id);
  const sujets = donnees.sujets.filter((s) => s.playId === play.id);
  const placesLibres = k.tuteurs.reduce((n, t) => n + t.placesLibres, 0);

  async function ajouterSujet() {
    const sujet: Sujet = {
      id: source.nouvelId('sujet'),
      titre: titre.trim(),
      description: '',
      playId: play!.id,
      motsCles: decouperMotsCles(motsCles),
      statut: 'brouillon',
    };
    const pb = validerFicheSujet(sujet);
    setErreurs(pb);
    if (pb.length > 0) return;
    await source.enregistrerSujet(sujet);
    setTitre('');
    setMotsCles('');
    await recharger();
  }

  async function changerStatut(sujet: Sujet, statut: StatutSujet) {
    await source.enregistrerSujet({ ...sujet, statut });
    await recharger();
  }

  return (
    <section>
      <div className="ligne" style={{ justifyContent: 'space-between' }}>
        <div>
          <h2>{play.nom}</h2>
          <p className="sous-titre">
            Play Leaders : {play.leaders.length ? play.leaders.map((l) => l.nom).join(', ') : play.noteLeaders ?? '—'}
          </p>
        </div>
        {mesPlays.length > 1 && (
          <select value={play.id} onChange={(e) => setPlayId(e.target.value)} aria-label="Play">
            {mesPlays.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nom}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="grille-kpi">
        <Kpi valeur={k.sujetsParStatut.ouvert} libelle="sujets ouverts" />
        <Kpi valeur={k.sujetsSansStagiaire.length} libelle="sujets sans stagiaire" ton={k.sujetsSansStagiaire.length ? 'alerte' : 'neutre'} />
        <Kpi valeur={k.sujetsParStatut.pourvu} libelle="sujets pourvus" ton="ok" />
        <Kpi valeur={k.stagesEnCours.length} libelle="stages en cours" />
        <Kpi valeur={k.arriveesProchaines.length} libelle={`arrivées sous ${config.joursArriveesProchaines} j`} ton={k.arriveesProchaines.length ? 'alerte' : 'neutre'} />
        <Kpi valeur={placesLibres} libelle="places tuteur libres" ton={placesLibres ? 'ok' : 'danger'} />
      </div>

      <h3>Sujets</h3>
      {gerable && (
        <div className="carte" style={{ marginBottom: 12 }}>
          <div className="formulaire">
            <label className="champ">
              Nouveau sujet
              <input value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Titre du sujet" />
            </label>
            <label className="champ">
              Mots-clés (séparés par des virgules)
              <input value={motsCles} onChange={(e) => setMotsCles(e.target.value)} placeholder="ex. AIOps, AI for Data" />
            </label>
            <button className="bouton" onClick={() => void ajouterSujet()}>
              Ajouter (brouillon)
            </button>
          </div>
          {erreurs.length > 0 && <div className="message message-erreur">{erreurs.join(' ')}</div>}
        </div>
      )}
      {sujets.length === 0 ? (
        <Vide>Aucun sujet pour ce play.</Vide>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Sujet</th>
                <th>Mots-clés</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {sujets.map((s) => {
                const effectif = statutEffectifSujet(s, donnees.stages);
                return (
                  <tr key={s.id}>
                    <td>{s.titre}</td>
                    <td className="doux">{s.motsCles.join(', ')}</td>
                    <td>
                      {gerable && effectif !== 'pourvu' ? (
                        <select value={s.statut} onChange={(e) => void changerStatut(s, e.target.value as StatutSujet)}>
                          {STATUTS_SAISIS.map((st) => (
                            <option key={st} value={st}>
                              {LIBELLES_STATUT_SUJET[st]}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <Badge ton={effectif === 'pourvu' ? 'ok' : 'neutre'}>{LIBELLES_STATUT_SUJET[effectif]}</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <h3>Tuteurs du play</h3>
      {k.tuteurs.length === 0 ? (
        <Vide>Aucun tuteur rattaché. Ajoutez-en depuis l'onglet Tuteurs.</Vide>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Tuteur</th>
                <th>Charge ({config.horizonDisponibiliteJours} j)</th>
                <th className="num">Places libres</th>
                <th>Dispo</th>
                <th>Fiche</th>
              </tr>
            </thead>
            <tbody>
              {k.tuteurs.map((t) => (
                <tr key={t.tuteur.id}>
                  <td>{t.tuteur.personne.nom}</td>
                  <td>
                    <Jauge charge={t.charge} capacite={t.capacite} />
                  </td>
                  <td className="num">{t.placesLibres}</td>
                  <td>{formatDate(t.tuteur.dateDispo)}</td>
                  <td>
                    {t.aCompleter.map((c) => (
                      <Badge key={c} ton="alerte">
                        {LIBELLES_A_COMPLETER[c]}
                      </Badge>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h3>Stages en cours et arrivées prochaines</h3>
      {k.stagesEnCours.length + k.arriveesProchaines.length === 0 ? (
        <Vide>Rien en cours ni d'arrivée dans les {config.joursArriveesProchaines} jours.</Vide>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Stagiaire</th>
                <th>Sujet</th>
                <th>Tuteur</th>
                <th>Période</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {[...k.arriveesProchaines, ...k.stagesEnCours].map((d) => (
                <tr key={d.stage.id}>
                  <td>
                    {d.stagiaire.prenom} {d.stagiaire.nom}
                  </td>
                  <td>{d.sujet.titre}</td>
                  <td>{d.tuteur?.personne.nom ?? '—'}</td>
                  <td>
                    {formatDate(d.stagiaire.dateDebut)} → {formatDate(d.stagiaire.dateFin)}
                  </td>
                  <td>
                    <Badge ton={d.stage.statut === 'confirme' ? 'ok' : 'info'}>{LIBELLES_STATUT_STAGE[d.stage.statut]}</Badge>
                    {k.arriveesProchaines.includes(d) && <Badge ton="alerte">Arrive bientôt</Badge>}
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

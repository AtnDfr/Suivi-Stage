import { kpisRH } from '../engine';
import { Badge, formatDate, Kpi, LIBELLES_A_COMPLETER, nomPlay, Vide } from '../components/ui';
import { aCompleter } from '../engine/kpis';
import type { ContextePage } from './types';

export function PilotageRH(ctx: ContextePage & { ouvrirPlay: (playId: string) => void }) {
  const { donnees, config, aujourdhui, ouvrirPlay } = ctx;
  const k = kpisRH(donnees, config, aujourdhui);

  return (
    <section>
      <h2>Pilotage</h2>
      <p className="sous-titre">Vue d'ensemble des {donnees.plays.length} plays au {formatDate(aujourdhui)}.</p>

      <div className="grille-kpi">
        <Kpi valeur={k.stagesEnCours} libelle="stages en cours" />
        <Kpi valeur={k.arriveesProchaines.length} libelle={`arrivées sous ${config.joursArriveesProchaines} j`} ton={k.arriveesProchaines.length ? 'alerte' : 'neutre'} />
        <Kpi valeur={k.sujetsSansStagiaire} libelle="sujets ouverts sans stagiaire" ton={k.sujetsSansStagiaire ? 'alerte' : 'neutre'} />
        <Kpi valeur={k.tuteursAvecPlace} libelle="tuteurs avec une place" ton="ok" />
        <Kpi valeur={k.tuteursPleins} libelle="tuteurs complets" ton={k.tuteursPleins ? 'danger' : 'neutre'} />
        <Kpi valeur={k.fichesACompleter.length} libelle="fiches tuteur à compléter" ton={k.fichesACompleter.length ? 'alerte' : 'neutre'} />
      </div>

      <h3>Par play</h3>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Play</th>
              <th className="num">Sujets ouverts</th>
              <th className="num">Sans stagiaire</th>
              <th className="num">Pourvus</th>
              <th className="num">Tuteurs</th>
              <th className="num">Places libres</th>
              <th className="num">En cours</th>
              <th className="num">Arrivées</th>
            </tr>
          </thead>
          <tbody>
            {k.parPlay.map((p) => (
              <tr key={p.playId}>
                <td>
                  <button className="bouton-lien" onClick={() => ouvrirPlay(p.playId)}>
                    {nomPlay(donnees.plays, p.playId)}
                  </button>
                </td>
                <td className="num">{p.sujetsParStatut.ouvert}</td>
                <td className="num">{p.sujetsSansStagiaire.length || ''}</td>
                <td className="num">{p.sujetsParStatut.pourvu || ''}</td>
                <td className="num">{p.tuteurs.length || <Badge ton="alerte">aucun</Badge>}</td>
                <td className="num">{p.tuteurs.reduce((n, t) => n + t.placesLibres, 0)}</td>
                <td className="num">{p.stagesEnCours.length || ''}</td>
                <td className="num">{p.arriveesProchaines.length || ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Fiches tuteur à compléter</h3>
      {k.fichesACompleter.length === 0 ? (
        <Vide>Toutes les fiches sont complètes.</Vide>
      ) : (
        <ul>
          {k.fichesACompleter.map((t) => (
            <li key={t.id}>
              {t.personne.nom} —{' '}
              {aCompleter(t).map((c) => (
                <Badge key={c} ton="alerte">
                  {LIBELLES_A_COMPLETER[c]}
                </Badge>
              ))}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

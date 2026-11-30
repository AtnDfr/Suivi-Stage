import { useMemo, useState } from 'react';
import { MockDataSource } from './adapters/MockDataSource';
import config from './data/config.json';
import { donneesDemo } from './data/mock/donneesDemo';
import { aLeDroit, playsVisibles } from './engine';
import { useDonnees } from './components/useDonnees';
import { Attribution } from './pages/Attribution';
import { DashboardPlay } from './pages/DashboardPlay';
import { Habilitations } from './pages/Habilitations';
import { PilotageRH } from './pages/PilotageRH';
import { Tuteurs } from './pages/Tuteurs';
import type { ContextePage } from './pages/types';
import type { Config } from './types';

type Onglet = 'pilotage' | 'attribution' | 'play' | 'tuteurs' | 'habilitations';

const aujourdhui = new Date().toISOString().slice(0, 10);

export function App() {
  // Démo : source en mémoire sur données fictives. Le lot 3 la remplacera par la source SharePoint.
  const source = useMemo(() => new MockDataSource(donneesDemo(aujourdhui)), []);
  const { donnees, erreur, recharger } = useDonnees(source);
  const [email, setEmail] = useState<string | null>(null);
  const [onglet, setOnglet] = useState<Onglet | null>(null);
  const [playOuvert, setPlayOuvert] = useState<string | undefined>(undefined);

  if (erreur) return <main className="message message-erreur">Erreur de chargement : {erreur}</main>;
  if (!donnees) return <main className="vide">Chargement…</main>;

  const utilisateur = donnees.utilisateurs.find((u) => u.email === email) ?? donnees.utilisateurs[0];
  if (!utilisateur) return <main className="vide">Aucun utilisateur habilité.</main>;

  const cfg = config as Config;
  const droit = (d: Parameters<typeof aLeDroit>[1]) => aLeDroit(utilisateur, d, cfg);
  const nbPlays = playsVisibles(utilisateur, donnees.plays, cfg).length;
  const onglets: [Onglet, string][] = [];
  if (droit('piloter')) onglets.push(['pilotage', 'Pilotage']);
  if (droit('attribuer')) onglets.push(['attribution', 'Attribution']);
  if (nbPlays > 0) onglets.push(['play', droit('piloter') ? 'Plays' : nbPlays > 1 ? 'Mes plays' : 'Mon play']);
  if (droit('gererTuteurs') || droit('piloter')) onglets.push(['tuteurs', 'Tuteurs']);
  if (droit('administrer')) onglets.push(['habilitations', 'Habilitations']);
  const actif = onglet && onglets.some(([o]) => o === onglet) ? onglet : onglets[0]?.[0];

  const ctx: ContextePage = { donnees, config: cfg, source, utilisateur, aujourdhui, recharger };

  return (
    <>
      <header className="entete">
        <div>
          <h1>Suivi des stages</h1>
          <span className="demo">Démo — données fictives</span>
        </div>
        <nav className="onglets">
          {onglets.map(([o, libelle]) => (
            <button
              key={o}
              aria-current={actif === o ? 'page' : undefined}
              onClick={() => {
                setOnglet(o);
                setPlayOuvert(undefined);
              }}
            >
              {libelle}
            </button>
          ))}
        </nav>
        <label className="doux">
          Connecté en tant que{' '}
          <select
            value={utilisateur.email}
            onChange={(e) => {
              setEmail(e.target.value);
              setOnglet(null);
            }}
          >
            {donnees.utilisateurs.map((u) => (
              <option key={u.email} value={u.email}>
                {u.nom}
              </option>
            ))}
          </select>
        </label>
      </header>
      <main>
        {actif === 'pilotage' && (
          <PilotageRH
            {...ctx}
            ouvrirPlay={(id) => {
              setPlayOuvert(id);
              setOnglet('play');
            }}
          />
        )}
        {actif === 'attribution' && <Attribution {...ctx} />}
        {actif === 'play' && (
          <DashboardPlay key={`${utilisateur.email}-${playOuvert ?? ''}`} {...ctx} {...(playOuvert ? { playInitial: playOuvert } : {})} />
        )}
        {actif === 'tuteurs' && <Tuteurs key={utilisateur.email} {...ctx} />}
        {actif === 'habilitations' && <Habilitations {...ctx} />}
        {actif === undefined && <p className="vide">Votre compte n'a encore aucun droit. Demandez l'accès à un admin.</p>}
      </main>
    </>
  );
}

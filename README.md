# Suivi des stages — BU IA

Attribution des sujets de stage et des tuteurs, par play. Remplace la Power App « Suivi des stages ».
Spécification et règles : [`CLAUDE.md`](CLAUDE.md).

## Commandes

```bash
npm install
npm run dev        # appli de démo sur données fictives
npm test           # Vitest
npm run typecheck  # TypeScript strict
```

## État

| Lot | Contenu | État |
|---|---|---|
| 1 | Modèle, moteur (capacité, éligibilité, attribution, KPI, habilitations), tests | fait |
| 2 | Écrans sur données fictives : pilotage RH, attribution, dashboard play, tuteurs | fait |
| 3 | Branchement SharePoint (mapping des colonnes, vérification du schéma) | attend l'export des listes actuelles |
| 4 | Packaging SPFx `.sppkg` pour l'IT | attend la version SPFx autorisée |

## Données

- `src/data/plays.json` : les 14 plays et leurs Play Leaders, relevés sur le Playstore (novembre 2026). Ce fichier sera remplacé par une liste SharePoint.
- `src/data/config.json` : capacité par défaut (1), fenêtre des arrivées prochaines (7 jours), horizon de disponibilité (180 jours).
- `src/data/mock/` : données **fictives** pour la démo. Les noms de tuteurs et de stagiaires sont inventés.

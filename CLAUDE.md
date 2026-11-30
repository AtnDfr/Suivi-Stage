# Projet

Application de suivi et d'attribution des stages de la BU IA. Elle remplace la Power App « Suivi des stages ».
Elle sera livrée en `.sppkg` (SPFx) à l'IT et installée sur un site SharePoint.

# Principe produit

- Les stages s'organisent par **play** (14 plays). Les plays sont une donnée (`src/data/plays.json`, plus tard une liste SharePoint), jamais du code.
- Un responsable de play (Play Leader) saisit ses sujets et gère ses tuteurs. La RH attribue : un stagiaire, un sujet et un tuteur. Un admin gère les habilitations.
- Les données restent dans les listes SharePoint existantes. L'appli n'a pas de base propre.

# Règles métier (toutes testées)

1. **Capacité tuteur.** La charge d'un tuteur est toujours calculée : c'est le nombre de stages non annulés dont la période chevauche celle du stagiaire, tous plays confondus. Elle n'est jamais saisie. Un tuteur dont la charge atteint sa capacité n'est pas éligible.
2. **Capacité non renseignée** : on applique `capaciteParDefaut` (config) et la fiche est signalée « à compléter ». **Dispo non renseignée** : le tuteur est considéré disponible, fiche « à compléter ».
3. **Éligibilité d'un tuteur** pour un sujet et un stagiaire :
   - actif ;
   - rattaché au play du sujet ;
   - date de dispo ≤ date de début du stagiaire ;
   - charge < capacité.

   L'expertise ne sert qu'au classement. Seuls les éligibles sont proposés. Les tuteurs du play complets ou pas encore disponibles sont visibles sur demande, avec leur motif ; ceux hors du play ou inactifs ne sont pas montrés.
4. **Un sujet = un stage actif. Un stagiaire = un stage actif.**
5. **Modifier = mettre à jour la ligne** existante, jamais en ajouter une.
6. **Convention générée** (côté CAB) : modifier le tuteur ou le sujet reste possible, mais déclenche un avertissement.
7. **Habilitations.** Un utilisateur cumule des profils. Chaque profil donne des droits, sur tous les plays ou sur ses seuls plays ; la correspondance est dans `src/data/config.json` (`profils`) :
   - **Responsable de play** : saisie des sujets et fiches tuteur, sur ses plays.
   - **RH** : pilotage, attribution, fiches tuteur, sur tous les plays.
   - **Admin** : tout, y compris les habilitations.

   Il doit toujours rester au moins un admin. C'est de l'ergonomie : la sécurité réelle reste portée par les permissions SharePoint.
8. **Stagiaires** : pas d'écran de saisie. Ils viennent d'une source existante, à brancher au lot 3.

# Architecture

React + TypeScript + Vite (le mode dev utilise des données fictives). SPFx ne sert qu'au packaging.

- `src/types/` : modèle.
- `src/engine/` : règles métier, fonctions pures.
- `src/data/` : référentiels et config.
- `src/data/mock/` : données FICTIVES de démo.
- `src/adapters/` : sources de données (mock, puis SharePoint).
- `src/components/`, `src/pages/` : UI.
- `src/tests/` : Vitest.

# Principes de développement

- TypeScript strict.
- Aucune logique métier dans les composants React : ils appellent le moteur.
- Pas de données métier en dur dans les composants.
- Toute règle métier importante est testée.
- Ne jamais inventer de données réelles (noms, capacités, dates). Ce qui manque est « à compléter ».
- Le schéma des listes SharePoint réelles n'est pas encore connu. Le mapping colonnes ↔ modèle vivra dans un fichier de config, pas dans le code.
- Préférer une solution simple et lisible.

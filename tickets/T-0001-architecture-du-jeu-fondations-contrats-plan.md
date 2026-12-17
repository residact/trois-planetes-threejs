---
id: T-0001
title: "Architecture du jeu : fondations, contrats, plan"
status: termine
type: architecture
priority: 1
milestone: null
labels: []
depends: []
files:
  - game/
  - docs/architecture.md
  - docs/plan.md
  - skills/
parent: null
thinking: high
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:22:47Z
updated: 2026-12-17T15:25:12Z
---

## Contexte
La conception de « Trois Planètes » est approuvée par l'humain : docs/conception/ (commence par 00-resume.md, puis chaque section et 11-jalons.md). Les fichiers fournis par l'humain sont dans assets_utilisateur/ ; ses documents de référence (parfois du code d'exemple réutilisable) dans docs/reference/. Ce ticket pose les fondations sur lesquelles les ouvriers suivants coderont, ticket par ticket (1 à 4 fichiers chacun).

Note de l'humain à l'approbation : Conception validée : même pitch et même plan que le jeu d origine, transposés à la pile Three.js de l usine.

## Contrats
Toi seul peux toucher game/src/core/ et game/index.html. Après toi, chaque ticket ne touche que ses fichiers : tout ce qui est partagé (typedefs JSDoc, événements, constantes de configuration, actions d'entrée, couches physiques) doit exister à la fin de ce ticket.

## Comportement attendu
1. Lis toute la conception et les skills qui concernent les choix techniques (outil skill).
2. Écris docs/architecture.md : modules (dossier, rôle, dépendances), couches (core ← sim ← world/entities/fx/ui/audio/ai), flux de données, événements du bus Events, configuration (Cfg), actions d'entrée, physique (Rapier si le jeu en a besoin) et pourquoi, conventions de nommage (snake_case.js).
3. Crée les contrats dans game/src/core/ : cfg.js (Cfg.Bloc.CLE_EN_SNAKE, objets gelés), typedefs JSDoc avec les valeurs chiffrées de la conception, événements dans events.js, actions d'entrée. Chaque fonction publique documentée (JSDoc @param/@returns) ; les corps non triviaux peuvent rester des stubs qui renvoient une valeur neutre.
4. Fais de game/index.html et game/src/main.js un démarrage minimal qui affiche le monde du premier jalon (même vide) sans erreur dans un navigateur (tools/check.sh le charge en headless).
5. Écris les tests node --test des contrats (game/tests/unit/*.test.js) : types, valeurs de configuration, événements présents.
6. Écris docs/plan.md : pour chaque jalon, la liste ordonnée des tickets à venir (titre, type, fichiers, dépendances), contrats d'abord. Le pilote s'en servira pour créer les tickets.
7. Si un patron revient souvent dans ce jeu (ex. comment ajouter un ennemi), écris un skill de projet dans skills/<nom>.md (en-tête YAML titre, description, fichiers).

## Contraintes
- Three.js r187, JavaScript ES2023 modules natifs, JSDoc typé vérifié par tsc --checkJs, avertissements = erreurs.
- Ne code pas le gameplay : seulement ce qui est partagé, plus le squelette qui démarre.
- Les chiffres viennent de la conception ; s'il en manque un, choisis et note-le dans docs/architecture.md « (choix de l'architecte) ».

## Critères d'acceptation
- [ ] tools/check.sh passe (modules chargés dans Chromium, types, tests, ESLint, noms obsolètes)
- [ ] docs/architecture.md et docs/plan.md existent et couvrent tous les jalons
- [ ] chaque événement, typedef et action d'entrée cité dans docs/architecture.md existe dans le code

## Tests attendus
- game/tests/unit/contrats.test.js (ou plusieurs fichiers *.test.js) : les contrats existent et ont les valeurs de la conception

## Pièces jointes
- docs/conception/
- docs/reference/
- assets_utilisateur/

## Journal
- 17/12/2026 16:22 · usine · ticket créé
- 17/12/2026 16:22 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:24 · ouvrier · rapport : Fondations du jeu posées : docs/architecture.md (couches, contrats, Cfg, événements, entrées, physique, rendu, debug, décisions « choix de l'architecte ») et docs/plan.md (J1→J13 mappés sur les jalons M1→M7, ~100 tickets ordonnés avec types, fichiers, dépendances et skills). Contrats partagés créés dans game/src/core/ : cfg.js complet (1025 lignes, valeurs de la conception, repris de la référence validée game-contrats-j1), ids.js (enums gelés), events.js (EventMap du jeu sur le bus du gabarit), types/ (5 classes de données de vol), ship_input.js + input_setup.js + assets.js (contrats
- 17/12/2026 16:24 · usine · statut en_cours → verification
- 17/12/2026 16:24 · usine · statut verification → revue
- 17/12/2026 16:25 · usine · statut revue → termine : fusionné (T-0001#1)

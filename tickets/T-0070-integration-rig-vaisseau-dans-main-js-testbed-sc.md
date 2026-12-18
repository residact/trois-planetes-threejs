---
id: T-0070
title: Intégration rig vaisseau dans main.js/testbed + scénario capture j2_plasma
status: bloque
type: integration
priority: 2
milestone: M1
labels: []
depends: []
files:
  - game/src/main.js
  - game/src/testbed/testbed.js
  - game/scenarios/j2_plasma.json
  - game/tests/unit/main.test.js
parent: null
thinking: null
captures: []
attempts: 0
assignee: pilote
created: 2026-12-18T12:03:28Z
updated: 2026-12-18T12:04:42Z
---

## Contexte
x

## Contrats
x

## Comportement attendu
1. x

## Contraintes
- x

## Critères d'acceptation
- [ ] x

## Tests attendus
- x

## Pièces jointes
- x

## Journal
- 18/12/2026 13:03 · pilote · ticket créé
- 18/12/2026 13:03 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 13:04 · pilote · NOTE PILOTE URGENTE (corps placeholder « x » à la création, ticket déjà en usine) : le contenu réel du ticket est celui-ci. Objectif : câbler le rig d'animation du chasseur-v2 dans la boucle. Fichiers : game/src/main.js, game/src/testbed/testbed.js, game/scenarios/j2_plasma.json, game/tests/unit/main.test.js. (1) main.js ET testbed.js : remplacer les lignes d'instanciation vaisseau (post-T-0061) par const shipGroup = Assets.instantiateModel("chasseur_v2") + const rig = createShipRig(shipGroup, Assets.getAnimations("chasseur_v2")) ; dans la boucle de pas HORS pause : computeShipAnim(animOut, pl
- 18/12/2026 13:04 · ouvrier · rapport : Ticket T-0070 (intégration du rig vaisseau dans main.js/testbed + scénario j2_plasma) impossible à exécuter en l'état : les modules à intégrer n'existent pas dans ce worktree et le contenu réel du ticket est un placeholder tronqué. Aucune modification de fichier n'a été faite.
- 18/12/2026 13:04 · usine · statut en_cours → bloque : bloqué par l'ouvrier : Dépendances manquantes dans le worktree (fichiers hors de mes « Fichiers autorisés », donc impossibles à créer) : (1) game/src/entities/ship_rig.js (createShipRig, contrat T-0068) — absent de tous les worktrees et du dépôt principal ; T-0068 a le statut « pret » et n'a jamais été lancé. (2) game/src/entities/ship_animations.js (computeShipAnim, T-0067) — présent uniquement dans le worktree parallèle T-0067, non fusionné dans main (commit 2a705f6). (3) Assets.getAnimations(modelName) (contrat T-0069, statut « revue ») — absent de game/src/core/a

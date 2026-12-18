---
id: T-0070
title: Intégration rig vaisseau dans main.js/testbed + scénario capture j2_plasma
status: termine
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
captures:
  - game/scenarios/j2_plasma.json
attempts: 1
assignee: null
created: 2026-12-18T12:03:28Z
updated: 2026-12-18T12:44:28Z
---

## Contexte
Boucle fermée de la directive humaine sur les animations du chasseur-v2 : T-0066 (Cfg.Ship.ANIM, fusionné), T-0067 (computeShipAnim pur, fusionné), T-0068 (ship_rig : mixer + gimbal, en cours) et T-0069 (Assets.getAnimations, fusionné) livrent les briques ; T-0061 (intégration chasseur-v2) est fusionné. Ce ticket câble le rig dans la boucle : main.js (mode monde) et testbed.js (banc d'essai) créent le rig depuis le groupe vaisseau + Assets.getAnimations, puis chaque pas appelle computeShipAnim + rig.update. Commandes : forward = thrust avant/arrière (Actions thrust_forward / thrust_back), lift = lift_up − lift_down (axes déjà utilisés par les scénarios j2). main.js doit rester ≤ 300 lignes (les lignes d'instanciation vaisseau existantes, post-T-0061, sont REMPLACÉES par la création du rig). Skill utile : architecture-jeu, ia-navigation.

## Contrats
game/src/main.js et game/src/testbed/testbed.js : les lignes d'instanciation du vaisseau (instantiateModel("chasseur_v2") + repli placeholder/échelle, post-T-0061) sont remplacées par : const shipGroup = Assets.instantiateModel("chasseur_v2"); (conservé pour le repli placeholder) puis const rig = createShipRig(shipGroup, Assets.getAnimations("chasseur_v2")); et, dans la boucle de pas (stepWorld / pas du testbed), hors pause : computeShipAnim(animOut, player.state, { forward: thrustForward, lift: liftUp − liftDown }, boost, dt) puis rig.update(dt, animOut), où thrustForward = Actions.isDown("thrust_forward") ? 1 : (Actions.isDown("thrust_back") ? −1 : 0), liftUp = Actions.isDown("lift_up") ? 1 : (Actions.isDown("lift_down") ? −1 : 0), animOut = un ShipAnimOut préalloué au niveau module (aucune allocation par pas). Imports : createShipRig depuis entities/ship_rig.js, computeShipAnim depuis entities/ship_animations.js, Assets depuis le core existant.

## Comportement attendu
1. main.js : le rig est créé une fois (boot) ; chaque pas hors pause : computeShipAnim puis rig.update(dt, animOut) ; en pause (isPaused) : ni computeShipAnim ni rig.update (cohérent avec la boucle existante).
2. testbed.js : même câblage (le rig anime le vaisseau du banc d'essai).
3. Plasma en jeu : thrust_forward maintenu, boost false → plasma 0.5 → jets allongés à l'ARRIÈRE (clip poussee_plasma, jet arrière uniquement) ; boost → 1 ; relâchement → 0 (éteint).
4. Gimbal en jeu : lift_up maintenu (montée/stationnaire) → pitch +π/2 (jets vers le BAS) ; lift_down → pitch −π/2 (vers le HAUT) ; thrust_back (freinage) → yaw +π/2 (jets vers l'AVANT) ; thrust_forward → yaw 0 (ARRIÈRE).
5. Train : touche G (gearDown) → clip train_atterrissage vers 0 (sorti) ou 1 (rentré) en 1,5 s ; flottement : en vol (non posé, vivant) → échelle 1, posé → 0.
6. Scénario game/scenarios/j2_plasma.json : wait_frames 5 → call open_testbed → wait_until terrain_ready true (30 s) → hold ["thrust_forward", 3] → screenshot j2_plasma.png ; code 0 attendu via tools/web/scenario.mjs.
7. Cas limite : .glb absent → shipGroup = placeholder → rig inerte (aucun clip, aucun nœud propulseur) sans plantage ; dt ≤ 0 → rig.update sans effet (T-0068) ; blur → axes à zéro (existant) → plasma 0.
8. main.js ≤ 300 lignes : la création du rig REMPLACE les lignes d'instanciation existantes (compte net nul ou négatif).

## Contraintes
- Quatre fichiers : game/src/main.js, game/src/testbed/testbed.js, game/scenarios/j2_plasma.json, game/tests/unit/main.test.js.
- NE PAS toucher game/src/core/ ni game/src/entities/ (les briques ship_animations/ship_rig/assets sont livrées par T-0066→T-0069).
- main.js et testbed.js ≤ 300 lignes ; aucune allocation par pas (animOut préalloué).
- Scénario : uniquement des commandes debug livrées (open_testbed, wait_until, hold, screenshot).
- main.test.js : ne le modifier QUE s'il verrouille l'ancienne instanciation du vaisseau ; sinon le laisser intact et vert.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] Capture game/scenarios/j2_plasma.json (code 0) : jets plasma visibles à l'ARRIÈRE du vaisseau pendant hold thrust_forward.
- [ ] grep « createShipRig » ≥ 1 dans main.js ET testbed.js ; grep « computeShipAnim » ≥ 1 dans les deux.
- [ ] wc -l main.js ≤ 300 ; node --test tests/unit/main.test.js tests/unit/ship_rig.test.js verts.
- [ ] Pause (Échap) → rig.update non appelé (grep positionnel ou test main si existant).

## Tests attendus
- node --test game/tests/unit/main.test.js : vert (imports/régressions conservés).
- Exécution headless game/scenarios/j2_plasma.json via tools/web/scenario.mjs : code 0, screenshot j2_plasma.png produite.
- Régression : flight_fronts.test.js et ship_animations.test.js inchangés et verts.

## Pièces jointes
- game/src/main.js
- game/src/testbed/testbed.js
- game/scenarios/j1_spawn.json

## Journal
- 18/12/2026 13:03 · pilote · ticket créé
- 18/12/2026 13:03 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 13:04 · pilote · NOTE PILOTE URGENTE (corps placeholder « x » à la création, ticket déjà en usine) : le contenu réel du ticket est celui-ci. Objectif : câbler le rig d'animation du chasseur-v2 dans la boucle. Fichiers : game/src/main.js, game/src/testbed/testbed.js, game/scenarios/j2_plasma.json, game/tests/unit/main.test.js. (1) main.js ET testbed.js : remplacer les lignes d'instanciation vaisseau (post-T-0061) par const shipGroup = Assets.instantiateModel("chasseur_v2") + const rig = createShipRig(shipGroup, Assets.getAnimations("chasseur_v2")) ; dans la boucle de pas HORS pause : computeShipAnim(animOut, pl
- 18/12/2026 13:04 · ouvrier · rapport : Ticket T-0070 (intégration du rig vaisseau dans main.js/testbed + scénario j2_plasma) impossible à exécuter en l'état : les modules à intégrer n'existent pas dans ce worktree et le contenu réel du ticket est un placeholder tronqué. Aucune modification de fichier n'a été faite.
- 18/12/2026 13:04 · usine · statut en_cours → bloque : bloqué par l'ouvrier : Dépendances manquantes dans le worktree (fichiers hors de mes « Fichiers autorisés », donc impossibles à créer) : (1) game/src/entities/ship_rig.js (createShipRig, contrat T-0068) — absent de tous les worktrees et du dépôt principal ; T-0068 a le statut « pret » et n'a jamais été lancé. (2) game/src/entities/ship_animations.js (computeShipAnim, T-0067) — présent uniquement dans le worktree parallèle T-0067, non fusionné dans main (commit 2a705f6). (3) Assets.getAnimations(modelName) (contrat T-0069, statut « revue ») — absent de game/src/core/a
- 18/12/2026 13:05 · pilote · Réécriture du corps (sections placeholder « x » à la création) avec le contenu réel ; statut conservé « bloque » jusqu'à la fusion de T-0068 (ship_rig.js) — T-0067 et T-0069 sont fusionnés entre-temps ; relance en « pret » dès la fusion de T-0068.
- 18/12/2026 13:05 · pilote · Arbitrage pilote sur le blocage : l'ouvrier avait raison sur le fond mais l'état a évolué depuis son run — T-0067 (ship_animations.js) et T-0069 (Assets.getAnimations) sont DÉSORMAIS FUSIONNÉS ; seul T-0068 (ship_rig.js) reste à fusionner (en_cours). Corps du ticket réécrit intégralement (les sections étaient des placeholders « x » à ma création) : contrats de la boucle (rig + computeShipAnim hors pause, animOut préalloué, axes thrust_forward/thrust_back/lift_up/lift_down), expects du scénario j2_plasma (code 0, jets arrière visibles pendant hold thrust_forward 3 s), attentes main.test.js (ne
- 18/12/2026 13:12 · humain · remonté au pilote
- 18/12/2026 13:19 · pilote · statut bloque → pret : Relance : la dépendance T-0068 (ship_rig.js) est fusionnée (10 tests, createShipRig(gltfScene, animations)) ; T-0067 et T-0069 l'étaient déjà. Corps réécrit intégralement lors du déblocage précédent. Relance en pret.
- 18/12/2026 13:19 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 13:24 · pilote · Vérification pilote (remontée humaine du blocage 13:04, déjà arbitré) : causes racine confirmées et résolues — (1) l'usine a distribué T-0070 avant la fusion de ses dépendances (gate de dépendances laxiste) ; (2) erreur de création de ma part : corps placeholder « x » et comportement tronqué → l'ouvrier a refusé de fabriquer (raisonnable). Corps réécrit intégralement le 13:05 ; relance le 13:19 après fusion de T-0068. État actuel vérifié dans le dépôt principal : game/src/entities/ship_animations.js ET ship_rig.js présents ; Assets.getAnimations présent (game/src/core/assets.js:184). Périmètre
- 18/12/2026 13:35 · ouvrier · rapport : Câblage du rig vaisseau dans la boucle : main.js (mode monde, stepWorld) et testbed.js (stepTestbed) remplacent l'instanciation existante par Assets.instantiateModel + createShipRig(shipGroup, Assets.getAnimations("chasseur_v2")), puis chaque pas hors pause appelle computeShipAnim (plasma/gear/flottement/gimbal depuis les actions thrust_forward/thrust_back, lift_up−lift_down, boost) followed by rig.update(dt, animOut) avec shipAnimOut et l'adaptateur état+commandes préalloués au niveau module (aucune allocation par pas). En pause (readFlightFronts faux), ni computeShipAnim ni rig.upd
- 18/12/2026 13:35 · usine · statut en_cours → verification
- 18/12/2026 13:35 · usine · statut verification → revue
- 18/12/2026 13:39 · usine · réserves non bloquantes transmises au pilote (3)
- 18/12/2026 13:40 · usine · statut revue → termine : fusionné (T-0070#1)
- 18/12/2026 13:44 · pilote · 3 réserves non bloquantes des relecteurs traitées : (1) gimbal (pitch ±π/2 sur lift, yaw ±π/2 sur thrust_back) et train (G en 1,5 s, échelle de flottement) non vérifiables sur j2_plasma.png → T-0074 (correctif, scénario capture dédié game/scenarios/j2_rig_anim.json : hold lift_up 2 s → screenshot j2_rig_gimbal, press gear + 2 s > rampe 1,5 s → screenshot j2_rig_gear ; dépend de T-0070 + T-0075) ; (2) openTestbed enregistre « terrain_ready » et ÉCRASE la commande monde (debug_commands.js:42, Map par nom) → T-0075 (correctif : renommage en « testbed_ready » dans testbed.js:190 + j2_plasma.json +

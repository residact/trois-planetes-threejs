---
id: T-0052
title: "Scénarios M2 vol : décollage, atterrissage, dérive FA OFF, entrée atmosphère"
status: termine
type: integration
priority: 2
milestone: M1
labels: []
depends:
  - T-0049
  - T-0050
files:
  - game/scenarios/j2_takeoff.json
  - game/scenarios/j2_landing.json
  - game/scenarios/j2_drift_fa_off.json
  - game/scenarios/j2_atmo_entry.json
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:28:56Z
updated: 2026-12-17T20:54:30Z
---

## Contexte
Validation J2/J3 par captures headless (tools/web/scenario.mjs, format scénario existant : steps wait_frames/wait_seconds/call/press/hold/screenshot/expect/wait_until ; échec code 1, délai code 2). Scénarios volontairement conservateurs : uniquement des commandes debug déjà livrées (open_testbed, testbed_spawn, teleport, hold, press, wait_until terrain_ready/frame_count, screenshot, camera_pitch). Skill utile : ia-navigation, tests-node.

## Contrats
Format JSON existant (voir game/scenarios/testbed_fly.json). Chaque scénario : name, steps[], screenshot final nommé d'après le scénario (j2_takeoff.png, j2_landing.png, j2_drift_fa_off.png, j2_atmo_entry.png).

## Comportement attendu
1. j2_takeoff : wait_frames 5 → call open_testbed → wait_until terrain_ready true (30 s) → hold ["thrust_forward", 4] → hold ["lift_up", 2] → screenshot. Attendu : le vaisseau quitte le sol du banc d'essai sans dégât ; altitude ≥ 6 m visible à l'ATH (HUD T-0051).
2. j2_landing : wait_frames 5 → open_testbed → wait_until terrain_ready → hold ["lift_down", 3] → wait_seconds 3 → hold ["thrust_forward", 1] → screenshot. Attendu : retour au sol, train visible, message « Posé sur … » éventuel ; pas de détritus ni d'explosion (vitesse < 6 m/s à l'impact).
3. j2_drift_fa_off : wait_frames 5 → teleport [0, 300, -10, -80] (espace proche, planet 0 alt 300) → wait_until terrain_ready (30) → press flight_assist (V) → hold ["thrust_forward", 2] → wait_seconds 4 → screenshot. Attendu : après relâchement, la vitesse persiste (dérive FA OFF, inertie pure spec §3.4 e) ; le vaisseau continue deTranslation sans décélération visible.
4. j2_atmo_entry : wait_frames 5 → teleport [0, 8000, -10, -80] → wait_until terrain_ready (30) → camera_pitch [-45] → hold ["thrust_forward", 6] → wait_seconds 6 → screenshot. Attendu : entrée atmosphère sans coupure : traînée progressive (frottement atmoBrake), HUD VIT décroît continûment, pas de saut de LOD visible.
5. Cas limite : chaque scénario se termine par un screenshot ; max-seconds 120 par défaut (DEFAULT_MAX_SECONDS).
6. Les 4 scénarios passent tools/web/scenario.mjs en local (code 0) avant fusion.

## Contraintes
- Quatre fichiers JSON uniquement (game/scenarios/) ; aucune modification de code.
- Commandes debug limitées à celles livrées en M1/M2 (liste du contexte) ; pas de commande inventée.
- Noms de fichiers et de screenshots cohérents avec le format existant.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] Les 4 scénarios exécutés via tools/web/scenario.mjs renvoient le code 0 (captures produites dans .cache/shots ou lues via les rapports).
- [ ] Chaque capture montre le phénomène attendu (décollage sans dégât / pose / dérive / entrée continue).
- [ ] Aucune commande debug inexistante dans les steps (grep des noms contre game/src/debug/debug_commands.js).

## Tests attendus
- Exécution headless des 4 scénarios : code 0, screenshots présents.
- Relecture des captures par le relecteur visuel (phénomène visible).

## Pièces jointes
- game/scenarios/testbed_fly.json
- game/scenarios/j1_space_8km.json

## Journal
- 17/12/2026 21:28 · pilote · ticket créé
- 17/12/2026 21:47 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:53 · ouvrier · rapport : Créé les 4 scénarios de capture M2 (j2_takeoff, j2_landing, j2_drift_fa_off, j2_atmo_entry) : chaque scénario se termine par un screenshot nommé d'après lui, utilise uniquement des commandes debug livrées (open_testbed, teleport, hold, press, wait_until terrain_ready/frame_count, screenshot, camera_pitch) et passe en code 0 via three_screenshot (captures regardées : vaisseau au-dessus de la piste du banc sans dégât / posé au sol sans explosion / dérive FA OFF au-dessus de la planète / vol sous la limite atmosphérique sans coupure). run_check passe (tsc, 310 tests, eslint, chromium).
- 17/12/2026 21:53 · usine · statut en_cours → verification
- 17/12/2026 21:53 · usine · statut verification → revue
- 17/12/2026 21:54 · usine · statut revue → termine : fusionné (T-0052#1)

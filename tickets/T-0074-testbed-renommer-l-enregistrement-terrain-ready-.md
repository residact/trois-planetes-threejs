---
id: T-0074
title: "Testbed : renommer l'enregistrement « terrain_ready » en « testbed_ready »"
status: termine
type: correctif
priority: 2
milestone: M1
labels: []
depends:
  - T-0070
files:
  - game/src/testbed/testbed.js
  - game/scenarios/j2_plasma.json
  - game/tests/unit/testbed.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T12:41:59Z
updated: 2026-12-18T12:44:31Z
---

## Contexte
Réserve non bloquante des relecteurs sur T-0070 (livré) : game/src/testbed/testbed.js:190 fait debugHook.registerCommand("terrain_ready", () => true) — ce nom ÉCRASE définitivement la commande du mode monde (debug_commands.js:42, Map par nom, debug_hook.js:47). Un scénario qui enchaîne open_testbed puis attend terrain_ready obtiendrait « prêt » à tort (terrain non maillé capturé), et en mode monde tout scénario enchaîné après un open_testbed dans la même session hériterait du true constant. Aucun scénario actuel ne fait cet enchaînement monde→testbed→monde, mais j2_plasma.json attend terrain_ready APRÈS open_testbed (faux « prêt » immédiat en testbed). Correction : nom dédié « testbed_ready ». Skill utile : tests-node.

## Contrats
game/src/testbed/testbed.js : la commande enregistrée par openTestbed s'appelle « testbed_ready » (debugHook.registerCommand("testbed_ready", () => true)) ; la chaîne « terrain_ready » n'apparaît plus dans testbed.js. game/scenarios/j2_plasma.json : le wait_until suit open_testbed passe sur « testbed_ready » (timeout 30 inchangé). game/tests/unit/testbed.test.js : test statique ajoutant que src/testbed/testbed.js enregistre « testbed_ready » et ne contient plus « terrain_ready » (lecture du source, comptage d'occurrences).

## Comportement attendu
1. testbed.js:190 → registerCommand("testbed_ready", () => true).
2. j2_plasma.json : {"wait_until": "testbed_ready", "equals": true, "timeout": 30} à la place de terrain_ready (seul scénario qui attend terrain_ready après open_testbed : vérifié par grep — j1_spawn/j1_approach/j1_low_50m/j1_space_8km/j2_landing/j2_atmo_entry/j2_drift_fa_off téléportent en MODE MONDE sans open_testbed et gardent terrain_ready).
3. Cas limite : en mode monde après open_testbed dans la même session, terrain_ready redevient la commande du monde (debug_commands.js:42) → plus de faux « prêt » ; en testbed, « testbed_ready » renvoie true immédiatement comme avant (comportement testbed inchangé sinon).
4. Les 8 scénarios existants renvoient toujours le code 0 (j2_plasma avec le nouveau nom ; les 7 autres inchangés).

## Contraintes
- Trois fichiers uniquement : game/src/testbed/testbed.js, game/scenarios/j2_plasma.json, game/tests/unit/testbed.test.js.
- NE PAS toucher game/src/debug/debug_hook.js ni game/src/debug/debug_commands.js (fichiers réservés) — la commande monde « terrain_ready » reste telle quelle.
- Chaque fichier ≤ 300 lignes ; total de tests node inchangé hormis le test statique ajouté (+1).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] grep « terrain_ready » vide dans game/src/testbed/testbed.js ; grep « testbed_ready » ≥ 1 dans testbed.js et dans game/scenarios/j2_plasma.json.
- [ ] node --test tests/unit/testbed.test.js vert (total +1 test statique).
- [ ] Scénarios headless : j2_plasma.json code 0 ; j1_spawn.json et j2_landing.json code 0 (terrain_ready monde intact).

## Tests attendus
- node --test game/tests/unit/testbed.test.js : vert, total +1 (test statique du nom enregistré).
- Régression : node --test complet vert ; headless game/scenarios/j2_plasma.json code 0 ; headless game/scenarios/j1_spawn.json code 0 ; headless game/scenarios/j2_landing.json code 0.

## Pièces jointes
- game/src/testbed/testbed.js
- game/scenarios/j2_plasma.json
- game/tests/unit/testbed.test.js

## Journal
- 18/12/2026 13:41 · pilote · ticket créé
- 18/12/2026 13:42 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 13:43 · ouvrier · rapport : Renommé la commande de debug du banc d'essai de « terrain_ready » en « testbed_ready » dans game/src/testbed/testbed.js (registerCommand + commentaire), afin qu'elle n'écrase plus la commande du mode monde. Le scénario game/scenarios/j2_plasma.json attend désormais « testbed_ready » (timeout 30 inchangé). Ajouté dans game/tests/unit/testbed.test.js un test statique qui lit la source de testbed.js et vérifie que « testbed_ready » y est enregistré (≥ 1 occurrence, avec le registerCommand exact) et que « terrain_ready » n'y apparaît plus (0 occurrence). Vérifié : run_check OK (352 tests
- 18/12/2026 13:43 · usine · statut en_cours → verification
- 18/12/2026 13:43 · usine · statut verification → revue
- 18/12/2026 13:44 · usine · statut revue → termine : fusionné (T-0074#1)

---
id: T-0075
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
created: 2026-12-18T12:42:21Z
updated: 2026-12-18T12:48:32Z
---

## Contexte
Réserve non bloquante des relecteurs sur T-0070 (livré) : game/src/testbed/testbed.js:190 fait debugHook.registerCommand("terrain_ready", () => true) — ce nom ÉCRASE définitivement la commande du mode monde (debug_commands.js:42, Map par nom, debug_hook.js:47). Un scénario qui enchaîne open_testbed puis attend terrain_ready obtiendrait « prêt » à tort (terrain non maillé capturé), et en mode monde tout scénario enchaîné après un open_testbed dans la même session hériterait du true constant. Aucun scénario actuel ne fait cet enchaînement monde→testbed→monde, mais j2_plasma.json attend terrain_ready APRÈS open_testbed (faux « prêt » immédiat en testbed). Correction : nom dédié « testbed_ready ». Skill utile : tests-node.

## Contrats
game/src/testbed/testbed.js : la commande enregistrée par openTestbed s'appelle « testbed_ready » (debugHook.registerCommand("testbed_ready", () => true)) ; la chaîne « terrain_ready » n'apparaît plus dans testbed.js. game/scenarios/j2_plasma.json : le wait_until qui suit open_testbed passe sur « testbed_ready » (timeout 30 inchangé). game/tests/unit/testbed.test.js : test statique ajoutant que src/testbed/testbed.js enregistre « testbed_ready » et ne contient plus « terrain_ready » (lecture du source, comptage d'occurrences).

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
- 18/12/2026 13:42 · pilote · ticket créé
- 18/12/2026 13:44 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 13:46 · pilote · DOUBLON de T-0074 (copie exacte du renommage « terrain_ready » → « testbed_ready », déjà livré et fusionné à 13:44 via T-0074, run_check 352). Erreur de création pilote : le ticket scénario capture j2_rig_anim avait été refusé à la création (dépendance T-0075 inexistante à ce moment) et ma recréation a reproduit le ticket de renommage au lieu du scénario. Le scénario capture est désormais créé en T-0076 (dépendances T-0070 + T-0074). Tentative d'abandon refusée (ticket en_cours dans l'usine) : attendre la fin du run, puis abandonner ; si l'ouvrier fusionne un doublon de test statique (testbed.
- 18/12/2026 13:46 · ouvrier · rapport : Renommage de l'enregistrement de debug du banc d'essai : testbed.js enregistre « testbed_ready » (registerCommand("testbed_ready", () => true)) et ne contient plus « terrain_ready » (grep : 0 occurrence), donc la commande monde « terrain_ready » (debug_commands.js) n'est plus écrasée. j2_plasma.json attend désormais « testbed_ready » (timeout 30 inchangé) ; les 7 autres scénarios gardent « terrain_ready » (mode monde). Test statique ajouté dans testbed.test.js (lecture du source, comptage d'occurrences + regex sur l'enregistrement). Vérifications : node --test testbed.test.js vert (1
- 18/12/2026 13:46 · usine · statut en_cours → verification
- 18/12/2026 13:47 · usine · statut verification → revue
- 18/12/2026 13:48 · usine · statut revue → termine : fusionné (T-0075#1)

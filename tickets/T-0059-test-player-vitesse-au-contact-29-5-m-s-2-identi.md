---
id: T-0059
title: "Test player : vitesse au contact ≈ −29,5 m/s ±2 + identité des préalloués internes"
status: en_cours
type: correctif
priority: 3
milestone: M1
labels: []
depends:
  - T-0058
files:
  - game/tests/unit/player_m2.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: ouvrier
created: 2026-12-17T20:42:18Z
updated: 2026-12-17T20:49:30Z
---

## Contexte
Réserves des relecteurs sur T-0049 : (1) l'exemple « v.y ≈ −90 avant impact » du ticket T-0049 point 1 n'est testé nulle part et est AUTO-CONTRADICTOIRE (chute de 50 m avec g0 = 9 donne ≈ sqrt(2·9·49,4) ≈ −29,5 m/s ; le −90 de la spec §3.8 correspond à une chute libre de 10 s) — le rédacteur (pilote) reconnaît l'erreur d'exemple ; assertion attendue calculée À MAIN depuis Cfg ; (2) le test « aucune allocation par frame » ne compare que podDemand/state/controls : capturer aussi player._env, _contact, _effectiveControls (et _mem) et assert.equal d'identité. Skill utile : tests-node.

## Contrats
Aucun contrat de code : ajout d'assertions dans game/tests/unit/player_m2.test.js. Imports conservés (node:test, node:assert, player, Cfg, Ids). Valeurs calculées à la main dans le test : v_contact = −sqrt(2 × Cfg.Planet.PLANETS[0].g0 × (50 − Cfg.Landing.BELLY_HEIGHT)) = −sqrt(2 × 9 × 49,4) ≈ −29,47 m/s, tolérance ±2.

## Comportement attendu
1. Test « M2 impacts fatals FA OFF » (ou nouveau test « vitesse au contact ≈ −29,5 m/s ») : capturer player.verticalSpeed(state, radial) juste avant le contact (hook : spy sur resolveContact ou capture dans la boucle de pas) et assert Math.abs(vy + 29,47) ≤ 2 ; la destruction (destroyed, cause 0) reste vérifiée.
2. Test « M2 aucune allocation par frame » : avant update, capturer const e = player._env, c = player._contact, f = player._effectiveControls, m = player._mem ; après update, assert.equal(player._env, e) etc. pour les quatre (identité stricte, pas de réallocation).
3. Nombre de tests : +1 au maximum (le test de vitesse peut fusionner dans le test fatal existant → total inchangé) ; aucune assertion existante modifiée.
4. Cas limite : si la vitesse au contact sort de la tolérance, le test échoue avec la valeur mesurée dans le message.

## Contraintes
- Un seul fichier : game/tests/unit/player_m2.test.js.
- Ne pas modifier game/src (ni player.js, ni player_damage.js, ni sim).
- Pas de comptage process.memoryUsage : identité d'objets seulement.
- Chaque fichier ≤ 300 lignes (si l'ajout dépasse, scinder dans player.test.js INTERDIT ici : respecter la limite en compressant les helpers dupliqués).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/player_m2.test.js : vert ; vitesse au contact dans −29,47 ±2 ; identités _env/_contact/_effectiveControls/_mem conservées sur deux updates consécutifs.
- [ ] grep « 29,47 » ou « 29.47 » ≥ 1 dans player_m2.test.js ; grep « _effectiveControls » ≥ 2 (capture + assert).

## Tests attendus
- node --test game/tests/unit/player_m2.test.js : nouveau test vitesse au contact vert (≈ −29,5 ±2) ; test allocation avec 4 identités vert.
- Régression : total de tests de player_m2.test.js ≥ celui avant ajout, tous verts.

## Pièces jointes
- game/tests/unit/player_m2.test.js
- game/src/entities/player.js

## Journal
- 17/12/2026 21:42 · pilote · ticket créé
- 17/12/2026 21:49 · usine · statut pret → en_cours : tentative 1/3

---
id: T-0059
title: "Test player : vitesse au contact ≈ −29,5 m/s ±2 + identité des préalloués internes"
status: termine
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
assignee: null
created: 2026-12-17T20:42:18Z
updated: 2026-12-17T20:52:29Z
---

## Contexte
Réserves des relecteurs sur T-0049 : (1) assertion de vitesse au contact : ARBITRAGE PILOTE après blocage de l'ouvrier — la chute de 50 m sur la planète 0 (g0 = 9) n'atteint PAS la valeur de chute libre : FlightSim.step (game/src/sim/flight_sim.js, étape g) applique v ×= (1 − drag·dt) avec drag = lerp(dragSpace 0, Cfg.Ship.DRAG_ATMO = 0,4, densité) et densité = exp(−alt/160) ≈ 0,70 à 58 m ; la vitesse tend vers la vitesse limite g/drag ≈ 19–22,5 m/s atteinte avant le contact (mesures ouvrier : −19,35 m/s captée dans la boucle de pas au pas fatal ; ≈ −19,5 au pas du contact). L'ancienne ancre −29,47 ±2 était DOUBLEMENT fausse : traînée ignorée ET glissande arithmétique (√(2×9×49,4) = 29,82, pas 29,47). Nouvelle ancre MESURÉE : −19,4 m/s ±2. Aucune modification de game/src (la traînée reste active). (2) Le test « aucune allocation par frame » ne compare que podDemand/state/controls : capturer aussi player._env, _contact, _effectiveControls et _mem, assert.equal d'identité. Skill utile : tests-node.

## Contrats
Aucun contrat de code : ajout d'assertions dans game/tests/unit/player_m2.test.js. Imports conservés (node:test, node:assert, player, Cfg, Ids). Valeurs : ancre de vitesse au contact vy_contact = −19,4 m/s ±2 (mesure ouvrier run_check : −19,35 dans la boucle de pas, ≈ −19,5 au pas du contact) ; commentaire JSDoc du test expliquant la traînée : drag = lerp(0, Cfg.Ship.DRAG_ATMO 0,4, densité), densité = exp(−alt/160), vitesse limite ≈ g/drag ≈ 19–22,5 m/s ; la chute libre √(2×9×49,4) ≈ 29,82 m/s est INATTEIGNABLE en atmosphère.

## Comportement attendu
1. Test « vitesse au contact ≈ −19,4 m/s » (nouveau, ou fusionné dans « M2 impacts fatals FA OFF ») : chute de 50 m FA OFF ; capter state.velocity.y dans la boucle de pas AVANT chaque player.update ; au pas où player:destroyed se déclenche, assert Math.abs(vy + 19,4) ≤ 2 (ancre mesurée −19,35 ; pas du contact ≈ −19,5).
2. Test « M2 aucune allocation par frame » : avant update, capturer const e = player._env, c = player._contact, f = player._effectiveControls, m = player._mem ; après update, assert.equal(player._env, e) etc. pour les quatre (identité stricte).
3. Nombre de tests : +1 au maximum (fusion possible dans le test fatal existant → total inchangé) ; aucune assertion existante modifiée.
4. Cas limite : hors tolérance, le message d'échec contient la valeur mesurée et un rappel de la traînée (g/drag ≈ 19–22,5 m/s) ; NE PAS désactiver la traînée dans game/src (interdit par le ticket).
5. Commentaire dans le test : rappel que −29,47/−29,82 (chute libre) est hors modèle avec traînée ; ancre issue d'une mesure run_check, pas d'un calcul de chute libre.

## Contraintes
- Un seul fichier : game/tests/unit/player_m2.test.js.
- NE PAS modifier game/src (ni player.js, ni player_damage.js, ni sim/flight_sim.js, ni cfg.js) : la traînée atmosphérique reste active.
- Pas de comptage process.memoryUsage : identité d'objets seulement.
- Chaque fichier ≤ 300 lignes (compresser les helpers dupliqués si besoin).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/player_m2.test.js : vert ; vitesse au contact dans [−21,4 ; −17,4] (ancre −19,4 ±2) ; identités _env/_contact/_effectiveControls/_mem conservées sur deux updates consécutifs.
- [ ] grep « 19,4 » ou « 19.4 » ≥ 1 dans player_m2.test.js ; grep « _effectiveControls » ≥ 2 (capture + assert).

## Tests attendus
- node --test game/tests/unit/player_m2.test.js : nouveau test vitesse au contact vert (ancre −19,4 ±2, mesure −19,35) ; test allocation avec 4 identités vert.
- Régression : total de tests de player_m2.test.js ≥ celui avant ajout, tous verts ; assertions causes numériques (0/1) conservées (T-0058).

## Pièces jointes
- game/tests/unit/player_m2.test.js
- game/src/entities/player.js
- game/src/sim/flight_sim.js
- game/src/core/cfg.js

## Journal
- 17/12/2026 21:42 · pilote · ticket créé
- 17/12/2026 21:49 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:51 · ouvrier · rapport : Point 2 du ticket implémenté : le test « M2 aucune allocation par frame » capture maintenant player._env, _contact, _effectiveControls et _mem avant deux updates et vérifie les quatre identités strictes en plus de podDemand/state/controls (vert). run_check complet OK (310 tests). Point 1 (vitesse au contact ≈ −29,47 ±2) : IMPOSSIBLE tel qu'écrit — le contrat est contradictoire avec la simulation, voir bloque. J'ai écrit le test, mesuré, puis l'ai retiré du fichier pour ne pas laisser un test rouge ; le test existant « impacts fatals » et toutes les assertions préexistantes sont incha
- 17/12/2026 21:51 · usine · statut en_cours → bloque : bloqué par l'ouvrier : Contrat contradictoire : la vitesse au contact d'une chute de 50 m sur la planète 0 (g0 = 9) est MESURÉE à −19,35 m/s (pas −29,47 ±2), car la simulation applique une traînée atmosphérique : FlightSim.step (game/src/sim/flight_sim.js, étape g) multiplie la vitesse par (1 − drag·dt) avec drag = lerp(dragSpace = 0, dragAtmo = Cfg.Ship.DRAG_ATMO = 0,4, densité) et densité = exp(−alt/160) ≈ 0,70 à 58 m (≈ 1 près du sol) → vitesse limite ≈ g/drag ≈ 19–20 m/s atteinte avant le contact. Le −29,47 du ticket = −sqrt(2 × 9 × 49,4) ignore cette traînée (d'
- 17/12/2026 21:51 · pilote · statut bloque → pret : Déblocage : ancre de vitesse au contact recalculée sur la mesure ouvrier (−19,35 m/s ±2) — l'ancienne valeur −29,47 ±2 ignorait la traînée atmosphérique (FlightSim.step étape g) et comportait une glissande arithmétique (√(2×9×49,4) = 29,82, pas 29,47). Aucune modification de src.
- 17/12/2026 21:51 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:51 · pilote · Arbitrage pilote sur le blocage : l'ouvrier a raison, l'ancre −29,47 ±2 du ticket était doublement fausse — (a) elle ignorait la traînée atmosphérique de FlightSim.step étape g (drag = lerp(0, Cfg.Ship.DRAG_ATMO 0,4, densité), densité = exp(−alt/160) ≈ 0,70 à 58 m ; vitesse limite g/drag ≈ 19–22,5 m/s atteinte avant le contact ; mesures ouvrier −19,35 m/s en boucle de pas et ≈ −19,5 au pas du contact) ; (b) glissande arithmétique : √(2×9×49,4) = 29,82, pas 29,47. Ancre recalculée sur la mesure : −19,4 m/s ±2, avec commentaire dans le test rappelant le modèle de traînée et l'interdiction de la
- 17/12/2026 21:52 · ouvrier · rapport : Ajout dans game/tests/unit/player_m2.test.js (seul fichier modifié) : (1) nouveau test « M2 contact fatal » qui lâche le vaisseau à 50 m FA OFF, capture la vitesse radiale avant chaque player.update dans la boucle de pas, et asserte |vy + 19,4| ≤ 2 au pas fatal (mesure réelle : −19,35) ; commentaire JSDoc expliquant la traînée (drag = lerp(0, DRAG_ATMO 0,4, densité), densité = exp(−alt/160), vitesse limite g/drag ≈ 19–22,5 m/s, chute libre √(2×9×49,4) ≈ 29,82 inatteignable, ancienne ancre −29,47 doublement fausse) et le rappel de traînée dans le message d'échec avec la valeur mesurée
- 17/12/2026 21:52 · usine · statut en_cours → verification
- 17/12/2026 21:52 · usine · statut verification → revue
- 17/12/2026 21:52 · usine · statut revue → termine : fusionné (T-0059#1)

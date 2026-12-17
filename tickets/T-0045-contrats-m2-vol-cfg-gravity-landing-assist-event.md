---
id: T-0045
title: "Contrats M2 vol : Cfg.Gravity/Landing/Assist + events player:*"
status: termine
type: contrat
priority: 1
milestone: M1
labels: []
depends: []
files:
  - game/src/core/cfg.js
  - game/src/core/events.js
  - game/tests/unit/cfg.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:28:03Z
updated: 2026-12-17T20:29:54Z
---

## Contexte
Les sims pures M2 (gravity.js, landing.js, assist.js) et l'intégration player ont besoin de leurs clés de configuration et des événements spec §0.3. Spec S2-vol-physique §4.1/§4.2, §6.1, §7.2, §0.3 font foi. Cfg actuel : blocs gelés (Object.freeze), Planet.RADIUS 1000, SOI_RADIUS 3000. Skill utile : architecture-jeu.

## Contrats
Cfg.Gravity (nouveau bloc gelé) : /** PLANETS : tableau gelé des centres/g0 spec §4.1 : Terra (0,0,0) g0 9 ; Kharon (16000,0,0) g0 11 ; Mineria (9000,0,6000) g0 7 — {name, center:[x,y,z], g0} */ PLANETS ; ATMOSPHERE_RADIUS: 1600 ; SPACE_MUL: 3 ; BLEND: 400 ; R_MIN_FACTOR: 0.5 (r borné à R×facteur = 500 m, gravité ≤ 4·g0). Cfg.Landing : GEAR_HEIGHT 1.75 ; BELLY_HEIGHT 0.6 ; MAX_SPEED 6 ; MAX_TILT_DEG 25 ; DAMAGE_PER_MS 5 ; MIN_DAMAGE 5 ; BOUNCE 0.3 ; DESTROY_SPEED 10 ; WATER_DPS 20 ; WATER_DRAG 3 ; WATER_KILL_DEPTH 0 ; PAD_RADIUS 25 ; GEAR_AUTO_RETRACT_ALTITUDE 40. Cfg.Assist : GROUND_CLEARANCE 6 ; GROUND_CLIMB_SPEED 60 ; GROUND_LOOK_AHEAD 1 ; GROUND_RESPONSE 0.4 ; TAKEOFF_THRUST_SCALE 0.15 ; DESCENT_MIN_SPEED 4 ; DESCENT_RATE 1.5. events.js : ajouter (ou confirmer) les signaux spec §0.3 : player:landed {planet,onPad}, player:tookOff {planet}, player:damaged {amount,hp,cause}, player:destroyed {cause}, player:spawned {position} (payloads JSDoc exacts). Tests : game/tests/unit/cfg.test.js (NOUVEAU).

## Comportement attendu
1. Object.isFrozen(Cfg.Gravity) === true ; Cfg.Gravity.PLANETS.length === 3 ; PLANETS[0] = {name:"Terra", center:[0,0,0], g0:9} ; PLANETS[1] Kharon center [16000,0,0] g0 11 ; PLANETS[2] Mineria center [9000,0,6000] g0 7.
2. Cfg.Gravity.ATMOSPHERE_RADIUS === 1600 ; SPACE_MUL === 3 ; BLEND === 400 ; R_MIN_FACTOR === 0.5.
3. Cfg.Landing.GEAR_HEIGHT === 1.75 ; MAX_SPEED === 6 ; DESTROY_SPEED === 10 ; GEAR_AUTO_RETRACT_ALTITUDE === 40 (12 clés).
4. Cfg.Assist.GROUND_CLEARANCE === 6 ; TAKEOFF_THRUST_SCALE === 0.15 ; DESCENT_MIN_SPEED === 4 (7 clés).
5. Cas limite : écriture sur un bloc gelé → TypeError (comme les blocs existants) ; events : bus.on("player:landed") enregistré puis emit avec {planet:0,onPad:true} → payload reçu tel quel.
6. Cas limite : les blocs existants (Planet, Ship, Keys…) inchangés (diff limité aux ajouts).

## Contraintes
- Trois fichiers : cfg.js, events.js, cfg.test.js — aucun autre (core/ réservé : type contrat autorisé).
- Valeurs EXACTEMENT celles de la spec (aucune invention) ; commentaires JSDoc sur chaque bloc citant spec §.
- Cfg reste gelé (Object.freeze par bloc) ; pas de nouvelle dépendance.
- Aucune signature de sim modifiée (seuls des ajouts de clés/events).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] cfg.test.js vert : deepEqual sur les 3 blocs (valeurs ci-dessus) + Object.isFrozen + TypeError sur écriture.
- [ ] Events : les 5 signaux player:* émis/reçus dans le test.
- [ ] Diff git limité aux ajouts de blocs Clés et d'events (aucune clé existante modifiée).

## Tests attendus
- Cfg.Gravity : PLANETS (3 entrées, centres/g0 spec §4.1), ATMOSPHERE_RADIUS 1600, SPACE_MUL 3, BLEND 400, R_MIN_FACTOR 0.5.
- Cfg.Landing : 12 clés (1.75 ; 0.6 ; 6 ; 25 ; 5 ; 5 ; 0.3 ; 10 ; 20 ; 3 ; 0 ; 40).
- Cfg.Assist : 7 clés (6 ; 60 ; 1 ; 0.4 ; 0.15 ; 4 ; 1.5).
- Events player:* : emit/on round-trip pour landed, tookOff, damaged, destroyed, spawned ; blocs gelés (isFrozen + TypeError).

## Pièces jointes
- game/src/core/cfg.js
- docs/reference/trois-planetes/specs/S2-vol-physique.md

## Journal
- 17/12/2026 21:28 · pilote · ticket créé
- 17/12/2026 21:28 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:29 · ouvrier · rapport : Contrats M2 vol ajoutés dans cfg.js : bloc Cfg.Gravity étendu (PLANETS gelé Terra/Kharon/Mineria avec centres [x,y,z] et g0 9/11/7 spec §4.1, ATMOSPHERE_RADIUS 1600, R_MIN_FACTOR 0.5 ; SPACE_MUL et BLEND existants conservés), clé Cfg.Landing.MAX_TILT_DEG 25 ajoutée à côté de MAX_TILT (rad, inchangé), et nouveau bloc gelé Cfg.Assist (7 clés spec §7.2). events.js : les 5 signaux player:* de la spec §0.3 (noms à deux-points, payloads JSDoc exacts) ajoutés à l'EventMap. Nouveau test game/tests/unit/cfg.test.js (6 tests : deepEqual des 3 blocs, isFrozen, TypeError sur écriture, round-trip
- 17/12/2026 21:29 · usine · statut en_cours → verification
- 17/12/2026 21:29 · usine · statut verification → revue
- 17/12/2026 21:29 · usine · statut revue → termine : fusionné (T-0045#1)

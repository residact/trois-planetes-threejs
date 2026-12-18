---
id: T-0067
title: "Entités ship_animations : mapping état+poussée → plasma, gimbal, train, flottement + tests"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0066
files:
  - game/src/entities/ship_animations.js
  - game/tests/unit/ship_animations.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T12:02:08Z
updated: 2026-12-18T12:04:51Z
---

## Contexte
Suite du contrat T-0066 (Cfg.Ship.ANIM). Module PUR (aucun import three, aucun DOM) qui traduit l'état du joueur et les commandes EFFECTIVES en demandes d'animation pour le rig (T-006x ship_rig). Mapping retenu par le pilote (directive humaine + note journal T-0066) : plasma t = poussée (0 éteint, 0.5 normale, 1.0 BOOST) ; gimbal opposé à la poussée commandée (accélérer → jet arrière yaw 0 ; freiner → jet avant yaw +GIMBAL_MAX ; monter/stationnaire → jet bas pitch +GIMBAL_MAX ; descendre → jet haut pitch −GIMBAL_MAX) ; gear = gearDown ? GEAR_DOWN : GEAR_UP ; flottement = en vol (vivant et non posé) ? FLOAT_SPEED : 0. Le gimbal cible se rapproche de la cible à GIMBAL_RATE rad/s par seconde. Skill utile : tests-node.

## Contrats
game/src/entities/ship_animations.js : /** Demande d'animation réutilisée (aucune allocation par appel). @typedef {{plasma: number, gear: number, floatSpeed: number, gimbalPitch: number, gimbalYaw: number}} ShipAnimOut */ /** Mapping pur (S2 / directive humaine, note T-0066) : état + commandes effectives → demandes d'animation. f = poussée avant, l = lift (∈ [−1,1]) ; plasma : !vivant ou poussée inactive → Cfg.Ship.ANIM.T_OFF, sinon boost ? T_BOOST : T_NORMAL ; gear : gearDown ? GEAR_DOWN : GEAR_UP ; floatSpeed : vivant et non posé ? FLOAT_SPEED : 0 ; cible pitch = l > 0.05 ? +GIMBAL_MAX : (l < −0.05 ? −GIMBAL_MAX : 0) ; cible yaw = f < −0.05 ? +GIMBAL_MAX : 0 ; pitch/yaw courant se rapproche de la cible de GIMBAL_RATE × dt (borné). @param {ShipAnimOut} out réutilisé @param {{alive: boolean, landed: boolean, gearDown: boolean}} state @param {{forward: number, lift: number}} commands @param {boolean} boost @param {number} dt @returns {ShipAnimOut} */ export function computeShipAnim(out, state, commands, boost, dt).

## Comportement attendu
1. Poussée inactive = |f| ≤ 0.05 ET |l| ≤ 0.05 : plasma = T_OFF (0) ; sinon plasma = boost ? T_BOOST (1) : T_NORMAL (0.5). Exemples : f = 1, l = 0, boost false → 0.5 ; f = 1, boost true → 1 ; f = 0, l = 0 → 0.
2. Mort (!alive) → plasma = 0 et floatSpeed = 0 quelle que soit la poussée.
3. gear = state.gearDown ? GEAR_DOWN (0) : GEAR_UP (1) ; floatSpeed = (alive && !landed) ? FLOAT_SPEED (1) : 0 (posé au sol → 0).
4. Gimbal : cible pitch = l > 0.05 ? +π/2 : (l < −0.05 ? −π/2 : 0) ; cible yaw = f < −0.05 ? +π/2 : 0. Exemples chiffrés : l = 1, f = 0 (montée/stationnaire) → cible pitch +1.5708 (jet vers le BAS) ; l = −1 → cible pitch −1.5708 (jet vers le HAUT) ; f = −1 (freinage) → cible yaw +1.5708 (jet vers l'AVANT) ; f = +1 (accélération) → cible yaw 0 (jet vers l'ARRIÈRE).
5. Lissage : pitch/yaw courants se rapprochent de la cible de GIMBAL_RATE (3) × dt, sans dépasser ; dt ≤ 0 → aucun changement ; ex. départ de 0 avec cible +π/2 et dt = 0.5 → pitch = 1.5 après un pas (3 × 0.5), 1.5708 après deux pas.
6. Cas limite : out réutilisé (même référence renvoyée) ; aucune allocation ; valeurs bornées dans [−GIMBAL_MAX, +GIMBAL_MAX] et plasma ∈ {0, 0.5, 1}.

## Contraintes
- Deux fichiers : game/src/entities/ship_animations.js, game/tests/unit/ship_animations.test.js.
- Module PUR : aucun import « three », aucun DOM ; valeurs via Cfg.Ship.ANIM (T-0066), jamais en dur.
- Aucune allocation par appel (out réutilisé) ; chaque fichier ≤ 300 lignes.
- Le test crée game/tests/unit/ship_animations.test.js (node --test).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/ship_animations.test.js : vert avec les exemples chiffrés (plasma 0/0.5/1, gear 0/1, floatSpeed 0/1, cibles gimbal ±1.5708, lissage 3 rad/s).
- [ ] grep « Cfg.Ship.ANIM » ≥ 1 dans ship_animations.js ; grep « import" three » vide (module pur).

## Tests attendus
- node --test game/tests/unit/ship_animations.test.js : plasma (0 éteint / 0.5 normale / 1 BOOST), gear, floatSpeed posé/vol, cibles gimbal (l=1 → +π/2 ; l=−1 → −π/2 ; f=−1 → yaw +π/2 ; f=+1 → yaw 0), lissage GIMBAL_RATE×dt, dt ≤ 0, identité d'out.
- Régression : aucun autre test touché.

## Pièces jointes
- game/src/entities/ship_animations.js
- game/src/core/cfg.js

## Journal
- 18/12/2026 13:02 · pilote · ticket créé
- 18/12/2026 13:02 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 13:04 · ouvrier · rapport : Créé game/src/entities/ship_animations.js : module PUR (aucun import three/DOM) exportant computeShipAnim(out, state, commands, boost, dt) qui traduit l'état et les commandes effectives en demandes d'animation (plasma T_OFF/T_NORMAL/T_BOOST, gear GEAR_DOWN/GEAR_UP, floatSpeed FLOAT_SPEED/0, cibles gimbal pitch/yaw ±GIMBAL_MAX avec lissage GIMBAL_RATE×dt borné), via Cfg.Ship.ANIM, sans aucune allocation (out réutilisé). Créé game/tests/unit/ship_animations.test.js : 15 tests node --test couvrant tous les exemples chiffrés du ticket (plasma 0/0.5/1, gear, floatSpeed posé/vol, cibles gi
- 18/12/2026 13:04 · usine · statut en_cours → verification
- 18/12/2026 13:04 · usine · statut verification → revue
- 18/12/2026 13:04 · usine · statut revue → termine : fusionné (T-0067#1)

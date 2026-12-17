---
id: T-0048
title: "Sim assist : preFlightAssist, postFlightAssist, brakeDemand (spec §7)"
status: termine
type: code
priority: 1
milestone: M1
labels: []
depends:
  - T-0045
files:
  - game/src/sim/assist.js
  - game/tests/unit/assist.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:28:27Z
updated: 2026-12-17T20:34:18Z
---

## Contexte
M2 « assistance ». Module pur. Spec S2 §7 + valeurs Cfg.Assist (T-0045 : GROUND_CLEARANCE 6, GROUND_CLIMB_SPEED 60, GROUND_LOOK_AHEAD 1, GROUND_RESPONSE 0.4, TAKEOFF_THRUST_SCALE 0.15, DESCENT_MIN_SPEED 4, DESCENT_RATE 1.5). Active seulement si state.flightAssist ET env.planet ≠ null. Mémoire AssistMemory {prevUp: Vector3, takingOff: boolean} fournie par l'appelant. Skill utile : architecture-jeu, tests-node.

## Contrats
/** @typedef {{prevUp: import("three").Vector3, takingOff: boolean}} AssistMemory */
/** @typedef {{forward:number, up:number, roll:number, main:number}} PodDemand */
/** Avant stepFlight : copie des commandes dans out (missile non copié) ; décollage assisté. @param {ShipState} state @param {ShipControls} controls @param {FlightEnv} env @param {number} altitudeAboveSurface @param {AssistMemory} mem @param {ShipControls} out @returns {void} */ export function preFlightAssist(state, controls, env, altitudeAboveSurface, mem, out).
/** Après stepFlight : suivi d'horizon (atmosphère), garde au sol, limiteur de descente, demande nacelles. @param {ShipState} state @param {ShipControls} controls @param {FlightEnv} env @param {number} altitude @param {AssistMemory} mem @param {number} dt @param {PodDemand} demand @returns {void} */ export function postFlightAssist(state, controls, env, altitude, mem, dt, demand).
/** Freinage cohérent : renvoie true si la demande a été écrasée (réacteur principal allumé si vaisseau retourné). @param {ShipState} state @param {ShipControls} controls @param {number} baseUp @param {PodDemand} demand @returns {boolean} */ export function brakeDemand(state, controls, baseUp, demand).

## Comportement attendu
1. preFlightAssist : out = copie champ par champ de controls (thrust, strafe, lift, pitch, yaw, roll, boost, fire, interact) ; missile absent d'out.
2. env.planet null → takingOff false, out = copie, fin. FA OFF (state.flightAssist false) → takingOff false, fin (pas d'échelle).
3. Décollage : landed + thrust > 0 → takingOff true ; pendant takingOff et thrust > 0 : out.thrust = thrust × 0.15 ; dès altitude ≥ 6 → takingOff false ; thrust négatif inchangé.
4. Garde au sol (postFlightAssist, non posé, altitude ≥ contactHeight, (thrust > 0 et lift ≥ 0) ou takingOff) : cible = min(60, (radius + ground + 6 − r)/0.4) ; si vr < cible : v += dir×(cible−vr) (groundPushed true). À altitude 2 m avec thrust 1 : ground = h(ici) ; cible = (1000+0+6−1002)/0.4 = 10 → vr 0 → v += dir×10.
5. Limiteur de descente (non posé) : vrMin = −max(4, (altitude − 1.75) × 1.5) ; à altitude 20 : vrMin = −max(4, 27.375) = −27.375 ; si vr = −50 → v += dir×(−27.375 − (−50)) = dir×22.625 (composante radiale seule).
6. Demande nacelles posé → tout à 0 ; FA ON planète : hover = |g|/thrustVertical (g 9, thrustVertical 25 → 0.36) ; up = clamp(lift + hover + climb, −1, 1) ; en stationnaire hover seule → up ≈ 0.36 ; décollage : climb 1 → up saturé 1.
7. Suivi d'horizon : atmosphère (airDensity > 0) et non posé → q ← T·q et v ← T·v avec T = rotation(prevUp → dir) ; VIDE → ni attitude ni vitesse tournées (inertie pure, correctif T-186 cité).
8. brakeDemand : FA OFF → false sans changement ; thrust ≥ 0 → false ; |v|² < 1 → false ; sinon k = −thrust, b = −v normalisé en repère vaisseau : forward = b.z×k ; up = clamp(baseUp + b.y×k, −1, 1) ; main = max(0,b.z)×k ; vaisseau retourné (nez dans le sens de v) → b.z négatif → main 0 (réacteur coupé) et tout pousse vers l'arrière.
9. Cas limite : env.planet null en postFlightAssist → fin sans modification (demande brute FA OFF si pas de planète : forward = thrust, up = lift, main = max(0,thrust)) ; mem.prevUp nul (vecteur nul) → pas de suivi d'horizon.
10. Aucune allocation par appel (Vector3 temporaires module) ; dt ≤ 0 : garde au sol/limiteur sans effet divergent (bornes conservées).

## Contraintes
- Deux fichiers : game/src/sim/assist.js + game/tests/unit/assist.test.js.
- Aucune allocation par pas ; pas de DOM/scene ; valeurs via Cfg.Assist uniquement.
- AssistMemory et PodDemand passés en paramètre (pas d'état global).
- Fichier ≤ 300 lignes.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] assist.test.js vert : points 1-10 chiffrés.
- [ ] postFlightAssist en vide : quaternion et vitesse inchangés (deepEqual avant/après hors gravité).
- [ ] Aucun new THREE.Vector3 dans le corps des trois fonctions exportées (grep).

## Tests attendus
- copie des commandes + missile exclu ; planet null / FA OFF → pas d'échelle, takingOff false.
- décollage : thrust ×0.15 puis pleine après 6 m ; thrust négatif inchangé.
- garde au sol cible 10 à alt 2 thrust 1 ; limiteur −27.375 à alt 20 vr −50.
- demande : posé 0 ; hover 0.36 stationnaire ; climb saturé 1 en décollage ; FA OFF brut.
- brakeDemand : retourné → main 0 ; thrust ≥ 0 → false ; |v|²<1 → false.

## Pièces jointes
- game/src/core/cfg.js
- docs/reference/trois-planetes/specs/S2-vol-physique.md

## Journal
- 17/12/2026 21:28 · pilote · ticket créé
- 17/12/2026 21:29 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:33 · ouvrier · rapport : Implémenté le module pur game/src/sim/assist.js (T-0048, spec S2 §7) : preFlightAssist (copie des commandes sans missile, mémorisation de la verticale locale, décollage assisté thrust × 0.15 jusqu'à 6 m), postFlightAssist (suivi d'horizon atmosphère seul avec T = rotation prevUp → dir, garde au sol avec anticipation du relief via ReliefRawSim.heightAt, limiteur de descente, demande des nacelles PodDemand, branche brute FA OFF / sans planète) et brakeDemand (freinage cohérent en repère vaisseau, réacteur coupé si retourné). Écrits 21 tests node --test couvrant les points 1-10 chiffrés
- 17/12/2026 21:33 · usine · statut en_cours → verification
- 17/12/2026 21:33 · usine · statut verification → revue
- 17/12/2026 21:34 · usine · réserves non bloquantes transmises au pilote (1)
- 17/12/2026 21:34 · usine · statut revue → termine : fusionné (T-0048#1)
- 17/12/2026 21:34 · pilote · Réserve non bloquante des relecteurs (contrats et périmètre) : game/tests/unit/assist.test.js = 336 lignes > 300 (le module src/sim/assist.js = 253 lignes respecte la limite ; la règle dépôt vise chaque fichier). Traitée par le correctif T-0054 : scission en assist.test.js (preFlightAssist + postFlightAssist) et assist_brake.test.js (brakeDemand + cas limites), nombre de tests total inchangé, aucun test supprimé. Aucune régression de behaviour attendue (refactor de tests uniquement).

---
id: T-0018
title: "FlightSim 2/3 : step (posé), turbo, rotation + tests"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0016
files:
  - game/src/sim/flight_sim.js
  - game/tests/unit/flight_sim.test.js
parent: null
thinking: high
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:29:30Z
updated: 2026-12-17T15:42:04Z
---

## Contexte
Jalon M1, deuxième tiers du stub posé par T-0003 (tickets J1-06 de la référence) : step (étapes a→c : bornage, posé, turbo, rotation) + updateBoost + updateRotation. La traduction (étapes d→i) reste stub — ticket suivant, même fichier. Spécification : docs/reference/trois-planetes/specs/S2-vol-physique.md § 0.1 (signes et cible FA) et § 3 (V-05, V-06). Rotation : MathSim.integrateRotation (T-0010), temporaire de module. Skill utile : three-js, tests-node.

## Contrats
Stubs existants (T-0003, JSDoc complet) : static step(state:ShipState,controls:ShipControls,params:FlightParams,env:FlightEnv,dt:number)→void (borne les commandes dans un temporaire de module, puis a. posé → b. updateBoost → c. updateRotation → d…i. updateTranslation (stub pour l'instant) ; ne modifie jamais controls) ; static updateBoost(state,controls,params,env,dt)→boolean (met à jour la jauge, renvoie vrai si le turbo agit ce pas) ; static updateRotation(state,controls,params,dt)→void (cible FA ON S2 § 0.1 : ω.x = −pitch × pitchRate, ω.y = −yaw × yawRate, ω.z = +roll × rollRate ; FA OFF : ω.x −= pitch × pitchAccel × dt, ω.y −= yaw × yawAccel × dt, ω.z += roll × rollAccel × dt ; intégration q ← q·Δq via MathSim.integrateRotation).
ShipState : position, velocity, quaternion, angularVelocity (local : x tangage, y lacet, z roulis), boostRemaining (s), boostDepleted, gearDown, landed, flightAssist (défaut true). Taux : params.pitchRate/pitchAccel etc. (valeurs par défaut de FlightParams, game/src/core/types/flight_params.js).

## Comportement attendu
1. step : copier controls borné [−1,1] dans un temporaire de module (controls.thrust = 5 traité comme 1) ; NE JAMAIS modifier controls.
2. Étape a (posé, state.landed === true) : velocity = 0, angularVelocity = 0, aucune intégration de rotation ni de traduction ; la position reste figée (le sol la stabilise).
3. Étape b (updateBoost) : jauge boostRemaining (Cfg.Ship.BOOST_DURATION 5 s) ; controls.boost tenu et jauge > 0 → turbo actif, renvoie vrai, jauge décroît à 1/s ; jauge à 0 → boostDepleted vrai, renvoie faux ; recharge : BOOST_RECHARGE 8 s selon S2 § 3 avant de pouvoir relancer.
4. Étape c (updateRotation) : FA ON → vitesse angulaire FONDU vers la cible (−pitch×pitchRate, −yaw×yawRate, +roll×rollRate) ; FA OFF → accumulation ω −= pitch×pitchAccel×dt (signes S2 § 0.1) ; intégration MathSim.integrateRotation(q, ω, dt) ; renormalisation.
5. Signes vérifiés : pitch > 0 → nez vers +Y (monte) ; yaw > 0 → nez vers −X ; roll > 0 → aile droite (−X) descend.
6. Ne PAS implémenter updateTranslation dans ce ticket (reste stub).
7. Cas limites : dt = 0 → état inchangé ; commandes toutes à 0 avec FA ON → ω converge vers 0 ; après 10 000 pas combinés, |quaternion| − 1 ≤ 1e-9.

## Contraintes
- Ne change AUCUNE signature ; ne touche pas playerParams/airDensity/maxSpeed (T-0016) ni updateTranslation (ticket suivant).
- sim/ : aucune DOM, aucune scène ; aucune allocation par pas (temporaires de module).
- Valeurs via params/Cfg, jamais en dur.
- Fichier ≤ 300 lignes.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] flight_sim.test.js vert : posé figé, cible FA ON aux signes S2 § 0.1, jauge turbo 5 s / recharge 8 s, |q|−1 ≤ 1e-9 après 10 000 pas, controls jamais modifié.

## Tests attendus
- flight_sim.test.js : state.landed = true, step → velocity = (0,0,0), angularVelocity = (0,0,0), position inchangée.
- flight_sim.test.js : FA ON, pitch = 1 → après un pas ω.x ≈ −pitchRate (cible) ; pitch > 0 fait monter le nez (quaternion appliqué à (0,0,1) → y > 0).
- flight_sim.test.js : FA OFF, pitch = 1 pendant 1 s → ω.x diminue de pitchAccel × 1.
- flight_sim.test.js : boost tenu → updateBoost renvoie vrai pendant 5 s de pas (jauge 5 → 0), puis faux et boostDepleted true ; après recharge (8 s) le turbo repart.
- flight_sim.test.js : controls.thrust = 5 traité comme 1 ; controls inchangé après step (comparaison profonde).
- flight_sim.test.js : 10 000 pas avec commandes variées → |quaternion| − 1 ≤ 1e-9 ; dt = 0 → état inchangé.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/sim/flight_sim.js
- docs/reference/trois-planetes/specs/S2-vol-physique.md § 0.1 et § 3
- game/src/core/types/flight_params.js
- game/src/sim/math_sim.js (T-0010)

## Journal
- 17/12/2026 16:29 · pilote · ticket créé
- 17/12/2026 16:37 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:40 · ouvrier · rapport : Implémentation de FlightSim.step (bornage des commandes dans un temporaire de module, étape a posé, appel de updateBoost et updateRotation), updateBoost (jauge 5 s, recharge 8 s avec hystérésis, turbo inactif dans l'air) et updateRotation (cible FA ON et accumulation FA OFF selon S2 § 0.1, intégration via MathSim.integrateRotation, renormalisation) dans game/src/sim/flight_sim.js. 14 nouveaux tests dans flight_sim.test.js (posé figé, décollage, convergence FA ON, signes pitch/yaw/roll, inertie FA OFF, jauge turbo 5 s / recharge 8 s, bornage des axes hors [−1, 1], controls jamais modi
- 17/12/2026 16:40 · usine · statut en_cours → verification
- 17/12/2026 16:40 · usine · statut verification → revue
- 17/12/2026 16:41 · usine · réserves non bloquantes transmises au pilote (1)
- 17/12/2026 16:41 · usine · statut revue → termine : fusionné (T-0018#1)
- 17/12/2026 16:42 · pilote · Arbitrage pilote sur la réserve de relecture : la spec S2 § 3.4 c l'emporte sur le test du ticket (conception approuvée par l'humain). Le bornage ω à ±2×rate en FA OFF est à implémenter et le test « pitch = 1 pendant 1 s → ω.x = −4 » était erroné (il ignorait la borne 3,6). Correction portée par le ticket correctif T-0029 (séquentiel après T-0019, mêmes fichiers). Le saut de ligne final du fichier de test est aussi repris dans T-0029.

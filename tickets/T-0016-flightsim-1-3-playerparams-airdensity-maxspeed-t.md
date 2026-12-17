---
id: T-0016
title: "FlightSim 1/3 : playerParams, airDensity, maxSpeed + tests"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0003
  - T-0010
files:
  - game/src/sim/flight_sim.js
  - game/tests/unit/flight_sim.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:28:53Z
updated: 2026-12-17T15:37:21Z
---

## Contexte
Jalon M1, premier tiers du stub posé par T-0003 (ticket J1-05 de la référence) : uniquement playerParams, airDensity et maxSpeed — ne pas toucher step/updateBoost/updateRotation/updateTranslation (tickets suivants, même fichier). Spécification : docs/reference/trois-planetes/specs/S2-vol-physique.md § 2 (V-04 à V-06). Valeurs : Cfg.Ship (THRUST_MAIN 60, MAX_SPEED_ATMO 80, MAX_SPEED_SPACE 350, BOOST_MULTIPLIER 4, ATMO_FULL_DENSITY 0,25), Cfg.Air (SCALE_HEIGHT 160, CEILING 600), Cfg.Upgrades.TRACKS.engine.values. Skill utile : tests-node.

## Contrats
Stubs existants (T-0003, JSDoc complet) : static playerParams(level:number)→FlightParams (level borné 0..3 arrondi ; multiplie thrustMain, thrustVertical, thrustLateral, maxSpeedAtmo, maxSpeedSpace par Cfg.Upgrades.TRACKS.engine.values[level] ; niveau 2 → thrustMain 84) ; static airDensity(altitude:number)→number (< 0 → 1 ; > Cfg.Air.CEILING 600 → 0 ; sinon exp(−altitude / Cfg.Air.SCALE_HEIGHT 160)) ; static maxSpeed(params:FlightParams,density:number,boosting:boolean)→number (densité > 0 → lerp(maxSpeedSpace, maxSpeedAtmo, min(1, density / Cfg.Ship.ATMO_FULL_DENSITY 0,25)) sans turbo ; densité 0 → maxSpeedSpace × (boostMultiplier si boosting, sinon 1)).

## Comportement attendu
1. playerParams(level) : level arrondi et borné [0,3] (−1 → 0 ; 9 → 3) ; new FlightParams() puis multiplication des 5 champs par Cfg.Upgrades.TRACKS.engine.values[level] ; niveau 2 → thrustMain = 60 × 1,4 = 84.
2. airDensity(altitude) : altitude < 0 → 1 ; altitude > 600 → 0 ; sinon exp(−altitude / 160). Exemples : airDensity(−10) = 1 ; airDensity(0) = 1 ; airDensity(160) = exp(−1) ≈ 0,3679 ; airDensity(600) = exp(−3,75) ≈ 0,0235 ; airDensity(601) = 0.
3. maxSpeed(params, density, boosting) : densité > 0 → lerp(maxSpeedSpace 350, maxSpeedAtmo 80, min(1, density / 0,25)) — PAS de turbo dans l'air ; densité 0 → 350 × (boosting ? 4 : 1). Exemples : maxSpeed(params, 1, false) = 80 ; maxSpeed(params, 0, true) = 1400 ; maxSpeed(params, 0, false) = 350.
4. Ne PAS implémenter step/updateBoost/updateRotation/updateTranslation dans ce ticket (ils restent des stubs).

## Contraintes
- Ne change AUCUNE signature ; ne touche pas les autres méthodes du fichier.
- sim/ : aucune DOM, aucune scène.
- Valeurs toujours via Cfg.* (jamais en dur).
- Fichier ≤ 300 lignes (le fichier grossira aux tickets suivants).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] flight_sim.test.js vert sur les exemples chiffrés ci-dessus.
- [ ] Le fichier flight_sim.js garde les stubs des 4 autres méthodes (comportement inchangé).

## Tests attendus
- flight_sim.test.js : airDensity(−10) = 1 ; airDensity(0) = 1 ; airDensity(160) ≈ 0,3679 (±1e-4) ; airDensity(600) ≈ 0,0235 ; airDensity(601) = 0.
- flight_sim.test.js : maxSpeed(params, 1, false) = 80 ± 1e-6 ; maxSpeed(params, 0, true) = 1400 ; maxSpeed(params, 0, false) = 350 ; maxSpeed(params, 0,25, false) = 80.
- flight_sim.test.js : playerParams(2).thrustMain = 84 ; playerParams(−1) = niveau 0 (thrustMain 60) ; playerParams(9) = niveau 3.
- flight_sim.test.js : playerParams ne modifie pas FlightParams par défaut des autres champs (dragAtmo, pitchRate… égaux aux valeurs par défaut du type).

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/sim/flight_sim.js
- docs/reference/trois-planetes/specs/S2-vol-physique.md § 2
- game/src/core/types/flight_params.js

## Journal
- 17/12/2026 16:28 · pilote · ticket créé
- 17/12/2026 16:36 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:36 · ouvrier · rapport : Implémentation du premier tiers de FlightSim (T-0016) : playerParams(level) (level arrondi et borné 0..3, multiplication des 5 champs marqués par Cfg.Upgrades.TRACKS.engine.values[level]), airDensity(altitude) (1 sous la mer, exp(−altitude/Cfg.Air.SCALE_HEIGHT) jusqu'à Cfg.Air.CEILING, 0 au-delà) et maxSpeed(params, density, boosting) (lerp espace/atmo en l'air selon Cfg.Ship.ATMO_FULL_DENSITY, turbo multiplicatif seulement dans le vide via params.boostMultiplier). Tests node --test écrits d'après les exemples chiffrés du ticket (10 tests verts). Les stubs step/updateBoost/updateRota
- 17/12/2026 16:36 · usine · statut en_cours → verification
- 17/12/2026 16:36 · usine · statut verification → revue
- 17/12/2026 16:37 · usine · statut revue → termine : fusionné (T-0016#1)

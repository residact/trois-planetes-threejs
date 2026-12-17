---
id: T-0046
title: "Sim gravity : gravityAt, computeEnvironment, nearestPlanet (spec §4) + tests"
status: termine
type: code
priority: 1
milestone: M1
labels: []
depends:
  - T-0045
files:
  - game/src/sim/gravity.js
  - game/tests/unit/gravity.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:28:27Z
updated: 2026-12-17T20:35:55Z
---

## Contexte
M2 « Gravité ». Module pur (aucun DOM/renderer, spec §0.2). Consomme Cfg.Gravity (T-0045 : PLANETS centres/g0, ATMOSPHERE_RADIUS 1600, SPACE_MUL 3, BLEND 400, R_MIN_FACTOR 0.5). Pas de géante gazeuse en M2 (Tempestas = M7) : la somme porte sur les 3 planètes uniquement — noter le choix en commentaire d'en-tête. Skill utile : architecture-jeu, tests-node.

## Contrats
/** @typedef {import("../core/types/flight_env.js").FlightEnv} FlightEnv */
/** Centre de la planète id dans out (id inconnu → origine (0,0,0), jamais d'exception). @param {number} id @param {THREE.Vector3} out @returns {void} */ export function planetCenter(id, out).
/** Planète au centre le plus proche ; null si > Cfg.Planet.SOI_RADIUS (3000) du plus proche centre. @param {THREE.Vector3} pos @returns {number|null} */ export function nearestPlanet(pos).
/** Somme sur TOUTES les planètes : g0 × (R/r)² × m(r) vers le centre ; r borné à R×R_MIN_FACTOR (500 m) en min (≤ 4·g0) ; r < 1e-9 → planète ignorée ; m(r) = 1 + (SPACE_MUL−1)×smoothstep(ATMOSPHERE_RADIUS, ATMOSPHERE_RADIUS+BLEND, r). Écrit dans out, aucune allocation. @param {THREE.Vector3} pos @param {THREE.Vector3} out @returns {void} */ export function gravityAt(pos, out).
/** ComputeEnvironment : planet = nearestPlanet ; gravity = gravityAt ; si null → altitude Infinity, airDensity 0 ; sinon altitude = |pos−centre| − RADIUS, airDensity = airDensity(altitude) (import de sim/flight_sim.js). out.gravity = même objet. @param {THREE.Vector3} pos @param {FlightEnv} out @returns {void} */ export function computeEnvironment(pos, out).

## Comportement attendu
1. planetCenter(0, out) → (0,0,0) ; planetCenter(1, out) → (16000,0,0) ; planetCenter(2, out) → (9000,0,6000) ; planetCenter(99, out) → (0,0,0).
2. nearestPlanet((0,0,0)) === 0 ; nearestPlanet((16000,0,0)) === 1 ; nearestPlanet((9000,0,6000)) === 2 ; nearestPlanet((50000,50000,50000)) === null (> 3000 m de tout centre).
3. Gravité à la surface de Terra (r = 1000) : |g| = 9 × 1 × m(1000) ; m(1000) = 1 (smoothstep(1600,2000,1000) = 0) → 9 m/s² vers (0,0,0).
4. À r = 1600 : m = 1 ; à r = 2000 : m = SPACE_MUL = 3 ; à r = 1800 (milieu) : m = 1 + 2×0.5 = 2 (continuité, pas de saut).
5. r borné : position à r = 100 (centre de Terra) → traction Terra = g0 × (1000/500)² × m = 9 × 4 × 1 = 36 m/s² (≤ 4·g0) ; r < 1e-9 → planète ignorée (pas de NaN).
6. Somme : position (8000,0,0) → contribution Terra g0×(1000/8000)² = 0.140625 vers −X… direction vers (0,0,0) ; contribution Mineria : r = |(9000,0,6000)−(8000,0,0)| = √(10⁶+36×10⁶) ≈ 6082.77 → 7×(1000/6082.77)² ≈ 0.18886 vers son centre ; Kharon : r = 8000 → 11×(1/64) ≈ 0.171875. |g| total = somme vectorielle des trois (m = 1 partout, r < 1600 faux → m=1).
7. computeEnvironment((0,1500,0)) : planet 0, altitude = 500, airDensity = exp(−500/160) ≈ 0.0439 (airDensity de flight_sim), gravity ≠ 0 ; computeEnvironment((50000,50000,50000)) : planet null, altitude Infinity, airDensity 0, gravity = somme des 3 planètes ≠ 0 (jamais 0).
8. Fronde : position (1900,0,0) relative à Terra, vitesse (0,0,250) tangentielle → après 10 s de pas à 1/60 avec gravityAt intégré (Euler explicite), déviation de la direction de v > 20° et |v| conservé à ±5 %.
9. Cas limite dt quelconque : gravityAt ne dépend pas du dt (fonction d'état) ; out réutilisé entre appels (pas d'allocation : le même objet en second argument).

## Contraintes
- Deux fichiers : game/src/sim/gravity.js + game/tests/unit/gravity.test.js.
- Aucune allocation par appel (Vector3 temporaires au niveau module) ; aucune dépendance DOM/Three scene.
- smoothstep dégénéré (edge1 ≤ edge0) : 0 sous edge0, 1 au-dessus (helper local ou sim/mathUtils existant).
- Pas de géante gazeuse en M2 (commentaire d'en-tête).
- Fichier ≤ 300 lignes.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] gravity.test.js vert : points 1-9 chiffrés ci-dessus.
- [ ] gravityAt sur out réutilisé : même référence (pas d'allocation détectée par comptage d'objets).
- [ ] grep « allocation » du fichier : aucun new THREE.Vector3 dans gravityAt/computeEnvironment.

## Tests attendus
- centres + nearestPlanet (3 planètes + null au-delà de 3000 m).
- gravité surface Terra = 9 ; m(1600)=1, m(2000)=3, m(1800)=2 ; r borné 500 → 36 m/s² ; r<1e-9 ignoré sans NaN.
- somme vectorielle à (8000,0,0) : valeurs 0.140625 / 0.171875 / 0.18886 (±1e-4).
- computeEnvironment : altitude 500 + airDensity ≈ 0.0439 en (0,1500,0) ; null/Infinity/0 + gravity ≠ 0 loin des planètes.
- fronde : déviation > 20° et |v| ±5 % après 10 s à 250 m/s passant à ~1900 m.

## Pièces jointes
- game/src/core/cfg.js
- docs/reference/trois-planetes/specs/S2-vol-physique.md

## Journal
- 17/12/2026 21:28 · pilote · ticket créé
- 17/12/2026 21:29 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:34 · ouvrier · rapport : Implémenté game/src/sim/gravity.js (module pur, ≤300 lignes, aucune allocation par appel : temporaires au niveau du module) avec planetCenter, nearestPlanet, gravityAt (somme sur les 3 planètes de Cfg.Gravity, r borné à 500 m, m(r) smoothstep 1600→2000, r<1e-9 ignoré) et computeEnvironment (planet/altitude/airDensity via FlightSim.airDensity, out.gravity réutilisé) ; commentaire d'en-tête notant l'absence de géante gazeuse en M2 (Tempestas = M7, gasDensity = 0). Écrit game/tests/unit/gravity.test.js : 11 tests couvrant les points 1-9 du ticket (centres, nearestPlanet + null, gravité
- 17/12/2026 21:34 · usine · statut en_cours → verification
- 17/12/2026 21:35 · usine · statut verification → revue
- 17/12/2026 21:35 · usine · statut revue → termine : fusionné (T-0046#1)

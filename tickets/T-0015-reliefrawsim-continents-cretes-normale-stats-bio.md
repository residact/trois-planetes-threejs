---
id: T-0015
title: "ReliefRawSim : continents, crêtes, normale, stats biomes + tests"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0002
  - T-0011
files:
  - game/src/sim/relief_raw_sim.js
  - game/tests/unit/relief_raw_sim.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:28:53Z
updated: 2026-12-17T15:38:13Z
---

## Contexte
Jalon M1. Implémenter le stub posé par T-0002 (ne change aucune signature). Spécification : docs/reference/trois-planetes/specs/S1-monde-rendu.md § 3 (relief) et § 4 (biomes). Bruit : src/sim/noise.js (T-0011) + MathSim.mulberry32. Valeurs Cfg.Terrain : CONTINENT_AMPLITUDE 60, OCTAVES 5, BASE_FREQUENCY 0,9, LACUNARITY 2, PERSISTENCE 0,45, RIDGE_OCTAVES 3, RIDGE_FREQUENCY 2, RIDGE_LACUNARITY 2, RIDGE_GAIN 0,5, NORMAL_EPSILON 1, SAND_MAX_HEIGHT 6, SNOW_MIN_HEIGHT 140, ROCK_SLOPE 40°. Hauteurs bornées [Cfg.Planet.MIN_HEIGHT −120, MAX_HEIGHT 180]. Critère de sortie M1 : stats biomes Terra sur 20 000 points dans [0,38 ; 0,08 ; 0,32 ; 0,13 ; 0,09] ± 0,05 (ordre Ids.Biome : SEABED, SAND, GRASS, ROCK, SNOW). Skill utile : tests-node.

## Contrats
Stubs existants (T-0002, JSDoc complet avec exemples) : class ReliefRawSim (statiques) : heightAt(planet:number,dir:Vector3)→number (bornée [MIN_HEIGHT, MAX_HEIGHT], planète inconnue → console.error et 0) ; continentNoise(planet)→Noise3D (créé au premier appel, toujours le MÊME objet) ; ridgeNoise(planet)→Noise3D (idem) ; normalAt(planet,dir,out:Vector3)→Vector3 (différences finies, pas angulaire Cfg.Terrain.NORMAL_EPSILON, dir non unitaire accepté) ; biomeAt(height,slope,latitude)→number (Ids.Biome) ; biomeFractions(planet,samples,seedValue)→Float32Array(5) (index = Ids.Biome).
Ids.Biome : SEABED 0, SAND 1, GRASS 2, ROCK 3, SNOW 4.

## Comportement attendu
1. heightAt : h = bruit continent fBm (5 octaves, Cfg.Terrain) × CONTINENT_AMPLITUDE + crêtes ridées (3 octaves, masque sur les terres) selon la formule de S1 § 3 ; résultat borné [−120, 180] ; déterministe : même dir → même hauteur.
2. continentNoise/ridgeNoise : un objet de bruit par planète (createNoise3D(seed de la planète via Cfg.Planet.PLANETS[planet].seed)), créé au premier appel puis RETOURNÉ TEL QUEL (=== aux appels suivants) ; planète inconnue → console.error et 0 pour heightAt.
3. normalAt : différences finies sur la sphère avec pas angulaire NORMAL_EPSILON 1 m / RADIUS 1000 = 0,001 rad ; normale unitaire (|out| = 1 ± 1e-6) ; dir non unitaire → normalisé d'abord.
4. biomeAt(height, slope, latitude) selon S1 § 4 : height < 0 → SEABED ; slope ≥ ROCK_SLOPE 40° → ROCK ; height ≥ SNOW_MIN_HEIGHT 140 ou latitude polaire (|lat| ≥ seuil S1 § 4) → SNOW ; height ≤ SAND_MAX_HEIGHT 6 → SAND ; sinon GRASS.
5. biomeFractions : directions uniformes sur la sphère tirées avec MathSim.mulberry32(seedValue) ; pour chaque direction, hauteur = heightAt, pente = angle entre normale et verticale, latitude = atan2(|y|, longueur horizontale) ; fractions par biome / nombre d'échantillons.
6. Ajuster les termes internes (biais, masques de crêtes) de la formule de S1 § 3 pour que les fractions de Terra (planète 0, seed 1337) sur 20 000 points tombent dans [0,38 ; 0,08 ; 0,32 ; 0,13 ; 0,09] ± 0,05 — c'est le critère de sortie du jalon.
7. Cas limites : heightAt sur planète inconnue (ex. 9) → console.error et 0 ; biomeFractions avec samples 0 → Float32Array(5) de 0.

## Contraintes
- Ne change AUCUNE signature du stub.
- Pur et déterministe : aucune DOM, aucun état global sauf les caches de bruit par planète.
- Les constantes vivent dans Cfg.Terrain / Cfg.Planet, jamais en dur dans le fichier.
- Fichier ≤ 300 lignes.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] relief_raw_sim.test.js vert : bornes, déterminisme, objets de bruit stables, normale unitaire, biomes aux seuils.
- [ ] Critère de sortie M1 prouvé : biomeFractions(0, 20000, graine) ≈ [0,38 ; 0,08 ; 0,32 ; 0,13 ; 0,09] ± 0,05 et somme = 1 ± 1e-3.

## Tests attendus
- relief_raw_sim.test.js : heightAt(0, dir) ∈ [−120, 180] sur 100 directions ; même dir → même valeur ; heightAt(9, dir) → 0.
- relief_raw_sim.test.js : continentNoise(0) === continentNoise(0) ; continentNoise(1) !== continentNoise(0) ; ridgeNoise stable.
- relief_raw_sim.test.js : normalAt(0, (0,1,0), out) → |out| = 1 ± 1e-6 ; dir non unitaire accepté.
- relief_raw_sim.test.js : biomeAt(−10,0,0) = SEABED ; biomeAt(3,0,0,2) = SAND ; biomeAt(50,0,0,2) = GRASS ; biomeAt(50, 0,8 rad, 0,2) = ROCK (≥ 40°) ; biomeAt(150,0,0) = SNOW.
- relief_raw_sim.test.js : biomeFractions(0, 20000, 1) : somme = 1 ± 1e-3 ; SEABED 0,38 ± 0,05 ; SAND 0,08 ± 0,05 ; GRASS 0,32 ± 0,05 ; ROCK 0,13 ± 0,05 ; SNOW 0,09 ± 0,05.
- relief_raw_sim.test.js : biomeFractions(0, 0, 1) → Float32Array(5) de zéros.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/sim/relief_raw_sim.js
- docs/reference/trois-planetes/specs/S1-monde-rendu.md § 3 et § 4
- game/src/core/cfg.js blocs Terrain, Planet

## Journal
- 17/12/2026 16:28 · pilote · ticket créé
- 17/12/2026 16:35 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:37 · ouvrier · rapport : Implémentation de ReliefRawSim (stub T-0002, signatures inchangées) : heightAt selon S1 § 3 (fBm continentale 5 octaves + biais, crêtes ridées 3 octaves masquées par smoothstep, bornes [−120, 180]), caches de bruit par planète (continent : seed, crêtes : seed+1) rendus tel quel après création, normalAt par différences finies (pas 0,001 rad, normale unitaire, dir non unitaire accepté), biomeAt et biomeFractions selon S1 § 4 avec MathSim.mulberry32. Critère de sortie M1 atteint sans retouche : fractions Terra sur 20 000 points = [0,384 ; 0,055 ; 0,342 ; 0,145 ; 0,074], somme 1 ± 1e-5,
- 17/12/2026 16:37 · usine · statut en_cours → verification
- 17/12/2026 16:37 · usine · statut verification → revue
- 17/12/2026 16:38 · usine · réserves non bloquantes transmises au pilote (1)
- 17/12/2026 16:38 · usine · statut revue → termine : fusionné (T-0015#1)

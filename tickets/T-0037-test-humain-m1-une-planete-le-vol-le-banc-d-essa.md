---
id: T-0037
title: "Test humain M1 : Une planète, le vol, le banc d'essai (J1)"
status: test_humain
type: test_humain
priority: 2
milestone: M1
labels: []
depends: []
files: []
parent: null
thinking: null
captures: []
attempts: 0
assignee: humain
created: 2026-12-17T16:23:20Z
updated: 2026-12-17T16:23:20Z
---

## Fiche de test du jalon M1

_Fiche en préparation : le pilote rédige les scénarios à jouer. La validation est possible dès qu'elle est complète._

### Critères de sortie
- [ ] C1 · tools/check.sh vert ; stats de biomes de Terra (20 000 points) : fonds 38 %, herbe 32 %, roche 13 %, neige 9 %, sable 8 % (±5)
- [ ] C2 · Concordance maillage / relief pur ≤ 1e-3 m sur les bords ; écart perçu ≤ 0,5 m sur 200 directions
- [ ] C3 · Scénario 8 km → 50 m : terrain_ready vrai en ≤ 10 s simulées à chaque palier, captures sans trou
- [ ] C4 · Vol à 350 m/s dans le banc d'essai : position interpolée (aucun saut > 1 image) ; test humain : souris naturelle, décor qui ne tremble pas

### Fonctionnalités livrées à vérifier
- [ ] T-0009 · Modèle vaisseau joueur S-32 Kite : passe 1 (volume, dimensions, ancrages) (asset)
- [ ] T-0010 · MathSim : helpers, mulberry32, integrateRotation + tests (code)
- [ ] T-0011 · Noise : bruit simplex 3D seedé + tests (code)
- [ ] T-0012 · Quadtree : clés de chunk, faces du cube, LOD split/merge + tests (code)
- [ ] T-0013 · WorldEnv + SunLight + Stars : environnement, soleil, fond d'étoiles + tests (code)
- [ ] T-0014 · ChaseCamera : caméra de poursuite, élan, FOV, freeze + tests (code)
- [ ] T-0015 · ReliefRawSim : continents, crêtes, normale, stats biomes + tests (code)
- [ ] T-0016 · FlightSim 1/3 : playerParams, airDensity, maxSpeed + tests (code)
- [ ] T-0017 · Shader terrain v1 : GLSL + PlanetMaterials (uniforms Cfg, cache) (shader)
- [ ] T-0018 · FlightSim 2/3 : step (posé), turbo, rotation + tests (code)
- [ ] T-0019 · FlightSim 3/3 : updateTranslation (poussée, assistance, limiteurs) + tests (code)
- [ ] T-0020 · ChunkMesh + TerrainWorkerPool : maillage, skirt, concordance, file (code)
- [ ] T-0021 · PlanetBody + PlanetRenderer : quadtree de chunks, océan, terrain_ready (code)
- [ ] T-0022 · Player : vaisseau joueur (FlightSim, placeAt, tangentBasis) + tests (code)
- [ ] T-0024 · Banc d'essai : terrain plat, piste, vol 350 m/s interpolé, scénario (integration)
- [ ] T-0025 · main.js : univers, vaisseau, caméra de poursuite, commandes debug (integration)
- [ ] T-0026 · Scénarios J1 : espace 8 km, approche 300 m, basse altitude 50 m (integration)
- [ ] T-0027 · Assets : placeholder partagé et .glb corrompu non compté chargé (integration)
- [ ] T-0028 · ReliefRawSim : tests de frontière des seuils de biome (spec S1 § 4) (correctif)
- [ ] T-0029 · FlightSim : bornage ω à ±2×rate en FA OFF (S2 § 3.4 c) + test corrigé (correctif)
- [ ] T-0030 · ChunkMesh : boucle de jupe sans allocation par sommet (correctif)
- [ ] T-0031 · Player : tests placeAt ancrés sur la convention sphérique (S1 § 5) (correctif)
- [ ] T-0032 · PlanetRenderer : découper sous 300 lignes (helpers + tests scindés) (code)
- [ ] T-0033 · world_preview : planète A, soleil, étoiles, preview_view/preview_ready (code)
- [ ] T-0034 · world_preview : setup WorldEnv (lumière ambiante) — océan noir la nuit (correctif)
- [ ] T-0035 · Testbed : remplacer le test tautologique de détermination par des ancres (correctif)
- [ ] T-0036 · main.js : réduire sous 300 lignes (JSDoc compressibles) (correctif)

## Objectif
Voler autour de Terra de 8 km jusqu'à 50 m sans trou ni saut de LOD, et essayer le vol sur un banc d'essai plat.

## Journal
- 17/12/2026 17:23 · usine · ticket créé

---
id: T-0020
title: "ChunkMesh + TerrainWorkerPool : maillage, skirt, concordance, file"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0002
  - T-0004
  - T-0006
  - T-0012
  - T-0015
files:
  - game/src/world/chunk_mesh.js
  - game/src/world/worker_pool.js
  - game/tests/unit/chunk_mesh.test.js
  - game/tests/unit/worker_pool.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:29:30Z
updated: 2026-12-17T15:47:25Z
---

## Contexte
Jalon M1. Implémenter les stubs fusionnés de T-0004 (chunk_mesh) et T-0006 (worker_pool) — relire game/src/world/chunk_mesh.js dans le dépôt : positions RELATIVES au centre du chunk, attribut aHeight. Décision D-03 (docs/decisions.md) : au J1 le maillage tourne sur le fil principal via une FABRIQUE INJECTABLE (pas de Worker réel, pas de bundler) ; la fabrique par défaut appelle buildChunkData. Le maillage échantillonne ReliefRawSim (T-0015) : concordance structurelle. Leçon historique : « count ?? 0 » créait 0 worker invisible aux tests — le constructeur par défaut DOIT créer Cfg.Lod.WORKER_COUNT (4). Valeurs : Cfg.Lod.CHUNK_RESOLUTION 33, SKIRT_DEPTH_FACTOR 0.05, MAX_UPLOADS_PER_FRAME 6, WORKER_COUNT 4 ; palette biomes Cfg.Terrain. Le typedef ChunkKey local du stub peut être remplacé par l'import depuis ../sim/quadtree.js (module fusionné). Skills utiles : three-js, tests-node.

## Contrats
Stubs fusionnés (relire les fichiers du dépôt) : chunk_mesh.js : typedef ChunkGeometryData {id, planet, key:string, center:Vector3, positions/normals/colors/heights:Float32Array, indices:Uint32Array, minHeight, maxHeight} — positions RELATIVES au centre ; buildChunkData(req:ChunkRequest)→ChunkGeometryData (PUR) ; transferables(data)→ArrayBuffer[] (5 buffers) ; buildChunkGeometry(data)→BufferGeometry (attributs position, normal, color (3), aHeight (1), index, computeBoundingSphere). worker_pool.js (stub T-0006) : typedef WorkerFactory ; class TerrainWorkerPool { constructor(count = Cfg.Lod.WORKER_COUNT, factory:WorkerFactory|null = null) ; request(planet,key:string,priority)→number ; cancel(id)→void ; drain(out:ChunkGeometryData[],max)→number ; get pending→number ; dispose()→void }.
Grille : CHUNK_RESOLUTION 33 vertices par côté ; jupes : 4 × N sommets de bord abaissés radialement de chunkSize(depth) × SKIRT_DEPTH_FACTOR 0.05 ; heights = hauteur par sommet (profondeur océan, S1 § 9.4).

## Comportement attendu
1. buildChunkData : grille 33×33 (index = j·N + i, i suit u, j suit v) ; chaque sommet : dir = faceUvToDir interpolé dans le quad (face, depth, x, y), sample = ReliefRawSim.heightAt, position = dir × (RADIUS 1000 + sample) − center (RELATIVE au centre, center = chunkCenterDir × (RADIUS + hauteur moyenne)) ; normale = ReliefRawSim.normalAt ; couleur = palette du biome (ReliefRawSim.biomeAt × couleurs Cfg.Terrain) ; aHeight/heights = hauteur par sommet ; minHeight/maxHeight sur la grille seule ; indices Uint32 (deux triangles par quad).
2. Jupes : 4 × N sommets de bord, abaissés RADIALEMENT de chunkSize(depth) × 0.05 — les bordures de profondeurs différentes se recouvrent sans trou.
3. Concordance (critère de sortie M1) : pour chaque sommet, |(center + positions[i]).length() − RADIUS| = heights[i] ± 1e-3 (le maillage lit le MÊME module que le relief pur) ; sur 200 directions de bord entre deux chunks voisins de profondeurs différentes, écart perçu ≤ 0,5 m (jupe).
4. transferables(data) : les 5 ArrayBuffer (positions, normals, colors, heights, indices), sans copie.
5. buildChunkGeometry(data) : BufferGeometry avec attributes position/normal/color (Float32BufferAttribute), aHeight (1), index Uint32, computeBoundingSphere ; Float32Array utilisés tels quels.
6. TerrainWorkerPool : count par défaut = Cfg.Lod.WORKER_COUNT 4 (JAMAIS 0 : régression de leçon) ; fabrique null → fabrique par défaut synchrone (buildChunkData) ; request → id croissant, déduplique les clés déjà en file ; drain(out, max) sort au plus max (6) résultats, du plus prioritaire au moins ; cancel(id) retire ; pending = en attente ; dispose() vide tout.
7. Cas limites : depth 0 → toujours 33×33 ; drain sur file vide → 0 ; cancel d'un id inconnu → sans effet.
8. Tests worker_pool avec fabrique factice injectable (ChunkGeometryData synthétiques) — aucun Worker réel, aucun WebGL.

## Contraintes
- Ne change AUCUNE signature des stubs fusionnés.
- world/ : pas de DOM ; three autorisé (géométries) ; aucun WebGLRenderer.
- Valeurs via Cfg.Lod / Cfg.Terrain, jamais en dur.
- Fichiers ≤ 300 lignes ; commentaires en français.
- Pas de Worker réel ni de bundler (D-03) : fabrique injectable uniquement.
- Le typedef ChunkKey local du stub chunk_mesh.js peut être remplacé par import("../sim/quadtree.js").ChunkKey (module fusionné) — signature inchangée.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] chunk_mesh.test.js vert : 33×33 vertices, concordance |(center + position) − RADIUS| = heights ± 1e-3, écart perçu ≤ 0,5 m sur 200 directions de bord, BufferGeometry avec index et attributes position/normal/color/aHeight.
- [ ] worker_pool.test.js vert : 4 fabriques par défaut (régression « 0 worker »), file priorisée, drain ≤ 6, dédup, cancel, dispose.

## Tests attendus
- chunk_mesh.test.js : buildChunkData({id:1, planet:0, key:{face:0,depth:2,x:1,y:1}}) → positions.length = 33×33×3 (jupes comprises dans le compte rendu par le stub) ; heights finis ; minHeight ≤ maxHeight.
- chunk_mesh.test.js : pour chaque sommet i, |(center + positions[i]).length() − 1000| ≈ heights[i] ± 1e-3.
- chunk_mesh.test.js : 200 points de bord entre chunk depth 2 et ses voisins depth 3 → écart vertical ≤ 0,5 m (jupe).
- chunk_mesh.test.js : buildChunkGeometry → BufferGeometry, attributes position/normal/color/aHeight, index non nul, boundingSphere défini.
- worker_pool.test.js : new TerrainWorkerPool() → fabrique par défaut ; new TerrainWorkerPool(2, fabriqueFausse) → 2 fabriques créées (régression count ?? 0).
- worker_pool.test.js : request ×10 → ids uniques, dédup même clé ; drain(out, 6) ≤ 6, ordre par priorité ; pending cohérent ; cancel(id) puis drain → ce chunk absent ; dispose() → pending 0.

## Pièces jointes
- game/src/world/chunk_mesh.js (stub fusionné T-0004)
- docs/reference/trois-planetes/game-contrats-j1/src/world/worker_pool.js
- docs/decisions.md D-03
- docs/reference/trois-planetes/05-lecons.md

## Journal
- 17/12/2026 16:29 · pilote · ticket créé
- 17/12/2026 16:32 · pilote · Alignement sur le stub fusionné de chunk_mesh.js (T-0004) : positions RELATIVES au centre du chunk (mesh positionné à center), attribut aHeight (1) en plus de position/normal/color, et typedef ChunkKey désormais importable depuis ../sim/quadtree.js (module fusionné). Tests de concordance corrigés en conséquence.
- 17/12/2026 16:38 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:45 · ouvrier · rapport : Implémentation de chunk_mesh.js et worker_pool.js (stubs fusionnés T-0004/T-0006, signatures inchangées). buildChunkData échantillonne ReliefRawSim sur la grille 33×33 (index = j·N+i), positions RELATIVES au centre (chunkCenterDir × (R + hauteur moyenne)), normales normalAt, couleurs palette de biome (biomeAt × Cfg.Planet.PLANETS), jupes 4×N abaissées radialement de chunkSize(depth)×0.05 avec enroulement inversé e=0/e=1 (S1 § 7 : 1221 sommets, 6912 indices Uint32) ; transferables rend les 5 ArrayBuffer sans copie ; buildChunkGeometry assemble la BufferGeometry (BufferAttribute posé d
- 17/12/2026 16:45 · usine · statut en_cours → verification
- 17/12/2026 16:45 · usine · statut verification → revue
- 17/12/2026 16:47 · usine · réserves non bloquantes transmises au pilote (1)
- 17/12/2026 16:47 · usine · statut revue → termine : fusionné (T-0020#1)

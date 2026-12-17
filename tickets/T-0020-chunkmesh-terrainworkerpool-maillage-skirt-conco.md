---
id: T-0020
title: "ChunkMesh + TerrainWorkerPool : maillage, skirt, concordance, file"
status: pret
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
attempts: 0
assignee: ouvrier
created: 2026-12-17T15:29:30Z
updated: 2026-12-17T15:29:30Z
---

## Contexte
Jalon M1. Implémenter les stubs posés par T-0004 (chunk_mesh) et T-0006 (worker_pool). Décision D-03 (docs/decisions.md) : au J1 le maillage tourne sur le fil principal via une FABRIQUE INJECTABLE (pas de Worker réel, pas de bundler) ; la fabrique par défaut appelle buildChunkData. Le maillage échantillonne ReliefRawSim (T-0015) : la concordance maillage/relief est structurelle. Leçon historique : « count ?? 0 » créait 0 worker invisible aux tests — le constructeur par défaut DOIT créer Cfg.Lod.WORKER_COUNT (4). Valeurs : Cfg.Lod.CHUNK_RESOLUTION 33, SKIRT_DEPTH_FACTOR 0.05, MAX_UPLOADS_PER_FRAME 6, WORKER_COUNT 4 ; Cfg.Terrain (palette biomes pour les couleurs par sommet). Skills utiles : three-js, tests-node.

## Contrats
Stubs existants (JSDoc complet) : chunk_mesh.js : buildChunkData(req:ChunkRequest)→ChunkGeometryData (req : planet, key:ChunkKey, depth) ; ChunkGeometryData : positions/normals/colors/heights Float32Array, indices Uint32Array, center Vector3, minHeight/maxHeight number ; transferables(data:ChunkGeometryData)→ArrayBuffer[] ; buildChunkGeometry(data:ChunkGeometryData)→THREE.BufferGeometry. worker_pool.js : typedef WorkerFactory ; class TerrainWorkerPool { constructor(count = Cfg.Lod.WORKER_COUNT, factory:WorkerFactory|null = null) ; request(planet:number,key:string,priority:number)→number ; cancel(id:number)→void ; drain(out:ChunkGeometryData[],max:number)→number ; get pending→number ; dispose()→void }.
Grille : CHUNK_RESOLUTION 33 vertices par côté ; jupe (skirt) : anneau extérieur abaissé de SKIRT_DEPTH_FACTOR 0.05 × chunkSize(depth, RADIUS) pour masquer les fissures entre profondeurs différentes.

## Comportement attendu
1. buildChunkData : pour la grille 33×33 du chunk (face, depth, x, y via T-0012), échantillonner ReliefRawSim.heightAt sur la sphère (dir = faceUvToDir + interpolation dans le quad), positions = (RADIUS + hauteur) × dir, normales = ReliefRawSim.normalAt, couleurs = palette du biome (ReliefRawSim.biomeAt × couleurs Cfg.Terrain), indices Uint32 (deux triangles par quad) ; hauteur échantillonnée conservée dans heights, center = chunkCenterDir × (RADIUS + moyenne), minHeight/maxHeight min/max.
2. Jupe : répliquer l'anneau extérieur (1 rangée de vertices) et l'abaissér de 0,05 × chunkSize le long de la normale — les bordures de profondeurs différentes se recouvrent sans trou.
3. Concordance (critère de sortie M1) : aux vertices, |rayon − RADIUS| = hauteur échantillonnée à ± 1e-3 m près (le maillage lit le MÊME module que le relief pur) ; sur 200 directions de bord entre deux chunks voisins de profondeurs différentes, l'écart perçu ≤ 0,5 m (jupe).
4. transferables(data) : les ArrayBuffer de positions, normals, colors, heights, indices (pour un futur passage en Worker).
5. buildChunkGeometry(data) : BufferGeometry avec attributes position/normal/color (Float32BufferAttribute) + index (Uint32BufferAttribute) ; computeBoundingSphere.
6. TerrainWorkerPool : count par défaut = Cfg.Lod.WORKER_COUNT 4 (JAMAIS 0 : régression de leçon) ; fabrique null → fabrique par défaut synchrone (buildChunkData) ; request(planet, key, priority) → id croissant, déduplique les clés déjà en file ; drain(out, max) sort au plus max (MAX_UPLOADS_PER_FRAME 6) chunks terminés, du plus prioritaire au moins ; cancel(id) retire ; pending = en attente ; dispose() vide tout.
7. Cas limites : buildChunkData avec depth 0 (gros chunk) → toujours 33×33 vertices ; drain sur file vide → 0 ; cancel d'un id inconnu → sans effet.
8. Tests worker_pool avec une fausse fabrique injectable (fonction qui renvoie des ChunkGeometryData synthétiques) — aucun Worker réel, aucun WebGL.

## Contraintes
- Ne change AUCUNE signature des stubs.
- world/ : pas de DOM ; three autorisé (classes géométrie) ; aucun import de WebGLRenderer.
- Les valeurs vivent dans Cfg.Lod / Cfg.Terrain, jamais en dur.
- Fichiers ≤ 300 lignes ; commentaires en français.
- Pas de Worker réel ni de bundler (D-03) : fabrique injectable uniquement.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] chunk_mesh.test.js vert : 33×33 vertices, concordance ≤ 1e-3 m aux vertices, écart perçu ≤ 0,5 m sur 200 directions de bord, BufferGeometry avec index et 3 attributes.
- [ ] worker_pool.test.js vert : 4 fabriques par défaut (régression « 0 worker »), file priorisée, drain ≤ 6, dédup, cancel, dispose.

## Tests attendus
- chunk_mesh.test.js : buildChunkData({planet:0, key:{face:0,depth:2,x:1,y:1}, depth:2}) → positions.length = 33×33×3 (hors jupe comptée séparément) ; heights finis ; minHeight ≤ maxHeight.
- chunk_mesh.test.js : pour chaque vertex, |position.length() − 1000| ≈ heights[i] ± 1e-3.
- chunk_mesh.test.js : 200 points de bord entre chunk depth 2 et ses voisins depth 3 → écart vertical ≤ 0,5 m (jupe).
- chunk_mesh.test.js : buildChunkGeometry → BufferGeometry, attributes position/normal/color, index non nul, boundingSphere défini.
- worker_pool.test.js : new TerrainWorkerPool() → fabrique par défaut ; new TerrainWorkerPool(2, fabriqueFausse) → 2 fabriques créées (régression count ?? 0).
- worker_pool.test.js : request ×10 → ids uniques, dédup même clé ; drain(out, 6) ≤ 6, ordre par priorité ; pending cohérent ; cancel(id) puis drain → ce chunk absent ; dispose() → pending 0.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/world/chunk_mesh.js
- docs/reference/trois-planetes/game-contrats-j1/src/world/worker_pool.js
- docs/decisions.md D-03
- docs/reference/trois-planetes/05-lecons.md

## Journal
- 17/12/2026 16:29 · pilote · ticket créé

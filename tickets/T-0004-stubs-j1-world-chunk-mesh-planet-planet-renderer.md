---
id: T-0004
title: "Stubs J1 : world chunk_mesh, planet, planet_renderer, planet_materials"
status: termine
type: contrat
priority: 1
milestone: M1
labels: []
depends: []
files:
  - game/src/world/chunk_mesh.js
  - game/src/world/planet.js
  - game/src/world/planet_renderer.js
  - game/src/world/planet_materials.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:26:57Z
updated: 2026-12-17T15:28:43Z
---

## Contexte
Jalon M1. Cœur du rendu planète : stubs typés recopiés de la référence J1 pour débloquer ChunkMesh/PlanetRenderer et le shader du terrain. Skill utile : architecture-jeu. world/ peut utiliser core/, sim/ et three (classes et rendu), jamais la DOM.

## Contrats
Recopier TELLS QUELS (JSDoc complet, typedefs ChunkKey/ChunkRequest/ChunkGeometryData/WorkerFactory compris) :
- docs/reference/trois-planetes/game-contrats-j1/src/world/chunk_mesh.js : buildChunkData(req:ChunkRequest)→ChunkGeometryData (LE STUB LÈVE : throw new Error(\"non implémenté : ticket J1-09\"), pas de valeur neutre) ; transferables(data)→ArrayBuffer[] ; buildChunkGeometry(data)→THREE.BufferGeometry.
- docs/reference/trois-planetes/game-contrats-j1/src/world/planet.js : class PlanetBody extends THREE.Group { constructor() (name \"PlanetBody\", planetId = −1) ; setup(planet:number,terrainMaterial:ShaderMaterial)→void ; getTerrain()→Group|null ; getOcean()→Mesh|null ; isGroundMeshed(worldPos:Vector3)→boolean }.
- docs/reference/trois-planetes/game-contrats-j1/src/world/planet_renderer.js : class PlanetRenderer { constructor(planet,pool:TerrainWorkerPool,terrainMaterial:ShaderMaterial,oceanMaterial=null) (membre object3d = Group) ; preload() ; get ready→boolean ; update(cameraWorld) ; onChunk(data) ; get visibleChunks→number ; dispose() }.
- docs/reference/trois-planetes/game-contrats-j1/src/world/planet_materials.js : class PlanetMaterials (statiques) : terrainMaterial(planet)→ShaderMaterial ; setSunDirection(dir:Vector3)→void.

## Comportement attendu
1. Recopier chaque fichier de référence vers game/src/world/<même nom> sans changer aucune signature.
2. Corps stub : console.error("non implémenté : ticket …") (J1-09/10/11 selon la référence) puis valeur neutre (null, false, 0, [], new THREE.BufferGeometry(), new THREE.ShaderMaterial()) ; buildChunkData lève.
3. Conserver les typedefs (ChunkGeometryData : positions/normals/colors/heights Float32Array, indices Uint32Array, center Vector3, minHeight/maxHeight).

## Contraintes
- Ne change AUCUNE signature ; conserve le nom de classe PlanetBody (évite la confusion avec le bloc Cfg.Planet).
- Pas d'import de DOM ; les matériaux three sont créés mais jamais rendus par ces stubs.
- Commentaires en français ; guillemets doubles.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] Les 4 fichiers existent et exportent les classes/fonctions listées (importables par node --test sans erreur).
- [ ] buildChunkData lève une Error quand elle est appelée (comportement du stub de la référence).

## Tests attendus
- Aucun nouveau test (stubs) ; les tests existants restent verts.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/world/chunk_mesh.js
- docs/reference/trois-planetes/game-contrats-j1/src/world/planet.js
- docs/reference/trois-planetes/game-contrats-j1/src/world/planet_renderer.js
- docs/reference/trois-planetes/game-contrats-j1/src/world/planet_materials.js

## Journal
- 17/12/2026 16:26 · pilote · ticket créé
- 17/12/2026 16:27 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:27 · ouvrier · rapport : Copié les 4 fichiers de stub de la référence J1 (docs/reference/trois-planetes/game-contrats-j1/src/world/) vers game/src/world/ sans changer aucune signature : chunk_mesh.js (buildChunkData lève « non implémenté : ticket J1-09 », transferables, buildChunkGeometry), planet.js (PlanetBody), planet_renderer.js (PlanetRenderer), planet_materials.js (PlanetMaterials). run_check passe (tsc, 28 tests existants verts, ESLint, noms obsolètes, 22 modules importés par Chromium). Vérifié à l'exécution que buildChunkData lève bien une Error et que les classes/fonctions sont importables et se com
- 17/12/2026 16:27 · usine · statut en_cours → verification
- 17/12/2026 16:28 · usine · statut verification → revue
- 17/12/2026 16:28 · usine · statut revue → termine : fusionné (T-0004#1)

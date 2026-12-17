---
id: T-0021
title: "PlanetBody + PlanetRenderer : quadtree de chunks, océan, terrain_ready"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0004
  - T-0020
files:
  - game/src/world/planet.js
  - game/src/world/planet_renderer.js
  - game/tests/integration/planet.test.js
parent: null
thinking: null
captures: []
attempts: 3
assignee: null
created: 2026-12-17T15:30:03Z
updated: 2026-12-17T15:56:18Z
---

## Contexte
Jalon M1. Implémenter les stubs posés par T-0004 (J1-10). Rendu d'une planète (S1 § 9, docs/reference/trois-planetes/specs/S1-monde-rendu.md § 6 et § 9) : quadtree de LOD (T-0012), demandes de chunks au pool partagé (T-0020), priorité = distance caméra-centre / chunkSize, drain borné par image (Cfg.Lod.MAX_UPLOADS_PER_FRAME 6), jupes « jamais de trou ». Le rendu n'est visible qu'à l'écran : validation visuelle par les captures j1_preview_* du ticket world_preview ; ici tests node sans WebGL (géométries et pool factice). Skills utiles : three-js, tests-node.

## Contrats
Stubs existants (JSDoc complet, contrat S1 § 9) : class PlanetBody extends THREE.Group { constructor() (name \"PlanetBody\", planetId = −1) ; setup(planet:number,terrainMaterial:ShaderMaterial)→void (position Cfg.Planet.PLANETS[planet].position, nom « Planet_A/B/C », enfants « Terrain » (PlanetRenderer avec pool partagé) et « Océan » (sphère provisoire Cfg.Ocean, D-20)) ; getTerrain()→Group|null ; getOcean()→Mesh|null ; isGroundMeshed(worldPos:Vector3)→boolean (chunks du sol sous worldPos construits à la profondeur désirée) }.
class PlanetRenderer { constructor(planet,pool:TerrainWorkerPool,terrainMaterial,oceanMaterial=null) (object3d = Group « planet-X » au centre) ; preload() (splitTo(Cfg.Lod.STARTUP_DEPTH 2) + demande des 96 feuilles) ; get ready→boolean ; update(cameraWorld:Vector3) ; onChunk(data:ChunkGeometryData) (ignore planète différente / entrée disparue / id périmé) ; get visibleChunks→number ; dispose() (annule requêtes, libère géométries, PAS les matériaux partagés) }.
Pool : TerrainWorkerPool (T-0020) ; chunks : buildChunkGeometry (T-0020).

## Comportement attendu
1. PlanetBody.setup(planet, matériau) : position depuis Cfg.Planet.PLANETS[planet].position ; name « Planet_A » (planet 0), « Planet_B » (1), « Planet_C » (2) ; planetId = planet ; ajoute un enfant Group « Terrain » contenant l'object3d d'un PlanetRenderer(planet, pool partagé, matériau) et un Mesh « Océan » : sphère provisoire de rayon Cfg.Planet.RADIUS 1000 (Cfg.Ocean : RADIAL_SEGMENTS 128, RINGS 64, matériau simple translucide ALPHA 0,85 — le vrai océan arrive au J3).
2. PlanetRenderer.preload() : quadtree.splitTo(Cfg.Lod.STARTUP_DEPTH 2) puis pool.request pour chacune des 96 feuilles (priorité = profondeur).
3. ready : vrai quand toutes les feuilles désirées ont un mesh monté (objets three en object3d) ; faux avant preload/onChunk.
4. update(cameraWorld) : caméra monde convertie en repère local (position − position planète) ; quadtree.update ; demandes des feuilles manquantes (priorité = distance caméra-centre / chunkSize) ; retire les chunks trop éloignés.
5. onChunk(data) : ignore si la planète diffère, si l'entrée a disparu du quadtree ou si l'id de requête ne correspond plus ; sinon monte la géométrie (buildChunkGeometry + matériau terrain) dans object3d.
6. isGroundMeshed(worldPos) : direction sol = (worldPos − centre) normalisée ; vrai si les chunks couvrant ce point sont construits à la profondeur désirée pour l'altitude de la caméra courante (S1 § 6).
7. visibleChunks : nombre de chunks montés. dispose() : annule les requêtes pool, libère les géométries,-ne libère PAS les matériaux.
8. Cas limites : setup deux fois (idempotent ou recrée proprement) ; onChunk obsolète → aucun mesh ajouté ; update caméra loin → chunks libérés.
9. Tests node sans WebGL : pool = TerrainWorkerPool avec fabrique factice (ChunkGeometryData synthétiques) ; pas de rendu, seulement la scène three et le pool.

## Contraintes
- Ne change AUCUNE signature des stubs.
- Pas de DOM ; three autorisé (Group, Mesh, SphereGeometry) ; aucun WebGLRenderer.
- Valeurs via Cfg.Lod / Cfg.Planet / Cfg.Ocean, jamais en dur.
- Fichiers ≤ 300 lignes ; commentaires en français.
- Le pool est PARTAGÉ par les 3 planètes (une seule instance).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] planet.test.js (integration) vert : setup pose nom/position/enfants ; preload demande 96 feuilles ; ready après onChunk ; onChunk obsolète ignoré ; isGroundMeshed cohérent ; dispose libère.
- [ ] Aucun « trou » structurel : les 96 feuilles de preload sont toutes montées après drain complet (fabrique factice).

## Tests attendus
- planet.test.js : PlanetBody.setup(0, matériau) → name "Planet_A", position (0,0,0), enfant "Terrain" et enfant "Ocean" (Mesh, rayon 1000).
- planet.test.js : PlanetRenderer(0, poolFactice, matériau).preload() → 96 requêtes au pool ; ready faux tant que les chunks ne sont pas montés.
- planet.test.js : après drain + onChunk des 96 chunks factices → ready vrai, visibleChunks = 96.
- planet.test.js : onChunk avec data d'une autre planète ou id périmé → visibleChunks inchangé.
- planet.test.js : update(camera à 1000+altitude au-dessus de la surface) → demande des feuilles ; isGroundMeshed(point du sol sous la caméra) vrai après montage complet.
- planet.test.js : dispose() → requêtes annulées (pending pool 0), géométries libérées, matériau terrain toujours référencé.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/world/planet.js
- docs/reference/trois-planetes/game-contrats-j1/src/world/planet_renderer.js
- docs/reference/trois-planetes/specs/S1-monde-rendu.md § 6 et § 9

## Journal
- 17/12/2026 16:30 · pilote · ticket créé
- 17/12/2026 16:47 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:51 · ouvrier · rapport : Implémentation de PlanetBody et PlanetRenderer (T-0021) : PlanetBody.setup pose nom « Planet_A/B/C », position Cfg.Planet.PLANETS, enfants « Terrain » (PlanetRenderer avec le pool partagé, singleton module sharedTerrainPool()) et « Océan » (sphère provisoire Cfg.Ocean, D-20), recrée proprement si appelé deux fois. PlanetRenderer : quadtree de LOD (preload = splitTo(STARTUP_DEPTH) + 96 feuilles, priorité = profondeur ; update convertit la caméra monde en repère local, demande les feuilles manquantes avec priorité distance/chunkSize, annule/libère les chunks trop éloignés), onChunk ign
- 17/12/2026 16:51 · usine · statut en_cours → verification
- 17/12/2026 16:51 · usine · statut verification → revue
- 17/12/2026 16:52 · usine · statut revue → pret : tentative 1 en échec : Relecture : 1 point(s) bloquant(s).
- 17/12/2026 16:52 · usine · statut pret → en_cours : tentative 2/3
- 17/12/2026 16:52 · ouvrier · rapport : Correction du défaut de performance signalé dans planet_renderer.js : (1) le chunkId de chaque nœud du quadtree est désormais mis en cache dans un WeakMap<ChunkKey,string> au niveau du renderer (_idOfNode) — les nœuds étant stables d'une frame à l'autre, chaque nœud ne coûte qu'une seule chaîne, régénérée uniquement au split/merge ; update() ne fait plus que des lectures WeakMap/Set/Map. (2) Les ids des ancêtres stricts sont précalculés à la création de chaque entrée (tableau `ancestors`, borné par la profondeur du chunk et rare) ; _closestMeshedAncestor et _isNeeded lisent ce tablea
- 17/12/2026 16:52 · usine · statut en_cours → verification
- 17/12/2026 16:52 · usine · statut verification → revue
- 17/12/2026 16:53 · usine · statut revue → pret : tentative 2 en échec : Relecture : 1 point(s) bloquant(s).
- 17/12/2026 16:53 · usine · statut pret → en_cours : tentative 3/3
- 17/12/2026 16:55 · ouvrier · rapport : Corrigé `directionToFaceUv` (planet_renderer.js) comme demandé — suppression de la boucle de point fixe et de `INVERSE_ITERATIONS`, commentaires faux remplacés — mais AVEC une forme close exacte dérivée et vérifiée numériquement, pas la forme `dir_i/dir_dominant` prescrite : elle est mathématiquement fausse. Preuve : `spherify` (quadtree.js) n'est PAS une mise à l'échelle uniforme — sur une face du cube (dominante ±1) il produit déjà un vecteur unitaire (identité : somme des carrés = 1), donc `normalize(spherify(cube)) ≠ cube/|cube|`. Pour le contre-exemple du relecteur dir = (1,0,−0
- 17/12/2026 16:55 · usine · statut en_cours → verification
- 17/12/2026 16:55 · usine · statut verification → revue
- 17/12/2026 16:56 · usine · réserves non bloquantes transmises au pilote (1)
- 17/12/2026 16:56 · usine · statut revue → termine : fusionné (T-0021#3)

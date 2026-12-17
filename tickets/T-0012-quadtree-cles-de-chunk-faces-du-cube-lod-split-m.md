---
id: T-0012
title: "Quadtree : clés de chunk, faces du cube, LOD split/merge + tests"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0002
files:
  - game/src/sim/quadtree.js
  - game/tests/unit/quadtree.test.js
parent: null
thinking: high
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:28:11Z
updated: 2026-12-17T15:36:16Z
---

## Contexte
Jalon M1. Implémenter le stub posé par T-0002 : maillage de la sphère par 6 faces de cube subdivisées en quads (quadtree par face). Clés de chunk « face:depth:x:y ». Valeurs : Cfg.Lod.MAX_DEPTH 6, CHUNK_RESOLUTION 33, SKIRT_DEPTH_FACTOR 0.05, STARTUP_DEPTH 2, SPLIT_FACTOR 2, MERGE_FACTOR 2.6 (Cfg.Lod). La face cubique est projetée sur la sphère de rayon Cfg.Planet.RADIUS (1000). Skill utile : tests-node.

## Contrats
Stubs existants (T-0002) : typedef ChunkKey = {face:number, depth:number, x:number, y:number} ; chunkId(key:ChunkKey)→string ; chunkSize(depth:number,radius:number)→number ; faceUvToDir(face:number,u:number,v:number,out:Vector3)→Vector3 ; chunkCenterDir(key:ChunkKey,out:Vector3)→Vector3 ; class PlanetQuadtree { constructor(radius:number) ; update(cameraLocal:Vector3)→boolean ; leaves(out:ChunkKey[])→void ; splitTo(depth:number)→void }.
JSDoc de la référence : chunkId → « face:depth:x:y » ; chunkSize(depth,radius) = (π/2 × radius) / 2^depth (arc d'un quart de méridien subdivisé) : chunkSize(0,1000) ≈ 1570,796 ; chunkSize(6,1000) ≈ 24,544.

## Comportement attendu
1. chunkId({face:2, depth:3, x:5, y:1}) = "2:3:5:1".
2. chunkSize(0, 1000) ≈ 1570,796 ± 1e-3 ; chunkSize(6, 1000) ≈ 24,544 ± 1e-3.
3. faceUvToDir(face, u, v, out) : direction unité (|out| = 1 ± 1e-9) sur la face du cube (u, v ∈ [0,1]²) ; les 6 faces donnent 6 directions de centres distinctes ; u = v = 0,5 → centre de face.
4. chunkCenterDir(key, out) : direction unité du centre du chunk (projection sphérique du centre du quad).
5. PlanetQuadtree(radius) : initialisé à la profondeur de départ ; leaves(out) remplit out (vidé d'abord).
6. update(cameraLocal) : divise les chunks trop gros près de la caméra (facteur SPLIT_FACTOR 2), recolle ceux trop loin (MERGE_FACTOR 2,6, hystérésis) ; renvoie vrai si l'ensemble des feuilles change, faux sinon ; profondeur bornée à Cfg.Lod.MAX_DEPTH 6.
7. splitTo(2) : 6 faces × 4² = 96 feuilles ; splitTo(0) → 6 feuilles.
8. Cas limites : caméra loin de la planète (|pos| ≫ radius) → tous les chunks fusionnés ; mouvement de 0,1 m → update false (hystérésis) ; téléportation loin → update true.

## Contraintes
- Ne change AUCUNE signature du stub.
- Aucune DOM, aucune scène ; classes mathématiques de three seulement.
- Aucune allocation par update (out réutilisé, temporaires au niveau module).
- Fichier ≤ 300 lignes.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] quadtree.test.js vert : clés, tailles chiffrées, directions unités, 96 feuilles à depth 2, hystérésis split/merge.

## Tests attendus
- quadtree.test.js : chunkId({face:2,depth:3,x:5,y:1}) = "2:3:5:1".
- quadtree.test.js : chunkSize(0,1000) ≈ 1570,796 ; chunkSize(6,1000) ≈ 24,544 (±1e-3).
- quadtree.test.js : faceUvToDir → |out| = 1 ± 1e-9 pour les 6 faces et (0,0), (0,5), (1,1) ; 6 centres de face distincts.
- quadtree.test.js : PlanetQuadtree(1000).splitTo(2) → leaves.length = 96 ; splitTo(0) → 6.
- quadtree.test.js : update caméra immobile deux fois → second appel false ; move 0,1 m → false ; move à 5000 m → true ; |camPos| grand → feuilles fusionnées au minimum.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/sim/quadtree.js
- docs/architecture.md (dossiers sim/, world/)

## Journal
- 17/12/2026 16:28 · pilote · ticket créé
- 17/12/2026 16:33 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:35 · ouvrier · rapport : Implémentation complète de game/src/sim/quadtree.js (stub T-0002) : chunkId (« face:depth:x:y »), chunkSize ((π/2×R)/2^depth), faceUvToDir (table des faces + projection « spherified cube » + normalisation), chunkCenterDir, et la classe PlanetQuadtree (6 racines, division en cascade si distance < chunkSize × SPLIT_FACTOR, fusion si > chunkSize × MERGE_FACTOR, hystérésis, profondeur bornée à MAX_DEPTH, splitTo/leaves/update sans allocation en régime stable, temporaires au niveau module). 11 tests unitaires couvrant tous les exemples chiffrés du ticket (clés, 1570,796 / 24,544, directio
- 17/12/2026 16:35 · usine · statut en_cours → verification
- 17/12/2026 16:35 · usine · statut verification → revue
- 17/12/2026 16:36 · usine · statut revue → termine : fusionné (T-0012#1)

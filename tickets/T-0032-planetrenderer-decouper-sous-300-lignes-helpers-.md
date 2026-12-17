---
id: T-0032
title: "PlanetRenderer : découper sous 300 lignes (helpers + tests scindés)"
status: termine
type: code
priority: 3
milestone: M1
labels: []
depends:
  - T-0021
files:
  - game/src/world/planet_renderer.js
  - game/src/world/chunk_view.js
  - game/tests/integration/planet.test.js
  - game/tests/integration/planet_renderer.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:56:26Z
updated: 2026-12-17T15:58:09Z
---

## Contexte
Jalon M1, dette de relecture du ticket T-0021 (accepté) : planet_renderer.js = 414 lignes et planet.test.js = 321 lignes, au-dessus de la limite de 300 lignes par fichier. Le relecteur propose d'extraire directionToFaceUv / chunkCoversDirection / _computeVisibility dans un module dédié. Refactor SANS CHANGEMENT DE COMPORTEMENT : aucune signature publique modifiée, aucune valeur de test modifiée. Skills utiles : three-js, tests-node.

## Contrats
Fichiers fusionnés (T-0021) : game/src/world/planet_renderer.js (class PlanetRenderer, signatures publiques : constructor(planet,pool,terrainMaterial,oceanMaterial=null), preload(), get ready, update(cameraWorld), onChunk(data), get visibleChunks, dispose()) et game/tests/integration/planet.test.js (tests node sans WebGL).
Nouveau module game/src/world/chunk_view.js : fonctions PURES exportées — directionToFaceUv(dir:Vector3)→{face,u,v} (inverse de faceUvToDir de ../sim/quadtree.js), chunkCoversDirection(key:ChunkKey,dir:Vector3)→boolean (la direction tombe-t-elle dans le quad du chunk), computeVisibility(...args selon l'extraction de _computeVisibility)→ le résultat attendu. Jupes/LOD inchangés.

## Comportement attendu
1. Extraire directionToFaceUv, chunkCoversDirection et _computeVisibility de planet_renderer.js vers game/src/world/chunk_view.js (fonctions pures exportées, JSDoc complet, commentaires en français).
2. planet_renderer.js importe chunk_view.js ; son corps devient ≤ 300 lignes ; signatures publiques de PlanetRenderer inchangées.
3. Scinder planet.test.js (321 lignes) en deux fichiers ≤ 300 lignes : planet.test.js garde PlanetBody (setup, enfants, isGroundMeshed) ; planet_renderer.test.js (nouveau) prend les tests PlanetRenderer (preload 96 feuilles, ready, onChunk obsolète, dispose). AUCUNE valeur attendue modifiée.
4. Les deux nouveaux fichiers sont importables par node --test sans erreur ; tools/check.sh (tsc) passe.
5. Cas limites inchangés : les tests existants passent tels quels (seuls les imports et la répartition changent).

## Contraintes
- Aucune signature publique modifiée (PlanetRenderer, PlanetBody).
- Aucune valeur de test modifiée — refactor pur.
- Chaque fichier ≤ 300 lignes après refactor.
- chunk_view.js : aucune DOM, aucune scène ; three autorisé pour Vector3 uniquement.
- Commentaires en français.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] planet_renderer.js ≤ 300 lignes et chacun des fichiers de test ≤ 300 lignes (wc -l).
- [ ] Tous les tests d'integration planet restent verts sans changement de valeurs attendues.
- [ ] chunk_view.js exporte les 3 fonctions pures avec JSDoc.

## Tests attendus
- planet.test.js + planet_renderer.test.js : reprise des tests existants de T-0021 répartis en deux fichiers, valeurs attendues identiques.
- planet_renderer.test.js : preload → 96 requêtes ; ready après montage ; onChunk obsolète ignoré ; dispose libère.
- planet.test.js : setup Pose nom/position/enfants ; isGroundMeshed cohérent.

## Pièces jointes
- game/src/world/planet_renderer.js (fusionné, 414 lignes)
- game/tests/integration/planet.test.js (fusionné, 321 lignes)
- rapport de relecture T-0021

## Journal
- 17/12/2026 16:56 · pilote · ticket créé
- 17/12/2026 16:56 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:57 · ouvrier · rapport : Refactor pur de T-0032 : extraction de directionToFaceUv, chunkCoversDirection et de la logique de visibilité (_computeVisibility, _isNeeded, _closestMeshedAncestor, isAncestorOf) vers le nouveau module pur game/src/world/chunk_view.js (167 lignes, JSDoc complet, commentaires français, aucun DOM/scène, three uniquement via les types Vector3). planet_renderer.js passe de 414 à 287 lignes avec ses signatures publiques inchangées (il importe chunkCoversDirection/computeVisibility et passe pool + un adaptateur de libération créé une seule fois au constructeur pour éviter toute allocation
- 17/12/2026 16:57 · usine · statut en_cours → verification
- 17/12/2026 16:57 · usine · statut verification → revue
- 17/12/2026 16:58 · usine · statut revue → termine : fusionné (T-0032#1)

---
id: T-0030
title: "ChunkMesh : boucle de jupe sans allocation par sommet"
status: termine
type: correctif
priority: 3
milestone: M1
labels: []
depends:
  - T-0020
files:
  - game/src/world/chunk_mesh.js
  - game/tests/unit/chunk_mesh.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:47:32Z
updated: 2026-12-17T15:49:26Z
---

## Contexte
Jalon M1, dette de relecture du ticket T-0020 (accepté). Réserve : la destructuration « const [column, row] = edge === 0 ? [k, 0] : … » (game/src/world/chunk_mesh.js lignes 152-153) alloue un tableau par sommet de jupe (4 × 33 = 132 par maillage, ≈ 800 petits tableaux par image au pire, pendant les reconstructions de LOD). Borné et rare, mais la boucle de jupe est le chemin chaud du maillage. Skill utile : tests-node.

## Contrats
Fichier fusionné game/src/world/chunk_mesh.js (T-0020) : buildChunkData(req:ChunkRequest)→ChunkGeometryData PUR — signatures inchangées. Contrainte de non-régression : les sommets de jupe calculés doivent être BIT POUR BIT identiques à avant (mêmes positions, mêmes heights) — les tests de concordance et de jupe existants (≤ 1e-3 m, ≤ 0,5 m sur 200 directions) doivent rester verts sans modification de valeurs attendues.

## Comportement attendu
1. Remplacer la destructuration par sommet dans la boucle de jupe par deux scalaires (column, row) calculés selon edge avec des ternaires scalaires, ou une table de paires pré-allouée au niveau du module (4 × N entrées fixes).
2. Zéro allocation par sommet de jupe ; le résultat du maillage est inchangé (positions, heights, indices identiques).
3. Les autres boucles de buildChunkData ne sont pas touchées (ne pas élargir le périmètre).
4. Cas limites inchangés : depth 0, chunks aux bords de face.

## Contraintes
- Signatures publiques inchangées.
- Aucun changement de valeurs de sortie : les tests existants passent tels quels.
- Fichier ≤ 300 lignes ; commentaires en français.
- Ne pas toucher d'autres fichiers src/.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] Les tests chunk_mesh.test.js existants restent verts SANS modification de valeurs attendues (concordance ±1e-3 m, jupe ≤ 0,5 m).
- [ ] La boucle de jupe n'alloue plus de tableau par sommet (revue du code : scalaires ou table pré-allouée).

## Tests attendus
- chunk_mesh.test.js : tests existants inchangés et verts (aucune valeur attendue modifiée).
- chunk_mesh.test.js : ajouter un test de non-régression de la jupe — pour un chunk donné, les 4×N sommets de jupe sont abaissés radialement de chunkSize(depth) × Cfg.Lod.SKIRT_DEPTH_FACTOR ± 1e-6 (vérifie que le refactor n'a rien changé).

## Pièces jointes
- game/src/world/chunk_mesh.js (fusionné, lignes 152-153 signalées)
- rapport de relecture T-0020

## Journal
- 17/12/2026 16:47 · pilote · ticket créé
- 17/12/2026 16:47 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:48 · ouvrier · rapport : Refactor de la boucle de jupe dans game/src/world/chunk_mesh.js : la destructuration « const [column, row] = edge === 0 ? [k, 0] : … » (une allocation de tableau par sommet, 132 par maillage) est remplacée par deux scalaires dérivés de l'index de bord existant : column = source % resolution, row = Math.floor(source / resolution) — bit pour bit identiques aux anciennes valeurs (borderIndex rend row·N + column pour chaque edge). Aucune autre boucle de buildChunkData n'est touchée. Ajout d'un test de non-régression de la jupe (3 chunks : DEMANDE depth 2, chunk polaire depth 2, chunk de
- 17/12/2026 16:48 · usine · statut en_cours → verification
- 17/12/2026 16:48 · usine · statut verification → revue
- 17/12/2026 16:49 · usine · statut revue → termine : fusionné (T-0030#1)

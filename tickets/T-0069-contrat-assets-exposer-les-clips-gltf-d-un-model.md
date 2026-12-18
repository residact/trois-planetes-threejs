---
id: T-0069
title: "Contrat Assets : exposer les clips glTF d'un modèle (getAnimations) + tests"
status: termine
type: contrat
priority: 2
milestone: M1
labels: []
depends:
  - T-0061
files:
  - game/src/core/assets.js
  - game/tests/unit/assets.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T12:02:51Z
updated: 2026-12-18T12:07:00Z
---

## Contexte
Le rig d'animation (T-0068) a besoin des clips glTF (gltf.animations) du modèle chasseur-v2 ; or game/src/core/assets.js ne met en cache que les Groups (clones) et est le SEUL fichier autorisé à charger des .glb. Contrat : exposer les clips chargés en cache via Assets.getAnimations(modelName). Dépend de T-0061 (qui touche déjà assets.js pour MODELS) pour éviter un conflit de fichiers. Skill utile : architecture-jeu, tests-node.

## Contrats
game/src/core/assets.js : preloadAll / preloadAsync stockent, à côté du Group cache, le tableau gltf.animations de chaque modèle chargé ; /** Clips glTF chargés en cache pour un modèle (tableau gelé ; tableau vide gelé si modèle absent, non chargé ou sans animation). @param {string} modelName @returns {readonly THREE.AnimationClip[]} */ getAnimations(modelName). Le tableau retourné est celui mis en cache (même référence à deux appels) et Object.isFrozen sur le cas vide.

## Comportement attendu
1. Au chargement réussi d'un .glb (preload), stocker gltf.animations dans un cache parallèle (Map modelName → AnimationClip[]).
2. getAnimations(

## Contraintes
- Deux fichiers : game/src/core/assets.js, game/tests/unit/assets.test.js.
- NE PAS changer les signatures existantes (MODELS, preloadAll, preloadAsync, instantiateModel, hasModel, clearCache) ; les tests existants (mocks XHR dépendants de l'URL, T-0063/64/65) restent verts sans modification.
- Chaque fichier ≤ 300 lignes ; aucun chargement de .glb hors de ce fichier.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/assets.test.js : vert ; getAnimations inconnu → tableau vide gelé ; deux appels → même référence.
- [ ] grep « getAnimations » ≥ 2 dans game/src/core/assets.js (déclaration + usage interne du cache).

## Tests attendus
- node --test game/tests/unit/assets.test.js : getAnimations("modeles_inconnus") → [] gelé ; après preload mocké réussi, getAnimations("player_ship") → même référence à deux appels ; régression : tous les tests existants verts (comptes 1 / [1,1] / 1, verrous 404).

## Pièces jointes
- game/src/core/assets.js
- game/tests/unit/assets.test.js

## Journal
- 18/12/2026 13:02 · pilote · ticket créé
- 18/12/2026 13:02 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 13:03 · pilote · Note pilote (corps tronqué à la création, ticket déjà en usine) : la section « comportement » est arrivée coupée à l'élément 2. Se référer à « Contrats » et « Critères » (exactes) : (1) stocker gltf.animations dans un cache parallèle Map au chargement réussi ; (2) getAnimations(modelName) : chargé → le tableau cache (même référence à deux appels) ; inconnu/non chargé/sans animation → tableau vide GELÉ (Object.freeze([])), sans exception ; (3) clearCache() vide aussi le cache d'animations ; (4) test dédié : inconnu → length 0 + Object.isFrozen ; chargé après preload mocké → deux appels même réf
- 18/12/2026 13:04 · ouvrier · rapport : Contrat T-0069 implémenté dans game/src/core/assets.js : cache parallèle animationsCache (Map modelName → tableau gltf.animations gelé) rempli à chaque parse réussi de preloadAll et preloadAsync, plus la méthode statique Assets.getAnimations(modelName) qui retourne le tableau mis en cache (même référence à deux appels) ou un tableau vide gelé partagé (EMPTY_CLIPS) si le modèle est absent, non chargé ou sans clip. clearCache vide désormais aussi le cache des clips ; aucune signature existante n'a changé. Quatre tests ajoutés dans game/tests/unit/assets.test.js (inconnu → [] gelé, non
- 18/12/2026 13:04 · usine · statut en_cours → verification
- 18/12/2026 13:04 · usine · statut verification → revue
- 18/12/2026 13:05 · usine · réserves non bloquantes transmises au pilote (2)
- 18/12/2026 13:05 · usine · statut revue → termine : fusionné (T-0069#1)
- 18/12/2026 13:07 · pilote · Réserves non bloquantes traitées : assets.test.js = 350 lignes > 300 (contrainte du ticket, contradictoire : base à la limite exacte + 50 lignes exigées + tests existants intouchables). Correctif créé : T-0071 (3 fichiers : helpers extraits dans game/tests/helpers/assets_test_helpers.js — installFakeXhr/buildValidGlb/captureWarnings en copie textuelle ; tests getAnimations déplacés dans game/tests/unit/assets_clips.test.js ; assets.test.js importe les helpers et repasse ≤ 300 ; total de tests inchangé). player_ship_asset.test.js et game/src non touchés. T-0069 reste livré tel quel.

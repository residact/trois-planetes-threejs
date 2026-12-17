---
id: T-0036
title: "main.js : réduire sous 300 lignes (JSDoc compressibles)"
status: termine
type: correctif
priority: 3
milestone: M1
labels: []
depends:
  - T-0025
files:
  - game/src/main.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T16:20:38Z
updated: 2026-12-17T16:22:12Z
---

## Contexte
Jalon M1, dette de relecture du ticket T-0025 (accepté) : main.js mesure 344 lignes (wc -l), au-delà de la contrainte « main.js ≤ 300 lignes » des tickets qui le touchent. Le relecteur indique que les JSDoc de openPreviewMode/openTestbedMode et leaveWorldMode sont compressibles. Refactor SANS CHANGEMENT DE COMPORTEMENT : aucune commande debug supprimée, aucune valeur modifiée. UN SEUL FICHIER. Skill utile : three-js.

## Contrats
Fichier fusionné game/src/main.js (T-0023, T-0024, T-0025) — structure actuelle : createGame(canvas), modes monde/aperçu/banc d'essai, commandes DebugHook (ping, frame_count, cube_angle, open_preview, open_testbed, testbed_spawn, teleport, terrain_ready, stats), boucle FixedStepper + interpolation. Contrainte : ≤ 300 lignes après refactor (wc -l).
Aucune signature publique modifiée ; AUCUNE commande debug retirée ni renommée.

## Comportement attendu
1. Compresser les JSDoc volumineux signalés par le relecteur (openPreviewMode, openTestbedMode, leaveWorldMode) : une ligne par fonction suffit (rôle + params), les détails allants de soi sont supprimés — les commentaires EN LIGNE utiles sont conservés.
2. Si 300 lignes ne sont pas atteintes par compression alone : extraire dans game/src/debug/ un helper pur du mode (ex. construction des bindings) — MAIS uniquement si nécessaire, et ce helper doit être un nouveau fichier listé… NON : périmètre verrouillé sur main.js, donc compression suffit (marge disponible : 44 lignes à retirer, les JSDoc signalés足够).
3. Comportement inchangé : les trois modes, les commandes, l'interpolation, le spawn — rien d'autre ne bouge.
4. Cas limites : resize, dispose, deux open_preview consécutifs — inchangés.
5. Vérification finale : wc -l game/src/main.js ≤ 300 ; tools/check.sh vert ; les captures des scénarios existants (j1_preview_*, testbed_fly, j1_spawn) restent valides.

## Contraintes
- UN SEUL FICHIER : game/src/main.js.
- Aucune commande debug supprimée/renommée ; aucune valeur modifiée.
- wc -l ≤ 300 après refactor (critère mesurable).
- Commentaires en français ; ne pas vider les commentaires utiles, seulement les JSDoc verbeux.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] wc -l game/src/main.js ≤ 300.
- [ ] git diff limité à game/src/main.js ; aucune commande debug retirée (liste conservée : ping, frame_count, cube_angle, open_preview, open_testbed, testbed_spawn, teleport, terrain_ready, stats).
- [ ] Les tests existants restent verts.

## Tests attendus
- Pas de test node dédié (WebGL) : validation par wc -l, tools/check.sh et les captures des scénarios existants (j1_preview_planet.json, testbed_fly.json, j1_spawn.json) qui doivent rester valides.

## Pièces jointes
- game/src/main.js (fusionné, 344 lignes signalées)
- rapport de relecture T-0025

## Journal
- 17/12/2026 17:20 · pilote · ticket créé
- 17/12/2026 17:20 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 17:21 · ouvrier · rapport : Refactor de compression sans changement de comportement de game/src/main.js : 345 lignes → 300 (wc -l = 300 ≤ 300). Les JSDoc verbeux de openPreviewMode, openTestbedMode, leaveWorldMode (signalés par le relecteur) et aussi createGame, stepWorld, renderWorld, spawnPlayer, frame, update, onAnimationFrame, step ont été compressés (rôle + types @param sur une à deux lignes) ; les `@type` des variables de module ont été fusionnés sur la même ligne que le `let` ; l'en-tête et le `snapCamera` (une affectation) sont passés à une ligne. Aucun code exécuté modifié : les trois modes, les comman
- 17/12/2026 17:21 · usine · statut en_cours → verification
- 17/12/2026 17:21 · usine · statut verification → revue
- 17/12/2026 17:22 · usine · statut revue → termine : fusionné (T-0036#1)

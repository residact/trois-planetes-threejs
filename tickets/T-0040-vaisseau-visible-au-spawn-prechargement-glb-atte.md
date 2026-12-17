---
id: T-0040
title: "Vaisseau visible au spawn : préchargement .glb attendu avant createGame"
status: termine
type: integration
priority: 1
milestone: M1
labels: []
depends: []
files:
  - game/src/core/assets.js
  - game/src/main.js
  - game/tests/unit/assets.test.js
parent: null
thinking: null
captures:
  - game/scenarios/j1_spawn.json
attempts: 1
assignee: null
created: 2026-12-17T19:23:21Z
updated: 2026-12-17T19:24:50Z
---

## Contexte
Défaut D1 du test humain M1 (capture .usine/pieces/test-T-0037-mxry2ajy.png) : au spawn le vaisseau est une SPHÈRE BLEUE polygonale = le placeholder de Assets.instantiateModel, jamais le modèle S-32 Kite. Cause racine double : (1) Assets.preloadAll() n'est JAMAIS appelé par game/src/main.js ; (2) GLTFLoader.parse est ASYNCHRONE (callback) : même appelé avant createGame, le cache modelCache ne serait pas rempli quand instantiateModel est appelé synchrone. Le .glb existe et est valide : game/assets/models/player_ship.glb (48 496 octets). Solution : Assets.preloadAsync() (promesse) + boot() attend sa résolution avant createGame. Skill utile : three-js.

## Contrats
game/src/core/assets.js (classe Assets existante : preloadAll(), hasModel(name), instantiateModel(name), clearCache() — AUCUN changement de signature). AJOUT unique : /** @returns {Promise<number>} nombre de modèles réellement parsés en cache ; en node (XMLHttpRequest absent) résout 0 sans rejeter. */ static preloadAsync() — même boucle que preloadAll (fetch synchrone XHR + validation en-tête GLB « glTF » ≥ 12 octets) mais chaque GLTFLoader.parse est encapsulé dans une Promise résolue (true en succès, false en erreur/warn) via Promise.all(jobs.map(j => j.catch(() => false))) ; preloadAll reste verbatim (tests existants). game/src/main.js : boot() devient Assets.preloadAsync().then(() => { const game = createGame(canvas); globalThis.__game = game; game.start(); debugHook.start(); }) — le reste de boot inchangé.

## Comportement attendu
1. Navigateur, boot : preloadAsync → XHR synchrone GET assets/models/player_ship.glb (HTTP 200, 48 496 octets) → en-tête GLB valide → loader.parse → le callback remplit modelCache (« player_ship ») → la promesse résout 1 → createGame s'exécute ENSUITE : instantiateModel clone le Kite (name « player_ship »), player.add → le vaisseau apparaît au spawn (150 m, lat −10, lon −80) en silhouette Kite.
2. Node (tests unitaires) : XMLHttpRequest undefined → fetchArrayBufferSync lève → attrapé par modèle → Promise.all résout 0, ne rejette jamais.
3. .glb corrompu (magic invalide) : console.warn, le job résout false, preloadAsync résout 0, cache vide → placeholder inchangé (comportement actuel conservé).
4. Cas limite : deux appels concurrents de preloadAsync → modelCache.set écrase la même clé : hasModel vrai, aucune duplication.
5. Cas limite : le pilote de scénario (window.__usine, délai 120 s) attend déjà le boot : le différé GLB (quelques ms) ne change rien.

## Contraintes
- preloadAll(), hasModel, instantiateModel, clearCache : signatures et comportements inchangés (les tests assets.test.js actuels doivent rester verts sans modification, hormis les ajouts).
- main.js ≤ 300 lignes après l'ajout (wc -l) — le diff est ~+3 lignes.
- Pas de nouvelle dépendance ; GLTFLoader déjà importé.
- Aucun DOM dans assets.js (XHR navigateur uniquement, attrapé en node).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] Capture game/scenarios/j1_spawn.json : au spawn on voit la silhouette du Kite (modèle .glb), plus aucune sphère bleue placeholder.
- [ ] wc -l game/src/main.js ≤ 300.
- [ ] Test node : XHR mocké + .glb valide → await Assets.preloadAsync() === 1 et Assets.hasModel("player_ship") === true après await.
- [ ] Test node sans XMLHttpRequest : preloadAsync résout 0 et ne rejette pas.

## Tests attendus
- preloadAsync : XHR mocké + GLB valide → résout 1 ; hasModel("player_ship") vrai après await ; instance != Placeholder.
- preloadAsync : XMLHttpRequest absent (node) → résout 0, promesse non rejetée.
- preloadAsync : en-tête GLB invalide (« BADE ») → résout 0, cache vide.
- preloadAll inchangé : les 6 tests existants d'assets.test.js restent verts sans modification.

## Pièces jointes
- .usine/pieces/test-T-0037-mxry2ajy.png
- game/src/core/assets.js
- game/src/main.js

## Journal
- 17/12/2026 20:23 · pilote · ticket créé
- 17/12/2026 20:23 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 20:24 · ouvrier · rapport : Ajout de Assets.preloadAsync() dans assets.js : même boucle que preloadAll (XHR synchrone + validation en-tête GLB) mais chaque parse GLTFLoader est encapsulé dans une Promise, Promise.all résout le nombre de modèles réellement parsés (0 et jamais de rejet en node). boot() dans main.js attend preloadAsync() avant createGame : le cache modelCache est rempli quand instantiateModel est appelé, le vaisseau S-32 Kite apparaît au spawn (vérifié par capture j1_spawn.json : silhouette avion, plus de sphère bleue). 4 nouveaux tests unitaires (GLB valide via mock XHR → 1, XHR absent → 0, magic
- 17/12/2026 20:24 · usine · statut en_cours → verification
- 17/12/2026 20:24 · usine · statut verification → revue
- 17/12/2026 20:24 · usine · statut revue → termine : fusionné (T-0040#1)

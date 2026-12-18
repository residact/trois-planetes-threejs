---
id: T-0063
title: "Tests assets : mock XHR dépendant de l'URL (chasseur_v2 → octets invalides)"
status: termine
type: correctif
priority: 2
milestone: M1
labels: []
depends: []
files:
  - game/tests/unit/assets.test.js
  - game/tests/unit/player_ship_asset.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T11:48:33Z
updated: 2026-12-18T11:49:32Z
---

## Contexte
T-0061 ajoute « chasseur_v2 » à MODELS (game/src/core/assets.js:11). Or le FakeXhr des tests répond AUX MÊMES octets GLB valides pour TOUTES les URL (il ignore l'URL) : dès que MODELS a deux entrées, preloadAsync parse le mock deux fois et résout 2 au lieu de 1 — trois tests cassent : assets.test.js:26 « preloadAsync : XHR mocké + GLB valide → résout 1 » (attendu 1, obtenu 2), assets.test.js:29 « deux appels concurrents → pas de duplication » (attendu [1,1], obtenu [2,2]), player_ship_asset.test.js:232 « glb Kite : preloadAsync mocké → 1 » (attendu 1, obtenu 2). Aucune implémentation correcte ne peut renvoyer 1 avec un mock aveugle à l'URL ; l'ouvrier T-0061 est bloqué pour cette raison (il ne peut pas toucher les tests : liste de fichiers de 4). Solution : mock dépendant de l'URL — player_ship.glb → octets valides actuels ; toute autre URL → réponse invalide (404 ou magic invalide) pour que hasValidGlbHeader(data) soit faux. Les comptes attendus (1, [1,1], 1) restent inchangés et les tests sont verts AVANT comme APRÈS T-0061. Skill utile : tests-node.

## Contrats
FakeXhr des deux fichiers de test : la réponse dépend de l'URL demandée — URL finissant par « player_ship.glb » → les octets GLB valides actuels ; toute autre URL (ex. « assets/models/chasseur_v2.glb ») → statut 404 OU octets dont hasValidGlbHeader (game/src/core/assets.js:26) est faux (magic ≠ « glTF », ex. tampon de 16 octets « INVALIDGLB!! »). Signatures exportées inchangées ; aucun compte attendu modifié (1, [1,1], 1).

## Comportement attendu
1. Dans game/tests/unit/assets.test.js et game/tests/unit/player_ship_asset.test.js : le FakeXhr lit l'URL ; « player_ship.glb » → octets valides actuels ; toute autre URL → 404 ou octets à magic invalide.
2. Comptes attendus INCHANGÉS : « preloadAsync : XHR mocké + GLB valide → résout 1 » (1), « deux appels concurrents → pas de duplication » ([1,1]), « glb Kite : preloadAsync mocké → 1 » (1).
3. Verts AVANT T-0061 (MODELS = [player_ship] : une seule URL valide, comptes inchangés) et APRÈS T-0061 (chasseur_v2 → octets invalides, non compté : comptes inchangés).
4. Le mock ne doit pas casser les tests de concurrence (deux appels concurrents) ni ceux qui vérifient hasModel après preload (test 215 : player_ship chargé → true).
5. Cas limite : URL inconnue (ex. « modeles_inconnus.glb ») → octets invalides ; aucun changement de structure hors du mock.

## Contraintes
- Deux fichiers uniquement : game/tests/unit/assets.test.js, game/tests/unit/player_ship_asset.test.js.
- NE PAS toucher game/src (assets.js, main.js, testbed.js) ni aucun autre fichier.
- Aucun compte attendu modifié ; aucun fichier de test ajouté ; chaque fichier ≤ 300 lignes.
- Le mock doit rester synchrone (XHR synchrone comme aujourd'hui).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/assets.test.js tests/unit/player_ship_asset.test.js : verts avec les comptes actuels (1, [1,1], 1) — tests 26, 29 et 232 verts.
- [ ] grep « player_ship.glb » ≥ 1 dans le mock de chacun des deux fichiers (décision dépendante de l'URL).

## Tests attendus
- node --test game/tests/unit/assets.test.js : tests 26 et 29 verts (1 et [1,1]).
- node --test game/tests/unit/player_ship_asset.test.js : test 232 vert (1).
- Régression : les autres tests des deux fichiers inchangés et verts (placeholder partagé, cache, clearCache…).

## Pièces jointes
- game/tests/unit/assets.test.js
- game/tests/unit/player_ship_asset.test.js
- game/src/core/assets.js

## Journal
- 18/12/2026 12:48 · pilote · ticket créé
- 18/12/2026 12:48 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 12:49 · ouvrier · rapport : Corrigé le FakeXhr des deux fichiers de test pour qu'il dépende de l'URL : « player_ship.glb » → les octets valides actuels (status 200), toute autre URL → statut 404 (réponse null). Dans assets.test.js, installFakeXhr mémorise l'URL dans open() et branche send() dessus ; dans player_ship_asset.test.js, le champ url est ajouté au constructeur et send() suit la même logique. Aucun compte attendu modifié (1, [1,1], 1), signatures exportées inchangées, mock toujours synchrone. Vérifié : les 15 tests d'assets.test.js et les 5 de player_ship_asset.test.js passent, plus une simulation post
- 18/12/2026 12:49 · usine · statut en_cours → verification
- 18/12/2026 12:49 · usine · statut verification → revue
- 18/12/2026 12:49 · usine · réserves non bloquantes transmises au pilote (1)
- 18/12/2026 12:49 · usine · statut revue → termine : fusionné (T-0063#1)

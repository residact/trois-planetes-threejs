---
id: T-0064
title: "Tests assets : verrouiller le 404 du mock XHR (URL chasseur_v2)"
status: termine
type: correctif
priority: 2
milestone: M1
labels: []
depends:
  - T-0063
files:
  - game/tests/unit/assets.test.js
  - game/tests/unit/player_ship_asset.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T11:49:32Z
updated: 2026-12-18T11:50:55Z
---

## Contexte
Réserve non bloquante des relecteurs sur T-0063 (livré) : la branche else du mock XHR dépendant de l'URL (statut 404 pour toute URL ≠ player_ship.glb) est correcte mais AUCUN test du dépôt ne l'exerce — MODELS = [player_ship] donc toutes les URL des tests finissent par player_ship.glb ; l'ouvrier ne l'a validé que via un script jetable supprimé. Ce ticket ajoute dans chacun des deux fichiers un petit test dédié (instancier le mock, open("GET", "assets/models/chasseur_v2.glb", false) + send(), asserter status === 404) pour verrouiller la régression qui a motivé T-0063 (deux entrées MODELS → comptes 2 au lieu de 1). Le mock lui-même n'est pas modifié. Skill utile : tests-node.

## Contrats
Un test par fichier, même forme : test("mock XHR : URL ≠ player_ship.glb → 404 (régression T-0063)", ...) — instancier le FakeXhr tel que les tests existants le font, appeler open("GET", "assets/models/chasseur_v2.glb", false) puis send(), assert.equal(xhr.status, 404). Aucune signature de production touchée ; le mock existant n'est pas modifié.

## Comportement attendu
1. game/tests/unit/assets.test.js : nouveau test « mock XHR : URL ≠ player_ship.glb → 404 (régression T-0063) » — open(
2. , 

## Contraintes
- Deux fichiers uniquement : game/tests/unit/assets.test.js, game/tests/unit/player_ship_asset.test.js.
- NE PAS modifier le mock existant ni game/src ; ne pas toucher les comptes attendus des tests existants.
- Chaque fichier ≤ 300 lignes ; pas de nouveau fichier de test.
- Le test doit rester synchrone (open en mode synchrone comme le mock).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/assets.test.js tests/unit/player_ship_asset.test.js : verts, total de tests = ancien + 2 (un par fichier).
- [ ] grep « chasseur_v2.glb » ≥ 1 dans chacun des deux fichiers de test.
- [ ] Régression T-0063 conservée : comptes 1 / [1,1] / 1 inchangés (ne pas retoucher les tests existants).

## Tests attendus
- node --test game/tests/unit/assets.test.js : nouveau test 404 vert ; total +1.
- node --test game/tests/unit/player_ship_asset.test.js : nouveau test 404 vert ; total +1.
- Régression : tests 26/29/232 et les autres tests des deux fichiers inchangés et verts.

## Pièces jointes
- game/tests/unit/assets.test.js
- game/tests/unit/player_ship_asset.test.js
- game/src/core/assets.js

## Journal
- 18/12/2026 12:49 · pilote · ticket créé
- 18/12/2026 12:49 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 12:49 · pilote · Note pilote (corps tronqué à la création, ticket déjà en usine) : la section « comportement » est arrivée coupée en un seul élément mal formé. Se référer aux sections « Contrats » et « Critères », exactes : UN test par fichier (assets.test.js ET player_ship_asset.test.js) — instancier le FakeXhr local, open("GET", "assets/models/chasseur_v2.glb", false), send(), assert.equal(status, 404) ; total +2 tests ; AUCUN test existant modifié (comptes 1 / [1,1] / 1 conservés, régression T-0063) ; mock et game/src intouchés ; open synchrone. Le test appelle le mock directement (indépendant de MODELS), d
- 18/12/2026 12:50 · ouvrier · rapport : Ajout dans chacun des deux fichiers de test autorisés d'un test dédié « mock XHR : URL ≠ player_ship.glb → 404 (régression T-0063) », qui verrouille la branche else du mock XHR (statut 404 pour toute URL ≠ player_ship.glb) en instanciant le FakeXhr, en appelant open("GET", "assets/models/chasseur_v2.glb", false) puis send() de façon synchrone, et en asserant status === 404. Dans assets.test.js, le test réutilise installFakeXhr et instancie la classe via le global remplacé (aucune ligne existante modifiée ; le fichier fait exactement 300 lignes). Dans player_ship_asset.test.js, le pet
- 18/12/2026 12:50 · usine · statut en_cours → verification
- 18/12/2026 12:50 · usine · statut verification → revue
- 18/12/2026 12:50 · usine · réserves non bloquantes transmises au pilote (1)
- 18/12/2026 12:50 · usine · statut revue → termine : fusionné (T-0064#1)
- 18/12/2026 12:50 · pilote · Réserve non bloquante des relecteurs traitée : le verrou 404 de player_ship_asset.test.js portait sur une COPIE locale de FakeXhr (l.172-201) au lieu du mock réel (fonction-local à chargerLeGlbReel, l.57-85) — le test serait resté vert si le mock réel perdait sa branche 404. Correctif créé : T-0065 (1 fichier, dépend de T-0064) — hisser la classe FakeXhr au niveau module (logique inchangée), le test instancie le mock réel, supprimer la copie locale (grep « class FakeXhr » exactement 1 fois). T-0064 reste livré tel quel (compromis défendable à l'époque) ; la divergence copie/réel est verrouillé

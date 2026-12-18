---
id: T-0064
title: "Tests assets : verrouiller le 404 du mock XHR (URL chasseur_v2)"
status: pret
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
attempts: 0
assignee: ouvrier
created: 2026-12-18T11:49:32Z
updated: 2026-12-18T11:49:32Z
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

---
id: T-0072
title: "Tests assets : newline final dans assets_test_helpers.js et assets_clips.test.js"
status: termine
type: correctif
priority: 2
milestone: M1
labels: []
depends:
  - T-0071
files:
  - game/tests/helpers/assets_test_helpers.js
  - game/tests/unit/assets_clips.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T12:09:52Z
updated: 2026-12-18T12:12:58Z
---

## Contexte
Réserve non bloquante des relecteurs sur T-0071 (livré) : les deux nouveaux fichiers se terminent SANS newline de fin (« \ No newline at end of file » dans le diff). Style pur, mais cohérent avec la règle appliquée par le correctif T-0055 (newline final des fichiers de test assist). Aucun changement de logique ni de test. Skill utile : tests-node.

## Contrats
Aucun changement de code : les deux fichiers (game/tests/helpers/assets_test_helpers.js, game/tests/unit/assets_clips.test.js) se terminent par un caractère « \n » après leur dernière ligne ; contenu textuel par ailleurs identique octet à octet.

## Comportement attendu
1. Ajouter un newline final à game/tests/helpers/assets_test_helpers.js (dernier octet « \n »).
2. Ajouter un newline final à game/tests/unit/assets_clips.test.js (dernier octet « \n »).
3. Aucun autre changement : logique des helpers inchangée, assertions des tests inchangées, total de tests inchangé.
4. Cas limite : vérifier que tools/check.sh (eslint/tsc) ne signale rien de nouveau ; les tests node restent verts.

## Contraintes
- Deux fichiers uniquement : game/tests/helpers/assets_test_helpers.js, game/tests/unit/assets_clips.test.js.
- NE PAS toucher le contenu logique, les autres fichiers de test ni game/src.
- Chaque fichier ≤ 300 lignes (inchangé).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/assets_clips.test.js tests/unit/assets.test.js : vert, total inchangé.
- [ ] Vérification octet : le dernier caractère des deux fichiers est « \n » (ex. tail -c 1 | od -c montre « \n »).

## Tests attendus
- node --test game/tests/unit/assets_clips.test.js game/tests/unit/assets.test.js : vert, total inchangé (comptes 1 / [1,1] / 1, getAnimations conservés).
- tail -c 1 des deux fichiers : « \n ».

## Pièces jointes
- game/tests/helpers/assets_test_helpers.js
- game/tests/unit/assets_clips.test.js

## Journal
- 18/12/2026 13:09 · pilote · ticket créé
- 18/12/2026 13:09 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 13:11 · ouvrier · rapport : Ajout du newline final (dernier octet « \n ») aux deux fichiers du ticket : game/tests/helpers/assets_test_helpers.js et game/tests/unit/assets_clips.test.js, via `printf '\n' >>` (aucun autre changement, contenu identique octet à octet par ailleurs). Vérification octet faite avec `tail -c 1 | od -c`. Les tests node (assets_clips + assets) restent verts et run_check passe (341 tests, eslint/tsc OK).
- 18/12/2026 13:11 · usine · statut en_cours → verification
- 18/12/2026 13:11 · usine · statut verification → revue
- 18/12/2026 13:12 · usine · statut revue → termine : fusionné (T-0072#1)

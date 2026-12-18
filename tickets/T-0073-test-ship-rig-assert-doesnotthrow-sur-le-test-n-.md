---
id: T-0073
title: "Test ship_rig : assert.doesNotThrow sur le test « nœuds propulseurs absents »"
status: termine
type: correctif
priority: 2
milestone: M1
labels: []
depends:
  - T-0068
files:
  - game/tests/unit/ship_rig.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T12:25:09Z
updated: 2026-12-18T12:27:28Z
---

## Contexte
Réserve non bloquante des relecteurs sur T-0068 (livré) : le test « gimbal : nœuds propulseur absents → aucun plantage » (game/tests/unit/ship_rig.test.js:141) ne contient AUCUN appel assert, seulement rig.update(...) ; il prouve le critère (node:test convertit une exception non attrapée en échec) mais la grille exige au moins une assertion. Correction attendue par les relecteurs : envelopper l'appel, ex. assert.doesNotThrow(() => rig.update(0.016, animOut({ gimbalPitch: 1.5708, gimbalYaw: 0.3 }))). Un seul fichier, aucun changement de logique de production. Skill utile : tests-node.

## Contrats
game/tests/unit/ship_rig.test.js : le test « gimbal : nœuds propulseurs absents → aucun plantage » enveloppe son appel dans assert.doesNotThrow(() => rig.update(0.016, animOut({ gimbalPitch: 1.5708, gimbalYaw: 0.3 }))) (ou forme équivalente avec une assertion explicite) ; aucune autre assertion ni aucun autre test modifié ; logique de production (ship_rig.js) inchangée.

## Comportement attendu
1. L'import assert existe déjà dans le fichier (node:assert) : l'utiliser pour doesNotThrow.
2. Le test garde sa scène factice SANS nœuds propulseur-1/2 et son ShipAnimOut avec gimbalPitch 1.5708 et gimbalYaw 0.3.
3. Total de tests inchangé (10) ; tous verts.
4. Cas limite : si un futur refactor fait planter rig.update sur nœuds absents, le test échoue EXPLICITEMENT (message doesNotThrow) au lieu d'une exception brute.

## Contraintes
- Un seul fichier : game/tests/unit/ship_rig.test.js.
- NE PAS toucher game/src/entities/ship_rig.js ni aucun autre fichier de test.
- Chaque fichier ≤ 300 lignes ; aucun test existant modifié hormis l'enveloppe d'assertion de CE test.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/ship_rig.test.js : 10 tests verts, total inchangé.
- [ ] grep « doesNotThrow » ≥ 1 dans ship_rig.test.js ; le test « nœuds propulseurs absents » contient au moins un assert.

## Tests attendus
- node --test game/tests/unit/ship_rig.test.js : 10 tests verts (dont le test enveloppé).
- Régression : ship_animations.test.js, cfg.test.js, assets.test.js inchangés et verts.

## Pièces jointes
- game/tests/unit/ship_rig.test.js
- game/src/entities/ship_rig.js

## Journal
- 18/12/2026 13:25 · pilote · ticket créé
- 18/12/2026 13:25 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 13:26 · ouvrier · rapport : Correctif T-0073 : dans game/tests/unit/ship_rig.test.js, le test « gimbal : nœuds propulseur absents → aucun plantage » enveloppe désormais son appel rig.update dans assert.doesNotThrow(() => rig.update(0.016, animOut({ gimbalPitch: 1.5708, gimbalYaw: 0.3 }))). Un seul fichier modifié, aucune logique de production touchée. Le fichier garde 10 tests, tous verts (ship_rig.test.js : 10/10 ; run_check complet : 351 tests pass). grep « doesNotThrow » = 1 dans le fichier.
- 18/12/2026 13:26 · usine · statut en_cours → verification
- 18/12/2026 13:26 · usine · statut verification → revue
- 18/12/2026 13:27 · usine · statut revue → termine : fusionné (T-0073#1)

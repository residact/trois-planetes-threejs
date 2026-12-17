---
id: T-0028
title: "ReliefRawSim : tests de frontière des seuils de biome (spec S1 § 4)"
status: termine
type: correctif
priority: 3
milestone: M1
labels: []
depends:
  - T-0015
files:
  - game/tests/unit/relief_raw_sim.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:38:28Z
updated: 2026-12-17T15:45:30Z
---

## Contexte
Jalon M1, dette de relecture du ticket T-0015 (accepté). Les seuils exacts de biomeAt ne sont pas testés à la frontière : la spec S1 § 4 (docs/reference/trois-planetes/specs/S1-monde-rendu.md ligne 93) dit « slope > rockSlope ; height < sandMaxHeight » (strict), et l'implémentation suit la spec — mais aucun test ne fige le sens (>, <) des comparaisons. Un futur refactor could inverser les comparaisons sans que les tests le voit. Ticket TEST SEUL : ne modifier aucun fichier de src/. Skill utile : tests-node.

## Contrats
Fichier existant game/tests/unit/relief_raw_sim.test.js (T-0015, fusionné) — node --test, imports de ../src/sim/relief_raw_sim.js et ../../src/core/ids.js (Ids.Biome). Contrôles existants conservés.
ReliefRawSim.biomeAt(height, slope, latitude) → valeur de Ids.Biome. Seuils Cfg.Terrain : SAND_MAX_HEIGHT 6, SNOW_MIN_HEIGHT 140, ROCK_SLOPE 40° (0,698 rad).

## Comportement attendu
1. Relire la spec S1 § 4 (ligne 93) pour confirmer le sens exact de chaque comparaison (strict ou non).
2. Ajouter des tests de frontière dans relief_raw_sim.test.js, un par seuil, documentant le sens retenu : (a) height exactement = SAND_MAX_HEIGHT 6 → le biome attendu selon la spec (si « < » strict : PAS SAND, donc GRASS à pente faible) ; (b) height juste en dessous (5,99) → SAND ; (c) slope exactement = ROCK_SLOPE 0,698 rad → selon la spec (« > » strict : PAS ROCK, donc GRASS) ; (d) slope juste au-dessus (0,70) → ROCK ; (e) height exactement = SNOW_MIN_HEIGHT 140 → SNOW si « ≥ », sinon le biome inférieur, selon la spec.
3. Chaque test porte un commentaire citant la ligne de la spec qui fige le sens.
4. Ne modifier AUCUN autre fichier ; les tests existants restent verts.

## Contraintes
- TEST SEUL : aucun fichier src/ modifié.
- Si un test de frontière échoue (l'implémentation contredit la spec), NE PAS corriger le test pour passer : le ticket devient bloqué et le journal explique l'écart.
- Commentaires en français.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] relief_raw_sim.test.js contient au moins 5 nouveaux cas de frontière (SAND_MAX_HEIGHT, ROCK_SLOPE, SNOW_MIN_HEIGHT, de part et d'autre) avec commentaire citant la spec ; tous verts.
- [ ] Aucun fichier src/ modifié (git diff limité au test).

## Tests attendus
- relief_raw_sim.test.js : biomeAt(6, 0, 0,2) et biomeAt(5,99, 0, 0,2) → biomes différents conforme à la spec (« height < sandMaxHeight » strict).
- relief_raw_sim.test.js : biomeAt(50, 0,698, 0,2) et biomeAt(50, 0,70, 0,2) → conforme à « slope > rockSlope » strict.
- relief_raw_sim.test.js : biomeAt(140, 0, 0) et biomeAt(139,9, 0, 0) → conforme au seuil neige de la spec.

## Pièces jointes
- docs/reference/trois-planetes/specs/S1-monde-rendu.md § 4 (ligne 93)
- game/tests/unit/relief_raw_sim.test.js (fusionné, lignes 65-72 signalées)

## Journal
- 17/12/2026 16:38 · pilote · ticket créé
- 17/12/2026 16:44 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:44 · ouvrier · rapport : Ajout de 6 tests de frontière dans game/tests/unit/relief_raw_sim.test.js couvrant les trois seuils de biomeAt de la spec S1 § 4 ligne 93 : SAND_MAX_HEIGHT (6 → GRASS, 5,99 → SAND, comparaison « < » stricte), ROCK_SLOPE (exactement 40° → GRASS, +0,002 rad → ROCK, comparaison « > » stricte), SNOW_MIN_HEIGHT à l'équateur (140 → SNOW, 139,9 → GRASS, comparaison « ≥ »). Chaque test commente la ligne de spec qui fige le sens ; l'implémentation concorde avec la spec, aucun test ne contredit le comportement attendu. Les tests existants restent verts et git diff est limité au fichier de test
- 17/12/2026 16:44 · usine · statut en_cours → verification
- 17/12/2026 16:45 · usine · statut verification → revue
- 17/12/2026 16:45 · usine · statut revue → termine : fusionné (T-0028#1)

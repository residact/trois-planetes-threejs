---
id: T-0055
title: "Test assist : cas limite sans-allocation + newline final (assist_brake.test.js)"
status: termine
type: correctif
priority: 3
milestone: M1
labels: []
depends:
  - T-0048
  - T-0054
files:
  - game/tests/unit/assist_brake.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:35:17Z
updated: 2026-12-17T20:36:46Z
---

## Contexte
Réserve non bloquante des relecteurs sur T-0054 : (1) le cas limite « aucune allocation par appel » du comportement de T-0048 § 10 n'était pas testé dans l'ancien fichier (l'ouvrier l'a documenté en hypothèse plutôt que d'inventer un test, conforme à « aucun test supprimé/ajouté ») ; (2) forme : assist_brake.test.js se termine sans newline en fin de fichier. Ce ticket ajoute le test manquant (vérification statique déterministe du source, pas de comptage heap fragile) et le newline final. Skill utile : tests-node.

## Contrats
Aucun contrat de code : ajout d'un test node --test dans game/tests/unit/assist_brake.test.js + newline final. Imports conservés (node:test, node:assert, game/src/sim/assist.js, game/src/core/cfg.js, node:fs + node:path pour lire le source).

## Comportement attendu
1. Test « aucune allocation par appel (statique) » : lire game/src/sim/assist.js via readFileSync ; extraire le corps des trois fonctions exportées (preFlightAssist, postFlightAssist, brakeDemand) par comptage d'accolades depuis « export function <nom> » ; assert qu'aucun « new Vector3( » ni « new THREE.Vector3( » n'apparaît dans ces corps (les temporaires de niveau module, autorisés par T-0048, sont hors corps).
2. Test complémentaire « out/demand réutilisés » : appeler postFlightAssist et brakeDemand deux fois de suite avec le même objet demand {forward,up,roll,main} fourni ; assert que l'identité de l'objet demand est conservée (pas de réallocation) et que preFlightAssist écrit dans l'out fourni (même référence).
3. Newline final : assert(readFileSync(...).endsWith("\n")) sur assist_brake.test.js lui-même (et sur assist.test.js).
4. Les 21 tests existants restent verts ; total passe à 23 (21 + 2 nouveaux) ; aucun test existant modifié.
5. Cas limite : si un « new Vector3( » apparaît dans un corps exporté, le test échoue avec le nom de la fonction dans le message d'assert.

## Contraintes
- Un seul fichier : game/tests/unit/assist_brake.test.js.
- Ne pas modifier game/src/sim/assist.js, assist.test.js ni Cfg.
- Pas de comptage process.memoryUsage (fragile face au GC) : vérification statique du source + identité d'objets.
- Chaque fichier ≤ 300 lignes ; newline final obligatoire.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/assist_brake.test.js : 23 tests verts (21 existants + 2 nouveaux).
- [ ] Le fichier se termine par « \n » (readFileSync dernier caractère).
- [ ] Le test statique échoue si l'on injecte « new Vector3( » dans un corps exporté (vérification manuelle ou test de mutation non requis).

## Tests attendus
- node --test game/tests/unit/assist_brake.test.js : 23 tests verts.
- grep « new Vector3( » dans les corps exportés de assist.js : 0 occurrence (test statique vert).
- Dernier caractère de assist_brake.test.js et assist.test.js : newline.

## Pièces jointes
- game/tests/unit/assist_brake.test.js
- game/src/sim/assist.js

## Journal
- 17/12/2026 21:35 · pilote · ticket créé
- 17/12/2026 21:35 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:36 · ouvrier · rapport : Ajouté les deux tests manquants dans game/tests/unit/assist_brake.test.js : (1) test statique « aucune allocation par appel » qui lit src/sim/assist.js via readFileSync, extrait les corps des trois fonctions exportées par comptage d'accolades et vérifie l'absence de « new Vector3( » / « new THREE.Vector3( » (nom de la fonction inclus dans le message d'échec) ; il vérifie aussi le newline final de assist_brake.test.js et assist.test.js ; (2) test « out/demand réutilisés » : preFlightAssist écrit dans l'out fourni (même référence), postFlightAssist et brakeDemand mutent le même objet d
- 17/12/2026 21:36 · usine · statut en_cours → verification
- 17/12/2026 21:36 · usine · statut verification → revue
- 17/12/2026 21:36 · usine · statut revue → termine : fusionné (T-0055#1)

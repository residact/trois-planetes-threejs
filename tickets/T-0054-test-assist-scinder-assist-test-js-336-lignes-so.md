---
id: T-0054
title: "Test assist : scinder assist.test.js (336 lignes) sous 300 par fichier"
status: termine
type: correctif
priority: 3
milestone: M1
labels: []
depends:
  - T-0048
files:
  - game/tests/unit/assist.test.js
  - game/tests/unit/assist_brake.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:34:09Z
updated: 2026-12-17T20:35:24Z
---

## Contexte
Réserve non bloquante des relecteurs sur T-0048 : game/tests/unit/assist.test.js = 336 lignes > 300 (la contrainte du ticket visait le module src/sim/assist.js = 253 lignes ✓, mais la règle dépôt est ≤ 300 lignes par fichier). Scission du fichier de test SANS supprimer ni renommer de test. Skill utile : tests-node.

## Contrats
Aucun contrat de code : refactor de tests uniquement. Imports conservés depuis game/src/sim/assist.js (preFlightAssist, postFlightAssist, brakeDemand) et game/src/core/cfg.js (Cfg.Assist). Aucune signature de module modifiée.

## Comportement attendu
1. game/tests/unit/assist.test.js conserve les tests de preFlightAssist (copie des commandes, missile exclu, planet null, FA OFF) et postFlightAssist (garde au sol cible 10 à alt 2, limiteur −27,375 à alt 20 vr −50, demande hover 0.36 / climb saturé 1, suivi d'horizon vide sans rotation).
2. game/tests/unit/assist_brake.test.js reçoit les tests de brakeDemand (retourné → main 0, thrust ≥ 0 → false, |v|² < 1 → false, k/b en repère vaisseau) et les cas limites (mem.prevUp nul, dt ≤ 0, absence d'allocation).
3. Nombre total de tests node IDENTIQUE avant/après scission (comptage node --test sur les deux fichiers = comptage sur l'ancien fichier unique).
4. Chaque fichier ≤ 300 lignes ; helpers minimaux dupliqués si besoin (pas de fichier tiers).
5. Aucun test supprimé, renommé ou fusionné ; mêmes assertions chiffrées qu'avant.

## Contraintes
- Deux fichiers : game/tests/unit/assist.test.js + game/tests/unit/assist_brake.test.js.
- Ne pas modifier game/src/sim/assist.js ni game/src/core/cfg.js.
- Chaque fichier ≤ 300 lignes.
- Pas de nouvelle dépendance de test (node --test seulement).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] wc -l : assist.test.js ≤ 300 ET assist_brake.test.js ≤ 300.
- [ ] node --test sur les deux fichiers : nombre de tests total identique à l'ancien fichier unique, tous verts.
- [ ] grep « brakeDemand » ≥ 1 dans assist_brake.test.js ; grep « preFlightAssist » ≥ 1 dans assist.test.js.

## Tests attendus
- node --test game/tests/unit/assist.test.js game/tests/unit/assist_brake.test.js : total de tests identique à l'ancien fichier, tous verts.
- Régression : les assertions chiffrées existantes (cible 10, limiteur −27,375, hover 0,36, main 0 retourné) conservées à l'identique.

## Pièces jointes
- game/tests/unit/assist.test.js

## Journal
- 17/12/2026 21:34 · pilote · ticket créé
- 17/12/2026 21:34 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:34 · ouvrier · rapport : Scission de game/tests/unit/assist.test.js (335 lignes, 21 tests) en deux fichiers sous 300 lignes : assist.test.js (250 lignes, 15 tests : preFlightAssist et postFlightAssist) et le nouveau assist_brake.test.js (125 lignes, 6 tests : les 4 tests brakeDemand + les cas limites « prevUp nul » et « dt ≤ 0 »). Aucun test supprimé, renommé ou fusionné ; assertions chiffrées conservées à l'identique (cible 10, limiteur −27,375, hover 0,36, main 0 retourné, etc.). Les helpers minimaux (makeEnv, makeMem, makeDemand, components) sont dupliqués dans les deux fichiers, pas de fichier tiers. nod
- 17/12/2026 21:34 · usine · statut en_cours → verification
- 17/12/2026 21:34 · usine · statut verification → revue
- 17/12/2026 21:35 · usine · réserves non bloquantes transmises au pilote (1)
- 17/12/2026 21:35 · usine · statut revue → termine : fusionné (T-0054#1)
- 17/12/2026 21:35 · pilote · Réserve non bloquante des relecteurs traitée par le correctif T-0055 : (1) le cas limite « aucune allocation par appel » (T-0048 § 10), absent de l'ancien fichier et documenté en hypothèse par l'ouvrier, sera couvert par un test statique déterministe (lecture du source, comptage d'accolades par fonction exportée, 0 occurrence de « new Vector3( » dans les corps) + un test d'identité d'objets (out/demand réutilisés) — pas de comptage heap fragile ; (2) newline final ajouté à assist_brake.test.js (et assist.test.js). Total de tests attendu : 23 (21 existants + 2). Aucun test existant modifié ; mo

---
id: T-0071
title: "Test assets : scinder assets.test.js (350 lignes) sous 300 par fichier"
status: termine
type: correctif
priority: 2
milestone: M1
labels: []
depends:
  - T-0069
files:
  - game/tests/unit/assets.test.js
  - game/tests/unit/assets_clips.test.js
  - game/tests/helpers/assets_test_helpers.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T12:06:42Z
updated: 2026-12-18T12:09:44Z
---

## Contexte
Réserve non bloquante des relecteurs sur T-0069 (livré) : game/tests/unit/assets.test.js = 350 lignes > 300 (contrainte ticket) ; le ticket était de toute façon contradictoire (base à la limite exacte 300, +50 lignes exigées pour les tests getAnimations, tests existants intouchables). tools/check.sh passe. Correctif : extraire les helpers partagés (installFakeXhr, buildValidGlb, captureWarnings) dans game/tests/helpers/assets_test_helpers.js (nouveau fichier) et déplacer les tests T-0069 (getAnimations) dans game/tests/unit/assets_clips.test.js qui importe les helpers ; assets.test.js importe les helpers et repasse sous 300. Total de tests node inchangé. NE PAS toucher game/tests/unit/player_ship_asset.test.js (son FakeXhr hissé, T-0065) ni game/src. Skill utile : tests-node.

## Contrats
game/tests/helpers/assets_test_helpers.js : export fonction installFakeXhr(...) (mémorise l'URL dans open(), send() branche : « player_ship.glb » → 200 + octets valides, sinon 404 — logique T-0063 inchangée), buildValidGlb(...) (octets GLB valides actuels), captureWarnings(...) — copies textuelles des helpers actuels d'assets.test.js, sans changement de logique. game/tests/unit/assets.test.js : importe { installFakeXhr, buildValidGlb, captureWarnings } depuis ../helpers/assets_test_helpers.js ; definitions locales supprimées. game/tests/unit/assets_clips.test.js : nouveaux tests getAnimations (inconnu → [] gelé ; chargé → même référence) important les helpers ; node --test compatible.

## Comportement attendu
1. Créer game/tests/helpers/assets_test_helpers.js avec les trois helpers déplacés tels quels (aucun changement de logique ni de signature).
2. game/tests/unit/assets.test.js : supprimer les définitions locales des trois helpers, importer depuis ../helpers/assets_test_helpers.js ; tous les tests existants conservés à l'identique.
3. game/tests/unit/assets_clips.test.js : déplacer y les tests getAnimations ajoutés par T-0069 (inconnu → length 0 + Object.isFrozen ; chargé → deux appels même référence), avec import des helpers.
4. Total de tests node des trois fichiers IDENTIQUE à assets.test.js d'avant (16 tests + les tests getAnimations) ; tous verts.
5. Cas limite : les mocks XHR restent synchrones ; aucune dépendance circulaire entre fichiers de test ; chaque fichier ≤ 300 lignes.

## Contraintes
- Trois fichiers : game/tests/unit/assets.test.js, game/tests/unit/assets_clips.test.js, game/tests/helpers/assets_test_helpers.js.
- NE PAS toucher game/tests/unit/player_ship_asset.test.js, game/src/, ni les comptes attendus des tests existants.
- Chaque fichier ≤ 300 lignes ; logique des helpers inchangée (copie textuelle).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] wc -l : assets.test.js ≤ 300, assets_clips.test.js ≤ 300, assets_test_helpers.js ≤ 300.
- [ ] node --test tests/unit/assets.test.js tests/unit/assets_clips.test.js : vert, total de tests = total d'avant (inchangé).
- [ ] grep « installFakeXhr » ≥ 1 dans assets_test_helpers.js ET ≥ 1 dans assets.test.js (import).

## Tests attendus
- node --test game/tests/unit/assets.test.js tests/unit/assets_clips.test.js : total inchangé et vert (comptes 1 / [1,1] / 1, verrous 404, getAnimations conservés).
- Régression : player_ship_asset.test.js inchangé et vert (6 tests, FakeXhr hissé).

## Pièces jointes
- game/tests/unit/assets.test.js
- game/tests/unit/player_ship_asset.test.js

## Journal
- 18/12/2026 13:06 · pilote · ticket créé
- 18/12/2026 13:06 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 13:08 · ouvrier · rapport : Scindé assets.test.js (350 lignes) en trois fichiers sous 300 : game/tests/helpers/assets_test_helpers.js (76 lignes) contient installFakeXhr, captureWarnings et buildValidGlb en copie textuelle (logique et signatures inchangées, typedef FakeXhrCall inclus) ; game/tests/unit/assets.test.js (228 lignes) importe les helpers et conserve les 16 tests restants dont la régression 404 T-0063 ; game/tests/unit/assets_clips.test.js (54 lignes) reçoit les 4 tests getAnimations de T-0069. Total inchangé : 20 tests verts sur les deux fichiers (node --test), player_ship_asset.test.js non touché (
- 18/12/2026 13:08 · usine · statut en_cours → verification
- 18/12/2026 13:08 · usine · statut verification → revue
- 18/12/2026 13:09 · usine · réserves non bloquantes transmises au pilote (1)
- 18/12/2026 13:09 · usine · statut revue → termine : fusionné (T-0071#1)

---
id: T-0065
title: "Test player_ship_asset : hisser FakeXhr au niveau module (mock réel)"
status: termine
type: correctif
priority: 2
milestone: M1
labels: []
depends:
  - T-0064
files:
  - game/tests/unit/player_ship_asset.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T11:50:49Z
updated: 2026-12-18T11:51:53Z
---

## Contexte
Réserve non bloquante des relecteurs sur T-0064 (livré) : le test de verrou du 404 duplique FakeXhr EN LOCAL au test (game/tests/unit/player_ship_asset.test.js:172-201) au lieu d'exercer le mock réel, fonction-local à chargerLeGlbReel (l.57-85). Ce test reste vert même si le mock réel perd sa branche 404 : le verrou de régression ne porte que sur la copie. Compromis défendable à l'époque (mock non exportable, contrainte « ne pas modifier le mock »), mais la copie peut diverger du réel. Correctif : hisser la classe FakeXhr de chargerLeGlbReel AU NIVEAU MODULE du fichier (logique inchangée : URL finissant par player_ship.glb → 200 + octets valides ; toute autre URL → 404), et faire instancier le mock réel par le test de verrou au lieu de la copie locale. Skill utile : tests-node.

## Contrats
game/tests/unit/player_ship_asset.test.js : la classe FakeXhr (telle que définie fonction-locale dans chargerLeGlbReel, l.57-85) est hissée au niveau module du fichier, logique IDENTIQUE (mémorisation de l'URL dans open(), send() branché dessus : « player_ship.glb » → status 200 + octets GLB valides ; toute autre URL → status 404, réponse null). chargerLeGlbReel utilise la classe hissée (installation avant chargement). Le test de verrou du 404 (l.172-201) instancie la classe hissée ; la copie locale est supprimée. Aucune signature de production touchée ; total de tests inchangé.

## Comportement attendu
1. Hisser la classe FakeXhr de chargerLeGlbReel (l.57-85) au niveau module du fichier de test, sans changer sa logique (open() mémorise l'URL, send() branche : player_ship.glb → 200 + octets valides, sinon 404).
2. chargerLeGlbReel continue d'installer le mock via la classe hissée (comportement de chargement inchangé).
3. Le test « mock XHR : URL ≠ player_ship.glb → 404 » (l.172-201) instancie la classe hissée ; SUPPRIMER la copie locale FakeXhr du test (plus qu'une définition de classe FakeXhr dans le fichier).
4. Total de tests inchangé (6 : les 5 existants + le verrou 404) ; tous verts ; le verrou porte désormais sur le mock RÉEL (si la branche 404 disparaît du mock hissé, le test échoue).
5. Cas limite : les autres tests du fichier (clearCache, placeholders, preload mocké…) continuent d'utiliser chargerLeGlbReel et le mock hissé sans changement.

## Contraintes
- Un seul fichier : game/tests/unit/player_ship_asset.test.js.
- NE PAS changer la logique du mock (URL-dépendante, 200/404) ; NE PAS toucher game/tests/unit/assets.test.js ni game/src.
- Chaque fichier ≤ 300 lignes ; pas de nouveau fichier.
- Aucun compte attendu ou assertion existante modifiée (seul le mécanisme d'instanciation du mock change).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/player_ship_asset.test.js : vert, total inchangé (6 tests), verrou 404 inclus.
- [ ] grep « class FakeXhr » EXACTEMENT 1 fois dans le fichier (copie locale supprimée, classe hissée).
- [ ] Le test de verrou instancie la classe au niveau module (pas de définition locale de FakeXhr entre l.172 et la fin du test).

## Tests attendus
- node --test game/tests/unit/player_ship_asset.test.js : 6 tests verts (5 existants + verrou 404 sur le mock réel).
- Vérification manuelle (non automatisée) : retirer temporairement la branche 404 du mock hissé → le test de verrou ÉCHOUE (prouve que le verrou porte sur le réel) ; restaurer ensuite.
- Régression : assets.test.js inchangé et vert ; comptes 1 / [1,1] / 1 conservés.

## Pièces jointes
- game/tests/unit/player_ship_asset.test.js
- game/tests/unit/assets.test.js

## Journal
- 18/12/2026 12:50 · pilote · ticket créé
- 18/12/2026 12:50 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 12:51 · ouvrier · rapport : Haussement de la classe FakeXhr au niveau module de game/tests/unit/player_ship_asset.test.js (T-0065) : la classe, auparavant définie fonction-locale dans chargerLeGlbReel, est maintenant une classe de module avec la même logique (open() mémorise l'URL ; send() : URL finissant par « player_ship.glb » → status 200 + octets GLB valides lus via lireGlbReel(), toute autre URL → status 404 + réponse null). chargerLeGlbReel installe désormais cette classe hissée comme mock global (restaure toujours le XHR original). Le test de verrou du 404 instancie la classe hissée ; la copie locale est
- 18/12/2026 12:51 · usine · statut en_cours → verification
- 18/12/2026 12:51 · usine · statut verification → revue
- 18/12/2026 12:51 · usine · statut revue → termine : fusionné (T-0065#1)

---
id: T-0042
title: "Actif joueur : test de régression du .glb Kite instancié (passe 1, T-0009)"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0040
files:
  - game/tests/unit/player_ship_asset.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T19:23:33Z
updated: 2026-12-17T19:26:49Z
---

## Contexte
T-0042 avait été bloqué : le critère d'origine référençait Cfg.Ship.COLLISION_BOX (12 ; 1 ; 8,4) comme emprise visuelle, or c'est la boîte de collision DE LA COQUE (commentaire cfg.js:417, hauteur 1,0 m). Le .glb réel game/assets/models/player_ship.glb (48 496 octets) est l'asset exact de la passe 1 T-0009 (ticket fusionné, tolérance ±0,05 m respectée) : mesures réelles THREE.Box3().setFromObject = empaquetages triés (2,843 ; 8,700 ; 12,472) m, centre (0 ; 0,822 ; 0) m, conformes à la spec T-0009 § 3.1 (envergure 12,48 × hauteur 2,84 × longueur 8,70 ; y ∈ [−0,60 ; +2,24], sommet des dérives +2,243). ARBITRAGE PILOTE : option (a) — ré-ancrer la référence du test sur les cotes VISUELLES T-0009 § 3.1 ; ni Cfg.Ship.COLLISION_BOX ni le modèle ne changent. Fichier inchangé : game/tests/unit/player_ship_asset.test.js (NOUVEAU, aucun conflit avec assets.test.js). Skill utile : tests-node.

## Contrats
Fournis par T-0040 (fusionné) : Assets.preloadAsync(): Promise<number>. Existants (game/src/core/assets.js) : Assets.instantiateModel(name): THREE.Group (clone du cache ou Group contenant un Mesh nommé « Placeholder ») ; Assets.hasModel(name): boolean ; Assets.clearCache(): void. ANCRE DE RÉGRESSION (spécification T-0009 § 3.1, codée en dur dans le test avec un commentaire « spec T-0009 § 3.1 » — PAS une valeur de réglage, PAS une clé Cfg nouvelle) : envergure (X) 12,48 m, hauteur (Y) 2,84 m (y ∈ [−0,60 ; +2,24]), longueur (Z) 8,70 m ; empaquetages triés croissants (2,84 ; 8,70 ; 12,48) ; centre du bbox (0 ; 0,82 ; 0). Rappels : Cfg.Ship.COLLISION_BOX = (12 ; 1 ; 8,4) est la boîte de collision de coque — NE PAS l'utiliser comme référence d'emprise visuelle (commentaire dans le test) ; repère glTF nez +Z, haut +Y, droite −X, aucune rotation au chargement. Mock XHR : globalThis.XMLHttpRequest factice, response = octets du .glb lus par fs, status 200.

## Comportement attendu
1. Mock XMLHttpRequest + await Assets.preloadAsync() → 1 (le .glb réel, 48 496 octets, en-tête « glTF » valide).
2. const inst = Assets.instantiateModel("player_ship") : inst.name === "player_ship" ; inst.traverse ne rencontre AUCUN objet nommé « Placeholder » ; au moins un THREE.Mesh.
3. Emprise : new THREE.Box3().setFromObject(inst) — empaquetages triés croissants dans ±0,05 m de (2,84 ; 8,70 ; 12,48) : mesures réelles (2,843 ; 8,700 ; 12,472) → Δ ≤ 0,008 m, PASS ; centre dans ±0,10 m de (0 ; 0,82 ; 0) : mesures (0 ; 0,822 ; 0) → PASS.
4. Cas limite partage : un second instantiateModel("player_ship") → objet distinct mais même référence de géométrie (cache partagé).
5. Cas limite : après Assets.clearCache(), instantiateModel("player_ship") renvoie le Group de remplacement (Mesh nommé « Placeholder »).
6. Cas limite : le test ne lit JAMAIS Cfg.Ship.COLLISION_BOX comme référence d'emprise (un commentaire explique pourquoi : boîte de coque, cfg.js:417).

## Contraintes
- Un seul fichier : game/tests/unit/player_ship_asset.test.js (NOUVEAU) — aucun fichier src modifié (git diff vide côté game/src).
- Test pur node : mock XMLHttpRequest global restauré en fin de test ; pas de réseau ; .glb lu avec fs depuis game/assets/models/player_ship.glb.
- Cotes visuelles codées en dur avec commentaire « spec T-0009 § 3.1 (ancre de régression) » : aucune clé Cfg nouvelle, pas de tautologie (l'ancre est la spec, pas la mesure).
- Pas de dépendance vers assets.test.js (fichier distinct).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] player_ship_asset.test.js vert : instance nommée « player_ship » sans descendant « Placeholder », ≥ 1 Mesh.
- [ ] Empaquetages bbox triés dans ±0,05 m de (2,84 ; 8,70 ; 12,48) et centre dans ±0,10 m de (0 ; 0,82 ; 0) — les mesures réelles du .glb (2,843 ; 8,700 ; 12,472) et (0 ; 0,822 ; 0) passent.
- [ ] Partage de géométries entre deux instances ; clearCache → Mesh « Placeholder » de nouveau.
- [ ] git diff vide côté game/src ; le test ne référence pas Cfg.Ship.COLLISION_BOX comme emprise.

## Tests attendus
- glb Kite : preloadAsync mocké → instance « player_ship », aucun « Placeholder », ≥ 1 Mesh.
- glb Kite : empaquetages triés (2,84 ; 8,70 ; 12,48) ±0,05 m ; centre (0 ; 0,82 ; 0) ±0,10 m.
- partage : deux instances ≠, même référence de géométrie.
- clearCache → instantiateModel renvoie le Mesh « Placeholder ».

## Pièces jointes
- .usine/pieces/test-T-0037-mxry2ajy.png
- game/tests/unit/player_ship_asset.test.js
- game/assets/models/player_ship.glb

## Journal
- 17/12/2026 20:23 · pilote · ticket créé
- 17/12/2026 20:24 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 20:25 · ouvrier · rapport : Créé game/tests/unit/player_ship_asset.test.js (nouveau, aucun fichier src touché) : mock XMLHttpRequest global (installé en before, restauré en after) servant le .glb réel lu via fs depuis la racine du dépôt, plus les 5 tests du ticket. Quatre sont verts : preloadAsync mocké → 1 et URL « assets/models/player_ship.glb » ; instance « player_ship » sans descendant « Placeholder » avec ≥ 1 Mesh ; deux instances ≠ partageant la même référence de géométrie ; clearCache → Mesh « Placeholder ». tsc, ESLint, noms obsolètes et modules passent. Le 5e test (empaquetages bbox ±35 % de Cfg.Ship.C
- 17/12/2026 20:25 · usine · statut en_cours → bloque : bloqué par l'ouvrier : Contrat contradictoire : le critère « empaquetages bbox triés dans ±35 % de Cfg.Ship.COLLISION_BOX trié (1 ; 8,4 ; 12), soit y ≤ 1,35 m » est incompatible avec le .glb réel game/assets/models/player_ship.glb (48 496 octets), qui est pourtant l'asset exact de la passe 1 T-0009. Mesure réelle (THREE.Box3().setFromObject sur l'instance) : empaquetages triés (2,843 ; 8,700 ; 12,472) m, centre (0 ; 0,822 ; 0) m. Erreur exacte du test : « axe 0 : empaquetage 2.843076344 ≤ 1.35 » (AssertionError, test 3). Les cotes du modèle correspondent EXACTEMENT à
- 17/12/2026 20:26 · pilote · statut bloque → pret : Arbitrage pilote (débloquage) : option (a) du rapport d'ouvrier. Le .glb est l'asset exact de la passe 1 T-0009 (cotes spec § 3.1 respectées ±0,05 m, mesures réelles (2,843 ; 8,700 ; 12,472) / centre (0 ; 0,822 ; 0)) ; la référence fausse était Cfg.Ship.COLLISION_BOX (12 ; 1 ; 8,4) = boîte de collision de coque (cfg.js:417), jamais les cotes visuelles. Critère du test ré-ancré sur les cotes visuelles T-0009 § 3.1 : empaquetages triés (2,84 ; 8,70 ; 12,48) ±0,05 m, centre (0 ; 0,82 ; 0) ±0,10 m. Cfg.Ship.COLLISION_BOX et le modèle ne sont pas touchés. Ticket repassé « pre
- 17/12/2026 20:26 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 20:26 · ouvrier · rapport : Créé game/tests/unit/player_ship_asset.test.js (nouveau, seul fichier modifié) : test de régression du .glb réel player_ship.glb (48 496 octets, en-tête « glTF ») instancié via le contrat T-0040. Cinq tests node --test : preloadAsync mocké (XHR factice global, restauré en finally) → 1 ; instance « player_ship » sans descendant « Placeholder » avec ≥ 1 Mesh ; bbox THREE.Box3 comparé aux cotes VISUELLES spec T-0009 § 3.1 codées en dur (triés 2,84 ; 8,70 ; 12,48 ±0,05 m, centre (0 ; 0,82 ; 0) ±0,10 m) ; partage de références de géométries entre deux instances ; clearCache → Group de rem
- 17/12/2026 20:26 · usine · statut en_cours → verification
- 17/12/2026 20:26 · usine · statut verification → revue
- 17/12/2026 20:26 · usine · statut revue → termine : fusionné (T-0042#1)

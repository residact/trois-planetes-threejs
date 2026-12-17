---
id: T-0042
title: "Actif joueur : test de régression du .glb Kite instancié (passe 1, T-0009)"
status: pret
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
attempts: 0
assignee: ouvrier
created: 2026-12-17T19:23:33Z
updated: 2026-12-17T19:23:33Z
---

## Contexte
Défaut D3 du test humain M1 (point 14 sur T-0009, sans description) + capture .usine/pieces/test-T-0037-mxry2ajy.png : au spawn on voit le placeholder, donc le modèle S-32 Kite de la passe 1 (T-0009 : volume, dimensions, ancrages) n'est jamais vérifié en jeu. Le wiring async est porté par T-0040 (dépendance) ; ce ticket ajoute le test de régression QUI CONFONDE le modèle : l'instance instanciée doit être le Kite .glb (dimensions/ancrage passe 1), pas la sphère « Placeholder ». Fichier de test NOUVEAU (aucun conflit avec assets.test.js de T-0040). Skill utile : tests-node.

## Contrats
Fournis par T-0040 (dépendance) : Assets.preloadAsync(): Promise<number>. Existants (game/src/core/assets.js) : Assets.instantiateModel(name): THREE.Group (clone du cache ou Group contenant un Mesh nommé « Placeholder ») ; Assets.hasModel(name): boolean ; Assets.clearCache(): void. Cfg.Ship.COLLISION_BOX = new THREE.Vector3(12, 1, 8.4) (game/src/core/cfg.js:420). Repère glTF du modèle : nez +Z, haut +Y, droite −X (S5 § 1.4, aucune rotation au chargement). Mock XHR : globalThis.XMLHttpRequest = classe factice dont open/send enregistrent l'URL et dont response = fs.readFileSync(new URL(..., import.meta.url))-converti en ArrayBuffer, status 200.

## Comportement attendu
1. Mock XMLHttpRequest + await Assets.preloadAsync() → 1 (le .glb réel game/assets/models/player_ship.glb, 48 496 octets, en-tête valide).
2. const inst = Assets.instantiateModel("player_ship") : inst.name === "player_ship" ; inst.traverse ne rencontre AUCUN objet nommé « Placeholder » ; au moins un THREE.Mesh.
3. Emprise : new THREE.Box3().setFromObject(inst) — empaquetages triés croissants dans ±35 % de ceux triés de Cfg.Ship.COLLISION_BOX, soit y ∈ [0,65 ; 1,35] m et les deux autres ∈ [5,46 ; 11,34] m puis [7,8 ; 16,2] m après tri ; centre du bbox : |x|, |y|, |z| ≤ 3 m (ancrage passe 1 au centre du vaisseau).
4. Cas limite partage : un second instantiateModel("player_ship") → objet distinct mais même référence de géométrie (cache partagé).
5. Cas limite : après Assets.clearCache(), instantiateModel("player_ship") renvoie le Group de remplacement (Mesh nommé « Placeholder »).

## Contraintes
- Un seul fichier : game/tests/unit/player_ship_asset.test.js (NOUVEAU) — aucun fichier src modifié.
- Test pur node : mock XMLHttpRequest global, restauré en fin de test (after/restore) ; pas de réseau.
- Lire le .glb avec fs depuis game/assets/models/player_ship.glb (chemin résolu depuis la racine du dépôt).
- Pas de dépendance vers assets.test.js (fichier distinct).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] player_ship_asset.test.js vert : instance nommée « player_ship » sans descendant « Placeholder », ≥ 1 Mesh.
- [ ] Empaquetages bbox triés dans ±35 % de (1 ; 8,4 ; 12) triés (Cfg.Ship.COLLISION_BOX) ; centre ≤ 3 m sur chaque axe.
- [ ] clearCache → placeholder « Placeholder » de nouveau ; git diff vide côté game/src.

## Tests attendus
- glb Kite : preloadAsync mocké → instance « player_ship », aucun « Placeholder », ≥ 1 Mesh.
- glb Kite : empaquetages bbox triés ±35 % de (1 ; 8,4 ; 12), centre ≤ 3 m par axe.
- partage : deux instances ≠, même référence de géométrie.
- clearCache → instantiateModel renvoie le Mesh « Placeholder ».

## Pièces jointes
- .usine/pieces/test-T-0037-mxry2ajy.png
- game/tests/unit/player_ship_asset.test.js

## Journal
- 17/12/2026 20:23 · pilote · ticket créé

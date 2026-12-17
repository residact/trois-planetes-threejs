---
id: T-0057
title: "Player : découper player.js (343) et player.test.js (362) sous 300 par fichier"
status: termine
type: correctif
priority: 2
milestone: M1
labels: []
depends:
  - T-0049
files:
  - game/src/entities/player.js
  - game/src/entities/player_damage.js
  - game/tests/unit/player.test.js
  - game/tests/unit/player_m2.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:41:56Z
updated: 2026-12-17T20:45:21Z
---

## Contexte
Réserve des relecteurs sur T-0049 : game/src/entities/player.js = 343 lignes et game/tests/unit/player.test.js = 362 lignes > limite 300 du ticket. Refactor SANS changement de comportement ni de signature publique : extraire la logique de dégâts/réanimation/switch d'assise dans game/src/entities/player_damage.js (fonctions pures prenant le Player ou son état en paramètre), garder Player (classe, update, ordre §8.3) dans player.js ; scinder les tests en player.test.js (parties M1 : spawn, placeAt, convention, gear, input) et player_m2.test.js (parties M2 : ordre §8.3, gravité, dégâts, contact, allocation). JSDoc @type {boolean} sur la propriété inAir (réserve 1 : dérivée ajoutée hors contrat, documentée ici). Skill utile : tests-node, architecture-jeu.

## Contrats
Aucune signature publique modifiée : Player garde ses méthodes (damage, revive, toggleGear, update, step…) ; player_damage.js exporte des fonctions internes (ex. applyDamage(player, amount, cause), revivePlayer(player), toggleGear(player)) utilisées par Player. Tests : mêmes imports depuis game/src/entities/player.js ; les helpers de test (makePlayer, captureEvents…) sont dupliqués dans les deux fichiers de test, pas de fichier tiers.

## Comportement attendu
1. player.js ≤ 300 lignes : classe Player + update (ordre §8.3) + placeAt/step ; les corps de damage/revive/toggleGear délèguent à player_damage.js.
2. player_damage.js ≤ 300 lignes : fonctions exportées applyDamage(player, amount, cause), revivePlayer(player), toggleGear(player) ; aucune allocation par appel (pas de new dans les corps).
3. player.test.js ≤ 300 : conserve les tests M1 (spawn/placeAt/convention S1 §5/gear/input/caméra) ; player_m2.test.js ≤ 300 : conserve les tests M2 (ordre §8.3, gravité, dégâts 5 PV → hp 95 + event, impacts fatals FA OFF, autoRetract 40/30, dt 0, aucune allocation par frame).
4. Nombre total de tests node IDENTIQUE avant/après (comptage node --test sur les deux fichiers = comptage de l'ancien player.test.js unique) ; aucune assertion chiffrée modifiée (hp 95, cause « crash » en texte RESTENT tels quels : le passage numérique est T-0058).
5. JSDoc : /** @type {boolean} */ sur inAir avec commentaire « dérivée : vrai entre le décollage et le contact sol (alimentée en update) ».
6. Cas limite : player_damage.js n'importe pas player.js (pas de cycle) : il reçoit le player en paramètre et n'accède qu'aux membres publics.

## Contraintes
- Quatre fichiers : game/src/entities/player.js, game/src/entities/player_damage.js, game/tests/unit/player.test.js, game/tests/unit/player_m2.test.js.
- Aucun changement de comportement ni de signature publique (Player.damage(amount, cause) garde sa forme texte pour l'instant).
- Ne pas modifier game/src/core/events.js, cfg.js, ids.js, sim/*.js.
- Chaque fichier ≤ 300 lignes.
- Pas de cycle d'import player.js ↔ player_damage.js.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] wc -l : player.js ≤ 300 ET player_damage.js ≤ 300 ET player.test.js ≤ 300 ET player_m2.test.js ≤ 300.
- [ ] node --test sur les deux fichiers de test : total identique à l'ancien player.test.js, tous verts.
- [ ] grep « new THREE.Vector3( » vide dans player_damage.js ; grep « inAir » player.js : JSDoc @type {boolean} présent.

## Tests attendus
- node --test game/tests/unit/player.test.js game/tests/unit/player_m2.test.js : total de tests identique à l'ancien fichier unique, tous verts.
- Régression : assertions M2 conservées (hp 95 après 5 dégâts, landed une fois, tookOff une fois + altitude ≥ 6, destroyed une fois).

## Pièces jointes
- game/src/entities/player.js
- game/tests/unit/player.test.js

## Journal
- 17/12/2026 21:41 · pilote · ticket créé
- 17/12/2026 21:41 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:44 · ouvrier · rapport : Découpage de player.js (343 → 299 lignes) et de player.test.js (362 → 187 + 180 lignes), aucune signature publique modifiée. Nouvelle fichier game/src/entities/player_damage.js (74 lignes) exportant applyDamage(player, amount, cause), revivePlayer(player), toggleGear(player) et reportContact(player, contact, planet, wasLanded) — fonctions pures recevant le Player, sans import de player.js (pas de cycle) ni allocation (pas de new) ; Player.damage/toggleGear/_revive délèguent, et le bloc contact de update (§8.3 étape 4) délègue à reportContact. Tests scindés en player.test.js (M1 : 9 t
- 17/12/2026 21:44 · usine · statut en_cours → verification
- 17/12/2026 21:44 · usine · statut verification → revue
- 17/12/2026 21:45 · usine · statut revue → termine : fusionné (T-0057#1)

---
id: T-0043
title: "Clavier : rétablir le schéma conception (Q/D roulis, A/E lacet, étiquettes AZERTY)"
status: termine
type: contrat
priority: 1
milestone: M1
labels: []
depends: []
files:
  - game/src/core/cfg.js
  - game/src/core/input_setup.js
  - game/tests/unit/contrats.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:16:03Z
updated: 2026-12-17T20:16:35Z
---

## Contexte
3e refus humain du point 2 : « je veux le roulie avec q et d », après « lasset avec a et e et roulie avec q et d ». La conception tranche : docs/conception/02-gameplay.md ligne 33 — « Z/S poussée avant / freinage ; Q/D roulis ; A/E lacet clavier ; flèches ←/→ ». Sur le clavier AZERTY de référence, ces ÉTIQUETTES correspondent aux codes physiques : lacet A/E = KeyQ/KeyE ; roulis Q/D = KeyA/KeyD — soit EXACTEMENT la table antérieure à T-0041. T-0041 (fusionné 17/12 20:23) avait inversé le schéma par rapport à la conception (lacet sur étiquettes Q/D, roulis sur A/E) : ce ticket rétablit les 4 valeurs d'origine et réécrit les commentaires en citant la conception (table étiquette ↔ code physique). Skill utile : architecture-jeu.

## Contrats
Cfg.Keys (game/src/core/cfg.js, bloc gelé) — seules valeurs rétablies : YAW_LEFT: "KeyQ" (étiquette AZERTY « A », lacet gauche) ; YAW_RIGHT: "KeyE" (étiquette AZERTY « E », lacet droit) ; ROLL_LEFT: "KeyA" (étiquette AZERTY « Q », roulis gauche) ; ROLL_RIGHT: "KeyD" (étiquette AZERTY « D », roulis droit). INCHANGÉES : THRUST_FORWARD "KeyW" (étiquette « Z »), THRUST_BACK "KeyS", STRAFE_LEFT "ArrowLeft", STRAFE_RIGHT "ArrowRight", UP "Space", DOWN "ControlLeft", BOOST "ShiftLeft", INTERACT "KeyF", GEAR "KeyG", FLIGHT_ASSIST "KeyV", BASE_MENU "KeyB", MISSILE "KeyR", MINIMAP "KeyM", PAUSE "Escape", MISSILE_BUTTON "Mouse2", FIRE_BUTTON "Mouse0". buildBindings() (game/src/core/input_setup.js) : forme de la table inchangée (action → string[]), seule la source change. Commentaires : bloc Keys de cfg.js et en-tête de input_setup.js réécrits avec la table étiquette AZERTY ↔ code physique et la citation « conception 02-gameplay (Q/D roulis ; A/E lacet ; Z/S poussée) ».

## Comportement attendu
1. Joueur AZERTY : étiquette Z → thrust_forward, S → thrust_back, A → yaw_left, E → yaw_right, Q → roll_left, D → roll_right (schéma conception 02-gameplay ligne 33).
2. Table buildBindings() après correction : yaw_left ["KeyQ"], yaw_right ["KeyE"], roll_left ["KeyA"], roll_right ["KeyD"], thrust_forward ["KeyW"], thrust_back ["KeyS"], strafe ["ArrowLeft"/"ArrowRight"], lift_up ["Space"], lift_down ["ControlLeft"], boost ["ShiftLeft"], missile ["KeyR", "Mouse2"], fire ["Mouse0"].
3. Idempotence conservée : buildBindings() deux fois → deepEqual ; Cfg.Keys gelé (Object.isFrozen).
4. Cas limite clavier QWERTY : mêmes codes physiques donnent stickers Q/E = lacet et A/D = roulis — compromis assumé, documenté dans les commentaires.
5. Cas limite souris : fire Mouse0 et missile Mouse2 inchangés (fronts montants lus avant poll(), vidés par Actions.endFrame()).

## Contraintes
- Trois fichiers : game/src/core/cfg.js, game/src/core/input_setup.js, game/tests/unit/contrats.test.js — aucun autre.
- Le test « liaisons d'entrées » de contrats.test.js (assertions issues de T-0041 : yaw KeyA/KeyD, roulis KeyQ/KeyE) est MIS À JOUR vers le schéma conception ; le reste du fichier inchangé.
- Commentaires cfg.js et input_setup.js citent « 02-gameplay » (grep ≥ 1 occurrence chacun) avec la table étiquette ↔ code.
- Aucune logique nouvelle : seule la table de liaisons et les commentaires changent.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] contrats.test.js vert avec : yaw_left ["KeyQ"], yaw_right ["KeyE"], roll_left ["KeyA"], roll_right ["KeyD"], thrust_forward ["KeyW"], thrust_back ["KeyS"], missile ["KeyR", "Mouse2"], fire ["Mouse0"].
- [ ] grep « 02-gameplay » ≥ 1 fois dans game/src/core/cfg.js et game/src/core/input_setup.js.
- [ ] Table buildBindings() conforme conception 02-gameplay ligne 33 : Z/S poussée, Q/D roulis, A/E lacet (étiquettes AZERTY).

## Tests attendus
- schéma conception : yaw_left KeyQ, yaw_right KeyE, roll_left KeyA, roll_right KeyD (test existant mis à jour).
- poussée conservée : thrust_forward KeyW (étiquette Z), thrust_back KeyS ; missile KeyR+Mouse2 ; fire Mouse0.
- buildBindings idempotent (deepEqual) ; Cfg.Keys gelé (Object.isFrozen).

## Pièces jointes
- game/src/core/cfg.js
- game/tests/unit/contrats.test.js

## Journal
- 17/12/2026 21:16 · pilote · ticket créé
- 17/12/2026 21:16 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:16 · ouvrier · rapport : Rétabli le schéma conception 02-gameplay dans Cfg.Keys : YAW_LEFT "KeyQ" (étiquette AZERTY A), YAW_RIGHT "KeyE" (étiquette E), ROLL_LEFT "KeyA" (étiquette Q), ROLL_RIGHT "KeyD" (étiquette D) ; toutes les autres clés inchangées. Commentaires du bloc Keys (cfg.js) et de l'en-tête (input_setup.js) réécrits avec la table étiquette AZERTY ↔ code physique, la citation « 02-gameplay » et le cas limite QWERTY documenté (buildBindings() inchangé, seule la source change). Test « liaisons d'entrées » de contrats.test.js mis à jour vers le nouveau schéma (yaw_left ["KeyQ"], yaw_right ["KeyE"], r
- 17/12/2026 21:16 · usine · statut en_cours → verification
- 17/12/2026 21:16 · usine · statut verification → revue
- 17/12/2026 21:16 · usine · statut revue → termine : fusionné (T-0043#1)

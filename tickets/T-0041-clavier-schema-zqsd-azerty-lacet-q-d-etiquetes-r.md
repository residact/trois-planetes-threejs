---
id: T-0041
title: "Clavier : schéma ZQSD AZERTY (lacet Q/D étiquetés, roulis A/E étiquetés)"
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
created: 2026-12-17T19:23:21Z
updated: 2026-12-17T20:16:10Z
---

## Contexte
Défaut D2 du test humain M1 : « je veux zqsd pas qwerty ». Les liaisons utilisent des codes PHYSIQUES (KeyboardEvent.code) : aujourd'hui YAW_LEFT « KeyQ » (étiquette AZERTY « A ») et ROLL_LEFT « KeyA » (étiquette AZERTY « Q ») : un joueur AZERTY qui appuie sur la touche étiquetée Q obtient un roulis au lieu d'un lacet. Le commentaire Cfg.Keys annonce « lacet sur Q / E (AZERTY), roulis sur A / D » alors que le code fait l'inverse. Décision pilote : le joueur est AZERTY ; on aligne les codes physiques sur les ÉTIQUETTES ZQSD (Z poussée, Q/D lacet, S frein), roulis reporté sur les étiquettes A/E. Consigne notée au journal. Skill utile : architecture-jeu.

## Contrats
Cfg.Keys (game/src/core/cfg.js, bloc gelé) — seules valeurs changées : YAW_LEFT: "KeyA" (étiquette AZERTY « Q ») ; YAW_RIGHT: "KeyD" (étiquette AZERTY « D ») ; ROLL_LEFT: "KeyQ" (étiquette AZERTY « A ») ; ROLL_RIGHT: "KeyE" (étiquette AZERTY « E »). INCHANGÉES : THRUST_FORWARD "KeyW" (étiquette Z), THRUST_BACK "KeyS", STRAFE_LEFT "ArrowLeft", STRAFE_RIGHT "ArrowRight", UP "Space", DOWN "ControlLeft", BOOST "ShiftLeft", INTERACT "KeyF", GEAR "KeyG", FLIGHT_ASSIST "KeyV", BASE_MENU "KeyB", MISSILE "KeyR", MINIMAP "KeyM", PAUSE "Escape", MISSILE_BUTTON "Mouse2", FIRE_BUTTON "Mouse0". buildBindings() (game/src/core/input_setup.js) : forme de la table inchangée (action → string[]), seule la valeur source Cfg.Keys change ; le commentaire d'en-tête est réécrit pour décrire ZQSD (étiquettes AZERTY) au lieu de « AZERTY = QWERTY ».

## Comportement attendu
1. Joueur AZERTY : touche étiquetée Z → thrust_forward, étiquetée S → thrust_back, étiquetée Q → yaw_left, étiquetée D → yaw_right (ZQSD), étiquetée A → roll_left, étiquetée E → roll_right.
2. Table buildBindings() après changement : thrust_forward ["KeyW"], thrust_back ["KeyS"], yaw_left ["KeyA"], yaw_right ["KeyD"], roll_left ["KeyQ"], roll_right ["KeyE"], strafe_left ["ArrowLeft"], lift_up ["Space"], boost ["ShiftLeft"], missile ["KeyR", "Mouse2"], fire ["Mouse0"].
3. Idempotence conservée : buildBindings() appelé deux fois → deepEqual.
4. Cas limite : clavier QWERTY — mêmes codes physiques (A/D = lacet, Q/E = roulis) : compromis assumé (joueur AZERTY), documenté dans le commentaire Cfg.Keys.
5. Cas limite : Cfg.Keys reste gelé (Object.freeze) ; aucune autre clé modifiée.

## Contraintes
- Deux fichiers de code (cfg.js, input_setup.js) + un fichier de test (contrats.test.js) : aucun autre fichier.
- Le test existant « liaisons d'entrées : codes physiques de la conception § 02 » est MIS À JOUR dans contrats.test.js (assertions roll_left/yaw_left actuelles devenues fausses) ; les autres assertions du fichier inchangées.
- Commentaires : Cfg.Keys et l'en-tête de input_setup.js mentionnent « ZQSD » et les étiquettes AZERTY.
- Pas de logique nouvelle : seule la table de liaisons change.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] contrats.test.js vert avec : yaw_left ["KeyA"], yaw_right ["KeyD"], roll_left ["KeyQ"], roll_right ["KeyE"], thrust_forward ["KeyW"], missile ["KeyR", "Mouse2"], fire ["Mouse0"].
- [ ] grep « ZQSD » dans game/src/core/cfg.js et game/src/core/input_setup.js ≥ 1 occurrence chacun.
- [ ] Diff git limité aux 4 valeurs Cfg.Keys + commentaires + test : aucune autre clé de Cfg.Keys touchée.

## Tests attendus
- liaisons ZQSD : yaw_left KeyA, yaw_right KeyD, roll_left KeyQ, roll_right KeyE (test existant mis à jour).
- liaisons conservées : thrust_forward KeyW, thrust_back KeyS, lift_up Space, boost ShiftLeft, missile KeyR+Mouse2, fire Mouse0.
- buildBindings idempotent : deepEqual(premier, second) ; Cfg.Keys gelé (Object.isFrozen).

## Pièces jointes
- game/src/core/cfg.js
- game/tests/unit/contrats.test.js

## Journal
- 17/12/2026 20:23 · pilote · ticket créé
- 17/12/2026 20:23 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 20:23 · ouvrier · rapport : Schéma clavier ZQSD aligné sur les étiquettes AZERTY : dans Cfg.Keys, YAW_LEFT passe à "KeyA" (étiquette Q), YAW_RIGHT à "KeyD", ROLL_LEFT à "KeyQ" (étiquette A), ROLL_RIGHT à "KeyE" ; toutes les autres clés inchangées. Le commentaire du bloc Keys documente ZQSD, le compromis clavier QWERTY et l'étiquette de chaque clé modifiée ; l'en-tête de input_setup.js est réécrit pour décrire le schéma ZQSD (étiquettes AZERTY ↔ codes physiques) au lieu de « AZERTY = QWERTY ». Le test « liaisons d'entrées » de contrats.test.js est mis à jour (yaw_left KeyA, yaw_right KeyD, roll_left KeyQ, roll_r
- 17/12/2026 20:23 · usine · statut en_cours → verification
- 17/12/2026 20:23 · usine · statut verification → revue
- 17/12/2026 20:23 · usine · statut revue → termine : fusionné (T-0041#1)
- 17/12/2026 21:16 · pilote · Remplacé par T-0043 : la conception (docs/conception/02-gameplay.md ligne 33 : « Q/D roulis ; A/E lacet clavier ») tranche le schéma clavier, et les retours humains #2/#3 (« lasset avec a et e et roulie avec q et d », « je veux le roulie avec q et d ») confirment ce schéma sur étiquettes AZERTY. La table fusionnée ici (lacet étiquettes Q/D, roulis A/E) inversait le schéma conception : T-0043 rétablit yaw KeyQ/KeyE et roll KeyA/KeyD (étiquettes A/E et Q/D). Leçon : ne pas ré-ancrer un schéma d'entrées sur un retour humain isolé quand la conception tranchera plus tard ; vérifier docs/conception

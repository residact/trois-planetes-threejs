---
id: T-0007
title: "ShipInput : manche virtuel souris, axes clavier, poll (S2 § 1)"
status: termine
type: contrat
priority: 1
milestone: M1
labels: []
depends: []
files:
  - game/src/core/ship_input.js
  - game/tests/unit/ship_input.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:26:57Z
updated: 2026-12-17T15:32:17Z
---

## Contexte
Jalon M1. Le fichier game/src/core/ship_input.js existe déjà en stub typé (ne change aucune signature). Il transforme les actions du gabarit (src/core/actions.js, actions nommées, jamais de touche lue directement) + la souris en ShipControls. Spécification : docs/reference/trois-planetes/specs/S2-vol-physique.md § 1 (table des commandes, algorithme poll, critères 1.6). Valeurs : Cfg.Ship.MOUSE_SENSITIVITY 0,004 rad/px, Cfg.Ship.MOUSE_RECENTER 0,8/s. Skills utiles : three-js, tests-node.

## Contrats
Signatures existantes dans le stub (à conserver) : class ShipInput { constructor(actions:ActionsLike) ; stick:THREE.Vector2 (−1..1 par axe, y > 0 = bas de l'écran) ; feedMouseMove(dx:number,dy:number)→void ; poll(dt:number)→ShipControls ; pressed(action:string)→boolean ; isDown(action:string)→boolean ; setCaptured(captured:boolean)→void ; isCaptured()→boolean ; releaseAll()→void }. ActionsLike : { isDown, justPressed, justReleased, axis(negative,positive), releaseAll }.
Actions du gabarit (src/core/input_setup.js, ALL, 19) : thrust_forward, thrust_back, yaw_left, yaw_right, roll_left, roll_right, strafe_left, strafe_right, lift_up, lift_down, boost, interact, missile, fire, gear, flight_assist, base_menu, minimap, pause.

## Comportement attendu
1. feedMouseMove(dx, dy) : cumule les deltas de souris (pas de calcul dans feedMouseMove).
2. poll(dt), si captured : stick.x += deltaCumuléX × 0,004, stick.y += deltaCumuléY × 0,004, chaque axe borné ±1 ; puis décroissance stick ×= exp(−0,8 × dt) ; deltas remis à zéro. Exemple : +100 px sur x en un poll → stick.x = 0,4 avant décroissance.
3. Sans capture : stick = (0,0) et deltas purgés.
4. Axes clavier : thrust = isDown(thrust_forward) − isDown(thrust_back) (W+S → 0) ; strafe = strafe_right − strafe_left ; lift = lift_up − lift_down ; roll = roll_right − roll_left.
5. yaw = clamp(stick.x + isDown(yaw_right) − isDown(yaw_left), −1, 1) ; pitch = −stick.y, avec stick.y === 0 → 0 (pas −0).
6. fire = isDown(fire) ET captured. missile = front montant de l'action missile (KeyR ou clic droit) pendant le pas.
7. poll renvoie TOUJOURS la même instance _controls (aucune allocation par frame) et purge les fronts montants consommés ; pressed(action) reste vrai une seule fois par appui jusqu'au prochain poll().
8. releaseAll() : touches, fronts, deltas cumulés et stick à zéro. setCaptured(false) : manche et deltas à zéro.

## Contraintes
- Aucune lecture directe de KeyboardEvent / DOM : tout passe par ActionsLike (testable avec actions.feed).
- Aucune allocation par frame : poll renvoie l'instance existante ; temporaires au niveau module si besoin.
- Touche jamais lue : seulement des actions du gabarit ; codes physiques via Cfg.Keys (déjà câblés par input_setup.js).
- Fichier ≤ 300 lignes ; commentaires en français.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] game/tests/unit/ship_input.test.js vert : W → thrust 1 ; W+S → 0 ; D → roll 1, A → −1 ; E/Q → yaw ±1 ; flèches → strafe ; +100 px → 0 < stick.x ≤ 1 ; sans mouvement, stick décroît à chaque poll ; non verrouillé → yaw = pitch = 0 et fire faux ; pressed une seule fois ; poll renvoie le même objet ; releaseAll → tout à 0.
- [ ] Les signatures du stub sont conservées.

## Tests attendus
- ship_input.test.js : W → thrust = 1 ; W+S → thrust = 0.
- ship_input.test.js : D → roll = 1, A → roll = −1 ; E → yaw > 0, Q → yaw < 0.
- ship_input.test.js : feedMouseMove(100, 0) puis poll → 0 < stick.x ≤ 1 ; deux polls sans mouvement → stick.x décroît (× exp(−0,8×dt)).
- ship_input.test.js : sans capture, stick = 0, yaw = pitch = 0, fire faux.
- ship_input.test.js : pressed(gear) vrai une fois puis faux au poll suivant ; releaseAll() remet tout à zéro.
- ship_input.test.js : poll() renvoie la même instance à deux appels.

## Pièces jointes
- docs/reference/trois-planetes/specs/S2-vol-physique.md § 1
- game/src/core/actions.js (gabarit)
- game/src/core/input_setup.js (buildBindings, ALL)

## Journal
- 17/12/2026 16:26 · pilote · ticket créé
- 17/12/2026 16:28 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:31 · ouvrier · rapport : Implémentation de ShipInput (game/src/core/ship_input.js) : manche virtuel souris alimenté par feedMouseMove (deltas cumulés, intégration × Cfg.Ship.MOUSE_SENSITIVITY bornée ±1, décroissance exp(−Cfg.Ship.MOUSE_RECENTER×dt) par poll, purge sans capture), axes clavier via les actions du gabarit (thrust/strafe/lift/roll/yaw/pitch avec protection −0), fire conditionné à la capture, missile en front montant, poll renvoyant toujours la même instance _controls sans allocation par frame. Gestion des fronts montants pour pressed() : un appui consommé par poll() redevient lisible après relâch
- 17/12/2026 16:31 · usine · statut en_cours → verification
- 17/12/2026 16:31 · usine · statut verification → revue
- 17/12/2026 16:32 · usine · statut revue → termine : fusionné (T-0007#1)

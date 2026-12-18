---
id: T-0078
title: "ship_animations : freinage → yaw π (jets vers l'avant) + scénario capture j2_brake"
status: en_cours
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0077
files:
  - game/src/entities/ship_animations.js
  - game/tests/unit/ship_animations.test.js
  - game/scenarios/j2_brake.json
parent: null
thinking: null
captures:
  - game/scenarios/j2_brake.json
attempts: 1
assignee: ouvrier
created: 2026-12-18T13:51:56Z
updated: 2026-12-18T13:58:16Z
---

## Contexte
Retour humain avec capture + vidéo pilote : pendant le freinage (thrust_back) les jets plasma chasseur-v2 pointent vers le BAS (mesure : hold thrust_back en headless, jets en cônes vers le bas) alors que l'humain veut « les propulseurs vers l'avant ». Cause : computeShipAnim cible yaw = +GIMBAL_MAX (π/2) pour f < −0.05, or sur le rig réel yaw +π/2 = jet BAS ; yaw +π = jet AVANT (demi-tour dans le plan vertical). Le contrat T-0077 ajoute Cfg.Ship.ANIM.GIMBAL_BRAKE_YAW = Math.PI. Un scénario capture dédié prouve le rendu (réserve relecteurs T-0070 : une image figée de j2_plasma ne montre pas le freinage). Skill utile : tests-node.

## Contrats
game/src/entities/ship_animations.js : dans computeShipAnim, la cible yaw pour f < −0.05 devient Cfg.Ship.ANIM.GIMBAL_BRAKE_YAW (π) au lieu de +Cfg.Ship.ANIM.GIMBAL_MAX ; le pitch (l = ±1 → ±GIMBAL_MAX) et le repos (f ≥ −0.05 → 0) sont inchangés ; le commentaire d'en-tête (l.45) est corrigé : « cible yaw = f < −0.05 ? +GIMBAL_BRAKE_YAW (π, jet avant) : 0 ». Module PUR conservé (aucun import three, aucune allocation). game/tests/unit/ship_animations.test.js : le test de cible yaw freine asserte maintenant +Math.PI (≈ 3.141592653589793) au lieu de +1.5708 ; le test de lissage yaw (f = −1 depuis 0, dt) asserte la progression vers π (ex. dt 0.5 → 1.5 × ... recalculé : GIMBAL_RATE 3 × dt 0.5 = 1.5, puis π au pas suivant) ; aucun autre test modifié. game/scenarios/j2_brake.json : étapes EXACTES — {"wait_frames": 5}, {"call": "open_testbed"}, {"wait_until": "testbed_ready", "equals": true, "timeout": 30}, {"call": "hold", "args": ["thrust_back", 3]}, {"wait_frames": 5}, {"screenshot": "j2_brake"}.

## Comportement attendu
1. f = −1 (thrust_back maintenu) : cible yaw = π → après lissage (GIMBAL_RATE 3 rad/s × dt) les jets des propulseurs-1/2 regardent VERS L'AVANT (demi-tour) : sur j2_brake.png (caméra arrière) les cônes de plasma pointent vers la caméra / vers l'avant de la coque, PAS vers le bas.
2. f = +1 (accélération) : yaw 0 inchangé (jet arrière).
3. l = ±1 : pitch ±π/2 inchangé (jet bas / haut).
4. Cas limite : dt ≤ 0 → pas de changement ; seuil f < −0.05 conservé ; out réutilisé.
5. Régression : les 15 tests existants restent verts hormis les deux assertions yaw mises à jour ; headless j2_brake.json code 0 ; j2_plasma.json et j2_rig_anim.json inchangés, code 0.

## Contraintes
- Trois fichiers uniquement : ship_animations.js, ship_animations.test.js, game/scenarios/j2_brake.json.
- NE PAS toucher game/src/core/cfg.js (T-0077) ni ship_rig.js (le rig applique déjà gimbalYaw sur .rotation.y).
- Chaque fichier ≤ 300 lignes ; module PUR (aucun import three, aucune allocation par appel).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/ship_animations.test.js vert (15 tests, cible yaw freinage === Math.PI).
- [ ] grep « GIMBAL_BRAKE_YAW » ≥ 1 dans ship_animations.js ; grep « 1.5708 » ou « GIMBAL_MAX » vide dans la ligne de cible yaw freinage.
- [ ] Headless game/scenarios/j2_brake.json code 0 ; relecteur visuel : jets vers l'avant sur j2_brake.png (contraire au bas observé avant correctif).

## Tests attendus
- node --test game/tests/unit/ship_animations.test.js : 15 tests verts, yaw freinage = π asserté (cible + lissage vers π).
- Régression : headless game/scenarios/j2_plasma.json et game/scenarios/j2_rig_anim.json code 0 ; headless game/scenarios/j2_brake.json code 0 avec screenshot j2_brake.png.

## Pièces jointes
- game/src/entities/ship_animations.js
- game/tests/unit/ship_animations.test.js
- game/scenarios/j2_brake.json

## Journal
- 18/12/2026 14:51 · pilote · ticket créé
- 18/12/2026 14:58 · usine · statut pret → en_cours : tentative 1/3

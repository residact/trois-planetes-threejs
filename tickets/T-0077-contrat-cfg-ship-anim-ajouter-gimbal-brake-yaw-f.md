---
id: T-0077
title: "Contrat Cfg.Ship.ANIM : ajouter GIMBAL_BRAKE_YAW = π (freinage → jets vers l'avant)"
status: termine
type: contrat
priority: 2
milestone: M1
labels: []
depends: []
files:
  - game/src/core/cfg.js
  - game/tests/unit/cfg.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T13:51:09Z
updated: 2026-12-18T13:58:16Z
---

## Contexte
Retour humain sur la fiche M1 avec capture : « quant je fraine je veux les propulseur vers l'avent ». Vidéo de vérification pilote (hold thrust_back) : les jets plasma pointent VERS LE BAS pendant le freinage — l'ancien mapping (yaw = +GIMBAL_MAX = π/2) produit un débattement vers le BAS sur le rig chasseur-v2 (orientation réelle des nœuds propulseur-1/2 du glTF), pas vers l'avant comme le commentaire cfg.js:536 le prétend. Empiriquement : yaw 0 = jet arrière (repos), yaw +π/2 = jet bas, donc yaw +π = jet avant (demi-tour dans le plan vertical). Il faut une clé de configuration dédiée (règle : valeurs dans cfg.js, jamais en dur). Skill utile : architecture-jeu.

## Contrats
game/src/core/cfg.js : Cfg.Ship.ANIM gagne la clé GIMBAL_BRAKE_YAW: number = Math.PI (≈ 3.141592653589793), avec commentaire : « freinage (thrust_back) : les jets débatent de π vers l'AVANT (demi-tour dans le plan vertical ; yaw +π/2 donnerait le BAS sur le rig réel) ». Le commentaire d'en-tête de Cfg.Ship.ANIM (l.536-537) est corrigé : « freiner → jet avant (+GIMBAL_BRAKE_YAW = π) ; monter / stationnaire → jet bas (+GIMBAL_MAX) ; descendre → jet haut (−GIMBAL_MAX) ». Aucune autre clé modifiée ; GIMBAL_MAX reste π/2 (pitch). game/tests/unit/cfg.test.js : le test des clés Cfg.Ship.ANIM inclut GIMBAL_BRAKE_YAW avec valeur === Math.PI ; aucune autre assertion modifiée.

## Comportement attendu
1. Cfg.Ship.ANIM.GIMBAL_BRAKE_YAW === Math.PI (3.141592653589793).
2. Cas limite : valeur > GIMBAL_MAX (π/2) — assumé : le freinage débat le double du débattement pitch.
3. Régression : les 11 autres clés ANIM inchangées (CLIP_* 4 chaînes, T_OFF 0, T_NORMAL 0.5, T_BOOST 1, GEAR_DOWN 0, GEAR_UP 1, GIMBAL_MAX π/2, GIMBAL_RATE 3, FLOAT_SPEED 1).
4. cfg.test.js et contrats.test.js verts.

## Contraintes
- Deux fichiers uniquement : game/src/core/cfg.js et game/tests/unit/cfg.test.js.
- NE PAS toucher game/src/entities/ (le câblage du nouveau valeur arrive dans le ticket code suivant).
- Chaque fichier ≤ 300 lignes.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/cfg.test.js vert avec la clé GIMBAL_BRAKE_YAW === Math.PI.
- [ ] grep « GIMBAL_BRAKE_YAW » ≥ 1 dans cfg.js ; commentaire l.536-537 corrigé (« freiner → jet avant (+GIMBAL_BRAKE_YAW = π) »).

## Tests attendus
- node --test game/tests/unit/cfg.test.js : vert, clé GIMBAL_BRAKE_YAW === Math.PI assertée.
- Régression : node --test complet vert (aucun autre compte modifié).

## Pièces jointes
- game/src/core/cfg.js
- game/tests/unit/cfg.test.js

## Journal
- 18/12/2026 14:51 · pilote · ticket créé
- 18/12/2026 14:51 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 14:52 · ouvrier · rapport : Ajout de la clé Cfg.Ship.ANIM.GIMBAL_BRAKE_YAW = Math.PI dans game/src/core/cfg.js, avec le commentaire demandé (freinage → jets vers l'avant, yaw +π/2 donnerait le BAS sur le rig réel) et le typage JSDoc mis à jour. Le commentaire d'en-tête du bloc ANIM (l.536-537) est corrigé : « freiner → jet avant (+GIMBAL_BRAKE_YAW = π) ; monter / stationnaire → jet bas (+GIMBAL_MAX) ; descendre → jet haut (−GIMBAL_MAX) ». Dans game/tests/unit/cfg.test.js, le test ANIM passe à 13 clés et asserte GIMBAL_BRAKE_YAW === Math.PI ; les 12 assertions précédentes sont inchangées. run_check : OK (352 tes
- 18/12/2026 14:52 · usine · statut en_cours → verification
- 18/12/2026 14:52 · usine · statut verification → revue
- 18/12/2026 14:58 · usine · statut revue → termine : fusionné (T-0077#1)

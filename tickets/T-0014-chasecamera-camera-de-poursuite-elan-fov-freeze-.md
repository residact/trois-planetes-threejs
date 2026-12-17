---
id: T-0014
title: "ChaseCamera : caméra de poursuite, élan, FOV, freeze + tests"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0006
files:
  - game/src/entities/chase_camera.js
  - game/tests/unit/chase_camera.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:28:11Z
updated: 2026-12-17T15:37:45Z
---

## Contexte
Jalon M1. Implémenter le stub posé par T-0006. Contrainte historique (05-lecons § 3) : AUCUN ressort de position — seul l'orientation rattrape avec un retard (Cfg.Camera.ROTATION_STIFFNESS 7/s) ; un ressort de position faisait dériver la caméra de dizaines de mètres à 150 m/s. Caméra DERRIÈRE le vaisseau = −Z local (avant +Z). Valeurs Cfg.Camera : FOLLOW_DISTANCE 24, FOLLOW_HEIGHT 6, LOOK_AHEAD 30, LOOK_HEIGHT 2,5, FOV_SPEED_BONUS 10, FOV_BOOST_BONUS 16, FOV_SMOOTHING 4, SURGE_BACK 5, SURGE_BRAKE 9, SURGE_SMOOTHING 3, BRAKE_FOV 8, BOOST_SHAKE 0,1, BRAKE_SHAKE 0,12, SHAKE_FREQUENCY {x:37, y:53}, SHAKE_PHASE_Y 1. Skill utile : three-js, tests-node.

## Contrats
Stub existant (T-0006) : class ChaseCamera { constructor(camera:PerspectiveCamera) (membre surge:number) ; updateView(targetPos:Vector3,targetQuat:Quaternion,dt:number,snap:boolean)→void ; setFeedback(speedRatio:number,boosting:boolean,braking:number)→void ; freeze()→void ; unfreeze()→void ; isFrozen()→boolean }.
Règles (JSDoc du stub) : snap = true (téléportation) → aucun retard, aucun lissage ; setFeedback : speedRatio = |v| / Cfg.Ship.MAX_SPEED_SPACE borné 0..1, non fini → 0 ; élan : recule de SURGE_BACK en boost, avance de SURGE_BRAKE au freinage ; FOV = Cfg.Render.FOV + speedRatio×FOV_SPEED_BONUS + (boosting ? FOV_BOOST_BONUS) − (braking ? BRAKE_FOV), lissé à FOV_SMOOTHING/s ; tremblement (shake·sin(37t), shake·sin(53t+1), 0).

## Comportement attendu
1. updateView : la POSITION suit rigidement la cible — caméra = targetPos + rotation_courante × (0, FOLLOW_HEIGHT, −(FOLLOW_DISTANCE + élan_courant)) ; AUCUN lissage de position (pas de ressort, 05-lecons § 3).
2. Orientation : lissage exponentiel vers targetQuat, facteur 1 − exp(−ROTATION_STIFFNESS × dt) ; snap = true → orientation et position instantly alignées (aucun retard).
3. Regard : la caméra regarde targetPos + avant×LOOK_AHEAD + haut×LOOK_HEIGHT (le vaisseau apparaît sous le centre).
4. setFeedback : boost → élan cible recule (distance + SURGE_BACK 5) ; braking > 0 → avance (distance − SURGE_BRAKE 9, distance ≥ 4) ; lissage SURGE_SMOOTHING 3/s ; membre surge ∈ −1..1.
5. FOV cible : 70 + speedRatio×10 + (boosting ? 16 : 0) − (braking ? 8 : 0), lissé à 4/s ; tremblement BOOST_SHAKE/BRAKE_SHAKE ajouté à la position (amplitude ≤ 0,12 m).
6. freeze() : updateView ne fait rien jusqu'à unfreeze() ; isFrozen() truthful.
7. Cas limites : dt = 0 → aucune modification ; premier updateView après freeze/unfreeze ou snap → pas de saut visible (position recalculée, pas interpolée depuis l'ancien état).

## Contraintes
- Ne change AUCUNE signature du stub.
- AUCUN ressort de position (leçon 05-lecons § 3) : seule l'orientation est lissée.
- Aucune allocation par frame (temporaires au niveau module).
- Fichier ≤ 300 lignes ; commentaires en français.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] chase_camera.test.js vert : snap → caméra exactement derrière (0, 6, −24) ; pas de dérive à 150 m/s sur 600 frames (distance caméra-vaisseau ≤ 40 m) ; retard d'orientation puis convergence < 1° après 2 s ; FOV cible 96 en boost à vitesse max ; freeze/isFrozen.

## Tests attendus
- chase_camera.test.js : snap = true, cible à l'origine quaternion identique → position ≈ (0, 6, −24) ± 0,5.
- chase_camera.test.js : snap = false, première frame identique ; puis rotation cible de 90° autour de Y : après 1 frame (1/60 s) l'orientation a moins de 90° de retard ; après 120 frames l'angle caméra-cible < 1°.
- chase_camera.test.js : cible se déplaçant à 150 m/s pendant 600 frames → |camPos − targetPos| ≤ 40 m (pas de dérive).
- chase_camera.test.js : setFeedback(1, true, 0) puis 120 frames → camera.fov > 90 ; setFeedback(0, false, 1) → fov cible 62 (fov < 70 après lissage).
- chase_camera.test.js : freeze() → updateView ne modifie pas la position ; isFrozen() true puis unfreeze() false.
- chase_camera.test.js : dt = 0 → position inchangée.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/entities/chase_camera.js
- docs/reference/trois-planetes/05-lecons.md § 3
- game/src/core/cfg.js bloc Camera

## Journal
- 17/12/2026 16:28 · pilote · ticket créé
- 17/12/2026 16:35 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:37 · ouvrier · rapport : Implémenté ChaseCamera (game/src/entities/chase_camera.js) en remplaçant le stub T-0006 sans changer aucune signature : position rigide derrière le vaisseau (targetPos + quaternion × (0, FOLLOW_HEIGHT, −(FOLLOW_DISTANCE + élan)), aucun ressort de position — 05-lecons § 3), orientation lissée exponentiellement vers la posture regardant targetPos + avant×LOOK_AHEAD + haut×LOOK_HEIGHT (Matrix4.lookAt + slerp, facteur 1−exp(−7·dt)), snap = téléportation totale. setFeedback gère élan (surge ∈ −1..1, +SURGE_BACK en boost, −SURGE_BRAKE au freinage → distance 15 m ≥ 4), FOV (70 + bonus, liss
- 17/12/2026 16:37 · usine · statut en_cours → verification
- 17/12/2026 16:37 · usine · statut verification → revue
- 17/12/2026 16:37 · usine · statut revue → termine : fusionné (T-0014#1)

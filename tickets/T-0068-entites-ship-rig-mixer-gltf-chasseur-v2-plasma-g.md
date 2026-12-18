---
id: T-0068
title: "Entités ship_rig : mixer glTF chasseur-v2 (plasma, gimbal, train, flottement) + tests"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0067
files:
  - game/src/entities/ship_rig.js
  - game/tests/unit/ship_rig.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T12:02:26Z
updated: 2026-12-18T12:26:06Z
---

## Contexte
Suite du contrat T-0066 (Cfg.Ship.ANIM) et du module pur T-0067 (computeShipAnim → ShipAnimOut). Le rig transforme une scène glTF + ses clips (chasseur-v2 validé atelier A-2 : clips poussee_plasma/flottement/train_atterrissage/pivot_360, nœuds propulseur-1/propulseur-2) en demandes visuelles : plasma (clip paramétré piloté par action.time), gimbal (rotation DES NŒUDS propulseurs, pas le clip pivot_360 = boucle 360° incompatible avec un pointage), train (clip paramétré, course 1,5 s réversible), flottement (clip en boucle, échelle de temps). Les clips ne vivent pas dans la scène (gltf.animations) : ils sont passés en second argument (fournis par Assets.getAnimations, contrat séparé). API three vérifiée : THREE.AnimationMixer, THREE.AnimationAction (time, paused, timeScale, play, setEffectiveTimeScale, loop), THREE.AnimationClip, THREE.NumberKeyframeTrack (tests). Skill utile : three-js, tests-node.

## Contrats
game/src/entities/ship_rig.js : /** Rig d'animation du vaisseau : branche les clips glTF et le gimbal sur les demandes de computeShipAnim (T-0067). @typedef {{root: THREE.Object3D, update: (dt: number, anim: import("./ship_animations.js").ShipAnimOut) => void}} ShipRig */ /** @param {THREE.Object3D | null} gltfScene scène glTF (null → rig inerte, pas de plantage) @param {readonly THREE.AnimationClip[]} animations clips glTF du modèle (tableau gelé, vide si aucun) @returns {ShipRig} */ export function createShipRig(gltfScene, animations). Comportement interne : mixer = new THREE.AnimationMixer(gltfScene) ; pour chaque clip de Cfg.Ship.ANIM (CLIP_PLASMA, CLIP_FLOAT, CLIP_GEAR) présent dans `animations` (recherche par clip.name) : action = mixer.clipAction(clip) ; CLIP_PLASMA : action.paused = true, action.time = plasma × clip.duration (clip 1 s : t = 0.5 → time 0.5) ; CLIP_FLOAT : action.play(), loop THREE.LoopRepeat, action.setEffectiveTimeScale(floatSpeed) ; CLIP_GEAR : action.paused = true, time cible = gear × clip.duration (1.5 s), le time courant se rapproche de la cible à (clip.duration / 1.5) par seconde (course complète 1,5 s) ; clip absent du tableau → action manquante ignorée ; gimbal : nœuds gltfScene.getObjectByName("propulseur-1") et ("propulseur-2") : rotation.x = gimbalPitch, rotation.y = gimbalYaw ; CLIP_PIVOT : JAMAIS joué (réservé) ; update(dt, anim) : mixer.update(dt) puis applications ci-dessus ; dt ≤ 0 → mixer.update ignoré, gimbal inchangé.

## Comportement attendu
1. gltfScene null → rig inerte : update n'élève aucune exception, root = un Group vide nommé « ShipRig » (animations ignorées).
2. Plasma : anim.plasma = 1 et clip.duration = 1 → action.time = 1, action.paused = true ; anim.plasma = 0.5 → time 0.5 ; plasma = 0 → time 0.
3. Flottement : floatSpeed = 1 → getEffectiveTimeScale() = 1 et action en loop ; floatSpeed = 0 → timeScale 0 (gel).
4. Train : gear = 1 (rentré) → time cible 1.5 ; depuis 0 avec dt = 0.5 → time = 0.5 après un pas (rate = duration/1.5 = 1 par s), 1.5 après 3 pas ; gear = 0 → cible 0 (réversible).
5. Gimbal : anim.gimbalPitch = 1.5708 → propulseur-1.rotation.x = 1.5708 et propulseur-2.rotation.x = 1.5708 ; gimbalYaw analogue sur .y ; nœuds absents → aucun plantage.
6. Cas limite : dt ≤ 0 → mixer.update ignoré et gimbal inchangé ; clip absent du tableau animations → ignoré sans exception ; pivot_360 jamais joué (test : aucune action sur le clip CLIP_PIVOT).

## Contraintes
- Deux fichiers : game/src/entities/ship_rig.js, game/tests/unit/ship_rig.test.js.
- Imports three uniquement via "three" ; valeurs via Cfg.Ship.ANIM ; aucune valeur de réglage en dur.
- Aucune allocation par update (ShipAnimOut fourni par l'appelant) ; chaque fichier ≤ 300 lignes.
- Le test crée game/tests/unit/ship_rig.test.js avec une scène factice (THREE.Group + nœuds nommés propulseur-1/2) et des clips construits par THREE.NumberKeyframeTrack (durées 1, 6, 1.5) passés en second argument.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/ship_rig.test.js : vert avec les exemples chiffrés (plasma time = t × duration, train rate duration/1.5, gimbal rotation.x/.y, float timeScale).
- [ ] grep « CLIP_PIVOT » dans ship_rig.js : le clip est référencé mais JAMAIS joué (commentaire « réservé »).
- [ ] Scène null → update sans exception (test dédié).

## Tests attendus
- node --test game/tests/unit/ship_rig.test.js : plasma (t=1 → time 1 paused), float (timeScale 1/0), train (0 → 1.5 à 1/s, réversible), gimbal (rotation.x/.y des deux propulseurs), scène null inerte, dt ≤ 0 ignoré, clip absent ignoré.
- Régression : ship_animations.test.js et cfg.test.js inchangés et verts.

## Pièces jointes
- game/src/entities/ship_rig.js
- game/src/entities/ship_animations.js
- assets_utilisateur/atelier/A-2-chasseur-v2/assemblage.json

## Journal
- 18/12/2026 13:02 · pilote · ticket créé
- 18/12/2026 13:02 · pilote · Signature ajustée par le pilote avant démarrage : createShipRig(gltfScene, animations) — les clips glTF ne vivent pas dans la scène mais dans gltf.animations ; l'intégration (T-007x) les fournira via Assets.getAnimations (contrat séparé). Le rig reste testable avec un tableau de clips factices.
- 18/12/2026 13:04 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 13:11 · ouvrier · rapport : Implémentation de T-0068 : game/src/entities/ship_rig.js exporte createShipRig(gltfScene, animations) conformément au contrat (mixer THREE.AnimationMixer, action par clip de Cfg.Ship.ANIM trouvé par nom, plasma en pause piloté par anim.plasma × duration, flottement en LoopRepeat avec échelle de temps anim.floatSpeed, train en rampe réversible à clip.duration / Cfg.Ship.GEAR.DEPLOY_TIME par seconde, gimbal en rotation.x/.y des nœuds propulseur-1/2, CLIP_PIVOT jamais joué). Scène null → rig inerte avec un Group « ShipRig » ; dt ≤ 0 → tout ignoré. 10 tests unitaires couvrent tous les ex
- 18/12/2026 13:11 · usine · statut en_cours → verification
- 18/12/2026 13:11 · usine · statut verification → revue
- 18/12/2026 13:16 · usine · réserves non bloquantes transmises au pilote (1)
- 18/12/2026 13:16 · usine · statut revue → termine : fusionné (T-0068#1)
- 18/12/2026 13:26 · pilote · Réserve non bloquante des relecteurs traitée : le test « gimbal : nœuds propulseurs absents → aucun plantage » (ship_rig.test.js:141) ne contenait aucun assert (seulement rig.update(...)) — il prouvait le critère via la conversion exception→échec de node:test, mais la grille exige une assertion. Correctif créé : T-0073 (1 fichier, dépend de T-0068) — envelopper l'appel dans assert.doesNotThrow(() => rig.update(0.016, animOut({ gimbalPitch: 1.5708, gimbalYaw: 0.3 }))) ; total de tests inchangé (10) ; logique de production non touchée. T-0068 reste livré tel quel.

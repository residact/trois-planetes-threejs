---
id: T-0066
title: "Contrat Cfg.Ship.ANIM : clips, paramètres et mapping animations chasseur-v2"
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
created: 2026-12-18T12:01:56Z
updated: 2026-12-18T12:02:50Z
---

## Contexte
Directive humaine (post-intégration chasseur-v2, T-0061) : utiliser les animations du .glb validé en fonction du jeu — allumer le plasma à l'accélération, orienter les propulseurs selon l'action du joueur (derrière pour accélérer, devant pour freiner, vers le bas en montée et en vol stationnaire, vers le haut en descente), train d'atterrissage piloté, flottement doux en vol. Mapping RETENU par le pilote (note au journal, à corriger par l'humain si besoin) : (1) clip paramétré poussee_plasma, t = poussée du jeu (0 moteur éteint, 0.5 poussée normale, 1.0 BOOST) ; (2) gimbal (rotation des nœuds propulseurs, PAS le clip pivot_360 qui est une boucle 360° incompatible avec un pointage) orienté OPPOSÉ à la direction de poussée commandée : accélérer → jet arrière (0), freiner → jet avant (+π/2), monter/stationnaire → jet bas (+π/2), descendre → jet haut (−π/2) ; (3) clip paramétré train_atterrissage : 0 = train sorti au sol, 1 = rentré → gearDown ? 0 : 1 ; (4) clip flottement : échelle de temps 1 en vol (ni posé ni mort), 0 sinon ; pivot_360 réservé (non pointé). Les valeurs vont dans cfg (règle 6). Skill utile : architecture-jeu.

## Contrats
game/src/core/cfg.js, sous Cfg.Ship : /** Animations du vaisseau chasseur-v2 (T-0061/T-006x) : clips glTF, paramètres et constantes de gimbal. Mapping documenté en JSDoc. @type {{CLIP_PLASMA: string, CLIP_FLOAT: string, CLIP_GEAR: string, CLIP_PIVOT: string, T_OFF: number, T_NORMAL: number, T_BOOST: number, GEAR_DOWN: number, GEAR_UP: number, GIMBAL_MAX: number, GIMBAL_RATE: number, FLOAT_SPEED: number}} */ ANIM = Object.freeze({ CLIP_PLASMA: "poussee_plasma", CLIP_FLOAT: "flottement", CLIP_GEAR: "train_atterrissage", CLIP_PIVOT: "pivot_360", T_OFF: 0, T_NORMAL: 0.5, T_BOOST: 1, GEAR_DOWN: 0, GEAR_UP: 1, GIMBAL_MAX: Math.PI / 2, GIMBAL_RATE: 3, FLOAT_SPEED: 1 }); JSDoc : tableau du mapping (t = poussée ; jet = −direction de poussée ; gear = gearDown ? 0 : 1 ; flottement = en vol ? 1 : 0 ; pivot_360 réservé).

## Comportement attendu
1. Ajouter ANIM sous Cfg.Ship avec les 12 clés et valeurs ci-dessus (GIMBAL_MAX = π/2 rad ≈ 1,5708 ; GIMBAL_RATE = 3 rad/s ; FLOAT_SPEED = 1).
2. JSDoc au-dessus de ANIM : le tableau du mapping en 6 lignes (plasma t ; gimbal opposé à la poussée avec les 4 cas ; train gearDown ? 0 : 1 ; flottement en vol ; pivot_360 réservé).
3. game/tests/unit/cfg.test.js : nouveau test « Cfg.Ship.ANIM : 12 clés avec valeurs exactes » asserting chaque valeur (noms de clips, 0/0.5/1, 0/1, π/2, 3, 1).
4. Cas limite : Object.freeze → toute mutation est silencieusement ignorée (mode strict) ; ANIM non modifiable par les modules.
5. Aucun autre changement de Cfg ; les tests cfg existants restent verts.

## Contraintes
- Deux fichiers : game/src/core/cfg.js, game/tests/unit/cfg.test.js.
- NE PAS toucher game/src/core/ ailleurs ni les modules ; valeurs uniquement dans cfg (règle 6).
- Chaque fichier ≤ 300 lignes.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/cfg.test.js : vert avec les 12 clés ANIM et leurs valeurs exactes.
- [ ] grep « ANIM » ≥ 1 dans game/src/core/cfg.js ; grep « poussee_plasma » ≥ 1 dans cfg.test.js.

## Tests attendus
- node --test game/tests/unit/cfg.test.js : test ANIM vert (12 clés/valeurs).
- Régression : les autres tests cfg.test.js inchangés et verts.

## Pièces jointes
- game/src/core/cfg.js
- game/tests/unit/cfg.test.js

## Journal
- 18/12/2026 13:01 · pilote · ticket créé
- 18/12/2026 13:01 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 13:02 · ouvrier · rapport : Ajout du contrat Cfg.Ship.ANIM dans game/src/core/cfg.js : objet gelé avec les 12 clés exactes du ticket (CLIP_PLASMA "poussee_plasma", CLIP_FLOAT "flottement", CLIP_GEAR "train_atterrissage", CLIP_PIVOT "pivot_360", T_OFF 0, T_NORMAL 0.5, T_BOOST 1, GEAR_DOWN 0, GEAR_UP 1, GIMBAL_MAX π/2, GIMBAL_RATE 3, FLOAT_SPEED 1), avec le @type JSDoc complet du contrat et le tableau du mapping (plasma paramétré par t ; gimbal opposé à la poussée avec les 4 cas ; gearDown ? 0 : 1 ; flottement en vol ; pivot_360 réservé). Deux nouveaux tests dans game/tests/unit/cfg.test.js : « Cfg.Ship.ANIM : 12
- 18/12/2026 13:02 · usine · statut en_cours → verification
- 18/12/2026 13:02 · usine · statut verification → revue
- 18/12/2026 13:02 · usine · statut revue → termine : fusionné (T-0066#1)

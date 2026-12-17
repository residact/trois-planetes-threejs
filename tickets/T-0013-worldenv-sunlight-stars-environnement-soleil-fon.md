---
id: T-0013
title: "WorldEnv + SunLight + Stars : environnement, soleil, fond d'étoiles + tests"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0005
files:
  - game/src/world/world_env.js
  - game/src/world/sun.js
  - game/src/world/stars.js
  - game/tests/unit/sun_stars.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:28:11Z
updated: 2026-12-17T15:35:40Z
---

## Contexte
Jalon M1. Implémenter les stubs posés par T-0005. WorldEnv (S1 § 1) : fond noir, tone mapping ACES Filmic, ambiante Cfg.Sun.AMBIENT. SunLight (S1 § 10) : DirectionalLight orientée selon la phase ; J1 : phase fixe Cfg.Base.START_SUN_PHASE, le cycle arrive au J3. Stars (S1 § 11.2) : THREE.Points sur la sphère Cfg.StarField.RADIUS 40000, déterministe, VIDE autour du trou noir (Cfg.DeepSky.HOLE_DIR, HOLE_VOID 0,4 rad). Skills utiles : three-js, tests-node.

## Contrats
Stubs existants (T-0005) : class WorldEnv { setup(renderer:WebGLRenderer,scene:Scene)→void } ; class SunLight extends THREE.DirectionalLight { constructor() (super(0xffffff, Cfg.Sun.INTENSITY 3), name \"SunLight\", membres direction:Vector3, phase:number) ; static directionForPhase(sunPhase:number)→Vector3 ; setPhase(value:number)→void } ; class Stars extends THREE.Points { constructor() (PointsMaterial size Cfg.StarField.POINT_SIZE 1,5, name \"Stars\") ; build(count:number,seedValue:number)→void ; starCount()→number ; follow(cameraPos:Vector3)→void ; setOpacity(opacity:number)→void }.
JSDoc de la référence sun.js : θ = TAU × phase ; i = Cfg.Sun.INCLINATION (deg(20)) ; direction = (cos θ, sin θ × sin i, sin θ × cos i) ; phase 0 → (1, 0, 0). setPhase : phase = valeur modulo 1, position = Cfg.Sun.DISTANCE (50000) × direction, target à l'origine (target ajoutée à la lumière au constructeur).

## Comportement attendu
1. WorldEnv.setup : renderer.toneMapping = THREE.ACESFilmicToneMapping ; scene.background = noir (0x000000) ; AmbientLight(0xffffff, Cfg.Sun.AMBIENT 0,15) ajoutée à la scène, name "Ambient".
2. SunLight.directionForPhase(phase) : θ = 2π × phase ; direction = (cos θ, sin θ × sin(20°), sin θ × cos(20°)) ; phase 0 → (1,0,0) ; phase 0,25 → (0, 0,342, 0,940) ; |direction| = 1.
3. SunLight.setPhase(v) : this.phase = v modulo 1 ; direction mise à jour ; this.position = 50000 × direction ; constructeur : this.add(this.target) (target à l'origine).
4. Stars.build(count, seed) : positions sur la sphère de rayon 40000 (distribution uniforme, MathSim.mulberry32(seed)) ; couleurs tirées de Cfg.StarField.TINTS (3 teintes) ± Cfg.StarField.VARIATION 0,12 par canal, bornées 0..1 ; étoiles dans le cône Cfg.DeepSky.HOLE_VOID 0,4 rad autour de HOLE_DIR RETIRÉES.
5. Stars : starCount() = nombre réellement gardé (< count) ; build deux fois même graine → tableaux identiques ; graines différentes → positions différentes.
6. follow(cameraPos) : le centre de la sphère suit la caméra (position.copy). setOpacity(op) : material.opacity = op borné 0..1 ; visible = op > 0,01.
7. Tests sans WebGL : WorldEnv.setup reçoit un faux renderer {toneMapping: 0} (simple objet) ; Stars/SunLight sont des objets three purs (testables en node).

## Contraintes
- Ne change AUCUNE signature des stubs.
- Pas d'import de DOM ; aucune création de WebGLRenderer dans ces fichiers.
- Déterminisme strict pour une même graine (mulberry32).
- Fichiers ≤ 300 lignes ; commentaires en français.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] sun_stars.test.js vert : directionForPhase(0)=(1,0,0), (0,25)≈(0,0,342,0,940), |d|=1 ; setPhase(1,25) → phase 0,25 et position = 50000×direction ; Stars déterministe, starCount < count, aucune étoile dans le cône 0,4 rad de HOLE_DIR ; setOpacity(0) → visible false ; WorldEnv.setup pose ACESFilmic + fond noir + ambiante 0,15 (faux renderer).

## Tests attendus
- sun_stars.test.js : directionForPhase(0) ≈ (1,0,0) ; (0,25) ≈ (0, sin20°, cos20°) ; module = 1 ± 1e-9.
- sun_stars.test.js : setPhase(1,25) → phase ≈ 0,25 ; light.position ≈ 50000 × direction.
- sun_stars.test.js : Stars.build(5000, 1) → starCount() < 5000 ; toute étoile à 40000 ± 1 du centre ; aucune à moins de 0,4 rad de HOLE_DIR.
- sun_stars.test.js : build deux fois avec seed 1 → positions identiques ; seed 2 → au moins une position différente.
- sun_stars.test.js : setOpacity(0) → visible false ; setOpacity(0,5) → material.opacity ≈ 0,5 et visible true.
- sun_stars.test.js : WorldEnv.setup({toneMapping:0}, scene) → toneMapping ACESFilmic, background noir, une AmbientLight d'intensité 0,15.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/world/world_env.js
- docs/reference/trois-planetes/game-contrats-j1/src/world/sun.js
- docs/reference/trois-planetes/game-contrats-j1/src/world/stars.js

## Journal
- 17/12/2026 16:28 · pilote · ticket créé
- 17/12/2026 16:34 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:34 · ouvrier · rapport : Implémentation des stubs T-0005 pour le jalon M1 : WorldEnv.setup règle le tone mapping ACES Filmic, pose le fond noir 0x000000 et ajoute une AmbientLight "Ambient" d'intensité Cfg.Sun.AMBIENT. SunLight ajoute sa target au constructeur ; directionForPhase calcule (cos θ, sin θ × sin i, sin θ × cos i) avec θ = 2π × phase ; setPhase fait phase modulo 1 et place la lumière à Cfg.Sun.DISTANCE × direction. Stars.build génère des étoiles déterministes (MathSim.mulberry32) sur la sphère de rayon Cfg.StarField.RADIUS, teintes Cfg.StarField.TINTS ± VARIATION bornées, en retirant le cône Cfg.D
- 17/12/2026 16:34 · usine · statut en_cours → verification
- 17/12/2026 16:34 · usine · statut verification → revue
- 17/12/2026 16:35 · usine · statut revue → termine : fusionné (T-0013#1)

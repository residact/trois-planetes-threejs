# Choix techniques

## Pile épinglée (dépendances autorisées uniquement)

Three.js **0.187.0 (r187)** `WebGLRenderer` (WebGL 2, ni WebGPU ni TSL), navigateur servi en HTTP local,
**JavaScript ES2023 modules natifs + JSDoc typé** (tsc 5.9 `--checkJs` strict, Node 22), **pas de bundler**
(importmap : `three`, `three/addons/`, `rapier`), ESLint 10 (fichiers ≤ 300 lignes sauf `cfg.js`, 120 colonnes),
`node --test` (tests de sim pure et structure de scène sans GPU), Chromium headless SwiftShader pour les
captures. Physique : **simulation maison pure dans `src/sim/`** (D-02) ; Rapier réservé, non utilisé. Modèles :
sculta → gltfpack → GLTFLoader. GLSL en gabarits de chaîne (`src/**/shaders/*.js`). Audio WebAudio. UI DOM/CSS.

## Architecture (résumé ; détail : docs/reference/trois-planetes/03-architecture-threejs.md)

Couches à dépendances strictes : `core/` (contrats : Cfg gelé, EventMap typé, Ids, types/, ShipInput, Assets,
SaveGame) → `sim/` (LOGIQUE PURE : aucune DOM/scène, seule classe math three autorisée, testée node --test) →
`world/`, `entities/`, `ai/`, `fx/`, `ui/`, `audio/` → modules d'intégration racine (`gameplay.js`, `warfare.js`,
`extras.js`, `bases.js`…) → `main.js` ≤ 300 lignes. `src/sim/` est testé sans navigateur ; les machines à états
(`src/ai/`) enchaînent, les décisions chiffrées restent dans `sim/`.

## Boucle et rendu

`FixedStepper` : pas 1/60 s, 5 pas max par image, anti-spirale ; rendu **interpolé** (lerp position, slerp
orientation avec l'alpha) — aucun tremblement du décor à 350 m/s ; snap après téléportation. Horloge
`THREE.Timer` (pas `Clock`). Ordre du pas : fronts montants d'abord (G, V, B, M, Échap) → poll → pause → mort →
bascules → gameplay → joueur (vol → contact → dégâts) → guerre → extras → univers. Caméra fov 70, near 0,5, far
60000, logarithmicDepthBuffer (les 4 chunks `logdepthbuf_*` dans CHAQUE ShaderMaterial). Scène assemblée en
code (aucun fichier de scène).

## Règles clés

Une seule source de nombres : `Cfg` (aucun nombre magique ; `_DEG` = degrés convertis à l'usage). Aucune
allocation par frame dans les boucles chaudes (pools à capacité fixe : 512 projectiles, 64 impacts, 24
explosions, 12 grosses explosions, 400 bouffées de fumée, 6 missiles ; temporaires au niveau du module).
Événements typés déclarés dans l'EventMap avant émission. Déterminisme : mulberry32 seedé, jamais
`Math.random` (relief, astéroïdes, explosions, IA). Échelles du jeu : km, pas 10⁶ m. Noms obsolètes three
interdits (Geometry, sRGBEncoding, Clock…). `window.__game` + `debugHook` (scénarios JSON, captures).

## Budgets de performance (cible validée : 60 FPS à 1080p sur GPU intégré récent)

Mesurés par `stats()` sur vrai GPU (jamais sous SwiftShader) : 60 FPS à 1080p sur GPU intégré récent ;
< 300 appels de dessin ; ≤ 25 000 triangles par modèle ; objets GPU stables sur 10 s de vol, rien après
dispose ; un pas de CombatSim avec 200 projectiles < 2 ms ; 100 000 appels `heightAt` < 400 ms ; démarrage = un
seul écran de chargement. Terrain : aucun trou à 150–1000 m/s (budget 6 uploads/image, quadtree max
profondeur 6, `Cfg.Lod.MAX_DEPTH` et `MERGE_FACTOR` à régler en J13 avec mesure avant/après). Fenêtre des
scénarios de capture : 1280 × 720 ; c'est aussi la résolution minimale supportée par l'ATH (validée par
l'humain).

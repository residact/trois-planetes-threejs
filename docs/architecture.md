# Architecture de « Trois Planètes » (Three.js r187)

Document de référence : lu par le superviseur et par chaque ouvrier AVANT de coder. Il décrit les couches, les
contrats partagés (`game/src/core/`), la configuration (`Cfg`), les événements, les entrées, la physique, le
rendu, le debug et les conventions. La conception du jeu (chiffres, mécaniques) vit dans `docs/conception/` ;
la transposition technique détaillée du jeu d'origine dans `docs/reference/trois-planetes/` (surtout
`03-architecture-threejs.md`, dont ce document est la version operative du jeu). Le découpage en tickets à
venir : `docs/plan.md`.

## Vue d'ensemble

« Trois Planètes » est un jeu d'action/exploration/économie en 3D dans le navigateur : un vaisseau entre trois
planètes de 1 km de rayon, vol atmosphérique et spatial sans coupure, minage, marché, base défendable, faction
ennemie à économie propre, victoire en détruisant le QG de Kharon (conception § 00, § 01).

Une boucle : `main.js` crée le renderer, la scène et la caméra ; un `FixedStepper` (pas 1/60 s, 5 pas max par
image) fait avancer la simulation ; chaque image rend la scène (rendu interpolé par l'`alpha` du stepper). À
chaque pas de simulation, dans l'ordre : fronts montants d'entrée → pause → mort → bascules → gameplay → joueur
(vol → contact → dégâts) → guerre (IA, tirs, menace) → extras (missiles, astéroïdes) → univers (soleil). Le
HUD (DOM) se remplit à 15 Hz maximum. La scène est construite en code (aucun fichier de scène).

## Couches et dossiers

```
game/src/core/      CONTRATS : cfg.js (Cfg), events.js (EventBus + EventMap), ids.js (enums gelés),
                    types/ (données partagées), ship_input.js, input_setup.js, assets.js, save_game.js
                    + fichiers du gabarit (usine) : loop.js (FixedStepper), actions.js (Actions),
                    debug/debug_hook.js (scénarios, captures — réservé)
game/src/sim/       LOGIQUE PURE : aucune DOM, aucune scène, aucun renderer. Relief, vol, gravité, combat,
                    règles d'IA, économie… Testée avec node --test, sans navigateur.
game/src/world/     Monde : planètes (cube-sphère maison), océan, atmosphère, nuages, ciel lointain, soleil,
                    géante gazeuse, astéroïdes, étoiles
game/src/entities/  Objets du jeu : joueur, caméra de poursuite, ennemis, tourelles, gisements, butin, base
game/src/ai/        Machines à états (chasseur, récolteur, convoi, tourelle) + pilotage partagé (steering).
                    Les règles chiffrées restent dans sim/ (testées).
game/src/fx/        Effets : traits de laser (InstancedMesh), pools d'impacts/explosions, plasma de coque,
                    dôme de bouclier, rayon extracteur, traînées de missiles
game/src/ui/        DOM/CSS en surimpression : ATH, menus, marqueurs, minicarte (canvas 2D), scanner (2ᵉ
                    scène three, viewport/scissor), messages, pause, victoire
game/src/audio/     Synthèse procédurale WebAudio (aucun fichier audio)
game/src/testbed/   Banc d'essai plat (vol, atterrissage, IA, effets hors planète) — jalon M1
game/src/debug/     debug_hook.js (gabarit, réservé) ; debug_commands.js (commandes du jeu) ; world_preview.js
game/src/*.js       Racine : modules d'INTÉGRATION (relient les domaines : gameplay.js, warfare.js,
                    extras.js, bases.js…). main.js (≤ 300 lignes)
game/tests/unit/    node --test : sim pure, contrats, formatteurs purs
game/tests/integration/  node --test : structure des scènes three sans GPU (quand c'est testable)
game/scenarios/     Scénarios JSON joués par debug_hook (captures, checks)
game/assets/        models/ (.glb), materials/ (PNG Material Maker), sculta/ (sources), textures/, effects/
```

### Dépendances autorisées (une flèche = « peut utiliser », jamais l'inverse)

| Couche | Peut utiliser |
|---|---|
| `core/` | `core/` seulement (+ classes mathématiques de three) |
| `sim/` | `core/` (Cfg, Ids, types), `sim/`, classes mathématiques de three (`Vector3`, `Quaternion`…). Rien d'autre : ni DOM, ni scène, ni `renderer`, ni `events` |
| `world/ entities/ fx/ ui/ audio/ ai/` | `core/`, `sim/` et leur propre couche. `ai/` peut utiliser `entities/` |
| Racine `src/*.js` (intégration) | tout |
| `main.js` | seulement les modules d'intégration et `core/` |

Une couche basse ne rappelle jamais une couche haute : elle émet un événement (`events`) ou expose une méthode.
Deux domaines (`ui/` et `entities/`) ne se lisent pas : ils communiquent par `events` ou via un module
d'intégration. Remonter une information = émettre un événement ; descendre un ordre = appeler une méthode
publique typée.

### Modules d'intégration (racine `src/`)

`main.js` reste ≤ 300 lignes ; chaque domaine a un module d'intégration avec une interface uniforme
(`step(dt)`, `updateView(dt)`, `fillHud(d)`, `markers(out)`, `menuOpen()`, `build(parent)` selon le domaine) :

| Module | Rôle |
|---|---|
| `src/world/universe.js` | Soleil, étoiles, ciel lointain, 3 planètes, atmosphères, nuages, géante, astéroïdes : `step(dt)`, `updateView(camPos, time)`, `readyCount()` |
| `src/gameplay.js` | Gisements, minage, soute, menu de base, améliorations, soute vidée à la mort |
| `src/warfare.js` | Combat, ennemis, convois, tourelles, base : `step`, `updateView`, `markers`, `fillHud` |
| `src/extras.js` | Missiles du joueur, minicarte, scanner, astéroïdes et extracteur, rentrée, géante, victoire |
| `src/bases.js` | Construit les deux bases et les cibles de marqueurs : `build(parent)` |
| `src/game_messages.js`, `src/game_audio.js` | Messages du vaisseau ; pont audio ↔ événements : `bind(...)` |
| `src/debug/debug_commands.js` | Enregistre les commandes de debugHook : `registerAll(game)` |

Quand `main.js` approche 300 lignes : nouveau module d'intégration. Jamais gonfler `main.js`.

## Contrats (fichiers de `game/src/core/`)

Écrits par l'architecte (T-0001). Seuls les tickets `contrat` les modifient ensuite (une clé `Cfg` qui manque =
ticket `contrat`, jamais une valeur inventée dans le fichier de l'ouvrier).

| Fichier | Contenu |
|---|---|
| `core/cfg.js` | `Cfg` : TOUTES les valeurs de réglage du jeu, groupées par domaine (tableau ci-dessous). Objets gelés, `Cfg.Bloc.CLE_EN_SNAKE`. Fichier volontairement > 300 lignes (exception documentée dans le fichier). |
| `core/events.js` | `EventBus` (gabarit) + `EventMap` typée du jeu (tableau § Événements) + singleton `events`. |
| `core/ids.js` | Enums gelés (valeurs stables, sérialisées) : `Ids.Planet`, `Ids.Team`, `Ids.Ore`, `Ids.Upgrade`, `Ids.Defense`, `Ids.DamageCause`, `Ids.ContactKind`, `Ids.MessageKind`, `Ids.Structure`, `Ids.MarkerKind`, `Ids.Biome` + `nextEntityId()` / `resetEntityIds()` (le joueur a l'id 1). |
| `core/types/ship_controls.js` | `ShipControls` : thrust, strafe, lift, pitch, yaw, roll (−1..1) ; boost, fire, missile, interact (bool). `copyFrom`, `reset`. |
| `core/types/ship_state.js` | `ShipState` : position, velocity (Vector3), quaternion, angularVelocity (locale), boostRemaining, boostDepleted, gearDown, landed, flightAssist. |
| `core/types/flight_params.js` | `FlightParams` : les 19 paramètres de vol (valeurs par défaut = joueur au niveau moteur 0 ; les 5 champs (*) sont multipliés par le niveau). |
| `core/types/flight_env.js` | `FlightEnv` : planet (−1 = aucune), gravity, airDensity, altitude (Infinity si aucune), gasDensity. |
| `core/types/pod_demand.js` | `PodDemand` : forward, up, roll, main — calculée par la sim, jamais par les touches. |
| `core/ship_input.js` | `ShipInput` : `feedMouseMove(dx, dy)`, `poll(dt) → ShipControls`, `pressed(action)`, `isDown(action)`, `setCaptured`, `releaseAll` + manche virtuel `stick`. STUB : implémenté par le ticket J1-03 du plan. |
| `core/input_setup.js` | `buildBindings()` : table action → codes `KeyboardEvent.code` (depuis `Cfg.Keys`) ; constantes d'actions (`THRUST_FORWARD`, `ALL`, …). Réel, testé. |
| `core/assets.js` | `Assets` : liste `MODELS`, `preloadAll()`, `hasModel()`, `instantiateModel(name) → THREE.Group`. STUB : implémenté par le ticket J1-08. |
| `core/save_game.js` | `SaveGame` : localStorage `trois-planetes/save`, JSON version 1, validation stricte. À créer (stub typé) par le ticket contrat du jalon M6 avant son ticket code. |
| `core/loop.js` | `FixedStepper` (gabarit) : pas fixe, plafond de pas, `{ steps, alpha }`. |
| `core/actions.js` | `Actions` (gabarit) : `isDown`, `justPressed`, `axis`, `feed`, `attach`, `endFrame`. |

Types des jalons suivants (`ContactResult`, `Hittable`, `Projectile`, `ShipCommand`, `AiBody`, `Cargo`,
`EconomyState`, `DefenseState`, `DepositState`, `HudData`, `HudMarker`, `AsteroidState`, `BaseSiteData`…) :
chacun est créé par le ticket `contrat` de son jalon (plan.md), AVANT les tickets qui le lisent.

Règle JSDoc : un champ initialisé depuis `Cfg` porte `@type {number}` (sans lui, tsc infère le littéral gelé et
interdit la réassignation). Les enums sont des objets gelés valeur → nombre (JSON-sécurisable), pas d'enum TS.

## Configuration (`Cfg`, `core/cfg.js`)

Unités : mètres, secondes, radians (degrés convertis par `THREE.MathUtils.degToRad` à la déclaration, suffixe
`deg(...)` dans le fichier). Vecteurs et couleurs en `THREE.Vector3` / `THREE.Color`, immuables par convention.
Les planètes : `Cfg.Planet.PLANETS` est un tableau gelé indexé par `Ids.Planet` ; toute NOUVELLE liste par
planète est un tableau gelé indexé pareillement.

| Groupe | Blocs (valeurs : conception § citée) |
|---|---|
| Moteur | `Sim` (DT 1/60, MAX_STEPS_PER_FRAME 5), `Render` (NEAR 0,5, FAR 60000, FOV 70°, LOGARITHMIC_DEPTH_BUFFER, ANTI_ALIAS, CLEAR_COLOR, MAX_PIXEL_RATIO 2, MAX_DRAW_CALLS 300), `Lod` (cube-sphère : MAX_DEPTH 6, CHUNK_RESOLUTION 33, MAX_UPLOADS_PER_FRAME 6…), `Keys` (codes `KeyboardEvent.code` et `"Mouse0".."Mouse2"`) |
| Monde | `Planet` (RADIUS 1000, ATMOSPHERE_RADIUS 1600, SOI_RADIUS 3000, `PLANETS` : positions, g0, seeds, palettes — § 03), `Terrain` (fBm 5 octaves + crêtes 3, amplitudes 60/150 m, biomes — § 03), `Gravity` (SPACE_MUL 3 — § 02), `Air` (échelle 160 m, plafond 600 m), `Atmosphere`, `Sun` (cycle 1200 s, intensité 3, ambiance 0,15), `StarField` (5000, 40 km), `Clouds` (1220 m, dérive 0,003), `DeepSky`, `GasGiant` (Tempestas : RADIUS 4000, G0 14, influence 12 km), `Asteroids` (`.Belt` 320, `.Field` 110, `.Mining` : seed 9001), `Ocean` (sphère provisoire J1) |
| Vol | `Ship` (poussées 60/25/20, vitesses 80/350, turbo ×4 5 s/8 s, plafond 1500, `.ENGINES`, `.WING_PODS`, `.GEAR`, `.LASER` — § 02), `Landing` (6 m/s, 25°, destruction 10 m/s, eau 20 PV/s, pad 25 m), `Reentry` (sûr 260 m/s, alertes 0,3/0,7), `Camera` (poursuite 24/6 m, raideur 7/s, élan, FOV), `Aim`, `Death` (RESPAWN_DELAY 3 s) |
| Combat | `Combat` (pool 512 projectiles), `PlayerMissiles` (verrou 1,2 s, cône 10°, 1500 m, 60 dégâts, 6 munitions), `Turret`, `Enemy` (`THREAT` seuils 0/400/1000/2000/3500, `.Harvester` 120 PV, `.Fighter` 40 PV, `.Convoy` 2×360 PV — § 02) |
| Économie | `Resources` (fer 10 cr ×60, cristal 25 ×32, plasma 60 ×14), `Mining` (1,5 s, ×0,75/niveau, respawn 180 s), `Extractor` (aspiration 400 m), `Upgrades` (6 pistes × 4 niveaux, prix 100–1600), `Shield` (5/s après 4 s), `Base`, `EnemyBase` (QG 3000 PV), `Defenses` (`.Turret`, `.TurretLevel`, `.MissileBattery`, `.BaseShield`, `.Radar`, `.RepairDrones`, `.Refinery`) |
| Interface | `Hud` (15 Hz, V/S 4/6 m/s), `Messages` (3 s, 4 visibles), `Minimap` (200 px, centre (8000, 3000), 9500 m), `Scanner` (2500 m, 340×190) |
| Outillage | `Spawn` (apparition provisoire J1), `Testbed` (banc d'essai 2 km), `Perf` (lissage des mesures), `World` (PLACEHOLDER du gabarit : cube de départ, remplacé par les tickets du jalon M1) |

Règles :
1. Aucune valeur de réglage en hard ailleurs (les constantes mathématiques 0, 1, 2, `Math.PI`, 0,5 sont permises).
2. Une clé qui manque : ticket `contrat` qui l'ajoute dans `cfg.js` (jamais dans le fichier de l'ouvrier).
3. Seul un ticket `contrat` modifie `cfg.js` ; il n'enlève ni ne renomme une clé existante sans entrée dans
   `DECISIONS.md`.
4. Multiples variantes (types d'ennemis, pistes d'amélioration) : un objet gelé PAR variante (ou un tableau
   gelé indexé par `Ids`), jamais une classe mutable partagée.

## Événements (bus `events`, `EventMap` typée)

Un fait de jeu qui intéresse plus d'un domaine devient un événement ; un événement local reste dans sa classe.
Chaque événement est déclaré dans `EventMap` (`core/events.js`) AVANT d'être émis. Les signaux de la version
d'origine (N paramètres) deviennent des événements à UNE charge utile objet (camelCase). `duration` absente →
`Cfg.Messages.DEFAULT_DURATION`.

| Événement | Charge utile | Émis par | Écouté par |
|---|---|---|---|
| `player_spawned` | `{ position: Vector3 }` | main | caméra, messages, briefing |
| `player_destroyed` | `{ cause: number }` (Ids.DamageCause) | joueur | messages, explosion, missiles, gameplay, audio |
| `player_landed` | `{ planet: number, onPad: boolean }` | joueur | messages, gameplay |
| `player_took_off` | `{ planet: number }` | joueur | gameplay |
| `player_damaged` | `{ amount, hp, cause }` | joueur | messages, audio, ATH |
| `entity_destroyed` | `{ id, team: number, position: Vector3 }` | entités | combat (butin), stats, victoire |
| `credits_changed` | `{ credits }` | économie | sauvegarde |
| `upgrade_bought` | `{ key: number, level }` | menu | vaisseau, base, sauvegarde |
| `defense_bought` | `{ key: number, level }` | menu | base, sauvegarde |
| `base_repaired` | `{ hp, cost }` | base | sauvegarde |
| `base_attacked` | `{ kind: number }` (Ids.Structure) | base | ATH, messages |
| `threat_changed` | `{ level }` | économie ennemie | ATH, messages |
| `raid_warning` | `{ eta }` | raids | messages, audio |
| `raid_started` | `{ size }` | raids | messages, audio |
| `message` | `{ text, kind: number, duration }` | tous | file des messages |
| `missile_fired` | `{ targetId, ammo }` | missiles du joueur | audio, réticule |
| `victory` | `{ time }` | warfare | écran de victoire |

`cargo_changed` arrive avec le contrat du jalon M3 (type `Cargo` pas encore créé). `missile:locked` de l'origine
n'est pas recréé (jamais émis).

## Entrées (`core/actions.js` + `core/input_setup.js` + `Cfg.Keys`)

Le jeu ne lit JAMAIS une touche : il lit une action. Les touches sont des codes PHYSIQUES
(`KeyboardEvent.code`, AZERTY = QWERTY) ; la souris par boutons `"Mouse0".."Mouse2"` et par `feedMouseMove`
(pointer lock, manche virtuel, sensibilité FIXE `Cfg.Ship.MOUSE_SENSITIVITY` 0,004/px, recentrage 0,8/s).
Les scénarios et les tests pilotent avec `actions.feed(action, pressed)`, comme une vraie touche
(`debugHook.setActionSink`).

| Action | Touche physique (QWERTY / AZERTY) |
|---|---|
| `thrust_forward` / `thrust_back` | KeyW (Z) / KeyS |
| `yaw_left` / `yaw_right` | KeyQ (A) / KeyE |
| `roll_left` / `roll_right` | KeyA (Q) / KeyD |
| `strafe_left` / `strafe_right` | ArrowLeft / ArrowRight |
| `lift_up` / `lift_down` | Space / ControlLeft (Ctrl gauche) |
| `boost` | ShiftLeft (Maj gauche) |
| `interact` (F maintenu : miner) | KeyF |
| `gear` (G), `flight_assist` (V), `base_menu` (B), `minimap` (M), `pause` (Échap) | KeyG, KeyV, KeyB, KeyM, Escape |
| `missile` | KeyR ET clic droit (Mouse2) |
| `fire` (laser, maintenu) | clic gauche (Mouse0) |

Piège historique (conservé) : les fronts montants (`gear`, `flight_assist`, `base_menu`, `pause`, `minimap`)
se lisent AVANT `poll()` et avant le vidage des entrées (`actions.endFrame()` en fin de pas), sinon la touche
est perdue (bug d'origine « G ne marchait pas »). Perte du focus ou du pointer lock = pause.

## Physique : simulation pure, pas de corps rigides (choix de l'architecte, repris de la conception § 09, D-02)

Le jeu N'A PAS besoin de Rapier : `ShipState` porte position, vitesse, orientation et **la sim intègre la
position** (`position += velocity × dt`) ; le contact sol/eau est calculé par la sim (`LandingSim` + relief pur :
hauteur et normale fournies par l'appelant) — c'est l'autorité, testable sans scène. Ennemis, missiles,
projectiles : sphères et relief pur, posés sur des `Object3D` déplacés au pas. La gravité est sommée sur les 3
planètes (`GravitySim`). Rapier reste dans l'importmap, RÉSERVÉ (empilements, joints, raycasts éventuels) ;
aucun ticket du plan ne l'utilise. Le buffer logarithmique (near 0,5 / far 60000) évite le scintillement de
profondeur ; les 4 chunks `logdepthbuf_*` doivent être dans CHAQUE ShaderMaterial.

## Scènes et rendu

Scène assemblée en code (aucun fichier de scène). `main.js` crée renderer/scène/caméra ; chaque module
d'intégration crée ses groupes dans son constructeur/`build`. Arène (noms EXACTS, détail :
`docs/reference/trois-planetes/03-architecture-threejs.md` § 2) : `AmbientLight`, `SunLight`,
`Universe` (`Stars`, `Planet_A/B/C` → `Terrain` + `Ocean`, `GasGiant`, `Asteroids`), `Bases`, `Player`,
`Camera` (perspective fov 70, near 0,5, far 60000, `logarithmicDepthBuffer`), groupes `Gameplay`, `Warfare`,
`Extras`, `Fx`, et l'ATH en surimpression DOM (`div#hud`). Ordre de tri (renderOrder) : ciel lointain −100 →
atmosphère 0 → océan 1 → nuages et brume 5 → vaisseau et effets 10. Tone mapping ACES Filmic, fond noir,
pixel ratio ≤ 2. Rendu INTERPOLÉ entre deux pas (lerp position, slerp orientation avec l'`alpha` ; snap après
téléportation). Tout `BufferGeometry`/`Material`/`Texture` créé est `dispose()` à la fin (le smoke test vérifie
qu'il ne reste rien). Pools à capacité fixe (512 projectiles, 64 impacts, 24 explosions, 12 grosses
explosions…) : aucune allocation par frame dans les boucles chaudes.

## Debug et scénarios

`debugHook` (gabarit, `core`/`debug`, réservé) joue un scénario JSON passé dans l'URL
(`?scenario=/scenarios/<nom>.json`), capture, et exécute `expect`/`wait_until` via `registerCommand(nom, fn)`
(enregistrées par `src/debug/debug_commands.js`, `registerAll(game)`). Commandes prévues par la conception
(snake_case, noms de clés JSON ; détail : référence 03 § 8) : `teleport`, `set_sun_phase`, `set_speed`,
`look_dir`, `goto_deposit`, `goto_asteroid`, `goto_gas_giant`, `goto_enemy_base`, `goto_player_base`,
`face_nearest_enemy`, `force_fire`, `start_raid`, `damage_enemy_hq`, `spawn_convoy`, `goto_convoy`,
`give_credits`, `drop_loot`, `open_testbed`, `terrain_ready`, `stats`, `player_alive`, `player_hp`,
`player_speed`, `player_landed`, `heat`, `cargo_total`, `credits`, `threat`, `last_message`, `enemies`,
`turrets`, `player_base`, `missiles`, `convoy`, `asteroid`, `open_preview`, `preview_view`, `preview_ready`.
Chaque jalon ajoute les commandes nécessaires à ses scénarios (ticket `integration`, listées par un ticket
`contrat`). Scénario de démarrage : `scenarios/smoke.json` (`ping` → `pong`, `frame_count`).

## Conventions propres au jeu

- Fichiers `snake_case.js` ; classes `PascalCase` = nom du fichier (`flight_sim.js` → `FlightSim`) ; fonctions
  et variables `camelCase` ; constantes `UPPER_SNAKE_CASE` ; 2 espaces, point-virgule, guillemets doubles.
- Suffixes de rôle : `*State` (données), `*Config` (réglages multi-variantes), `*Sim` (logique pure),
  `*View`/`*Hud`/`*Body` (rendu), module d'intégration sans suffixe. Commandes de debug et scénarios :
  snake_case. Pas de nom nu (`Ship`, `Planet`) : réservé aux blocs de `Cfg`.
- Repère du jeu = glTF : **+Z avant (nez), +Y haut, −X droite** ; mètres, secondes, radians dans le code
  (degrés seulement dans `Cfg`). Vitesse angulaire locale : x = tangage, y = lacet, z = roulis ;
  `strafe > 0` = droite = −X local ; poussée avant = +Z local.
- Déterminisme : RNG mulberry32 semé injecté (`sim/noise.js`), JAMAIS `Math.random` (relief, astéroïdes,
  explosions, IA). Seeds : Terra 1337, Kharon 6661, Mineria 4242, astéroïdes 9001.
- Échelles du jeu : km (le système fait < 25 km de large), pas 10⁶ m.
- Une seule source de nombres : `Cfg`. Un fichier ≤ 300 lignes (sauf `cfg.js`, exception documentée).
- Un pas de simulation = un contrat d'ordre (§ Vue d'ensemble) ; le changer = entrée dans `DECISIONS.md`.
- Commentaire en français, une ligne par idée ; pas de commentaire qui paraphrase le code.

## Décisions « (choix de l'architecte) »

1. **`Cfg` complet posé d'emblée** (1001 lignes, repris de `docs/reference/trois-planetes/game-contrats-j1/`,
   validé par l'humain) : tous les blocs des jalons M1 → M6 existent dès T-0001 ; les tickets `contrat` ultérieurs
   n'ajoutent que des clés manquantes. Le fichier porte `/* eslint-disable max-lines */` (le seuil de 300 lignes
   visait les fichiers de logique, pas la table de valeurs).
2. **`Render.ANTI_ALIAS`, `Render.CLEAR_COLOR`, bloc `Perf`, bloc `World`** ajoutés au `Cfg` de référence : le
   premier pour le démarrage du gabarit (antialias, fond noir de la conception § 05), le second pour les mesures
   du smoke test, le troisième pour le cube de remplacement (monde provisoire jusqu'au jalon M1).
3. **`game/node_modules` → lien vers `.tooling/node_modules`** : permet à `node --test` de résoudre le module
   `three` (classes mathématiques pures) quand `src/core/` et `src/sim/` l'importent. Le navigateur, lui, passe
   par l'importmap de `index.html` — le lien ne sert qu'aux tests.
4. **`events.js` conserve le bus du gabarit** (API identique : `on`/`off`/`emit`/`clear` + singleton) ; seule
   l'`EventMap` change (événements du jeu au lieu du `ping` du gabarit). Le `ping` du smoke passe par une
   commande de debug, pas par le bus.
5. **Pas de musique** (conception § 08, validé) : l'audio procédural porte l'ambiance ; `game/src/audio/` ne
   contient que des sons d'effets.
6. **`src/testbed/`** (banc d'essai plat) est un dossier de first-class citizen créé au jalon M1 (ticket J1-16
   du plan), pas un sous-dossier de `world/`.
7. **Sauvegarde** : `core/save_game.js` sera posé en stub typé par le ticket `contrat` du jalon M6 (J10-01 du
   plan), avant tout ticket qui le lit.

## Skills du projet (`skills/`)

- `skills/ajouter-un-module-sim.md` : recette vérifiée pour ajouter une logique pure dans `src/sim/` + son test
  `node --test` (patron le plus fréquent du jeu : ~30 modules `*Sim`).
- `skills/ajouter-un-ennemi.md` : recette complète pour ajouter un type d'ennemi (Cfg, types, règles pures,
  machine à états, entité, intégration, événements, scénario) — patrons récurrents : chasseur, récolteur,
  convoi, tourelle, et les ennemis de J14.
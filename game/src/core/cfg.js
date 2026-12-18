// Source unique de vérité de toutes les constantes du jeu (traduit de src/config.ts de l'original).
// Réservé à l'architecte : les agents lisent, ne modifient jamais (seul un ticket « contrat » ajoute une clé).
// Unités : mètres, secondes, radians (sauf mention « deg »). Couleurs RGB 0..1.
// Accès : Cfg.Ship.MAX_SPEED_SPACE, Cfg.Ship.ENGINES.FLAME_MAX, etc. (blocs imbriqués en UPPER_SNAKE_CASE).
// Objets gelés ; les THREE.Vector3 / THREE.Color sont immuables par convention (jamais réassignés par le code).
// Façade (contrats T-0081 lot A et T-0082 lot B) : les namespaces Sim…GasGiant vivent dans cfg_core.js,
// Gravity…Camera dans cfg_space.js, Ship…Assist dans cfg_ship.js, Clouds…Extractor dans cfg_game.js ; ils sont
// ré-assemblés ici SANS changer de référence. Le lot C sortira les blocs restants (Resources…, Hud…) dans
// cfg_base/cfg_meta ; la façade refermera alors sous 300 lignes.
/* eslint-disable max-lines */
import * as THREE from "three";
import { Sim, Render, Planet, Terrain, Lod, DeepSky, GasGiant } from "./cfg_core.js";
import { Gravity, Asteroids, Sun, StarField, Ocean, Atmosphere, Reentry, Air, Camera } from "./cfg_space.js";
import { Ship, Landing, Assist } from "./cfg_ship.js";
import { Clouds, Minimap, Scanner, PlayerMissiles, Aim, Extractor } from "./cfg_game.js";

const deg = THREE.MathUtils.degToRad;

// Ré-export des types des modules extraits : les importateurs (sim/relief_raw_sim.js…) lisent
// « import("../core/cfg.js").PlanetConfig » ; l'API publique de cfg.js reste inchangée.
/** @typedef {import("./cfg_core.js").PlanetConfig} PlanetConfig */
/** @typedef {import("./cfg_space.js").GravityPlanetConfig} GravityPlanetConfig */

/** Toutes les valeurs de réglage du jeu, groupées par domaine. Aucune logique, objets gelés. */
export const Cfg = Object.freeze({
  // Nomspaces extraits dans cfg_core.js (mêmes références d'objets congelés).
  Sim,
  Render,
  Planet,
  Terrain,
  Lod,
  DeepSky,
  GasGiant,
  // Nomspaces extraits dans cfg_space.js (mêmes références d'objets congelés).
  Gravity,
  Asteroids,
  Sun,
  StarField,
  Ocean,
  Atmosphere,
  Reentry,
  Air,
  Camera,
  // Nomspaces extraits dans cfg_ship.js (mêmes références d'objets congelés).
  Ship,
  Landing,
  Assist,

  Resources: Object.freeze({
    /** Par type de ressource : prix (crédits/unité), nombre de gisements, quantité par gisement (min, max). */
    TYPES: Object.freeze({
      iron: Object.freeze({ price: 10, deposits: 60, minQty: 10, maxQty: 25 }),
      crystal: Object.freeze({ price: 25, deposits: 32, minQty: 8, maxQty: 18 }),
      plasma: Object.freeze({ price: 60, deposits: 14, minQty: 5, maxQty: 10 }),
    }),
  }),

  Mining: Object.freeze({
    RANGE: 20,
    /** Minage en vol stationnaire (F maintenu) : distance max au gisement (m) et vitesse max (m/s). */
    HOVER_RANGE: 50,
    HOVER_MAX_SPEED: 8,
    /** Durée d'un cycle (s), × DRILL_FACTOR_PER_LEVEL par niveau de foreuse. */
    INTERVAL: 1.5,
    DRILL_FACTOR_PER_LEVEL: 0.75,
    RESPAWN_TIME: 180,
    MAX_SLOPE: deg(15),
    DEPOSIT_SEED: 777,
    LOOT_PICKUP_RANGE: 10,
    /** Planète des gisements, espacement minimal (m), altitude min (m / mer), altitude min du plasma
     * (zones exposées). */
    DEPOSIT_PLANET: "C",
    MIN_SPACING: 60,
    MIN_ALTITUDE: 3,
    PLASMA_MIN_ALTITUDE: 60,
  }),

  Upgrades: Object.freeze({
    /** Par amélioration : valeurs par niveau (0..3) et prix des niveaux 1..3. */
    TRACKS: Object.freeze({
      hull: Object.freeze({ values: Object.freeze([100, 150, 220, 300]), prices: Object.freeze([200, 500, 1200]) }),
      engine: Object.freeze({ values: Object.freeze([1, 1.2, 1.4, 1.6]), prices: Object.freeze([150, 400, 1000]) }),
      cargo: Object.freeze({ values: Object.freeze([10, 20, 35, 50]), prices: Object.freeze([150, 450, 1100]) }),
      weapon: Object.freeze({
        values: Object.freeze([10, 14, 20, 28]),
        fireRateBonus: 0.1,
        prices: Object.freeze([250, 600, 1500]),
      }),
      shield: Object.freeze({ values: Object.freeze([0, 50, 100, 160]), prices: Object.freeze([300, 700, 1600]) }),
      drill: Object.freeze({
        values: Object.freeze([1, 0.75, 0.5625, 0.421875]),
        prices: Object.freeze([100, 300, 800]),
      }),
    }),
  }),

  Shield: Object.freeze({
    /** Régénération (PV/s) après REGEN_DELAY (s) sans dégâts. */
    REGEN_RATE: 5,
    REGEN_DELAY: 4,
  }),

  Base: Object.freeze({
    /** Seed du placement de la base joueur (terrain plat côté jour). */
    PLACEMENT_SEED: 99,
    MAX_PLACEMENT_SLOPE: deg(5),
    MIN_PLACEMENT_ALTITUDE: 10,
    HQ_HP: 1500,
    PAD_HP: 600,
    HANGAR_HP: 800,
    REPAIR_CREDITS_PER_HP: 0.5,
    /** Emplacements fixes en m dans le repère tangent local : x = est, y = nord. */
    SLOTS: Object.freeze({
      hq: Object.freeze({ x: 0, y: 40 }),
      pad: Object.freeze({ x: 0, y: 0 }),
      hangar: Object.freeze({ x: -45, y: 30 }),
      turrets: Object.freeze([
        Object.freeze({ x: 60, y: 0 }),
        Object.freeze({ x: -60, y: 0 }),
        Object.freeze({ x: 40, y: 60 }),
        Object.freeze({ x: -40, y: 60 }),
        Object.freeze({ x: 40, y: -50 }),
        Object.freeze({ x: -40, y: -50 }),
      ]),
      missileBattery: Object.freeze({ x: 70, y: 45 }),
      shieldGenerator: Object.freeze({ x: -25, y: 55 }),
      radar: Object.freeze({ x: 30, y: 75 }),
      refinery: Object.freeze({ x: -70, y: -10 }),
      droneBay: Object.freeze({ x: -55, y: -45 }),
    }),
    STARTING_TURRETS: 2,
    STARTING_CREDITS: 0,
    /** Terrain aplani autour du centre d'une base : rayon plein (m) puis raccord progressif (m). */
    FLATTEN_RADIUS: 100,
    FLATTEN_BLEND: 40,
    /** Recherche du site : candidats testés, phase du soleil au démarrage (matinée),
     * élévation du soleil visée (min, max, rad). */
    SITE_CANDIDATES: 4000,
    START_SUN_PHASE: 0.62,
    START_SUN_ELEVATION: Object.freeze({ min: deg(15), max: deg(50) }),
  }),

  /** Base ennemie (QG sur Kharon) : seed de placement et emplacements (x = est, y = nord) en m. */
  EnemyBase: Object.freeze({
    PLANET: "B",
    PLACEMENT_SEED: 7,
    HQ_HP: 3000,
    SLOTS: Object.freeze({
      hq: Object.freeze({ x: 0, y: 0 }),
      pad: Object.freeze({ x: 0, y: -60 }),
      turrets: Object.freeze([
        Object.freeze({ x: 80, y: 0 }),
        Object.freeze({ x: -80, y: 0 }),
        Object.freeze({ x: 0, y: 80 }),
        Object.freeze({ x: 0, y: -80 }),
        Object.freeze({ x: 57, y: 57 }),
        Object.freeze({ x: -57, y: 57 }),
        Object.freeze({ x: 57, y: -57 }),
        Object.freeze({ x: -57, y: -57 }),
      ]),
    }),
  }),

  /** Défenses achetables de la base. Les tableaux sont indexés par niveau (prices[i] = prix du niveau i + 1). */
  Defenses: Object.freeze({
    Turret: Object.freeze({ PRICE: 400, MAX_SLOTS: 6 }),
    TurretLevel: Object.freeze({ BONUS_PER_LEVEL: 0.25, PRICES: Object.freeze([500, 1200, 2500]) }),
    MissileBattery: Object.freeze({
      PRICES: Object.freeze([900, 1800]),
      RANGE: 1500,
      DAMAGE: 60,
      /** Intervalle entre salves (s), missiles par salve selon le niveau. */
      SALVO_INTERVAL: 6,
      MISSILES_PER_SALVO: Object.freeze([1, 2]),
      MISSILE_SPEED: 220,
      /** Virage max (rad/s). */
      MISSILE_TURN_RATE: 2.5,
      MISSILE_LIFETIME: 10,
      HP: 300,
    }),
    BaseShield: Object.freeze({
      PRICES: Object.freeze([1000, 2200, 4000]),
      /** Capacité (PV) selon le niveau. */
      CAPACITY: Object.freeze([500, 1000, 2000]),
      /** Régénération (PV/s) après REGEN_DELAY (s) sans dégâts. */
      REGEN_RATE: 20,
      REGEN_DELAY: 8,
      RADIUS: 120,
      HP: 300,
    }),
    Radar: Object.freeze({
      PRICES: Object.freeze([600, 1400]),
      /** Préavis des raids (s) et portée de détection (m) selon le niveau. */
      WARNING_TIME: 45,
      ENEMY_RANGE: Object.freeze([2000, 5000]),
      HP: 250,
    }),
    RepairDrones: Object.freeze({
      PRICES: Object.freeze([700, 1500]),
      /** Réparation (PV/s) selon le niveau, active après OUT_OF_COMBAT_DELAY (s) hors combat. */
      RATE: Object.freeze([10, 25]),
      OUT_OF_COMBAT_DELAY: 5,
    }),
    Refinery: Object.freeze({
      PRICES: Object.freeze([800, 2000]),
      /** Bonus de revenu (fraction) selon le niveau. */
      BONUS: Object.freeze([0.15, 0.3]),
      HP: 400,
    }),
  }),

  /** Tourelles (alliées et ennemies). */
  Turret: Object.freeze({
    HP: 200,
    RANGE: 1200,
    /** Vitesse de rotation (rad/s). */
    TURN_RATE: deg(90),
    DAMAGE: 12,
    /** Tirs par seconde. */
    FIRE_RATE: 1.5,
    PROJECTILE_SPEED: 500,
    RESPAWN_TIME: 90,
    /** Tourelles de la base ennemie, rayon de l'anneau (m). */
    ENEMY_COUNT: 8,
    ENEMY_RING_RADIUS: 90,
    /** Pas d'échantillonnage (m) du test de ligne de vue. */
    LOS_SAMPLE_STEP: 20,
  }),

  Enemy: Object.freeze({
    /** Niveaux de menace : atteints quand le joueur a livré `delivered` crédits (cumul).
     * raidInterval (s) = 0 : pas de raid. */
    THREAT: Object.freeze([
      Object.freeze({
        level: 1, delivered: 0, maxFighters: 3, hpMul: 1, turretDmgMul: 1, raidInterval: 0, raidSize: 0,
      }),
      Object.freeze({
        level: 2, delivered: 400, maxFighters: 4, hpMul: 1.1, turretDmgMul: 1.1, raidInterval: 360, raidSize: 3,
      }),
      Object.freeze({
        level: 3, delivered: 1000, maxFighters: 5, hpMul: 1.2, turretDmgMul: 1.2, raidInterval: 300, raidSize: 4,
      }),
      Object.freeze({
        level: 4, delivered: 2000, maxFighters: 6, hpMul: 1.3, turretDmgMul: 1.3, raidInterval: 240, raidSize: 5,
      }),
      Object.freeze({
        level: 5, delivered: 3500, maxFighters: 8, hpMul: 1.4, turretDmgMul: 1.4, raidInterval: 180, raidSize: 6,
      }),
    ]),

    Harvester: Object.freeze({
      HP: 120,
      MAX_SPEED_ATMO: 80,
      MAX_SPEED_SPACE: 155,
      CARGO: 20,
      /** Durée d'un cycle de minage (s). */
      MINE_INTERVAL: 4,
      BASE_COUNT: 2,
      MAX_COUNT: 4,
      RADIUS: 6,
    }),

    Fighter: Object.freeze({
      HP: 40,
      MAX_SPEED_ATMO: 140,
      MAX_SPEED_SPACE: 350,
      /** Poussée (m/s²) et virage max (rad/s). */
      THRUST: 70,
      TURN_RATE: 1.8,
      RADIUS: 3,
      ESCORT_DISTANCE: 60,
      ESCORT_THREAT_RADIUS: 800,
      DETECT_RANGE: 1500,
      ATTACK_RANGE: 600,
      FIRE_CONE: deg(8),
      /** Durée d'une manœuvre d'évitement (s) : min, max. */
      EVADE_MIN: 2,
      EVADE_MAX: 4,
      FLEE_HP_FRACTION: 0.25,
      LOSE_TARGET_TIME: 10,
      MIN_TERRAIN_CLEARANCE: 30,
      LOOT_CREDITS_MIN: 30,
      LOOT_CREDITS_MAX: 60,
      LOOT_CRYSTAL_CHANCE: 0.3,
      LOOT_CRYSTAL_MIN: 1,
      LOOT_CRYSTAL_MAX: 2,

      Laser: Object.freeze({
        DAMAGE: 6,
        FIRE_RATE: 3,
        RANGE: 500,
        /** Dispersion (rad). */
        SPREAD: deg(2),
        PROJECTILE_SPEED: 800,
      }),
    }),

    /** Convois de plasma : cargos lourds escortés, de Mineria (C) vers la base ennemie (B). */
    Convoy: Object.freeze({
      /** Premier départ (s de partie) puis intervalle entre deux convois (s). */
      FIRST_DELAY: 150,
      INTERVAL: 300,
      CARGO_COUNT: 2,
      ESCORTS: 2,
      HP: 360,
      RADIUS: 9,
      /** Échelle du modèle provisoire (récolteur agrandi, en attendant le modèle dédié). */
      MODEL_SCALE: 1.8,
      MAX_SPEED_ATMO: 60,
      MAX_SPEED_SPACE: 120,
      THRUST: 35,
      TURN_RATE: 0.8,
      MIN_TERRAIN_CLEARANCE: 40,
      /** Distance au centre de la planète pendant la croisière (> Planet.ATMOSPHERE_RADIUS). */
      CRUISE_RADIUS: 2000,
      /** Pas angulaire max entre deux points de passage d'un arc autour d'une planète. */
      ARC_STEP: deg(40),
      /** Hauteur (m) au-dessus du pad pour le dernier point de passage. */
      APPROACH_HEIGHT: 60,
      /** Rayon (m) « point de passage atteint ». */
      ARRIVE_RADIUS: 80,
      /** Distance (m) sous laquelle le cargo ralentit à l'approche du dernier point. */
      SLOW_RADIUS: 400,
      /** Écart (m) entre deux cargos au départ (en file). */
      SPACING: 60,
      /** Plasma transporté par cargo : livré (× prix) à l'arrivée, lâché (en conteneurs) si détruit. */
      PLASMA: 15,
      LOOT_CONTAINERS: 3,
      LOOT_CREDITS: 120,
    }),
  }),

  Death: Object.freeze({
    RESPAWN_DELAY: 3,
  }),

  Combat: Object.freeze({
    MAX_PROJECTILES: 512,
    /** Durée de vie d'un projectile = portée / vitesse × PROJECTILE_LIFETIME_MARGIN. */
    PROJECTILE_LIFETIME_MARGIN: 1.1,
  }),

  // Nomspaces extraits dans cfg_game.js (mêmes références d'objets congelés).
  Clouds,
  Minimap,
  Scanner,
  PlayerMissiles,
  Aim,
  Extractor,

  /** Touches : codes physiques (KeyboardEvent.code — la position physique des touches, pas l'étiquette).
   * Schéma conception 02-gameplay (Q/D roulis ; A/E lacet ; Z/S poussée) : les codes PHYSIQUES sont alignés
   * sur les ÉTIQUETTES AZERTY du clavier de référence.
   * Table étiquette AZERTY ↔ code physique :
   *   Z (poussée avant) ↔ KeyW   S (freinage) ↔ KeyS
   *   A (lacet gauche)  ↔ KeyQ   E (lacet droit) ↔ KeyE
   *   Q (roulis gauche) ↔ KeyA   D (roulis droit) ↔ KeyD
   * Cas limite assumé : sur un clavier QWERTY, les mêmes codes physiques donnent Q/E = lacet et A/D =
   * roulis (compromis : le joueur de référence est AZERTY). */
  Keys: Object.freeze({
    /** Étiquette AZERTY « Z » (poussée avant). */
    THRUST_FORWARD: "KeyW",
    /** Étiquette AZERTY « S » (freinage). */
    THRUST_BACK: "KeyS",
    /** Étiquette AZERTY « A » (lacet gauche, conception 02-gameplay). */
    YAW_LEFT: "KeyQ",
    /** Étiquette AZERTY « E » (lacet droit, conception 02-gameplay). */
    YAW_RIGHT: "KeyE",
    /** Translation latérale : flèches gauche / droite. */
    STRAFE_LEFT: "ArrowLeft",
    STRAFE_RIGHT: "ArrowRight",
    /** Étiquette AZERTY « Q » (roulis gauche, conception 02-gameplay). */
    ROLL_LEFT: "KeyA",
    /** Étiquette AZERTY « D » (roulis droit, conception 02-gameplay). */
    ROLL_RIGHT: "KeyD",
    UP: "Space",
    DOWN: "ControlLeft",
    BOOST: "ShiftLeft",
    INTERACT: "KeyF",
    GEAR: "KeyG",
    FLIGHT_ASSIST: "KeyV",
    BASE_MENU: "KeyB",
    /** Missile (aussi : clic droit, MISSILE_BUTTON). */
    MISSILE: "KeyR",
    /** Minicarte affichée / masquée. */
    MINIMAP: "KeyM",
    PAUSE: "Escape",
    /** Boutons de la souris : tir laser (maintenu), missile (front montant, comme MISSILE).
     * Convention de src/core/actions.js : "Mouse0".."Mouse2". */
    FIRE_BUTTON: "Mouse0",
    MISSILE_BUTTON: "Mouse2",
  }),

  /** Apparition provisoire du J1 (avant les bases du J4) : planète A, côté jour (soleil ≈ 40° au-dessus de
   * l'horizon à la phase Base.START_SUN_PHASE), EN VOL à ALTITUDE m au-dessus du sol. */
  Spawn: Object.freeze({
    PLANET: 0,
    LAT_DEG: -10,
    LON_DEG: -80,
    ALTITUDE: 150,
    /** Planètes construites par Universe (indices dans Cfg.Planet.PLANETS) : A seule au J1, toutes au J4. */
    BUILT_PLANETS: Object.freeze([0]),
  }),

  /** Banc d'essai plat (src/testbed/) : terrain carré centré sur l'origine, piste au centre.
   * Relief en code (PlaneGeometry subdivisée + hauteurs d'un bruit simplex maison, src/sim/noise.js). */
  Testbed: Object.freeze({
    /** Côté du terrain (m) et résolution de la grille de hauteurs : 1 pas = SIZE / RESOLUTION m. */
    SIZE: 2048,
    RESOLUTION: 512,
    /** Relief : bruit simplex 3D coupé en 2D de fréquence RELIEF_FREQUENCY (1/m), hauteur 0..RELIEF_AMPLITUDE (m). */
    RELIEF_AMPLITUDE: 60,
    RELIEF_FREQUENCY: 0.004,
    SEED: 7,
    /** Zone plate autour du centre : rayon plein (m) puis raccord (m). */
    FLAT_RADIUS: 300,
    FLAT_BLEND: 200,
    /** Piste au centre, dans l'axe −Z (m). */
    RUNWAY_LENGTH: 600,
    RUNWAY_WIDTH: 40,
    /** Piste : couleur et épaisseur (m) de la dalle posée sur le sol plat. */
    RUNWAY_COLOR: new THREE.Color(0.18, 0.18, 0.2),
    RUNWAY_THICKNESS: 0.2,
    /** Gravité uniforme (m/s², vers −Y) et altitude d'apparition (m au-dessus du sol). */
    GRAVITY: 9,
    SPAWN_ALTITUDE: 20,
  }),

  Messages: Object.freeze({
    /** Durée d'affichage par défaut (s) et nombre de messages visibles. */
    DEFAULT_DURATION: 3,
    MAX_VISIBLE: 4,
  }),

  /** Mesures de performance lues par le smoke test (tools/web/smoke.mjs). (choix de l'architecte) */
  Perf: Object.freeze({
    /** Lissage exponentiel des durées CPU par image (0..1). */
    SMOOTHING_ALPHA: 0.1,
  }),

  /** Monde de départ du gabarit : cube de remplacement et caméra d'aperçu, le temps que le premier jalon
   * (M1) pose la vraie planète. (choix de l'architecte : bloc provisoire, remplacé par les tickets du jalon) */
  World: Object.freeze({
    CUBE_COLOR: 0x4fa3ff,
    CUBE_ROUGHNESS: 0.5,
    CUBE_SPIN_SPEED: 0.8,
    SUN_COLOR: 0xffffff,
    SUN_INTENSITY: 3,
    SUN_POSITION: Object.freeze([3, 5, 2]),
    AMBIENT_INTENSITY: 0.4,
    CAMERA_POSITION: Object.freeze([0, 1.5, 4]),
    CAMERA_LOOK_AT: Object.freeze([0, 0, 0]),
  }),

  Hud: Object.freeze({
    /** Fréquence max de mise à jour de l'interface (Hz). */
    REFRESH_RATE: 15,
    /** Seuils de vitesse verticale (m/s) : alerte, danger. */
    VERTICAL_SPEED_WARN: 4,
    VERTICAL_SPEED_DANGER: 6,
  }),
});

// Source unique de vérité de toutes les constantes du jeu (traduit de src/config.ts de l'original).
// Réservé à l'architecte : les agents lisent, ne modifient jamais (seul un ticket « contrat » ajoute une clé).
// Unités : mètres, secondes, radians (sauf mention « deg »). Couleurs RGB 0..1.
// Accès : Cfg.Ship.MAX_SPEED_SPACE, Cfg.Ship.ENGINES.FLAME_MAX, etc. (blocs imbriqués en UPPER_SNAKE_CASE).
// Objets gelés ; les THREE.Vector3 / THREE.Color sont immuables par convention (jamais réassignés par le code).
// Façade (contrat T-0081, lot A) : les namespaces Sim…GasGiant vivent dans cfg_core.js, Gravity…Camera dans
// cfg_space.js ; ils sont ré-assemblés ici SANS changer de référence. Les lots B/C sortiront les blocs restants
// (Ship…, Hud…) dans cfg_ship/cfg_game/cfg_base/cfg_meta ; la façade refermera alors sous 300 lignes.
/* eslint-disable max-lines */
import * as THREE from "three";
import { Sim, Render, Planet, Terrain, Lod, DeepSky, GasGiant } from "./cfg_core.js";
import { Gravity, Asteroids, Sun, StarField, Ocean, Atmosphere, Reentry, Air, Camera } from "./cfg_space.js";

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
  Ship: Object.freeze({
    HULL: 100,
    SHIELD: 0,
    /** Poussées (m/s²). */
    THRUST_MAIN: 60,
    THRUST_VERTICAL: 25,
    THRUST_LATERAL: 20,
    /** Boost : vitesse max et poussée avant × BOOST_MULTIPLIER (atmo 600 m/s, espace 1000 m/s).
     * Durée (s) et recharge (s). */
    BOOST_MULTIPLIER: 4,
    BOOST_DURATION: 5,
    BOOST_RECHARGE: 8,
    /** Limiteur de vitesse de l'assistance de vol (FA ON) : atmosphère / espace (m/s).
     * FA OFF : seulement SAFETY_MAX_SPEED. */
    MAX_SPEED_ATMO: 80,
    MAX_SPEED_SPACE: 350,
    /** Air : vitesse de survol MAX_SPEED_ATMO atteinte dès cette densité (≈ 220 m d'altitude).
     * Turbo coupé dans l'air. */
    ATMO_FULL_DENSITY: 0.25,
    SAFETY_MAX_SPEED: 1500,
    /** Atmosphère (FA ON ou OFF : c'est l'air), au-dessus de la vitesse max : frottement progressif (1/s),
     * × (0.35 + 0.65 × √densité) : faible en haute atmosphère, plein près du sol. */
    ATMO_BRAKE: 0.6,
    /** Vide, FA ON, poussée avant : la vitesse tourne vers le nez à ce taux (rad/s), norme conservée. */
    SPACE_STEER_RATE: 1.5,
    /** Coefficient de traînée à densité 1 (1/s). */
    DRAG_ATMO: 0.4,
    /** Vide : aucune traînée (newtonien). */
    DRAG_SPACE: 0,
    /** Freinage intelligent (FA ON, S) : décélération (m/s²) opposée à la vitesse, jusqu'à l'arrêt (× boost). */
    BRAKE_ACCEL: 90,
    /** Freinage vaisseau retourné (nez opposé à la vitesse) : le réacteur principal s'ajoute aux nacelles,
     * décélération × (1 + RETRO_BRAKE_BONUS × alignement). */
    RETRO_BRAKE_BONUS: 0.8,
    /** Poussée arrière (S) = THRUST_MAIN × REVERSE_FACTOR. */
    REVERSE_FACTOR: 0.9,
    /** Vitesses angulaires max visées par l'assistance (rad/s). */
    PITCH_RATE: 1.8,
    YAW_RATE: 1.5,
    ROLL_RATE: 2.6,
    /** Accélérations angulaires des propulseurs de manœuvre (rad/s²). */
    PITCH_ACCEL: 4,
    YAW_ACCEL: 3.5,
    ROLL_ACCEL: 6,
    /** Constante de temps (s) de l'assistance pour annuler la dérive latérale/verticale. */
    ASSIST_RESPONSE: 0.6,
    /** Sensibilité souris : radians de commande par pixel (saturé à 1). */
    MOUSE_SENSITIVITY: 0.004,
    /** Retour au centre du manche virtuel de la souris (1/s, décroissance exponentielle). */
    MOUSE_RECENTER: 0.8,
    /** Rayon de collision (m). */
    RADIUS: 5,
    /** Boîte de collision de la coque (m, centrée sur l'origine du vaisseau ; filet de sécurité : Rapier ou
     * collisions maison. Hauteur 1,0 : le ventre (-0,5) reste au-dessus du sol quand le vaisseau est posé
     * sur son train (1,75 m). */
    COLLISION_BOX: new THREE.Vector3(12, 1, 8.4),
    /** Capacité de soute (unités). */
    CARGO: 10,

    /** Tuyères (repère du vaisseau : avant +Z) et flammes animées des réacteurs. */
    ENGINES: Object.freeze({
      NOZZLES: Object.freeze([
        Object.freeze({ position: new THREE.Vector3(0.48, 0, -4.3), radius: 0.32 }),
        Object.freeze({ position: new THREE.Vector3(-0.48, 0, -4.3), radius: 0.32 }),
      ]),
      /** Longueur de flamme (m) au ralenti / à pleine poussée ; × BOOST_LENGTH_MUL en boost. */
      FLAME_IDLE: 0.8,
      FLAME_MAX: 9,
      BOOST_LENGTH_MUL: 2.2,
      /** Réponse de la poussée affichée (1/s). */
      RESPONSE: 8,
      CORE_COLOR: new THREE.Color(0.75, 0.9, 1),
      OUTER_COLOR: new THREE.Color(0.2, 0.5, 1),
      LIGHT_INTENSITY: 6,
      LIGHT_RANGE: 25,
    }),

    /** Propulseurs sous les ailes (modèle player_wing_pod, origine = pivot), montés en MOUNTS.
     * Tuyère du pod en repère pod. Repère du vaisseau : avant +Z. */
    WING_PODS: Object.freeze({
      /** Mi-envergure, dans une baie découpée dans l'aile : axe de rotation = X local au centre de la nacelle. */
      MOUNTS: Object.freeze([
        new THREE.Vector3(3.4, -0.03, -0.08),
        new THREE.Vector3(-3.4, -0.03, -0.08),
      ]),
      /** Vitesse de rotation max des nacelles (rad/s), réponse (1/s). */
      ROTATE_SPEED: 12,
      ROTATE_RESPONSE: 16,
      /** Angle de repos (nacelle rangée à l'horizontale, éteinte). Rotation libre sur 360°. */
      REST_ANGLE: deg(0),
      /** Roulis : demande verticale ± roll × ROLL_GAIN par nacelle (gauche +, droite −) ; une en haut, une en bas. */
      ROLL_GAIN: 0.8,
      /** Délai sans demande avant de ranger et d'éteindre les nacelles (s). */
      IDLE_DELAY: 0.4,
      /** Sous cette norme de demande, l'angle ne change pas. */
      IDLE_DEMAND: 0.05,
      /** Le boost n'allonge la flamme que si l'angle est sous cette valeur. */
      BOOST_MAX_ANGLE: deg(30),
      NOZZLE: Object.freeze({ position: new THREE.Vector3(0, 0, -1.05), radius: 0.22 }),
    }),

    /** Train d'atterrissage (repère du vaisseau : +Y haut, +Z avant, −X droite). Pivots des jambes ;
     * une jambe déployée pend vers −Y ; repliée = rotation de stow_angle autour de stow_axis
     * (axe local du vaisseau ; source : "x" → (1, 0, 0), "z" → (0, 0, 1)). */
    GEAR: Object.freeze({
      /** Durée de sortie / rentrée du train (s) et longueur d'une jambe (m). */
      DEPLOY_TIME: 1.5,
      LEG_LENGTH: 1.2,
      NOSE: Object.freeze({
        mount: new THREE.Vector3(0, -0.55, 2.4),
        stowAxis: new THREE.Vector3(1, 0, 0),
        stowAngle: deg(-90),
      }),
      MAINS: Object.freeze([
        Object.freeze({
          mount: new THREE.Vector3(1.3, -0.55, -0.9),
          stowAxis: new THREE.Vector3(0, 0, 1),
          stowAngle: deg(-90),
        }),
        Object.freeze({
          mount: new THREE.Vector3(-1.3, -0.55, -0.9),
          stowAxis: new THREE.Vector3(0, 0, 1),
          stowAngle: deg(90),
        }),
      ]),
    }),

    LASER: Object.freeze({
      DAMAGE: 10,
      /** Tirs par seconde. */
      FIRE_RATE: 6,
      PROJECTILE_SPEED: 900,
      RANGE: 800,
      /** Assistance de visée : le tir s'aligne sur le point d'interception s'il est à moins de cet angle du nez. */
      GIMBAL_ANGLE: deg(4),
    }),

    /** Animations du vaisseau chasseur-v2 (T-0061/T-0066) : clips glTF, paramètres et constantes de gimbal.
     * Le plasma rampe à PLASMA_RATE, le gimbal à GIMBAL_RATE (rampe linéaire saturée à la cible, T-0079).
     * Mapping (t = poussée du jeu ; jet = −direction de poussée commandée) :
     * 1. CLIP_PLASMA paramétré par t : 0 = moteur éteint, T_NORMAL = poussée normale, T_BOOST = BOOST.
     * 2. Gimbal des nœuds propulseurs (PAS CLIP_PIVOT, boucle 360° incompatible avec un pointage), orienté à
     *    l'OPPOSÉ de la poussée : freiner → jet avant (+GIMBAL_BRAKE_YAW = π) ;
     *    monter / stationnaire → jet bas (+GIMBAL_MAX) ; descendre → jet haut (−GIMBAL_MAX).
     * 3. CLIP_GEAR paramétré par gearDown ? GEAR_DOWN : GEAR_UP : 0 = train sorti au sol, 1 = rentré.
     * 4. CLIP_FLOAT en échelle de temps FLOAT_SPEED en vol (ni posé ni mort), 0 sinon.
     * 5. CLIP_PIVOT (pivot_360) réservé, non pointé. */
    /** @type {{CLIP_PLASMA: string, CLIP_FLOAT: string, CLIP_GEAR: string, CLIP_PIVOT: string,
     *   T_OFF: number, T_NORMAL: number, T_BOOST: number, GEAR_DOWN: number, GEAR_UP: number,
     *   GIMBAL_MAX: number, GIMBAL_BRAKE_YAW: number, GIMBAL_RATE: number, FLOAT_SPEED: number,
     *   PLASMA_RATE: number}} */
    ANIM: Object.freeze({
      CLIP_PLASMA: "poussee_plasma",
      CLIP_FLOAT: "flottement",
      CLIP_GEAR: "train_atterrissage",
      CLIP_PIVOT: "pivot_360",
      T_OFF: 0,
      T_NORMAL: 0.5,
      T_BOOST: 1,
      GEAR_DOWN: 0,
      GEAR_UP: 1,
      /** Amplitude max du gimbal des propulseurs (rad). */
      GIMBAL_MAX: Math.PI / 2,
      /** freinage (thrust_back) : les jets débatent de π vers l'AVANT (demi-tour dans le plan vertical ;
       * yaw +π/2 donnerait le BAS sur le rig réel). */
      GIMBAL_BRAKE_YAW: Math.PI,
      /** Vitesse de rotation des propulseurs vers leur angle demandé (rad/s). */
      GIMBAL_RATE: 3,
      /** Échelle de temps du flottement en vol (0 sinon). */
      FLOAT_SPEED: 1,
      /** Rampe du plasma vers sa cible (0 / 0.5 / 1) : delta = PLASMA_RATE × dt ; 0 → 1 en 0,5 s,
       * 0 → 0.5 en 0,25 s. */
      PLASMA_RATE: 2,
    }),
  }),

  Landing: Object.freeze({
    /** Distance centre du vaisseau → sol quand il est posé (hauteur du train) / au contact du ventre (m). */
    GEAR_HEIGHT: 1.75,
    BELLY_HEIGHT: 0.6,
    /** Vitesse (m/s) et inclinaison max d'un atterrissage réussi. */
    MAX_SPEED: 6,
    MAX_TILT: deg(25),
    /** Même inclinaison max exprimée en degrés (spec S2-vol-physique § 6.1, contrat T-0045) : MAX_TILT reste
     * la valeur en radians (inchangée) ; sim/landing.js lit MAX_TILT_DEG. */
    MAX_TILT_DEG: 25,
    /** Dégâts d'atterrissage dur : PV par m/s d'excès, minimum. */
    DAMAGE_PER_MS: 5,
    MIN_DAMAGE: 5,
    BOUNCE: 0.3,
    /** Contact sol (hors atterrissage réussi) au-delà de cette vitesse : vaisseau détruit (explosion). */
    DESTROY_SPEED: 10,
    /** Dégâts dans l'eau (PV/s). */
    WATER_DPS: 20,
    /** Traînée dans l'eau (1/s). */
    WATER_DRAG: 3,
    /** Profondeur sous la surface (m, centre du vaisseau) à partir de laquelle c'est fatal. */
    WATER_KILL_DEPTH: 0,
    /** Rayon du pad (m) et réparation sur le pad (PV/s). */
    PAD_RADIUS: 25,
    PAD_REPAIR_RATE: 2,
    GEAR_AUTO_RETRACT_ALTITUDE: 40,
    /** Garde au sol (assistance ON, poussée avant sans descente) : hauteur mini (m), montée max (m/s),
     * anticipation du relief (s), temps de réponse (s). */
    GROUND_CLEARANCE: 6,
    GROUND_CLIMB_SPEED: 60,
    GROUND_LOOK_AHEAD: 1,
    GROUND_RESPONSE: 0.4,
    /** Décollage assisté : poussée avant × TAKEOFF_THRUST_SCALE tant que le vaisseau n'a pas atteint
     * GROUND_CLEARANCE. */
    TAKEOFF_THRUST_SCALE: 0.15,
    /** Limiteur de descente (assistance ON) : |v/s| ≤ max(DESCENT_MIN_SPEED, (alt − GEAR_HEIGHT) × DESCENT_RATE). */
    DESCENT_MIN_SPEED: 4,
    DESCENT_RATE: 1.5,
  }),

  /** Assistance de vol : garde au sol, décollage assisté et limiteur de descente (spec S2-vol-physique § 7.2,
   * contrat T-0045). Valeurs miroir des clés GROUND_* / TAKEOFF_THRUST_SCALE / DESCENT_* de Landing : le contrat
   * n'ajoute que, aucune clé existante n'est déplacée (Landing garde les siennes pour le code déjà écrit). */
  Assist: Object.freeze({
    /** Garde au sol (poussée avant sans descente) : hauteur mini (m). */
    GROUND_CLEARANCE: 6,
    /** Montée max pendant la garde au sol (m/s). */
    GROUND_CLIMB_SPEED: 60,
    /** Anticipation du relief (s). */
    GROUND_LOOK_AHEAD: 1,
    /** Temps de réponse de la garde au sol (s). */
    GROUND_RESPONSE: 0.4,
    /** Décollage assisté : poussée avant × ce facteur tant que le vaisseau n'a pas atteint GROUND_CLEARANCE. */
    TAKEOFF_THRUST_SCALE: 0.15,
    /** Limiteur de descente (assistance ON) : |v/s| ≥ DESCENT_MIN_SPEED au minimum. */
    DESCENT_MIN_SPEED: 4,
    /** Limiteur de descente : |v/s| ≤ max(DESCENT_MIN_SPEED, (alt − GEAR_HEIGHT) × DESCENT_RATE). */
    DESCENT_RATE: 1.5,
  }),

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

  /** Couche nuageuse : coque sphérique, bruit fbm 3D animé. */
  Clouds: Object.freeze({
    /** Altitude de la couche au-dessus du niveau de la mer (m). */
    HEIGHT: 220,
    /** Rotation de la couche autour de l'axe Y de la planète (rad/s). */
    DRIFT_SPEED: 0.003,
    /** Fréquence de base du bruit (cycles par rayon unitaire). */
    NOISE_SCALE: 3.5,
    /** Opacité max d'un nuage plein. */
    OPACITY: 0.7,
    /** Fondu quand la caméra approche de la couche (m, de part et d'autre). */
    FADE_DISTANCE: 60,
    /** Couverture 0..1 et teinte par planète (clé = id). */
    PLANETS: Object.freeze({
      A: Object.freeze({ coverage: 0.38, color: new THREE.Color(1, 1, 1) }),
      B: Object.freeze({ coverage: 0.5, color: new THREE.Color(0.55, 0.47, 0.4) }),
      C: Object.freeze({ coverage: 0.25, color: new THREE.Color(0.98, 0.88, 0.75) }),
    }),
  }),

  /** Minicarte : vue de dessus du système (plan XZ, +X à droite, +Z en bas). */
  Minimap: Object.freeze({
    /** Côté du contrôle (px d'interface). */
    SIZE: 200,
    /** Centre de la vue (x = x monde, y = z monde) et demi-largeur couverte (m) :
     * A, B et C tiennent avec leur atmosphère. */
    CENTER: Object.freeze({ x: 8000, y: 3000 }),
    RANGE: 9500,
    /** Fréquence max de redessin (Hz). */
    REFRESH_RATE: 10,
  }),

  /** Scanner 3D (à la Elite) : disque orienté selon le vaisseau, contacts sur tiges verticales. */
  Scanner: Object.freeze({
    /** Portée (m) : au-delà, contacts ramenés sur le bord du disque. */
    RANGE: 2500,
    /** Viewport (px d'interface), centré en bas de l'écran, BOTTOM px au-dessus du bord. */
    WIDTH: 340,
    HEIGHT: 190,
    BOTTOM: 24,
    MAX_CONTACTS: 64,
  }),

  /** Missiles du joueur : verrouillage dans un cône, tir sur la cible verrouillée. */
  PlayerMissiles: Object.freeze({
    LOCK_RANGE: 1500,
    LOCK_CONE: deg(10),
    /** Temps continu dans le cône pour verrouiller (s). */
    LOCK_TIME: 1.2,
    DAMAGE: 60,
    SPEED: 480,
    /** Virage max (rad/s) et durée de vie (s). */
    TURN_RATE: 3.2,
    LIFETIME: 8,
    /** Délai min entre deux tirs (s). */
    COOLDOWN: 1.5,
    /** Munitions max ; rechargées en entier sur le pad de la base. */
    AMMO: 6,
    /** Largage : le missile tombe sous le vaisseau (vitesse du vaisseau + DROP_SPEED vers le bas du vaisseau),
     * sans guidage, pendant DROP_TIME (s). */
    DROP_TIME: 0.45,
    DROP_SPEED: 16,
    /** Allumage : la vitesse monte de la vitesse au largage jusqu'à SPEED en BOOST_TIME (s), guidage actif. */
    BOOST_TIME: 0.9,
  }),

  /** Indicateurs de visée : point d'interception des lasers sur les ennemis proches. */
  Aim: Object.freeze({
    /** Portée d'affichage (m). */
    RANGE: 1200,
    /** Indicateurs simultanés max. */
    MAX_INDICATORS: 6,
    /** Rayon écran (px) autour du centre pour « dans le viseur ». */
    ON_TARGET_PX: 18,
    /** Viseur flottant (style No Man's Sky) : rayon de débattement (fraction de min(largeur, hauteur)). */
    RETICLE_RADIUS: 0.22,
    /** Les lasers visent le viseur flottant, dans ce cône autour du nez (rad). */
    RETICLE_GIMBAL: deg(20),
    /** Distance (m) du point visé par le viseur flottant. */
    RETICLE_DISTANCE: 600,
  }),

  /** Rayon extracteur : minage visuel + aspiration du butin proche quand F est maintenu en vol. */
  Extractor: Object.freeze({
    LOOT_RANGE: 120,
    /** Vitesse d'aspiration (m/s), ajoutée à celle du vaisseau (le butin le rattrape même en vol rapide). */
    PULL_SPEED: 70,
    /** Aspiration automatique du butin (sans touche) dans ce rayon (m). */
    AUTO_RANGE: 400,
    /** Butin refusé (soute pleine) : ignoré par l'aspiration pendant ce délai (s). */
    REFUSE_DELAY: 5,
  }),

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

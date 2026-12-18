// Nomspaces Cfg « espace et vol » (contrat T-0081, lot A) : Gravity, Asteroids, Sun, StarField, Ocean,
// Atmosphere, Reentry, Air, Camera. Déplacés TELS QUELS depuis cfg.js (aucune valeur changée) ; la façade
// cfg.js les ré-assemble dans Cfg. Module PUR : aucun DOM, aucune scène, aucun import de cfg.js (pas de cycle).
// Unités : mètres, secondes, radians (sauf mention « deg »). Objets gelés. Réservé à l'architecte.
import * as THREE from "three";

const deg = THREE.MathUtils.degToRad;

/**
 * Centre et gravité de surface d'une planète pour la gravité sommée (Cfg.Gravity.PLANETS,
 * spec S2-vol-physique § 4.1) : même ordre que Planet.PLANETS.
 * @typedef {{ name: string, center: readonly [number, number, number], g0: number }} GravityPlanetConfig
 */

/** Gravité : somme de toutes les planètes, g0 × (R / r)² ; × SPACE_MUL au-delà de l'atmosphère (fronde).
 * Clés PLANETS / ATMOSPHERE_RADIUS / R_MIN_FACTOR ajoutées par le contrat T-0045
 * (spec S2-vol-physique § 4.1-§ 4.2). */
export const Gravity = Object.freeze({
  SPACE_MUL: 3,
  /** Largeur (m) du raccord 1 → SPACE_MUL au-dessus de Planet.ATMOSPHERE_RADIUS. */
  BLEND: 400,
  /** Plafond de l'atmosphère (m depuis le centre) : début du raccord de la fronde (spec § 4.1-§ 4.2). */
  ATMOSPHERE_RADIUS: 1600,
  /** r est borné à Planet.RADIUS × R_MIN_FACTOR = 500 m : gravité finie ≤ 4 × g0 par planète (spec § 4.2). */
  R_MIN_FACTOR: 0.5,
  /** Centre (m, monde) et gravité de surface g0 (m/s²) de chaque planète (spec § 4.1). */
  /** @type {readonly GravityPlanetConfig[]} */
  PLANETS: Object.freeze([
    Object.freeze({
      name: "Terra",
      center: /** @type {readonly [number, number, number]} */ (Object.freeze([0, 0, 0])),
      g0: 9,
    }),
    Object.freeze({
      name: "Kharon",
      center: /** @type {readonly [number, number, number]} */ (Object.freeze([16000, 0, 0])),
      g0: 11,
    }),
    Object.freeze({
      name: "Mineria",
      center: /** @type {readonly [number, number, number]} */ (Object.freeze([9000, 0, 6000])),
      g0: 7,
    }),
  ]),
});

/** Astéroïdes : ceinture autour de Mineria + champ épars dans le système. */
export const Asteroids = Object.freeze({
  SEED: 9001,
  /** Dégâts de collision : PV de coque par m/s de vitesse d'impact (au-delà de 8 m/s). */
  COLLISION_DAMAGE: 0.5,
  Belt: Object.freeze({
    PLANET: "C",
    INNER_RADIUS: 2100,
    OUTER_RADIUS: 2700,
    /** Épaisseur totale (m) perpendiculaire au plan de la ceinture. */
    THICKNESS: 140,
    /** Inclinaison du plan de la ceinture autour de l'axe X monde. */
    TILT: deg(18),
    COUNT: 320,
    MIN_SIZE: 4,
    MAX_SIZE: 34,
  }),
  Field: Object.freeze({
    COUNT: 110,
    MIN_SIZE: 8,
    MAX_SIZE: 60,
    /** Distance minimale au centre d'une planète (m). */
    MIN_PLANET_DISTANCE: 1800,
    /** Boîte de placement (monde) : coins min / max. */
    MIN: new THREE.Vector3(-3000, -2500, -6000),
    MAX: new THREE.Vector3(19000, 2500, 10000),
  }),
  Mining: Object.freeze({
    /** Distance max (m) entre le vaisseau et la SURFACE de l'astéroïde. */
    RANGE: 40,
    /** Durée d'un cycle d'extraction (s). */
    INTERVAL: 1.2,
    /** Chance qu'un cycle d'extraction donne 1 unité. */
    YIELD_CHANCE: 0.55,
    /** Tirage de la ressource obtenue (poids). */
    WEIGHTS: Object.freeze({ iron: 0.6, crystal: 0.3, plasma: 0.1 }),
    /** Unités extractibles par astéroïde (x = min, y = max), selon sa taille. */
    UNITS: Object.freeze({ min: 3, max: 12 }),
    RESPAWN_TIME: 240,
    /** Vitesse relative max (m/s) pour miner. */
    MAX_SPEED: 25,
  }),
});

export const Sun = Object.freeze({
  /** Distance du soleil au centre du système (rendu). */
  DISTANCE: 50000,
  /** Durée d'un tour complet (s). */
  CYCLE_PERIOD: 1200,
  /** Inclinaison de l'orbite du soleil. */
  INCLINATION: deg(20),
  /** Intensité du DirectionalLight (three). */
  INTENSITY: 3,
  /** Lumière ambiante. */
  AMBIENT: 0.15,
});

/** Fond d'étoiles (S1 § 11.2) : THREE.Points sur une sphère qui suit la caméra. */
export const StarField = Object.freeze({
  COUNT: 5000,
  SEED: 1,
  RADIUS: 40000,
  /** Taille d'un point (px). */
  POINT_SIZE: 1.5,
  /** Teintes de base tirées au hasard (blanc, bleuté, jaune) et variation aléatoire par canal
   * (± VARIATION, borné 0..1). */
  TINTS: Object.freeze([
    new THREE.Color(1, 1, 1),
    new THREE.Color(0.8, 0.86, 1),
    new THREE.Color(1, 0.93, 0.78),
  ]),
  VARIATION: 0.12,
});

/** Océan provisoire du J1 (sphère au niveau de la mer ; le vrai shader d'océan arrive au J3). */
export const Ocean = Object.freeze({
  RADIAL_SEGMENTS: 128,
  RINGS: 64,
  ALPHA: 0.85,
  ROUGHNESS: 0.2,
});

export const Atmosphere = Object.freeze({
  VIEW_SAMPLES: 10,
  LIGHT_SAMPLES: 6,
  /** Hauteur d'échelle Rayleigh / Mie (m). */
  RAYLEIGH_SCALE_HEIGHT: 160,
  MIE_SCALE_HEIGHT: 60,
  /** Multiplie les coefficients de diffusion de la palette : coque épaissie (300 → 600 m), même opacité. */
  OPTICAL_SCALE: 0.5,
  MIE_G: 0.76,
  SUN_INTENSITY: 13,
});

/** Rentrée atmosphérique : charge thermique 0..1 (1 = désintégration). Taux = GAIN × profondeur ×
 * (excès / SPEED_REF)² × (SHALLOW + STEEP × sin²(pente)), pente = angle de descente sous l'horizontale. */
export const Reentry = Object.freeze({
  /** Vitesse sans échauffement (m/s) : au-dessous, aucune charge. */
  SAFE_SPEED: 260,
  SPEED_REF: 400,
  GAIN: 0.3,
  /** Facteur d'angle : rasant (≈ 0°) → SHALLOW ; vertical → SHALLOW + STEEP. */
  SHALLOW: 0.35,
  STEEP: 2.6,
  /** Profondeur (m sous le plafond de l'air) pour la pleine densité de chauffe. */
  DEPTH: 240,
  /** Refroidissement (1/s) quand la charge ne monte plus. */
  COOL: 0.15,
  /** Seuils d'alerte. */
  WARN: 0.3,
  CRITICAL: 0.7,
});

export const Air = Object.freeze({
  /** Densité = exp(-altitude / SCALE_HEIGHT) entre le niveau de la mer et CEILING (m). */
  SCALE_HEIGHT: 160,
  CEILING: 600,
});

export const Camera = Object.freeze({
  /** Caméra 3e personne : distance derrière et hauteur au-dessus du vaisseau (m). */
  FOLLOW_DISTANCE: 24,
  FOLLOW_HEIGHT: 6,
  /** Style NMS : l'orientation de la caméra rattrape celle du vaisseau avec un léger retard (1/s). */
  ROTATION_STIFFNESS: 7,
  /** Point visé : devant le vaisseau, un peu au-dessus (le vaisseau apparaît sous le centre de l'écran). */
  LOOK_AHEAD: 30,
  LOOK_HEIGHT: 2.5,
  /** Champ de vision (deg) : + FOV_SPEED_BONUS à la vitesse max, + FOV_BOOST_BONUS en boost, lissage (1/s). */
  FOV_SPEED_BONUS: 10,
  FOV_BOOST_BONUS: 16,
  FOV_SMOOTHING: 4,
  /** Tremblement en boost (m). */
  BOOST_SHAKE: 0.1,
  /** Élan de la caméra : en boost elle recule de SURGE_BACK m (le vaisseau s'éloigne), au freinage elle
   * avance de SURGE_BRAKE m vers le vaisseau (emportée par l'élan), FOV − BRAKE_FOV (deg),
   * tremblement BRAKE_SHAKE (m). Lissage SURGE_SMOOTHING (1/s). */
  SURGE_BACK: 5,
  SURGE_BRAKE: 9,
  SURGE_SMOOTHING: 3,
  BRAKE_FOV: 8,
  BRAKE_SHAKE: 0.12,
  /** Pulsations (rad/s) du tremblement : décalage (shake·sin(X·t), shake·sin(Y·t + SHAKE_PHASE_Y), 0). */
  SHAKE_FREQUENCY: Object.freeze({ x: 37, y: 53 }),
  SHAKE_PHASE_Y: 1,
  /** Retour visuel du freinage (S2 § 9.2) : S maintenu et vitesse > BRAKE_FEEDBACK_MIN_SPEED (m/s) →
   * braking = 1 avec turbo disponible, sinon BRAKE_FEEDBACK. */
  BRAKE_FEEDBACK: 0.6,
  BRAKE_FEEDBACK_MIN_SPEED: 2,
});

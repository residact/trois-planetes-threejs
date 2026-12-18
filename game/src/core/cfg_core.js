// Nomspaces Cfg « noyau » (contrat T-0081, lot A) : Sim, Render, Planet, Terrain, Lod, DeepSky, GasGiant.
// Déplacés TELS QUELS depuis cfg.js (aucune valeur changée) ; la façade cfg.js les ré-assemble dans Cfg.
// Module PUR : aucun DOM, aucune scène, aucun import de cfg.js (pas de dépendance circulaire).
// Unités : mètres, secondes, radians (sauf mention « deg »). Objets gelés. Réservé à l'architecte.
import * as THREE from "three";

const deg = THREE.MathUtils.degToRad;

/**
 * Configuration d'une planète (Cfg.Planet.PLANETS, indexée par Ids.Planet).
 * @typedef {{ id: string, name: string, position: THREE.Vector3, g0: number, seed: number,
 *   palette: Record<string, THREE.Color | THREE.Vector3 | number> }} PlanetConfig
 */

export const Sim = Object.freeze({
  /** Pas fixe de la simulation (s). */
  DT: 1 / 60,
  /** Nombre max de pas de rattrapage par image (évite la spirale de la mort). */
  MAX_STEPS_PER_FRAME: 5,
});

export const Render = Object.freeze({
  NEAR: 0.5,
  FAR: 60000,
  /** Antialiasing WebGL et couleur de fond (noir, conception § 05). (choix de l'architecte : clés ajoutées
   * au bloc de référence pour le démarrage du gabarit) */
  ANTI_ALIAS: true,
  CLEAR_COLOR: 0x000000,
  /** Champ de vision vertical (deg). */
  FOV: 70,
  /** Budget de draw calls. */
  MAX_DRAW_CALLS: 300,
  /** Profondeur logarithmique : pas de scintillement de 0,5 m à 60 km. */
  LOGARITHMIC_DEPTH_BUFFER: true,
  /** Pixel ratio plafonné. */
  MAX_PIXEL_RATIO: 2,
});

export const Planet = Object.freeze({
  /** Rayon au niveau de la mer. */
  RADIUS: 1000,
  SEA_LEVEL: 1000,
  MIN_HEIGHT: -120,
  MAX_HEIGHT: 180,
  ATMOSPHERE_RADIUS: 1600,
  /** Rayon de la sphère d'influence gravitationnelle (depuis le centre). */
  SOI_RADIUS: 3000,
  /** Planètes du système. palette : couleurs de biomes ; rayleigh = coefficients de diffusion
   * (par mètre, échelle du jeu, par canal R, G, B) — teinte du ciel ; mie = coefficient Mie. */
  /** @type {readonly PlanetConfig[]} */
  PLANETS: Object.freeze([
    Object.freeze({
      id: "A",
      name: "Terra",
      position: new THREE.Vector3(0, 0, 0),
      g0: 9,
      seed: 1337,
      palette: Object.freeze({
        seabed: new THREE.Color(0.32, 0.3, 0.22),
        sand: new THREE.Color(0.82, 0.76, 0.55),
        grass: new THREE.Color(0.28, 0.5, 0.2),
        rock: new THREE.Color(0.42, 0.4, 0.38),
        snow: new THREE.Color(0.95, 0.96, 0.98),
        ocean_shallow: new THREE.Color(0.12, 0.55, 0.65),
        ocean_deep: new THREE.Color(0.02, 0.12, 0.3),
        rayleigh: new THREE.Vector3(0.83e-3, 1.95e-3, 3.36e-3),
        mie: 1e-3,
      }),
    }),
    Object.freeze({
      id: "B",
      name: "Kharon",
      position: new THREE.Vector3(16000, 0, 0),
      g0: 11,
      seed: 6661,
      palette: Object.freeze({
        seabed: new THREE.Color(0.12, 0.1, 0.08),
        sand: new THREE.Color(0.3, 0.22, 0.18),
        grass: new THREE.Color(0.22, 0.16, 0.13),
        rock: new THREE.Color(0.14, 0.12, 0.12),
        snow: new THREE.Color(0.55, 0.5, 0.45),
        ocean_shallow: new THREE.Color(0.45, 0.85, 0.15),
        ocean_deep: new THREE.Color(0.1, 0.3, 0.05),
        rayleigh: new THREE.Vector3(3.3e-3, 1.65e-3, 0.6e-3),
        mie: 2e-3,
      }),
    }),
    Object.freeze({
      id: "C",
      name: "Mineria",
      position: new THREE.Vector3(9000, 0, 6000),
      g0: 7,
      seed: 4242,
      palette: Object.freeze({
        seabed: new THREE.Color(0.4, 0.35, 0.3),
        sand: new THREE.Color(0.85, 0.7, 0.45),
        grass: new THREE.Color(0.72, 0.5, 0.25),
        rock: new THREE.Color(0.55, 0.38, 0.22),
        snow: new THREE.Color(0.9, 0.85, 0.8),
        ocean_shallow: new THREE.Color(0.2, 0.85, 0.8),
        ocean_deep: new THREE.Color(0.05, 0.35, 0.45),
        rayleigh: new THREE.Vector3(2.1e-3, 1.35e-3, 3e-3),
        mie: 1e-3,
      }),
    }),
  ]),
});

export const Terrain = Object.freeze({
  /** fBm des continents : octaves, fréquence de base (sur la sphère unité), lacunarité, persistance. */
  OCTAVES: 5,
  BASE_FREQUENCY: 0.9,
  LACUNARITY: 2,
  PERSISTENCE: 0.45,
  /** Amplitude (m) du relief continental : h = c × CONTINENT_AMPLITUDE, c ∈ [-1, 1]. */
  CONTINENT_AMPLITUDE: 60,
  /** Décalage ajouté à c avant mise à l'échelle (> 0 : plus de terres). */
  CONTINENT_BIAS: 0.08,
  /** Montagnes : fBm « ridged », pondérée par smoothstep(0, MOUNTAIN_ONSET, c). */
  RIDGE_OCTAVES: 3,
  RIDGE_FREQUENCY: 2,
  MOUNTAIN_AMPLITUDE: 150,
  MOUNTAIN_ONSET: 0.45,
  /** Pas angulaire (m sur la surface) des différences finies pour la normale. */
  NORMAL_EPSILON: 1,
  /** Biomes : seuils en mètres par rapport au niveau de la mer. */
  SAND_MAX_HEIGHT: 6,
  SNOW_MIN_HEIGHT: 140,
  /** Pente (rad, angle avec la verticale) au-dessus de laquelle on affiche de la roche. */
  ROCK_SLOPE: deg(40),
  /** La neige descend vers les pôles : abaissement max (m) à latitude 90°. */
  SNOW_POLAR_DROP: 50,
  /** Crêtes (bruit ridged, src/sim/noise.js) : lacunarité et gain par octave. */
  RIDGE_LACUNARITY: 2,
  RIDGE_GAIN: 0.5,
});

/** LOD cube-sphère (S1 § 2, 6, 9) : quadtree de chunks, maillage en worker natif. */
export const Lod = Object.freeze({
  MAX_DEPTH: 6,
  /** Sommets par côté d'un chunk. */
  CHUNK_RESOLUTION: 33,
  SPLIT_FACTOR: 2,
  MERGE_FACTOR: 2.6,
  /** Profondeur des jupes, en fraction de la taille du chunk. */
  SKIRT_DEPTH_FACTOR: 0.05,
  STARTUP_DEPTH: 2,
  /** Chunks dont le maillage est envoyé au GPU par image, au plus. */
  MAX_UPLOADS_PER_FRAME: 6,
  /** Files de maillage de chunks (S1 § 8). J1 : maillage sur le fil principal (DECISIONS D-03),
   * fabrique injectable pour les tests ; de vrais workers possible ensuite (imports relatifs uniquement). */
  WORKER_COUNT: 4,
});

/** Ciel lointain (inaccessible) : nébuleuse et trou noir supermassif peints sur un dôme qui suit la caméra. */
export const DeepSky = Object.freeze({
  RADIUS: 45000,
  /** Direction (à normaliser au chargement) et taille angulaire de la nébuleuse (rad). */
  NEBULA_DIR: new THREE.Vector3(-0.55, 0.35, 0.76),
  NEBULA_SIZE: 0.75,
  NEBULA_INTENSITY: 1.1,
  /** Trou noir : direction, rayon angulaire (rad) de l'ombre, du disque d'accrétion, et du vide d'étoiles autour. */
  HOLE_DIR: new THREE.Vector3(0.62, 0.22, -0.75),
  HOLE_SHADOW: 0.045,
  HOLE_DISK: 0.21,
  HOLE_VOID: 0.4,
  /** Inclinaison du disque d'accrétion (rad) autour de la ligne de visée. */
  HOLE_TILT: 0.45,
});

/** Géante gazeuse explorable (pas de sol) : gravité forte qui attire de loin, couches de nuages, pression qui
 * abîme la coque progressivement avec la profondeur (jamais instantané). */
export const GasGiant = Object.freeze({
  NAME: "Tempestas",
  POSITION: new THREE.Vector3(-17000, 2500, 13000),
  /** Sommet des nuages (m) et épaisseur de la brume au-dessus (m). */
  RADIUS: 4000,
  HAZE: 900,
  /** Gravité au sommet des nuages (m/s²), en g0 × (R / r)², bornée sous le sommet. */
  G0: 14,
  /** Portée de la gravité (m du centre) : pleine jusqu'à INFLUENCE, nulle à INFLUENCE + FADE (épargne Terra). */
  INFLUENCE: 12000,
  FADE: 3000,
  /** Traînée (1/s) à densité 1 : l'atmosphère freine sans plafonner la vitesse (la gravité accélère). */
  DRAG: 0.12,
  /** Profondeur (m sous le sommet des nuages) pour une densité 1. */
  DENSITY_DEPTH: 1500,
  /** Dégâts de pression (PV/s) = CRUSH_RATE × (profondeur / CRUSH_DEPTH)², à partir de SAFE_DEPTH. */
  SAFE_DEPTH: 300,
  CRUSH_DEPTH: 1000,
  CRUSH_RATE: 6,
  /** Profondeurs d'alerte (m). */
  WARN_DEPTH: 600,
  CRITICAL_DEPTH: 1400,
  /** Couleurs des bandes. */
  BAND_A: new THREE.Color(0.86, 0.66, 0.42),
  BAND_B: new THREE.Color(0.62, 0.38, 0.22),
  BAND_C: new THREE.Color(0.95, 0.88, 0.74),
  STORM: new THREE.Color(0.78, 0.28, 0.16),
});

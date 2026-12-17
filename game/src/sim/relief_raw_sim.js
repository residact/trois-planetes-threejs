// Relief brut des planètes (S1 § 3, S1-01), sans aplanissement des bases. Pur et déterministe.
// Bruit : src/sim/noise.js (simplex seeded maison, D-21). Les DEUX objets de bruit par planète sont créés au
// premier appel puis toujours les MÊMES (déterminisme). Le maillage des chunks échantillonne CE module : la
// concordance maillage / relief pur est structurelle (D-03).
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";
import { Ids } from "../core/ids.js";
import { MathSim } from "./math_sim.js";
import { createNoise3D } from "./noise.js";

/**
 * @typedef {import("three").Vector3} Vector3
 * @typedef {import("./noise.js").Noise3D} Noise3D
 */

/** Caches de bruit par planète : créés au premier appel, rendus tels quels ensuite (déterminisme). */
/** @type {Map<number, Noise3D>} */
const continentCache = new Map();
/** @type {Map<number, Noise3D>} */
const ridgeCache = new Map();

/** Vecteurs de travail (aucune allocation par appel dans les fonctions chaudes). */
const scratchUnit = new THREE.Vector3();
const scratchDirection = new THREE.Vector3();
const scratchTangent1 = new THREE.Vector3();
const scratchTangent2 = new THREE.Vector3();
const scratchPointA = new THREE.Vector3();
const scratchPointB = new THREE.Vector3();
const scratchDelta1 = new THREE.Vector3();
const scratchDelta2 = new THREE.Vector3();

/** Norme sous laquelle une direction est considérée nulle (dir de norme quasi nulle → verticale). */
const NULL_DIRECTION = 1e-9;
/** Repère tangent de référence ; remplacé par (1,0,0) quand dir est quasi vertical. */
const UP_REFERENCE = new THREE.Vector3(0, 1, 0);
const EAST_REFERENCE = new THREE.Vector3(1, 0, 0);

/**
 * Config de la planète, ou null si l'index est inconnu.
 * @param {number} planet
 * @returns {import("../core/cfg.js").PlanetConfig | null}
 */
function planetConfig(planet) {
  if (!Number.isInteger(planet) || planet < 0 || planet >= Cfg.Planet.PLANETS.length) return null;
  return Cfg.Planet.PLANETS[planet];
}

/**
 * smoothstep (S1 § 3) : t = clamp((x−e0)/(e1−e0), 0, 1), t²(3−2t) ; e0 = e1 → 0 si x < e0 sinon 1.
 * @param {number} edge0
 * @param {number} edge1
 * @param {number} value
 * @returns {number} dans [0, 1]
 */
function smoothstep(edge0, edge1, value) {
  if (edge0 === edge1) return value < edge0 ? 0 : 1;
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * fBm normalisée (S1 § 3) : Σ amp_i·n(dir·f_i) / Σ amp_i ; amp_0 = 1, amp_{i+1} = amp_i·persistence,
 * f_{i+1} = f_i·lacunarity. ampSum = 0 → 0.
 * @param {Noise3D} noise
 * @param {Vector3} dir
 * @param {number} octaves
 * @param {number} baseFrequency
 * @param {number} lacunarity
 * @param {number} persistence
 * @returns {number} dans [−1, 1]
 */
function fbm(noise, dir, octaves, baseFrequency, lacunarity, persistence) {
  let frequency = baseFrequency;
  let amplitude = 1;
  let total = 0;
  let amplitudeSum = 0;
  for (let octave = 0; octave < octaves; octave += 1) {
    total += amplitude * noise(dir.x * frequency, dir.y * frequency, dir.z * frequency);
    amplitudeSum += amplitude;
    amplitude *= persistence;
    frequency *= lacunarity;
  }
  return amplitudeSum === 0 ? 0 : total / amplitudeSum;
}

/**
 * fBm « ridged » (S1 § 3) : Σ amp_i·(1 − |n|)² / Σ amp_i, gain par octave = RIDGE_GAIN ; r ∈ [0, 1].
 * @param {Noise3D} noise
 * @param {Vector3} dir
 * @returns {number} dans [0, 1]
 */
function ridgedFbm(noise, dir) {
  const terrain = Cfg.Terrain;
  let frequency = terrain.RIDGE_FREQUENCY;
  let amplitude = 1;
  let total = 0;
  let amplitudeSum = 0;
  for (let octave = 0; octave < terrain.RIDGE_OCTAVES; octave += 1) {
    const value = noise(dir.x * frequency, dir.y * frequency, dir.z * frequency);
    const ridge = 1 - Math.abs(value);
    total += amplitude * ridge * ridge;
    amplitudeSum += amplitude;
    amplitude *= terrain.RIDGE_GAIN;
    frequency *= terrain.RIDGE_LACUNARITY;
  }
  return amplitudeSum === 0 ? 0 : total / amplitudeSum;
}

export class ReliefRawSim {
  /**
   * Hauteur (m, par rapport à la mer) du relief brut dans la direction dir (unitaire, repère local de la
   * planète), bornée [Cfg.Planet.MIN_HEIGHT, Cfg.Planet.MAX_HEIGHT]. Planète inconnue → console.error et 0.
   * @param {number} planet valeur de Ids.Planet
   * @param {Vector3} dir
   * @returns {number}
   */
  static heightAt(planet, dir) {
    if (planetConfig(planet) === null) {
      console.error(`ReliefRawSim.heightAt : planète inconnue ${planet}`);
      return 0;
    }
    const terrain = Cfg.Terrain;
    const continent = fbm(ReliefRawSim.continentNoise(planet), dir,
      terrain.OCTAVES, terrain.BASE_FREQUENCY, terrain.LACUNARITY, terrain.PERSISTENCE);
    const biased = continent + terrain.CONTINENT_BIAS;
    const ridge = ridgedFbm(ReliefRawSim.ridgeNoise(planet), dir);
    const mountainMask = smoothstep(0, terrain.MOUNTAIN_ONSET, biased);
    const height = biased * terrain.CONTINENT_AMPLITUDE + mountainMask * ridge * terrain.MOUNTAIN_AMPLITUDE;
    return Math.min(Cfg.Planet.MAX_HEIGHT, Math.max(Cfg.Planet.MIN_HEIGHT, height));
  }

  /**
   * Bruit des continents de la planète (créé au premier appel, puis toujours le MÊME objet).
   * @param {number} planet
   * @returns {Noise3D}
   */
  static continentNoise(planet) {
    const cached = continentCache.get(planet);
    if (cached !== undefined) return cached;
    const noise = createNoise3D(Cfg.Planet.PLANETS[planet].seed);
    continentCache.set(planet, noise);
    return noise;
  }

  /**
   * Bruit des crêtes de la planète (créé au premier appel, puis toujours le MÊME objet ; graine seed + 1,
   * S1 § 3 pour décorréler du bruit continental).
   * @param {number} planet
   * @returns {Noise3D}
   */
  static ridgeNoise(planet) {
    const cached = ridgeCache.get(planet);
    if (cached !== undefined) return cached;
    const noise = createNoise3D(Cfg.Planet.PLANETS[planet].seed + 1);
    ridgeCache.set(planet, noise);
    return noise;
  }

  /**
   * Normale unitaire sortante du relief brut (différences finies, S1 § 4 ; pas angulaire
   * Cfg.Terrain.NORMAL_EPSILON). dir n'a pas besoin d'être unitaire. Écrit dans out et le renvoie.
   * @param {number} planet
   * @param {Vector3} dir
   * @param {Vector3} out
   * @returns {Vector3}
   */
  static normalAt(planet, dir, out) {
    const epsilon = Cfg.Terrain.NORMAL_EPSILON / Cfg.Planet.RADIUS;
    const unitDir = scratchUnit.copy(dir);
    if (unitDir.length() < NULL_DIRECTION) return out.set(0, 1, 0);
    unitDir.normalize();

    const reference = Math.abs(unitDir.y) > 0.99 ? EAST_REFERENCE : UP_REFERENCE;
    scratchTangent1.crossVectors(reference, unitDir).normalize();
    scratchTangent2.crossVectors(unitDir, scratchTangent1).normalize();

    ReliefRawSim._surfacePoint(planet, unitDir, scratchTangent1, epsilon, 1, scratchPointA);
    ReliefRawSim._surfacePoint(planet, unitDir, scratchTangent1, epsilon, -1, scratchPointB);
    scratchDelta1.subVectors(scratchPointA, scratchPointB);
    ReliefRawSim._surfacePoint(planet, unitDir, scratchTangent2, epsilon, 1, scratchPointA);
    ReliefRawSim._surfacePoint(planet, unitDir, scratchTangent2, epsilon, -1, scratchPointB);
    scratchDelta2.subVectors(scratchPointA, scratchPointB);

    const normal = scratchDelta1.cross(scratchDelta2);
    if (normal.lengthSq() < NULL_DIRECTION) return out.copy(unitDir);
    if (normal.dot(unitDir) < 0) normal.negate();
    return out.copy(normal.normalize());
  }

  /**
   * Point de surface (R + hauteur) dans la direction unitaire décalée de ±tangent × pas angulaire.
   * @param {number} planet
   * @param {Vector3} unitDir direction normalisée
   * @param {Vector3} tangent décalage tangent (normé)
   * @param {number} epsilon pas angulaire (rad)
   * @param {number} sign +1 ou −1
   * @param {Vector3} out
   * @returns {void}
   */
  static _surfacePoint(planet, unitDir, tangent, epsilon, sign, out) {
    const offset = epsilon * sign;
    const direction = scratchDirection.set(
      unitDir.x + tangent.x * offset,
      unitDir.y + tangent.y * offset,
      unitDir.z + tangent.z * offset,
    ).normalize();
    const radius = Cfg.Planet.RADIUS + ReliefRawSim.heightAt(planet, direction);
    out.copy(direction).multiplyScalar(radius);
  }

  /**
   * Biome d'un point (S1 § 4 biomeAt) : hauteur (m), pente et latitude en radians. Renvoie une valeur de
   * Ids.Biome. Ordre des tests (S1 § 4) : sous la mer → SEABED ; au-dessus de la ligne de neige
   * (abattue vers les pôles) → SNOW ; pente > ROCK_SLOPE → ROCK ; hauteur < SAND_MAX_HEIGHT → SAND ;
   * sinon GRASS.
   * @param {number} height
   * @param {number} slope pente (rad, angle avec la verticale)
   * @param {number} latitude latitude (rad)
   * @returns {number} valeur de Ids.Biome
   */
  static biomeAt(height, slope, latitude) {
    const terrain = Cfg.Terrain;
    if (height < 0) return Ids.Biome.SEABED;
    const snowLine = terrain.SNOW_MIN_HEIGHT - terrain.SNOW_POLAR_DROP * Math.abs(Math.sin(latitude));
    if (height >= snowLine) return Ids.Biome.SNOW;
    if (slope > terrain.ROCK_SLOPE) return Ids.Biome.ROCK;
    if (height < terrain.SAND_MAX_HEIGHT) return Ids.Biome.SAND;
    return Ids.Biome.GRASS;
  }

  /**
   * Fractions (0..1) de chaque biome sur samples directions uniformes tirées avec seedValue ; index = Ids.Biome
   * (ordre SEABED, SAND, GRASS, ROCK, SNOW). Alloue (test et critère de sortie, hors boucle chaude).
   * @param {number} planet
   * @param {number} samples
   * @param {number} seedValue
   * @returns {Float32Array}
   */
  static biomeFractions(planet, samples, seedValue) {
    const fractions = new Float32Array(5);
    if (samples <= 0) return fractions;
    const random = MathSim.mulberry32(seedValue);
    const direction = new THREE.Vector3();
    const normal = new THREE.Vector3();
    for (let index = 0; index < samples; index += 1) {
      const vertical = 2 * random() - 1;
      const azimuth = 2 * Math.PI * random();
      const horizontal = Math.sqrt(1 - vertical * vertical);
      direction.set(horizontal * Math.cos(azimuth), vertical, horizontal * Math.sin(azimuth));
      const height = ReliefRawSim.heightAt(planet, direction);
      ReliefRawSim.normalAt(planet, direction, normal);
      const slope = Math.acos(Math.min(1, Math.max(-1, normal.dot(direction))));
      const latitude = Math.atan2(Math.abs(direction.y), Math.hypot(direction.x, direction.z));
      fractions[ReliefRawSim.biomeAt(height, slope, latitude)] += 1 / samples;
    }
    return fractions;
  }
}
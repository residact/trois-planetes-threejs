// Gravité newtonienne sommée (S2 § 4, spec S2-vol-physique). Module PUR : aucun DOM, aucune scène, aucun
// renderer ; aucune allocation par appel (temporaires au niveau du module).
// Choix M2 : PAS de géante gazeuse Tempestas (elle arrive au Jalon M7, spec § 5) — la somme porte uniquement
// sur les 3 planètes de Cfg.Gravity.PLANETS ; computeEnvironment laisse gasDensity = 0.
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";
import { FlightSim } from "./flight_sim.js";

/**
 * @typedef {import("../core/types/flight_env.js").FlightEnv} FlightEnv
 */

/** Rayon au niveau de la mer (m), commun aux 3 planètes (Cfg.Planet.RADIUS). */
const RADIUS = Cfg.Planet.RADIUS;
/** Distance minimale au centre pour la loi en 1/r² (m) : RADIUS × R_MIN_FACTOR (gravité ≤ 4 × g0). */
const R_MIN = RADIUS * Cfg.Gravity.R_MIN_FACTOR;
/** En dessous de cette distance au centre, la planète est ignorée (évite le NaN au centre exact). */
const CENTER_EPSILON = 1e-9;

/** Centre et g0 des planètes, Vector3 précalculés au chargement du module (plus d'allocation par appel). */
const PLANET_BODIES = Cfg.Gravity.PLANETS.map((planet) => ({
  center: new THREE.Vector3().fromArray(planet.center),
  g0: planet.g0,
}));

/** Temporaires de module réutilisés (aucune allocation par appel). */
const scratchToCenter = new THREE.Vector3();
const scratchCenter = new THREE.Vector3();

/**
 * smoothstep (S1 § 3) : t = clamp((x−e0)/(e1−e0), 0, 1), t²(3−2t) ; dégénéré (e1 ≤ e0) :
 * 0 sous e0, 1 au-dessus.
 * @param {number} edge0 borne basse
 * @param {number} edge1 borne haute
 * @param {number} value valeur à lisser
 * @returns {number} dans [0, 1]
 */
function smoothstep(edge0, edge1, value) {
  if (edge1 <= edge0) return value < edge0 ? 0 : 1;
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Centre de la planète id dans out. Id inconnu (hors table, non entier, négatif) → origine (0,0,0),
 * jamais d'exception.
 * @param {number} id index dans Cfg.Gravity.PLANETS (même ordre que Planet.PLANETS)
 * @param {THREE.Vector3} out vecteur réutilisé
 * @returns {void}
 */
export function planetCenter(id, out) {
  const body = Number.isInteger(id) && id >= 0 && id < PLANET_BODIES.length ? PLANET_BODIES[id] : null;
  if (body === null) {
    out.set(0, 0, 0);
    return;
  }
  out.copy(body.center);
}

/**
 * Planète dont le centre est le plus proche de pos, ou null si le plus proche centre est à plus de
 * Cfg.Planet.SOI_RADIUS (3000 m).
 * @param {THREE.Vector3} pos position (monde)
 * @returns {number|null} index dans Cfg.Gravity.PLANETS, ou null
 */
export function nearestPlanet(pos) {
  let bestId = null;
  let bestDistance = Infinity;
  for (let id = 0; id < PLANET_BODIES.length; id += 1) {
    const distance = pos.distanceTo(PLANET_BODIES[id].center);
    if (distance < bestDistance) {
      bestDistance = distance;
      bestId = id;
    }
  }
  return bestDistance > Cfg.Planet.SOI_RADIUS ? null : bestId;
}

/**
 * Gravité en pos : SOMME sur toutes les planètes (même hors sphère d'influence) de
 * g0 × (R/r)² × m(r) dirigée vers le centre ; r borné à R × R_MIN_FACTOR (500 m) en minimum (≤ 4 × g0) ;
 * r < 1e-9 → planète ignorée ; m(r) = 1 + (SPACE_MUL − 1) × smoothstep(ATMOSPHERE_RADIUS,
 * ATMOSPHERE_RADIUS + BLEND, r) (la « fronde » : 1 jusqu'à 1600 m, SPACE_MUL à partir de 2000 m).
 * Écrit dans out (aucune allocation). Fonction d'état : ne dépend pas du pas de simulation.
 * @param {THREE.Vector3} pos position (monde)
 * @param {THREE.Vector3} out vecteur réutilisé, écrasé (jamais alloué)
 * @returns {void}
 */
export function gravityAt(pos, out) {
  out.set(0, 0, 0);
  const atmosphereRadius = Cfg.Gravity.ATMOSPHERE_RADIUS;
  const spaceMul = Cfg.Gravity.SPACE_MUL;
  for (const body of PLANET_BODIES) {
    scratchToCenter.subVectors(body.center, pos);
    const r = scratchToCenter.length();
    if (r < CENTER_EPSILON) continue;
    const rClamped = Math.max(r, R_MIN);
    const multiplier = 1 + (spaceMul - 1)
      * smoothstep(atmosphereRadius, atmosphereRadius + Cfg.Gravity.BLEND, r);
    const magnitude = (body.g0 * RADIUS * RADIUS) / (rClamped * rClamped) * multiplier;
    out.addScaledVector(scratchToCenter, magnitude / r);
  }
}

/**
 * Environnement de vol en pos : planet = nearestPlanet (−1 si null, convention FlightEnv) ;
 * gravity = gravityAt (jamais supposée nulle hors sphère d'influence) ; si aucune planète : altitude
 * Infinity, airDensity 0 ; sinon altitude = |pos − centre| − RADIUS (au-dessus de la MER) et
 * airDensity = FlightSim.airDensity(altitude). out.gravity reste le même objet (aucune allocation).
 * @param {THREE.Vector3} pos position (monde)
 * @param {FlightEnv} out environnement réutilisé
 * @returns {void}
 */
export function computeEnvironment(pos, out) {
  const planet = nearestPlanet(pos);
  gravityAt(pos, out.gravity);
  out.gasDensity = 0; // M2 : pas de géante gazeuse (Tempestas = M7, spec § 5).
  if (planet === null) {
    out.planet = -1;
    out.altitude = Infinity;
    out.airDensity = 0;
    return;
  }
  planetCenter(planet, scratchCenter);
  const altitude = pos.distanceTo(scratchCenter) - RADIUS;
  out.planet = planet;
  out.altitude = altitude;
  out.airDensity = FlightSim.airDensity(altitude);
}
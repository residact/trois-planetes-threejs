// Assistance de vol (spec S2-vol-physique § 7, T-0048) : encadre un pas de FlightSim.step pour le joueur.
// Décollage assisté (poussée réduite), suivi d'horizon (atmosphère seule, correctif T-186), garde au sol,
// limiteur de descente et demande des nacelles (PodDemand) avec freinage cohérent (brakeDemand).
// Pure : ni DOM, ni scène. Active seulement si state.flightAssist ET une planète proche (env.planet ≥ 0 ;
// −1 ou null = espace). La mémoire (AssistMemory) et la demande (PodDemand) sont fournies par l'appelant :
// aucun état global. Vecteurs/quaternions temporaires au niveau du module : aucune allocation par appel.
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";
import { MathSim } from "./math_sim.js";
import { ReliefRawSim } from "./relief_raw_sim.js";

/**
 * @typedef {{prevUp: THREE.Vector3, takingOff: boolean}} AssistMemory
 * @typedef {{forward: number, up: number, roll: number, main: number}} PodDemand
 * @typedef {import("../core/types/ship_state.js").ShipState} ShipState
 * @typedef {import("../core/types/ship_controls.js").ShipControls} ShipControls
 * @typedef {import("../core/types/flight_env.js").FlightEnv} FlightEnv
 */

/** Norme au carré sous laquelle un vecteur est considéré nul (aucun suivi d'horizon). */
const NULL_VECTOR_SQ = 1e-12;
/** Vitesse au carré (m/s)² sous laquelle le freinage cohérent ne fait rien. */
const MIN_BRAKE_SPEED_SQ = 1;

const scratchUp = new THREE.Vector3();
const scratchDirection = new THREE.Vector3();
const scratchLookAhead = new THREE.Vector3();
const scratchBrake = new THREE.Vector3();
const scratchTransport = new THREE.Quaternion();
const scratchInverse = new THREE.Quaternion();

/**
 * Planète proche : env.planet est un index valide (−1 ou null = espace, aucune assistance).
 * @param {FlightEnv} env
 * @returns {boolean}
 */
function hasPlanet(env) {
  return env.planet >= 0 && env.planet < Cfg.Planet.PLANETS.length;
}

/**
 * Verticale locale (centre planète → position, normalisée). Faux si le vecteur est nul (position au
 * centre) : l'appelant ne doit alors pas écraser mem.prevUp.
 * @param {number} planetIndex
 * @param {THREE.Vector3} position
 * @param {THREE.Vector3} out
 * @returns {boolean}
 */
function localUp(planetIndex, position, out) {
  out.copy(position).sub(Cfg.Planet.PLANETS[planetIndex].position);
  if (out.lengthSq() < NULL_VECTOR_SQ) return false;
  out.normalize();
  return true;
}

/**
 * Demande brute (FA OFF ou pas de planète) : thrust, lift et roll tels quels, réacteur max(0, thrust).
 * @param {ShipControls} controls
 * @param {PodDemand} demand
 * @returns {void}
 */
function fillRawDemand(controls, demand) {
  demand.forward = controls.thrust;
  demand.up = controls.lift;
  demand.roll = controls.roll;
  demand.main = Math.max(0, controls.thrust);
}

/**
 * Freinage cohérent (spec § 7.4) : renvoie true si la demande a été écrasée. Faux si FA OFF, thrust ≥ 0
 * ou |v|² < 1. Sinon k = −thrust et b = −v normalisée en repère vaisseau : nacelles et réacteur principal
 * reflètent la force réelle de freinage (vaisseau retourné, nez dans le sens de v : b.z < 0 → réacteur coupé).
 * @param {ShipState} state
 * @param {ShipControls} controls
 * @param {number} baseUp demande « up » avant écrasement
 * @param {PodDemand} demand
 * @returns {boolean}
 */
export function brakeDemand(state, controls, baseUp, demand) {
  if (!state.flightAssist || controls.thrust >= 0) return false;
  const speedSq = state.velocity.lengthSq();
  if (speedSq < MIN_BRAKE_SPEED_SQ) return false;
  const strength = -controls.thrust;
  scratchInverse.copy(state.quaternion).invert();
  scratchBrake.copy(state.velocity).multiplyScalar(-1 / Math.sqrt(speedSq)).applyQuaternion(scratchInverse);
  demand.forward = scratchBrake.z * strength;
  demand.up = MathSim.clampRange(baseUp + scratchBrake.y * strength, -1, 1);
  demand.main = Math.max(0, scratchBrake.z) * strength;
  return true;
}

/**
 * Avant stepFlight : copie des commandes dans out (missile non copié, lu directement par l'appelant),
 * mémorisation de la verticale locale, puis décollage assisté (thrust × TAKEOFF_THRUST_SCALE tant que
 * l'altitude n'a pas atteint GROUND_CLEARANCE). Poussée négative jamais écrasée.
 * @param {ShipState} state
 * @param {ShipControls} controls
 * @param {FlightEnv} env
 * @param {number} altitudeAboveSurface mètres au-dessus du sol
 * @param {AssistMemory} mem
 * @param {ShipControls} out
 * @returns {void}
 */
export function preFlightAssist(state, controls, env, altitudeAboveSurface, mem, out) {
  out.thrust = controls.thrust;
  out.strafe = controls.strafe;
  out.lift = controls.lift;
  out.pitch = controls.pitch;
  out.yaw = controls.yaw;
  out.roll = controls.roll;
  out.boost = controls.boost;
  out.fire = controls.fire;
  out.interact = controls.interact;
  out.missile = false;
  if (!hasPlanet(env)) {
    mem.takingOff = false;
    return;
  }
  if (localUp(env.planet, state.position, scratchUp)) mem.prevUp.copy(scratchUp);
  if (!state.flightAssist) {
    mem.takingOff = false;
    return;
  }
  if (state.landed && (controls.thrust > 0 || controls.lift > 0)) mem.takingOff = true;
  if (mem.takingOff && altitudeAboveSurface >= Cfg.Assist.GROUND_CLEARANCE) mem.takingOff = false;
  if (mem.takingOff && out.thrust > 0) out.thrust *= Cfg.Assist.TAKEOFF_THRUST_SCALE;
}

/**
 * Suivi d'horizon (spec § 7.4 a) : atmosphère (airDensity > 0), non posé, prevUp non nul → q ← T·q et
 * v ← T·v avec T = rotation(prevUp → dir). Dans le vide : ni attitude ni vitesse tournées (T-186).
 * @param {ShipState} state
 * @param {FlightEnv} env
 * @param {AssistMemory} mem
 * @param {THREE.Vector3} direction verticale locale normalisée
 * @returns {void}
 */
function applyHorizonFollow(state, env, mem, direction) {
  if (env.airDensity <= 0 || mem.prevUp.lengthSq() < NULL_VECTOR_SQ) return;
  scratchUp.copy(mem.prevUp).normalize();
  scratchTransport.setFromUnitVectors(scratchUp, direction);
  state.quaternion.premultiply(scratchTransport);
  state.velocity.applyQuaternion(scratchTransport);
}

/**
 * Garde au sol (spec § 7.4 b) : non posé, altitude ≥ hauteur de contact, (thrust > 0 et lift ≥ 0) ou
 * takingOff → cible de montée min(GROUND_CLIMB_SPEED, (R + relief + GROUND_CLEARANCE − r) / GROUND_RESPONSE) ;
 * si la vitesse radiale est plus basse, elle est relevée (guardPushed). Sans effet si dt ≤ 0.
 * @param {ShipState} state
 * @param {ShipControls} controls
 * @param {number} altitude mètres au-dessus de la mer
 * @param {AssistMemory} mem
 * @param {number} dt
 * @param {THREE.Vector3} direction verticale locale normalisée
 * @param {number} centerDistance mètres du centre
 * @param {number} planetIndex
 * @returns {boolean} guardPushed
 */
function applyGroundGuard(state, controls, altitude, mem, dt, direction, centerDistance, planetIndex) {
  if (dt <= 0) return false;
  const contactHeight = state.gearDown ? Cfg.Landing.GEAR_HEIGHT : Cfg.Landing.BELLY_HEIGHT;
  const climbing = controls.thrust > 0 && controls.lift >= 0;
  if (altitude < contactHeight || (!climbing && !mem.takingOff)) return false;
  const groundHere = ReliefRawSim.heightAt(planetIndex, direction);
  scratchLookAhead.copy(state.velocity).multiplyScalar(Cfg.Assist.GROUND_LOOK_AHEAD).add(state.position);
  scratchLookAhead.sub(Cfg.Planet.PLANETS[planetIndex].position).normalize();
  const groundAhead = ReliefRawSim.heightAt(planetIndex, scratchLookAhead);
  const ground = Math.max(0, groundHere, groundAhead);
  const target = Math.min(Cfg.Assist.GROUND_CLIMB_SPEED,
    (Cfg.Planet.RADIUS + ground + Cfg.Assist.GROUND_CLEARANCE - centerDistance) / Cfg.Assist.GROUND_RESPONSE);
  const radialSpeed = state.velocity.dot(direction);
  if (radialSpeed >= target) return false;
  state.velocity.addScaledVector(direction, target - radialSpeed);
  return true;
}

/**
 * Limiteur de descente (spec § 7.4 c, non posé) : vitesse radiale ≥ −max(DESCENT_MIN_SPEED,
 * (altitude − GEAR_HEIGHT) × DESCENT_RATE) ; la composante radiale seule est corrigée. Sans effet si dt ≤ 0.
 * @param {ShipState} state
 * @param {number} altitude mètres au-dessus de la mer
 * @param {number} dt
 * @param {THREE.Vector3} direction verticale locale normalisée
 * @returns {void}
 */
function applyDescentLimiter(state, altitude, dt, direction) {
  if (dt <= 0) return;
  const minRadialSpeed = -Math.max(Cfg.Assist.DESCENT_MIN_SPEED,
    (altitude - Cfg.Landing.GEAR_HEIGHT) * Cfg.Assist.DESCENT_RATE);
  const radialSpeed = state.velocity.dot(direction);
  if (radialSpeed < minRadialSpeed) state.velocity.addScaledVector(direction, minRadialSpeed - radialSpeed);
}

/**
 * Demande des nacelles FA ON planète (spec § 7.4 d) : survol = |g| / THRUST_VERTICAL, climb = 1 si
 * garde au sol poussée ou décollage, forward réduit pendant le décollage, up borné à [−1, 1].
 * @param {ShipState} state
 * @param {ShipControls} controls
 * @param {FlightEnv} env
 * @param {AssistMemory} mem
 * @param {boolean} guardPushed
 * @param {PodDemand} demand
 * @returns {void}
 */
function fillPodDemand(state, controls, env, mem, guardPushed, demand) {
  const hover = env.gravity.length() / Cfg.Ship.THRUST_VERTICAL;
  const climb = guardPushed || mem.takingOff ? 1 : 0;
  const forward = mem.takingOff && controls.thrust > 0
    ? controls.thrust * Cfg.Assist.TAKEOFF_THRUST_SCALE
    : (controls.thrust < 0 && state.velocity.lengthSq() < MIN_BRAKE_SPEED_SQ ? 0 : controls.thrust);
  demand.forward = forward;
  demand.up = MathSim.clampRange(controls.lift + hover + climb, -1, 1);
  demand.roll = controls.roll;
  demand.main = Math.max(0, forward);
}

/**
 * Après stepFlight : suivi d'horizon (atmosphère), garde au sol, limiteur de descente, puis demande des
 * nacelles (posé → tout à 0 ; FA ON planète → demande assistée ; FA OFF ou espace → demande brute).
 * @param {ShipState} state
 * @param {ShipControls} controls
 * @param {FlightEnv} env
 * @param {number} altitude mètres au-dessus de la mer
 * @param {AssistMemory} mem
 * @param {number} dt
 * @param {PodDemand} demand
 * @returns {void}
 */
export function postFlightAssist(state, controls, env, altitude, mem, dt, demand) {
  if (!hasPlanet(env) || !state.flightAssist) {
    fillRawDemand(controls, demand);
    brakeDemand(state, controls, demand.up, demand);
    return;
  }
  if (state.landed) {
    demand.forward = 0;
    demand.up = 0;
    demand.roll = 0;
    demand.main = 0;
    return;
  }
  const planetIndex = env.planet;
  scratchDirection.copy(state.position).sub(Cfg.Planet.PLANETS[planetIndex].position);
  const centerDistance = scratchDirection.length();
  scratchDirection.normalize();
  applyHorizonFollow(state, env, mem, scratchDirection);
  const guardPushed = applyGroundGuard(
    state, controls, altitude, mem, dt, scratchDirection, centerDistance, planetIndex);
  applyDescentLimiter(state, altitude, dt, scratchDirection);
  fillPodDemand(state, controls, env, mem, guardPushed, demand);
  brakeDemand(state, controls, demand.up, demand);
}
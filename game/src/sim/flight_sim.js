// Physique de vol d'un vaisseau, joueur et IA (S2 § 3, V-04 à V-06). Pure : aucune DOM, aucune scène, aucun
// renderer ; modifie state sur place, ne modifie jamais controls.
// Repère LOCAL glTF du vaisseau : avant = +Z, haut = +Y, droite = −X. Cible de vitesse angulaire FA ON
// (S2 § 0.1) : x = −pitch × pitchRate, y = −yaw × yawRate, z = +roll × rollRate (FA OFF : mêmes signes × accel × dt).
// Implémentés : J1-05 (T-0016) playerParams, airDensity, maxSpeed ; J1-06 (T-0018) step (posé, updateBoost,
// updateRotation) ; J1-07 (T-0019) updateTranslation (étapes d → i). Ne change aucune signature.
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";
import { FlightParams } from "../core/types/flight_params.js";
import { ShipControls } from "../core/types/ship_controls.js";
import { MathSim } from "./math_sim.js";

/**
 * @typedef {import("../core/types/ship_state.js").ShipState} ShipState
 * @typedef {import("../core/types/flight_env.js").FlightEnv} FlightEnv
 */

const AXIS_BOUND = 1; // les axes de commande sont bornés à [−1, 1] (S2 § 3.4)
const BOOST_EPSILON = 1e-6; // tolérance de la jauge de turbo (S2 § 3.4 b)

/** Temporaires de module réutilisés par step, updateRotation et updateTranslation (aucune allocation par pas). */
const boundedControls = new ShipControls();
const scratchRotation = new THREE.Quaternion();
const scratchLocalVelocity = new THREE.Vector3();
const scratchLocalGravity = new THREE.Vector3();
const scratchWorldThrust = new THREE.Vector3();
const scratchNose = new THREE.Vector3();
const scratchSteeredVelocity = new THREE.Vector3();
const scratchInverseQuat = new THREE.Quaternion();

/**
 * Freinage intelligent (S2 § 3.4 f) : décélération toujours opposée à la VITESSE RÉELLE, quelle que soit
 * l'orientation (bonus × (1 + RETRO_BRAKE_BONUS × retro) si le nez est opposé à la vitesse), jamais de marche
 * arrière. Modifie velocity sur place ; vitesse nulle → rien (pas de NaN).
 * @param {ShipState} state
 * @param {ShipControls} controls
 * @param {FlightParams} params
 * @param {boolean} boosting
 * @param {number} dt
 * @returns {void}
 */
function applySmartBrake(state, controls, params, boosting, dt) {
  const speed = state.velocity.length();
  if (speed === 0) return;
  scratchNose.set(0, 0, 1).applyQuaternion(state.quaternion);
  const retro = Math.max(0, -scratchNose.dot(state.velocity) / speed);
  const deceleration = -controls.thrust * Cfg.Ship.BRAKE_ACCEL * (1 + Cfg.Ship.RETRO_BRAKE_BONUS * retro)
    * (boosting ? params.boostMultiplier : 1) * dt;
  state.velocity.multiplyScalar(Math.max(0, speed - deceleration) / speed);
}

export class FlightSim {
  /**
   * Paramètres du joueur au niveau moteur level (borné 0..3, arrondi). Multiplie par
   * Cfg.Upgrades.TRACKS.engine.values[level] : thrustMain, thrustVertical, thrustLateral,
   * maxSpeedAtmo, maxSpeedSpace. Autres champs : valeurs par défaut de FlightParams. Niveau 2 → thrustMain 84.
   * Alloue (hors boucle chaude : appelé aux achats d'amélioration).
   * @param {number} level niveau moteur (borné 0..3, arrondi)
   * @returns {FlightParams}
   */
  static playerParams(level) {
    const clamped = Math.min(3, Math.max(0, Math.round(level)));
    const multiplier = Cfg.Upgrades.TRACKS.engine.values[clamped];
    const params = new FlightParams();
    params.thrustMain *= multiplier;
    params.thrustVertical *= multiplier;
    params.thrustLateral *= multiplier;
    params.maxSpeedAtmo *= multiplier;
    params.maxSpeedSpace *= multiplier;
    return params;
  }

  /**
   * Densité de l'air à une altitude (m au-dessus de la mer) : < 0 → 1 ; > Cfg.Air.CEILING → 0 ;
   * sinon exp(−altitude / Cfg.Air.SCALE_HEIGHT).
   * @param {number} altitude mètres au-dessus de la mer
   * @returns {number} densité relative de l'air, dans [0, 1]
   */
  static airDensity(altitude) {
    if (altitude < 0) return 1;
    if (altitude > Cfg.Air.CEILING) return 0;
    return Math.exp(-altitude / Cfg.Air.SCALE_HEIGHT);
  }

  /**
   * Vitesse max (m/s) : densité > 0 → lerp(maxSpeedSpace, maxSpeedAtmo, min(1, density / Cfg.Ship.ATMO_FULL_DENSITY))
   * (pas de turbo dans l'air) ; densité 0 → maxSpeedSpace × (boostMultiplier si boosting, sinon 1).
   * @param {FlightParams} params paramètres du vaisseau
   * @param {number} density densité de l'air (FlightSim.airDensity)
   * @param {boolean} boosting turbo actif (agit seulement dans le vide)
   * @returns {number} vitesse max en m/s
   */
  static maxSpeed(params, density, boosting) {
    if (density > 0) {
      const blend = Math.min(1, density / Cfg.Ship.ATMO_FULL_DENSITY);
      return params.maxSpeedSpace + (params.maxSpeedAtmo - params.maxSpeedSpace) * blend;
    }
    return params.maxSpeedSpace * (boosting ? params.boostMultiplier : 1);
  }

  /**
   * Un pas de vol (S2 § 3.4, étapes a → i), modifie state sur place. Ne modifie pas controls.
   * Ordre : commandes bornées à [−1, 1] (copie dans un temporaire de module) → a. posé → b. updateBoost →
   * c. updateRotation → d…i. updateTranslation (boosting vient de updateBoost).
   * @param {ShipState} state
   * @param {ShipControls} controls
   * @param {FlightParams} params
   * @param {FlightEnv} env
   * @param {number} dt
   * @returns {void}
   */
  static step(state, controls, params, env, dt) {
    boundedControls.copyFrom(controls);
    boundedControls.thrust = MathSim.clampRange(boundedControls.thrust, -AXIS_BOUND, AXIS_BOUND);
    boundedControls.strafe = MathSim.clampRange(boundedControls.strafe, -AXIS_BOUND, AXIS_BOUND);
    boundedControls.lift = MathSim.clampRange(boundedControls.lift, -AXIS_BOUND, AXIS_BOUND);
    boundedControls.pitch = MathSim.clampRange(boundedControls.pitch, -AXIS_BOUND, AXIS_BOUND);
    boundedControls.yaw = MathSim.clampRange(boundedControls.yaw, -AXIS_BOUND, AXIS_BOUND);
    boundedControls.roll = MathSim.clampRange(boundedControls.roll, -AXIS_BOUND, AXIS_BOUND);
    // a. Posé sans commande : vitesses à zéro, retour immédiat (pas de recharge de boost non plus) ;
    // le sol stabilise la position. Sinon décollage et on continue.
    if (state.landed) {
      if (boundedControls.thrust === 0 && boundedControls.strafe === 0 && boundedControls.lift === 0) {
        state.velocity.set(0, 0, 0);
        state.angularVelocity.set(0, 0, 0);
        return;
      }
      state.landed = false;
    }
    // b. Turbo, c. rotation, puis d…i. traduction (poussée, assistance, limiteurs, position).
    const boosting = FlightSim.updateBoost(state, boundedControls, params, env, dt);
    FlightSim.updateRotation(state, boundedControls, params, dt);
    FlightSim.updateTranslation(state, boundedControls, params, env, boosting, dt);
  }

  /**
   * Étape b (turbo) : met à jour la jauge, renvoie vrai si le turbo agit pendant ce pas.
   * controls est déjà borné. Le turbo n'agit que dans le vide (densité d'air nulle) ; après épuisement,
   * recharge complète obligatoire avant de relancer (hystérésis, S2 § 3.4 b).
   * @param {ShipState} state
   * @param {ShipControls} controls
   * @param {FlightParams} params
   * @param {FlightEnv} env
   * @param {number} dt
   * @returns {boolean}
   */
  static updateBoost(state, controls, params, env, dt) {
    const boosting = controls.boost && env.airDensity === 0 && !state.boostDepleted && state.boostRemaining > 0;
    if (boosting) {
      state.boostRemaining -= dt;
      if (state.boostRemaining <= BOOST_EPSILON) {
        state.boostRemaining = 0;
        state.boostDepleted = true;
      }
    } else {
      state.boostRemaining += (dt * params.boostDuration) / params.boostRecharge;
      if (state.boostRemaining >= params.boostDuration - BOOST_EPSILON) {
        state.boostRemaining = params.boostDuration;
        state.boostDepleted = false;
      }
    }
    return boosting;
  }

  /**
   * Étape c (rotation, repère local) : vitesse angulaire selon l'assistance (cible S2 § 0.1), puis intégration
   * du quaternion (MathSim.integrateRotation, temporaire de module). controls est déjà borné.
   * FA ON : ω fond vers la cible (−pitch × pitchRate, −yaw × yawRate, +roll × rollRate) à accel × dt près
   * (déjà sous la borne). FA OFF : accumulation pure ω −= pitch × pitchAccel × dt (mêmes signes), puis bornage
   * DUR à la fin du pas : chaque composante de ω reste dans ±2 × le rate de l'axe (S2 § 3.4 c).
   * @param {ShipState} state
   * @param {ShipControls} controls
   * @param {FlightParams} params
   * @param {number} dt
   * @returns {void}
   */
  static updateRotation(state, controls, params, dt) {
    const omega = state.angularVelocity;
    if (state.flightAssist) {
      omega.x = MathSim.approach(omega.x, -controls.pitch * params.pitchRate, params.pitchAccel * dt);
      omega.y = MathSim.approach(omega.y, -controls.yaw * params.yawRate, params.yawAccel * dt);
      omega.z = MathSim.approach(omega.z, controls.roll * params.rollRate, params.rollAccel * dt);
    } else {
      omega.x -= controls.pitch * params.pitchAccel * dt;
      omega.y -= controls.yaw * params.yawAccel * dt;
      omega.z += controls.roll * params.rollAccel * dt;
      // Bornage dur (S2 § 3.4 c) : ±2 × le rate de l'axe (le facteur 2 est une constante de la spec).
      omega.x = MathSim.clampRange(omega.x, -2 * params.pitchRate, 2 * params.pitchRate);
      omega.y = MathSim.clampRange(omega.y, -2 * params.yawRate, 2 * params.yawRate);
      omega.z = MathSim.clampRange(omega.z, -2 * params.rollRate, 2 * params.rollRate);
    }
    MathSim.integrateRotation(state.quaternion, omega, dt, scratchRotation);
    state.quaternion.copy(scratchRotation);
  }

  /**
   * Étapes d → i (S2 § 3.4) : d. poussée locale (ax = −strafe × thrustLateral, ay = lift × thrustVertical,
   * az = thrust × thrustMain, × reverseFactor si az < 0, × boostMultiplier en boost) ; e. assistance dans l'air
   * (FA ON : dérive latérale/verticale annulée à ASSIST_RESPONSE, gravité compensée sur les axes sans commande) ;
   * e2. dans le vide (FA ON, poussée avant) : la vitesse tourne vers le nez à SPACE_STEER_RATE ; f. intégration
   * de la vitesse (repère local → monde via le quaternion) + gravité + freinage intelligent (FA ON, thrust < 0) ;
   * g. traînée (dragAtmo × densité, dragSpace dans le vide, + géante gazeuse) ; h. frottement progressif au-delà
   * de maxSpeed en air (ATMO_BRAKE), garde de sécurité SAFETY_MAX_SPEED dans le vide ; i. position += vitesse × dt
   * (aucun saut). dt = 0 → état inchangé. controls est déjà borné ; boosting vient de updateBoost.
   * @param {ShipState} state
   * @param {ShipControls} controls
   * @param {FlightParams} params
   * @param {FlightEnv} env
   * @param {boolean} boosting
   * @param {number} dt
   * @returns {void}
   */
  static updateTranslation(state, controls, params, env, boosting, dt) {
    if (dt === 0) return;
    const density = env.airDensity;
    // d. poussée commandée, repère local.
    let ax = -controls.strafe * params.thrustLateral;
    let ay = controls.lift * params.thrustVertical;
    let az = controls.thrust * params.thrustMain * (controls.thrust < 0 ? params.reverseFactor : 1)
      * (boosting ? params.boostMultiplier : 1);
    const braking = state.flightAssist && controls.thrust < 0;
    if (state.flightAssist && density > 0) {
      // e. assistance (air seulement) : vitesses et gravité en repère local ; compense la dérive et la gravité.
      scratchInverseQuat.copy(state.quaternion).conjugate();
      scratchLocalVelocity.copy(state.velocity).applyQuaternion(scratchInverseQuat);
      scratchLocalGravity.copy(env.gravity).applyQuaternion(scratchInverseQuat);
      if (controls.strafe === 0) {
        ax = MathSim.clampRange(-scratchLocalVelocity.x / params.assistResponse - scratchLocalGravity.x,
          -params.thrustLateral, params.thrustLateral);
      }
      if (controls.lift === 0) {
        ay = MathSim.clampRange(-scratchLocalVelocity.y / params.assistResponse - scratchLocalGravity.y,
          -params.thrustVertical, params.thrustVertical);
      }
      if (controls.thrust === 0) {
        az = MathSim.clampRange(-scratchLocalGravity.z,
          -params.thrustMain * params.reverseFactor, params.thrustMain);
      }
    } else if (state.flightAssist && controls.thrust > 0) {
      // e2. vide, poussée avant : la direction de la vitesse tourne vers le nez, norme conservée.
      scratchNose.set(0, 0, 1).applyQuaternion(state.quaternion);
      MathSim.rotateTowards(state.velocity, scratchNose, Cfg.Ship.SPACE_STEER_RATE * dt, scratchSteeredVelocity);
      state.velocity.copy(scratchSteeredVelocity);
    }
    // f. intégration : poussée locale → monde, gravité, puis freinage intelligent (az forcé à 0 si freinage).
    if (braking) az = 0;
    scratchWorldThrust.set(ax, ay, az).applyQuaternion(state.quaternion);
    state.velocity.addScaledVector(scratchWorldThrust, dt);
    state.velocity.addScaledVector(env.gravity, dt);
    if (braking) applySmartBrake(state, controls, params, boosting, dt);
    // g. traînée : lerp space/atmo selon la densité, plus la traînée des nuages de la géante gazeuse.
    const drag = MathSim.lerpUnclamped(params.dragSpace, params.dragAtmo, density)
      + Cfg.GasGiant.DRAG * env.gasDensity;
    state.velocity.multiplyScalar(Math.max(0, 1 - drag * dt));
    // h. limiteurs : frottement progressif au-delà de maxSpeed en air (FA ON et OFF), garde de sécurité dans le vide.
    const speed = state.velocity.length();
    if (density > 0) {
      const ceiling = FlightSim.maxSpeed(params, density, boosting);
      if (speed > ceiling) {
        const friction = 1 - Cfg.Ship.ATMO_BRAKE * (0.35 + 0.65 * Math.sqrt(density)) * dt;
        state.velocity.multiplyScalar(Math.max(ceiling / speed, friction));
      }
    } else if (speed > params.safetyMaxSpeed) {
      state.velocity.setLength(params.safetyMaxSpeed);
    }
    // i. position : pas par pas, |Δposition| = |vitesse| × dt (aucun saut).
    state.position.addScaledVector(state.velocity, dt);
  }
}

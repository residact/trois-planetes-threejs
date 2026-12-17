// Physique de vol d'un vaisseau, joueur et IA (S2 § 3, V-04 à V-06). Pure : aucune DOM, aucune scène, aucun
// renderer ; modifie state sur place, ne modifie jamais controls.
// Repère LOCAL glTF du vaisseau : avant = +Z, haut = +Y, droite = −X. Cible de vitesse angulaire FA ON
// (S2 § 0.1) : x = −pitch × pitchRate, y = −yaw × yawRate, z = +roll × rollRate (FA OFF : mêmes signes × accel × dt).
// Implémentés : J1-05 (T-0016) playerParams, airDensity, maxSpeed ; J1-06 (T-0018) step (posé, updateBoost,
// updateRotation). STUB restant : J1-07 (updateTranslation, étapes d → i) ; son appel dans step sera branché
// par ce ticket (le stub journaliserait une erreur par pas tant qu'il n'est pas implémenté).
// Ne change aucune signature.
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

/** Temporaires de module réutilisés par step et updateRotation (aucune allocation par pas). */
const boundedControls = new ShipControls();
const scratchRotation = new THREE.Quaternion();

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
   * c. updateRotation → d…i. updateTranslation (branché par le ticket J1-07).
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
    // b. Turbo puis c. rotation (les étapes d → i restent au ticket J1-07).
    FlightSim.updateBoost(state, boundedControls, params, env, dt);
    FlightSim.updateRotation(state, boundedControls, params, dt);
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
   * FA ON : ω fond vers la cible (−pitch × pitchRate, −yaw × yawRate, +roll × rollRate) à accel × dt près.
   * FA OFF : accumulation pure ω −= pitch × pitchAccel × dt (mêmes signes), intégration inertielle.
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
    }
    MathSim.integrateRotation(state.quaternion, omega, dt, scratchRotation);
    state.quaternion.copy(scratchRotation);
  }

  /**
   * Étapes d → i (poussée locale ax = −strafe × thrustLateral, ay = lift × thrustVertical, az = thrust × thrustMain ;
   * assistance dans l'air ; redirection dans le vide ; freinage intelligent ; traînée ; limiteurs ; position).
   * controls est déjà borné ; boosting vient de updateBoost.
   * @param {ShipState} _state
   * @param {ShipControls} _controls
   * @param {FlightParams} _params
   * @param {FlightEnv} _env
   * @param {boolean} _boosting
   * @param {number} _dt
   * @returns {void}
   */
  static updateTranslation(_state, _controls, _params, _env, _boosting, _dt) {
    console.error("non implémenté : ticket J1-07");
  }
}

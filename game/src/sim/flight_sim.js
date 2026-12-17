// Physique de vol d'un vaisseau, joueur et IA (S2 § 3, V-04 à V-06). Pure : aucune DOM, aucune scène, aucun
// renderer ; modifie state sur place, ne modifie jamais controls.
// Repère LOCAL glTF du vaisseau : avant = +Z, haut = +Y, droite = −X. Cible de vitesse angulaire FA ON
// (S2 § 0.1) : x = −pitch × pitchRate, y = −yaw × yawRate, z = +roll × rollRate (FA OFF : mêmes signes × accel × dt).
// STUB (contrat J1-01). Implémentés (J1-05 / T-0016) : playerParams, airDensity, maxSpeed.
// STUBS restants : J1-06 (step : posé + updateBoost + updateRotation), J1-07 (updateTranslation).
// Ne change aucune signature.
// Les types ne sont importés qu'en JSDoc (import(...)) : seul FlightParams est utilisé à l'exécution.
import { Cfg } from "../core/cfg.js";
import { FlightParams } from "../core/types/flight_params.js";

/**
 * @typedef {import("../core/types/ship_controls.js").ShipControls} ShipControls
 * @typedef {import("../core/types/ship_state.js").ShipState} ShipState
 * @typedef {import("../core/types/flight_env.js").FlightEnv} FlightEnv
 */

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
   * c. updateRotation → d…i. updateTranslation.
   * @param {ShipState} _state
   * @param {ShipControls} _controls
   * @param {FlightParams} _params
   * @param {FlightEnv} _env
   * @param {number} _dt
   * @returns {void}
   */
  static step(_state, _controls, _params, _env, _dt) {
    console.error("non implémenté : ticket J1-06");
  }

  /**
   * Étape b (turbo) : met à jour la jauge, renvoie vrai si le turbo agit pendant ce pas.
   * controls est déjà borné.
   * @param {ShipState} _state
   * @param {ShipControls} _controls
   * @param {FlightParams} _params
   * @param {FlightEnv} _env
   * @param {number} _dt
   * @returns {boolean}
   */
  static updateBoost(_state, _controls, _params, _env, _dt) {
    console.error("non implémenté : ticket J1-06");
    return false;
  }

  /**
   * Étape c (rotation, repère local) : vitesse angulaire selon l'assistance (cible S2 § 0.1), puis intégration
   * du quaternion (MathSim.integrateRotation, temporaire de module). controls est déjà borné.
   * @param {ShipState} _state
   * @param {ShipControls} _controls
   * @param {FlightParams} _params
   * @param {number} _dt
   * @returns {void}
   */
  static updateRotation(_state, _controls, _params, _dt) {
    console.error("non implémenté : ticket J1-06");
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

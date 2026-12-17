// Vaisseau du joueur (S2 § 8, V-12 partiel). Pas de corps rigide (D-02) : la sim (FlightSim) calcule vitesse,
// orientation ET position (FlightSim.step intègre DÉJÀ la position, étape i — Player ne la ré-intègre PAS) ;
// ce module applique ShipState au groupe three (interpolé entre deux pas via l'alpha du FixedStepper) et
// place le vaisseau via le relief pur (ReliefRawSim). J1 : vol seul (pas de contact sol/eau, J2).
// J2 ajoute PV, contact sol, train, signaux.
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";
import { ShipControls } from "../core/types/ship_controls.js";
import { ShipState } from "../core/types/ship_state.js";
import { FlightSim } from "../sim/flight_sim.js";
import { ReliefRawSim } from "../sim/relief_raw_sim.js";

/**
 * @typedef {import("../core/types/flight_env.js").FlightEnv} FlightEnv
 */

/** Temporaires de module (aucune allocation par pas) : placeAt, tangentBasis et setSpeed les partagent. */
const scratchDirection = new THREE.Vector3();
const scratchUp = new THREE.Vector3();
const scratchNorth = new THREE.Vector3();
const scratchRight = new THREE.Vector3();
const scratchForward = new THREE.Vector3();
const scratchBasis = new THREE.Matrix4();

/** Vertical monde de référence pour le « nord » (projection sur le plan tangent, S1 § 5). */
const WORLD_UP = new THREE.Vector3(0, 1, 0);

/** Seuil |up.y| au-delà duquel le nord local replie sur (0, 0, −1) (pôle, S2 § 8.3). */
const POLE_THRESHOLD = 0.99;

export class Player extends THREE.Group {
  constructor() {
    super();
    this.name = "Player";
    /** État physique (créé dans le constructeur, jamais remplacé). @type {ShipState} */
    this.state = new ShipState();
    /** Paramètres de vol, niveau moteur 0 au démarrage.
     * @type {import("../core/types/flight_params.js").FlightParams} */
    this.params = FlightSim.playerParams(0);
    /** Commandes du pas courant (copie, jamais l'objet de ShipInput). @type {ShipControls} */
    this.controls = new ShipControls();
  }

  /**
   * Copie les commandes champ par champ (aucune référence partagée avec l'objet source).
   * @param {ShipControls} c
   * @returns {void}
   */
  setControls(c) {
    this.controls.copyFrom(c);
  }

  /**
   * Place le vaisseau EN VOL au-dessus du sol (S2 § 8.3 placeAt) : altitude m au-dessus de max(relief, 0)
   * (ReliefRawSim), vitesse nulle, haut = verticale locale, nez = nord local (tangentBasis) ;
   * téléportation sans interpolation (snap de la caméra, gérée par main.js).
   * @param {number} planet valeur de Ids.Planet
   * @param {number} altitude mètres au-dessus de max(relief, 0)
   * @param {number} latDeg degrés (commandes de debug, JSON)
   * @param {number} lonDeg degrés
   * @returns {void}
   */
  placeAt(planet, altitude, latDeg, lonDeg) {
    if (!Number.isInteger(planet) || planet < 0 || planet >= Cfg.Planet.PLANETS.length) {
      console.error(`Player.placeAt : planète inconnue ${planet}`);
      return;
    }
    const latRad = THREE.MathUtils.degToRad(latDeg);
    const lonRad = THREE.MathUtils.degToRad(lonDeg);
    const cosLat = Math.cos(latRad);
    // Direction sphérique (S1 § 5) : (cos lat × sin lon, sin lat, cos lat × cos lon), repère local planète.
    scratchDirection.set(cosLat * Math.sin(lonRad), Math.sin(latRad), cosLat * Math.cos(lonRad));
    const ground = Math.max(ReliefRawSim.heightAt(planet, scratchDirection), 0);
    const distance = Cfg.Planet.RADIUS + ground + altitude;
    this.state.position.copy(Cfg.Planet.PLANETS[planet].position).addScaledVector(scratchDirection, distance);
    this.state.velocity.set(0, 0, 0);
    this.state.landed = false;
    Player.tangentBasis(scratchDirection, scratchBasis);
    this.state.quaternion.setFromRotationMatrix(scratchBasis);
    this.position.copy(this.state.position);
    this.quaternion.copy(this.state.quaternion);
  }

  /**
   * Place le vaisseau à une position et une orientation monde (banc d'essai, debug), vitesse nulle, en vol.
   * @param {THREE.Vector3} position
   * @param {THREE.Quaternion} quaternion
   * @returns {void}
   */
  placeAtTransform(position, quaternion) {
    this.state.position.copy(position);
    this.state.quaternion.copy(quaternion);
    this.state.velocity.set(0, 0, 0);
    this.state.landed = false;
    this.position.copy(position);
    this.quaternion.copy(quaternion);
  }

  /**
   * Vitesse speed (m/s) le long du nez (local +Z tourné par le quaternion), posé = faux.
   * @param {number} speed
   * @returns {void}
   */
  setSpeed(speed) {
    scratchForward.set(0, 0, 1).applyQuaternion(this.state.quaternion);
    this.state.velocity.copy(scratchForward).multiplyScalar(speed);
    this.state.landed = false;
  }

  /**
   * Norme de la vitesse (m/s).
   * @returns {number}
   */
  speed() {
    return this.state.velocity.length();
  }

  /**
   * Un pas de simulation : FlightSim.step(state, controls, params, env, dt). La position est intégrée par
   * FlightSim (étape i) : on ne la ré-intègre PAS. Puis recopie position et quaternion sur le groupe three.
   * Ne modifie pas controls.
   * @param {number} dt durée du pas (secondes)
   * @param {FlightEnv} env environnement local du vaisseau
   * @returns {void}
   */
  step(dt, env) {
    FlightSim.step(this.state, this.controls, this.params, env, dt);
    this.position.copy(this.state.position);
    this.quaternion.copy(this.state.quaternion);
  }

  /**
   * Base « haut = up, nez (+Z) = nord local » (S2 § 8.3, S1 § 5) : nord = projection de (0, 1, 0) sur le plan
   * tangent, repli sur (0, 0, −1) si |up.y| > 0,99. Colonnes : x = up × nord, y = up, z = nord. Orthonormée
   * (Gram-Schmidt), sans NaN. Écrit dans out et le renvoie.
   * @param {THREE.Vector3} up verticale locale (monde, normalisée)
   * @param {THREE.Matrix4} out
   * @returns {THREE.Matrix4}
   */
  static tangentBasis(up, out) {
    scratchUp.copy(up).normalize();
    if (Math.abs(scratchUp.y) > POLE_THRESHOLD) {
      scratchNorth.set(0, 0, -1);
    } else {
      scratchNorth.copy(WORLD_UP).addScaledVector(scratchUp, -scratchUp.dot(WORLD_UP));
      scratchNorth.normalize();
    }
    scratchRight.crossVectors(scratchUp, scratchNorth);
    return out.makeBasis(scratchRight, scratchUp, scratchNorth);
  }
}
// Soleil (S1 § 10) : DirectionalLight orientée selon la phase. J1 : phase fixe (Cfg.Base.START_SUN_PHASE) ;
// le cycle (Cfg.Sun.CYCLE_PERIOD) arrive au J3 avec SunPathSim. Nom de classe « SunLight » conservé de la
// référence (confusion évitée avec le bloc Cfg.Sun).
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";

export class SunLight extends THREE.DirectionalLight {
  constructor() {
    super(0xffffff, Cfg.Sun.INTENSITY);
    this.name = "SunLight";
    /** Direction monde unitaire VERS le soleil. @type {THREE.Vector3} */
    this.direction = new THREE.Vector3(0, 1, 0);
    /** Phase courante (0..1). */
    this.phase = 0;
    // La target (à l'origine) doit être dans le graphe pour que l'orientation suive ; elle est enfant de la lumière.
    this.add(this.target);
  }

  /**
   * Direction vers le soleil pour une phase : θ = TAU × phase ; i = Cfg.Sun.INCLINATION ;
   * (cos θ, sin θ × sin i, sin θ × cos i). Phase 0 → (1, 0, 0). Le module vaut toujours 1.
   * @param {number} sunPhase
   * @returns {THREE.Vector3}
   */
  static directionForPhase(sunPhase) {
    const theta = Math.PI * 2 * sunPhase;
    const sine = Math.sin(theta);
    const inclination = Cfg.Sun.INCLINATION;
    return new THREE.Vector3(
      Math.cos(theta),
      sine * Math.sin(inclination),
      sine * Math.cos(inclination),
    );
  }

  /**
   * Règle phase = valeur modulo 1, met à jour direction et place la lumière à
   * Cfg.Sun.DISTANCE × direction (target à l'origine ; la target doit être dans la scène).
   * @param {number} value
   * @returns {void}
   */
  setPhase(value) {
    // Modulo positif même pour une phase négative.
    this.phase = ((value % 1) + 1) % 1;
    this.direction.copy(SunLight.directionForPhase(this.phase));
    this.position.copy(this.direction).multiplyScalar(Cfg.Sun.DISTANCE);
  }
}
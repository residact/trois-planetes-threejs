// Fond d'étoiles (S1 § 11.2) : THREE.Points sur une sphère de rayon Cfg.StarField.RADIUS (40000) qui suit la
// caméra. Déterministe pour un même seedValue (Cfg.StarField.SEED) ; teintes et variation par canal d'après
// Cfg.StarField ; étoiles ABSENTES autour du trou noir (cone Cfg.DeepSky.HOLE_DIR / HOLE_VOID).
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";
import { MathSim } from "../sim/math_sim.js";

// Seuil d'opacité sous lequel les étoiles sont masquées (contrat S1 § 11.2) : seuil d'affichage, pas un réglage.
const VISIBILITY_THRESHOLD = 0.01;

/** Direction du trou noir normalisée (Cfg la donne sans la normaliser). @type {THREE.Vector3} */
const HOLE_DIRECTION = Cfg.DeepSky.HOLE_DIR.clone().normalize();

/**
 * Direction uniforme sur la sphère unité : z = 2u − 1, azimut uniforme.
 * @param {() => number} random RNG [0,1) déterministe
 * @returns {THREE.Vector3} direction unitaire
 */
function uniformDirection(random) {
  const z = random() * 2 - 1;
  const azimuth = random() * Math.PI * 2;
  const ringRadius = Math.sqrt(1 - z * z);
  return new THREE.Vector3(ringRadius * Math.cos(azimuth), z, ringRadius * Math.sin(azimuth));
}

export class Stars extends THREE.Points {
  constructor() {
    super(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: Cfg.StarField.POINT_SIZE }));
    this.name = "Stars";
    /** Nombre d'étoiles réellement gardées après le retrait du cône du trou noir. */
    this._starCount = 0;
    const material = /** @type {THREE.PointsMaterial} */ (this.material);
    material.vertexColors = true;
    material.transparent = true;
  }

  /**
   * Construit le maillage de points (positions + couleurs, déterministe pour un même seedValue).
   * @param {number} count nombre de étoiles demandées (Cfg.StarField.COUNT)
   * @param {number} seedValue graine (Cfg.StarField.SEED)
   * @returns {void}
   */
  build(count, seedValue) {
    const random = MathSim.mulberry32(seedValue);
    /** @type {number[]} */
    const positions = [];
    /** @type {number[]} */
    const colors = [];
    for (let index = 0; index < count; index += 1) {
      const direction = uniformDirection(random);
      if (direction.dot(HOLE_DIRECTION) >= Math.cos(Cfg.DeepSky.HOLE_VOID)) continue;
      positions.push(
        direction.x * Cfg.StarField.RADIUS,
        direction.y * Cfg.StarField.RADIUS,
        direction.z * Cfg.StarField.RADIUS,
      );
      const tint = Cfg.StarField.TINTS[Math.floor(random() * Cfg.StarField.TINTS.length)];
      colors.push(...this._tintedChannel(tint.r, random), ...this._tintedChannel(tint.g, random),
        ...this._tintedChannel(tint.b, random));
    }
    this._starCount = colors.length / 3;
    this.geometry.dispose();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    this.geometry = geometry;
  }

  /**
   * Un canal de couleur : teinte de base ± VARIATION, borné 0..1 (un appel RNG).
   * @param {number} base canal de la teinte (0..1)
   * @param {() => number} random RNG déterministe
   * @returns {[number]} le canal varié
   */
  _tintedChannel(base, random) {
    const variation = (random() * 2 - 1) * Cfg.StarField.VARIATION;
    return [THREE.MathUtils.clamp(base + variation, 0, 1)];
  }

  /**
   * Nombre d'étoiles réellement gardées (après le trou noir).
   * @returns {number}
   */
  starCount() {
    return this._starCount;
  }

  /**
   * Place le centre de la sphère sur la caméra.
   * @param {THREE.Vector3} cameraPos
   * @returns {void}
   */
  follow(cameraPos) {
    this.position.copy(cameraPos);
  }

  /**
   * Opacité 0..1 ; invisible (visible = false) si opacity ≤ 0,01.
   * @param {number} opacity
   * @returns {void}
   */
  setOpacity(opacity) {
    const clamped = THREE.MathUtils.clamp(opacity, 0, 1);
    /** @type {THREE.PointsMaterial} */ (this.material).opacity = clamped;
    this.visible = opacity > VISIBILITY_THRESHOLD;
  }
}
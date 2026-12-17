// Outils mathématiques purs partagés par la sim (S2 § 0.2, V-01). Aucune allocation dans les fonctions appelées
// par frame (S1 § 0) : les fonctions Vector3/Quaternion écrivent dans un « out » fourni et le renvoient.
// Temporaires au niveau du module (jamais dans les corps de méthodes appelées par frame).

/**
 * @typedef {import("three").Vector3} Vector3
 * @typedef {import("three").Quaternion} Quaternion
 */

import * as THREE from "three";

const EPSILON_NULL = 1e-12; // en dessous de cette longueur au carré, un vecteur est traité comme nul
const SEED_INCREMENT = 0x6d2b79f5; // constante de l'algorithme mulberry32 (pas un réglage de jeu)
const UINT32_RANGE = 4294967296; // 2^32 : division pour ramener dans [0, 1)

/** Temporaires de module réutilisés par rotateTowards (aucune allocation par frame). */
const scratchDirection = new THREE.Vector3();
const scratchAxis = new THREE.Vector3();
/** Temporaires de module réutilisés par integrateRotation (aucune allocation par frame). */
const scratchDeltaRotation = new THREE.Quaternion();

/**
 * Helpers mathématiques de la simulation : purs, testables sans navigateur, sans état partagé mutable.
 */
export class MathSim {
  /**
   * Borne value entre a et b ; si a > b, les bornes sont échangées. clampRange(5, 10, 0) = 5 ; (12, 10, 0) = 10.
   * @param {number} value
   * @param {number} a
   * @param {number} b
   * @returns {number}
   */
  static clampRange(value, a, b) {
    const lower = Math.min(a, b);
    const upper = Math.max(a, b);
    return Math.min(Math.max(value, lower), upper);
  }

  /**
   * Interpolation linéaire NON bornée : a + (b − a) × t. lerpUnclamped(0, 10, 1.5) = 15.
   * @param {number} a
   * @param {number} b
   * @param {number} t
   * @returns {number}
   */
  static lerpUnclamped(a, b, t) {
    return a + (b - a) * t;
  }

  /**
   * t = clamp((x − edge0) / (edge1 − edge0), 0, 1) ; renvoie t² (3 − 2t).
   * Cas dégénéré edge0 == edge1 : 0 si x < edge0, sinon 1.
   * @param {number} edge0
   * @param {number} edge1
   * @param {number} x
   * @returns {number}
   */
  static smoothStep(edge0, edge1, x) {
    if (edge0 === edge1) return x < edge0 ? 0 : 1;
    const t = MathSim.clampRange((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /**
   * Rapproche current de target d'au plus maxDelta (≥ 0), sans dépasser. approach(0, 5, 2) = 2 ; (4, 5, 2) = 5.
   * @param {number} current
   * @param {number} target
   * @param {number} maxDelta
   * @returns {number}
   */
  static approach(current, target, maxDelta) {
    const delta = target - current;
    if (Math.abs(delta) <= maxDelta) return target;
    return current + Math.sign(delta) * maxDelta;
  }

  /**
   * Angle (rad) entre a et b, dans [0, PI] ; 0 si l'un des deux est (presque) nul (lengthSq ≤ 1e-12).
   * @param {Vector3} a
   * @param {Vector3} b
   * @returns {number}
   */
  static angleBetween(a, b) {
    if (a.lengthSq() <= EPSILON_NULL || b.lengthSq() <= EPSILON_NULL) return 0;
    const cosAngle = THREE.MathUtils.clamp(a.dot(b) / (a.length() * b.length()), -1, 1);
    return Math.acos(cosAngle);
  }

  /**
   * Un vecteur UNITAIRE perpendiculaire à v (v non nul). Ex. : v = (0, 0, 1) → (1, 0, 0) ou tout autre unitaire ⟂.
   * Règle : v × (1, 0, 0) normalisé, sauf si |v.x| > 0,9 × |v| : alors v × (0, 1, 0) normalisé.
   * v nul → out inchangé. Écrit dans out et le renvoie (aucune allocation par frame).
   * @param {Vector3} v
   * @param {Vector3} out
   * @returns {Vector3}
   */
  static anyPerpendicular(v, out) {
    if (v.lengthSq() <= EPSILON_NULL) return out;
    if (Math.abs(v.x) > 0.9 * v.length()) {
      out.set(0, 1, 0);
    } else {
      out.set(1, 0, 0);
    }
    return out.crossVectors(v, out).normalize();
  }

  /**
   * Tourne v vers la direction targetDir d'un angle d'au plus maxAngle (rad), en CONSERVANT la norme de v.
   * v nul ou targetDir nul → v inchangé. Déjà aligné (angle ≤ maxAngle) → |v| × targetDir normalisé.
   * Antiparallèle (angle ≈ PI) : rotation autour de anyPerpendicular(v). Écrit dans out et le renvoie.
   * @param {Vector3} v
   * @param {Vector3} targetDir
   * @param {number} maxAngle
   * @param {Vector3} out
   * @returns {Vector3}
   */
  static rotateTowards(v, targetDir, maxAngle, out) {
    if (v.lengthSq() <= EPSILON_NULL || targetDir.lengthSq() <= EPSILON_NULL) return out.copy(v);
    scratchDirection.copy(targetDir).normalize();
    const lengthV = v.length();
    const cosAngle = THREE.MathUtils.clamp(v.dot(scratchDirection) / lengthV, -1, 1);
    const angle = Math.acos(cosAngle);
    if (angle <= maxAngle) return out.copy(scratchDirection).multiplyScalar(lengthV);
    // Axe de rotation : v × targetDir ; dégénéré (antiparallèle) → perpendiculaire quelconque à v.
    scratchAxis.crossVectors(v, scratchDirection);
    if (scratchAxis.lengthSq() <= EPSILON_NULL) {
      MathSim.anyPerpendicular(v, scratchAxis);
    } else {
      scratchAxis.normalize();
    }
    return out.copy(v).applyAxisAngle(scratchAxis, maxAngle);
  }

  /**
   * Intègre une vitesse angulaire LOCALE : écrit (q · Δq).normalized() dans out et le renvoie,
   * Δq = rotation d'axe ω/|ω|, d'angle |ω| × dt. |ω| × dt ≤ 1e-12 → q inchangé (normalisé).
   * @param {Quaternion} q
   * @param {Vector3} omegaLocal rad/s en repère local
   * @param {number} dt
   * @param {Quaternion} out
   * @returns {Quaternion}
   */
  static integrateRotation(q, omegaLocal, dt, out) {
    const omegaMagnitude = omegaLocal.length();
    const rotationAngle = omegaMagnitude * dt;
    if (rotationAngle <= EPSILON_NULL) return out.copy(q).normalize();
    scratchAxis.copy(omegaLocal).multiplyScalar(1 / omegaMagnitude);
    scratchDeltaRotation.setFromAxisAngle(scratchAxis, rotationAngle);
    return out.copy(q).multiply(scratchDeltaRotation).normalize();
  }

  /**
   * RNG mulberry32 : même graine → même suite dans [0,1), graines différentes → suites différentes.
   * Renvoie une closure produisant des valeurs dans [0,1). mulberry32(1337)() !== mulberry32(4242)() ;
   * même graine deux fois → même suite.
   * @param {number} seed
   * @returns {() => number}
   */
  static mulberry32(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + SEED_INCREMENT) | 0;
      let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
      mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
      return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT32_RANGE;
    };
  }
}
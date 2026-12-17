// Caméra de poursuite (S2 § 10, V-14) : retard de ROTATION seulement (Cfg.Camera.ROTATION_STIFFNESS), aucune
// dérive de position (le ressort faisait dériver la caméra de dizaines de mètres à 150 m/s — 05-lecons § 3).
// Repère glTF : la caméra est DERRIÈRE le vaisseau = −Z local du vaisseau (avant = +Z).
// Interpolation : lit la position et l'orientation INTERPOLÉES du vaisseau (FixedStepper : alpha entre le pas
// précédent et le pas courant) ; snap = true (téléportation) : aucun retard, aucun lissage.
// Implémentation : ticket T-0014. Aucune signature changée, aucune allocation par frame (temporaires module).

import * as THREE from "three";
import { Cfg } from "../core/cfg.js";

/**
 * @typedef {import("three").PerspectiveCamera} PerspectiveCamera
 * @typedef {import("three").Vector3} Vector3
 * @typedef {import("three").Quaternion} Quaternion
 */

// Temporaires au niveau module : updateView est appelé à chaque frame, aucune allocation.
const _offset = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _lookPoint = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _up = new THREE.Vector3();
const _lookMatrix = new THREE.Matrix4();
const _desiredQuat = new THREE.Quaternion();

// Borne du pitch de visée debug (sécurité : évite un regard à 180° et les singularités de tan) ;
// ce n'est PAS un réglage Cfg, juste une garde-fou de la commande debug « camera_pitch ».
const MAX_LOOK_PITCH_DEG = 80;

export class ChaseCamera {
  /**
   * @param {PerspectiveCamera} camera caméra du jeu (créée par main.js, réglée par Cfg.Render)
   */
  constructor(camera) {
    this._camera = camera;
    /**
     * Élan lissé, −1 (freinage) .. 1 (turbo). Lecture seule hors de cette classe.
     * @type {number}
     */
    this.surge = 0;
    this._surgeTarget = 0;
    this._boosting = false;
    this._braking = 0;
    this._fov = camera.fov;
    /** @type {number} */
    this._fovTarget = Cfg.Render.FOV;
    /** Horloge locale du tremblement (secondes). @type {number} */
    this._time = 0;
    this._frozen = false;
    /** Premier updateView après unfreeze : pas de saut, tout est recalculé d'un coup. @type {boolean} */
    this._snapPending = false;
    /** Pitch de visée debug (degrés ; > 0 = au-dessus de l'horizon), persistant d'une frame à l'autre. */
    this._lookPitchDeg = 0;
  }

  /**
   * Pitch de visée debug (degrés, convention preview : > 0 = au-dessus de l'horizon). Persiste d'une frame à
   * l'autre ; 0 rétablit la visée par défaut. Non numérique → 0. @param {number} pitchDeg
   * @returns {void}
   */
  setLookPitch(pitchDeg) {
    this._lookPitchDeg = Number.isFinite(pitchDeg) ? pitchDeg : 0;
  }

  /**
   * Suit la cible (position et orientation du vaisseau, interpolées). snap = true : aucun retard
   * (téléportation). La position suit RIGIDEMENT la cible (aucun ressort — 05-lecons § 3) ; seule
   * l'orientation rattrape avec un retard exponentiel.
   * @param {Vector3} targetPos
   * @param {Quaternion} targetQuat
   * @param {number} dt
   * @param {boolean} snap
   * @returns {void}
   */
  updateView(targetPos, targetQuat, dt, snap) {
    if (this._frozen || dt <= 0) return;
    const doSnap = snap || this._snapPending;
    this._snapPending = false;
    this._time += dt;

    // Lissages exponentiels (facteur 1 − exp(−taux × dt)) de l'élan puis du FOV.
    const surgeFactor = 1 - Math.exp(-Cfg.Camera.SURGE_SMOOTHING * dt);
    this.surge += (this._surgeTarget - this.surge) * surgeFactor;
    const fovFactor = 1 - Math.exp(-Cfg.Camera.FOV_SMOOTHING * dt);
    this._fov += (this._fovTarget - this._fov) * fovFactor;

    // Décalage local : hauteur au-dessus, distance derrière (−Z local), décalée par l'élan.
    const surgeOffset = this.surge >= 0
      ? this.surge * Cfg.Camera.SURGE_BACK
      : this.surge * Cfg.Camera.SURGE_BRAKE;
    _offset.set(0, Cfg.Camera.FOLLOW_HEIGHT, -(Cfg.Camera.FOLLOW_DISTANCE + surgeOffset));

    // Tremblement boost/freinage, dans le plan local du vaisseau (z = 0).
    const amplitude = this._boosting ? Cfg.Camera.BOOST_SHAKE
      : this._braking > 0 ? Cfg.Camera.BRAKE_SHAKE : 0;
    if (amplitude > 0) {
      _offset.x += amplitude * Math.sin(Cfg.Camera.SHAKE_FREQUENCY.x * this._time);
      _offset.y += amplitude * Math.sin(Cfg.Camera.SHAKE_FREQUENCY.y * this._time + Cfg.Camera.SHAKE_PHASE_Y);
    }

    // Position rigide : cible + quaternion courant × décalage local. JAMAIS de lissage ici.
    _camPos.copy(targetPos).add(_offset.applyQuaternion(targetQuat));

    // Point visé : devant le vaisseau et un peu au-dessus → le vaisseau apparaît sous le centre.
    _forward.set(0, 0, 1).applyQuaternion(targetQuat);
    _up.set(0, 1, 0).applyQuaternion(targetQuat);
    _lookPoint.copy(targetPos)
      .addScaledVector(_forward, Cfg.Camera.LOOK_AHEAD)
      .addScaledVector(_up, Cfg.Camera.LOOK_HEIGHT);

    // Pitch de visée debug : décale le point visé en hauteur (tan(pitch) × LOOK_AHEAD ≈ même angle visé).
    // Pitch 0 → offset nul → orientation EXACTEMENT inchangée.
    const lookPitchRad = THREE.MathUtils.degToRad(
      Math.min(Math.max(this._lookPitchDeg, -MAX_LOOK_PITCH_DEG), MAX_LOOK_PITCH_DEG),
    );
    _lookPoint.addScaledVector(_up, Math.tan(lookPitchRad) * Cfg.Camera.LOOK_AHEAD);

    // Orientation voulue : la caméra (−Z) regarde le point visé, orientée par le haut du vaisseau.
    // Matrix4.lookAt(œil, cible, haut) donne +Z = œil − cible, donc −Z caméra vers le point. ✓
    _lookMatrix.lookAt(_camPos, _lookPoint, _up);
    _desiredQuat.setFromRotationMatrix(_lookMatrix);

    if (doSnap) {
      // Téléportation (ou reprise après freeze) : orientation, élan et FOV alignés d'un coup.
      this.surge = this._surgeTarget;
      this._fov = this._fovTarget;
      this._camera.quaternion.copy(_desiredQuat);
    } else {
      const rotationFactor = 1 - Math.exp(-Cfg.Camera.ROTATION_STIFFNESS * dt);
      this._camera.quaternion.slerp(_desiredQuat, rotationFactor);
    }

    this._camera.position.copy(_camPos);
    this._camera.fov = this._fov;
    this._camera.updateProjectionMatrix();
  }

  /**
   * Retour visuel : speedRatio = |v| / Cfg.Ship.MAX_SPEED_SPACE, boosting, braking (0..1). Non fini → 0 ;
   * borné 0..1. Élan : recule de Cfg.Camera.SURGE_BACK en boost, avance de SURGE_BRAKE au freinage ; FOV
   * + FOV_SPEED_BONUS / FOV_BOOST_BONUS ; tremblement BOOST_SHAKE / BRAKE_SHAKE.
   * @param {number} speedRatio
   * @param {boolean} boosting
   * @param {number} braking
   * @returns {void}
   */
  setFeedback(speedRatio, boosting, braking) {
    const ratio = Number.isFinite(speedRatio) ? Math.min(1, Math.max(0, speedRatio)) : 0;
    const brake = Number.isFinite(braking) ? Math.min(1, Math.max(0, braking)) : 0;
    this._boosting = boosting;
    this._braking = brake;
    this._surgeTarget = boosting ? 1 : brake > 0 ? -1 : 0;
    this._fovTarget = Cfg.Render.FOV
      + ratio * Cfg.Camera.FOV_SPEED_BONUS
      + (boosting ? Cfg.Camera.FOV_BOOST_BONUS : 0)
      - (brake > 0 ? Cfg.Camera.BRAKE_FOV : 0);
  }

  /** Fige la caméra (updateView ne fait plus rien). @returns {void} */
  freeze() {
    this._frozen = true;
  }

  /** Reprend le suivi ; le prochain updateView recalcule tout (pas d'interpolation). @returns {void} */
  unfreeze() {
    this._frozen = false;
    this._snapPending = true;
  }

  /** Vrai si figée. @returns {boolean} */
  isFrozen() {
    return this._frozen;
  }
}
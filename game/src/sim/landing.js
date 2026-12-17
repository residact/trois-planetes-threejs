// Contact sol/eau et atterrissage (S2 § 6, encadré § 0.7). Module PUR : h et la normale du sol sont fournis
// par l'appelant (relief pur ou banc d'essai) ; landing.js n'importe jamais heightAt. Modifie state sur place,
// réutilise l'objet out de l'appelant (aucune allocation par pas : temporaires de module).
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";

/** @typedef {import("../core/types/ship_state.js").ShipState} ShipState */

/**
 * Résultat d'un pas de contact (out réinitialisé à none/0/0 par resolveContact, puis rempli).
 * @typedef {{ kind: "none" | "landed" | "bounce" | "destroyed" | "water" | "drowned",
 *   damage: number, impactSpeed: number }} ContactResult
 */

/** Temporaires de module réutilisés par resolveContact (aucune allocation par pas). */
const scratchRadial = new THREE.Vector3();
const scratchShipUp = new THREE.Vector3();

/**
 * Altitude au-dessus de la surface (mer si sol immergé) : r − (rayon + max(h, 0)).
 * @param {number} radius rayon de la planète (m)
 * @param {number} r distance au centre (m)
 * @param {number} h relief signé en cet endroit (m, fourni par l'appelant)
 * @returns {number} altitude (m)
 */
export function altitudeAboveSurface(radius, r, h) {
  return r - radius - Math.max(h, 0);
}

/**
 * Composante radiale de la vitesse (positive = on s'éloigne de la planète).
 * @param {ShipState} state état du vaisseau
 * @param {THREE.Vector3} radial direction centre → position, normalisée
 * @returns {number} vitesse verticale (m/s)
 */
export function verticalSpeed(state, radial) {
  return state.velocity.dot(radial);
}

/**
 * Rentré automatique du train au-delà de GEAR_AUTO_RETRACT_ALTITUDE.
 * @param {ShipState} state état du vaisseau
 * @param {number} alt altitude au-dessus de la surface (m)
 * @returns {void}
 */
export function autoRetractGear(state, alt) {
  if (alt > Cfg.Landing.GEAR_AUTO_RETRACT_ALTITUDE) state.gearDown = false;
}

/**
 * Contact par pas après stepFlight. h et normal sont fournis par l'appelant (spec § 0.7) ; out est
 * réinitialisé puis rempli, et le même objet est renvoyé.
 * @param {ShipState} state état du vaisseau (modifié sur place)
 * @param {number} radius rayon de la planète (m)
 * @param {number} r distance au centre (m)
 * @param {number} h relief signé en cet endroit (m, négatif = sol immergé)
 * @param {THREE.Vector3} normal normale du sol (ou de la surface), normalisée
 * @param {number} dt durée du pas (s)
 * @param {ContactResult} out résultat réutilisé par l'appelant
 * @returns {ContactResult} out
 */
export function resolveContact(state, radius, r, h, normal, dt, out) {
  out.kind = "none";
  out.damage = 0;
  out.impactSpeed = 0;

  const radial = scratchRadial.copy(state.position);
  if (radial.lengthSq() === 0) return out; // position au centre : pas de direction radiale, pas de contact
  radial.normalize();

  // 1. Déjà posé : on reste recalé sur le train, immobile (poser avec lift ne redécolle pas, spec § 6.3).
  if (state.landed) {
    state.position.copy(radial).multiplyScalar(radius + Math.max(h, 0) + Cfg.Landing.GEAR_HEIGHT);
    state.velocity.set(0, 0, 0);
    out.kind = "landed";
    return out;
  }

  // 3. Eau (h < 0) : surface au rayon radius (la hauteur signée est négative, sol immergé).
  if (h < 0) {
    if (r < radius - Cfg.Landing.WATER_KILL_DEPTH) {
      out.kind = "drowned";
      out.damage = Infinity;
      return out;
    }
    if (r < radius + Cfg.Landing.BELLY_HEIGHT) {
      const radialImpact = -state.velocity.dot(radial); // positif = on plonge vers la surface
      if (radialImpact > Cfg.Landing.DESTROY_SPEED) {
        out.kind = "destroyed";
        out.damage = Infinity;
        return out;
      }
      out.kind = "water";
      out.impactSpeed = state.velocity.length();
      out.damage = Cfg.Landing.WATER_DPS * dt;
      state.velocity.multiplyScalar(Math.max(0, 1 - Cfg.Landing.WATER_DRAG * dt));
      const radialComponent = state.velocity.dot(radial);
      if (radialComponent < 0) state.velocity.addScaledVector(radial, -radialComponent); // pas de plongée
    }
    return out;
  }

  // 2. Sol émergé (h ≥ 0) : hauteur de contact selon le train, vitesse d'impact TOTALE (spec § 6.3).
  const contactHeight = state.gearDown ? Cfg.Landing.GEAR_HEIGHT : Cfg.Landing.BELLY_HEIGHT;
  if (r >= radius + h + contactHeight) return out; // loin du sol : none

  const speed = state.velocity.length();
  out.impactSpeed = speed;
  if (speed > Cfg.Landing.DESTROY_SPEED) {
    out.kind = "destroyed";
    out.damage = Infinity;
    return out;
  }

  // Tilt = angle entre le haut du vaisseau (0, 1, 0 local) et la normale du sol (acos sans division : pas de NaN).
  scratchShipUp.set(0, 1, 0).applyQuaternion(state.quaternion);
  const tilt = Math.acos(Math.min(1, Math.max(-1, scratchShipUp.dot(normal))));

  // Atterrissage réussi : train sorti, vitesse et inclinaison sous les seuils → on se pose.
  if (state.gearDown && speed < Cfg.Landing.MAX_SPEED && tilt < Cfg.Landing.MAX_TILT) {
    state.position.copy(radial).multiplyScalar(radius + h + Cfg.Landing.GEAR_HEIGHT);
    state.velocity.set(0, 0, 0);
    state.landed = true;
    out.kind = "landed";
    return out;
  }

  // Rebond : dégâts selon la vitesse totale, composante normale entrante inversée et amortie.
  out.kind = "bounce";
  out.damage = Math.max(Cfg.Landing.MIN_DAMAGE, (speed - Cfg.Landing.MAX_SPEED) * Cfg.Landing.DAMAGE_PER_MS);
  const normalComponent = state.velocity.dot(normal);
  if (normalComponent < 0) state.velocity.addScaledVector(normal, -(1 + Cfg.Landing.BOUNCE) * normalComponent);
  state.position.copy(radial).multiplyScalar(radius + h + contactHeight);
  return out;
}
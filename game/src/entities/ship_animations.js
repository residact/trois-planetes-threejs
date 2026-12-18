// Mapping PUR état + commandes effectives → demandes d'animation du vaisseau (S2 / directive humaine, note
// T-0066 ; implémentation : ticket T-0067 ; plasma progressif : ticket T-0080). Aucun import three, aucun DOM :
// testable avec node --test. Le rig (T-006x ship_rig) lit ces demandes et pilote les clips Cfg.Ship.ANIM.CLIP_* ;
// ce module ne décide rien du rendu. Aucune allocation par appel : `out` est réutilisé par l'appelant.
// Plasma rampé à Cfg.Ship.ANIM.PLASMA_RATE × dt, gimbal à GIMBAL_RATE × dt.

import { Cfg } from "../core/cfg.js";

/**
 * Demande d'animation réutilisée (aucune allocation par appel).
 * @typedef {{plasma: number, gear: number, floatSpeed: number, gimbalPitch: number, gimbalYaw: number}} ShipAnimOut
 */

// Zone morte de commande : sous cette amplitude, la commande est considérée inactive (littéral du contrat
// T-0067, directive humaine note T-0066 ; pas une clé Cfg.Ship.ANIM).
const SEUIL_COMMANDE_MORTE = 0.05;

/**
 * Rapproche `valeur` de `cible` d'au plus `pasMax` radians, sans dépasser la cible.
 * @param {number} valeur angle courant (rad)
 * @param {number} cible angle demandé (rad)
 * @param {number} pasMax pas maximum (rad)
 * @returns {number} angle approché (rad)
 */
function approach(valeur, cible, pasMax) {
  const ecart = cible - valeur;
  if (Math.abs(ecart) <= pasMax) return cible;
  return valeur + Math.sign(ecart) * pasMax;
}

/**
 * Borne un angle dans [−max, +max].
 * @param {number} angle radians
 * @param {number} max amplitude maximale (rad)
 * @returns {number} radians bornés
 */
function borner(angle, max) {
  return Math.min(max, Math.max(-max, angle));
}

/**
 * Mapping pur (S2 / directive humaine, note T-0066) : état + commandes effectives → demandes d'animation.
 * f = poussée avant, l = lift (∈ [−1,1]) ; cible plasma DISCRÈTE : !vivant ou poussée inactive → Cfg.Ship.ANIM.T_OFF,
 * sinon boost ? T_BOOST : T_NORMAL ; gear : gearDown ? GEAR_DOWN : GEAR_UP ; floatSpeed : vivant et non posé ?
 * FLOAT_SPEED : 0 ; cible pitch = l > 0.05 ? +GIMBAL_MAX : (l < −0.05 ? −GIMBAL_MAX : 0) ;
 * cible yaw = f < −0.05 ? +GIMBAL_BRAKE_YAW (π, jet avant) : 0 ; pitch/yaw courant se rapproche de la cible
 * de GIMBAL_RATE × dt (pitch borné à ±GIMBAL_MAX). Plasma progressif (T-0080) : la valeur courante lue dans
 * out.plasma se rapproche de la cible discrète de PLASMA_RATE × dt (borné à [0, 1]) ; dt ≤ 0 → inchangé.
 * @param {ShipAnimOut} out réutilisé
 * @param {{alive: boolean, landed: boolean, gearDown: boolean}} state
 * @param {{forward: number, lift: number}} commands
 * @param {boolean} boost
 * @param {number} dt
 * @returns {ShipAnimOut}
 */
export function computeShipAnim(out, state, commands, boost, dt) {
  const anim = Cfg.Ship.ANIM;
  const vivant = state.alive;
  const pousseeActive = Math.abs(commands.forward) > SEUIL_COMMANDE_MORTE
    || Math.abs(commands.lift) > SEUIL_COMMANDE_MORTE;
  const ciblePlasma = vivant && pousseeActive ? (boost ? anim.T_BOOST : anim.T_NORMAL) : anim.T_OFF;
  if (dt > 0) {
    const pasMaxPlasma = anim.PLASMA_RATE * dt;
    out.plasma = borner(approach(out.plasma, ciblePlasma, pasMaxPlasma), 1);
  }
  out.gear = state.gearDown ? anim.GEAR_DOWN : anim.GEAR_UP;
  out.floatSpeed = vivant && !state.landed ? anim.FLOAT_SPEED : 0;

  if (dt > 0) {
    const ciblePitch = commands.lift > SEUIL_COMMANDE_MORTE ? anim.GIMBAL_MAX
      : commands.lift < -SEUIL_COMMANDE_MORTE ? -anim.GIMBAL_MAX
        : 0;
    const cibleYaw = commands.forward < -SEUIL_COMMANDE_MORTE ? anim.GIMBAL_BRAKE_YAW : 0;
    const pasMax = anim.GIMBAL_RATE * dt;
    out.gimbalPitch = borner(approach(out.gimbalPitch, ciblePitch, pasMax), anim.GIMBAL_MAX);
    out.gimbalYaw = borner(approach(out.gimbalYaw, cibleYaw, pasMax), anim.GIMBAL_BRAKE_YAW);
  }
  return out;
}
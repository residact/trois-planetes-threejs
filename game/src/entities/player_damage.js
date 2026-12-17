// Dégâts, réanimation, train et retour de contact du joueur (T-0057, extrait de player.js, S2 § 8.3).
// Fonctions pures recevant le Player en paramètre : ce fichier n'importe JAMAIS player.js (pas de cycle)
// et n'accède qu'à ses membres publics. Aucune allocation par appel (pas de new dans les corps).
import { Cfg } from "../core/cfg.js";
import { events } from "../core/events.js";

/**
 * @typedef {import("./player.js").Player} Player
 * @typedef {import("../sim/landing.js").ContactResult} ContactResult
 */

/**
 * Dégâts (S2 § 8.3) : ignorés si mort ou amount ≤ 0 ; PV plancher 0 ; émet player:damaged
 * {amount, hp, cause}, puis player:destroyed {cause} et alive = false à 0 PV. Cause : « crash », « water »…
 * @param {Player} player le joueur endommagé
 * @param {number} amount points de dégâts
 * @param {string} cause cause (forme texte de Ids.DamageCause, S2 § 9.3)
 * @returns {void}
 */
export function applyDamage(player, amount, cause) {
  if (!player.alive || amount <= 0) return;
  player.hp = Math.max(0, player.hp - amount);
  // EventMap déclare cause : number ; la spec S2 § 9.3 et le contrat T-0049 émettent la forme texte : cast.
  events.emit("player:damaged", /** @type {any} */ ({ amount, hp: player.hp, cause }));
  if (player.hp === 0) {
    player.alive = false;
    events.emit("player:destroyed", /** @type {any} */ ({ cause }));
  }
}

/**
 * Réanimation (S2 § 8.3) : PV pleins, vivant, posé sur son train, vitesse nulle, boost plein et non épuisé,
 * lastContact « landed ». La mémoire d'assist (_mem, privé) reste la charge de Player.
 * @param {Player} player le joueur réanimé
 * @returns {void}
 */
export function revivePlayer(player) {
  player.hp = player.maxHp;
  player.alive = true;
  player.state.velocity.set(0, 0, 0);
  player.state.angularVelocity.set(0, 0, 0);
  player.state.gearDown = true;
  player.state.landed = true;
  player.state.boostRemaining = Cfg.Ship.BOOST_DURATION;
  player.state.boostDepleted = false;
  player.lastContact = "landed";
}

/**
 * Sort ou rentre le train en vol ; sans effet posé (S2 § 8.3).
 * @param {Player} player le joueur
 * @returns {void}
 */
export function toggleGear(player) {
  if (!player.state.landed) player.state.gearDown = !player.state.gearDown;
}

/**
 * Retour de contact (S2 § 8.3, étape 4) : émet player:landed {planet, onPad: false} à la première pose, applique
 * les dégâts du contact (cause « water » si eau ou noyade, sinon « crash ») et met à jour lastContact.
 * @param {Player} player le joueur au contact
 * @param {ContactResult} contact résultat de resolveContact (sim/landing)
 * @param {number} planet valeur de Ids.Planet (env.planet)
 * @param {boolean} wasLanded posé au pas précédent
 * @returns {void}
 */
export function reportContact(player, contact, planet, wasLanded) {
  if (contact.kind === "landed" && !wasLanded) events.emit("player:landed", { planet, onPad: false });
  if (contact.damage > 0) {
    player.lastContact = contact.kind;
    player.damage(contact.damage, contact.kind === "water" || contact.kind === "drowned" ? "water" : "crash");
  } else {
    player.lastContact = "none";
  }
}
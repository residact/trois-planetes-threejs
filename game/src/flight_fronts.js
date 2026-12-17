// Fronts de pilotage du mode monde (S2 § 9.1) et monde de relief (S2 § 8.3), extraits du point d'entrée (T-0060).
// Logique pure : aucun DOM ni scène ; importée par le point d'entrée (qui la re-exporte pour rétrocompat de
// main.test.js) et testée directement ici. Pas de cycle : ce module n'importe jamais le point d'entrée — les
// types partagés passent en JSDoc import() uniquement.
import * as THREE from "three";
import { Cfg } from "./core/cfg.js";
import { events } from "./core/events.js";
import { FLIGHT_ASSIST, GEAR, PAUSE } from "./core/input_setup.js";
import { Ids } from "./core/ids.js";
import { nearestPlanet } from "./sim/gravity.js";
import { ReliefRawSim } from "./sim/relief_raw_sim.js";

/** Textes du message de bascule FA (spec S2 § 9.1 étape 6) ; kind = valeur de Ids.MessageKind (EventMap).
 * La durée (1,5 s) est celle de la spec, pas un réglage Cfg. */
const FLIGHT_ASSIST_MESSAGES = Object.freeze({
  on: Object.freeze({ text: "Assistance de vol ACTIVÉE", kind: Ids.MessageKind.INFO }),
  off: Object.freeze({ text: "Assistance de vol DÉSACTIVÉE", kind: Ids.MessageKind.WARN }),
});
/** Durée d'affichage du message de bascule FA (s, spec S2 § 9.1). */
const FLIGHT_ASSIST_MESSAGE_DURATION = 1.5;
/** Direction locale de travail du monde de relief (aucune allocation par pas). */
const reliefDirection = new THREE.Vector3();
/** Pause du mode monde (Échap, S2 § 9.1 étape 3) : en pause, les fronts de pilotage ne sont pas lus. */
let paused = false;

/**
 * Monde de relief passé à player.update (S2 § 8.3, T-0050) : heightAt/normalAt de la planète la plus proche
 * (sim/gravity + ReliefRawSim). Aucune planète proche : hauteur 0 et normale radiale — l'équivalent d'un
 * relief absent (espace : player.update ne les appelle de toute façon pas).
 * @returns {import("./entities/player.js").PlayerWorld}
 */
export function createReliefWorld() {
  return {
    /**
     * Hauteur du relief (m, relative à la mer) sous la position ; 0 hors de toute planète.
     * @param {THREE.Vector3} position
     * @returns {number}
     */
    heightAt(position) {
      const planet = nearestPlanet(position);
      if (planet === null) return 0;
      // Direction UNITAIRE exigée par ReliefRawSim.heightAt (échantillonne le bruit en dir × fréquence).
      reliefDirection.copy(position).sub(Cfg.Planet.PLANETS[planet].position).normalize();
      return ReliefRawSim.heightAt(planet, reliefDirection);
    },
    /**
     * Normale unitaire du sol (différences finies du relief, S1 § 4) ; radiale hors de toute planète.
     * @param {THREE.Vector3} position
     * @param {THREE.Vector3} out
     * @returns {void}
     */
    normalAt(position, out) {
      const planet = nearestPlanet(position);
      if (planet === null) {
        out.copy(position);
        if (out.lengthSq() === 0) out.set(0, 1, 0);
        else out.normalize();
        return;
      }
      reliefDirection.copy(position).sub(Cfg.Planet.PLANETS[planet].position);
      ReliefRawSim.normalAt(planet, reliefDirection, out);
    },
  };
}

/**
 * Bascule l'assistance de vol (V, spec S2 § 9.1 étape 6) : inverse state.flightAssist puis émet le message
 * correspondant (« ACTIVÉE » info / « DÉSACTIVÉE » warn, 1,5 s). Un appel par front montant : un seul message.
 * @param {import("./entities/player.js").Player} target le joueur
 * @returns {void}
 */
export function toggleFlightAssist(target) {
  target.state.flightAssist = !target.state.flightAssist;
  const message = target.state.flightAssist ? FLIGHT_ASSIST_MESSAGES.on : FLIGHT_ASSIST_MESSAGES.off;
  events.emit("message", { text: message.text, kind: message.kind, duration: FLIGHT_ASSIST_MESSAGE_DURATION });
}

/**
 * Fronts montants lus AVANT poll() (S2 § 9.1 étape 2 ; bug historique § 1.5 : les fronts purgés par poll()
 * ne marchent jamais) : Échap bascule la pause, G → toggleGear, V → toggleFlightAssist. En pause : aucun
 * front de pilotage n'est lu (choix documenté : les fronts sont jetés par Actions.endFrame(), jamais
 * consommés par le pilotage). Renvoie vrai si le pilotage doit continuer (non paused).
 * @param {import("./entities/player.js").Player | null} target le joueur du mode monde
 * @param {import("./core/ship_input.js").ShipInput | null} input les entrées du pilote
 * @returns {boolean} vrai si le pilotage continue (non paused)
 */
export function readFlightFronts(target, input) {
  if (target === null || input === null) return false;
  if (input.pressed(PAUSE)) paused = !paused;
  if (paused) return false;
  if (input.pressed(GEAR)) target.toggleGear();
  if (input.pressed(FLIGHT_ASSIST)) toggleFlightAssist(target);
  return true;
}

/**
 * État de pause interne du mode monde (ex-main.js `paused`).
 * @returns {boolean} vrai si le mode monde est en pause
 */
export function isPaused() {
  return paused;
}

/**
 * Bascule l'état de pause interne (leaveWorldMode la remet à false).
 * @param {boolean} v nouvel état de pause
 * @returns {void}
 */
export function setPaused(v) {
  paused = v;
}
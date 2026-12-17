// Interface : surimpression DOM au-dessus du canvas, capturée avec le rendu par tools/screens.sh.
// M1 : compteur d'images (classe Hud, utilisée par main.js). M2 (T-0051) : champs de vol (fillHud),
// alimentés UNIQUEMENT par le domaine vol (ShipState + FlightEnv, spec §0.3/§9.2) : ALT, VIT, FA, TRAIN, BOOST.
import { Cfg } from "../core/cfg.js";

/** @typedef {import("../core/types/ship_state.js").ShipState} ShipState */
/** @typedef {import("../core/types/flight_env.js").FlightEnv} FlightEnv */
/** @typedef {import("three").Vector3} Vector3 */

/** Nombre de lignes de vol affichées (HUD minimal : ≤ 6 lignes au total). */
const LINE_COUNT = 5;

/**
 * Nœuds des lignes de vol, créés une seule fois à l'init (aucune allocation par frame) ;
 * null tant que fillHud n'a pas été appelé.
 * @type {HTMLDivElement[] | null}
 */
let flightLines = null;

/**
 * Crée les lignes de vol dans le conteneur existant (div#hud sinon body), une seule fois.
 * @returns {HTMLDivElement[]} les lignes créées
 */
function initFlightLines() {
  const host = document.getElementById("hud") ?? document.body;
  /** @type {HTMLDivElement[]} */
  const lines = [];
  for (let index = 0; index < LINE_COUNT; index += 1) {
    const line = document.createElement("div");
    host.appendChild(line);
    lines.push(line);
  }
  flightLines = lines;
  return lines;
}

/**
 * Formate l'altitude au-dessus de la mer (m) : Infinity (hors sphère d'influence) → « ALT ∞ »,
 * sinon une décimale.
 * @param {number} altitude mètres
 * @returns {string}
 */
function formatAltitude(altitude) {
  if (!Number.isFinite(altitude)) {
    return "ALT ∞";
  }
  return `ALT ${altitude.toFixed(1)} m`;
}

/**
 * Formate la vitesse |v| (m/s) à 1 décimale ; toute valeur non finie (NaN) est bornée à 0.0.
 * @param {Vector3} velocity vitesse monde
 * @returns {string}
 */
function formatSpeed(velocity) {
  const speed = velocity.length();
  const bounded = Number.isFinite(speed) ? speed : 0;
  return `VIT ${bounded.toFixed(1)} m/s`;
}

/**
 * Formate la jauge de boost en pourcentage : épuisement → 0, sinon arrondi de
 * boostRemaining/boostDuration, borné à [0, 100] (jamais de valeur négative).
 * @param {ShipState} state état du vaisseau
 * @returns {string}
 */
function formatBoost(state) {
  const duration = Cfg.Ship.BOOST_DURATION;
  if (state.boostDepleted || duration <= 0) {
    return "BOOST 0%";
  }
  const ratio = Math.min(1, Math.max(0, state.boostRemaining / duration));
  return `BOOST ${Math.round(ratio * 100)}%`;
}

/**
 * Met à jour les lignes de vol en place (textContent), sans créer de nœuds après l'init.
 * @param {ShipState} state état du vaisseau (vitesse, FA, train, boost)
 * @param {FlightEnv | null} env environnement de vol ; null → lignes précédentes conservées, sans exception
 * @returns {void}
 */
export function fillHud(state, env) {
  let lines = flightLines;
  if (lines === null) {
    lines = initFlightLines();
  }
  if (!state || !env) {
    return;
  }
  const [altLine, vitLine, faLine, trainLine, boostLine] = lines;
  altLine.textContent = formatAltitude(env.altitude);
  vitLine.textContent = formatSpeed(state.velocity);
  faLine.textContent = state.flightAssist ? "FA ON" : "FA OFF";
  trainLine.textContent = state.gearDown ? "TRAIN DOWN" : "TRAIN UP";
  boostLine.textContent = formatBoost(state);
}

export class Hud {
  /** @param {HTMLElement} root conteneur (div#hud de index.html) */
  constructor(root) {
    this.el = document.createElement("div");
    this.el.style.cssText = "position:absolute;left:12px;top:12px;font-size:14px;";
    root.appendChild(this.el);
  }

  /** @param {{ frame: number }} state */
  update(state) {
    this.el.textContent = `image ${state.frame}`;
  }

  dispose() {
    this.el.remove();
  }
}
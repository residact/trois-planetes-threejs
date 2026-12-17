// Entrées du pilote → ShipControls (S2 § 1, V-03). Ne lit jamais une touche directement : les actions arrivent
// par le module Actions du gabarit (src/core/actions.js, codes physiques KeyboardEvent.code, AZERTY = QWERTY,
// fronts montants via justPressed) et la souris par feedMouseMove (pointer lock, movementX/Y de S2 § 1).
// Testable sans navigateur : Actions.feed(action, true) simule une vraie touche ; le crochet de debug (scénarios)
// passe par le même chemin (setActionSink). Piège historique (05-lecons § 2) : les fronts montants se lisent
// AVANT poll() — Actions.endFrame() les vide en fin de pas.
import * as THREE from "three";
import { Cfg } from "./cfg.js";
import { ALL, THRUST_FORWARD, THRUST_BACK, YAW_LEFT, YAW_RIGHT, ROLL_LEFT, ROLL_RIGHT, STRAFE_LEFT,
  STRAFE_RIGHT, LIFT_UP, LIFT_DOWN, BOOST, INTERACT, MISSILE, FIRE } from "./input_setup.js";
import { ShipControls } from "./types/ship_controls.js";

/**
 * Interface structurelle du module Actions du gabarit (pas d'import : le contrat reste autonome).
 * @typedef {{
 *   isDown(action: string): boolean,
 *   justPressed(action: string): boolean,
 *   justReleased(action: string): boolean,
 *   axis(negative: string, positive: string): number,
 *   releaseAll(): void,
 * }} ActionsLike
 */

/** Borne un axe de commande dans [−1, 1]. @param {number} value @returns {number} */
function clampAxis(value) {
  return THREE.MathUtils.clamp(value, -1, 1);
}

export class ShipInput {
  /** @param {ActionsLike} actions */
  constructor(actions) {
    /**
     * Manche virtuel de la souris, −1..1 par axe (y > 0 = vers le bas de l'écran). Lecture seule hors de
     * cette classe. Intégré par feedMouseMove (sensibilité Cfg.Ship.MOUSE_SENSITIVITY, recentrage
     * Cfg.Ship.MOUSE_RECENTER), remis à zéro si la souris n'est pas capturée.
     * @type {THREE.Vector2}
     */
    this.stick = new THREE.Vector2(0, 0);
    /** @type {ActionsLike} */
    this._actions = actions;
    /** @type {ShipControls} */
    this._controls = new ShipControls();
    this._captured = false;
    /** Deltas de souris cumulés depuis le dernier poll (pixels), consommés par poll(). */
    this._deltaX = 0;
    this._deltaY = 0;
    /** Fronts montants déjà consommés par poll() : pressed() reste faux pour eux jusqu'au prochain appui. */
    this._consumedFronts = new Set();
  }

  /**
   * Mouvement de la souris en pointer lock (pixels, movementX/movementY) : intègre le manche virtuel.
   * Aucun calcul ici : les deltas sont cumulés et consommés par poll().
   * @param {number} dx
   * @param {number} dy
   * @returns {void}
   */
  feedMouseMove(dx, dy) {
    this._deltaX += dx;
    this._deltaY += dy;
  }

  /**
   * Calcule les commandes du pas (S2 § 1.3) : axes clavier (actions du gabarit) + manche virtuel, purge les
   * fronts montants consommés, renvoie TOUJOURS le même objet (aucune allocation par frame).
   * @param {number} dt
   * @returns {ShipControls}
   */
  poll(dt) {
    const stick = this.stick;
    if (this._captured) {
      const sensitivity = Cfg.Ship.MOUSE_SENSITIVITY;
      stick.x = clampAxis(stick.x + this._deltaX * sensitivity);
      stick.y = clampAxis(stick.y + this._deltaY * sensitivity);
      stick.multiplyScalar(Math.exp(-Cfg.Ship.MOUSE_RECENTER * dt));
    } else {
      stick.set(0, 0);
    }
    this._deltaX = 0;
    this._deltaY = 0;

    const actions = this._actions;
    const controls = this._controls;
    // Axes clavier (S2 § 1.3.1) et manche virtuel : yaw borné [−1, 1], pitch protégé contre −0 (§ 1.3.3).
    controls.thrust = actions.axis(THRUST_BACK, THRUST_FORWARD);
    controls.strafe = actions.axis(STRAFE_LEFT, STRAFE_RIGHT);
    controls.lift = actions.axis(LIFT_DOWN, LIFT_UP);
    controls.roll = actions.axis(ROLL_LEFT, ROLL_RIGHT);
    controls.yaw = clampAxis(stick.x + actions.axis(YAW_LEFT, YAW_RIGHT));
    controls.pitch = stick.y === 0 ? 0 : -stick.y;
    controls.boost = actions.isDown(BOOST);
    controls.interact = actions.isDown(INTERACT);
    controls.fire = this._captured && actions.isDown(FIRE);
    controls.missile = actions.justPressed(MISSILE);

    // Fronts montants consommés par ce poll : un relâchement (justReleased) les rend de nouveau lisibles,
    // y compris s'ils ont déjà été ré-appuyés depuis le dernier poll.
    for (const action of this._consumedFronts) {
      if (!actions.isDown(action) || actions.justReleased(action)) this._consumedFronts.delete(action);
    }
    for (const action of ALL) {
      if (actions.justPressed(action) && !actions.justReleased(action)) this._consumedFronts.add(action);
    }
    return controls;
  }

  /**
   * Vrai une seule fois par appui de l'action, jusqu'au prochain poll(). Lire les fronts AVANT poll()
   * (gear, flight_assist, base_menu, pause, minimap — 05-lecons § 2). Un appui relâché avant d'être lu
   * (isDown faux) ne compte pas : le front survit jusqu'à Actions.endFrame(), appelé après poll() dans la boucle.
   * @param {string} action
   * @returns {boolean}
   */
  pressed(action) {
    const actions = this._actions;
    return actions.isDown(action) && actions.justPressed(action) && !this._consumedFronts.has(action);
  }

  /**
   * État courant (maintenu) de l'action.
   * @param {string} action
   * @returns {boolean}
   */
  isDown(action) {
    return this._actions.isDown(action);
  }

  /**
   * Souris capturée (pointer lock : canvas.requestPointerLock) ou non. false → manche et deltas remis à zéro.
   * @param {boolean} captured
   * @returns {void}
   */
  setCaptured(captured) {
    this._captured = captured;
    if (!captured) this._zeroStick();
  }

  /** Vrai si la souris est déclarée capturée. @returns {boolean} */
  isCaptured() {
    return this._captured;
  }

  /** Perte du focus de la fenêtre (blur, perte du pointer lock) : touches, boutons, fronts, manche et deltas à zéro. */
  releaseAll() {
    this._actions.releaseAll();
    this._consumedFronts.clear();
    this._zeroStick();
  }

  /** Manche virtuel et deltas de souris cumulés à zéro. @returns {void} */
  _zeroStick() {
    this.stick.set(0, 0);
    this._deltaX = 0;
    this._deltaY = 0;
  }
}

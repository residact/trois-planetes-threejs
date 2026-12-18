// Nomspaces Cfg « méta/jeu » (contrat T-0083, lot C) : Keys, Spawn, Testbed, Messages, Perf, World, Hud.
// Déplacés TELS QUELS depuis cfg.js (aucune valeur changée ; codes physiques AZERTY T-0043, graine 7) ; la façade
// cfg.js les ré-assemble dans Cfg. Module PUR : aucun DOM, aucune scène, aucun import de cfg.js (pas de cycle).
// Unités : mètres, secondes. Objets gelés. Réservé à l'architecte.
import * as THREE from "three";

/** Touches : codes physiques (KeyboardEvent.code — la position physique des touches, pas l'étiquette).
 * Schéma conception 02-gameplay (Q/D roulis ; A/E lacet ; Z/S poussée) : les codes PHYSIQUES sont alignés
 * sur les ÉTIQUETTES AZERTY du clavier de référence.
 * Table étiquette AZERTY ↔ code physique :
 *   Z (poussée avant) ↔ KeyW   S (freinage) ↔ KeyS
 *   A (lacet gauche)  ↔ KeyQ   E (lacet droit) ↔ KeyE
 *   Q (roulis gauche) ↔ KeyA   D (roulis droit) ↔ KeyD
 * Cas limite assumé : sur un clavier QWERTY, les mêmes codes physiques donnent Q/E = lacet et A/D =
 * roulis (compromis : le joueur de référence est AZERTY). */
export const Keys = Object.freeze({
  /** Étiquette AZERTY « Z » (poussée avant). */
  THRUST_FORWARD: "KeyW",
  /** Étiquette AZERTY « S » (freinage). */
  THRUST_BACK: "KeyS",
  /** Étiquette AZERTY « A » (lacet gauche, conception 02-gameplay). */
  YAW_LEFT: "KeyQ",
  /** Étiquette AZERTY « E » (lacet droit, conception 02-gameplay). */
  YAW_RIGHT: "KeyE",
  /** Translation latérale : flèches gauche / droite. */
  STRAFE_LEFT: "ArrowLeft",
  STRAFE_RIGHT: "ArrowRight",
  /** Étiquette AZERTY « Q » (roulis gauche, conception 02-gameplay). */
  ROLL_LEFT: "KeyA",
  /** Étiquette AZERTY « D » (roulis droit, conception 02-gameplay). */
  ROLL_RIGHT: "KeyD",
  UP: "Space",
  DOWN: "ControlLeft",
  BOOST: "ShiftLeft",
  INTERACT: "KeyF",
  GEAR: "KeyG",
  FLIGHT_ASSIST: "KeyV",
  BASE_MENU: "KeyB",
  /** Missile (aussi : clic droit, MISSILE_BUTTON). */
  MISSILE: "KeyR",
  /** Minicarte affichée / masquée. */
  MINIMAP: "KeyM",
  PAUSE: "Escape",
  /** Boutons de la souris : tir laser (maintenu), missile (front montant, comme MISSILE).
   * Convention de src/core/actions.js : "Mouse0".."Mouse2". */
  FIRE_BUTTON: "Mouse0",
  MISSILE_BUTTON: "Mouse2",
});

/** Apparition provisoire du J1 (avant les bases du J4) : planète A, côté jour (soleil ≈ 40° au-dessus de
 * l'horizon à la phase Base.START_SUN_PHASE), EN VOL à ALTITUDE m au-dessus du sol. */
export const Spawn = Object.freeze({
  PLANET: 0,
  LAT_DEG: -10,
  LON_DEG: -80,
  ALTITUDE: 150,
  /** Planètes construites par Universe (indices dans Cfg.Planet.PLANETS) : A seule au J1, toutes au J4. */
  BUILT_PLANETS: Object.freeze([0]),
});

/** Banc d'essai plat (src/testbed/) : terrain carré centré sur l'origine, piste au centre.
 * Relief en code (PlaneGeometry subdivisée + hauteurs d'un bruit simplex maison, src/sim/noise.js). */
export const Testbed = Object.freeze({
  /** Côté du terrain (m) et résolution de la grille de hauteurs : 1 pas = SIZE / RESOLUTION m. */
  SIZE: 2048,
  RESOLUTION: 512,
  /** Relief : bruit simplex 3D coupé en 2D de fréquence RELIEF_FREQUENCY (1/m), hauteur 0..RELIEF_AMPLITUDE (m). */
  RELIEF_AMPLITUDE: 60,
  RELIEF_FREQUENCY: 0.004,
  SEED: 7,
  /** Zone plate autour du centre : rayon plein (m) puis raccord (m). */
  FLAT_RADIUS: 300,
  FLAT_BLEND: 200,
  /** Piste au centre, dans l'axe −Z (m). */
  RUNWAY_LENGTH: 600,
  RUNWAY_WIDTH: 40,
  /** Piste : couleur et épaisseur (m) de la dalle posée sur le sol plat. */
  RUNWAY_COLOR: new THREE.Color(0.18, 0.18, 0.2),
  RUNWAY_THICKNESS: 0.2,
  /** Gravité uniforme (m/s², vers −Y) et altitude d'apparition (m au-dessus du sol). */
  GRAVITY: 9,
  SPAWN_ALTITUDE: 20,
});

export const Messages = Object.freeze({
  /** Durée d'affichage par défaut (s) et nombre de messages visibles. */
  DEFAULT_DURATION: 3,
  MAX_VISIBLE: 4,
});

/** Mesures de performance lues par le smoke test (tools/web/smoke.mjs). (choix de l'architecte) */
export const Perf = Object.freeze({
  /** Lissage exponentiel des durées CPU par image (0..1). */
  SMOOTHING_ALPHA: 0.1,
});

/** Monde de départ du gabarit : cube de remplacement et caméra d'aperçu, le temps que le premier jalon
 * (M1) pose la vraie planète. (choix de l'architecte : bloc provisoire, remplacé par les tickets du jalon) */
export const World = Object.freeze({
  CUBE_COLOR: 0x4fa3ff,
  CUBE_ROUGHNESS: 0.5,
  CUBE_SPIN_SPEED: 0.8,
  SUN_COLOR: 0xffffff,
  SUN_INTENSITY: 3,
  SUN_POSITION: Object.freeze([3, 5, 2]),
  AMBIENT_INTENSITY: 0.4,
  CAMERA_POSITION: Object.freeze([0, 1.5, 4]),
  CAMERA_LOOK_AT: Object.freeze([0, 0, 0]),
});

export const Hud = Object.freeze({
  /** Fréquence max de mise à jour de l'interface (Hz). */
  REFRESH_RATE: 15,
  /** Seuils de vitesse verticale (m/s) : alerte, danger. */
  VERTICAL_SPEED_WARN: 4,
  VERTICAL_SPEED_DANGER: 6,
});

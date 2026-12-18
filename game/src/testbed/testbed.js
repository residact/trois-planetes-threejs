// Banc d'essai plat (jalon M1) : terrain carré 2 km × 2 km centré sur l'origine, piste centrale, gravité
// uniforme. Sert à juger le vol sans planète (critère de sortie M1 : vol à 350 m/s avec position interpolée,
// aucun saut > 1 image). Le terrain pur (heightAt) et son maillage (build) sont déterministes ; l'intégration
// (openTestbed / stepTestbed / interpolateTestbed / updateTestbed) branche Player + ChaseCamera + commandes
// DebugHook. Aucun DOM ici : three + sim + core + entities + world + debug uniquement.
import * as THREE from "three";
import { Assets } from "../core/assets.js";
import { Cfg } from "../core/cfg.js";
import { BOOST, LIFT_DOWN, LIFT_UP, THRUST_BACK, THRUST_FORWARD } from "../core/input_setup.js";
import { FlightEnv } from "../core/types/flight_env.js";
import { ShipControls } from "../core/types/ship_controls.js";
import { FlightSim } from "../sim/flight_sim.js";
import { createNoise3D } from "../sim/noise.js";
import { ChaseCamera } from "../entities/chase_camera.js";
import { Player } from "../entities/player.js";
import { computeShipAnim } from "../entities/ship_animations.js";
import { createShipRig } from "../entities/ship_rig.js";
import { SunLight } from "../world/sun.js";
import { disposeWorld } from "../world/scene.js";
import { debugHook } from "../debug/debug_hook.js";

/**
 * Pilotage du jeu (retour de createGame, src/main.js) : scène, caméra, renderer.
 * @typedef {{ scene: THREE.Scene, camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer,
 *   actions: import("../core/actions.js").Actions }} GameHandle
 */

/** Orientation piste : le nez (+Z) vers −Z (demi-tour autour de Y), haut monde inchangé. */
const RUNWAY_ORIENTATION = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
/** Point d'apparition : au-dessus du centre de la zone plate, à SPAWN_ALTITUDE. */
const SPAWN_POSITION = new THREE.Vector3(0, Cfg.Testbed.SPAWN_ALTITUDE, 0);
/** Phase du soleil : quart de cycle → soleil côté +Z (derrière la caméra), éclaire la piste. */
const SUN_PHASE = 0.25;

/** Terrain du banc (null avant la première ouverture). @type {Testbed | null} */
let testbed = null;
/** Groupe three du terrain (null avant la première ouverture). @type {THREE.Group | null} */
let testbedGroup = null;
/** Vaisseau du joueur (null avant la première ouverture). @type {Player | null} */
let player = null;
/** Caméra de poursuite (null avant la première ouverture). @type {ChaseCamera | null} */
let chaseCamera = null;
/** Soleil directionnel (null avant la première ouverture). @type {SunLight | null} */
let sun = null;
/** Lumière ambiante (null avant la première ouverture). @type {THREE.AmbientLight | null} */
let ambient = null;
/** Rig du vaisseau du banc. @type {import("../entities/ship_rig.js").ShipRig | null} */ let shipRig = null;
/** Actions du jeu. @type {import("../core/actions.js").Actions | null} */ let testbedActions = null;
/** Snap caméra en attente (téléportation : aucun retard, aucun lissage). @type {boolean} */
let cameraSnapPending = true;

/**
 * Environnement du banc : aucune planète, gravité uniforme vers −Y, pas d'air (vide → vitesse max 350 m/s).
 * Réutilisé d'un pas à l'autre (aucune allocation).
 * @type {FlightEnv}
 */
const env = new FlightEnv();
env.planet = -1; env.airDensity = 0; env.gasDensity = 0; env.altitude = Infinity;
env.gravity.set(0, -Cfg.Testbed.GRAVITY, 0);

/** Commandes de l'autopilote (réutilisées, aucune allocation par pas). @type {ShipControls} */
const autoControls = new ShipControls();
/** Transform de l'état AVANT le pas courant (interpolation du rendu). */
const previousPosition = new THREE.Vector3();
const previousQuaternion = new THREE.Quaternion();
/** Temporaires d'interpolation (aucune allocation par image). */
const scratchPosition = new THREE.Vector3();
const scratchQuaternion = new THREE.Quaternion();
const shipAnimOut = { plasma: 0, gear: 0, floatSpeed: 0, gimbalPitch: 0, gimbalYaw: 0 }; // demandes préallouées.
const shipAnimInput = { alive: true, landed: false, gearDown: false, forward: 0, lift: 0 }; // état + commandes.

/**
 * Terrain du banc d'essai : hauteur déterministe (bruit simplex seedé, zone plate centrale) et maillage three.
 * Pure (three math + sim) : testable sans navigateur.
 */
export class Testbed {
  /**
   * @param {number} [seed] graine du bruit de relief (défaut Cfg.Testbed.SEED) ; deux graines différentes
   *   donnent deux reliefs différents (test de déterminisme).
   */
  constructor(seed = Cfg.Testbed.SEED) {
    /** @type {(x: number, y: number, z: number) => number} */
    this._noise = createNoise3D(seed);
  }

  /**
   * Hauteur (m) en (x, z) : bruit simplex 3D coupé en 2D en (x × fréquence, 0, z × fréquence), normalisé 0..1,
   * × RELIEF_AMPLITUDE, APLATI à 0 dans FLAT_RADIUS puis raccord lissé (smoothstep) sur FLAT_BLEND.
   * Même formule que le maillage ; déterministe ; |heightAt| ≤ RELIEF_AMPLITUDE.
   * @param {number} x
   * @param {number} z
   * @returns {number} hauteur en mètres
   */
  heightAt(x, z) {
    const frequency = Cfg.Testbed.RELIEF_FREQUENCY;
    const raw = (this._noise(x * frequency, 0, z * frequency) + 1) / 2;
    const distance = Math.hypot(x, z);
    const flatRadius = Cfg.Testbed.FLAT_RADIUS;
    if (distance <= flatRadius) return 0;
    const blend = Cfg.Testbed.FLAT_BLEND;
    let factor = 1;
    if (distance < flatRadius + blend) {
      const t = (distance - flatRadius) / blend;
      factor = t * t * (3 - 2 * t);
    }
    return raw * Cfg.Testbed.RELIEF_AMPLITUDE * factor;
  }

  /**
   * Maillage du banc : grille de terrain (RESOLUTION+1)² sur SIZE + la dalle de piste. Groupe nommé "Testbed".
   * @returns {THREE.Group}
   */
  build() {
    const group = new THREE.Group();
    group.name = "Testbed";
    group.add(this._buildTerrain(), this._buildRunway());
    return group;
  }

  /**
   * Maillage du terrain : PlaneGeometry subdivisée (grid RESOLUTION+1), hauteurs des sommets = heightAt,
   * normales recalculées. Matériau standard (couleur neutre, pas de palette au Cfg pour le banc).
   * @returns {THREE.Mesh}
   */
  _buildTerrain() {
    const size = Cfg.Testbed.SIZE;
    const resolution = Cfg.Testbed.RESOLUTION;
    const geometry = new THREE.PlaneGeometry(size, size, resolution, resolution);
    geometry.rotateX(-Math.PI / 2);
    const positions = geometry.attributes.position;
    for (let index = 0; index < positions.count; index += 1) {
      positions.setY(index, this.heightAt(positions.getX(index), positions.getZ(index)));
    }
    positions.needsUpdate = true;
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ roughness: 1 }));
    mesh.name = "Terrain";
    return mesh;
  }

  /**
   * Dalle de piste : RUNWAY_WIDTH × RUNWAY_LENGTH, épaisseur RUNWAY_THICKNESS, posée sur le sol plat (axe −Z).
   * @returns {THREE.Mesh}
   */
  _buildRunway() {
    const geometry = new THREE.BoxGeometry(
      Cfg.Testbed.RUNWAY_WIDTH, Cfg.Testbed.RUNWAY_THICKNESS, Cfg.Testbed.RUNWAY_LENGTH);
    const mesh = new THREE.Mesh(geometry,
      new THREE.MeshStandardMaterial({ color: Cfg.Testbed.RUNWAY_COLOR, roughness: 1 }));
    mesh.name = "Runway";
    mesh.position.y = Cfg.Testbed.RUNWAY_THICKNESS / 2;
    return mesh;
  }
}

/**
 * Remplace le contenu de la scène par le banc d'essai (terrain, piste, soleil + ambiance Cfg.Sun), place le
 * Player au spawn orienté vers la piste et enregistre la commande testbed_spawn. Appelé deux fois : une seule
 * instance (l'ancienne construction est disposée, le modèle du vaisseau partagé n'est jamais disposé).
 * @param {GameHandle} game
 * @returns {void}
 */
export function openTestbed(game) {
  _disposePrevious(game);
  game.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  testbed = new Testbed();
  testbedGroup = testbed.build();
  game.scene.add(testbedGroup);
  sun = new SunLight(); sun.setPhase(SUN_PHASE); game.scene.add(sun);
  ambient = new THREE.AmbientLight(Cfg.World.SUN_COLOR, Cfg.Sun.AMBIENT);
  ambient.name = "Ambient"; game.scene.add(ambient);
  player = new Player(); testbedActions = game.actions;
  // Modèle chargé par Assets ; absent (headless) → Group de remplacement agrandi pour rester visible.
  const shipGroup = Assets.instantiateModel("chasseur_v2");
  shipRig = createShipRig(shipGroup, Assets.getAnimations("chasseur_v2"));
  if (!Assets.hasModel("chasseur_v2")) shipGroup.scale.setScalar(Cfg.Ship.COLLISION_BOX.x / 2);
  player.add(shipGroup);
  game.scene.add(player);
  chaseCamera = new ChaseCamera(game.camera);
  _placeAtSpawn();
  debugHook.registerCommand("testbed_spawn", (speed) => {
    if (player === null) return;
    player.placeAtTransform(SPAWN_POSITION, RUNWAY_ORIENTATION);
    player.setSpeed(Number(speed));
    previousPosition.copy(player.state.position);
    previousQuaternion.copy(player.state.quaternion);
    cameraSnapPending = true;
  });
  // Le terrain du banc est construit de façon synchrone : toujours « prêt » (nom dédié au banc, sans écraser
  // la commande de même nom du mode monde).
  debugHook.registerCommand("testbed_ready", () => true);
}

/**
 * Un pas de simulation du vaisseau du banc (appelé par main.js dans update(step)) : autopilote puis Player.step.
 * Autopilote : thrust 1 tant que |vitesse| < vitesse max (densité 0 → 350 m/s), puis 0 ; sustentation (lift)
 * annulant la gravité uniforme pour garder un vol HORIZONTAL (densité 0 : aucune portance aérodynamique, sinon
 * le vaisseau tombe dès que la poussée est coupée). Mémorise la transform précédente pour l'interpolation.
 * @param {number} step durée du pas (secondes)
 * @returns {void}
 */
export function stepTestbed(step) {
  if (player === null) return;
  const maxSpeed = FlightSim.maxSpeed(player.params, env.airDensity, false);
  autoControls.thrust = player.speed() < maxSpeed ? 1 : 0;
  autoControls.lift = Cfg.Testbed.GRAVITY / player.params.thrustVertical;
  player.setControls(autoControls);
  previousPosition.copy(player.state.position);
  previousQuaternion.copy(player.state.quaternion);
  player.step(step, env);
  // Rigue l'animation du vaisseau du banc (T-0070) : actions brutes → computeShipAnim → rig.update, sans allocation.
  if (shipRig !== null && testbedActions !== null) {
    shipAnimInput.alive = player.alive;
    shipAnimInput.landed = player.state.landed;
    shipAnimInput.gearDown = player.state.gearDown;
    shipAnimInput.forward = testbedActions.isDown(THRUST_FORWARD) ? 1 : testbedActions.isDown(THRUST_BACK) ? -1 : 0;
    shipAnimInput.lift = (testbedActions.isDown(LIFT_UP) ? 1 : 0) - (testbedActions.isDown(LIFT_DOWN) ? 1 : 0);
    computeShipAnim(shipAnimOut, shipAnimInput, shipAnimInput, testbedActions.isDown(BOOST), step);
    shipRig.update(step, shipAnimOut);
  }
}

/**
 * Applique au groupe du vaisseau l'alpha du FixedStepper : position interpolée (lerp) et orientation (slerp)
 * entre le pas précédent et le pas courant (05-lecons § 3 : rendu interpolé, aucun tremblement à 350 m/s).
 * Appelée par main.js AVANT updateTestbed (ChaseCamera lit alors le groupe interpolé).
 * @param {number} alpha fraction de pas restante (0..1)
 * @returns {void}
 */
export function interpolateTestbed(alpha) {
  if (player === null) return;
  const t = Math.min(Math.max(alpha, 0), 1);
  scratchPosition.lerpVectors(previousPosition, player.state.position, t);
  scratchQuaternion.slerpQuaternions(previousQuaternion, player.state.quaternion, t);
  player.position.copy(scratchPosition);
  player.quaternion.copy(scratchQuaternion);
}

/**
 * Mise à jour par image du banc (appelée par main.js) : ChaseCamera.updateView sur la transform INTERPOLÉE du
 * vaisseau (groupe posé par interpolateTestbed), avec snap après téléportation. Pas de simulation du vaisseau
 * (faite dans stepTestbed). dt ≤ 0 → rien.
 * @param {number} dt durée de l'image (secondes)
 * @returns {void}
 */
export function updateTestbed(dt) {
  if (player === null || chaseCamera === null || dt <= 0) return;
  chaseCamera.updateView(player.position, player.quaternion, dt, cameraSnapPending);
  cameraSnapPending = false;
  chaseCamera.setFeedback(player.speed() / Cfg.Ship.MAX_SPEED_SPACE, false, 0);
}

/** Place le vaisseau au spawn (vitesse nulle), aligne l'interpolation et demande le snap caméra. @returns {void} */
function _placeAtSpawn() {
  if (player === null) return;
  player.placeAtTransform(SPAWN_POSITION, RUNWAY_ORIENTATION);
  previousPosition.copy(player.state.position);
  previousQuaternion.copy(player.state.quaternion);
  cameraSnapPending = true;
}

/**
 * Dispose la construction précédente avant une seconde ouverture. Première ouverture : retire le contenu du
 * gabarit (cube du monde de départ, lumières du gabarit) via disposeWorld.
 * @param {GameHandle} game
 * @returns {void}
 */
function _disposePrevious(game) {
  if (testbedGroup === null) {
    disposeWorld({ scene: game.scene });
    return;
  }
  _disposeMeshGroup(testbedGroup);
  testbedGroup.removeFromParent(); testbedGroup = null;
  if (sun !== null) { sun.dispose(); sun.removeFromParent(); sun = null; }
  if (ambient !== null) { ambient.dispose(); ambient.removeFromParent(); ambient = null; }
  if (player !== null) {
    // Les ressources du modèle du vaisseau sont partagées (cache Assets) : on détache sans jamais disposer.
    player.removeFromParent(); player = null;
  }
  chaseCamera = null; testbed = null; shipRig = null;
}

/**
 * Dispose géométries et matériaux OWNÉS par un groupe (terrain, piste). Les matériaux sont propres à chaque mesh.
 * @param {THREE.Group} group
 * @returns {void}
 */
function _disposeMeshGroup(group) {
  group.traverse((object) => {
    const mesh = /** @type {THREE.Mesh} */ (object);
    mesh.geometry?.dispose();
    const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const material of materials) material.dispose();
  });
}
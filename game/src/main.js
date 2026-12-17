// Point d'entrée et module d'intégration : assemble le rendu, la simulation à pas fixe, les entrées, le HUD et
// le crochet de debug. Trois modes coexistent : « monde » (défaut : Univers, Player, ChaseCamera), « aperçu »
// (T-0023) et « banc d'essai » (T-0024) ; les commandes open_preview / open_testbed basculent d'un mode à
// l'autre (les commandes de debug vivent dans src/debug/debug_commands.js). Les valeurs de réglage viennent
// de src/core/cfg.js, jamais d'ici.
import * as THREE from "three";
import { Actions } from "./core/actions.js";
import { Assets } from "./core/assets.js";
import { Cfg } from "./core/cfg.js";
import { events } from "./core/events.js";
import { FixedStepper } from "./core/loop.js";
import { buildBindings } from "./core/input_setup.js";
import { ShipInput } from "./core/ship_input.js";
import { FlightEnv } from "./core/types/flight_env.js";
import { ChaseCamera } from "./entities/chase_camera.js";
import { Player } from "./entities/player.js";
import { debugHook } from "./debug/debug_hook.js";
import { registerDebugCommands } from "./debug/debug_commands.js";
import { openPreview, updatePreview } from "./debug/world_preview.js";
import { interpolateTestbed, openTestbed, stepTestbed, updateTestbed } from "./testbed/testbed.js";
import { SunLight } from "./world/sun.js";
import { Universe } from "./world/universe.js";
import { disposeWorld } from "./world/scene.js";
import { WorldEnv } from "./world/world_env.js";
import { Hud } from "./ui/hud.js";

/** Mode courant : « monde » (Univers), « aperçu » ou « banc d'essai ». */
let mode = "world";

// État du mode monde (null hors mode monde) : les modules aperçu et banc d'essai gèrent le leur.
/** @type {Universe | null} */
let universe = null;
/** @type {Player | null} */
let player = null;
/** @type {SunLight | null} */
let worldSun = null;
/** @type {ChaseCamera | null} */
let chaseCamera = null;
/** @type {ShipInput | null} */
let shipInput = null;

/** Environnement de vol réutilisé d'un pas à l'autre (aucune allocation). @type {FlightEnv} */
const flightEnv = new FlightEnv();
/** Transform de l'état AVANT le pas courant (interpolation du rendu). */
const previousPosition = new THREE.Vector3();
const previousQuaternion = new THREE.Quaternion();
/** Transform interpolée de l'image courante (temporaires, aucune allocation par frame). */
const interpolatedPosition = new THREE.Vector3();
const interpolatedQuaternion = new THREE.Quaternion();
/** Snap caméra en attente (apparition, téléportation) : aucun retard, aucun lissage. */
let cameraSnapPending = true;

/**
 * Crée le jeu sur un canvas. Renvoie l'objet de pilotage (aussi publié dans `window.__game` pour les contrôles de
 * l'usine : smoke test, captures, outil three_console).
 * @param {HTMLCanvasElement} canvas
 */
export function createGame(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: Cfg.Render.ANTI_ALIAS,
    logarithmicDepthBuffer: Cfg.Render.LOGARITHMIC_DEPTH_BUFFER,
  });
  renderer.setClearColor(Cfg.Render.CLEAR_COLOR);
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio ?? 1, Cfg.Render.MAX_PIXEL_RATIO));

  const scene = new THREE.Scene();
  new WorldEnv().setup(renderer, scene);
  const camera = new THREE.PerspectiveCamera(Cfg.Render.FOV, 1, Cfg.Render.NEAR, Cfg.Render.FAR);

  const actions = new Actions(buildBindings());
  const stepper = new FixedStepper(Cfg.Sim.DT, Cfg.Sim.MAX_STEPS_PER_FRAME);
  const timer = new THREE.Timer();
  const hud = new Hud(document.getElementById("hud") ?? document.body);
  const state = {
    frame: 0,
    simSteps: 0,
    running: false,
    /** Images par seconde, lissé exponentiellement (commande « stats »). */
    fps: 0,
    /** Durées CPU lissées (ms) et cumulées (pour les mesures du smoke test). */
    perf: {
      simMs: 0, renderMs: 0,
      simTotal: 0, simMax: 0, renderTotal: 0, renderMax: 0,
    },
  };

  // Monde (mode « monde ») : soleil en phase de départ, univers (planète A, étoiles), joueur, caméra, entrées.
  worldSun = new SunLight();
  worldSun.setPhase(Cfg.Base.START_SUN_PHASE);
  // La target est ENFANT de la lumière (sun.js) : position locale compensatoire pour viser le centre de la
  // planète A, et jamais rendue elle-même (taches noires, diagnostic T-0023).
  worldSun.target.position.copy(worldSun.position).negate();
  worldSun.target.visible = false;
  scene.add(worldSun);
  universe = new Universe();
  universe.build(worldSun);
  scene.add(universe);
  player = new Player();
  // Le modèle du vaisseau est chargé par Assets ; s'il est absent (XHR synchrone refusé par le navigateur),
  // le Group de remplacement (sphère de 1 m) est agrandi à la longueur du vaisseau (Cfg.Ship.COLLISION_BOX.x)
  // pour rester visible dans les captures (même repli que le banc d'essai).
  const shipModel = Assets.instantiateModel("player_ship");
  if (!Assets.hasModel("player_ship")) shipModel.scale.setScalar(Cfg.Ship.COLLISION_BOX.x / 2);
  player.add(shipModel);
  scene.add(player);
  chaseCamera = new ChaseCamera(camera);
  shipInput = new ShipInput(actions);
  spawnPlayer();

  // Souris : pointer lock au clic (coupé pendant un scénario), deltas de vol vers ShipInput.
  const onCanvasClick = () => {
    if (!debugHook.isActive()) canvas.requestPointerLock();
  };
  const onPointerLockChange = () => shipInput?.setCaptured(document.pointerLockElement === canvas);
  /** @param {MouseEvent} mouseEvent */
  const onMouseMove = (mouseEvent) => shipInput?.feedMouseMove(mouseEvent.movementX, mouseEvent.movementY);

  function resize() {
    const width = canvas.clientWidth || globalThis.innerWidth || 1;
    const height = canvas.clientHeight || globalThis.innerHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  /** Un pas de simulation (durée fixe). La logique du jeu s'ajoute ici, jamais dans le rendu.
   * @param {number} step durée du pas en secondes */
  function update(step) {
    if (mode === "world") stepWorld(step);
    else if (mode === "testbed") stepTestbed(step);
    state.simSteps += 1;
    actions.endFrame();
  }

  /**
   * Une image : avance la simulation de `deltaSeconds`, puis rend selon le mode courant.
   * @param {number} deltaSeconds
   */
  function frame(deltaSeconds) {
    const t0 = performance.now();
    const { alpha } = stepper.advance(deltaSeconds, update);
    const t1 = performance.now();
    if (mode === "preview") {
      updatePreview(camera.position, timer.getElapsed());
    } else if (mode === "testbed") {
      // Rendu interpolé : alpha du FixedStepper appliqué au vaisseau, puis caméra de poursuite.
      interpolateTestbed(alpha);
      updateTestbed(deltaSeconds);
    } else {
      renderWorld(alpha, deltaSeconds, camera);
    }
    renderer.render(scene, camera);
    const t2 = performance.now();
    const simMs = t1 - t0;
    const renderMs = t2 - t1;
    state.perf.simMs += (simMs - state.perf.simMs) * Cfg.Perf.SMOOTHING_ALPHA;
    state.perf.renderMs += (renderMs - state.perf.renderMs) * Cfg.Perf.SMOOTHING_ALPHA;
    state.perf.simTotal += simMs;
    state.perf.renderTotal += renderMs;
    state.perf.simMax = Math.max(state.perf.simMax, simMs);
    state.perf.renderMax = Math.max(state.perf.renderMax, renderMs);
    if (deltaSeconds > 0) {
      state.fps += (1 / deltaSeconds - state.fps) * Cfg.Perf.SMOOTHING_ALPHA;
    }
    state.frame += 1;
    hud.update(state);
  }

  /**
   * @param {number} timestamp horloge rAF (ms)
   */
  function onAnimationFrame(timestamp) {
    timer.update(timestamp);
    frame(timer.getDelta());
  }

  const game = {
    renderer,
    scene,
    camera,
    actions,
    events,
    state,
    /** Avance de `count` images à 60 Hz, sans attendre l'horloge (tests, smoke). */
    advance(count = 1) {
      for (let index = 0; index < count; index += 1) frame(Cfg.Sim.DT);
    },
    /** Une image de durée donnée en secondes (mesures du smoke test).
     * @param {number} deltaSeconds */
    step(deltaSeconds) {
      frame(deltaSeconds);
    },
    start() {
      if (state.running) return;
      state.running = true;
      renderer.setAnimationLoop(onAnimationFrame);
    },
    stop() {
      state.running = false;
      renderer.setAnimationLoop(null);
    },
    /** Libère tout ce que le jeu a créé : univers, joueur, écouteurs, HUD, renderer. */
    dispose() {
      this.stop();
      globalThis.removeEventListener?.("resize", resize);
      canvas.removeEventListener("click", onCanvasClick);
      canvas.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("pointerlockchange", onPointerLockChange);
      actions.dispose();
      events.clear();
      hud.dispose();
      leaveWorldMode();
      // Libère aussi le contenu des modes « aperçu » et « banc d'essai » (ils ne disposent pas le leur ici).
      disposeWorld({ scene });
      renderer.dispose();
    },
  };

  globalThis.addEventListener?.("resize", resize);
  resize();
  actions.attach();
  canvas.addEventListener("click", onCanvasClick);
  canvas.addEventListener("mousemove", onMouseMove);
  document.addEventListener("pointerlockchange", onPointerLockChange);
  registerDebugCommands(game, {
    getPlayer: () => player,
    getUniverse: () => universe,
    snapCamera: () => {
      cameraSnapPending = true;
    },
    openPreview: () => openPreviewMode(game),
    openTestbed: () => openTestbedMode(game),
  });
  return game;
}

/**
 * Un pas de simulation du mode monde : entrées → commandes → environnement de vol → Player.step (la position
 * est intégrée par FlightSim). Mémorise la transform précédente pour l'interpolation du rendu.
 * @param {number} step durée du pas (secondes)
 * @returns {void}
 */
function stepWorld(step) {
  if (player === null || universe === null || shipInput === null) return;
  player.setControls(shipInput.poll(step));
  universe.fillEnv(player.state.position, flightEnv);
  previousPosition.copy(player.state.position);
  previousQuaternion.copy(player.state.quaternion);
  player.step(step, flightEnv);
  universe.step(step);
}

/**
 * Rendu du mode monde : transform INTERPOLÉE du vaisseau (alpha du FixedStepper, aucun saut à 350 m/s),
 * caméra de poursuite sur ces valeurs interpolées, puis mise à jour de l'univers (quadtree, drain du pool,
 * étoiles sur la caméra).
 * @param {number} alpha fraction de pas restante (0..1)
 * @param {number} deltaSeconds durée de l'image (secondes)
 * @param {THREE.PerspectiveCamera} camera caméra du jeu
 * @returns {void}
 */
function renderWorld(alpha, deltaSeconds, camera) {
  if (player === null || universe === null || chaseCamera === null || deltaSeconds <= 0) return;
  const t = Math.min(Math.max(alpha, 0), 1);
  interpolatedPosition.lerpVectors(previousPosition, player.state.position, t);
  interpolatedQuaternion.slerpQuaternions(previousQuaternion, player.state.quaternion, t);
  player.position.copy(interpolatedPosition);
  player.quaternion.copy(interpolatedQuaternion);
  universe.updateView(camera.position, deltaSeconds);
  chaseCamera.updateView(player.position, player.quaternion, deltaSeconds, cameraSnapPending);
  cameraSnapPending = false;
  chaseCamera.setFeedback(player.speed() / Cfg.Ship.MAX_SPEED_SPACE, false, 0);
}

/**
 * Apparition au spawn (Cfg.Spawn) : position et orientation, snap caméra immédiat, événement player_spawned.
 * Appelé deux fois : aucun doublon de scène (le groupe du joueur est le même, seule sa transform change).
 * @returns {void}
 */
function spawnPlayer() {
  if (player === null) return;
  player.placeAt(Cfg.Spawn.PLANET, Cfg.Spawn.ALTITUDE, Cfg.Spawn.LAT_DEG, Cfg.Spawn.LON_DEG);
  previousPosition.copy(player.state.position);
  previousQuaternion.copy(player.state.quaternion);
  player.position.copy(player.state.position);
  player.quaternion.copy(player.state.quaternion);
  cameraSnapPending = true;
  events.emit("player_spawned", { position: player.state.position.clone() });
}

/** Quitte le mode monde : univers disposé (GPU), soleil détaché, joueur détaché (modèle partagé jamais disposé).
 * @returns {void} */
function leaveWorldMode() {
  if (mode !== "world") return;
  if (universe !== null) {
    universe.dispose();
    universe = null;
  }
  if (worldSun !== null) {
    worldSun.removeFromParent();
    worldSun = null;
  }
  if (player !== null) {
    player.removeFromParent();
    player = null;
  }
  chaseCamera = null;
  shipInput = null;
}

/**
 * Ouvre l'aperçu du monde (commande open_preview) : quitte le mode monde, puis remplace la scène par
 * l'aperçu (world_preview.js).
 * @param {{ scene: THREE.Scene, camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer }} gameHandle
 * @returns {void}
 */
function openPreviewMode(gameHandle) {
  leaveWorldMode();
  openPreview(gameHandle);
  mode = "preview";
}

/**
 * Ouvre le banc d'essai (commande open_testbed) : quitte le mode monde, puis remplace la scène par le banc.
 * @param {{ scene: THREE.Scene, camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer }} gameHandle
 * @returns {void}
 */
function openTestbedMode(gameHandle) {
  leaveWorldMode();
  openTestbed(gameHandle);
  mode = "testbed";
}

function boot() {
  const canvas = document.getElementById("game");
  if (!(canvas instanceof HTMLCanvasElement)) return;
  const game = createGame(canvas);
  // @ts-expect-error publié pour le navigateur pilote (smoke, captures, outil three_console).
  globalThis.__game = game;
  game.start();
  debugHook.start();
}

if (typeof document !== "undefined") boot();
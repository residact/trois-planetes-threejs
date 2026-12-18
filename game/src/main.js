// Point d'entrée : rendu, simulation à pas fixe, entrées, HUD, crochet de debug. Trois modes : « monde » (défaut),
// « aperçu » (open_preview) et « banc d'essai » (open_testbed). Réglages : src/core/cfg.js ; commandes : src/debug/.
import * as THREE from "three";
import { Actions } from "./core/actions.js";
import { Assets } from "./core/assets.js";
import { Cfg } from "./core/cfg.js";
import { events } from "./core/events.js";
import { FixedStepper } from "./core/loop.js";
import { BOOST, buildBindings, LIFT_DOWN, LIFT_UP, THRUST_BACK, THRUST_FORWARD } from "./core/input_setup.js";
import { ShipInput } from "./core/ship_input.js";
import { ChaseCamera } from "./entities/chase_camera.js";
import { Player } from "./entities/player.js";
import { computeShipAnim } from "./entities/ship_animations.js";
import { createShipRig } from "./entities/ship_rig.js";
import { createReliefWorld, readFlightFronts, setPaused } from "./flight_fronts.js";
import { debugHook } from "./debug/debug_hook.js";
import { registerDebugCommands } from "./debug/debug_commands.js";
import { openPreview, updatePreview } from "./debug/world_preview.js";
import { interpolateTestbed, openTestbed, stepTestbed, updateTestbed } from "./testbed/testbed.js";
import { SunLight } from "./world/sun.js";
import { Universe } from "./world/universe.js";
import { disposeWorld } from "./world/scene.js";
import { WorldEnv } from "./world/world_env.js";
import { Hud } from "./ui/hud.js";
// Rétrocompat des imports de main.test.js (T-0060 : les fonctions vivent dans flight_fronts.js).
export { createReliefWorld, readFlightFronts, toggleFlightAssist } from "./flight_fronts.js";
/** Mode courant : « monde » (Univers), « aperçu » ou « banc d'essai ». */
let mode = "world";
// État du mode monde (null hors mode monde) : les modules aperçu et banc d'essai gèrent le leur.
/** @type {Universe | null} */ let universe = null;
/** @type {Player | null} */ let player = null;
/** @type {SunLight | null} */ let worldSun = null;
/** @type {ChaseCamera | null} */ let chaseCamera = null;
/** @type {ShipInput | null} */ let shipInput = null;
/** Rig du vaisseau du mode monde. @type {import("./entities/ship_rig.js").ShipRig | null} */ let shipRig = null;

/** Transform de l'état AVANT le pas courant (interpolation du rendu). */
const previousPosition = new THREE.Vector3();
const previousQuaternion = new THREE.Quaternion();
/** Transform interpolée de l'image courante (temporaires, aucune allocation par frame). */
const interpolatedPosition = new THREE.Vector3();
const interpolatedQuaternion = new THREE.Quaternion();
/** Snap caméra en attente (apparition, téléportation) : aucun retard, aucun lissage. */
let cameraSnapPending = true;
const shipAnimOut = { plasma: 0, gear: 0, floatSpeed: 0, gimbalPitch: 0, gimbalYaw: 0 }; // demandes préallouées.
const shipAnimInput = { alive: true, landed: false, gearDown: false, forward: 0, lift: 0 }; // état + commandes.

/** Crée le jeu sur un canvas ; publié dans `window.__game` pour l'usine. @param {HTMLCanvasElement} canvas */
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
    perf: { simMs: 0, renderMs: 0, simTotal: 0, simMax: 0, renderTotal: 0, renderMax: 0 },
  };

  // Monde (mode « monde ») : soleil en phase de départ, univers (planète A, étoiles), joueur, caméra, entrées.
  worldSun = new SunLight();
  worldSun.setPhase(Cfg.Base.START_SUN_PHASE);
  // La target est ENFANT de la lumière (sun.js) : viser le centre de la planète A, jamais rendue elle-même.
  worldSun.target.position.copy(worldSun.position).negate(); worldSun.target.visible = false;
  scene.add(worldSun);
  universe = new Universe();
  universe.build(worldSun);
  scene.add(universe);
  player = new Player();
  // Modèle chargé par Assets ; absent → Group de remplacement agrandi pour rester visible (repli du banc).
  const shipGroup = Assets.instantiateModel("chasseur_v2");
  shipRig = createShipRig(shipGroup, Assets.getAnimations("chasseur_v2"));
  if (!Assets.hasModel("chasseur_v2")) shipGroup.scale.setScalar(Cfg.Ship.COLLISION_BOX.x / 2);
  player.add(shipGroup);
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

  /** Un pas de simulation (durée fixe) ; la logique du jeu s'ajoute ici. @param {number} step (secondes) */
  function update(step) {
    if (mode === "world") stepWorld(step);
    else if (mode === "testbed") stepTestbed(step);
    state.simSteps += 1;
    actions.endFrame();
  }

  /** Une image : simule `deltaSeconds`, puis rend selon le mode courant. @param {number} deltaSeconds */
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
    state.perf.simTotal += simMs; state.perf.renderTotal += renderMs;
    state.perf.simMax = Math.max(state.perf.simMax, simMs);
    state.perf.renderMax = Math.max(state.perf.renderMax, renderMs);
    if (deltaSeconds > 0) state.fps += (1 / deltaSeconds - state.fps) * Cfg.Perf.SMOOTHING_ALPHA;
    state.frame += 1;
    hud.update(state);
  }

  /** @param {number} timestamp horloge rAF (ms) */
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
    /** Une image de durée donnée en secondes (mesures du smoke). @param {number} deltaSeconds */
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
      canvas.removeEventListener("click", onCanvasClick); canvas.removeEventListener("mousemove", onMouseMove);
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
  canvas.addEventListener("click", onCanvasClick); canvas.addEventListener("mousemove", onMouseMove);
  document.addEventListener("pointerlockchange", onPointerLockChange);
  registerDebugCommands(game, {
    getPlayer: () => player, getUniverse: () => universe, getChaseCamera: () => chaseCamera,
    snapCamera: () => { cameraSnapPending = true; },
    openPreview: () => openPreviewMode(game), openTestbed: () => openTestbedMode(game),
  });
  return game;
}

/** Monde de relief du mode monde (réutilisé, aucune allocation par pas). */ const reliefWorld = createReliefWorld();

/** Un pas du mode monde : fronts G/V AVANT poll() (§ 9.1), poll, Player.update(step, monde de relief).
 * @param {number} step durée du pas (secondes) */
function stepWorld(step) {
  if (player === null || universe === null || shipInput === null) return;
  if (!readFlightFronts(player, shipInput)) return; // En pause : on sort → ni computeShipAnim ni rig.update.
  player.setControls(shipInput.poll(step));
  previousPosition.copy(player.state.position); previousQuaternion.copy(player.state.quaternion);
  player.update(step, reliefWorld);
  universe.step(step);
  // Rigue l'animation du vaisseau (T-0070) : actions brutes → computeShipAnim → rig.update, sans allocation.
  if (shipRig !== null) {
    shipAnimInput.alive = player.alive;
    shipAnimInput.landed = player.state.landed;
    shipAnimInput.gearDown = player.state.gearDown;
    shipAnimInput.forward = shipInput.isDown(THRUST_FORWARD) ? 1 : shipInput.isDown(THRUST_BACK) ? -1 : 0;
    shipAnimInput.lift = (shipInput.isDown(LIFT_UP) ? 1 : 0) - (shipInput.isDown(LIFT_DOWN) ? 1 : 0);
    computeShipAnim(shipAnimOut, shipAnimInput, shipAnimInput, shipInput.isDown(BOOST), step);
    shipRig.update(step, shipAnimOut);
  }
}

/** Rendu du mode monde : vaisseau INTERPOLÉ (alpha du FixedStepper), caméra de poursuite, univers mis à jour.
 * @param {number} alpha (0..1) @param {number} deltaSeconds (s) @param {THREE.PerspectiveCamera} camera */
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

/** Apparition au spawn (Cfg.Spawn) : transform, snap caméra, événement player_spawned ; ré-appel sans doublon. */
function spawnPlayer() {
  if (player === null) return;
  player.placeAt(Cfg.Spawn.PLANET, Cfg.Spawn.ALTITUDE, Cfg.Spawn.LAT_DEG, Cfg.Spawn.LON_DEG);
  previousPosition.copy(player.state.position); previousQuaternion.copy(player.state.quaternion);
  player.position.copy(player.state.position);
  player.quaternion.copy(player.state.quaternion);
  cameraSnapPending = true;
  events.emit("player_spawned", { position: player.state.position.clone() });
}

/** Quitte le mode monde : univers disposé (GPU), soleil et joueur détachés (modèle partagé jamais disposé). */
function leaveWorldMode() {
  if (mode !== "world") return;
  setPaused(false);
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
  chaseCamera = null; shipInput = null; shipRig = null;
}

/** Ouvre l'aperçu du monde (open_preview) : quitte le mode monde, puis installe l'aperçu (world_preview.js).
 * @param {ReturnType<typeof createGame>} gameHandle */
function openPreviewMode(gameHandle) {
  leaveWorldMode(); openPreview(gameHandle); mode = "preview";
}

/** Ouvre le banc d'essai (open_testbed) : quitte le mode monde, puis installe le banc (testbed.js).
 * @param {ReturnType<typeof createGame>} gameHandle */
function openTestbedMode(gameHandle) {
  leaveWorldMode(); openTestbed(gameHandle); mode = "testbed";
}

function boot() {
  const canvas = document.getElementById("game");
  if (!(canvas instanceof HTMLCanvasElement)) return;
  Assets.preloadAsync().then(() => {
    const game = createGame(canvas);
    // @ts-expect-error publié pour le navigateur pilote (smoke, captures, outil three_console).
    globalThis.__game = game;
    game.start();
    debugHook.start();
  });
}

if (typeof document !== "undefined") boot();
// Point d'entrée : rendu, simulation à pas fixe, entrées, HUD, crochet de debug. Trois modes : « monde » (défaut),
// « aperçu » (open_preview) et « banc d'essai » (open_testbed). Réglages : src/core/cfg.js ; commandes : src/debug/.
import * as THREE from "three";
import { Actions } from "./core/actions.js";
import { Assets } from "./core/assets.js";
import { Cfg } from "./core/cfg.js";
import { events } from "./core/events.js";
import { FixedStepper } from "./core/loop.js";
import { FLIGHT_ASSIST, GEAR, PAUSE, buildBindings } from "./core/input_setup.js";
import { Ids } from "./core/ids.js";
import { ShipInput } from "./core/ship_input.js";
import { nearestPlanet } from "./sim/gravity.js";
import { ReliefRawSim } from "./sim/relief_raw_sim.js";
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
/** Pause du mode monde (Échap, S2 § 9.1 étape 3) : en pause, les fronts de pilotage ne sont pas lus. */
let paused = false;

// État du mode monde (null hors mode monde) : les modules aperçu et banc d'essai gèrent le leur.
/** @type {Universe | null} */ let universe = null;
/** @type {Player | null} */ let player = null;
/** @type {SunLight | null} */ let worldSun = null;
/** @type {ChaseCamera | null} */ let chaseCamera = null;
/** @type {ShipInput | null} */ let shipInput = null;

/** Transform de l'état AVANT le pas courant (interpolation du rendu). */
const previousPosition = new THREE.Vector3();
const previousQuaternion = new THREE.Quaternion();
/** Transform interpolée de l'image courante (temporaires, aucune allocation par frame). */
const interpolatedPosition = new THREE.Vector3();
const interpolatedQuaternion = new THREE.Quaternion();
/** Snap caméra en attente (apparition, téléportation) : aucun retard, aucun lissage. */
let cameraSnapPending = true;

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
  // La target est ENFANT de la lumière (sun.js) : position locale compensatoire pour viser le centre de la
  // planète A, et jamais rendue elle-même (taches noires, diagnostic T-0023).
  worldSun.target.position.copy(worldSun.position).negate();
  worldSun.target.visible = false;
  scene.add(worldSun);
  universe = new Universe();
  universe.build(worldSun);
  scene.add(universe);
  player = new Player();
  // Le modèle du vaisseau est chargé par Assets ; s'il est absent (XHR synchrone refusé), le Group de
  // remplacement (sphère de 1 m) est agrandi à Cfg.Ship.COLLISION_BOX.x pour rester visible (même repli que
  // le banc d'essai).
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
    getChaseCamera: () => chaseCamera,
    snapCamera: () => { cameraSnapPending = true; },
    openPreview: () => openPreviewMode(game), openTestbed: () => openTestbedMode(game),
  });
  return game;
}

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
/** Monde de relief du mode monde (réutilisé d'un pas à l'autre, aucune allocation). */
const reliefWorld = createReliefWorld();

/**
 * Bascule l'assistance de vol (V, spec S2 § 9.1 étape 6) : inverse state.flightAssist puis émet le message
 * correspondant (« ACTIVÉE » info / « DÉSACTIVÉE » warn, 1,5 s). Un appel par front montant : un seul message.
 * @param {Player} target le joueur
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
 * @param {Player | null} target le joueur du mode monde
 * @param {ShipInput | null} input les entrées du pilote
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

/** Un pas du mode monde : fronts G/V AVANT poll() (§ 9.1), poll, Player.update(step, monde de relief).
 * @param {number} step durée du pas (secondes) */
function stepWorld(step) {
  if (player === null || universe === null || shipInput === null) return;
  if (!readFlightFronts(player, shipInput)) return;
  player.setControls(shipInput.poll(step));
  previousPosition.copy(player.state.position);
  previousQuaternion.copy(player.state.quaternion);
  player.update(step, reliefWorld);
  universe.step(step);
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
  previousPosition.copy(player.state.position);
  previousQuaternion.copy(player.state.quaternion);
  player.position.copy(player.state.position);
  player.quaternion.copy(player.state.quaternion);
  cameraSnapPending = true;
  events.emit("player_spawned", { position: player.state.position.clone() });
}

/** Quitte le mode monde : univers disposé (GPU), soleil et joueur détachés (modèle partagé jamais disposé). */
function leaveWorldMode() {
  if (mode !== "world") return;
  paused = false;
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

/** Ouvre l'aperçu du monde (open_preview) : quitte le mode monde, puis installe l'aperçu (world_preview.js).
 * @param {{ scene: THREE.Scene, camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer }} gameHandle */
function openPreviewMode(gameHandle) {
  leaveWorldMode();
  openPreview(gameHandle);
  mode = "preview";
}

/** Ouvre le banc d'essai (open_testbed) : quitte le mode monde, puis installe le banc (testbed.js).
 * @param {{ scene: THREE.Scene, camera: THREE.PerspectiveCamera, renderer: THREE.WebGLRenderer }} gameHandle */
function openTestbedMode(gameHandle) {
  leaveWorldMode();
  openTestbed(gameHandle);
  mode = "testbed";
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
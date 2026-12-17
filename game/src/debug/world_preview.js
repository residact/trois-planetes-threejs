// Aperçu du monde (outil de l'architecte, J1-01 / T-0033) : planète A, soleil, étoiles, caméra libre. Sert aux
// captures des tickets visuels du J1. Pas de fichier de scène (D-12) : la commande « open_preview » (main.js)
// remplace le contenu de la scène par l'aperçu. Scénarios : game/scenarios/j1_preview_planet.json,
// game/scenarios/j1_preview_sky.json.
// Commandes DebugHook enregistrées par openPreview : preview_view(altitude, latDeg, lonDeg, pitchDeg),
// preview_ready() → bool. pitchDeg > 0 : la caméra regarde au-dessus de l'horizon ; −90 : droit vers le sol.
// Repère tangent (S1 § 5) : up = (cos lat × sin lon, sin lat, cos lat × cos lon) ; nord = projection de
// (0, 1, 0) sur le plan tangent, repli (0, 0, −1) si |up.y| > 0,99 ; droite = nord × up ; base caméra =
// (droite, up, −nord) puis rotation de pitchDeg autour de droite (sens : pitch > 0 → au-dessus de l'horizon).
// Caméra à centre + up × (RADIUS + max(relief, 0) + altitude), fov/near/far = Cfg.Render ; étoiles suivant la
// caméra ; PlanetMaterials.setSunDirection(sun.direction).
// Pool de maillage : le singleton paresseux de world/planet.js (sharedTerrainPool, une instance partagée —
// jamais de `new TerrainWorkerPool()` ici, diagnostic T-0023 tentative 4). Target du soleil : non rendue
// (tache noire dans les captures, diagnostic T-0023 tentative 3).

import * as THREE from "three";
import { Cfg } from "../core/cfg.js";
import { ReliefRawSim } from "../sim/relief_raw_sim.js";
import { PlanetBody, sharedTerrainPool } from "../world/planet.js";
import { PlanetMaterials } from "../world/planet_materials.js";
import { disposeWorld } from "../world/scene.js";
import { Stars } from "../world/stars.js";
import { SunLight } from "../world/sun.js";
import { WorldEnv } from "../world/world_env.js";
import { debugHook } from "./debug_hook.js";

/**
 * Pilotage du jeu (retour de createGame, src/main.js) : scène, caméra, renderer.
 * @typedef {{ scene: import("three").Scene, camera: import("three").PerspectiveCamera,
 *   renderer: import("three").WebGLRenderer }} GameHandle
 */

/** Planète aperçue : la planète de départ (Cfg.Spawn.PLANET, soit A). */
const PREVIEW_PLANET = Cfg.Spawn.PLANET;

/** Environnement global (fond noir, toneMapping, AmbientLight Cfg.Sun.AMBIENT) : une instance par module. */
const worldEnv = new WorldEnv();

/** Axe local de la caméra (droite) : pivot de la rotation de pitch. */
const AXIS_RIGHT = new THREE.Vector3(1, 0, 0);

/** État de l'aperçu (null avant le premier openPreview). @type {PlanetBody | null} */
let planet = null;
/** @type {SunLight | null} */
let sun = null;
/** @type {Stars | null} */
let stars = null;
/** @type {GameHandle | null} */
let game = null;

// Temporaires au niveau du module : aucune allocation par preview_view ni par image.
const scratchUp = new THREE.Vector3();
const scratchNorth = new THREE.Vector3();
const scratchRight = new THREE.Vector3();
const scratchBack = new THREE.Vector3();
const scratchMatrix = new THREE.Matrix4();
const scratchBaseQuat = new THREE.Quaternion();
const scratchPitchQuat = new THREE.Quaternion();
/**
 * Buffer de drain réutilisé (aucune allocation par image).
 * @type {import("../world/chunk_mesh.js").ChunkGeometryData[]}
 */
const drainBuffer = [];

/**
 * Remplace le contenu de la scène par l'aperçu du monde (planète A, soleil, étoiles, caméra libre) et
 * enregistre les commandes preview_view / preview_ready. Appelé deux fois : l'ancienne construction est
 * disposée, aucun doublon dans la scène.
 * @param {GameHandle} gameHandle
 * @returns {void}
 */
export function openPreview(gameHandle) {
  if (planet === null) {
    // Premier aperçu : retire le contenu du gabarit (cube du monde de départ, lumières du gabarit).
    disposeWorld({ scene: gameHandle.scene });
  } else {
    _disposeSky();
  }
  // WorldEnv.setup ajoute un AmbientLight à chaque appel : retirer le précédent avant resetup, sinon doublon.
  const previousAmbient = gameHandle.scene.getObjectByName("Ambient");
  if (previousAmbient instanceof THREE.AmbientLight) {
    previousAmbient.removeFromParent();
    previousAmbient.dispose();
  }
  // L'ambiance doit exister avant la création des lumières/planètes : les matériaux qui la lisent viennent ensuite.
  worldEnv.setup(gameHandle.renderer, gameHandle.scene);
  const terrainMaterial = PlanetMaterials.terrainMaterial(PREVIEW_PLANET);
  if (planet === null) planet = new PlanetBody();
  // setup est idempotent : il détruit la construction précédente (renderer, océan) avant de reconstruire.
  planet.setup(PREVIEW_PLANET, terrainMaterial);
  sun = new SunLight();
  sun.setPhase(Cfg.Base.START_SUN_PHASE);
  // La target est ENFANT de la lumière (sun.js) : sa position locale compensatoire la remet à l'origine
  // (centre de la planète A, à 0), comme le veut sun.js (« target à l'origine »). Sans cela, position et
  // target monde coïncident : direction lumineuse nulle et océan rendu noir (taches noires à 6 km, T-0023).
  sun.target.position.copy(sun.position).negate();
  // La target ne doit jamais être rendue elle-même (tache noire dans les captures, diagnostic T-0023).
  sun.target.visible = false;
  PlanetMaterials.setSunDirection(sun.direction);
  stars = new Stars();
  stars.build(Cfg.StarField.COUNT, Cfg.StarField.SEED);
  gameHandle.scene.add(planet, sun, stars);
  const renderer = planet.getRenderer();
  if (renderer !== null) renderer.preload();
  game = gameHandle;
  _registerCommands();
}

/**
 * Mis à jour par image par main.js quand l'aperçu est actif : quadtree de la planète (caméra monde),
 * drain borné du pool partagé (Cfg.Lod.MAX_UPLOADS_PER_FRAME) vers les chunks, étoiles sur la caméra.
 * @param {THREE.Vector3} cameraPos position caméra (monde)
 * @param {number} _time temps écoulé (s) ; inutilisé au J1 : la phase du soleil est fixe
 * @returns {void}
 */
export function updatePreview(cameraPos, _time) {
  if (planet === null || stars === null) return;
  const renderer = planet.getRenderer();
  if (renderer === null) return;
  renderer.update(cameraPos);
  const pool = sharedTerrainPool();
  drainBuffer.length = 0;
  const count = pool.drain(drainBuffer, Cfg.Lod.MAX_UPLOADS_PER_FRAME);
  for (let index = 0; index < count; index += 1) {
    renderer.onChunk(drainBuffer[index]);
  }
  drainBuffer.length = 0;
  stars.follow(cameraPos);
}

/**
 * Place la caméra au-dessus du point (latDeg, lonDeg) à `altitude` m au-dessus du relief brut, orientée
 * selon le repère tangent (S1 § 5) puis inclinée de pitchDeg autour de la droite.
 * @param {number} altitude mètres au-dessus du sol (relief brut, borné à 0)
 * @param {number} latDeg latitude en degrés
 * @param {number} lonDeg longitude en degrés
 * @param {number} pitchDeg pitch en degrés (> 0 : au-dessus de l'horizon ; −90 : droit vers le sol)
 * @returns {void}
 */
function setView(altitude, latDeg, lonDeg, pitchDeg) {
  if (game === null) return;
  const latitude = THREE.MathUtils.degToRad(latDeg);
  const longitude = THREE.MathUtils.degToRad(lonDeg);
  const cosLatitude = Math.cos(latitude);
  scratchUp.set(cosLatitude * Math.sin(longitude), Math.sin(latitude), cosLatitude * Math.cos(longitude));
  const relief = ReliefRawSim.heightAt(PREVIEW_PLANET, scratchUp);
  const distance = Cfg.Planet.RADIUS + Math.max(relief, 0) + altitude;
  game.camera.position.copy(Cfg.Planet.PLANETS[PREVIEW_PLANET].position).addScaledVector(scratchUp, distance);
  // Nord : projection de (0,1,0) sur le plan tangent, repli (0,0,−1) quand up est quasi vertical.
  if (Math.abs(scratchUp.y) > 0.99) {
    scratchNorth.set(0, 0, -1);
  } else {
    scratchNorth.set(0, 1, 0).addScaledVector(scratchUp, -scratchUp.y).normalize();
  }
  scratchRight.crossVectors(scratchNorth, scratchUp);
  scratchBack.copy(scratchNorth).negate();
  // Base caméra (droite, up, −nord) : le −Z local (direction de visée three) pointe vers le nord.
  scratchMatrix.makeBasis(scratchRight, scratchUp, scratchBack);
  scratchBaseQuat.setFromRotationMatrix(scratchMatrix);
  // Pitch autour de la droite (axe x local) : pitch > 0 → la visée monte au-dessus de l'horizon.
  scratchPitchQuat.setFromAxisAngle(AXIS_RIGHT, THREE.MathUtils.degToRad(pitchDeg));
  game.camera.quaternion.copy(scratchBaseQuat).multiply(scratchPitchQuat);
  game.camera.fov = Cfg.Render.FOV;
  game.camera.near = Cfg.Render.NEAR;
  game.camera.far = Cfg.Render.FAR;
  game.camera.updateProjectionMatrix();
}

/** Vrai quand toutes les feuilles désirées de la planète aperçue sont maillées (PlanetRenderer.ready).
 * @returns {boolean} */
function previewReady() {
  if (planet === null) return false;
  const renderer = planet.getRenderer();
  return renderer !== null && renderer.ready;
}

/** Enregistre (ou remplace, idempotent) les commandes DebugHook de l'aperçu. @returns {void} */
function _registerCommands() {
  debugHook.registerCommand("preview_view", (altitude, latDeg, lonDeg, pitchDeg) => {
    setView(Number(altitude), Number(latDeg), Number(lonDeg), Number(pitchDeg));
  });
  debugHook.registerCommand("preview_ready", () => previewReady());
}

/** Dispose le ciel précédent (soleil, étoiles) avant une seconde ouverture. @returns {void} */
function _disposeSky() {
  if (stars !== null) {
    stars.geometry.dispose();
    /** @type {THREE.PointsMaterial} */ (stars.material).dispose();
    stars.removeFromParent();
    stars = null;
  }
  if (sun !== null) {
    sun.removeFromParent();
    sun = null;
  }
}
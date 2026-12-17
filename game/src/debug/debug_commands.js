// Commandes de debug du jeu (scénarios tools/screens.sh, skill scenarios-captures) : apparition (teleport),
// terrain (terrain_ready), mesures (stats) et bascule des modes (open_preview / open_testbed), plus ping et
// frame_count utilisés par tous les scénarios. Enregistrées via le crochet de debug
// (debugHook.registerCommand, fichier réservé) ; main.js fournit l'accès au jeu (extras).
import { Cfg } from "../core/cfg.js";
import { debugHook } from "./debug_hook.js";

/**
 * Pilotage du jeu (retour de createGame, src/main.js) : entrées et état lus par les commandes.
 * @typedef {{ actions: import("../core/actions.js").Actions, state: { frame: number, fps: number } }} DebugGame
 */

/**
 * Accès au jeu fourni par main.js : les valeurs sont relues à chaque appel (les modes remplacent le contenu
 * de la scène, le joueur et l'univers peuvent cesser d'exister).
 * @typedef {{
 *   getPlayer: () => import("../entities/player.js").Player | null,
 *   getUniverse: () => import("../world/universe.js").Universe | null,
 *   getChaseCamera: () => import("../entities/chase_camera.js").ChaseCamera | null,
 *   snapCamera: () => void,
 *   openPreview: () => void,
 *   openTestbed: () => void,
 * }} DebugExtras
 */

/**
 * Enregistre les commandes de debug (idempotent par nom : le crochet remplace l'ancienne fonction).
 * @param {DebugGame} game pilotage du jeu (actions, état)
 * @param {DebugExtras} extras accès au joueur, à l'univers et aux modes
 * @returns {void}
 */
export function registerDebugCommands(game, extras) {
  debugHook.setActionSink((action, pressed) => game.actions.feed(action, pressed));
  debugHook.registerCommand("ping", () => "pong");
  debugHook.registerCommand("frame_count", () => game.state.frame);
  debugHook.registerCommand("teleport", (planet, altitude, latDeg, lonDeg) => {
    const player = extras.getPlayer();
    if (player === null) return;
    player.placeAt(Number(planet), Number(altitude), Number(latDeg), Number(lonDeg));
    extras.snapCamera();
  });
  debugHook.registerCommand("terrain_ready", () => {
    const player = extras.getPlayer();
    const universe = extras.getUniverse();
    if (player === null || universe === null) return false;
    return universe.isGroundMeshed(player.state.position);
  });
  debugHook.registerCommand("stats", () => ({
    chunks: countVisibleChunks(extras.getUniverse()),
    ready: extras.getUniverse()?.readyCount() ?? 0,
    fps: game.state.fps,
  }));
  debugHook.registerCommand("camera_pitch", (pitchDeg) => {
    extras.getChaseCamera()?.setLookPitch(Number(pitchDeg));
  });
  debugHook.registerCommand("open_preview", () => extras.openPreview());
  debugHook.registerCommand("open_testbed", () => extras.openTestbed());
}

/**
 * Chunks montés et visibles de toutes les planètes construites.
 * @param {import("../world/universe.js").Universe | null} universe univers du mode monde (null hors mode monde)
 * @returns {number} nombre de chunks visibles
 */
function countVisibleChunks(universe) {
  if (universe === null) return 0;
  let chunks = 0;
  for (const planetId of Cfg.Spawn.BUILT_PLANETS) {
    chunks += universe.getPlanet(planetId)?.getRenderer()?.visibleChunks ?? 0;
  }
  return chunks;
}
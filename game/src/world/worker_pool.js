// Pool de maillage de chunks (S1 § 8) : file de priorité, dédoublonnage, annulation, drain borné par image.
// Partagé par les 3 planètes. Budget : Cfg.Lod.MAX_UPLOADS_PER_FRAME (6) résultats par image, appliqués par
// universe.updateView via pool.drain.
// treejs (D-03) : J1, le maillage tourne sur le fil principal (pas de bundler : l'importmap de index.html ne
// s'applique pas dans un worker). La fabrique est injectable (contrat de la spec) ; un ticket ultérieur pourra
// brancher de vrais workers — modules purs en imports RELATIFS, three par l'URL servie
// "/vendor/three/build/three.module.js" (même URL que l'importmap).
// Piège historique (05-lecons § 2) : un `count ?? 0` créait zéro worker, invisible aux tests qui passaient
// toujours count. La valeur par défaut est exacte et testée.
import { Cfg } from "../core/cfg.js";
import { buildChunkData } from "./chunk_mesh.js";

/**
 * Fabrique de « workers » (ou de files sur le fil principal en J1) : chaque unité exécute buildChunkData et
 * renvoie le résultat. Injectée par les tests (worker factice).
 * @typedef {(onResult: (data: import("./chunk_mesh.js").ChunkGeometryData) => void) => {
 *   send: (req: import("./chunk_mesh.js").ChunkRequest) => void,
 *   terminate: () => void,
 * }} WorkerFactory
 */

/**
 * Une unité du pool : la fabrique de worker plus l'indicateur d'occupation (une demande en cours).
 * @typedef {{
 *   send: (req: import("./chunk_mesh.js").ChunkRequest) => void,
 *   terminate: () => void,
 *   busy: boolean,
 * }} WorkerUnit
 */

/**
 * Reconvertit un id de chunk `face:depth:x:y` (format de chunkId de ../sim/quadtree.js) en ChunkKey.
 * @param {string} id
 * @returns {import("../sim/quadtree.js").ChunkKey | null} null si le format est invalide
 */
function parseChunkId(id) {
  const parts = id.split(":");
  if (parts.length !== 4 || parts.some((part) => part.trim() === "")) return null;
  const [face, depth, x, y] = parts.map((part) => Number(part));
  if (![face, depth, x, y].every((value) => Number.isInteger(value))) return null;
  if (face < 0 || face > 5 || depth < 0) return null;
  return { face, depth, x, y };
}

/**
 * Unité par défaut (J1, D-03) : maillage SYNCHRONE sur le fil principal — send appelle buildChunkData et
 * renvoie le résultat immédiatement via onResult.
 * @param {(data: import("./chunk_mesh.js").ChunkGeometryData) => void} onResult
 * @returns {{ send: (req: import("./chunk_mesh.js").ChunkRequest) => void, terminate: () => void }}
 */
function createMainThreadUnit(onResult) {
  return {
    send(req) {
      onResult(buildChunkData(req));
    },
    terminate() {},
  };
}

export class TerrainWorkerPool {
  /**
   * @param {number} [count] nombre d'unités (défaut : Cfg.Lod.WORKER_COUNT — jamais 0 : piège historique)
   * @param {WorkerFactory | null} [factory] fabrique injectable (tests) ; défaut : maillage sur le fil principal
   */
  constructor(count = Cfg.Lod.WORKER_COUNT, factory = null) {
    /**
     * Demandes en file, non encore envoyées.
     * @type {{ id: number, planet: number, key: string, priority: number }[]}
     */
    this._waiting = [];
    /**
     * Demandes envoyées, en cours : id → demande.
     * @type {Map<number, { planet: number, key: string, priority: number, unitIndex: number }>}
     */
    this._sent = new Map();
    /** Dédoublonnage : « planète:id de chunk » → id (en file ou en cours). @type {Map<string, number>} */
    this._byKey = new Map();
    /**
     * Résultats prêts, en attente de drain.
     * @type {{ id: number, priority: number, data: import("./chunk_mesh.js").ChunkGeometryData }[]}
     */
    this._results = [];
    /** @type {WorkerUnit[]} */
    this._units = [];
    this._nextId = 1;
    const makeUnit = factory ?? ((onResult) => createMainThreadUnit(onResult));
    for (let index = 0; index < count; index += 1) {
      const unit = makeUnit((data) => this._onResult(data));
      this._units.push({ ...unit, busy: false });
    }
  }

  /**
   * Demande le maillage d'un chunk ; renvoie son id. Même (planète, chunkId) déjà en file ou en cours : pas de
   * doublon, la priorité est mise à jour, l'id existant est renvoyé. Démarre immédiatement le dispatch.
   * @param {number} planet
   * @param {string} key id de chunk (chunkId, format `face:depth:x:y`)
   * @param {number} priority plus petit = plus urgent (distance caméra-centre / chunkSize, S1 § 9)
   * @returns {number} id de la demande
   */
  request(planet, key, priority) {
    const dedupeKey = `${planet}:${key}`;
    const existing = this._byKey.get(dedupeKey);
    if (existing !== undefined) {
      this._updatePriority(existing, priority);
      return existing;
    }
    const id = this._nextId;
    this._nextId += 1;
    this._byKey.set(dedupeKey, id);
    this._waiting.push({ id, planet, key, priority });
    this._dispatch();
    return id;
  }

  /**
   * Annule une demande : retire de la file ; si déjà envoyée, son résultat sera ignoré à l'arrivée.
   * @param {number} id
   * @returns {void}
   */
  cancel(id) {
    const waitingIndex = this._waiting.findIndex((entry) => entry.id === id);
    if (waitingIndex >= 0) {
      const [removed] = this._waiting.splice(waitingIndex, 1);
      this._byKey.delete(`${removed.planet}:${removed.key}`);
      return;
    }
    const sent = this._sent.get(id);
    if (sent !== undefined) {
      // Déjà envoyée : l'unité ne peut pas être rappelée, le résultat sera ignoré à l'arrivée.
      this._sent.delete(id);
      this._units[sent.unitIndex].busy = false;
      this._byKey.delete(`${sent.planet}:${sent.key}`);
    }
    // Fabrique synchrone : le résultat peut déjà être prêt (non drainé) — on le retire aussi.
    this._results = this._results.filter((entry) => entry.id !== id);
  }

  /**
   * Transvase au plus max résultats dans out, du plus prioritaire au moins (à priorité égale, FIFO) et renvoie
   * le nombre ajouté.
   * @param {import("./chunk_mesh.js").ChunkGeometryData[]} out
   * @param {number} max
   * @returns {number}
   */
  drain(out, max) {
    if (max <= 0 || this._results.length === 0) return 0;
    this._results.sort((entryA, entryB) => entryA.priority - entryB.priority);
    let added = 0;
    while (added < max) {
      const next = this._results.shift();
      if (next === undefined) break;
      out.push(next.data);
      added += 1;
    }
    return added;
  }

  /** File + unités occupées. @returns {number} */
  get pending() {
    return this._waiting.length + this._sent.size;
  }

  /** Termine les unités, vide tout. @returns {void} */
  dispose() {
    for (const unit of this._units) unit.terminate();
    this._units.length = 0;
    this._waiting.length = 0;
    this._sent.clear();
    this._byKey.clear();
    this._results.length = 0;
  }

  /**
   * Retire une demande de la file ou met à jour sa priorité en cours.
   * @param {number} id
   * @param {number} priority
   * @returns {void}
   */
  _updatePriority(id, priority) {
    const sent = this._sent.get(id);
    if (sent !== undefined) {
      sent.priority = priority;
      return;
    }
    const waiting = this._waiting.find((entry) => entry.id === id);
    if (waiting !== undefined) waiting.priority = priority;
  }

  /**
   * Dispatch : une demande par unité libre, de la plus prioritaire à la moins (à priorité égale, la plus
   * ancienne d'abord). Un id de chunk invalide est signalé et abandonné.
   * @returns {void}
   */
  _dispatch() {
    this._waiting.sort((entryA, entryB) => entryA.priority - entryB.priority || entryA.id - entryB.id);
    for (let unitIndex = 0; unitIndex < this._units.length; unitIndex += 1) {
      if (this._waiting.length === 0) return;
      const unit = this._units[unitIndex];
      if (unit.busy) continue;
      const next = this._waiting.shift();
      if (next === undefined) return;
      const key = parseChunkId(next.key);
      if (key === null) {
        console.error(`TerrainWorkerPool : id de chunk invalide « ${next.key} »`);
        this._byKey.delete(`${next.planet}:${next.key}`);
        continue;
      }
      this._sent.set(next.id, { planet: next.planet, key: next.key, priority: next.priority, unitIndex });
      unit.busy = true;
      // Fabrique synchrone : _onResult (appelé pendant send) libère l'unité ; fabrique différée : c'est
      // l'arrivée du résultat (ou cancel) qui la libère.
      unit.send({ id: next.id, planet: next.planet, key });
    }
  }

  /**
   * Arrivée d'un résultat d'une unité : ignoré si la demande a été annulée (ou inconnue) ; sinon le résultat
   * est mis en attente de drain et l'unité libérée reprend la file.
   * @param {import("./chunk_mesh.js").ChunkGeometryData} data
   * @returns {void}
   */
  _onResult(data) {
    const entry = this._sent.get(data.id);
    if (entry === undefined) return;
    this._sent.delete(data.id);
    this._units[entry.unitIndex].busy = false;
    this._byKey.delete(`${entry.planet}:${entry.key}`);
    this._results.push({ id: data.id, priority: entry.priority, data });
    if (this._waiting.length > 0) this._dispatch();
  }
}
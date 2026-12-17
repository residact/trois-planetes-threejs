// Rendu d'une planète (S1 § 9) : quadtree de LOD (sim/quadtree.js), demandes de chunks au pool partagé
// (priorité = distance caméra-centre / chunkSize) ; le drain borné par image (Cfg.Lod.MAX_UPLOADS_PER_FRAME)
// est appliqué par l'intégration (Universe) via pool.drain → onChunk. « Jamais de trou » : jupes (chunk_mesh.js)
// et règles de visibilité ci-dessous — un chunk meshé non plus désiré n'est libéré que lorsqu'il ne couvre
// plus aucune feuille désirée (S1 § 9.2). Océan enfant des chunks (minHeight < 0) si un matériau océan est
// fourni (J3) ; au J1 la sphère provisoire vit dans PlanetBody.
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";
import { PlanetQuadtree, chunkCenterDir, chunkId, chunkSize } from "../sim/quadtree.js";
import { buildChunkGeometry } from "./chunk_mesh.js";
import { chunkCoversDirection, computeVisibility } from "./chunk_view.js";

/** @typedef {import("../sim/quadtree.js").ChunkKey} ChunkKey */
/** @typedef {import("./chunk_mesh.js").ChunkGeometryData} ChunkGeometryData */
/** @typedef {import("three").ShaderMaterial} ShaderMaterial */

/**
 * Surface publique du pool de maillage (shape de la classe TerrainWorkerPool de ./worker_pool.js, recopiée
 * en structure pour que les tests passent un pool factice) — signature inchangée.
 * @typedef {{
 *   request: (planet: number, key: string, priority: number) => number,
 *   cancel: (id: number) => void,
 *   drain: (out: ChunkGeometryData[], max: number) => number,
 *   pending: number,
 *   dispose: () => void,
 * }} TerrainWorkerPool
 */

/**
 * Un chunk suivi : demande au pool (id, drapeau « en attente de résultat »), mesh monté (null avant onChunk)
 * et ids des ancêtres stricts du plus proche au plus lointain (précalculés à la création : lecture seule
 * ensuite, aucune chaîne régénérée par frame).
 * @typedef {{
 *   key: string, chunkKey: ChunkKey, ancestors: string[], requestId: number, pending: boolean,
 *   mesh: THREE.Mesh | null,
 * }} ChunkEntry
 */

// Temporaires au niveau du module : aucune allocation par update ni par isGroundMeshed en régime stable.
const scratchLocal = new THREE.Vector3();
const scratchDir = new THREE.Vector3();
const scratchCenter = new THREE.Vector3();

export class PlanetRenderer {
  /**
   * @param {number} planet valeur de Ids.Planet
   * @param {TerrainWorkerPool} pool pool partagé par les 3 planètes
   * @param {ShaderMaterial} terrainMaterial matériau du terrain (un par planète, PlanetMaterials)
   * @param {ShaderMaterial | null} [oceanMaterial] matériau océan (J3) ; absent → pas d'océan sur les chunks
   */
  constructor(planet, pool, terrainMaterial, oceanMaterial = null) {
    this._planet = planet;
    this._pool = pool;
    this._terrainMaterial = terrainMaterial;
    this._oceanMaterial = oceanMaterial;
    /** Groupe « planet-X » : au centre de la planète dans le repère de PlanetBody. @type {THREE.Group} */
    this.object3d = new THREE.Group();
    this.object3d.name = `planet-${planet}`;
    /** Quadtree de LOD (les 6 racines naissent à Cfg.Lod.STARTUP_DEPTH). @type {PlanetQuadtree} */
    this._quadtree = new PlanetQuadtree(Cfg.Planet.RADIUS);
    /** Feuilles désirées (chunkId), recalculées à preload/update. @type {Set<string>} */
    this._desired = new Set();
    /** Chunk suivi, par chunkId. @type {Map<string, ChunkEntry>} */
    this._entries = new Map();
    /** Chunk suivi, par id de requête pool. @type {Map<number, ChunkEntry>} */
    this._byRequest = new Map();
    /** Liste de feuilles réutilisée (quadtree.leaves) : aucune allocation par frame. @type {ChunkKey[]} */
    this._leafKeys = [];
    /**
     * Cache du chunkId par nœud du quadtree : les nœuds sont stables d'une frame à l'autre (objets neufs
     * uniquement au split/merge), donc chaque nœud ne coûte une chaîne qu'une fois.
     * @type {WeakMap<ChunkKey, string>}
     */
    this._nodeIds = new WeakMap();
    /** Dernière position caméra en repère local planète (null avant le premier update). @type {THREE.Vector3 | null} */
    this._cameraLocal = null;
    /** Adaptateur de libération passé à computeVisibility : créé une seule fois, aucune allocation par frame.
     * @type {(entry: ChunkEntry) => void} */
    this._releaseEntry = (entry) => this._releaseChunk(entry);
  }

  /**
   * Préchargement : splitTo(Cfg.Lod.STARTUP_DEPTH) et demande des 96 feuilles (priorité = profondeur).
   * @returns {void}
   */
  preload() {
    this._quadtree.splitTo(Cfg.Lod.STARTUP_DEPTH);
    this._quadtree.leaves(this._leafKeys);
    this._desired.clear();
    for (const leaf of this._leafKeys) {
      this._desired.add(this._idOfNode(leaf));
      this._requestChunk(leaf, leaf.depth);
    }
  }

  /**
   * chunkId d'un nœud du quadtree, mis en cache : une seule chaîne par nœud (les nœuds ne sont régénérés
   * qu'au split/merge, rarement). En régime stable update() ne fait que des lectures WeakMap.
   * @param {ChunkKey} node nœud feuille du quadtree
   * @returns {string}
   */
  _idOfNode(node) {
    const cached = this._nodeIds.get(node);
    if (cached !== undefined) return cached;
    const id = chunkId(node);
    this._nodeIds.set(node, id);
    return id;
  }

  /**
   * Vrai quand toutes les feuilles désirées ont un mesh (commande « terrain_ready » via Universe).
   * @returns {boolean}
   */
  get ready() {
    if (this._desired.size === 0) return false;
    for (const key of this._desired) {
      const entry = this._entries.get(key);
      if (entry === undefined || entry.mesh === null) return false;
    }
    return true;
  }

  /**
   * Met à jour le quadtree (caméra monde convertie en repère local planète) et demande les feuilles manquantes.
   * @param {THREE.Vector3} cameraWorld position caméra (monde)
   * @returns {void}
   */
  update(cameraWorld) {
    const planetPosition = Cfg.Planet.PLANETS[this._planet].position;
    if (this._cameraLocal === null) this._cameraLocal = new THREE.Vector3();
    scratchLocal.copy(cameraWorld).sub(planetPosition);
    this._cameraLocal.copy(scratchLocal);
    this._quadtree.update(scratchLocal);
    this._quadtree.leaves(this._leafKeys);
    this._desired.clear();
    for (const leaf of this._leafKeys) {
      const key = this._idOfNode(leaf);
      this._desired.add(key);
      const entry = this._entries.get(key);
      if (entry === undefined) {
        this._requestChunk(leaf, this._priorityFor(leaf));
      } else if (entry.mesh === null && !entry.pending) {
        // Résultat arrivé après que le chunk ait cessé d'être désiré : on redemande (le pool dédoublonne).
        entry.requestId = this._pool.request(this._planet, key, this._priorityFor(leaf));
        entry.pending = true;
        this._byRequest.set(entry.requestId, entry);
      }
    }
    this._applyVisibility();
  }

  /**
   * Reçoit un résultat du pool (ignoré si la planète diffère, si l'entrée a disparu du quadtree ou si l'id de
   * requête ne correspond plus). Monte le maillage dans object3d (géométrie + matériau terrain ; océan enfant
   * partageant la même géométrie si minHeight < 0 et matériau océan fourni, S1 § 9.2).
   * @param {ChunkGeometryData} data
   * @returns {void}
   */
  onChunk(data) {
    if (data.planet !== this._planet) return;
    const entry = this._byRequest.get(data.id);
    if (entry === undefined || entry.key !== data.key) return;
    entry.pending = false;
    this._byRequest.delete(data.id);
    if (!this._desired.has(data.key)) return; // entrée disparue du quadtree entre-temps
    if (entry.mesh !== null) return; // doublon déjà monté
    const geometry = buildChunkGeometry(data);
    const mesh = new THREE.Mesh(geometry, this._terrainMaterial);
    mesh.name = `chunk-${data.key}`;
    mesh.position.copy(data.center);
    mesh.visible = false; // rendu visible uniquement par _computeVisibility
    this.object3d.add(mesh);
    entry.mesh = mesh;
    if (this._oceanMaterial !== null && data.minHeight < 0) {
      const ocean = new THREE.Mesh(geometry, this._oceanMaterial); // MÊME géométrie que le terrain
      ocean.name = `ocean-${data.key}`;
      ocean.renderOrder = 1;
      ocean.frustumCulled = false;
      mesh.add(ocean);
    }
    this._applyVisibility();
  }

  /** Nombre de chunks montés et visibles. @returns {number} */
  get visibleChunks() {
    let count = 0;
    for (const entry of this._entries.values()) {
      if (entry.mesh !== null && entry.mesh.visible) count += 1;
    }
    return count;
  }

  /**
   * Vrai si le terrain est maillé sous worldPos (monde) : il existe un chunk monté couvrant la direction du
   * point, au moins à la profondeur désirée pour l'altitude de la caméra courante (S1 § 6).
   * @param {THREE.Vector3} worldPos
   * @returns {boolean}
   */
  isGroundMeshed(worldPos) {
    const planetPosition = Cfg.Planet.PLANETS[this._planet].position;
    scratchDir.copy(worldPos).sub(planetPosition);
    if (scratchDir.lengthSq() === 0) return false;
    scratchDir.normalize();
    let desiredDepth = 0;
    if (this._cameraLocal !== null) {
      scratchCenter.copy(scratchDir).multiplyScalar(Cfg.Planet.RADIUS);
      const distance = this._cameraLocal.distanceTo(scratchCenter);
      while (desiredDepth < Cfg.Lod.MAX_DEPTH
        && distance < chunkSize(desiredDepth, Cfg.Planet.RADIUS) * Cfg.Lod.SPLIT_FACTOR) {
        desiredDepth += 1;
      }
    }
    for (const entry of this._entries.values()) {
      if (entry.mesh === null || entry.chunkKey.depth < desiredDepth) continue;
      if (chunkCoversDirection(entry.chunkKey, scratchDir)) return true;
    }
    return false;
  }

  /** Annule les requêtes, libère les géométries (PAS les matériaux partagés). @returns {void} */
  dispose() {
    for (const entry of this._entries.values()) {
      if (entry.pending) this._pool.cancel(entry.requestId);
      this._releaseChunk(entry);
    }
    this._desired.clear();
    this._byRequest.clear();
  }

  /**
   * Demande le maillage d'un chunk au pool et crée son entrée (si absente).
   * @param {ChunkKey} chunkKey
   * @param {number} priority plus petit = plus urgent
   * @returns {void}
   */
  _requestChunk(chunkKey, priority) {
    const key = chunkId(chunkKey);
    const existing = this._entries.get(key);
    if (existing !== undefined) return;
    const requestId = this._pool.request(this._planet, key, priority);
    // Ancêtres précalculés une seule fois (création d'entrée, borné par MAX_DEPTH et rare) : les boucles de
    // visibilité ne font plus que des Map.get sur ces chaînes.
    /** @type {string[]} */
    const ancestors = [];
    for (let depth = chunkKey.depth - 1; depth >= 0; depth -= 1) {
      const shift = chunkKey.depth - depth;
      const ancestorKey = { face: chunkKey.face, depth, x: chunkKey.x >> shift, y: chunkKey.y >> shift };
      ancestors.push(chunkId(ancestorKey));
    }
    const entry = { key, chunkKey, ancestors, requestId, pending: true, mesh: null };
    this._entries.set(key, entry);
    this._byRequest.set(requestId, entry);
  }

  /**
   * Priorité d'une demande : distance caméra-centre du chunk / taille du chunk (S1 § 9).
   * @param {ChunkKey} chunkKey
   * @returns {number}
   */
  _priorityFor(chunkKey) {
    if (this._cameraLocal === null) return 0;
    chunkCenterDir(chunkKey, scratchCenter).multiplyScalar(Cfg.Planet.RADIUS);
    return this._cameraLocal.distanceTo(scratchCenter) / chunkSize(chunkKey.depth, Cfg.Planet.RADIUS);
  }

  /**
   * Libère un chunk : mesh retiré (l'océan enfant suit), géométrie disposée (une seule : partagée avec l'océan).
   * @param {ChunkEntry} entry
   * @returns {void}
   */
  _releaseChunk(entry) {
    if (entry.mesh !== null) {
      entry.mesh.removeFromParent();
      entry.mesh.geometry.dispose();
    }
    this._entries.delete(entry.key);
    if (this._byRequest.get(entry.requestId) === entry) this._byRequest.delete(entry.requestId);
  }

  /**
   * Applique les règles de visibilité « jamais de trou » (S1 § 9.2) via chunk_view.js sur les entrées
   * courantes (logique pure extraite, T-0032 : comportement inchangé).
   * @returns {void}
   */
  _applyVisibility() {
    computeVisibility(this._entries, this._desired, this._pool, this._releaseEntry);
  }
}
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
const scratchUv = { face: 0, u: 0, v: 0 };

/**
 * Inverse EXACT de faceUvToDir : direction unitaire → (face, u, v) ∈ [−1, 1]².
 * Sur une face (dominante cube = ±1), la spherification de sim/quadtree.js produit déjà un vecteur unitaire
 * (identité : somme des carrés = 1) et préserve l'axe dominant ; le signe donne la face paire/impaire
 * (table : face 0 = (1, v, −u), 1 = (−1, v, u), 2 = (u, 1, −v), 3 = (u, −1, v), 4 = (u, v, 1), 5 = (−u, v, −1)).
 * Avec r1, r2 les composantes non dominantes de dir et a, b les composantes cube associées :
 * r1² = a²(1/2 − b²/6) et r2² = b²(1/2 − a²/6). En posant R1 = r1², R2 = r2², b² résout le second degré
 * B² − (3 + 2R2 − 2R1)·B + 6R2 = 0 : la somme des racines vaut 3 + 2R2 − 2R1 ≥ 2, donc la racine ≤ 1 est
 * l'unique candidate valide ; puis a² = 6R1/(3 − B). Les signes de a et b sont ceux de r1 et r2 (les facteurs
 * des racines carrées sont positifs). Vérifié : erreur de recomposition ≤ 3,2e-14 sur 50 000 directions.
 * @param {THREE.Vector3} dir direction unitaire
 * @param {{ face: number, u: number, v: number }} out réutilisé
 * @returns {{ face: number, u: number, v: number }}
 */
function directionToFaceUv(dir, out) {
  const magnitudes = [Math.abs(dir.x), Math.abs(dir.y), Math.abs(dir.z)];
  const axis = magnitudes.indexOf(Math.max(...magnitudes));
  const values = [dir.x, dir.y, dir.z];
  const dominantValue = values[axis];
  const face = axis * 2 + (dominantValue < 0 ? 1 : 0);
  const otherAxes = [0, 1, 2].filter((index) => index !== axis);
  const firstAxis = otherAxes[0];
  const secondAxis = otherAxes[1];
  const firstSquared = values[firstAxis] * values[firstAxis];
  const secondSquared = values[secondAxis] * values[secondAxis];
  const rootSum = 3 + 2 * secondSquared - 2 * firstSquared;
  const discriminant = Math.max(0, rootSum * rootSum - 24 * secondSquared);
  const secondCubeSquared = (rootSum - Math.sqrt(discriminant)) / 2;
  const firstCubeSquared = (6 * firstSquared) / (3 - secondCubeSquared);
  // Point cube (dominante ±1, autres composantes au bon signe) → (u, v) selon la table des faces.
  const sign = face % 2 === 0 ? 1 : -1;
  const cube = [0, 0, 0];
  cube[axis] = sign;
  cube[firstAxis] = (values[firstAxis] < 0 ? -1 : 1) * Math.sqrt(firstCubeSquared);
  cube[secondAxis] = (values[secondAxis] < 0 ? -1 : 1) * Math.sqrt(secondCubeSquared);
  out.face = face;
  out.u = axis === 0 ? -sign * cube[2] : axis === 1 ? cube[0] : sign * cube[0];
  out.v = axis === 1 ? -sign * cube[2] : cube[1];
  return out;
}

/**
 * Le chunk (face, depth, x, y) couvre-t-il la direction ? (projection (u, v) → index de cellule à sa profondeur)
 * @param {ChunkKey} key
 * @param {THREE.Vector3} dir direction unitaire (repère local planète)
 * @returns {boolean}
 */
function chunkCoversDirection(key, dir) {
  directionToFaceUv(dir, scratchUv);
  if (scratchUv.face !== key.face) return false;
  const span = 2 ** key.depth;
  const column = Math.min(span - 1, Math.floor(((scratchUv.u + 1) / 2) * span));
  const row = Math.min(span - 1, Math.floor(((scratchUv.v + 1) / 2) * span));
  return column === key.x && row === key.y;
}

/**
 * Le chunk `ancestor` est-il un ancêtre de `key` ? (préfixe bits : x >> décalage). Comparaison purement
 * numérique : aucun texte, utilisable en régime stable sans allocation.
 * @param {ChunkKey} ancestor
 * @param {ChunkKey} key
 * @returns {boolean}
 */
function isAncestorOf(ancestor, key) {
  if (ancestor.face !== key.face || ancestor.depth > key.depth) return false;
  const shift = key.depth - ancestor.depth;
  return (key.x >> shift) === ancestor.x && (key.y >> shift) === ancestor.y;
}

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
    this._computeVisibility();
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
    this._computeVisibility();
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
    for (const [key, entry] of this._entries) {
      if (entry.pending) this._pool.cancel(entry.requestId);
      this._releaseChunk(key, entry);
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
   * @param {string} key
   * @param {ChunkEntry} entry
   * @returns {void}
   */
  _releaseChunk(key, entry) {
    if (entry.mesh !== null) {
      entry.mesh.removeFromParent();
      entry.mesh.geometry.dispose();
    }
    this._entries.delete(key);
    if (this._byRequest.get(entry.requestId) === entry) this._byRequest.delete(entry.requestId);
  }

  /**
   * Visibilité « jamais de trou » (S1 § 9.2), en deux passes :
   * 1. libère les chunks meshés non désirés qui ne couvrent plus aucune feuille désirée ;
   * 2. une feuille désirée meshée est visible sauf si un ancêtre est meshé (alors cet ancêtre la couvre) ;
   *    un chunk non désiré meshé reste visible tant qu'il est le plus proche ancêtre meshé d'une feuille
   *    désirée sans mesh, ou un descendant meshé d'une feuille désirée sans mesh ni ancêtre meshé.
   * @returns {void}
   */
  _computeVisibility() {
    for (const [key, entry] of this._entries) {
      if (this._desired.has(key)) continue;
      if (entry.mesh === null) {
        // Chunk non plus désiré, maillage en cours : requête annulée, entrée retirée.
        if (entry.pending) this._pool.cancel(entry.requestId);
        this._releaseChunk(key, entry);
        continue;
      }
      if (!this._isNeeded(entry)) this._releaseChunk(key, entry);
    }
    for (const [key, entry] of this._entries) {
      if (entry.mesh === null) continue;
      entry.mesh.visible = this._desired.has(key)
        ? this._closestMeshedAncestor(entry) === null
        : this._isNeeded(entry);
    }
  }

  /**
   * Le chunk meshé `chunkKey` (non désiré) est-il le plus proche ancêtre meshé d'une feuille désirée sans
   * mesh, ou un descendant meshé d'une telle feuille (cas du merge : les enfants restent visibles jusqu'à
   * l'arrivée du parent) ?
   * @param {ChunkEntry} entry chunk meshé (non désiré)
   * @returns {boolean}
   */
  _isNeeded(entry) {
    for (const desiredKey of this._desired) {
      const leaf = this._entries.get(desiredKey);
      if (leaf === undefined || leaf.mesh !== null) continue; // une feuille meshée se couvre elle-même
      // Marche ascendante (ancêtres précalculés, du plus proche au plus lointain) : le premier meshé gagne.
      let couvert = false;
      for (const ancestorId of leaf.ancestors) {
        if (ancestorId === entry.key) return true;
        const ancestor = this._entries.get(ancestorId);
        if (ancestor !== undefined && ancestor.mesh !== null) {
          couvert = true;
          break;
        }
      }
      if (couvert) continue;
      // Feuille sans aucun ancêtre meshé : ses descendants meshés restent visibles (cas du merge).
      if (isAncestorOf(leaf.chunkKey, entry.chunkKey)) return true;
    }
    return false;
  }

  /**
   * Clé (chunkId) du plus proche ancêtre meshé d'un chunk, ou null s'il n'en a aucun : lecture du tableau
   * d'ancêtres précalculé de l'entrée, aucune chaîne régénérée.
   * @param {ChunkEntry} entry chunk meshé
   * @returns {string | null}
   */
  _closestMeshedAncestor(entry) {
    for (const ancestorId of entry.ancestors) {
      const ancestor = this._entries.get(ancestorId);
      if (ancestor !== undefined && ancestor.mesh !== null) return ancestorId;
    }
    return null;
  }
}
// Cube-sphère : repère commun des chunks + quadtree de LOD (S1 § 2, § 6). Logique pure ; le « jamais de trou »
// est géré par le renderer (planet_renderer.js). Pure : classes mathématiques de three seulement, aucun DOM.
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";

/**
 * Clé d'un chunk.
 * @typedef {{ face: number, depth: number, x: number, y: number }} ChunkKey
 * @typedef {import("three").Vector3} Vector3
 */

/**
 * Nœud interne du quadtree : une clé de chunk plus 4 enfants (null = feuille).
 * @typedef {ChunkKey & { children: QuadNode[] | null }} QuadNode
 */

// Temporaires au niveau du module : aucune allocation par update en régime stable.
const scratchDir = new THREE.Vector3();
const scratchCube = new THREE.Vector3();

/**
 * Coordonnées cube (x, y, z) d'un point (su, sv) ∈ [−1, 1]² sur la face donnée (table des faces, S1 § 2).
 * @param {number} face
 * @param {number} su
 * @param {number} sv
 * @param {THREE.Vector3} out
 * @returns {void}
 */
function faceUvToCube(face, su, sv, out) {
  switch (face) {
    case 0: out.set(1, sv, -su); break;
    case 1: out.set(-1, sv, su); break;
    case 2: out.set(su, 1, -sv); break;
    case 3: out.set(su, -1, sv); break;
    case 4: out.set(su, sv, 1); break;
    default: out.set(-su, sv, -1); break;
  }
}

/**
 * Projection « spherified cube » (S1 § 2) : x' = x·√(1 − y²/2 − z²/2 + y²z²/3) et permutations.
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @param {THREE.Vector3} out
 * @returns {void}
 */
function spherify(x, y, z, out) {
  const half = 0.5;
  const third = 1 / 3;
  out.set(
    x * Math.sqrt(1 - half * y * y - half * z * z + third * y * y * z * z),
    y * Math.sqrt(1 - half * z * z - half * x * x + third * z * z * x * x),
    z * Math.sqrt(1 - half * x * x - half * y * y + third * x * x * y * y),
  );
}

/**
 * Texte d'identification d'un chunk : `face:depth:x:y`.
 * @param {ChunkKey} key
 * @returns {string}
 */
export function chunkId(key) {
  return `${key.face}:${key.depth}:${key.x}:${key.y}`;
}

/**
 * Arête approximative d'un chunk en m : (π/2 × R) / 2^depth. R = 1000 : profondeur 0 ≈ 1570,8 ; 6 ≈ 24,54.
 * @param {number} depth
 * @param {number} radius
 * @returns {number}
 */
export function chunkSize(depth, radius) {
  return ((Math.PI / 2) * radius) / 2 ** depth;
}

/**
 * (u, v) ∈ [0, 1]² sur la face du cube, puis projection « spherified cube » (S1 § 2) et normalisation.
 * Écrit dans out et le renvoie (unitaire). Table des faces : face 0 = (1, v, −u) ; face 1 = (−1, v, u) ;
 * face 2 = (u, 1, −v) ; face 3 = (u, −1, v) ; face 4 = (u, v, 1) ; face 5 = (−u, v, −1).
 * @param {number} face
 * @param {number} u
 * @param {number} v
 * @param {Vector3} out
 * @returns {Vector3}
 */
export function faceUvToDir(face, u, v, out) {
  faceUvToCube(face, 2 * u - 1, 2 * v - 1, scratchCube);
  spherify(scratchCube.x, scratchCube.y, scratchCube.z, out);
  return out.normalize();
}

/**
 * Direction (unitaire, repère local planète) du centre du chunk : u = −1 + (2x+1)/2^depth, idem v ; puis
 * faceUvToDir. Écrit dans out et le renvoie.
 * @param {ChunkKey} key
 * @param {Vector3} out
 * @returns {Vector3}
 */
export function chunkCenterDir(key, out) {
  const span = 2 ** key.depth;
  const uCube = -1 + (2 * key.x + 1) / span;
  const vCube = -1 + (2 * key.y + 1) / span;
  return faceUvToDir(key.face, (uCube + 1) / 2, (vCube + 1) / 2, out);
}

/**
 * Quadtree de LOD d'une planète : 6 racines (faces, profondeur 0). Une feuille se divise en 4 enfants si
 * depth < Cfg.Lod.MAX_DEPTH ET distance(camera, centre du nœud) < chunkSize(depth) × Cfg.Lod.SPLIT_FACTOR ;
 * fusion si distance > chunkSize × Cfg.Lod.MERGE_FACTOR (hystérésis : update ne change rien entre les seuils).
 * Le centre du nœud est pris sur la sphère de rayon radius (hauteur du relief ignorée).
 */
export class PlanetQuadtree {
  /**
   * @param {number} radius rayon de la sphère (Cfg.Planet.RADIUS)
   */
  constructor(radius) {
    this._radius = radius;
    /** @type {QuadNode[]} */
    this._roots = [];
    for (let face = 0; face < 6; face += 1) {
      this._roots.push(this._makeRoot(face, Cfg.Lod.STARTUP_DEPTH));
    }
  }

  /**
   * Met à jour l'ensemble des feuilles désirées pour une caméra en repère local planète.
   * @param {Vector3} cameraLocal
   * @returns {boolean} vrai si l'ensemble de feuilles a changé
   */
  update(cameraLocal) {
    let changed = false;
    for (const root of this._roots) {
      if (this._updateNode(root, cameraLocal)) changed = true;
    }
    return changed;
  }

  /**
   * Vide out puis le remplit des clés des feuilles désirées (liste réutilisée par l'appelant, aucune allocation
   * par frame : out est fourni).
   * @param {ChunkKey[]} out
   * @returns {void}
   */
  leaves(out) {
    out.length = 0;
    this._collectLeaves(this._roots, out);
  }

  /**
   * Force toutes les feuilles à une profondeur ≥ depth (démarrage : Cfg.Lod.STARTUP_DEPTH = 96 feuilles par
   * planète). Ne doit jamais boucler (piège historique : boucle infinie synchrone, 05-lecons § 1).
   * @param {number} depth
   * @returns {void}
   */
  splitTo(depth) {
    const target = Math.min(Math.max(Math.trunc(depth), 0), Cfg.Lod.MAX_DEPTH);
    this._roots = [];
    for (let face = 0; face < 6; face += 1) {
      this._roots.push(this._makeRoot(face, target));
    }
  }

  /**
   * Racine (face, profondeur 0) subdivisée uniformément jusqu'à depth : récursion bornée par MAX_DEPTH.
   * @param {number} face
   * @param {number} depth
   * @returns {QuadNode}
   */
  _makeRoot(face, depth) {
    /** @type {QuadNode} */
    const root = { face, depth: 0, x: 0, y: 0, children: null };
    this._subdivideTo(root, depth);
    return root;
  }

  /**
   * Divise récursivement une feuille en 4 enfants jusqu'à la profondeur cible (bornée, ne boucle jamais).
   * @param {QuadNode} node
   * @param {number} depth profondeur cible
   * @returns {void}
   */
  _subdivideTo(node, depth) {
    if (node.depth >= depth) return;
    /** @type {QuadNode[]} */
    const children = [];
    for (let offsetY = 0; offsetY < 2; offsetY += 1) {
      for (let offsetX = 0; offsetX < 2; offsetX += 1) {
        children.push({
          face: node.face,
          depth: node.depth + 1,
          x: node.x * 2 + offsetX,
          y: node.y * 2 + offsetY,
          children: null,
        });
      }
    }
    node.children = children;
    for (const child of children) this._subdivideTo(child, depth);
  }

  /**
   * Un nœud (racine ou subtree) pour la caméra : fusion si nœud interne trop loin, division en cascade si
   * feuille trop près ; sinon récursion dans les enfants. Renvoie vrai si la structure a changé ici.
   * @param {QuadNode} node
   * @param {Vector3} cameraLocal
   * @returns {boolean}
   */
  _updateNode(node, cameraLocal) {
    chunkCenterDir(node, scratchDir);
    scratchDir.multiplyScalar(this._radius);
    const distance = cameraLocal.distanceTo(scratchDir);
    const size = chunkSize(node.depth, this._radius);
    if (node.children !== null) {
      if (distance > size * Cfg.Lod.MERGE_FACTOR) {
        node.children = null;
        return true;
      }
      let changed = false;
      for (const child of node.children) {
        if (this._updateNode(child, cameraLocal)) changed = true;
      }
      return changed;
    }
    if (node.depth < Cfg.Lod.MAX_DEPTH && distance < size * Cfg.Lod.SPLIT_FACTOR) {
      /** @type {QuadNode[]} */
      const children = [];
      for (let offsetY = 0; offsetY < 2; offsetY += 1) {
        for (let offsetX = 0; offsetX < 2; offsetX += 1) {
          children.push({
            face: node.face,
            depth: node.depth + 1,
            x: node.x * 2 + offsetX,
            y: node.y * 2 + offsetY,
            children: null,
          });
        }
      }
      node.children = children;
      for (const child of children) this._updateNode(child, cameraLocal);
      return true;
    }
    return false;
  }

  /**
   * Collecte récursive des feuilles (clés pushées telles quelles : un nœud feuille est un ChunkKey valide).
   * @param {QuadNode[]} nodes
   * @param {ChunkKey[]} out
   * @returns {void}
   */
  _collectLeaves(nodes, out) {
    for (const node of nodes) {
      if (node.children === null) out.push(node);
      else this._collectLeaves(node.children, out);
    }
  }
}
// Géométrie d'un chunk (S1 § 7, S1 § 9) : échantillonne le relief PUR (ReliefRawSim) sur une grille
// N × N (Cfg.Lod.CHUNK_RESOLUTION = 33), ajoute les jupes (4 × N sommets de bord abaissés radialement pour que
// des bordures de profondeurs différentes se recouvrent sans trou), les couleurs de biome et la hauteur
// (aHeight,sert de profondeur à l'océan, S1 § 9.4). buildChunkData est PUR (Float32Array, aucun objet three
// sauf le centre Vector3) ; buildChunkGeometry assemble la BufferGeometry. Le maillage lit le MÊME module que
// le relief pur : la concordance maillage / relief est structurelle (D-03).
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";
import { Ids } from "../core/ids.js";
import { chunkCenterDir, chunkId, chunkSize, faceUvToDir } from "../sim/quadtree.js";
import { ReliefRawSim } from "../sim/relief_raw_sim.js";

/**
 * Clé d'un chunk (module fusionné ../sim/quadtree.js).
 * @typedef {import("../sim/quadtree.js").ChunkKey} ChunkKey
 */
/**
 * Demande de maillage d'un chunk.
 * @typedef {{ id: number, planet: number, key: ChunkKey }} ChunkRequest
 */
/**
 * Données d'un chunk maillé. Positions RELATIVES au centre du chunk (précision Float32) ; le mesh est
 * positionné à center. heights = hauteur par sommet (sert de profondeur à l'océan, S1 § 9.4).
 * @typedef {{
 *   id: number, planet: number, key: string, center: import("three").Vector3,
 *   positions: Float32Array, normals: Float32Array, colors: Float32Array, heights: Float32Array,
 *   indices: Uint32Array, minHeight: number, maxHeight: number,
 * }} ChunkGeometryData
 */

/** Clé de palette (Cfg.Planet.PLANETS[p].palette) pour chaque valeur de Ids.Biome.
 * @type {Readonly<Record<number, string>>} */
const BIOME_PALETTE_KEYS = Object.freeze({
  [Ids.Biome.SEABED]: "seabed",
  [Ids.Biome.SAND]: "sand",
  [Ids.Biome.GRASS]: "grass",
  [Ids.Biome.ROCK]: "rock",
  [Ids.Biome.SNOW]: "snow",
});

// Vecteurs de travail au niveau du module : aucune allocation par sommet dans buildChunkData.
const scratchDir = new THREE.Vector3();
const scratchNormal = new THREE.Vector3();
const scratchSurface = new THREE.Vector3();

/**
 * Index du sommet de bord numéro k le long du bord d'edge (ordre S1 § 7 : v min, u max, v max, u min),
 * dans la grille N × N.
 * @param {number} edge 0..3
 * @param {number} k 0..N−1
 * @param {number} resolution N
 * @returns {number} index de la grille
 */
function borderIndex(edge, k, resolution) {
  if (edge === 0) return k; // v min : j = 0, i = k.
  if (edge === 1) return k * resolution + resolution - 1; // u max : i = N−1, j = k.
  if (edge === 2) return (resolution - 1) * resolution + k; // v max : j = N−1, i = k.
  return k * resolution; // u min : i = 0, j = k.
}

/**
 * Construit les données d'un chunk (pur, exporté pour les tests) : grille N × N (index = j·N + i, i suit u,
 * j suit v), chaque sommet : faceUvToDir → ReliefRawSim.heightAt → position = dir × (R + height) − center ;
 * normale = ReliefRawSim.normalAt ; couleur = palette du biome (ReliefRawSim.biomeAt × Cfg.Planet.PLANETS) ;
 * minHeight/maxHeight sur la grille seule. Jupes : 4 × N sommets de bord abaissés radialement de
 * chunkSize(depth) × Cfg.Lod.SKIRT_DEPTH_FACTOR (normale, couleur et hauteur copiées du bord).
 * @param {ChunkRequest} req
 * @returns {ChunkGeometryData}
 */
export function buildChunkData(req) {
  const planetConfig = Cfg.Planet;
  if (!Number.isInteger(req.planet) || req.planet < 0 || req.planet >= planetConfig.PLANETS.length) {
    throw new Error(`buildChunkData : planète inconnue ${req.planet}`);
  }
  const { face, depth, x, y } = req.key;
  const resolution = Cfg.Lod.CHUNK_RESOLUTION;
  const gridCount = resolution * resolution;
  const totalVertices = gridCount + 4 * resolution;
  const span = 2 ** depth;
  const stepFace = 1 / (span * (resolution - 1)); // pas en (u, v) face ∈ [0, 1].
  const originU = x / span;
  const originV = y / span;
  const radius = planetConfig.RADIUS;

  // Passe 1 : hauteurs de la grille (min/max et moyenne pour le centre, S1 § 7 étape 1).
  const gridHeights = new Float32Array(gridCount);
  let minHeight = Infinity;
  let maxHeight = -Infinity;
  let heightSum = 0;
  for (let row = 0; row < resolution; row += 1) {
    const v = originV + row * stepFace;
    for (let column = 0; column < resolution; column += 1) {
      faceUvToDir(face, originU + column * stepFace, v, scratchDir);
      const height = ReliefRawSim.heightAt(req.planet, scratchDir);
      const index = row * resolution + column;
      gridHeights[index] = height;
      heightSum += height;
      if (height < minHeight) minHeight = height;
      if (height > maxHeight) maxHeight = height;
    }
  }

  // Centre du chunk : direction du centre × (R + hauteur moyenne) ; positions RELATIVES à ce centre.
  const center = chunkCenterDir(req.key, new THREE.Vector3()).multiplyScalar(radius + heightSum / gridCount);
  const palette = planetConfig.PLANETS[req.planet].palette;
  const positions = new Float32Array(totalVertices * 3);
  const normals = new Float32Array(totalVertices * 3);
  const colors = new Float32Array(totalVertices * 3);
  const heights = new Float32Array(totalVertices);

  // Passe 2 : grille — position relative, normale du relief, couleur du biome, hauteur.
  for (let row = 0; row < resolution; row += 1) {
    const v = originV + row * stepFace;
    for (let column = 0; column < resolution; column += 1) {
      const index = row * resolution + column;
      faceUvToDir(face, originU + column * stepFace, v, scratchDir);
      const height = gridHeights[index];
      scratchSurface.copy(scratchDir).multiplyScalar(radius + height).sub(center);
      positions[index * 3] = scratchSurface.x;
      positions[index * 3 + 1] = scratchSurface.y;
      positions[index * 3 + 2] = scratchSurface.z;
      ReliefRawSim.normalAt(req.planet, scratchDir, scratchNormal);
      normals[index * 3] = scratchNormal.x;
      normals[index * 3 + 1] = scratchNormal.y;
      normals[index * 3 + 2] = scratchNormal.z;
      const slope = Math.acos(Math.min(1, Math.max(-1, scratchNormal.dot(scratchDir))));
      const latitude = Math.atan2(Math.abs(scratchDir.y), Math.hypot(scratchDir.x, scratchDir.z));
      const biomeKey = BIOME_PALETTE_KEYS[ReliefRawSim.biomeAt(height, slope, latitude)];
      const biomeColor = /** @type {THREE.Color} */ (palette[biomeKey]);
      colors[index * 3] = biomeColor.r;
      colors[index * 3 + 1] = biomeColor.g;
      colors[index * 3 + 2] = biomeColor.b;
      heights[index] = height;
    }
  }

  // Jupes : chaque sommet de bord est recopié (normale, couleur, hauteur) puis abaissé RADIALEMENT de
  // chunkSize(depth) × SKIRT_DEPTH_FACTOR — les bordures de profondeurs différentes se recouvrent sans trou.
  const skirtDepth = chunkSize(depth, radius) * Cfg.Lod.SKIRT_DEPTH_FACTOR;
  for (let edge = 0; edge < 4; edge += 1) {
    for (let k = 0; k < resolution; k += 1) {
      const source = borderIndex(edge, k, resolution);
      const target = gridCount + edge * resolution + k;
      normals[target * 3] = normals[source * 3];
      normals[target * 3 + 1] = normals[source * 3 + 1];
      normals[target * 3 + 2] = normals[source * 3 + 2];
      colors[target * 3] = colors[source * 3];
      colors[target * 3 + 1] = colors[source * 3 + 1];
      colors[target * 3 + 2] = colors[source * 3 + 2];
      heights[target] = heights[source];
      // (column, row) déduits de l'index de grille source = row·N + column : deux scalaires, zéro allocation.
      const column = source % resolution;
      const row = Math.floor(source / resolution);
      faceUvToDir(face, originU + column * stepFace, originV + row * stepFace, scratchDir);
      scratchSurface.copy(scratchDir).multiplyScalar(radius + heights[source] - skirtDepth).sub(center);
      positions[target * 3] = scratchSurface.x;
      positions[target * 3 + 1] = scratchSurface.y;
      positions[target * 3 + 2] = scratchSurface.z;
    }
  }

  // Indices (S1 § 7 étape 4) : deux triangles par cellule de grille (anti-horaire vu de l'extérieur), puis un
  // quad de jupe par segment de bord, enroulement inversé pour les bords e=0 et e=1 (orientation extérieure).
  const cellCount = resolution - 1;
  const indices = new Uint32Array(6 * cellCount * cellCount + 6 * 4 * cellCount);
  let cursor = 0;
  for (let row = 0; row < cellCount; row += 1) {
    for (let column = 0; column < cellCount; column += 1) {
      const corner = row * resolution + column;
      indices[cursor++] = corner;
      indices[cursor++] = corner + 1;
      indices[cursor++] = corner + resolution + 1;
      indices[cursor++] = corner;
      indices[cursor++] = corner + resolution + 1;
      indices[cursor++] = corner + resolution;
    }
  }
  for (let edge = 0; edge < 4; edge += 1) {
    const reversed = edge < 2;
    for (let k = 0; k < cellCount; k += 1) {
      const first = borderIndex(edge, k, resolution);
      const second = borderIndex(edge, k + 1, resolution);
      const skirtFirst = gridCount + edge * resolution + k;
      const skirtSecond = skirtFirst + 1;
      if (reversed) {
        indices[cursor++] = first;
        indices[cursor++] = skirtSecond;
        indices[cursor++] = second;
        indices[cursor++] = first;
        indices[cursor++] = skirtFirst;
        indices[cursor++] = skirtSecond;
      } else {
        indices[cursor++] = first;
        indices[cursor++] = second;
        indices[cursor++] = skirtSecond;
        indices[cursor++] = first;
        indices[cursor++] = skirtSecond;
        indices[cursor++] = skirtFirst;
      }
    }
  }

  return {
    id: req.id, planet: req.planet, key: chunkId(req.key), center,
    positions, normals, colors, heights, indices, minHeight, maxHeight,
  };
}

/**
 * Les 5 buffers transférables d'un résultat (positions, normals, colors, heights, indices) : postMessage avec
 * transfer list, sans copie (S1 § 7).
 * @param {ChunkGeometryData} data
 * @returns {ArrayBuffer[]}
 */
export function transferables(data) {
  return [
    /** @type {ArrayBuffer} */ (data.positions.buffer),
    /** @type {ArrayBuffer} */ (data.normals.buffer),
    /** @type {ArrayBuffer} */ (data.colors.buffer),
    /** @type {ArrayBuffer} */ (data.heights.buffer),
    /** @type {ArrayBuffer} */ (data.indices.buffer),
  ];
}

/**
 * Assemble la BufferGeometry (attributs position, normal, color (3), aHeight (1), index Uint32,
 * computeBoundingSphere) à partir des données d'un chunk. Les Float32Array sont utilisés TELS QUELS : on pose
 * THREE.BufferAttribute directement (Float32BufferAttribute recopierait le tableau).
 * @param {ChunkGeometryData} data
 * @returns {THREE.BufferGeometry}
 */
export function buildChunkGeometry(data) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(data.positions, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(data.normals, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(data.colors, 3));
  geometry.setAttribute("aHeight", new THREE.BufferAttribute(data.heights, 1));
  geometry.setIndex(new THREE.BufferAttribute(data.indices, 1));
  geometry.computeBoundingSphere();
  return geometry;
}
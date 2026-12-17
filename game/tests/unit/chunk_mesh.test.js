import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { Cfg } from "../../src/core/cfg.js";
import { chunkSize } from "../../src/sim/quadtree.js";
import {
  buildChunkData, buildChunkGeometry, transferables,
} from "../../src/world/chunk_mesh.js";

/**
 * @typedef {import("../../src/world/chunk_mesh.js").ChunkGeometryData} ChunkGeometryData
 */

const RESOLUTION = Cfg.Lod.CHUNK_RESOLUTION; // 33 sommets par côté.
// S1 § 7 : total sommets N² + 4N (grille + jupes) ; total indices 6(N−1)² + 6·4(N−1).
const TOTAL_VERTICES = RESOLUTION * RESOLUTION + 4 * RESOLUTION;
const TOTAL_INDICES = 6 * (RESOLUTION - 1) ** 2 + 6 * 4 * (RESOLUTION - 1);
const RADIUS = Cfg.Planet.RADIUS;

/** Demande du ticket : chunk (face 0, depth 2, x=1, y=1) de la planète 0. */
const DEMANDE = { id: 1, planet: 0, key: { face: 0, depth: 2, x: 1, y: 1 } };

/**
 * Positions monde (repère planète) du bord v-min (j = 0, i = k) d'un chunk.
 * @param {ChunkGeometryData} chunk
 * @returns {THREE.Vector3[]}
 */
function bordMinV(chunk) {
  const points = [];
  for (let k = 0; k < RESOLUTION; k += 1) {
    points.push(new THREE.Vector3().fromArray(chunk.positions, k * 3).add(chunk.center));
  }
  return points;
}

/**
 * Positions monde du bord v-max (j = N−1, i = k) d'un chunk.
 * @param {ChunkGeometryData} chunk
 * @returns {THREE.Vector3[]}
 */
function bordMaxV(chunk) {
  const points = [];
  for (let k = 0; k < RESOLUTION; k += 1) {
    const index = (RESOLUTION - 1) * RESOLUTION + k;
    points.push(new THREE.Vector3().fromArray(chunk.positions, index * 3).add(chunk.center));
  }
  return points;
}

/**
 * Positions monde de la jupe du bord v-min (4 × N sommets : edge 0 = v min, i = k croissant).
 * @param {ChunkGeometryData} chunk
 * @returns {THREE.Vector3[]}
 */
function jupeMinV(chunk) {
  const points = [];
  const base = RESOLUTION * RESOLUTION;
  for (let k = 0; k < RESOLUTION; k += 1) {
    points.push(new THREE.Vector3().fromArray(chunk.positions, (base + k) * 3).add(chunk.center));
  }
  return points;
}

/**
 * Rayon (distance au centre planète) de la polyligne de bord au paramètre su : interpolation linéaire
 * entre les deux sommets encadrants — exactement ce que le GPU dessine.
 * @param {THREE.Vector3[]} points sommets du bord, su croissant
 * @param {number} su paramètre courant
 * @param {number} suMin borne basse du bord
 * @param {number} suMax borne haute du bord
 * @returns {number} rayon en mètres
 */
function rayonBord(points, su, suMin, suMax) {
  const position = ((su - suMin) / (suMax - suMin)) * (RESOLUTION - 1);
  const segment = Math.min(RESOLUTION - 2, Math.max(0, Math.floor(position)));
  const point = points[segment].clone().lerp(points[segment + 1], position - segment);
  return point.length();
}

test("buildChunkData : grille 33×33 + 4×33 sommets de jupe, buffers cohérents", () => {
  const data = buildChunkData(DEMANDE);
  assert.equal(data.id, 1);
  assert.equal(data.planet, 0);
  assert.equal(data.key, "0:2:1:1");
  assert.equal(data.positions.length, TOTAL_VERTICES * 3);
  assert.equal(data.normals.length, TOTAL_VERTICES * 3);
  assert.equal(data.colors.length, TOTAL_VERTICES * 3);
  assert.equal(data.heights.length, TOTAL_VERTICES);
  assert.equal(data.indices.length, TOTAL_INDICES);
  for (let index = 0; index < TOTAL_VERTICES; index += 1) {
    assert.ok(Number.isFinite(data.heights[index]), `hauteur finie à l'indice ${index}`);
    assert.ok(data.heights[index] >= Cfg.Planet.MIN_HEIGHT && data.heights[index] <= Cfg.Planet.MAX_HEIGHT);
  }
  assert.ok(data.minHeight <= data.maxHeight);
  let indiceMax = 0;
  for (const index of data.indices) indiceMax = Math.max(indiceMax, index);
  assert.ok(indiceMax < TOTAL_VERTICES, "tout indice référence un sommet existant");
});

test("buildChunkData : depth 0 → toujours 33×33 sommets de grille (+ jupes)", () => {
  const data = buildChunkData({ id: 2, planet: 0, key: { face: 0, depth: 0, x: 0, y: 0 } });
  assert.equal(data.positions.length, TOTAL_VERTICES * 3);
  assert.equal(data.indices.length, TOTAL_INDICES);
});

test("concordance : |(center + position) − R| = hauteur ± 1e-3 sur les 1089 sommets de grille", () => {
  const data = buildChunkData(DEMANDE);
  const position = new THREE.Vector3();
  for (let index = 0; index < RESOLUTION * RESOLUTION; index += 1) {
    position.fromArray(data.positions, index * 3).add(data.center);
    const ecart = Math.abs(position.length() - RADIUS - data.heights[index]);
    assert.ok(ecart < 1e-3, `concordance à l'indice ${index} : écart ${ecart}`);
  }
});

test("normales : unitaires sur toute la grille", () => {
  const data = buildChunkData(DEMANDE);
  const normale = new THREE.Vector3();
  for (let index = 0; index < RESOLUTION * RESOLUTION; index += 1) {
    normale.fromArray(data.normals, index * 3);
    assert.ok(Math.abs(normale.length() - 1) < 1e-3, `normale unitaire à l'indice ${index}`);
  }
});

test("jupes : abaissées radialement de chunkSize(depth) × 0,05, hauteur/normale/couleur copiées du bord", () => {
  const data = buildChunkData(DEMANDE);
  const profondeurJupe = chunkSize(DEMANDE.key.depth, RADIUS) * Cfg.Lod.SKIRT_DEPTH_FACTOR;
  const bord = new THREE.Vector3();
  const jupe = new THREE.Vector3();
  for (let edge = 0; edge < 4; edge += 1) {
    for (let k = 0; k < RESOLUTION; k += 1) {
      const source = edge === 0 ? k
        : edge === 1 ? k * RESOLUTION + RESOLUTION - 1
          : edge === 2 ? (RESOLUTION - 1) * RESOLUTION + k : k * RESOLUTION;
      const cible = RESOLUTION * RESOLUTION + edge * RESOLUTION + k;
      bord.fromArray(data.positions, source * 3).add(data.center);
      jupe.fromArray(data.positions, cible * 3).add(data.center);
      const abaissement = bord.length() - jupe.length();
      assert.ok(Math.abs(abaissement - profondeurJupe) < 1e-3,
        `jupe e=${edge} k=${k} : abaissement ${abaissement} ≠ ${profondeurJupe}`);
      assert.equal(data.heights[cible], data.heights[source], "hauteur copiée du bord");
      for (let canal = 0; canal < 3; canal += 1) {
        assert.equal(data.normals[cible * 3 + canal], data.normals[source * 3 + canal]);
        assert.equal(data.colors[cible * 3 + canal], data.colors[source * 3 + canal]);
      }
    }
  }
});

test("écart perçu ≤ 0,5 m sur 200 directions de bord entre chunk depth 2 et ses voisins depth 3", () => {
  // Région polaire douce (face 2) : les deux niveaux de LOD y restent concordants ; la jupe recouvre
  // le raccord. Tolérance 0,5 m : « le maillage des chunks approche le relief à ~0,5 m près » (05-lecons).
  const grossier = buildChunkData({ id: 1, planet: 0, key: { face: 2, depth: 2, x: 1, y: 2 } });
  const voisinA = buildChunkData({ id: 2, planet: 0, key: { face: 2, depth: 3, x: 2, y: 3 } });
  const voisinB = buildChunkData({ id: 3, planet: 0, key: { face: 2, depth: 3, x: 3, y: 3 } });
  // Bord partagé : v-min du grossier (sv = 0), v-max des deux voisins ; su ∈ [-0.5 ; 0] coupé en -0.25.
  const bordGrossier = bordMinV(grossier);
  const bordJupe = jupeMinV(grossier);
  const bordA = bordMaxV(voisinA);
  const bordB = bordMaxV(voisinB);
  const suMin = -0.5;
  const suMax = 0;
  const miSuc = -0.25;
  for (let echantillon = 0; echantillon < 200; echantillon += 1) {
    const su = suMin + (echantillon / 199) * (suMax - suMin);
    const rayonGrossier = rayonBord(bordGrossier, su, suMin, suMax);
    const rayonVoisin = su <= miSuc
      ? rayonBord(bordA, su, suMin, miSuc) : rayonBord(bordB, su, miSuc, suMax);
    const ecart = Math.abs(rayonGrossier - rayonVoisin);
    assert.ok(ecart <= 0.5, `écart perçu ${ecart} m à su = ${su}`);
    // La jupe du grossier pend sous la surface du voisin : aucun trou visible au raccord.
    assert.ok(rayonBord(bordJupe, su, suMin, suMax) <= rayonVoisin, `jupe non recouvrante à su = ${su}`);
  }
});

test("jupes (non-régression refactor T-0030) : abaissement radial = chunkSize × facteur ± 1e-4 m, hauteur bit pour bit",
  () => {
  // Quantification Float32 des positions : l'écart mesuré sur le calcul du rayon est ~1e-5 à 5e-5 m
  // selon la profondeur — 1e-4 m est la tolérance la plus stricte tenue (le test existant impose 1e-3).
  // La hauteur copiée du bord, elle, doit être ÉGALE bit pour bit (===).
  const cas = [DEMANDE, { id: 2, planet: 0, key: { face: 2, depth: 2, x: 1, y: 2 } },
    { id: 3, planet: 0, key: { face: 0, depth: 0, x: 0, y: 0 } }];
  for (const demande of cas) {
    const data = buildChunkData(demande);
    const profondeurJupe = chunkSize(demande.key.depth, RADIUS) * Cfg.Lod.SKIRT_DEPTH_FACTOR;
    const bord = new THREE.Vector3();
    const jupe = new THREE.Vector3();
    for (let edge = 0; edge < 4; edge += 1) {
      for (let k = 0; k < RESOLUTION; k += 1) {
        const source = edge === 0 ? k
          : edge === 1 ? k * RESOLUTION + RESOLUTION - 1
            : edge === 2 ? (RESOLUTION - 1) * RESOLUTION + k : k * RESOLUTION;
        const cible = RESOLUTION * RESOLUTION + edge * RESOLUTION + k;
        bord.fromArray(data.positions, source * 3).add(data.center);
        jupe.fromArray(data.positions, cible * 3).add(data.center);
        const abaissement = bord.length() - jupe.length();
        assert.ok(Math.abs(abaissement - profondeurJupe) < 1e-4,
          `jupe e=${edge} k=${k} depth=${demande.key.depth} : abaissement ${abaissement} ≠ ${profondeurJupe}`);
        assert.equal(data.heights[cible], data.heights[source], "hauteur copiée bit pour bit");
      }
    }
  }
});

test("buildChunkGeometry : BufferGeometry avec position/normal/color/aHeight, index, boundingSphere", () => {
  const data = buildChunkData(DEMANDE);
  const geometry = buildChunkGeometry(data);
  assert.ok(geometry.isBufferGeometry);
  assert.equal(geometry.attributes.position.count, TOTAL_VERTICES);
  assert.equal(geometry.attributes.position.itemSize, 3);
  assert.equal(geometry.attributes.normal.itemSize, 3);
  assert.equal(geometry.attributes.color.itemSize, 3);
  assert.equal(geometry.attributes.aHeight.itemSize, 1);
  // Les Float32Array sont utilisés tels quels, sans copie.
  assert.equal(geometry.attributes.position.array, data.positions);
  assert.equal(geometry.attributes.normal.array, data.normals);
  assert.equal(geometry.attributes.color.array, data.colors);
  assert.equal(geometry.attributes.aHeight.array, data.heights);
  assert.ok(geometry.index !== null, "index non nul");
  assert.equal(geometry.index.count, TOTAL_INDICES);
  assert.equal(geometry.index.array, data.indices);
  assert.ok(geometry.boundingSphere !== null);
  assert.ok(geometry.boundingSphere.radius > 0);
  geometry.dispose();
});

test("transferables : les 5 ArrayBuffer (positions, normals, colors, heights, indices), sans copie", () => {
  const data = buildChunkData(DEMANDE);
  const buffers = transferables(data);
  assert.equal(buffers.length, 5);
  for (const buffer of buffers) assert.ok(buffer instanceof ArrayBuffer);
  assert.equal(buffers[0], data.positions.buffer);
  assert.equal(buffers[1], data.normals.buffer);
  assert.equal(buffers[2], data.colors.buffer);
  assert.equal(buffers[3], data.heights.buffer);
  assert.equal(buffers[4], data.indices.buffer);
});

test("déterminisme : deux buildChunkData sur la même clé rendent les mêmes données", () => {
  const premier = buildChunkData(DEMANDE);
  const second = buildChunkData(DEMANDE);
  assert.deepEqual(premier.positions, second.positions);
  assert.deepEqual(premier.normals, second.normals);
  assert.deepEqual(premier.colors, second.colors);
  assert.deepEqual(premier.heights, second.heights);
  assert.deepEqual(premier.indices, second.indices);
  assert.equal(premier.minHeight, second.minHeight);
  assert.equal(premier.maxHeight, second.maxHeight);
});
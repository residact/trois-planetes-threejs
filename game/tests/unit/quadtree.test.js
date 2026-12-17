import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { Cfg } from "../../src/core/cfg.js";
import { chunkCenterDir, chunkId, chunkSize, faceUvToDir, PlanetQuadtree } from "../../src/sim/quadtree.js";

/**
 * Type local des clés de chunk (typedef du module quadtree).
 * @typedef {import("../../src/sim/quadtree.js").ChunkKey} ChunkKey
 */

/**
 * Vérifie que la direction est unité.
 * @param {THREE.Vector3} dir
 * @returns {void}
 */
function assertUnit(dir) {
  assert.ok(Math.abs(dir.length() - 1) < 1e-9, `|dir| = ${dir.length()}`);
}

test("chunkId : « face:depth:x:y »", () => {
  assert.equal(chunkId({ face: 2, depth: 3, x: 5, y: 1 }), "2:3:5:1");
  assert.equal(chunkId({ face: 0, depth: 0, x: 0, y: 0 }), "0:0:0:0");
  assert.equal(chunkId({ face: 5, depth: 6, x: 63, y: 40 }), "5:6:63:40");
});

test("chunkSize : (π/2 × R) / 2^depth — 1570,796 à depth 0, 24,544 à depth 6 pour R = 1000", () => {
  assert.ok(Math.abs(chunkSize(0, 1000) - 1570.796) < 1e-3, `chunkSize(0,1000) = ${chunkSize(0, 1000)}`);
  assert.ok(Math.abs(chunkSize(6, 1000) - 24.544) < 1e-3, `chunkSize(6,1000) = ${chunkSize(6, 1000)}`);
});

test("faceUvToDir : direction unité pour les 6 faces et (0,0), (0,5), (1,1) en (u, v)", () => {
  const uvs = [[0, 0], [0.5, 0.5], [1, 1]];
  for (let face = 0; face < 6; face += 1) {
    for (const [u, v] of uvs) {
      assertUnit(faceUvToDir(face, u, v, new THREE.Vector3()));
    }
  }
});

test("faceUvToDir : u = v = 0,5 → centre de face ; les 6 centres de face sont distincts", () => {
  /** @type {THREE.Vector3[]} */
  const centers = [];
  for (let face = 0; face < 6; face += 1) {
    centers.push(faceUvToDir(face, 0.5, 0.5, new THREE.Vector3()).clone());
  }
  // Centre de la face 4 = (0, 0, 1) (table des faces : face 4 = (u, v, 1)).
  assert.ok(centers[4].distanceTo(new THREE.Vector3(0, 0, 1)) < 1e-9);
  for (let first = 0; first < 6; first += 1) {
    for (let second = first + 1; second < 6; second += 1) {
      assert.ok(centers[first].distanceTo(centers[second]) > 1, `faces ${first} et ${second} confondues`);
    }
  }
});

test("faceUvToDir : continuité aux arêtes — (face 4, u=1) coïncide avec (face 0, u=0)", () => {
  const fromFace4 = faceUvToDir(4, 1, 0.3, new THREE.Vector3());
  const fromFace0 = faceUvToDir(0, 0, 0.3, new THREE.Vector3());
  assert.ok(fromFace4.distanceTo(fromFace0) < 1e-9);
});

test("chunkCenterDir : direction unité ; centre de la face 4 profondeur 0 = (0, 0, 1)", () => {
  const faceCenter = chunkCenterDir({ face: 4, depth: 0, x: 0, y: 0 }, new THREE.Vector3());
  assert.ok(faceCenter.distanceTo(new THREE.Vector3(0, 0, 1)) < 1e-9);
  const out = new THREE.Vector3();
  for (const key of [
    { face: 0, depth: 3, x: 5, y: 1 },
    { face: 2, depth: 6, x: 63, y: 0 },
    { face: 5, depth: 1, x: 1, y: 0 },
  ]) {
    assertUnit(chunkCenterDir(key, out));
  }
});

test("PlanetQuadtree : initialisé à STARTUP_DEPTH → 96 feuilles ; leaves vide out d'abord", () => {
  const quadtree = new PlanetQuadtree(Cfg.Planet.RADIUS);
  /** @type {ChunkKey[]} */
  const out = [{ face: 9, depth: 9, x: 9, y: 9 }];
  quadtree.leaves(out);
  assert.equal(out.length, 6 * 4 ** Cfg.Lod.STARTUP_DEPTH);
  assert.equal(out.length, 96);
});

test("PlanetQuadtree.splitTo : splitTo(2) → 96 feuilles ; splitTo(0) → 6 feuilles (sans boucler)", () => {
  const quadtree = new PlanetQuadtree(Cfg.Planet.RADIUS);
  /** @type {ChunkKey[]} */
  const out = [];
  quadtree.splitTo(2);
  quadtree.leaves(out);
  assert.equal(out.length, 96);
  quadtree.splitTo(0);
  quadtree.leaves(out);
  assert.equal(out.length, 6);
  assert.ok(out.every((key) => key.depth === 0));
});

test("PlanetQuadtree.update : caméra immobile deux fois → second appel false ; mouvement 0,1 m → false", () => {
  const quadtree = new PlanetQuadtree(Cfg.Planet.RADIUS);
  const cameraLocal = new THREE.Vector3(0, 0, Cfg.Planet.RADIUS + 5);
  assert.equal(quadtree.update(cameraLocal), true, "premier update : division près de la caméra");
  assert.equal(quadtree.update(cameraLocal), false, "caméra immobile : aucun changement");
  cameraLocal.x += 0.1;
  assert.equal(quadtree.update(cameraLocal), false, "hystérésis : 0,1 m ne change rien");
});

test("PlanetQuadtree.update : téléportation à 5000 m → true ; caméra loin → feuilles fusionnées", () => {
  const quadtree = new PlanetQuadtree(Cfg.Planet.RADIUS);
  const cameraLocal = new THREE.Vector3(0, 0, Cfg.Planet.RADIUS + 5);
  quadtree.update(cameraLocal);
  cameraLocal.set(0, 0, 5000);
  assert.equal(quadtree.update(cameraLocal), true, "éloignement : les chunks fusionnent");
  cameraLocal.set(0, 0, 60000);
  quadtree.update(cameraLocal);
  /** @type {ChunkKey[]} */
  const out = [];
  quadtree.leaves(out);
  assert.equal(out.length, 6, "6 faces, une feuille chacune");
  assert.ok(out.every((key) => key.depth === 0), "toutes les feuilles ramenées à la profondeur 0");
});

test("PlanetQuadtree.update : profondeur bornée à MAX_DEPTH près de la surface", () => {
  const quadtree = new PlanetQuadtree(Cfg.Planet.RADIUS);
  quadtree.update(new THREE.Vector3(300, 200, 1100));
  /** @type {ChunkKey[]} */
  const out = [];
  quadtree.leaves(out);
  assert.ok(out.length > 6, "des chunks se sont divisés près de la caméra");
  assert.ok(out.every((key) => key.depth <= Cfg.Lod.MAX_DEPTH), `depth ≤ ${Cfg.Lod.MAX_DEPTH}`);
});
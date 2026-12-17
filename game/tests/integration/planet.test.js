// Tests d'intégration de PlanetBody (T-0021, scindés par T-0032) : structure three SANS WebGL — nom,
// position, enfants Terrain/Océan et isGroundMeshed délégué au renderer. Les tests PlanetRenderer vivent
// dans planet_renderer.test.js (même scission, valeurs attendues inchangées).
import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { Cfg } from "../../src/core/cfg.js";
import { PlanetBody } from "../../src/world/planet.js";

/** Matériau terrain factice (ShaderMaterial vierge, aucun GL). @returns {THREE.ShaderMaterial} */
function materiaFactice() {
  return new THREE.ShaderMaterial();
}

test("PlanetBody.setup(0) : nom Planet_A, position (0,0,0), enfants Terrain et Océan (rayon 1000)", () => {
  const body = new PlanetBody();
  body.setup(0, materiaFactice());
  assert.equal(body.name, "Planet_A");
  assert.equal(body.planetId, 0);
  assert.ok(body.position.distanceTo(new THREE.Vector3(0, 0, 0)) < 1e-9);
  const terrain = body.getTerrain();
  assert.ok(terrain instanceof THREE.Group);
  assert.equal(terrain?.name, "Terrain");
  const ocean = body.getOcean();
  assert.ok(ocean instanceof THREE.Mesh);
  assert.equal(ocean?.name, "Ocean");
  const sphere = /** @type {THREE.SphereGeometry} */ (ocean?.geometry);
  assert.equal(sphere.parameters.radius, Cfg.Planet.RADIUS);
  assert.equal(sphere.parameters.widthSegments, Cfg.Ocean.RADIAL_SEGMENTS);
  assert.equal(sphere.parameters.heightSegments, Cfg.Ocean.RINGS);
  assert.equal(body.children.length, 2);
});

test("PlanetBody.setup(1) et (2) : Planet_B à (16000,0,0), Planet_C à (9000,0,6000)", () => {
  const bodyB = new PlanetBody();
  bodyB.setup(1, materiaFactice());
  assert.equal(bodyB.name, "Planet_B");
  assert.ok(bodyB.position.distanceTo(new THREE.Vector3(16000, 0, 0)) < 1e-9);
  const bodyC = new PlanetBody();
  bodyC.setup(2, materiaFactice());
  assert.equal(bodyC.name, "Planet_C");
  assert.ok(bodyC.position.distanceTo(new THREE.Vector3(9000, 0, 6000)) < 1e-9);
});

test("PlanetBody.setup deux fois : recrée proprement (pas d'enfants en double)", () => {
  const body = new PlanetBody();
  body.setup(0, materiaFactice());
  body.setup(0, materiaFactice());
  assert.equal(body.children.length, 2);
  assert.equal(body.getTerrain()?.children.length, 1);
  assert.equal(body.getTerrain()?.children[0].name, "planet-0");
});

test("PlanetBody.isGroundMeshed : faux avant montage, faux sans setup", () => {
  const body = new PlanetBody();
  assert.equal(body.isGroundMeshed(new THREE.Vector3(0, 0, Cfg.Planet.RADIUS)), false);
  body.setup(0, materiaFactice());
  assert.equal(body.isGroundMeshed(new THREE.Vector3(0, 0, Cfg.Planet.RADIUS)), false);
});
import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { WorldEnv } from "../../src/world/world_env.js";
import { SunLight } from "../../src/world/sun.js";
import { Stars } from "../../src/world/stars.js";
import { Cfg } from "../../src/core/cfg.js";

// Valeurs attendues : exemples chiffrés du ticket T-0013 (référence S1 § 1, 10, 11.2).

const HOLE_DIRECTION = Cfg.DeepSky.HOLE_DIR.clone().normalize();

/** Angle (rad) entre une position sphérique et la direction du trou noir. @param {THREE.Vector3} p */
function angleToHole(p) {
  return Math.acos(THREE.MathUtils.clamp(p.clone().normalize().dot(HOLE_DIRECTION), -1, 1));
}

test("directionForPhase(0) = (1, 0, 0)", () => {
  const direction = SunLight.directionForPhase(0);
  assert.ok(direction.distanceTo(new THREE.Vector3(1, 0, 0)) < 1e-9);
});

test("directionForPhase(0,25) ≈ (0, sin 20°, cos 20°) et module 1", () => {
  const direction = SunLight.directionForPhase(0.25);
  const inclination = Cfg.Sun.INCLINATION;
  assert.ok(Math.abs(Math.sin(inclination) - 0.342) < 1e-3);
  assert.ok(Math.abs(Math.cos(inclination) - 0.94) < 1e-3);
  assert.ok(direction.distanceTo(new THREE.Vector3(0, Math.sin(inclination), Math.cos(inclination))) < 1e-9);
  assert.ok(Math.abs(direction.length() - 1) < 1e-9);
});

test("setPhase(1,25) → phase 0,25 ; position = 50000 × direction ; target enfant à l'origine", () => {
  const light = new SunLight();
  light.setPhase(1.25);
  assert.ok(Math.abs(light.phase - 0.25) < 1e-9);
  const expected = SunLight.directionForPhase(0.25).multiplyScalar(Cfg.Sun.DISTANCE);
  assert.ok(light.position.distanceTo(expected) < 1e-6);
  assert.equal(light.target.parent, light);
  assert.ok(light.target.position.length() < 1e-9);
});

test("Stars.build(5000, 1) : starCount < 5000, rayon 40000 ± 1, aucun cône 0,4 rad", () => {
  const stars = new Stars();
  stars.build(Cfg.StarField.COUNT, Cfg.StarField.SEED);
  assert.ok(stars.starCount() < Cfg.StarField.COUNT);
  const position = stars.geometry.getAttribute("position");
  assert.equal(position.count, stars.starCount());
  const point = new THREE.Vector3();
  for (let index = 0; index < position.count; index += 1) {
    point.fromBufferAttribute(position, index);
    assert.ok(Math.abs(point.length() - Cfg.StarField.RADIUS) < 1);
    assert.ok(angleToHole(point) >= Cfg.DeepSky.HOLE_VOID);
  }
});

test("Stars : même graine → mêmes positions ; graine autre → au moins une différence", () => {
  const first = new Stars();
  first.build(500, 1);
  const firstCopy = first.geometry.getAttribute("position").array.slice();
  first.build(500, 1);
  assert.deepEqual(first.geometry.getAttribute("position").array, firstCopy);
  const other = new Stars();
  other.build(500, 2);
  const otherArray = other.geometry.getAttribute("position").array;
  assert.ok(firstCopy.some((value, index) => Math.abs(value - otherArray[index]) > 1e-9));
});

test("setOpacity(0) → visible false ; setOpacity(0,5) → opacity 0,5 et visible true", () => {
  const stars = new Stars();
  stars.build(10, 1);
  stars.setOpacity(0);
  assert.equal(stars.visible, false);
  stars.setOpacity(0.5);
  assert.equal(stars.visible, true);
  assert.ok(Math.abs(/** @type {THREE.PointsMaterial} */ (stars.material).opacity - 0.5) < 1e-9);
});

test("follow(cameraPos) : le centre de la sphère suit la caméra", () => {
  const stars = new Stars();
  stars.build(10, 1);
  stars.follow(new THREE.Vector3(100, -50, 25));
  assert.ok(stars.position.distanceTo(new THREE.Vector3(100, -50, 25)) < 1e-9);
});

test("WorldEnv.setup : ACESFilmic, fond noir, AmbientLight 0,15 (faux renderer)", () => {
  const scene = new THREE.Scene();
  const fakeRenderer = { toneMapping: 0 };
  new WorldEnv().setup(/** @type {never} */ (fakeRenderer), scene);
  assert.equal(fakeRenderer.toneMapping, THREE.ACESFilmicToneMapping);
  const background = /** @type {THREE.Color} */ (scene.background);
  assert.equal(background.getHex(), 0x000000);
  const ambient = scene.children.find((child) => child.name === "Ambient");
  assert.ok(ambient instanceof THREE.AmbientLight);
  assert.ok(Math.abs(ambient.intensity - Cfg.Sun.AMBIENT) < 1e-9);
  assert.ok(Math.abs(Cfg.Sun.AMBIENT - 0.15) < 1e-9);
});
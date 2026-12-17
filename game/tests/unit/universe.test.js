// Tests de Universe.fillEnv (ticket T-0025, Comportement § 3) : gravité g0 × (R/r)² vers le centre
// (« Terra 9 à la surface », RADIUS 1000, SOI_RADIUS 3000, altitude = distance − RADIUS), planète la plus
// proche ≤ SOI, espace au-delà. Valeurs attendues dérivées du CONTRAT et de Cfg, jamais du code testé.

import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { Cfg } from "../../src/core/cfg.js";
import { FlightEnv } from "../../src/core/types/flight_env.js";
import { FlightSim } from "../../src/sim/flight_sim.js";
import { SunLight } from "../../src/world/sun.js";
import { Universe } from "../../src/world/universe.js";

const RADIUS = Cfg.Planet.RADIUS; // 1000
const SOI = Cfg.Planet.SOI_RADIUS; // 3000
const G0 = Cfg.Planet.PLANETS[0].g0; // Terra : 9 m/s² à la surface

/**
 * Univers construit sur un soleil réel en phase de départ (seule la direction est lue par build()).
 * @returns {Universe}
 */
function builtUniverse() {
  const sun = new SunLight();
  sun.setPhase(Cfg.Base.START_SUN_PHASE);
  const universe = new Universe();
  universe.build(sun);
  return universe;
}

/**
 * Remplit out pour une position donnée.
 * @param {Universe} universe univers construit
 * @param {THREE.Vector3} position position monde
 * @returns {FlightEnv} environnement rempli (neuf)
 */
function envAt(universe, position) {
  const out = new FlightEnv();
  universe.fillEnv(position, out);
  return out;
}

test("gravité à la surface (r = RADIUS) : 9 m/s² vers le centre", () => {
  const universe = builtUniverse();
  const out = envAt(universe, new THREE.Vector3(RADIUS, 0, 0));
  assert.equal(out.planet, 0);
  assert.ok(Math.abs(out.gravity.length() - G0) < 1e-6);
  assert.ok(out.gravity.x < 0, "direction opposée au rayon (vers le centre)");
  assert.ok(Math.abs(out.gravity.y) < 1e-6);
  assert.ok(Math.abs(out.gravity.z) < 1e-6);
});

test("gravité en (R/r)² : à r = 3000, 9 × (1000/3000)² = 1", () => {
  const universe = builtUniverse();
  const out = envAt(universe, new THREE.Vector3(0, SOI, 0)); // altitude 2000, r = 3000
  assert.equal(out.planet, 0); // distance = SOI : encore dans la sphère d'influence
  const expected = G0 * (RADIUS * RADIUS) / (SOI * SOI); // 9 × (1000/3000)² = 1
  assert.ok(Math.abs(out.gravity.length() - expected) < 1e-6);
});

test("direction de la gravité opposée au rayon (position oblique)", () => {
  const universe = builtUniverse();
  const position = new THREE.Vector3(600, 800, 0); // |position| = 1000 = RADIUS
  const out = envAt(universe, position);
  assert.ok(Math.abs(out.gravity.length() - G0) < 1e-6);
  // Vecteur unitaire vers le centre : −(0.6, 0.8, 0).
  assert.ok(Math.abs(out.gravity.x + G0 * 0.6) < 1e-6);
  assert.ok(Math.abs(out.gravity.y + G0 * 0.8) < 1e-6);
  assert.ok(Math.abs(out.gravity.z) < 1e-6);
});

test("altitude = distance au centre − RADIUS ; densité d'air = FlightSim.airDensity", () => {
  const universe = builtUniverse();
  const distance = RADIUS + 150;
  const out = envAt(universe, new THREE.Vector3(distance, 0, 0));
  assert.ok(Math.abs(out.altitude - 150) < 1e-6);
  assert.ok(Math.abs(out.airDensity - FlightSim.airDensity(150)) < 1e-9);
});

test("distance ≤ SOI : planet = 0 ; au-delà : planet = −1, gravité nulle", () => {
  const universe = builtUniverse();
  const inside = envAt(universe, new THREE.Vector3(0, SOI, 0));
  assert.equal(inside.planet, 0);
  const outside = envAt(universe, new THREE.Vector3(0, SOI + 1, 0));
  assert.equal(outside.planet, -1);
  assert.equal(outside.gravity.x, 0);
  assert.equal(outside.gravity.y, 0);
  assert.equal(outside.gravity.z, 0);
});

test("cas limites : distance 0 (centre) → gravité nulle ; hors SOI → altitude Infinity, gaz nul", () => {
  const universe = builtUniverse();
  const atCenter = envAt(universe, new THREE.Vector3(0, 0, 0));
  assert.equal(atCenter.gravity.x, 0);
  assert.equal(atCenter.gravity.y, 0);
  assert.equal(atCenter.gravity.z, 0);
  const inSpace = envAt(universe, new THREE.Vector3(0, SOI + 100, 0));
  assert.equal(inSpace.altitude, Infinity);
  assert.equal(inSpace.gasDensity, 0);
  assert.equal(inSpace.planet, -1);
});
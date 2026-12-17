import assert from "node:assert/strict";
import { test } from "node:test";
import { FlightSim } from "../../src/sim/flight_sim.js";
import { FlightParams } from "../../src/core/types/flight_params.js";
import { Cfg } from "../../src/core/cfg.js";

/** Valeurs du ticket T-0016 (S2 § 2, V-04 à V-06). */

test("playerParams : niveau 2 → thrustMain = 60 × 1,4 = 84", () => {
  const params = FlightSim.playerParams(2);
  assert.ok(Math.abs(params.thrustMain - 84) < 1e-9);
});

test("playerParams : niveau −1 borné à 0 → thrustMain = 60", () => {
  const params = FlightSim.playerParams(-1);
  assert.ok(Math.abs(params.thrustMain - Cfg.Ship.THRUST_MAIN) < 1e-9);
  assert.ok(Math.abs(params.thrustMain - 60) < 1e-9);
});

test("playerParams : niveau 9 borné à 3 → multiplicateur du niveau 3", () => {
  const params = FlightSim.playerParams(9);
  const expected = Cfg.Ship.THRUST_MAIN * Cfg.Upgrades.TRACKS.engine.values[3];
  assert.ok(Math.abs(params.thrustMain - expected) < 1e-9);
});

test("playerParams : les 5 champs (*) multipliés, les autres inchangés", () => {
  const params = FlightSim.playerParams(1);
  const multiplier = Cfg.Upgrades.TRACKS.engine.values[1];
  const defaults = new FlightParams();
  assert.ok(Math.abs(params.thrustVertical - defaults.thrustVertical * multiplier) < 1e-9);
  assert.ok(Math.abs(params.thrustLateral - defaults.thrustLateral * multiplier) < 1e-9);
  assert.ok(Math.abs(params.maxSpeedAtmo - defaults.maxSpeedAtmo * multiplier) < 1e-9);
  assert.ok(Math.abs(params.maxSpeedSpace - defaults.maxSpeedSpace * multiplier) < 1e-9);
  assert.equal(params.dragAtmo, defaults.dragAtmo);
  assert.equal(params.dragSpace, defaults.dragSpace);
  assert.equal(params.pitchRate, defaults.pitchRate);
  assert.equal(params.yawRate, defaults.yawRate);
  assert.equal(params.rollRate, defaults.rollRate);
  assert.equal(params.boostMultiplier, defaults.boostMultiplier);
});

test("airDensity : altitude négative → 1", () => {
  assert.equal(FlightSim.airDensity(-10), 1);
  assert.equal(FlightSim.airDensity(0), 1);
});

test("airDensity : 160 m → exp(−1) ≈ 0,3679", () => {
  assert.ok(Math.abs(FlightSim.airDensity(160) - Math.exp(-1)) < 1e-4);
  assert.ok(Math.abs(FlightSim.airDensity(160) - 0.3679) < 1e-4);
});

test("airDensity : plafond 600 m → exp(−3,75) ≈ 0,0235 ; au-delà → 0", () => {
  assert.ok(Math.abs(FlightSim.airDensity(600) - Math.exp(-3.75)) < 1e-4);
  assert.ok(Math.abs(FlightSim.airDensity(600) - 0.0235) < 1e-4);
  assert.equal(FlightSim.airDensity(601), 0);
});

test("maxSpeed : densité pleine (1) dans l'air → 80 m/s, sans turbo", () => {
  const params = new FlightParams();
  assert.ok(Math.abs(FlightSim.maxSpeed(params, 1, false) - 80) < 1e-6);
  assert.ok(Math.abs(FlightSim.maxSpeed(params, 0.25, false) - 80) < 1e-6);
});

test("maxSpeed : densité 0 dans le vide → 350 m/s (× 4 en turbo → 1400)", () => {
  const params = new FlightParams();
  assert.ok(Math.abs(FlightSim.maxSpeed(params, 0, false) - 350) < 1e-6);
  assert.ok(Math.abs(FlightSim.maxSpeed(params, 0, true) - 1400) < 1e-6);
});

test("maxSpeed : demi-densité → interpolation espace/atmo", () => {
  const params = new FlightParams();
  const blend = Math.min(1, 0.125 / Cfg.Ship.ATMO_FULL_DENSITY);
  const expected = 350 + (80 - 350) * blend;
  assert.ok(Math.abs(FlightSim.maxSpeed(params, 0.125, false) - expected) < 1e-6);
});
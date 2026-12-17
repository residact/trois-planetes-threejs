// Tests de l'assistance de vol, parties preFlightAssist et postFlightAssist (T-0048, spec S2-vol-physique § 7).
// Scission de assist.test.js (T-0054) : freinage et cas limites dans assist_brake.test.js. Valeurs : celles du ticket.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { postFlightAssist, preFlightAssist } from "../../src/sim/assist.js";
import { ReliefRawSim } from "../../src/sim/relief_raw_sim.js";
import { ShipState } from "../../src/core/types/ship_state.js";
import { ShipControls } from "../../src/core/types/ship_controls.js";
import { FlightEnv } from "../../src/core/types/flight_env.js";

/** Environnement standard : Terra (index 0, centre à l'origine), gravité 9 m/s² vers le bas, air dense. */
function makeEnv() {
  const env = new FlightEnv();
  env.planet = 0;
  env.gravity.set(0, -9, 0);
  env.airDensity = 1;
  return env;
}

/** Mémoire d'assistance : verticale locale par défaut (0, 1, 0), pas en décollage. */
function makeMem() {
  return { prevUp: new THREE.Vector3(0, 1, 0), takingOff: false };
}

/** Demande de nacelles initiale. */
function makeDemand() {
  return { forward: 0, up: 0, roll: 0, main: 0 };
}

/**
 * Composantes d'un vecteur, pour deepEqual.
 * @param {THREE.Vector3} vector
 * @returns {number[]}
 */
function components(vector) {
  return [vector.x, vector.y, vector.z];
}

test("preFlightAssist : copie champ par champ des commandes, missile exclu", () => {
  const controls = new ShipControls();
  Object.assign(controls, {
    thrust: 0.5, strafe: -1, lift: 0.2, pitch: 0.3, yaw: -0.4, roll: 0.6,
    boost: true, fire: true, missile: true, interact: true,
  });
  const out = new ShipControls();
  const mem = makeMem();
  const env = new FlightEnv();
  env.planet = -1;
  preFlightAssist(new ShipState(), controls, env, 0, mem, out);
  assert.deepEqual(
    [out.thrust, out.strafe, out.lift, out.pitch, out.yaw, out.roll],
    [0.5, -1, 0.2, 0.3, -0.4, 0.6],
  );
  assert.deepEqual([out.boost, out.fire, out.interact], [true, true, true]);
  assert.equal(out.missile, false);
  assert.equal(mem.takingOff, false);
});

test("planet null : out = copie, takingOff false, thrust non écrasé même posé", () => {
  const state = new ShipState();
  state.landed = true;
  const controls = new ShipControls();
  controls.thrust = 1;
  const env = new FlightEnv();
  env.planet = -1;
  const mem = makeMem();
  const out = new ShipControls();
  preFlightAssist(state, controls, env, 0, mem, out);
  assert.equal(out.thrust, 1);
  assert.equal(mem.takingOff, false);
});

test("FA OFF : takingOff false, pas d'échelle du thrust", () => {
  const state = new ShipState();
  state.landed = true;
  state.flightAssist = false;
  const controls = new ShipControls();
  controls.thrust = 1;
  const mem = makeMem();
  const out = new ShipControls();
  preFlightAssist(state, controls, makeEnv(), 0, mem, out);
  assert.equal(out.thrust, 1);
  assert.equal(mem.takingOff, false);
});

test("décollage assisté : thrust × 0,15 tant que altitude < 6, pleine dès 6 m", () => {
  const state = new ShipState();
  state.landed = true;
  const controls = new ShipControls();
  controls.thrust = 1;
  const env = makeEnv();
  const mem = makeMem();
  const out = new ShipControls();
  preFlightAssist(state, controls, env, 2, mem, out);
  assert.equal(mem.takingOff, true);
  assert.ok(Math.abs(out.thrust - 0.15) < 1e-9);
  preFlightAssist(state, controls, env, 6, mem, out);
  assert.equal(mem.takingOff, false);
  assert.ok(Math.abs(out.thrust - 1) < 1e-9);
});

test("poussée négative inchangée (posée ou en décollage)", () => {
  const state = new ShipState();
  state.landed = true;
  const controls = new ShipControls();
  controls.thrust = -1;
  const env = makeEnv();
  const mem = makeMem();
  const out = new ShipControls();
  preFlightAssist(state, controls, env, 2, mem, out);
  assert.equal(out.thrust, -1);
  assert.equal(mem.takingOff, false);
  mem.takingOff = true;
  controls.thrust = -0.5;
  preFlightAssist(state, controls, env, 2, mem, out);
  assert.equal(out.thrust, -0.5);
  assert.equal(mem.takingOff, true);
});

test("garde au sol : cible 10 m/s à altitude 2, thrust 1, relief nul", (t) => {
  t.mock.method(ReliefRawSim, "heightAt", () => 0);
  const state = new ShipState();
  state.position.set(0, 1002, 0);
  const controls = new ShipControls();
  controls.thrust = 1;
  const demand = makeDemand();
  postFlightAssist(state, controls, makeEnv(), 2, makeMem(), 1 / 60, demand);
  assert.ok(Math.abs(state.velocity.x) < 1e-9);
  assert.ok(Math.abs(state.velocity.y - 10) < 1e-9);
  assert.ok(Math.abs(state.velocity.z) < 1e-9);
  // Garde au sol poussée → climb = 1 → up saturé à 1, forward = thrust.
  assert.equal(demand.up, 1);
  assert.equal(demand.forward, 1);
  assert.equal(demand.main, 1);
});

test("limiteur de descente : vr min −27,375 à altitude 20 (vr −50 → +22,625)", () => {
  const state = new ShipState();
  state.position.set(0, 1020, 0);
  state.velocity.set(0, -50, 0);
  postFlightAssist(state, new ShipControls(), makeEnv(), 20, makeMem(), 1 / 60, makeDemand());
  assert.ok(Math.abs(state.velocity.y - (-27.375)) < 1e-9);
});

test("limiteur de descente : inactive au-dessus du minimum (vr −2 > −4)", () => {
  const state = new ShipState();
  state.position.set(0, 1002, 0);
  state.velocity.set(0, -2, 0);
  postFlightAssist(state, new ShipControls(), makeEnv(), 2, makeMem(), 1 / 60, makeDemand());
  assert.ok(Math.abs(state.velocity.y - (-2)) < 1e-9);
});

test("demande posé : tout à 0", () => {
  const state = new ShipState();
  state.landed = true;
  state.position.set(0, 1001.75, 0);
  const controls = new ShipControls();
  controls.thrust = 1;
  controls.lift = 1;
  controls.roll = 0.5;
  const demand = makeDemand();
  postFlightAssist(state, controls, makeEnv(), 1.75, makeMem(), 1 / 60, demand);
  assert.deepEqual([demand.forward, demand.up, demand.roll, demand.main], [0, 0, 0, 0]);
});

test("demande stationnaire : up ≈ 9 / 25 = 0,36", () => {
  const state = new ShipState();
  state.position.set(0, 1050, 0);
  const demand = makeDemand();
  postFlightAssist(state, new ShipControls(), makeEnv(), 50, makeMem(), 1 / 60, demand);
  assert.ok(Math.abs(demand.up - 0.36) < 1e-9);
  assert.deepEqual([demand.forward, demand.main], [0, 0]);
});

test("décollage : up saturé à 1, forward = thrust × 0,15", (t) => {
  t.mock.method(ReliefRawSim, "heightAt", () => 0);
  const state = new ShipState();
  state.position.set(0, 1050, 0);
  const controls = new ShipControls();
  controls.thrust = 1;
  controls.lift = 1;
  const mem = makeMem();
  mem.takingOff = true;
  const demand = makeDemand();
  postFlightAssist(state, controls, makeEnv(), 50, mem, 1 / 60, demand);
  assert.equal(demand.up, 1);
  assert.deepEqual([demand.forward, demand.main], [0.15, 0.15]);
});

test("FA OFF : demande brute (forward = thrust, up = lift, main = max(0, thrust))", () => {
  const state = new ShipState();
  state.flightAssist = false;
  state.position.set(0, 1050, 0);
  const controls = new ShipControls();
  controls.thrust = 0.7;
  controls.lift = 0.2;
  const demand = makeDemand();
  postFlightAssist(state, controls, makeEnv(), 50, makeMem(), 1 / 60, demand);
  assert.deepEqual([demand.forward, demand.up, demand.main], [0.7, 0.2, 0.7]);
});

test("postFlightAssist planet null : état inchangé, demande brute", () => {
  const state = new ShipState();
  state.position.set(10, 20, 30);
  state.velocity.set(5, 0, 0);
  state.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.7);
  const controls = new ShipControls();
  controls.thrust = 0.5;
  controls.lift = 0.2;
  const env = new FlightEnv();
  env.planet = -1;
  const demand = makeDemand();
  postFlightAssist(state, controls, env, Infinity, makeMem(), 1 / 60, demand);
  assert.deepEqual([demand.forward, demand.up, demand.main], [0.5, 0.2, 0.5]);
  assert.deepEqual(components(state.velocity), [5, 0, 0]);
  assert.ok(Math.abs(state.quaternion.w - Math.cos(0.35)) < 1e-9);
});

test("vide : quaternion et vitesse inchangés (inertie pure, correctif T-186)", () => {
  const state = new ShipState();
  state.position.set(0, 1100, 0);
  state.velocity.set(10, 0, 0);
  state.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.5);
  const env = makeEnv();
  env.airDensity = 0;
  const mem = makeMem();
  mem.prevUp.set(1, 0, 0); // ≠ verticale locale (0, 1, 0) : sans suivi, rien ne tourne.
  const before = [state.quaternion.x, state.quaternion.y, state.quaternion.z, state.quaternion.w];
  postFlightAssist(state, new ShipControls(), env, 100, mem, 1 / 60, makeDemand());
  assert.deepEqual(components(state.velocity), [10, 0, 0]);
  assert.deepEqual([state.quaternion.x, state.quaternion.y, state.quaternion.z, state.quaternion.w], before);
});

test("suivi d'horizon atmosphère : q et v tournés de la rotation prevUp → dir", () => {
  const half = Math.SQRT1_2;
  const state = new ShipState();
  state.position.set(1002 * half, 1002 * half, 0); // dir = (half, half, 0)
  state.velocity.set(10, 0, 0);
  postFlightAssist(state, new ShipControls(), makeEnv(), 400, makeMem(), 1 / 60, makeDemand());
  // T : rotation de (0,1,0) vers (half, half, 0) = −45° autour de Z ; v = (10,0,0) → (7,071, −7,071, 0).
  assert.ok(Math.abs(state.velocity.x - 10 * half) < 1e-6);
  assert.ok(Math.abs(state.velocity.y - (-10 * half)) < 1e-6);
  assert.ok(Math.abs(state.velocity.z) < 1e-6);
  assert.ok(Math.abs(state.velocity.length() - 10) < 1e-6);
  // L'attitude suit : rotation de 45° autour de −Z → z < 0, quaternion normalisé.
  assert.ok(state.quaternion.z < -0.3);
  assert.ok(Math.abs(state.quaternion.length() - 1) < 1e-9);
});


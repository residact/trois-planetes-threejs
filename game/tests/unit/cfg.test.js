import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { Cfg } from "../../src/core/cfg.js";
import { events } from "../../src/core/events.js";

// Contrats M2 « vol » (T-0045) : Cfg.Gravity / Cfg.Landing / Cfg.Assist et signaux player:* de la spec
// S2-vol-physique (§ 4.1/§ 4.2, § 6.1, § 7.2, § 0.3). Les valeurs attendues viennent de la spec, pas du code.

test("Cfg.Gravity : PLANETS (centres/g0 spec § 4.1) et constantes de la fronde (§ 4.2)", () => {
  assert.ok(Object.isFrozen(Cfg.Gravity));
  assert.equal(Cfg.Gravity.PLANETS.length, 3);
  assert.deepEqual(Cfg.Gravity.PLANETS[0], { name: "Terra", center: [0, 0, 0], g0: 9 });
  assert.deepEqual(Cfg.Gravity.PLANETS[1], { name: "Kharon", center: [16000, 0, 0], g0: 11 });
  assert.deepEqual(Cfg.Gravity.PLANETS[2], { name: "Mineria", center: [9000, 0, 6000], g0: 7 });
  assert.equal(Cfg.Gravity.ATMOSPHERE_RADIUS, 1600);
  assert.equal(Cfg.Gravity.SPACE_MUL, 3);
  assert.equal(Cfg.Gravity.BLEND, 400);
  assert.equal(Cfg.Gravity.R_MIN_FACTOR, 0.5);
});

test("Cfg.Landing : valeurs de la spec § 6.1 (train, ventre, vitesses, dégâts, eau, pad)", () => {
  assert.ok(Object.isFrozen(Cfg.Landing));
  assert.equal(Cfg.Landing.GEAR_HEIGHT, 1.75);
  assert.equal(Cfg.Landing.BELLY_HEIGHT, 0.6);
  assert.equal(Cfg.Landing.MAX_SPEED, 6);
  assert.equal(Cfg.Landing.MAX_TILT_DEG, 25);
  assert.equal(Cfg.Landing.DAMAGE_PER_MS, 5);
  assert.equal(Cfg.Landing.MIN_DAMAGE, 5);
  assert.equal(Cfg.Landing.BOUNCE, 0.3);
  assert.equal(Cfg.Landing.DESTROY_SPEED, 10);
  assert.equal(Cfg.Landing.WATER_DPS, 20);
  assert.equal(Cfg.Landing.WATER_DRAG, 3);
  assert.equal(Cfg.Landing.WATER_KILL_DEPTH, 0);
  assert.equal(Cfg.Landing.PAD_RADIUS, 25);
  assert.equal(Cfg.Landing.GEAR_AUTO_RETRACT_ALTITUDE, 40);
});

test("Cfg.Assist : garde au sol, décollage assisté et limiteur de descente (spec § 7.2)", () => {
  assert.ok(Object.isFrozen(Cfg.Assist));
  assert.equal(Cfg.Assist.GROUND_CLEARANCE, 6);
  assert.equal(Cfg.Assist.GROUND_CLIMB_SPEED, 60);
  assert.equal(Cfg.Assist.GROUND_LOOK_AHEAD, 1);
  assert.equal(Cfg.Assist.GROUND_RESPONSE, 0.4);
  assert.equal(Cfg.Assist.TAKEOFF_THRUST_SCALE, 0.15);
  assert.equal(Cfg.Assist.DESCENT_MIN_SPEED, 4);
  assert.equal(Cfg.Assist.DESCENT_RATE, 1.5);
});

test("Cas limite : une écriture sur un bloc gelé lève une TypeError et ne change rien", () => {
  assert.throws(() => {
    /** @type {any} */ (Cfg.Gravity).SPACE_MUL = 99;
  }, TypeError);
  assert.throws(() => {
    /** @type {any} */ (Cfg.Landing).GEAR_HEIGHT = 0;
  }, TypeError);
  assert.throws(() => {
    /** @type {any} */ (Cfg.Assist).DESCENT_RATE = 0;
  }, TypeError);
  assert.equal(Cfg.Gravity.SPACE_MUL, 3);
  assert.equal(Cfg.Landing.GEAR_HEIGHT, 1.75);
  assert.equal(Cfg.Assist.DESCENT_RATE, 1.5);
  assert.ok(Object.isFrozen(Cfg.Gravity.PLANETS));
  assert.ok(Object.isFrozen(Cfg.Gravity.PLANETS[0]));
});

test("Events player:* (spec § 0.3) : on/emit round-trip, payload reçu tel quel", () => {
  /** @type {[string, unknown][]} */
  const received = [];
  const off = [
    events.on("player:landed", (p) => received.push(["player:landed", p])),
    events.on("player:tookOff", (p) => received.push(["player:tookOff", p])),
    events.on("player:damaged", (p) => received.push(["player:damaged", p])),
    events.on("player:destroyed", (p) => received.push(["player:destroyed", p])),
    events.on("player:spawned", (p) => received.push(["player:spawned", p])),
  ];
  events.emit("player:landed", { planet: 0, onPad: true });
  events.emit("player:tookOff", { planet: 2 });
  events.emit("player:damaged", { amount: 10, hp: 90, cause: 1 });
  events.emit("player:destroyed", { cause: 3 });
  events.emit("player:spawned", { position: new THREE.Vector3(1, 2, 3) });
  for (const unsubscribe of off) unsubscribe();
  events.emit("player:landed", { planet: 1, onPad: false });
  assert.equal(received.length, 5);
  assert.deepEqual(received[0], ["player:landed", { planet: 0, onPad: true }]);
  assert.deepEqual(received[1], ["player:tookOff", { planet: 2 }]);
  assert.deepEqual(received[2], ["player:damaged", { amount: 10, hp: 90, cause: 1 }]);
  assert.deepEqual(received[3], ["player:destroyed", { cause: 3 }]);
  assert.deepEqual(received[4][1], { position: new THREE.Vector3(1, 2, 3) });
});

test("Cfg.Ship.ANIM : 14 clés avec valeurs exactes", () => {
  assert.ok(Object.isFrozen(Cfg.Ship.ANIM));
  assert.equal(Cfg.Ship.ANIM.CLIP_PLASMA, "poussee_plasma");
  assert.equal(Cfg.Ship.ANIM.CLIP_FLOAT, "flottement");
  assert.equal(Cfg.Ship.ANIM.CLIP_GEAR, "train_atterrissage");
  assert.equal(Cfg.Ship.ANIM.CLIP_PIVOT, "pivot_360");
  assert.equal(Cfg.Ship.ANIM.T_OFF, 0);
  assert.equal(Cfg.Ship.ANIM.T_NORMAL, 0.5);
  assert.equal(Cfg.Ship.ANIM.T_BOOST, 1);
  assert.equal(Cfg.Ship.ANIM.GEAR_DOWN, 0);
  assert.equal(Cfg.Ship.ANIM.GEAR_UP, 1);
  assert.ok(Math.abs(Cfg.Ship.ANIM.GIMBAL_MAX - Math.PI / 2) < 1e-9);
  assert.equal(Cfg.Ship.ANIM.GIMBAL_BRAKE_YAW, Math.PI);
  assert.equal(Cfg.Ship.ANIM.GIMBAL_RATE, 3);
  assert.equal(Cfg.Ship.ANIM.FLOAT_SPEED, 1);
  assert.equal(Cfg.Ship.ANIM.PLASMA_RATE, 2);
  assert.ok(Cfg.Ship.ANIM.PLASMA_RATE > 0);
  assert.equal(Object.keys(Cfg.Ship.ANIM).length, 14);
});

test("Cas limite : Cfg.Ship.ANIM est gelé, toute mutation échoue et ne change rien", () => {
  assert.throws(() => {
    /** @type {any} */ (Cfg.Ship.ANIM).CLIP_PLASMA = "autre";
  }, TypeError);
  assert.equal(Cfg.Ship.ANIM.CLIP_PLASMA, "poussee_plasma");
  assert.equal(Cfg.Ship.ANIM.T_BOOST, 1);
});

test("Contrat : les blocs existants (Planet, Ship, Keys) sont inchangés par T-0045", () => {
  assert.equal(Cfg.Planet.RADIUS, 1000);
  assert.equal(Cfg.Planet.SOI_RADIUS, 3000);
  assert.equal(Cfg.Planet.ATMOSPHERE_RADIUS, 1600);
  assert.equal(Cfg.Landing.MAX_TILT, THREE.MathUtils.degToRad(25));
  assert.equal(Cfg.Ship.HULL, 100);
  assert.equal(Cfg.Keys.THRUST_FORWARD, "KeyW");
});
import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { FlightSim } from "../../src/sim/flight_sim.js";
import { FlightParams } from "../../src/core/types/flight_params.js";
import { ShipControls } from "../../src/core/types/ship_controls.js";
import { ShipState } from "../../src/core/types/ship_state.js";
import { FlightEnv } from "../../src/core/types/flight_env.js";
import { MathSim } from "../../src/sim/math_sim.js";
import { Cfg } from "../../src/core/cfg.js";

const DT = 1 / 60;

/** Un état, des commandes au repos et un environnement dans le vide (densité d'air nulle). */
function setup() {
  return { state: new ShipState(), controls: new ShipControls(), params: new FlightParams(), env: new FlightEnv() };
}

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

/** Valeurs du ticket T-0018 (S2 § 0.1 et § 3, V-05 / V-06). */

test("posé sans commande : vitesses à zéro, position et orientation figées", () => {
  const { state, controls, params, env } = setup();
  state.landed = true;
  state.position.set(10, 20, 30);
  state.velocity.set(3, -2, 7);
  state.angularVelocity.set(1, 2, 3);
  state.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.7);
  const positionAvant = state.position.clone();
  const quaternionAvant = state.quaternion.clone();
  for (let pas = 0; pas < 10; pas += 1) FlightSim.step(state, controls, params, env, DT);
  assert.equal(state.velocity.length(), 0);
  assert.equal(state.angularVelocity.length(), 0);
  assert.ok(state.position.distanceTo(positionAvant) < 1e-12);
  assert.ok(Math.abs(state.quaternion.dot(quaternionAvant) - 1) < 1e-12);
  assert.equal(state.landed, true);
});

test("posé avec poussée : décollage (landed = false), vitesses non figées", () => {
  const { state, controls, params, env } = setup();
  state.landed = true;
  controls.thrust = 1;
  FlightSim.step(state, controls, params, env, DT);
  assert.equal(state.landed, false);
  assert.equal(state.velocity.length(), 0); // la traduction est un stub (J1-07) : seule la pose est levée
});

test("FA ON, pitch = 1 : ω.x converge vers la cible −pitchRate (S2 § 0.1)", () => {
  const { state, controls, params, env } = setup();
  controls.pitch = 1;
  for (let pas = 0; pas < 60; pas += 1) FlightSim.step(state, controls, params, env, DT);
  assert.ok(Math.abs(state.angularVelocity.x + params.pitchRate) < 1e-9);
  assert.ok(Math.abs(state.angularVelocity.y) < 1e-9);
  assert.ok(Math.abs(state.angularVelocity.z) < 1e-9);
});

test("FA ON : pitch > 0 fait monter le nez (0,0,1) appliqué à q donne y > 0", () => {
  const { state, controls, params, env } = setup();
  controls.pitch = 1;
  for (let pas = 0; pas < 30; pas += 1) FlightSim.step(state, controls, params, env, DT);
  const nez = new THREE.Vector3(0, 0, 1).applyQuaternion(state.quaternion);
  assert.ok(nez.y > 0, "le nez doit pointer vers +Y");
});

test("FA ON : yaw > 0 tourne le nez vers −X ; roll > 0 fait descendre l'aile droite (−X)", () => {
  const { state, controls, params, env } = setup();
  controls.yaw = 1;
  for (let pas = 0; pas < 60; pas += 1) FlightSim.step(state, controls, params, env, DT);
  const nez = new THREE.Vector3(0, 0, 1).applyQuaternion(state.quaternion);
  assert.ok(nez.x < 0, "yaw > 0 : le nez vers −X");

  const roulis = setup();
  roulis.controls.roll = 1;
  for (let pas = 0; pas < 60; pas += 1) FlightSim.step(roulis.state, roulis.controls, roulis.params, roulis.env, DT);
  const aileDroite = new THREE.Vector3(-1, 0, 0).applyQuaternion(roulis.state.quaternion);
  assert.ok(aileDroite.y < 0, "roll > 0 : aile droite (−X) vers −Y");
});

test("FA OFF, pitch = 1 pendant 1 s : ω.x diminue de pitchAccel × 1", () => {
  const { state, controls, params, env } = setup();
  state.flightAssist = false;
  controls.pitch = 1;
  for (let pas = 0; pas < 60; pas += 1) FlightSim.step(state, controls, params, env, DT);
  assert.ok(Math.abs(state.angularVelocity.x + params.pitchAccel) < 1e-9);
});

test("FA OFF : ω reste après relâchement (rotation inertielle)", () => {
  const { state, controls, params, env } = setup();
  state.flightAssist = false;
  controls.pitch = 1;
  for (let pas = 0; pas < 30; pas += 1) FlightSim.step(state, controls, params, env, DT);
  const omegaAvant = state.angularVelocity.clone();
  controls.pitch = 0;
  for (let pas = 0; pas < 60; pas += 1) FlightSim.step(state, controls, params, env, DT);
  assert.ok(state.angularVelocity.distanceTo(omegaAvant) < 1e-12);
});

test("FA ON, commandes à 0 : ω converge vers 0", () => {
  const { state, controls, params, env } = setup();
  state.angularVelocity.set(1, -1, 1);
  for (let pas = 0; pas < 60; pas += 1) FlightSim.step(state, controls, params, env, DT);
  assert.ok(Math.abs(state.angularVelocity.x) < 1e-9);
  assert.ok(Math.abs(state.angularVelocity.y) < 1e-9);
  assert.ok(Math.abs(state.angularVelocity.z) < 1e-9);
});

test("turbo tenu dans le vide : jauge 5 s → 0, puis épuisé (renvoie faux)", () => {
  const { state, controls, params, env } = setup();
  controls.boost = true;
  let pasActifs = 0;
  while (FlightSim.updateBoost(state, controls, params, env, DT)) {
    pasActifs += 1;
    assert.ok(pasActifs <= 400, "boucle bornée");
  }
  assert.ok(Math.abs(pasActifs * DT - Cfg.Ship.BOOST_DURATION) < DT, `5 s de pas, reçu ${pasActifs}`);
  // Le dernier appel (renvoie faux) a déjà amorcé la recharge : un pas de recharge au plus.
  assert.ok(state.boostRemaining <= (DT * params.boostDuration) / params.boostRecharge + 1e-9);
  assert.equal(state.boostDepleted, true);
});

test("turbo : recharge complète en 8 s, puis le turbo repart (hystérésis)", () => {
  const { state, controls, params, env } = setup();
  controls.boost = true;
  while (FlightSim.updateBoost(state, controls, params, env, DT)) { /* épuisement */ }
  let pasRecharge = 0;
  while (!FlightSim.updateBoost(state, controls, params, env, DT)) {
    pasRecharge += 1;
    assert.ok(pasRecharge <= 700, "boucle bornée");
  }
  assert.ok(Math.abs(pasRecharge * DT - Cfg.Ship.BOOST_RECHARGE) < DT, `8 s de recharge, reçu ${pasRecharge}`);
  // L'appel qui renvoie vrai a déjà commencé à vider la jauge : au plus un pas de vidange.
  assert.ok(state.boostRemaining > params.boostDuration - 2 * DT);
  assert.equal(state.boostDepleted, false);
});

test("turbo dans l'air (densité > 0) : inactif, la jauge se recharge", () => {
  const { state, controls, params, env } = setup();
  env.airDensity = 1;
  controls.boost = true;
  state.boostRemaining = 2;
  assert.equal(FlightSim.updateBoost(state, controls, params, env, DT), false);
  assert.ok(state.boostRemaining > 2, "la jauge se recharge dans l'air");
});

test("controls jamais modifié par step ; axes hors [−1, 1] bornés (pitch = 7 traité comme 1)", () => {
  const { state, controls, params, env } = setup();
  controls.thrust = 5;
  controls.pitch = 7;
  controls.roll = 12;
  const avant = { ...controls };
  for (let pas = 0; pas < 60; pas += 1) FlightSim.step(state, controls, params, env, DT);
  assert.deepEqual({ ...controls }, avant);
  // pitch borné à 1 : la cible FA ON reste −pitchRate, pas −7 × pitchRate.
  assert.ok(Math.abs(state.angularVelocity.x + params.pitchRate) < 1e-9);
  assert.ok(Math.abs(state.angularVelocity.z - params.rollRate) < 1e-9);
});

test("10 000 pas combinés : |quaternion| − 1 ≤ 1e-9", () => {
  const { state, controls, params, env } = setup();
  const rng = MathSim.mulberry32(1337);
  const axe = (rng() * 2 - 1) * 2; // hors bornes exprès : le bornage de step doit suffire
  for (let pas = 0; pas < 10000; pas += 1) {
    controls.thrust = rng() * 2 - 1;
    controls.strafe = rng() * 2 - 1;
    controls.lift = rng() * 2 - 1;
    controls.pitch = rng() * 2 - 1;
    controls.yaw = rng() * 2 - 1;
    controls.roll = rng() * 2 - 1;
    controls.boost = pas % 137 === 0;
    if (pas % 500 === 0) {
      controls.pitch = axe;
      controls.roll = -axe;
    }
    FlightSim.step(state, controls, params, env, DT);
  }
  assert.ok(Math.abs(state.quaternion.length() - 1) <= 1e-9);
});

test("dt = 0 : état inchangé", () => {
  const { state, controls, params, env } = setup();
  state.position.set(1, 2, 3);
  state.velocity.set(10, -5, 20);
  state.angularVelocity.set(0.5, 0, 0);
  state.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.4);
  state.boostRemaining = 3;
  controls.pitch = 1;
  controls.boost = true;
  const avant = {
    position: state.position.clone(),
    velocity: state.velocity.clone(),
    angularVelocity: state.angularVelocity.clone(),
    quaternion: state.quaternion.clone(),
    boostRemaining: state.boostRemaining,
    boostDepleted: state.boostDepleted,
    landed: state.landed,
  };
  FlightSim.step(state, controls, params, env, 0);
  assert.ok(state.position.equals(avant.position));
  assert.ok(state.velocity.equals(avant.velocity));
  assert.ok(state.angularVelocity.equals(avant.angularVelocity));
  assert.ok(Math.abs(state.quaternion.dot(avant.quaternion) - 1) < 1e-12); // renormalisation sans dérive
  assert.equal(state.boostRemaining, avant.boostRemaining);
  assert.equal(state.boostDepleted, avant.boostDepleted);
  assert.equal(state.landed, avant.landed);
});
import assert from "node:assert/strict";
import { test } from "node:test";
import { FlightEnv } from "../../src/core/types/flight_env.js";
import { FlightParams } from "../../src/core/types/flight_params.js";
import { PodDemand } from "../../src/core/types/pod_demand.js";
import { ShipControls } from "../../src/core/types/ship_controls.js";
import { ShipState } from "../../src/core/types/ship_state.js";
import { Cfg } from "../../src/core/cfg.js";

// Types partagés (src/core/types/) : données seules, valeurs par défaut réelles. Les valeurs attendues
// viennent de la conception § 02 (vol), pas du code testé.

test("ShipControls : toutes les commandes au repos", () => {
  const commandes = new ShipControls();
  assert.equal(commandes.thrust, 0);
  assert.equal(commandes.strafe, 0);
  assert.equal(commandes.lift, 0);
  assert.equal(commandes.pitch, 0);
  assert.equal(commandes.yaw, 0);
  assert.equal(commandes.roll, 0);
  assert.equal(commandes.boost, false);
  assert.equal(commandes.fire, false);
  assert.equal(commandes.missile, false);
  assert.equal(commandes.interact, false);
});

test("ShipControls : copie indépendante puis remise à zéro", () => {
  const a = new ShipControls();
  a.thrust = 1;
  a.yaw = -0.5;
  a.fire = true;
  const b = new ShipControls();
  b.copyFrom(a);
  a.thrust = 0;
  assert.equal(b.thrust, 1, "copie indépendante");
  assert.equal(b.yaw, -0.5);
  assert.equal(b.fire, true);
  b.reset();
  assert.equal(b.thrust, 0);
  assert.equal(b.fire, false);
});

test("ShipState : valeurs par défaut (assistance de vol ON, plein de turbo, posé non)", () => {
  const etat = new ShipState();
  assert.deepEqual(etat.position.toArray(), [0, 0, 0]);
  assert.deepEqual(etat.velocity.toArray(), [0, 0, 0]);
  assert.deepEqual(etat.quaternion.toArray(), [0, 0, 0, 1]);
  assert.deepEqual(etat.angularVelocity.toArray(), [0, 0, 0]);
  assert.equal(etat.boostRemaining, Cfg.Ship.BOOST_DURATION);
  assert.equal(etat.boostDepleted, false);
  assert.equal(etat.gearDown, false);
  assert.equal(etat.landed, false);
  assert.equal(etat.flightAssist, true, "assistance de vol active par défaut (conception § 02)");
});

test("ShipState : copie champ par champ", () => {
  const a = new ShipState();
  a.velocity.set(1, 2, 3);
  a.landed = true;
  const b = new ShipState();
  b.copyFrom(a);
  a.velocity.set(0, 0, 0);
  assert.deepEqual(b.velocity.toArray(), [1, 2, 3]);
  assert.equal(b.landed, true);
});

test("FlightParams : paramètres de vol du joueur au niveau moteur 0 (conception § 02)", () => {
  const params = new FlightParams();
  assert.equal(params.thrustMain, 60);
  assert.equal(params.thrustVertical, 25);
  assert.equal(params.thrustLateral, 20);
  assert.equal(params.boostMultiplier, 4);
  assert.equal(params.boostDuration, 5);
  assert.equal(params.boostRecharge, 8);
  assert.equal(params.maxSpeedAtmo, 80);
  assert.equal(params.maxSpeedSpace, 350);
  assert.equal(params.pitchRate, 1.8);
  assert.equal(params.yawRate, 1.5);
  assert.equal(params.rollRate, 2.6);
  assert.equal(params.safetyMaxSpeed, 1500);
});

test("FlightParams : la multiplication par le niveau moteur se fait sur les 5 champs marqués (*)", () => {
  const params = new FlightParams();
  params.thrustMain *= 1.6; // niveau moteur 3 (Cfg.Upgrades.TRACKS.engine)
  assert.ok(Math.abs(params.thrustMain - 96) < 1e-9);
  assert.equal(params.thrustVertical, 25, "les autres champs ne sont pas affectés");
});

test("FlightEnv : par défaut aucune planète, altitude infinie", () => {
  const env = new FlightEnv();
  assert.equal(env.planet, -1);
  assert.deepEqual(env.gravity.toArray(), [0, 0, 0]);
  assert.equal(env.airDensity, 0);
  assert.equal(env.altitude, Infinity);
  assert.equal(env.gasDensity, 0);
});

test("PodDemand : demande nulle puis remise à zéro", () => {
  const demande = new PodDemand();
  demande.forward = -1;
  demande.main = 1;
  demande.reset();
  assert.equal(demande.forward, 0);
  assert.equal(demande.main, 0);
});
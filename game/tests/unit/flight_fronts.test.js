// Tests de flight_fronts.js (T-0060, extrait de main.js) : bascule FA (un message par front montant, info puis
// warn, 1,5 s), fronts G/V/PAUSE lus AVANT poll() (pause gèle le pilotage), monde de relief (0/radiale hors
// planète). Logique pure : import DIRECT depuis src/flight_fronts.js, entrées via Actions.feed comme une touche.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { Actions } from "../../src/core/actions.js";
import { Cfg } from "../../src/core/cfg.js";
import { events } from "../../src/core/events.js";
import { FLIGHT_ASSIST, GEAR, PAUSE, buildBindings } from "../../src/core/input_setup.js";
import { Ids } from "../../src/core/ids.js";
import { ShipInput } from "../../src/core/ship_input.js";
import { Player } from "../../src/entities/player.js";
import { ReliefRawSim } from "../../src/sim/relief_raw_sim.js";
import {
  createReliefWorld, isPaused, readFlightFronts, setPaused, toggleFlightAssist,
} from "../../src/flight_fronts.js";

/** Un pilote frais (Actions + ShipInput) et un joueur en vol : le trio des tests de fronts. */
function freshPilot() {
  const actions = new Actions(buildBindings());
  const input = new ShipInput(actions);
  const player = new Player();
  player.state.landed = false;
  return { actions, input, player };
}

test("toggleFlightAssist : inverse flightAssist et émet UN message par appel (info puis warn, 1,5 s)", () => {
  const player = new Player();
  player.state.flightAssist = false; // état initial fixé : la bascule monte d'abord (info), puis descend (warn).
  /** @type {{ text: string, kind: number, duration: number }[]} */
  const messages = [];
  const off = events.on("message", (payload) => messages.push(payload));
  toggleFlightAssist(player);
  assert.equal(player.state.flightAssist, true);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].text, "Assistance de vol ACTIVÉE");
  assert.equal(messages[0].kind, Ids.MessageKind.INFO);
  assert.ok(Math.abs(messages[0].duration - 1.5) < 1e-9);
  toggleFlightAssist(player);
  assert.equal(player.state.flightAssist, false);
  assert.equal(messages.length, 2);
  assert.equal(messages[1].text, "Assistance de vol DÉSACTIVÉE");
  assert.equal(messages[1].kind, Ids.MessageKind.WARN);
  assert.ok(Math.abs(messages[1].duration - 1.5) < 1e-9);
  off();
});

test("readFlightFronts : front montant G → gearDown inversé, pilotage continue (vrai)", () => {
  setPaused(false);
  const { actions, input, player } = freshPilot();
  const gearBefore = player.state.gearDown;
  actions.feed(GEAR, true);
  assert.equal(readFlightFronts(player, input), true);
  assert.equal(player.state.gearDown, !gearBefore);
  actions.feed(GEAR, false);
  actions.endFrame();
  actions.dispose();
});

test("readFlightFronts : front montant V → flightAssist inversé (un seul message)", () => {
  setPaused(false);
  const { actions, input, player } = freshPilot();
  player.state.flightAssist = false;
  /** @type {number} */
  let count = 0;
  const off = events.on("message", () => { count += 1; });
  actions.feed(FLIGHT_ASSIST, true);
  assert.equal(readFlightFronts(player, input), true);
  assert.equal(player.state.flightAssist, true);
  assert.equal(count, 1);
  off();
  actions.feed(FLIGHT_ASSIST, false);
  actions.endFrame();
  actions.dispose();
});

test("pause : PAUSE → isPaused() vrai, fronts G/V ignorés, readFlightFronts false ; setPaused(false) réactive", () => {
  setPaused(false);
  const { actions, input, player } = freshPilot();
  const gearBefore = player.state.gearDown;
  const assistBefore = player.state.flightAssist;
  // Échap : pause.
  actions.feed(PAUSE, true);
  assert.equal(readFlightFronts(player, input), false);
  assert.equal(isPaused(), true);
  actions.feed(PAUSE, false);
  actions.endFrame();
  // En pause : fronts G et V VIVANTS → aucune bascule, le pilotage ne continue pas.
  actions.feed(GEAR, true);
  actions.feed(FLIGHT_ASSIST, true);
  assert.equal(readFlightFronts(player, input), false);
  assert.equal(player.state.gearDown, gearBefore);
  assert.equal(player.state.flightAssist, assistBefore);
  actions.feed(GEAR, false);
  actions.feed(FLIGHT_ASSIST, false);
  actions.endFrame();
  // setPaused(false) : le pilotage continue.
  setPaused(false);
  assert.equal(isPaused(), false);
  assert.equal(readFlightFronts(player, input), true);
  actions.dispose();
});

test("readFlightFronts(null, null) : false sans exception (cas limite)", () => {
  assert.equal(readFlightFronts(null, null), false);
});

test("createReliefWorld : près de Terra heightAt ≈ ReliefRawSim.heightAt(dir unitaire), > 0 vers un relief", () => {
  const world = createReliefWorld();
  const center = Cfg.Planet.PLANETS[Ids.Planet.A].position; // Terra, à l'origine.
  const position = new THREE.Vector3(0, 1010, 0); // 10 m au-dessus de la mer.
  const direction = position.clone().sub(center).normalize();
  const expected = ReliefRawSim.heightAt(Ids.Planet.A, direction);
  const got = world.heightAt?.(position) ?? NaN;
  assert.ok(Math.abs(got - expected) < 1e-9, "heightAt = ReliefRawSim.heightAt(planet, dir)");
  assert.ok(got !== 0, "relief non nul près de la planète (0 réservé au vide spatial)");
  // Une direction de Terra vers un relief positif : heightAt > 0 (seed fixe, déterministe).
  /** @type {THREE.Vector3 | null} */
  let positiveDirection = null;
  for (let index = 0; index < 64; index += 1) {
    const candidate = new THREE.Vector3(
      Math.sin(index * 1.7), Math.cos(index * 2.3), Math.sin(index * 0.9),
    ).normalize();
    if (ReliefRawSim.heightAt(Ids.Planet.A, candidate) > 0) {
      positiveDirection = candidate;
      break;
    }
  }
  assert.ok(positiveDirection !== null, "au moins une direction de relief positif");
  const aboveGround = center.clone().addScaledVector(positiveDirection, Cfg.Planet.RADIUS + 10);
  assert.ok((world.heightAt?.(aboveGround) ?? NaN) > 0);
});

test("createReliefWorld : (50000,50000,50000) → heightAt 0, normalAt radiale (hors planète)", () => {
  const world = createReliefWorld();
  const far = new THREE.Vector3(50000, 50000, 50000);
  assert.equal(world.heightAt?.(far), 0);
  const normal = new THREE.Vector3();
  world.normalAt?.(far, normal);
  assert.ok(normal.distanceTo(far.clone().normalize()) < 1e-9, "normale = direction radiale normalisée");
});
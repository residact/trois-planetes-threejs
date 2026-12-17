// Tests de la boucle M2 (T-0050) : fronts G (train) et V (FA) lus AVANT poll() (régression §1.5), message de
// bascule FA (1,5 s, info/warn), monde de relief world.heightAt/normalAt passé à player.update. Logique pure :
// main.js s'importe sans DOM (boot() gardé), les entrées passent par Actions.feed comme une vraie touche.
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
import { Testbed } from "../../src/testbed/testbed.js";
import { createReliefWorld, readFlightFronts, toggleFlightAssist } from "../../src/main.js";

/** Un pilote frais (Actions + ShipInput) et un joueur en vol : le trio des tests de fronts. */
function freshPilot() {
  const actions = new Actions(buildBindings());
  const input = new ShipInput(actions);
  const player = new Player();
  player.state.landed = false;
  return { actions, input, player };
}

test("front montant G lu AVANT poll() : gearDown bascule (régression §1.5)", () => {
  const { actions, input, player } = freshPilot();
  const gearBefore = player.state.gearDown;
  actions.feed(GEAR, true);
  assert.equal(readFlightFronts(player, input), true);
  assert.equal(player.state.gearDown, !gearBefore);
  actions.feed(GEAR, false);
  actions.endFrame();
  actions.dispose();
});

test("§1.5 : un front purgé par poll() ne bascule plus — d'où la lecture AVANT poll()", () => {
  const { actions, input, player } = freshPilot();
  const gearBefore = player.state.gearDown;
  actions.feed(GEAR, true);
  input.poll(Cfg.Sim.DT); // poll() purge le front avant toute lecture : bug historique.
  assert.equal(readFlightFronts(player, input), true);
  assert.equal(player.state.gearDown, gearBefore); // aucune bascule : le front est mort.
  actions.feed(GEAR, false);
  actions.endFrame();
  actions.dispose();
});

test("G posé : toggleGear sans effet (géré par player)", () => {
  const { actions, input, player } = freshPilot();
  player.state.landed = true;
  player.state.gearDown = true;
  actions.feed(GEAR, true);
  readFlightFronts(player, input);
  assert.equal(player.state.gearDown, true);
  actions.dispose();
});

test("front V : flightAssist bascule + message exact une fois par appui (1,5 s, info/warn)", () => {
  const { actions, input, player } = freshPilot();
  /** @type {{ text: string, kind: number, duration: number }[]} */
  const messages = [];
  const off = events.on("message", (payload) => messages.push(payload));
  const assistBefore = player.state.flightAssist;
  actions.feed(FLIGHT_ASSIST, true);
  readFlightFronts(player, input);
  assert.equal(player.state.flightAssist, !assistBefore);
  assert.equal(messages.length, 1);
  assert.equal(messages[0].text, assistBefore ? "Assistance de vol DÉSACTIVÉE" : "Assistance de vol ACTIVÉE");
  assert.equal(messages[0].kind, assistBefore ? Ids.MessageKind.WARN : Ids.MessageKind.INFO);
  assert.ok(Math.abs(messages[0].duration - 1.5) < 1e-9);
  // Second appui (relâché puis repruyé) : bascule de nouveau, un SECOND message (un par appui).
  actions.feed(FLIGHT_ASSIST, false);
  actions.endFrame();
  actions.feed(FLIGHT_ASSIST, true);
  readFlightFronts(player, input);
  assert.equal(player.state.flightAssist, assistBefore);
  assert.equal(messages.length, 2);
  off();
  actions.dispose();
});

test("toggleFlightAssist direct : inverse l'état et émet un seul message", () => {
  const player = new Player();
  /** @type {number} */
  let count = 0;
  const off = events.on("message", () => { count += 1; });
  const before = player.state.flightAssist;
  toggleFlightAssist(player);
  assert.equal(player.state.flightAssist, !before);
  assert.equal(count, 1);
  off();
});

/**
 * Un keydown simulé (Node n'a pas de constructeur KeyboardEvent) : code et repeat en propriétés.
 * @param {string} code code physique (KeyboardEvent.code)
 * @param {boolean} repeat event.repeat
 * @returns {Event} l'événement
 */
function keyDown(code, repeat) {
  const event = new Event("keydown");
  Object.assign(event, { code, repeat });
  return event;
}

test("keydown avec event.repeat = true : ignoré, pas de nouveau front (§1.4)", () => {
  const actions = new Actions(buildBindings());
  const target = new EventTarget();
  // @ts-expect-error Actions.attach attend typeof globalThis ; un EventTarget suffit à la liaison.
  const detach = actions.attach(target);
  target.dispatchEvent(keyDown(Cfg.Keys.GEAR, true));
  assert.equal(actions.isDown(GEAR), false);
  target.dispatchEvent(keyDown(Cfg.Keys.GEAR, false));
  assert.equal(actions.isDown(GEAR), true);
  detach();
  actions.dispose();
});

test("blur : tout à zéro (existant conservé), aucun front", () => {
  const actions = new Actions(buildBindings());
  const target = new EventTarget();
  // @ts-expect-error Actions.attach attend typeof globalThis ; un EventTarget suffit à la liaison.
  const detach = actions.attach(target);
  target.dispatchEvent(keyDown(Cfg.Keys.GEAR, false));
  assert.equal(actions.isDown(GEAR), true);
  target.dispatchEvent(new Event("blur"));
  assert.equal(actions.isDown(GEAR), false);
  detach();
  actions.dispose();
});

test("pause : fronts G/V non lus par le pilotage (choix documenté : jetés par endFrame)", () => {
  const { actions, input, player } = freshPilot();
  const gearBefore = player.state.gearDown;
  // Échap : pause.
  actions.feed(PAUSE, true);
  assert.equal(readFlightFronts(player, input), false);
  actions.feed(PAUSE, false);
  actions.endFrame();
  // En pause, fronts G et V VIVANTS : aucune bascule, le pilotage ne continue pas.
  actions.feed(GEAR, true);
  actions.feed(FLIGHT_ASSIST, true);
  assert.equal(readFlightFronts(player, input), false);
  assert.equal(player.state.gearDown, gearBefore);
  assert.equal(player.state.flightAssist, true);
  actions.feed(GEAR, false);
  actions.feed(FLIGHT_ASSIST, false);
  actions.endFrame();
  // Échap : reprise → le pilotage continue.
  actions.feed(PAUSE, true);
  assert.equal(readFlightFronts(player, input), true);
  actions.feed(PAUSE, false);
  actions.endFrame();
  actions.dispose();
});

test("monde de relief : aucune planète proche → heightAt 0, normalAt radiale", () => {
  const world = createReliefWorld();
  const far = new THREE.Vector3(50000, 0, 0);
  assert.equal(world.heightAt?.(far), 0);
  const normal = new THREE.Vector3();
  world.normalAt?.(far, normal);
  assert.ok(normal.distanceTo(far.clone().normalize()) < 1e-9);
});

test("monde de relief près d'une planète : heightAt égal à ReliefRawSim.heightAt en direction unitaire", () => {
  // Régression : heightAt passait une direction NON normalisée (~1000–1600 m) → fréquence effective ×1300.
  const world = createReliefWorld();
  const player = new Player();
  player.placeAt(Ids.Planet.A, 300, 0, 0);
  const position = player.state.position;
  const center = Cfg.Planet.PLANETS[Ids.Planet.A].position.clone();
  const unitDirection = position.clone().sub(center).normalize();
  // La position est au-dessus du relief : RADIUS ≤ distance au centre ≤ RADIUS + MAX_HEIGHT + altitude.
  assert.ok(position.distanceTo(center) > Cfg.Planet.RADIUS);
  const worldHeight = world.heightAt?.(position) ?? NaN;
  assert.ok(Math.abs(worldHeight - ReliefRawSim.heightAt(Ids.Planet.A, unitDirection)) < 1e-9);
});

test("banc d'essai plat : heightAt 0 dans la zone plate (relief absent → h 0, normale radiale)", () => {
  const bench = new Testbed();
  assert.equal(bench.heightAt(0, 0), 0);
  assert.equal(bench.heightAt(Cfg.Testbed.FLAT_RADIUS - 1, 0), 0);
});

test("player.update appelle world.heightAt/normalAt (stub relief) : altitude au-dessus du sol", () => {
  const player = new Player();
  player.placeAt(Ids.Planet.A, 300, 0, 0);
  const reliefHeight = 12;
  /** @type {number} */
  let heightCalls = 0;
  /** @type {number} */
  let normalCalls = 0;
  /** @type {import("../../src/entities/player.js").PlayerWorld} */
  const stub = {
    heightAt: () => { heightCalls += 1; return reliefHeight; },
    normalAt: (_position, out) => { normalCalls += 1; out.set(0, 1, 0); },
  };
  player.update(0, stub);
  assert.ok(heightCalls > 0);
  assert.ok(normalCalls > 0);
  assert.ok(Math.abs((player.altitude - player.altitudeAboveSurface) - reliefHeight) < 1e-6);
});

test("espace (planet null) : player.update n'appelle pas heightAt, altitude Infinity", () => {
  const player = new Player();
  player.placeAtTransform(new THREE.Vector3(50000, 0, 0), new THREE.Quaternion());
  /** @type {number} */
  let heightCalls = 0;
  /** @type {import("../../src/entities/player.js").PlayerWorld} */
  const stub = {
    heightAt: () => { heightCalls += 1; return 5; },
    normalAt: () => {},
  };
  player.update(0, stub);
  assert.equal(heightCalls, 0);
  assert.equal(player.altitude, Infinity);
});
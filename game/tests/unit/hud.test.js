// Tests du HUD de vol minimal M2 (T-0051) : formatage des lignes, cas limites et absence d'allocation
// par frame. Stub DOM minimal (pas de jsdom) : nœuds à appendChild/textContent + document compteur.
// Valeurs attendues : celles du ticket (500.4 / 80.1 / ON / DOWN / 50%).
import assert from "node:assert/strict";
import { test } from "node:test";
import { fillHud } from "../../src/ui/hud.js";
import { ShipState } from "../../src/core/types/ship_state.js";
import { FlightEnv } from "../../src/core/types/flight_env.js";

/** Nœud DOM minimal : appendChild et textContent. */
class StubNode {
  constructor() {
    /** @type {StubNode[]} */
    this.children = [];
    this.textContent = "";
  }

  /**
   * Ajoute un enfant.
   * @param {StubNode} child nœud à ajouter
   * @returns {void}
   */
  appendChild(child) {
    this.children.push(child);
  }
}

/** Document minimal : getElementById("hud") → null (hôte = body), createElement compté. */
class StubDocument {
  constructor() {
    this.body = new StubNode();
    this.created = 0;
  }

  /** @returns {null} pas de div#hud dans le stub : fillHud doit retomber sur body */
  getElementById() {
    return null;
  }

  /** @returns {StubNode} un nœud div créé, compté pour le test d'allocation */
  createElement() {
    this.created += 1;
    return new StubNode();
  }
}

const stubDocument = new StubDocument();
globalThis.document = /** @type {any} */ (stubDocument);

/** État du vaisseau de l'exemple 1 : |v| 80.06, FA, train sorti, boost 2.5 s sur 5 s. */
function makeState() {
  const state = new ShipState();
  state.velocity.set(80.06, 0, 0);
  state.flightAssist = true;
  state.gearDown = true;
  state.boostRemaining = 2.5;
  state.boostDepleted = false;
  return state;
}

/** Environnement de vol de l'exemple 1 : altitude 500.4 m. */
function makeEnv() {
  const env = new FlightEnv();
  env.altitude = 500.4;
  return env;
}

/** @returns {StubNode[]} les lignes du HUD dans l'ordre ALT, VIT, FA, TRAIN, BOOST */
function hudLines() {
  return stubDocument.body.children;
}

test("formatage : ALT 500.4 m, VIT 80.1 m/s, FA ON, TRAIN DOWN, BOOST 50%", () => {
  fillHud(makeState(), makeEnv());
  const [alt, vit, fa, train, boost] = hudLines();
  assert.equal(alt.textContent, "ALT 500.4 m");
  assert.equal(vit.textContent, "VIT 80.1 m/s");
  assert.equal(fa.textContent, "FA ON");
  assert.equal(train.textContent, "TRAIN DOWN");
  assert.equal(boost.textContent, "BOOST 50%");
});

test("cas limites : altitude Infinity → ∞, FA OFF, TRAIN UP", () => {
  const state = makeState();
  state.flightAssist = false;
  state.gearDown = false;
  const env = makeEnv();
  env.altitude = Infinity;
  fillHud(state, env);
  const [alt, , fa, train] = hudLines();
  assert.equal(alt.textContent, "ALT ∞");
  assert.equal(fa.textContent, "FA OFF");
  assert.equal(train.textContent, "TRAIN UP");
});

test("boost : remaining 0 → 0%, boostDepleted → 0% (jamais négatif)", () => {
  const depletedState = makeState();
  depletedState.boostDepleted = true;
  depletedState.boostRemaining = 3;
  fillHud(depletedState, makeEnv());
  assert.equal(hudLines()[4].textContent, "BOOST 0%");

  const emptyState = makeState();
  emptyState.boostRemaining = 0;
  fillHud(emptyState, makeEnv());
  assert.equal(hudLines()[4].textContent, "BOOST 0%");
});

test("cas limite : velocity NaN → VIT 0.0 m/s ; env null → lignes conservées sans exception", () => {
  const state = makeState();
  state.velocity.set(NaN, 0, 0);
  fillHud(state, makeEnv());
  assert.equal(hudLines()[1].textContent, "VIT 0.0 m/s");

  fillHud(makeState(), makeEnv());
  const before = hudLines().map((line) => line.textContent);
  fillHud(makeState(), null);
  const after = hudLines().map((line) => line.textContent);
  assert.deepEqual(after, before);
});

test("aucun nœud créé après l'init : les 5 lignes sont créées une fois, texte mis à jour en place", () => {
  fillHud(makeState(), makeEnv());
  const createdAfterInit = stubDocument.created;
  assert.ok(createdAfterInit >= 5);
  assert.equal(hudLines().length, 5);
  for (let call = 0; call < 3; call += 1) {
    fillHud(makeState(), makeEnv());
  }
  assert.equal(stubDocument.created, createdAfterInit);
  assert.equal(hudLines().length, 5);
});
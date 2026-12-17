// Tests de l'assistance de vol, partie freinage et cas limites (T-0048, spec S2-vol-physique § 7).
// Scission de assist.test.js (T-0054) : aucun test supprimé, renommé ou fusionné. Valeurs : celles du ticket.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import * as THREE from "three";
import { brakeDemand, postFlightAssist, preFlightAssist } from "../../src/sim/assist.js";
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

test("prevUp nul : pas de suivi d'horizon même en atmosphère", () => {
  const state = new ShipState();
  state.position.set(1002, 0, 0); // verticale locale (1, 0, 0)
  state.velocity.set(0, 0, 5);
  state.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.9);
  const mem = makeMem();
  mem.prevUp.set(0, 0, 0);
  const before = [state.quaternion.x, state.quaternion.y, state.quaternion.z, state.quaternion.w];
  postFlightAssist(state, new ShipControls(), makeEnv(), 50, mem, 1 / 60, makeDemand());
  assert.deepEqual(components(state.velocity), [0, 0, 5]);
  assert.deepEqual([state.quaternion.x, state.quaternion.y, state.quaternion.z, state.quaternion.w], before);
});

test("dt ≤ 0 : garde au sol et limiteur sans effet, demande conservée", (t) => {
  t.mock.method(ReliefRawSim, "heightAt", () => 0);
  const state = new ShipState();
  state.position.set(0, 1002, 0);
  const controls = new ShipControls();
  controls.thrust = 1;
  const demand = makeDemand();
  postFlightAssist(state, controls, makeEnv(), 2, makeMem(), 0, demand);
  assert.deepEqual(components(state.velocity), [0, 0, 0]);
  assert.ok(Math.abs(demand.up - 0.36) < 1e-9);
  assert.equal(demand.forward, 1);
  const descending = new ShipState();
  descending.position.set(0, 1020, 0);
  descending.velocity.set(0, -50, 0);
  postFlightAssist(descending, new ShipControls(), makeEnv(), 20, makeMem(), -1, makeDemand());
  assert.deepEqual(components(descending.velocity), [0, -50, 0]);
});

test("brakeDemand : FA OFF, thrust ≥ 0 ou |v|² < 1 → false sans changement", () => {
  const state = new ShipState();
  state.velocity.set(0, 0, -20);
  const fast = new ShipControls();
  fast.thrust = -1;
  state.flightAssist = false;
  const demand = makeDemand();
  Object.assign(demand, { forward: 0.5, up: 0.2, main: 0.5 });
  assert.equal(brakeDemand(state, fast, 0.2, demand), false); // FA OFF
  state.flightAssist = true;
  fast.thrust = 0;
  assert.equal(brakeDemand(state, fast, 0.2, demand), false); // thrust ≥ 0
  fast.thrust = 0.5;
  assert.equal(brakeDemand(state, fast, 0.2, demand), false);
  state.velocity.set(0.5, 0, 0); // |v|² = 0,25 < 1
  fast.thrust = -1;
  assert.equal(brakeDemand(state, fast, 0.2, demand), false);
  assert.deepEqual([demand.forward, demand.up, demand.main], [0.5, 0.2, 0.5]);
});

test("brakeDemand : freinage avant → forward 1, up 0, main 1, retour true", () => {
  const state = new ShipState();
  state.velocity.set(0, 0, -20); // recule dans le monde, nez avant (+Z) : freinage « avant »
  const controls = new ShipControls();
  controls.thrust = -1;
  const demand = makeDemand();
  assert.equal(brakeDemand(state, controls, 0, demand), true);
  assert.ok(Math.abs(demand.forward - 1) < 1e-9);
  assert.ok(Math.abs(demand.up) < 1e-9);
  assert.ok(Math.abs(demand.main - 1) < 1e-9);
});

test("brakeDemand : vaisseau retourné → main 0, tout pousse vers l'arrière", () => {
  const state = new ShipState();
  state.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI); // nez monde = −Z
  state.velocity.set(0, 0, -20); // nez dans le sens de v : retourné
  const controls = new ShipControls();
  controls.thrust = -1;
  const demand = makeDemand();
  assert.equal(brakeDemand(state, controls, 0, demand), true);
  assert.equal(demand.main, 0); // réacteur principal coupé
  assert.ok(demand.forward < 0); // tout pousse vers l'arrière
  assert.ok(Math.abs(demand.up) < 1e-9);
});

test("brakeDemand : vitesse vers le bas → up augmente", () => {
  const state = new ShipState();
  state.velocity.set(0, -20, 0);
  const controls = new ShipControls();
  controls.thrust = -0.5;
  const demand = makeDemand();
  assert.equal(brakeDemand(state, controls, 0, demand), true);
  assert.ok(Math.abs(demand.up - 0.5) < 1e-9);
  assert.ok(Math.abs(demand.forward) < 1e-9);
  assert.equal(demand.main, 0);
});

/**
 * Corps d'une fonction exportée du source d'assist.js, extrait par comptage d'accolades depuis
 * « export function <nom> ».
 * @param {string} source texte intégral de assist.js
 * @param {string} functionName nom de la fonction exportée
 * @returns {string} corps de la fonction, accolades comprises
 */
function exportedBody(source, functionName) {
  const marker = `export function ${functionName}(`;
  const markerIndex = source.indexOf(marker);
  assert.ok(markerIndex >= 0, `fonction exportée introuvable dans assist.js : ${functionName}`);
  const braceStart = source.indexOf("{", markerIndex);
  let depth = 0;
  for (let cursor = braceStart; cursor < source.length; cursor++) {
    const char = source[cursor];
    if (char === "{") {
      depth += 1;
    } else if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        return source.slice(braceStart, cursor + 1);
      }
    }
  }
  assert.fail(`accolades non équilibrées dans assist.js : ${functionName}`);
}

test("aucune allocation par appel (statique) : pas de new Vector3( dans les corps exportés", () => {
  const cheminAssist = path.resolve(import.meta.dirname, "../../src/sim/assist.js");
  const source = readFileSync(cheminAssist, "utf8");
  for (const functionName of ["preFlightAssist", "postFlightAssist", "brakeDemand"]) {
    const corps = exportedBody(source, functionName);
    assert.ok(!corps.includes("new Vector3(") && !corps.includes("new THREE.Vector3("),
      `${functionName} alloue un Vector3 dans son corps (interdit par T-0048 § 10)`);
  }
  // Newline final : les deux fichiers de tests d'assistance se terminent par « \n ».
  for (const nomFichier of ["assist_brake.test.js", "assist.test.js"]) {
    const contenu = readFileSync(path.resolve(import.meta.dirname, nomFichier), "utf8");
    assert.ok(contenu.endsWith("\n"), `${nomFichier} doit se terminer par un newline final`);
  }
});

test("out/demand réutilisés : l'objet fourni est écrit, identité conservée", (t) => {
  t.mock.method(ReliefRawSim, "heightAt", () => 0);
  const state = new ShipState();
  state.position.set(0, 1002, 0);
  state.velocity.set(0, 0, -20);
  const controls = new ShipControls();
  controls.thrust = -1;
  const out = new ShipControls();
  preFlightAssist(state, controls, makeEnv(), 2, makeMem(), out);
  assert.equal(out.thrust, -1); // écrit dans l'out fourni : même référence, thrust négatif jamais écrasé
  const demand = makeDemand(); // l'identité de cet objet est la preuve « aucune réallocation » : c'est lui
  // qui est muté par chaque appel (postFlightAssist et brakeDemand le réécrivent sur place).
  postFlightAssist(state, controls, makeEnv(), 2, makeMem(), 1 / 60, demand);
  assert.ok(demand.forward > 0); // freinage avant écrit dans l'objet fourni (pas de nouvelle allocation)
  postFlightAssist(state, controls, makeEnv(), 2, makeMem(), 1 / 60, demand);
  assert.equal(brakeDemand(state, controls, 0, demand), true);
  const apresPremierFreinage = [demand.forward, demand.up, demand.roll, demand.main];
  assert.equal(brakeDemand(state, controls, 0, demand), true);
  assert.deepEqual([demand.forward, demand.up, demand.roll, demand.main], apresPremierFreinage);
});

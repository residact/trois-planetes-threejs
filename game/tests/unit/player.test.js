// Tests du vaisseau joueur (T-0022, S2 § 8) : placeAt, tangentBasis, step sans double intégration,
// setControls par copie, setSpeed / placeAtTransform. Logique pure (three mathématique + sim), sans DOM.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { Cfg } from "../../src/core/cfg.js";
import { FlightEnv } from "../../src/core/types/flight_env.js";
import { ShipControls } from "../../src/core/types/ship_controls.js";
import { ReliefRawSim } from "../../src/sim/relief_raw_sim.js";
import { Player } from "../../src/entities/player.js";

/** Environnement vide : gravité nulle, densité d'air nulle (vol dans le vide idéal). */
function emptyEnv() {
  const env = new FlightEnv();
  env.planet = -1;
  env.gravity.set(0, 0, 0);
  env.airDensity = 0;
  return env;
}

/**
 * Colonne d'une matrice 4×4 (axes x, y, z de la base).
 * @param {THREE.Matrix4} matrix
 * @param {number} index 0 = x, 1 = y, 2 = z
 * @returns {THREE.Vector3}
 */
function matrixColumn(matrix, index) {
  return new THREE.Vector3().setFromMatrixColumn(matrix, index);
}

/**
 * Vérifie une base orthonormée : colonnes unitaires et orthogonales (±1e-9).
 * @param {THREE.Matrix4} matrix
 * @returns {void}
 */
function assertOrthonormalBasis(matrix) {
  const [axisX, axisY, axisZ] = [0, 1, 2].map((index) => matrixColumn(matrix, index));
  for (const axis of [axisX, axisY, axisZ]) {
    assert.ok(Math.abs(axis.length() - 1) < 1e-9, `colonne unitaire (norme ${axis.length()})`);
    assert.ok(!Number.isNaN(axis.x + axis.y + axis.z), "pas de NaN");
  }
  assert.ok(Math.abs(axisX.dot(axisY)) < 1e-9, "x ⊥ y");
  assert.ok(Math.abs(axisY.dot(axisZ)) < 1e-9, "y ⊥ z");
  assert.ok(Math.abs(axisX.dot(axisZ)) < 1e-9, "x ⊥ z");
}

test("constructeur : nom Player, params = playerParams(0), state et controls créés", () => {
  const player = new Player();
  assert.equal(player.name, "Player");
  assert.equal(player.state.position.length(), 0, "état initial à l'origine");
  // Niveau moteur 0 : multiplicateur 1 → thrustMain = valeur de base.
  assert.ok(Math.abs(player.params.thrustMain - Cfg.Ship.THRUST_MAIN) < 1e-9);
  assert.equal(player.controls.thrust, 0);
  assert.equal(player.state.landed, false);
});

test("tangentBasis((0,1,0)) : orthonormé sans NaN, z = (0,0,−1) (repli polaire)", () => {
  const basis = Player.tangentBasis(new THREE.Vector3(0, 1, 0), new THREE.Matrix4());
  assertOrthonormalBasis(basis);
  const forward = matrixColumn(basis, 2);
  assert.ok(forward.distanceTo(new THREE.Vector3(0, 0, -1)) < 1e-9, "z = (0,0,−1) au pôle");
});

test("tangentBasis((1,0,0)) : z ≈ (0,1,0), base orthonormée", () => {
  const basis = Player.tangentBasis(new THREE.Vector3(1, 0, 0), new THREE.Matrix4());
  assertOrthonormalBasis(basis);
  const forward = matrixColumn(basis, 2);
  assert.ok(forward.distanceTo(new THREE.Vector3(0, 1, 0)) < 1e-9, "z ≈ (0,1,0) à l'équateur");
  const up = matrixColumn(basis, 1);
  assert.ok(up.distanceTo(new THREE.Vector3(1, 0, 0)) < 1e-9, "y = up");
});

test("placeAt(0, 150, −10, −80) : |position| = R + max(sol,0) + 150, vitesse nulle, haut = direction", () => {
  const player = new Player();
  player.placeAt(0, 150, -10, -80);
  const latRad = THREE.MathUtils.degToRad(-10);
  const lonRad = THREE.MathUtils.degToRad(-80);
  const direction = new THREE.Vector3(
    Math.cos(latRad) * Math.sin(lonRad),
    Math.sin(latRad),
    Math.cos(latRad) * Math.cos(lonRad),
  );
  const ground = Math.max(ReliefRawSim.heightAt(0, direction), 0);
  const expectedDistance = Cfg.Planet.RADIUS + ground + 150;
  assert.ok(Math.abs(player.state.position.length() - expectedDistance) < 0.01, "distance au centre exacte");
  assert.equal(player.state.velocity.length(), 0, "vitesse nulle");
  assert.equal(player.state.landed, false, "en vol");
  const groupUp = new THREE.Vector3(0, 1, 0).applyQuaternion(player.quaternion);
  assert.ok(groupUp.distanceTo(direction) < 1e-6, "y du groupe ≈ direction locale");
  assert.ok(player.position.distanceTo(player.state.position) < 1e-9, "groupe synchronisé");
});

test("placeAt(0, 0, lat, lon) : altitude 0 → posé à la hauteur du sol", () => {
  const player = new Player();
  const latDeg = 25;
  const lonDeg = -140;
  player.placeAt(0, 0, latDeg, lonDeg);
  const latRad = THREE.MathUtils.degToRad(latDeg);
  const lonRad = THREE.MathUtils.degToRad(lonDeg);
  const direction = new THREE.Vector3(
    Math.cos(latRad) * Math.sin(lonRad),
    Math.sin(latRad),
    Math.cos(latRad) * Math.cos(lonRad),
  );
  const ground = Math.max(ReliefRawSim.heightAt(0, direction), 0);
  const expectedDistance = Cfg.Planet.RADIUS + ground;
  assert.ok(Math.abs(player.state.position.length() - expectedDistance) < 0.01, "position = (R + sol) × dir");
});

// Cas ANCRÉS sur la convention sphérique S1 § 5 (T-0031) : up = (cos lat × sin lon, sin lat, cos lat × cos lon).
// Les valeurs ci-dessous sont calculées À MAIN depuis la formule (pas recopiées de player.js) : un sin/cos
// inversé dans l'implémentation ferait échouer ces tests au lieu de passer silencieusement.

test("placeAt(0, 100, 90, 0) : pôle, up = (0,1,0), position ≈ (0, 1000+sol+100, 0) ; avant ≈ (0,0,−1)", () => {
  const player = new Player();
  player.placeAt(0, 100, 90, 0);
  // À la main (S1 § 5) : cos 90° = 0, sin 90° = 1 → up = (0×0, 1, 0×1) = (0, 1, 0).
  const ground = Math.max(ReliefRawSim.heightAt(0, new THREE.Vector3(0, 1, 0)), 0);
  const hauteur = Cfg.Planet.RADIUS + ground + 100; // position = hauteur × up + centre (0,0,0)
  assert.ok(Math.abs(player.state.position.y - hauteur) < 0.01, `y ≈ hauteur (${hauteur})`);
  assert.ok(Math.abs(player.state.position.x) <= 0.01, "x ≈ 0");
  assert.ok(Math.abs(player.state.position.z) <= 0.01, "z ≈ 0");
  // À la main (S1 § 5) : |up.y| = 1 > 0,99 → nord de repli (0,0,−1) : l'avant (0,0,1 tourné) ≈ (0,0,−1).
  const avant = new THREE.Vector3(0, 0, 1).applyQuaternion(player.state.quaternion);
  assert.ok(avant.distanceTo(new THREE.Vector3(0, 0, -1)) < 0.01, "avant ≈ (0,0,−1) au pôle");
});

test("placeAt(0, 100, 0, 0) : lon 0, up = (0,0,1), position ≈ (0, 0, 1000+sol+100)", () => {
  const player = new Player();
  player.placeAt(0, 100, 0, 0);
  // À la main (S1 § 5) : cos 0° = 1, sin 0° = 0 → up = (1×0, 0, 1×1) = (0, 0, 1).
  const ground = Math.max(ReliefRawSim.heightAt(0, new THREE.Vector3(0, 0, 1)), 0);
  const hauteur = Cfg.Planet.RADIUS + ground + 100;
  assert.ok(Math.abs(player.state.position.z - hauteur) < 0.01, `z ≈ hauteur (${hauteur})`);
  assert.ok(Math.abs(player.state.position.x) <= 0.01, "x ≈ 0");
  assert.ok(Math.abs(player.state.position.y) <= 0.01, "y ≈ 0");
});

test("placeAt(0, 100, 0, 90) : lon 90, up = (1,0,0), position ≈ (1000+sol+100, 0, 0)", () => {
  const player = new Player();
  player.placeAt(0, 100, 0, 90);
  // À la main (S1 § 5) : cos 90° = 0, sin 90° = 1, lat 0 → up = (1×1, 0, 1×0) = (1, 0, 0).
  const ground = Math.max(ReliefRawSim.heightAt(0, new THREE.Vector3(1, 0, 0)), 0);
  const hauteur = Cfg.Planet.RADIUS + ground + 100;
  assert.ok(Math.abs(player.state.position.x - hauteur) < 0.01, `x ≈ hauteur (${hauteur})`);
  assert.ok(Math.abs(player.state.position.y) <= 0.01, "y ≈ 0");
  assert.ok(Math.abs(player.state.position.z) <= 0.01, "z ≈ 0");
});

test("placeAt planète inconnue : console.error, pas de crash", (t) => {
  const errors = [];
  /** @param {unknown} message */
  const recordError = (message) => errors.push(String(message));
  t.mock.method(console, "error", recordError);
  const player = new Player();
  player.placeAt(99, 100, 0, 0);
  assert.ok(errors.length >= 1, "console.error appelé");
  assert.equal(player.state.velocity.length(), 0);
});

test("step : thrust 1, env vide, 60 pas de 1/60 → speed ≈ 60 m/s, groupe synchronisé", () => {
  const player = new Player();
  const controls = new ShipControls();
  controls.thrust = 1;
  player.setControls(controls);
  const env = emptyEnv();
  for (let step = 0; step < 60; step += 1) {
    player.step(1 / 60, env);
  }
  assert.ok(Math.abs(player.speed() - 60) < 1, `speed ≈ 60 m/s (THRUST_MAIN ${Cfg.Ship.THRUST_MAIN})`);
  assert.ok(player.position.distanceTo(player.state.position) < 1e-9, "groupe sur state.position");
  assert.ok(player.quaternion.angleTo(player.state.quaternion) < 1e-9, "quaternion du groupe sur state");
});

test("step : pas de double intégration — 60 pas à 100 m/s → |Δposition| = 100 × 1 s", () => {
  const player = new Player();
  player.setSpeed(100);
  const startPosition = player.state.position.clone();
  const env = emptyEnv();
  for (let step = 0; step < 60; step += 1) {
    player.step(1 / 60, env);
  }
  const displacement = player.state.position.clone().sub(startPosition).length();
  assert.ok(Math.abs(displacement - 100) < 0.01, `|Δposition| = 100 m (obtenu ${displacement})`);
});

test("setControls : copie champ par champ (modifier la source ne change rien)", () => {
  const player = new Player();
  const source = new ShipControls();
  source.thrust = 1;
  source.strafe = -0.5;
  source.lift = 0.25;
  source.pitch = 0.75;
  source.yaw = -1;
  source.roll = 0.5;
  source.boost = true;
  source.fire = true;
  source.missile = true;
  source.interact = true;
  player.setControls(source);
  // Modification de la source APRÈS la copie : les champs du joueur doivent être inchangés.
  source.thrust = 0;
  source.strafe = 0;
  source.lift = 0;
  source.pitch = 0;
  source.yaw = 0;
  source.roll = 0;
  source.boost = false;
  source.fire = false;
  source.missile = false;
  source.interact = false;
  assert.equal(player.controls.thrust, 1);
  assert.ok(Math.abs(player.controls.strafe - -0.5) < 1e-9);
  assert.ok(Math.abs(player.controls.lift - 0.25) < 1e-9);
  assert.ok(Math.abs(player.controls.pitch - 0.75) < 1e-9);
  assert.equal(player.controls.yaw, -1);
  assert.ok(Math.abs(player.controls.roll - 0.5) < 1e-9);
  assert.equal(player.controls.boost, true);
  assert.equal(player.controls.fire, true);
  assert.equal(player.controls.missile, true);
  assert.equal(player.controls.interact, true);
});

test("setSpeed(100) : speed() = 100, velocity le long du nez, posé = faux", () => {
  const player = new Player();
  player.state.landed = true;
  player.setSpeed(100);
  assert.ok(Math.abs(player.speed() - 100) < 1e-9, "speed() = 100");
  assert.equal(player.state.landed, false, "posé = faux");
  const nose = new THREE.Vector3(0, 0, 1).applyQuaternion(player.state.quaternion);
  const velocityDirection = player.state.velocity.clone().normalize();
  assert.ok(velocityDirection.distanceTo(nose) < 1e-9, "vitesse le long du nez");
});

test("placeAtTransform : position et quaternion exactes, vitesse nulle", () => {
  const player = new Player();
  const position = new THREE.Vector3(1200, 300, -450);
  const quaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.7);
  player.placeAtTransform(position, quaternion);
  assert.ok(player.position.distanceTo(position) < 1e-9, "position du groupe exacte");
  assert.ok(player.state.position.distanceTo(position) < 1e-9, "state.position exacte");
  assert.ok(player.quaternion.angleTo(quaternion) < 1e-9, "quaternion exact");
  assert.equal(player.state.velocity.length(), 0, "vitesse nulle");
  assert.equal(player.state.landed, false, "en vol");
});

test("step dt = 0 : état inchangé", () => {
  const player = new Player();
  player.placeAtTransform(new THREE.Vector3(1000, 0, 0), new THREE.Quaternion());
  player.setSpeed(50);
  const positionBefore = player.state.position.clone();
  const velocityBefore = player.state.velocity.clone();
  const quaternionBefore = player.state.quaternion.clone();
  player.step(0, emptyEnv());
  assert.ok(player.state.position.distanceTo(positionBefore) < 1e-12, "position inchangée");
  assert.ok(player.state.velocity.distanceTo(velocityBefore) < 1e-12, "vitesse inchangée");
  assert.ok(player.state.quaternion.angleTo(quaternionBefore) < 1e-12, "quaternion inchangé");
});
// Tests du vaisseau joueur : M1 (T-0022 : placeAt, tangentBasis, step, setControls, setSpeed, placeAtTransform)
// + M2 (T-0049, S2 § 8.3 : ordre de update, contact, événements, dégâts, train). Logique pure, sans DOM.
// Contrainte usine : 300 lignes de code → asserts groupés par ligne quand ça tient en 120 colonnes.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { Cfg } from "../../src/core/cfg.js";
import { events } from "../../src/core/events.js";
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
const matrixColumn = (matrix, index) => new THREE.Vector3().setFromMatrixColumn(matrix, index);

/**
 * Vérifie une base orthonormée : colonnes unitaires, sans NaN, orthogonales (±1e-9).
 * @param {THREE.Matrix4} matrix
 * @returns {void}
 */
function assertOrthonormalBasis(matrix) {
  const [axisX, axisY, axisZ] = [0, 1, 2].map((index) => matrixColumn(matrix, index));
  for (const axis of [axisX, axisY, axisZ]) {
    assert.ok(Math.abs(axis.length() - 1) < 1e-9, `colonne unitaire (${axis.length()})`);
    assert.ok(!Number.isNaN(axis.x + axis.y + axis.z), "pas de NaN");
  }
  assert.ok(Math.abs(axisX.dot(axisY)) < 1e-9 && Math.abs(axisY.dot(axisZ)) < 1e-9, "x ⊥ y, y ⊥ z");
  assert.ok(Math.abs(axisX.dot(axisZ)) < 1e-9, "x ⊥ z");
}

/**
 * Direction sphérique S1 § 5 (cas ANCRÉS sur la convention, T-0031), degrés → radians.
 * @param {number} latDeg degrés
 * @param {number} lonDeg degrés
 * @returns {THREE.Vector3}
 */
function sphereDirection(latDeg, lonDeg) {
  const latRad = THREE.MathUtils.degToRad(latDeg);
  const lonRad = THREE.MathUtils.degToRad(lonDeg);
  const cosLat = Math.cos(latRad);
  return new THREE.Vector3(cosLat * Math.sin(lonRad), Math.sin(latRad), cosLat * Math.cos(lonRad));
}

/**
 * Vide le bus et compte dans received ({name, payload}) les émissions des quatre signaux player:*.
 * @param {{ name: string, payload: unknown }[]} received
 * @returns {void}
 */
function countPlayerEvents(received) {
  events.clear();
  /** @type {("player:landed" | "player:tookOff" | "player:damaged" | "player:destroyed")[]} */
  const names = ["player:landed", "player:tookOff", "player:damaged", "player:destroyed"];
  for (const name of names) events.on(name, (payload) => received.push({ name, payload }));
}

/**
 * Monde « relief réel » : heightAt / normalAt branchés sur ReliefRawSim (comme le fera main.js, T-0050).
 * Planète 0 seulement (A à l'origine : direction centre → position = position normalisée).
 * @param {number} planet valeur de Ids.Planet
 * @returns {{ heightAt?: (position: THREE.Vector3) => number,
 *   normalAt?: (position: THREE.Vector3, out: THREE.Vector3) => void }}
 */
function reliefWorld(planet) {
  return {
    heightAt: (pos) => ReliefRawSim.heightAt(planet, pos.clone().normalize()),
    normalAt: (pos, out) => out.copy(pos.clone().normalize()),
  };
}

/** Monde plat : pas de heightAt ni normalAt → h = 0, normale radiale (espace, banc d'essai plat). */
const flatWorld = () => ({});

test("constructeur : nom Player, params = playerParams(0), state et controls créés", () => {
  const player = new Player();
  assert.equal(player.name, "Player");
  assert.equal(player.state.position.length(), 0, "état initial à l'origine");
  // Niveau moteur 0 : multiplicateur 1 → thrustMain = valeur de base.
  assert.ok(Math.abs(player.params.thrustMain - Cfg.Ship.THRUST_MAIN) < 1e-9);
  assert.equal(player.controls.thrust, 0); assert.equal(player.state.landed, false, "en vol au démarrage");
});

test("tangentBasis : orthonormé sans NaN ; z = (0,0,−1) au pôle, z ≈ (0,1,0) et y = up à l'équateur", () => {
  const pole = Player.tangentBasis(new THREE.Vector3(0, 1, 0), new THREE.Matrix4());
  assertOrthonormalBasis(pole);
  assert.ok(matrixColumn(pole, 2).distanceTo(new THREE.Vector3(0, 0, -1)) < 1e-9, "repli polaire");
  const equator = Player.tangentBasis(new THREE.Vector3(1, 0, 0), new THREE.Matrix4());
  assertOrthonormalBasis(equator);
  assert.ok(matrixColumn(equator, 2).distanceTo(new THREE.Vector3(0, 1, 0)) < 1e-9, "z ≈ (0,1,0)");
  assert.ok(matrixColumn(equator, 1).distanceTo(new THREE.Vector3(1, 0, 0)) < 1e-9, "y = up");
});

// Valeurs calculées À MAIN depuis la formule S1 § 5 (pas recopiées de player.js) : un sin/cos inversé dans
// l'implémentation ferait échouer ces tests au lieu de passer silencieusement.
test("placeAt : distance R + max(sol,0) + altitude, haut = direction, groupe synchronisé ; altitude 0 → sol", () => {
  const player = new Player();
  player.placeAt(0, 150, -10, -80);
  const direction = sphereDirection(-10, -80);
  const sol = Math.max(ReliefRawSim.heightAt(0, direction), 0);
  const hauteur = Cfg.Planet.RADIUS + sol + 150;
  assert.ok(Math.abs(player.state.position.length() - hauteur) < 0.01, "distance au centre exacte");
  assert.equal(player.state.velocity.length(), 0, "vitesse nulle");
  assert.equal(player.state.landed, false, "en vol");
  const haut = new THREE.Vector3(0, 1, 0).applyQuaternion(player.quaternion);
  assert.ok(haut.distanceTo(direction) < 1e-6, "y du groupe ≈ direction locale");
  assert.ok(player.position.distanceTo(player.state.position) < 1e-9, "groupe synchronisé");
  const pose = new Player();
  pose.placeAt(0, 0, 25, -140);
  const dir2 = sphereDirection(25, -140);
  const sol2 = Cfg.Planet.RADIUS + Math.max(ReliefRawSim.heightAt(0, dir2), 0);
  assert.ok(Math.abs(pose.state.position.length() - sol2) < 0.01, "altitude 0 → posé au sol");
});

test("placeAt : pôle (90, 0), lon 0 et lon 90 — up, hauteur et avant d'après la formule S1 § 5", () => {
  /** @type {readonly [number, number, readonly [number, number, number], "x" | "y" | "z"][]} */
  const cas = [
    [90, 0, [0, 1, 0], "y"], // pôle : |up.y| = 1 > 0,99 → nord de repli (0,0,−1).
    [0, 0, [0, 0, 1], "z"], // cos 0° = 1, sin 0° = 0 → up = (0,0,1) ; nord = (0,1,0).
    [0, 90, [1, 0, 0], "x"], // lat 0, lon 90° → up = (1,0,0) ; nord = (0,1,0).
  ];
  for (const [latDeg, lonDeg, up, axe] of cas) {
    const player = new Player(); player.placeAt(0, 100, latDeg, lonDeg);
    const direction = sphereDirection(latDeg, lonDeg);
    const position = /** @type {any} */ (player.state.position);
    const hauteur = Cfg.Planet.RADIUS + Math.max(ReliefRawSim.heightAt(0, direction), 0) + 100;
    assert.ok(direction.distanceTo(new THREE.Vector3().fromArray(up)) < 1e-9, `up ≈ ${up}`);
    assert.ok(Math.abs(position[axe] - hauteur) < 0.01, `${axe} ≈ hauteur (${hauteur})`);
    for (const nom of ["x", "y", "z"]) if (nom !== axe) assert.ok(Math.abs(position[nom]) <= 0.01, `${nom} ≈ 0`);
    const avant = new THREE.Vector3(0, 0, 1).applyQuaternion(player.state.quaternion);
    const attendeu = Math.abs(direction.y) > 0.99 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
    assert.ok(avant.distanceTo(attendeu) < 0.01, `avant ≈ ${attendeu.toArray()}`);
  }
});

test("placeAt planète inconnue : console.error, pas de crash", (t) => {
  const errors = [];
  /** @param {unknown} message */
  const recordError = (message) => errors.push(String(message));
  t.mock.method(console, "error", recordError);
  const player = new Player(); player.placeAt(99, 100, 0, 0);
  assert.ok(errors.length >= 1, "console.error appelé");
  assert.equal(player.state.velocity.length(), 0, "vitesse nulle");
});

test("step : thrust 1 → ≈ 60 m/s en 1 s ; pas de double intégration (100 m/s → 100 m)", () => {
  const pousse = new Player();
  const controls = new ShipControls(); controls.thrust = 1;
  pousse.setControls(controls);
  const env = emptyEnv();
  for (let step = 0; step < 60; step += 1) pousse.step(1 / 60, env);
  assert.ok(Math.abs(pousse.speed() - 60) < 1, `speed ≈ 60 m/s (THRUST_MAIN ${Cfg.Ship.THRUST_MAIN})`);
  assert.ok(pousse.position.distanceTo(pousse.state.position) < 1e-9, "groupe sur state.position");
  assert.ok(pousse.quaternion.angleTo(pousse.state.quaternion) < 1e-9, "quaternion du groupe sur state");
  const cruise = new Player(); cruise.setSpeed(100);
  const depart = cruise.state.position.clone();
  for (let step = 0; step < 60; step += 1) cruise.step(1 / 60, env);
  const deplacement = cruise.state.position.clone().sub(depart).length();
  assert.ok(Math.abs(deplacement - 100) < 0.01, `|Δposition| = 100 m (obtenu ${deplacement})`);
});

test("setControls : copie champ par champ (modifier la source ne change rien)", () => {
  const source = /** @type {any} */ (new ShipControls());
  /** @type {readonly [string, number | boolean][]} */
  const champs = [
    ["thrust", 1], ["strafe", -0.5], ["lift", 0.25], ["pitch", 0.75], ["yaw", -1], ["roll", 0.5],
    ["boost", true], ["fire", true], ["missile", true], ["interact", true],
  ];
  for (const [champ, valeur] of champs) source[champ] = valeur;
  const player = new Player();
  const copie = /** @type {any} */ (player.controls);
  player.setControls(source);
  // Modification de la source APRÈS la copie : les champs du joueur doivent rester inchangés.
  for (const [champ, valeur] of champs) source[champ] = typeof valeur === "number" ? 0 : false;
  for (const [champ, valeur] of champs) assert.equal(copie[champ], valeur, `${champ} copié`);
});

test("setSpeed(100) et placeAtTransform : vitesse le long du nez / pose exacte, posé = faux", () => {
  const vitesse = new Player(); vitesse.state.landed = true; vitesse.setSpeed(100);
  assert.ok(Math.abs(vitesse.speed() - 100) < 1e-9, "speed() = 100");
  assert.equal(vitesse.state.landed, false, "posé = faux");
  const nez = new THREE.Vector3(0, 0, 1).applyQuaternion(vitesse.state.quaternion);
  assert.ok(vitesse.state.velocity.clone().normalize().distanceTo(nez) < 1e-9, "vitesse le long du nez");
  const pose = new Player();
  const position = new THREE.Vector3(1200, 300, -450);
  const quaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.7);
  pose.placeAtTransform(position, quaternion);
  assert.ok(pose.position.distanceTo(position) < 1e-9, "position du groupe exacte");
  assert.ok(pose.state.position.distanceTo(position) < 1e-9, "state.position exacte");
  assert.ok(pose.quaternion.angleTo(quaternion) < 1e-9, "quaternion exact");
  assert.equal(pose.state.velocity.length(), 0, "vitesse nulle"); assert.equal(pose.state.landed, false, "en vol");
});

test("step dt = 0 : état inchangé", () => {
  const player = new Player();
  player.placeAtTransform(new THREE.Vector3(1000, 0, 0), new THREE.Quaternion());
  player.setSpeed(50);
  const avant = player.state.position.clone();
  const vitesseAvant = player.state.velocity.clone();
  const quaternionAvant = player.state.quaternion.clone();
  player.step(0, emptyEnv());
  assert.ok(player.state.position.distanceTo(avant) < 1e-12, "position inchangée");
  assert.ok(player.state.velocity.distanceTo(vitesseAvant) < 1e-12, "vitesse inchangée");
  assert.ok(player.state.quaternion.angleTo(quaternionAvant) < 1e-12, "quaternion inchangé");
});

// ---------------------------------------------------------------------------
// M2 (T-0049) : ordre § 8.3 de update(dt, world), contact, événements, dégâts, train.
// ---------------------------------------------------------------------------

test("M2 impacts fatals FA OFF sans heightAt (h = 0) : lâché à 50 m et 100 m/s au sol → crash", () => {
  /** @type {readonly [number, number][]} */ // [altitude de départ (m), vitesse z initiale (−100 = rentrante).
  const cas = [[50, 0], [60, -100]];
  for (const [altitude, vitesse] of cas) {
    events.clear();
    const detruits = /** @type {any[]} */ ([]);
    events.on("player:destroyed", (payload) => detruits.push(payload));
    const player = new Player(); // lon 0 : direction (0,0,1), le centre est vers −z.
    player.placeAt(0, altitude, 0, 0); player.state.flightAssist = false;
    player.state.velocity.set(0, 0, vitesse);
    for (let frame = 0; frame < 600 && player.alive; frame += 1) player.update(1 / 60, flatWorld());
    assert.equal(player.alive, false, `détruit (alt ${altitude}, vz ${vitesse}) : > 10 m/s radiaux`);
    assert.equal(detruits.length, 1, "player:destroyed une seule fois");
    assert.equal(detruits[0].cause, "crash"); assert.equal(player.hp, 0, "PV à zéro");
  }
});

test("M2 descente douce lift −1 : se pose sans dégât, player:landed une seule fois", () => {
  events.clear();
  const poses = /** @type {any[]} */ ([]); const degats = /** @type {any[]} */ ([]);
  events.on("player:landed", (payload) => poses.push(payload));
  events.on("player:damaged", (payload) => degats.push(payload));
  const player = new Player(); player.placeAt(0, 20, 0, 0); player.state.gearDown = true;
  const controls = new ShipControls(); controls.lift = -1;
  player.setControls(controls);
  const world = reliefWorld(0);
  for (let frame = 0; frame < 1200 && !player.state.landed; frame += 1) player.update(1 / 60, world);
  assert.equal(player.state.landed, true, "posé");
  assert.equal(poses.length, 1, "player:landed émis une seule fois");
  assert.equal(poses[0].planet, 0); assert.equal(poses[0].onPad, false);
  assert.equal(degats.length, 0, "aucun dégât"); assert.equal(player.hp, 100);
  // Pas de doublon aux pas suivants (garde wasLanded).
  for (let frame = 0; frame < 60; frame += 1) player.update(1 / 60, world);
  assert.equal(poses.length, 1, "pas de doublon aux pas suivants");
});

test("M2 décollage posé thrust 5 s (FA ON) : player:tookOff une seule fois, altitude ≥ 6 m, 0 dégât", () => {
  events.clear();
  const decoches = /** @type {any[]} */ ([]); const degats = /** @type {any[]} */ ([]);
  events.on("player:tookOff", (payload) => decoches.push(payload));
  events.on("player:damaged", (payload) => degats.push(payload));
  const player = new Player(); player.respawn(0, 0, 0);
  assert.equal(player.state.landed, true, "respawn : posé");
  const controls = new ShipControls(); controls.thrust = 1;
  player.setControls(controls);
  const world = reliefWorld(0);
  for (let frame = 0; frame < 300; frame += 1) player.update(1 / 60, world); // 5 s
  assert.equal(decoches.length, 1, "player:tookOff émis une seule fois");
  assert.equal(decoches[0].planet, 0);
  assert.ok(player.altitudeAboveSurface >= 6, `altitude ≥ 6 m (obtenu ${player.altitudeAboveSurface})`);
  assert.equal(degats.length, 0, "aucun dégât (poussée ×0,15, T-0048)"); assert.equal(player.hp, 100);
});

test("M2 damage : 5 PV → hp 95 + player:damaged ; 0, −1 et mort ignorés", () => {
  events.clear();
  const degats = /** @type {any[]} */ ([]); const detruits = /** @type {any[]} */ ([]);
  events.on("player:damaged", (payload) => degats.push(payload));
  events.on("player:destroyed", (payload) => detruits.push(payload));
  const player = new Player();
  assert.equal(player.hp, 100); assert.equal(player.maxHp, 100);
  player.damage(5, "crash");
  assert.equal(player.hp, 95);
  assert.equal(degats.length, 1); assert.equal(degats[0].amount, 5);
  assert.equal(degats[0].hp, 95); assert.equal(degats[0].cause, "crash");
  player.damage(0, "crash"); player.damage(-1, "crash");
  assert.equal(degats.length, 1, "0 et −1 ignorés"); assert.equal(player.hp, 95);
  player.damage(200, "crash");
  assert.equal(player.hp, 0); assert.equal(player.alive, false);
  assert.equal(detruits.length, 1); assert.equal(detruits[0].cause, "crash");
  player.damage(5, "crash");
  assert.equal(degats.length, 2, "mort → damage ignoré (pas de 3e événement)");
  assert.equal(player.hp, 0);
});

test("M2 train : toggleGear inverse en vol sans effet posé ; rentré automatique au-dessus de 40 m", () => {
  const player = new Player();
  assert.equal(player.state.gearDown, false);
  player.toggleGear(); assert.equal(player.state.gearDown, true, "sorti en vol");
  player.toggleGear(); assert.equal(player.state.gearDown, false, "rentré en vol");
  player.state.landed = true; player.state.gearDown = true;
  player.toggleGear(); assert.equal(player.state.gearDown, true, "posé : sans effet");
  const world = flatWorld();
  const haut = new Player(); haut.placeAt(0, 50, 0, 0); // h = 0 → sol(7,95) + 50 > 40.
  haut.state.gearDown = true; haut.update(1 / 60, world);
  assert.equal(haut.state.gearDown, false, "rentré au-dessus de 40 m");
  const bas = new Player(); bas.placeAt(0, 30, 0, 0); // sol(7,95) + 30 ≈ 38 < 40.
  bas.state.gearDown = true; bas.update(1 / 60, world);
  assert.equal(bas.state.gearDown, true, "inchangé en dessous de 40 m");
});

test("M2 espace (planet null, heightAt absent) : h = 0, pas de contact, altitudeAboveSurface Infinity", () => {
  const recu = /** @type {any[]} */ ([]);
  countPlayerEvents(recu);
  const player = new Player();
  // (0, 5000, 0) : à plus de SOI_RADIUS (3000 m) de chaque centre → aucune planète.
  player.placeAtTransform(new THREE.Vector3(0, 5000, 0), new THREE.Quaternion());
  for (let frame = 0; frame < 60; frame += 1) player.update(1 / 60, flatWorld());
  assert.equal(player.nearestPlanet, null); assert.equal(player.altitude, Infinity);
  assert.equal(player.altitudeAboveSurface, Infinity, "resolveContact non appelé (étape 4 conditionnée)");
  assert.equal(player.verticalSpeed, 0); assert.equal(recu.length, 0, "aucun événement player:* en espace");
});

test("M2 aucune allocation par frame : podDemand, state et controls conservent leur identité", () => {
  const player = new Player();
  player.placeAt(0, 50, 0, 0);
  const { podDemand: demand, state, controls } = player;
  player.update(1 / 60, flatWorld()); player.update(1 / 60, flatWorld());
  assert.equal(player.podDemand, demand, "podDemand préalloué (jamais recréé)");
  assert.equal(player.state, state, "state identique"); assert.equal(player.controls, controls, "controls identique");
});

test("M2 dt = 0 : aucun changement d'état ni d'événement", () => {
  const recu = /** @type {any[]} */ ([]);
  countPlayerEvents(recu);
  const player = new Player(); player.placeAt(0, 50, 0, 0); player.setSpeed(30);
  const avant = player.state.position.clone();
  const vitesseAvant = player.state.velocity.clone();
  const quaternionAvant = player.state.quaternion.clone(); const boostAvant = player.state.boostRemaining;
  player.update(0, flatWorld());
  assert.ok(player.state.position.distanceTo(avant) < 1e-12, "position inchangée");
  assert.ok(player.state.velocity.distanceTo(vitesseAvant) < 1e-12, "vitesse inchangée");
  assert.ok(player.state.quaternion.angleTo(quaternionAvant) < 1e-12, "quaternion inchangé");
  assert.equal(player.state.boostRemaining, boostAvant); assert.equal(player.state.landed, false);
  assert.equal(recu.length, 0, "aucun événement");
});

test("M2 respawn : PV pleins, vivant, posé sur son train, vitesse et boost réinitialisés", () => {
  const player = new Player(); player.damage(60, "crash");
  player.state.boostRemaining = 0; player.state.boostDepleted = true;
  player.respawn(0, 10, 20);
  assert.equal(player.hp, 100); assert.equal(player.alive, true);
  assert.equal(player.state.landed, true, "posé"); assert.equal(player.state.gearDown, true, "train sorti");
  assert.equal(player.state.velocity.length(), 0, "vitesse nulle");
  assert.equal(player.state.boostRemaining, Cfg.Ship.BOOST_DURATION);
  assert.equal(player.state.boostDepleted, false); assert.equal(player.lastContact, "landed");
  const direction = player.state.position.clone().normalize();
  const sol = Math.max(ReliefRawSim.heightAt(0, direction), 0);
  const attendu = Cfg.Planet.RADIUS + sol + Cfg.Landing.GEAR_HEIGHT;
  assert.ok(Math.abs(player.state.position.length() - attendu) < 0.01, "posé à R + sol + hauteur du train");
});
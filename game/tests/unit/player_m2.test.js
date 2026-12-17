// Tests du vaisseau joueur — partie M2 (T-0049, S2 § 8.3 : ordre de update, gravité, dégâts, contact,
// événements, train, dt = 0, aucune allocation par frame). La partie M1 vit dans player.test.js.
// Logique pure, sans DOM. Contrainte usine : 300 lignes → asserts groupés par ligne quand ça tient en 120 col.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { Cfg } from "../../src/core/cfg.js";
import { events } from "../../src/core/events.js";
import { Ids } from "../../src/core/ids.js";
import { ShipControls } from "../../src/core/types/ship_controls.js";
import { ReliefRawSim } from "../../src/sim/relief_raw_sim.js";
import { Player } from "../../src/entities/player.js";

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
    assert.equal(detruits[0].cause, Ids.DamageCause.CRASH); assert.equal(player.hp, 0, "PV à zéro");
  }
});

/**
 * Vitesse radiale au contact d'une chute de 50 m, FA OFF. ANCRE MESURÉE (run_check, pas un calcul) :
 * −19,4 m/s ±2 (ouvrier : −19,35 dans la boucle de pas au pas fatal ; ≈ −19,5 au pas du contact).
 * FlightSim.step (étape g) applique v ×= (1 − drag·dt) avec drag = lerp(dragSpace 0, Cfg.Ship.DRAG_ATMO 0,4,
 * densité) et densité = exp(−alt / Cfg.Air.SCALE_HEIGHT 160) : la vitesse limite g/drag ≈ 19–22,5 m/s est
 * atteinte avant le contact. La chute libre √(2 × 9 × 49,4) ≈ 29,82 m/s (et l'ancienne ancre −29,47, à la fois
 * ignorante de la traînée et glissande arithmétique) est INATTEIGNABLE en atmosphère : la traînée reste active.
 */
test("M2 contact fatal : vitesse radiale ≈ −19,4 m/s ±2 (traînée atmosphérique, pas chute libre 29,8)", () => {
  const player = new Player(); // lat 0 / lon 0 : direction radiale = (0,0,1), « vy » = vitesse radiale.
  player.placeAt(0, 50, 0, 0); player.state.flightAssist = false;
  const radiale = player.state.position.clone().sub(Cfg.Planet.PLANETS[0].position).normalize();
  let vyContact = Number.NaN; let frame = 0;
  for (; frame < 600 && player.alive; frame += 1) {
    const vy = player.state.velocity.dot(radiale); // capturé AVANT chaque player.update.
    player.update(1 / 60, flatWorld());
    if (!player.alive) vyContact = vy;
  }
  assert.equal(player.alive, false, `crash au pas ${frame} (chute de 50 m, FA OFF)`);
  assert.ok(Math.abs(vyContact + 19.4) <= 2,
    `vy au contact = ${vyContact.toFixed(2)} m/s, hors tolérance (ancre −19,4 ±2) : drag = ` +
    `lerp(0, Cfg.Ship.DRAG_ATMO 0,4, densité), densité = exp(−alt/160), vitesse limite g/drag ≈ 19–22,5 m/s ; ` +
    `la chute libre √(2×9×49,4) ≈ 29,82 m/s est inatteignable en atmosphère (traînée active)`);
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
  player.damage(5, Ids.DamageCause.CRASH);
  assert.equal(player.hp, 95);
  assert.equal(degats.length, 1); assert.equal(degats[0].amount, 5);
  assert.equal(degats[0].hp, 95); assert.equal(degats[0].cause, Ids.DamageCause.CRASH);
  player.damage(0, Ids.DamageCause.CRASH); player.damage(-1, Ids.DamageCause.CRASH);
  assert.equal(degats.length, 1, "0 et −1 ignorés"); assert.equal(player.hp, 95);
  player.damage(200, Ids.DamageCause.CRASH);
  assert.equal(player.hp, 0); assert.equal(player.alive, false);
  assert.equal(detruits.length, 1); assert.equal(detruits[0].cause, Ids.DamageCause.CRASH);
  player.damage(5, Ids.DamageCause.CRASH);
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

test("M2 aucune allocation par frame : podDemand, state, controls et internes gardent leur identité", () => {
  const player = new Player();
  player.placeAt(0, 50, 0, 0);
  const { podDemand: demand, state, controls } = player;
  const env = player._env; const contact = player._contact;
  const effectives = player._effectiveControls; const mem = player._mem;
  player.update(1 / 60, flatWorld()); player.update(1 / 60, flatWorld());
  assert.equal(player.podDemand, demand, "podDemand préalloué (jamais recréé)");
  assert.equal(player.state, state, "state identique"); assert.equal(player.controls, controls, "controls identique");
  assert.equal(player._env, env, "_env préalloué"); assert.equal(player._contact, contact, "_contact préalloué");
  assert.equal(player._effectiveControls, effectives, "_effectiveControls préalloué");
  assert.equal(player._mem, mem, "_mem préalloué");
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
  const player = new Player(); player.damage(60, Ids.DamageCause.CRASH);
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
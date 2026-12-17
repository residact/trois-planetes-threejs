// Tests de landing (S2 § 6, ticket T-0047) : exemples chiffrés du ticket, valeurs attendues = celles du ticket.
// h et la normale sont fournis par l'appelant (spec § 0.7) : le banc d'essai place directement position et r.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { altitudeAboveSurface, autoRetractGear, resolveContact, verticalSpeed } from "../../src/sim/landing.js";
import { ShipState } from "../../src/core/types/ship_state.js";
import { Cfg } from "../../src/core/cfg.js";

const DT = 1 / 60;
const R = Cfg.Planet.RADIUS;
const UP = new THREE.Vector3(0, 1, 0);

/** @returns {import("../../src/sim/landing.js").ContactResult} */
function freshOut() {
  return { kind: "none", damage: 0, impactSpeed: 0 };
}

/**
 * État de vaisseau posé sur un banc d'essai : position sur l'axe +Y à la distance r donnée.
 * @param {number} r distance au centre (m)
 * @returns {ShipState}
 */
function stateAt(r) {
  const state = new ShipState();
  state.position.set(0, r, 0);
  return state;
}

// ---- 1. altitudeAboveSurface -------------------------------------------------

test("altitudeAboveSurface : sol immergé (h = −5) à la mer → altitude 0", () => {
  assert.equal(altitudeAboveSurface(R, R, -5), 0);
});

test("altitudeAboveSurface : sol sec, relief h soustrait (r − (R + h))", () => {
  // Spec § 6.2 : « sur le sol = r − (R + h) » → 1010 − (1000 + 5) = 5 (l'exemple chiffré du ticket, 10,
  // correspond à r − R ; la spec fait foi).
  assert.equal(altitudeAboveSurface(R, R + 10, 5), 5);
  assert.equal(altitudeAboveSurface(R, R + 10, -5), 10);
});

test("altitudeAboveSurface : relief partiellement franchi → (1000, 1002.5, 2) = 0.5", () => {
  assert.ok(Math.abs(altitudeAboveSurface(R, R + 2.5, 2) - 0.5) < 1e-9);
});

// ---- 2. verticalSpeed ---------------------------------------------------------

test("verticalSpeed : descente radiale à −9 m/s → −9", () => {
  const state = new ShipState();
  state.velocity.set(0, -9, 0);
  assert.equal(verticalSpeed(state, UP), -9);
});

test("verticalSpeed : vitesse purement tangentielle → 0", () => {
  const state = new ShipState();
  state.velocity.set(3, 0, 4);
  assert.equal(verticalSpeed(state, UP), 0);
});

// ---- 3. déjà posé : recalage et immobilité -----------------------------------

test("déjà posé : recalé à R + h + GEAR_HEIGHT, vitesse nulle, kind landed", () => {
  const state = stateAt(R + 5);
  state.landed = true;
  state.velocity.set(2, 0, 0);
  const out = freshOut();
  const returned = resolveContact(state, R, R + 5, 2, UP, DT, out);
  assert.equal(returned, out); // même objet renvoyé (out réutilisé par l'appelant)
  assert.equal(out.kind, "landed");
  assert.ok(Math.abs(state.position.y - (R + 2 + Cfg.Landing.GEAR_HEIGHT)) < 1e-9);
  assert.equal(state.velocity.length(), 0);
});

// ---- 4. atterrissage réussi ----------------------------------------------------

test("atterrissage : 3 m/s, train sorti, droit → landed, recalé sur le train, v = 0", () => {
  const state = stateAt(R + 1.5); // r < R + h + 1.75
  state.gearDown = true;
  state.velocity.set(0, -3, 0);
  const out = freshOut();
  resolveContact(state, R, R + 1.5, 0, UP, DT, out);
  assert.equal(out.kind, "landed");
  assert.equal(state.landed, true);
  assert.ok(Math.abs(state.position.y - (R + Cfg.Landing.GEAR_HEIGHT)) < 1e-9);
  assert.equal(state.velocity.length(), 0);
});

// ---- 5. train rentré à faible vitesse → bounce avec dégât minimum ---------------

test("bounce : train rentré à 2 m/s → dégât MIN_DAMAGE, remonté à R + h + bellyHeight", () => {
  const state = stateAt(R + 0.5); // r < R + h + 0.6
  state.gearDown = false;
  state.velocity.set(0, -2, 0);
  const out = freshOut();
  resolveContact(state, R, R + 0.5, 0, UP, DT, out);
  assert.equal(out.kind, "bounce");
  assert.equal(out.damage, Math.max(Cfg.Landing.MIN_DAMAGE, (2 - Cfg.Landing.MAX_SPEED) * Cfg.Landing.DAMAGE_PER_MS));
  assert.equal(out.damage, 5); // (2 − 6) × 5 = −20 → plancher 5
  // Composante normale entrante inversée et amortie : vy = −2 + 1,3 × 2 = +0,6
  assert.ok(Math.abs(state.velocity.y - 0.6) < 1e-9);
  assert.ok(Math.abs(state.position.y - (R + Cfg.Landing.BELLY_HEIGHT)) < 1e-9);
  assert.equal(state.landed, false);
});

// ---- 6. impacts rapides ---------------------------------------------------------

test("bounce : 8 m/s train sorti → dégât (8 − 6) × 5 = 10, rebond radial positif", () => {
  const state = stateAt(R + 1.5);
  state.gearDown = true;
  state.velocity.set(0, -8, 0);
  const out = freshOut();
  resolveContact(state, R, R + 1.5, 0, UP, DT, out);
  assert.equal(out.kind, "bounce");
  assert.ok(Math.abs(out.damage - (8 - Cfg.Landing.MAX_SPEED) * Cfg.Landing.DAMAGE_PER_MS) < 1e-9);
  assert.ok(Math.abs(out.damage - 10) < 1e-9);
  assert.ok(state.velocity.y > 0, "rebond radial positif");
});

test("détruit : vitesse TOTALE 11,31 m/s > DESTROY_SPEED → destroyed, dégât Infinity", () => {
  const state = stateAt(R + 1);
  state.gearDown = true;
  state.velocity.set(8, 8, 0); // |v| = 11,31 : la tangentielle compte
  const out = freshOut();
  resolveContact(state, R, R + 1, 0, UP, DT, out);
  assert.equal(out.kind, "destroyed");
  assert.equal(out.damage, Infinity);
  assert.ok(Math.abs(out.impactSpeed - Math.hypot(8, 8)) < 1e-9);
});

// ---- 7. inclinaison excessive -----------------------------------------------------

test("bounce : incliné de 40° > MAX_TILT même à 2 m/s → jamais landed", () => {
  const state = stateAt(R + 1);
  state.gearDown = true;
  state.velocity.set(0, -2, 0);
  state.quaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), THREE.MathUtils.degToRad(40));
  const out = freshOut();
  resolveContact(state, R, R + 1, 0, UP, DT, out);
  assert.equal(out.kind, "bounce");
  assert.equal(state.landed, false);
});

// ---- 8. eau ---------------------------------------------------------------------------

test("drowned : r < rayon → noyade, dégât Infinity", () => {
  const state = stateAt(R - 1);
  const out = freshOut();
  resolveContact(state, R, R - 1, -10, UP, DT, out);
  assert.equal(out.kind, "drowned");
  assert.equal(out.damage, Infinity);
});

test("eau : impact radial entrant > DESTROY_SPEED → destroyed", () => {
  const state = stateAt(R + 0.3);
  state.velocity.set(0, -11, 0);
  const out = freshOut();
  resolveContact(state, R, R + 0.3, -10, UP, DT, out);
  assert.equal(out.kind, "destroyed");
  assert.equal(out.damage, Infinity);
});

test("eau douce : dégât WATER_DPS × dt, traînée, composante radiale entrante annulée", () => {
  const state = stateAt(R + 0.3);
  state.velocity.set(2, -2, 0);
  const out = freshOut();
  resolveContact(state, R, R + 0.3, -10, UP, DT, out);
  assert.equal(out.kind, "water");
  assert.ok(Math.abs(out.damage - Cfg.Landing.WATER_DPS * DT) < 1e-9);
  // Traînée : v ×= 1 − 3/60 = 0,95 ; puis composante radiale (−1,9) annulée → (1,9, 0, 0).
  assert.ok(Math.abs(state.velocity.x - 2 * (1 - Cfg.Landing.WATER_DRAG * DT)) < 1e-9);
  assert.ok(Math.abs(state.velocity.y) < 1e-9);
});

// ---- 9. loin du sol, posé immobile, rentrée du train --------------------------------

test("loin du sol : kind none, dégât 0, impactSpeed 0", () => {
  const state = stateAt(R + 10);
  state.velocity.set(0, -1, 0);
  const out = freshOut();
  resolveContact(state, R, R + 10, 0, UP, DT, out);
  assert.equal(out.kind, "none");
  assert.equal(out.damage, 0);
  assert.equal(out.impactSpeed, 0);
});

test("autoRetractGear : 50 m → train rangé ; 30 m → inchangé", () => {
  const state = new ShipState();
  state.gearDown = true;
  autoRetractGear(state, 50);
  assert.equal(state.gearDown, false);
  state.gearDown = true;
  autoRetractGear(state, 30);
  assert.equal(state.gearDown, true);
});

// ---- 10. cas limites : dt = 0, vitesse nulle -------------------------------------------

test("dt = 0 : dégât d'eau nul, aucune division par zéro", () => {
  const state = stateAt(R + 0.3);
  state.velocity.set(0, -2, 0);
  const out = freshOut();
  resolveContact(state, R, R + 0.3, -10, UP, 0, out);
  assert.equal(out.kind, "water");
  assert.equal(out.damage, 0);
  assert.ok(Number.isFinite(state.velocity.x) && Number.isFinite(state.velocity.y));
});

test("rebond à vitesse nulle : dégât MIN_DAMAGE, ni NaN dans le tilt ni le rebond", () => {
  const state = stateAt(R + 0.3);
  state.gearDown = false;
  state.velocity.set(0, 0, 0);
  const out = freshOut();
  resolveContact(state, R, R + 0.3, 0, UP, DT, out);
  assert.equal(out.kind, "bounce");
  assert.equal(out.damage, Cfg.Landing.MIN_DAMAGE);
  assert.ok(Math.abs(state.velocity.y) < 1e-9);
  assert.ok(Number.isFinite(state.position.y));
});
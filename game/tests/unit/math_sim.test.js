import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { MathSim } from "../../src/sim/math_sim.js";

// Helpers mathématiques (S2 § 0.2) : valeurs attendues = exemples chiffrés du ticket, jamais du code testé.

test("clampRange : borne entre a et b, bornes échangées si a > b", () => {
  assert.equal(MathSim.clampRange(5, 10, 0), 5);
  assert.equal(MathSim.clampRange(12, 0, 10), 10);
});

test("lerpUnclamped : interpolation non bornée, t > 1 autorisé", () => {
  assert.equal(MathSim.lerpUnclamped(0, 10, 1.5), 15);
});

test("smoothStep : 0,5 au milieu ; 0 sous edge0 ; 1 au-dessus de edge1", () => {
  assert.ok(Math.abs(MathSim.smoothStep(0, 1, 0.5) - 0.5) < 1e-9);
  assert.equal(MathSim.smoothStep(0, 1, -1), 0);
  assert.equal(MathSim.smoothStep(0, 1, 2), 1);
});

test("smoothStep : cas dégénéré edge0 == edge1", () => {
  assert.equal(MathSim.smoothStep(1, 1, 0.5), 0);
  assert.equal(MathSim.smoothStep(1, 1, 1), 1);
  assert.equal(MathSim.smoothStep(1, 1, 2), 1);
});

test("approach : avance au plus maxDelta vers target, sans dépasser", () => {
  assert.equal(MathSim.approach(0, 5, 2), 2);
  assert.equal(MathSim.approach(0, 5, 10), 5);
  assert.equal(MathSim.approach(3, 3, 2), 3);
});

test("approach : descente négative symétrique", () => {
  assert.equal(MathSim.approach(10, -4, 3), 7);
});

test("angleBetween : π/2 entre deux axes orthogonaux", () => {
  const angle = MathSim.angleBetween(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
  assert.ok(Math.abs(angle - Math.PI / 2) < 1e-9);
});

test("angleBetween : 0 si l'un des vecteurs est nul", () => {
  assert.equal(MathSim.angleBetween(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0)), 0);
  assert.equal(MathSim.angleBetween(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 0)), 0);
});

test("angleBetween : antiparallèles → π", () => {
  const angle = MathSim.angleBetween(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-3, 0, 0));
  assert.ok(Math.abs(angle - Math.PI) < 1e-9);
});

test("angleBetween : même direction → 0", () => {
  const angle = MathSim.angleBetween(new THREE.Vector3(2, 0, 0), new THREE.Vector3(7, 0, 0));
  assert.ok(Math.abs(angle) < 1e-9);
});

test("anyPerpendicular : produit scalaire ~0 et norme 1", () => {
  const v = new THREE.Vector3(1, 2, -3);
  const out = new THREE.Vector3();
  MathSim.anyPerpendicular(v, out);
  assert.ok(Math.abs(v.dot(out)) <= 1e-9);
  assert.ok(Math.abs(out.length() - 1) < 1e-9);
});

test("anyPerpendicular : axe presque sur X → règle de secours (0,1,0), toujours ⟂ et unitaire", () => {
  const v = new THREE.Vector3(10, 0.1, 0);
  const out = new THREE.Vector3();
  MathSim.anyPerpendicular(v, out);
  assert.ok(Math.abs(v.dot(out)) <= 1e-9);
  assert.ok(Math.abs(out.length() - 1) < 1e-9);
});

test("anyPerpendicular : v nul → out inchangé", () => {
  const out = new THREE.Vector3(4, 5, 6);
  const returned = MathSim.anyPerpendicular(new THREE.Vector3(0, 0, 0), out);
  assert.deepEqual(out.toArray(), [4, 5, 6]);
  assert.equal(returned, out);
});

test("rotateTowards : rotation bornée à maxAngle, norme conservée", () => {
  const v = new THREE.Vector3(1, 0, 0);
  const target = new THREE.Vector3(0, 1, 0);
  const out = new THREE.Vector3();
  MathSim.rotateTowards(v, target, 0.3, out);
  const appliedAngle = MathSim.angleBetween(v, out);
  assert.ok(appliedAngle <= 0.3 + 1e-9, `angle appliqué ${appliedAngle} ≤ maxAngle`);
  assert.ok(Math.abs(out.length() - 1) < 1e-9);
  assert.ok(MathSim.angleBetween(out, target) > 0, "pas encore atteint la cible");
});

test("rotateTowards : déjà aligné (angle ≤ maxAngle) → direction de la cible", () => {
  const v = new THREE.Vector3(2, 0, 0);
  const target = new THREE.Vector3(0, 1, 0);
  const out = new THREE.Vector3();
  MathSim.rotateTowards(v, target, Math.PI, out);
  const expected = target.clone().multiplyScalar(2);
  assert.ok(out.distanceTo(expected) < 1e-9);
});

test("rotateTowards : antiparallèle → tour sur un perpendiculaire, angle ≤ maxAngle", () => {
  const v = new THREE.Vector3(1, 0, 0);
  const target = new THREE.Vector3(-1, 0, 0);
  const out = new THREE.Vector3();
  MathSim.rotateTowards(v, target, 0.5, out);
  assert.ok(MathSim.angleBetween(v, out) <= 0.5 + 1e-9);
  assert.ok(Math.abs(out.length() - 1) < 1e-9);
});

test("rotateTowards : v ou targetDir nul → v inchangé", () => {
  const v = new THREE.Vector3(1, 2, 3);
  const out = new THREE.Vector3();
  MathSim.rotateTowards(v, new THREE.Vector3(0, 0, 0), 0.5, out);
  assert.equal(out.distanceTo(v), 0);
  MathSim.rotateTowards(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), 0.5, out);
  assert.equal(out.lengthSq(), 0);
});

test("integrateRotation : ω=(0,1,0), dt=1 sur q identique → (cos 1, 0, −sin 1)", () => {
  const q = new THREE.Quaternion();
  const out = new THREE.Quaternion();
  MathSim.integrateRotation(q, new THREE.Vector3(0, 1, 0), 1, out);
  const rotated = new THREE.Vector3(1, 0, 0).applyQuaternion(out);
  assert.ok(Math.abs(rotated.x - Math.cos(1)) < 1e-9);
  assert.ok(Math.abs(rotated.y) < 1e-9);
  assert.ok(Math.abs(rotated.z + Math.sin(1)) < 1e-9);
});

test("integrateRotation : ω nul → q inchangé (normalisé)", () => {
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.7);
  const out = new THREE.Quaternion();
  MathSim.integrateRotation(q, new THREE.Vector3(0, 0, 0), 1, out);
  assert.ok(out.angleTo(q) < 1e-9);
});

test("integrateRotation : 10 000 pas avec ω variable → |q| − 1 ≤ 1e-9", () => {
  const rng = MathSim.mulberry32(42);
  const q = new THREE.Quaternion();
  const out = new THREE.Quaternion();
  const omega = new THREE.Vector3();
  for (let step = 0; step < 10000; step += 1) {
    omega.set(rng() * 4 - 2, rng() * 4 - 2, rng() * 4 - 2);
    MathSim.integrateRotation(q, omega, 1 / 60, out);
    q.copy(out);
  }
  assert.ok(Math.abs(q.length() - 1) <= 1e-9);
});

test("mulberry32 : valeurs dans [0, 1)", () => {
  const rng = MathSim.mulberry32(7);
  for (let draw = 0; draw < 100; draw += 1) {
    const value = rng();
    assert.ok(value >= 0 && value < 1, `tirage ${value} dans [0, 1)`);
  }
});

test("mulberry32 : graines différentes → premier tirage différent", () => {
  assert.notEqual(MathSim.mulberry32(1337)(), MathSim.mulberry32(4242)());
});

test("mulberry32 : même graine deux fois → mêmes 5 valeurs", () => {
  const first = MathSim.mulberry32(1337);
  const second = MathSim.mulberry32(1337);
  for (let draw = 0; draw < 5; draw += 1) {
    assert.equal(first(), second());
  }
});
// Tests de ChaseCamera (ticket T-0014) : valeurs du ticket, jamais recalculées avec le code testé.
// Règles vérifiées : position rigide (pas de ressort, 05-lecons § 3), retard d'orientation seul,
// point de visée, élan, FOV, freeze.

import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { ChaseCamera } from "../../src/entities/chase_camera.js";
import { Cfg } from "../../src/core/cfg.js";

const DEG1 = Math.PI / 180;

/** Caméra de test aux réglages Cfg.Render. */
function makeCamera() {
  return new THREE.PerspectiveCamera(Cfg.Render.FOV, 16 / 9, 0.1, 2000);
}

/**
 * Orientation voulue déduite du CONTRAT (règles 2 et 3) : la caméra est derrière le vaisseau
 * (0, FOLLOW_HEIGHT, −FOLLOW_DISTANCE en local) et regarde targetPos + avant×LOOK_AHEAD + haut×LOOK_HEIGHT.
 * Recalculée ici, indépendamment de l'implémentation.
 * @param {THREE.Vector3} targetPos
 * @param {THREE.Quaternion} targetQuat
 * @returns {THREE.Quaternion}
 */
function desiredQuatFor(targetPos, targetQuat) {
  const localOffset = new THREE.Vector3(0, Cfg.Camera.FOLLOW_HEIGHT, -Cfg.Camera.FOLLOW_DISTANCE);
  const camPos = targetPos.clone().add(localOffset.applyQuaternion(targetQuat));
  const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(targetQuat);
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(targetQuat);
  const lookPoint = targetPos.clone()
    .addScaledVector(forward, Cfg.Camera.LOOK_AHEAD)
    .addScaledVector(up, Cfg.Camera.LOOK_HEIGHT);
  const matrix = new THREE.Matrix4().lookAt(camPos, lookPoint, up);
  return new THREE.Quaternion().setFromRotationMatrix(matrix);
}

test("snap = true, cible à l'origine : caméra exactement derrière (0, 6, −24)", () => {
  const camera = makeCamera();
  const chase = new ChaseCamera(camera);
  const quat = new THREE.Quaternion();
  chase.updateView(new THREE.Vector3(0, 0, 0), quat, 1 / 60, true);
  assert.ok(Math.abs(camera.position.x - 0) < 0.5);
  assert.ok(Math.abs(camera.position.y - 6) < 0.5);
  assert.ok(Math.abs(camera.position.z - -24) < 0.5);
  // Aucune orientation en retard : alignée sur la posture voulue.
  assert.ok(camera.quaternion.angleTo(desiredQuatFor(new THREE.Vector3(), quat)) < 1e-6);
});

test("retard d'orientation : < 90° après 1 frame, < 1° après 120 frames", () => {
  const camera = makeCamera();
  const chase = new ChaseCamera(camera);
  const targetPos = new THREE.Vector3();
  const identity = new THREE.Quaternion();
  chase.updateView(targetPos, identity, 1 / 60, true); // initialisation

  // Rotation cible de 90° autour de Y.
  const rotated = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
  chase.updateView(targetPos, rotated, 1 / 60, false);
  const desired = desiredQuatFor(targetPos, rotated);
  const lagAfterOneFrame = camera.quaternion.angleTo(desired) / DEG1;
  assert.ok(lagAfterOneFrame > 0, "l'orientation a bien un retard");
  assert.ok(lagAfterOneFrame < 90, `retard ${lagAfterOneFrame}° < 90°`);

  for (let frame = 0; frame < 119; frame++) {
    chase.updateView(targetPos, rotated, 1 / 60, false);
  }
  const residualDeg = camera.quaternion.angleTo(desired) / DEG1;
  assert.ok(residualDeg < 1, `convergence < 1° (résidu ${residualDeg}°)`);
});

test("150 m/s pendant 600 frames : pas de dérive (|cam − cible| ≤ 40 m)", () => {
  const camera = makeCamera();
  const chase = new ChaseCamera(camera);
  const targetPos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const dt = 1 / 60;
  chase.updateView(targetPos, quat, dt, true);
  for (let frame = 0; frame < 600; frame++) {
    targetPos.z += 150 * dt; // le vaisseau file vers l'avant (+Z)
    chase.updateView(targetPos, quat, dt, false);
    const distance = camera.position.distanceTo(targetPos);
    assert.ok(distance <= 40, `dérive ${distance} m à la frame ${frame}`);
  }
});

test("FOV : boost à vitesse max → cible 96 (> 90) ; freinage → cible 62 (< 70)", () => {
  const camera = makeCamera();
  const chase = new ChaseCamera(camera);
  const targetPos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const dt = 1 / 60;
  chase.updateView(targetPos, quat, dt, true);

  chase.setFeedback(1, true, 0); // 70 + 10 + 16 = 96
  for (let frame = 0; frame < 120; frame++) chase.updateView(targetPos, quat, dt, false);
  assert.ok(camera.fov > 90, `fov ${camera.fov} > 90 en boost à vitesse max`);

  chase.setFeedback(0, false, 1); // 70 − 8 = 62
  for (let frame = 0; frame < 120; frame++) chase.updateView(targetPos, quat, dt, false);
  assert.ok(camera.fov < 70, `fov ${camera.fov} < 70 au freinage`);
  assert.ok(Math.abs(camera.fov - 62) < 1, `fov converge vers 62 (${camera.fov})`);
});

test("élan : boost recule (surge → 1), freinage avance (surge → −1, distance ≥ 4 m)", () => {
  const camera = makeCamera();
  const chase = new ChaseCamera(camera);
  const targetPos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const dt = 1 / 60;
  chase.updateView(targetPos, quat, dt, true);

  chase.setFeedback(1, true, 0);
  for (let frame = 0; frame < 120; frame++) chase.updateView(targetPos, quat, dt, false);
  assert.ok(Math.abs(chase.surge - 1) < 0.01, `surge ${chase.surge} → 1 en boost`);
  const boostedDistance = camera.position.distanceTo(targetPos);
  assert.ok(Math.abs(boostedDistance - Math.hypot(6, 24 + 5)) < 0.5, `distance boost ${boostedDistance}`);

  chase.setFeedback(0, false, 1);
  for (let frame = 0; frame < 120; frame++) chase.updateView(targetPos, quat, dt, false);
  assert.ok(Math.abs(chase.surge + 1) < 0.01, `surge ${chase.surge} → −1 au freinage`);
  const brakedDistance = camera.position.distanceTo(targetPos);
  assert.ok(brakedDistance >= 4, `distance ${brakedDistance} ≥ 4 m au freinage`);
  assert.ok(Math.abs(brakedDistance - Math.hypot(6, 24 - 9)) < 0.5, `distance freinage ${brakedDistance}`);
});

test("freeze : updateView inerté, isFrozen vrai, unfreeze recalcule sans interpolation", () => {
  const camera = makeCamera();
  const chase = new ChaseCamera(camera);
  const quat = new THREE.Quaternion();
  chase.updateView(new THREE.Vector3(), quat, 1 / 60, true);
  const frozenPos = camera.position.clone();

  chase.freeze();
  assert.equal(chase.isFrozen(), true);
  chase.updateView(new THREE.Vector3(100, 0, 0), quat, 1 / 60, false);
  assert.ok(camera.position.distanceTo(frozenPos) < 1e-9, "figée : position inchangée");

  chase.unfreeze();
  assert.equal(chase.isFrozen(), false);
  // Reprise : position recalculée derrière la NOUVELLE cible (pas interpolée depuis l'ancien état).
  const newTarget = new THREE.Vector3(100, 0, 0);
  chase.updateView(newTarget, quat, 1 / 60, false);
  const expected = newTarget.clone().add(new THREE.Vector3(0, 6, -24));
  assert.ok(camera.position.distanceTo(expected) < 0.5, `reprise sans saut (${camera.position})`);
  assert.ok(camera.quaternion.angleTo(desiredQuatFor(newTarget, quat)) < 1e-6, "orientation alignée");
});

test("dt = 0 : aucune modification", () => {
  const camera = makeCamera();
  const chase = new ChaseCamera(camera);
  const targetPos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  chase.updateView(targetPos, quat, 1 / 60, true);
  const before = camera.position.clone();
  const beforeQuat = camera.quaternion.clone();

  chase.updateView(new THREE.Vector3(50, 10, 50), quat, 0, false);
  assert.ok(camera.position.distanceTo(before) < 1e-9, "position inchangée");
  assert.ok(Math.abs(camera.quaternion.angleTo(beforeQuat)) < 1e-9, "orientation inchangée");
});

test("setFeedback : valeurs non finies ou hors bornes → 0..1", () => {
  const camera = makeCamera();
  const chase = new ChaseCamera(camera);
  chase.setFeedback(Number.NaN, false, Number.NaN);
  const targetPos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  chase.updateView(targetPos, quat, 1 / 60, true);
  assert.ok(Math.abs(camera.fov - Cfg.Render.FOV) < 1e-9, `fov neutre ${camera.fov}`);
  assert.ok(Math.abs(chase.surge) < 1e-9);
});
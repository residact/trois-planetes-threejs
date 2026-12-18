// Tests du banc d'essai (ticket T-0024) : heightAt déterministe et borné, zone plate centrale, piste,
// maillage build() (Group « Testbed », terrain (RESOLUTION+1)², dalle de piste). Valeurs attendues dérivées
// du CONTRAT (Cfg.Testbed), jamais recalculées avec le code testé.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { Cfg } from "../../src/core/cfg.js";
import { Testbed } from "../../src/testbed/testbed.js";

const T = Cfg.Testbed;

/**
 * 100 points déterministes répartis sur le terrain (grille 10 × 10 échelonnée).
 * @returns {Array<{ x: number, z: number }>}
 */
function samplePoints() {
  const points = [];
  for (let row = 0; row < 10; row += 1) {
    for (let column = 0; column < 10; column += 1) {
      points.push({ x: column * 211 - 950, z: row * 197 - 900 });
    }
  }
  return points;
}

test("heightAt(0, 0) = 0 : le centre de la zone plate est aplati", () => {
  const bed = new Testbed();
  assert.equal(bed.heightAt(0, 0), 0);
});

test("heightAt sur la piste (0, −300) = 0 : la piste est dans la zone plate", () => {
  const bed = new Testbed();
  // La piste s'étend sur RUNWAY_LENGTH/2 dans chaque sens ; z = −RUNWAY_LENGTH/2 est dans la zone plate.
  assert.equal(bed.heightAt(0, -T.RUNWAY_LENGTH / 2), 0);
  assert.equal(bed.heightAt(0, -(T.RUNWAY_LENGTH / 2 - 1)), 0);
});

test("|heightAt(x, z)| ≤ RELIEF_AMPLITUDE sur 100 points", () => {
  const bed = new Testbed();
  for (const { x, z } of samplePoints()) {
    const height = bed.heightAt(x, z);
    assert.ok(Math.abs(height) <= T.RELIEF_AMPLITUDE + 1e-9, `|h(${x}, ${z})| = ${height}`);
  }
});

test("hauteurs hors zone plate dans [0, RELIEF_AMPLITUDE] (bruit normalisé 0..1)", () => {
  const bed = new Testbed();
  const outerRadius = T.FLAT_RADIUS + T.FLAT_BLEND + 1;
  for (const { x, z } of samplePoints()) {
    if (Math.hypot(x, z) <= outerRadius) continue;
    const height = bed.heightAt(x, z);
    assert.ok(height >= 0 && height <= T.RELIEF_AMPLITUDE + 1e-9, `h(${x}, ${z}) = ${height}`);
  }
});

/**
 * 200 points d'ancre pour la borne d'amplitude : grille déterministe (20 × 10) avec le point doré
 * (640, −520) en dernière position.
 * @returns {Array<{ x: number, z: number }>}
 */
function amplitudeAnchorPoints() {
  const points = [];
  for (let row = 0; row < 20; row += 1) {
    for (let column = 0; column < 10; column += 1) {
      if (row === 19 && column === 9) {
        points.push({ x: 640, z: -520 }); // le point doré remplace le dernier point de grille
      } else {
        points.push({ x: column * 211 - 950, z: row * 157 - 700 });
      }
    }
  }
  return points;
}

test("ancre amplitude : |heightAt| ≤ RELIEF_AMPLITUDE + 1e-9 et valeur finie sur 200 points", () => {
  const bed = new Testbed();
  const points = amplitudeAnchorPoints();
  assert.equal(points.length, 200);
  for (const { x, z } of points) {
    const height = bed.heightAt(x, z);
    assert.ok(Number.isFinite(height), `heightAt(${x}, ${z}) = ${height} doit être finie`);
    assert.ok(Math.abs(height) <= T.RELIEF_AMPLITUDE + 1e-9, `|h(${x}, ${z})| = ${height}`);
  }
});

test("ancre zone plate : heightAt = 0 ± 1e-9 à distance ≤ FLAT_RADIUS du centre", () => {
  const bed = new Testbed();
  // Points à distance strictement inférieure à FLAT_RADIUS, puis points exactement à la frontière (300).
  const flatPoints = [[0, 0], [200, 0], [0, -300], [300, 0], [0, 300]];
  for (const [x, z] of flatPoints) {
    assert.ok(Math.hypot(x, z) <= T.FLAT_RADIUS);
    assert.ok(Math.abs(bed.heightAt(x, z)) <= 1e-9, `h(${x}, ${z}) doit être nul dans la zone plate`);
  }
});

test("ancre zones limites : hauteur finie et bornée à FLAT_RADIUS et FLAT_RADIUS + FLAT_BLEND", () => {
  const bed = new Testbed();
  const boundaryPoints = [
    [T.FLAT_RADIUS, 0],
    [0, T.FLAT_RADIUS + T.FLAT_BLEND],
    [T.FLAT_RADIUS + T.FLAT_BLEND, 0],
  ];
  for (const [x, z] of boundaryPoints) {
    const height = bed.heightAt(x, z);
    assert.ok(Number.isFinite(height), `heightAt(${x}, ${z}) = ${height} doit être finie`);
    assert.ok(Math.abs(height) <= T.RELIEF_AMPLITUDE + 1e-9, `|h(${x}, ${z})| = ${height}`);
  }
});

test("ancre valeur dorée : heightAt(640, −520) reste la valeur de référence T-0024", () => {
  const bed = new Testbed();
  // Valeur dorée T-0024, ancre de régression : heightAt(640, −520) calculée UNE fois avec SEED 7.
  // Si elle change, c'est un changement de comportement visible du relief : le discuter, ne pas mettre à jour
  // silencieusement.
  const goldenValue = 38.741262463999995;
  assert.ok(Math.abs(bed.heightAt(640, -520) - goldenValue) < 1e-9);
});

test("même graine, deux instances → heightAt identique ; graines différentes → hauteurs différentes", () => {
  const first = new Testbed(T.SEED);
  const second = new Testbed(T.SEED);
  const other = new Testbed(T.SEED + 1);
  let differences = 0;
  for (const { x, z } of samplePoints()) {
    assert.equal(first.heightAt(x, z), second.heightAt(x, z));
    if (Math.abs(first.heightAt(x, z) - other.heightAt(x, z)) > 1e-9) differences += 1;
  }
  assert.ok(differences > 0, "deux graines différentes doivent produire des reliefs différents");
});

test("build() → Group « Testbed » avec le maillage du terrain et la dalle de piste", () => {
  const bed = new Testbed();
  const group = bed.build();
  assert.ok(group instanceof THREE.Group);
  assert.equal(group.name, "Testbed");

  /** @type {THREE.Mesh[]} */
  const meshes = [];
  group.traverse((object) => {
    if (object instanceof THREE.Mesh) meshes.push(object);
  });
  const terrain = meshes.find((mesh) => mesh.name === "Terrain");
  const runway = meshes.find((mesh) => mesh.name === "Runway");
  assert.ok(terrain !== undefined, "le maillage du terrain doit être présent");
  assert.ok(runway !== undefined, "la dalle de piste doit être présente");

  // Grille du terrain : (RESOLUTION+1)² sommets, hauteurs = heightAt (échantillon).
  const positions = /** @type {THREE.BufferGeometry} */ (terrain.geometry).attributes.position;
  assert.equal(positions.count, (T.RESOLUTION + 1) ** 2);
  // L'attribut de position est un Float32Array : la hauteur stockée est arrondie (tolérance 1e-3).
  const sampleIndex = 12345;
  assert.ok(
    Math.abs(positions.getY(sampleIndex) - bed.heightAt(positions.getX(sampleIndex), positions.getZ(sampleIndex)))
      < 1e-3,
  );

  // Dalle de piste : RUNWAY_WIDTH × RUNWAY_LENGTH au sol, épaisseur RUNWAY_THICKNESS, centrée sur l'origine.
  const runwayGeometry = /** @type {THREE.BoxGeometry} */ (runway.geometry);
  assert.equal(runwayGeometry.parameters.width, T.RUNWAY_WIDTH);
  assert.equal(runwayGeometry.parameters.depth, T.RUNWAY_LENGTH);
  assert.equal(runwayGeometry.parameters.height, T.RUNWAY_THICKNESS);
  assert.equal(runway.position.y, T.RUNWAY_THICKNESS / 2);
});

test("testbed.js enregistre « testbed_ready » et ne contient plus « terrain_ready » (T-0075)", () => {
  const sourcePath = fileURLToPath(new URL("../../src/testbed/testbed.js", import.meta.url));
  const source = readFileSync(sourcePath, "utf8");
  /** @param {string} needle */
  const countOf = (needle) => source.split(needle).length - 1;
  assert.ok(countOf("testbed_ready") >= 1, "testbed.js doit enregistrer la commande « testbed_ready »");
  assert.match(source, /registerCommand\("testbed_ready", \(\) => true\)/);
  assert.equal(countOf("terrain_ready"), 0, "testbed.js ne doit plus écraser la commande monde « terrain_ready »");
});
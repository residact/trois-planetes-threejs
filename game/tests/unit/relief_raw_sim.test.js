import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { Cfg } from "../../src/core/cfg.js";
import { Ids } from "../../src/core/ids.js";
import { MathSim } from "../../src/sim/math_sim.js";
import { ReliefRawSim } from "../../src/sim/relief_raw_sim.js";

/**
 * Direction unitaire numéro index, tirée uniformément avec le RNG seedé du test.
 * @param {() => number} random
 * @returns {THREE.Vector3}
 */
function randomDirection(random) {
  const vertical = 2 * random() - 1;
  const azimuth = 2 * Math.PI * random();
  const horizontal = Math.sqrt(1 - vertical * vertical);
  return new THREE.Vector3(horizontal * Math.cos(azimuth), vertical, horizontal * Math.sin(azimuth));
}

test("heightAt : 100 directions sur Terra restent dans [MIN_HEIGHT, MAX_HEIGHT]", () => {
  const random = MathSim.mulberry32(7);
  for (let index = 0; index < 100; index += 1) {
    const height = ReliefRawSim.heightAt(Ids.Planet.A, randomDirection(random));
    assert.ok(height >= Cfg.Planet.MIN_HEIGHT && height <= Cfg.Planet.MAX_HEIGHT,
      `hauteur ${height} hors bornes à l'indice ${index}`);
  }
});

test("heightAt : déterministe — même direction, même valeur", () => {
  const direction = new THREE.Vector3(0.3, 0.5, -0.8124).normalize();
  assert.equal(ReliefRawSim.heightAt(Ids.Planet.A, direction), ReliefRawSim.heightAt(Ids.Planet.A, direction));
});

test("heightAt : planète inconnue (9) → console.error et 0", (t) => {
  const errors = t.mock.method(console, "error", () => {});
  const height = ReliefRawSim.heightAt(9, new THREE.Vector3(0, 1, 0));
  assert.equal(height, 0);
  assert.ok(errors.mock.callCount() >= 1, "console.error appelé au moins une fois");
});

test("continentNoise : un objet par planète, stable entre les appels", () => {
  assert.equal(ReliefRawSim.continentNoise(Ids.Planet.A), ReliefRawSim.continentNoise(Ids.Planet.A));
  assert.notEqual(ReliefRawSim.continentNoise(Ids.Planet.A), ReliefRawSim.continentNoise(Ids.Planet.B));
});

test("ridgeNoise : un objet par planète, stable entre les appels", () => {
  assert.equal(ReliefRawSim.ridgeNoise(Ids.Planet.A), ReliefRawSim.ridgeNoise(Ids.Planet.A));
  assert.notEqual(ReliefRawSim.ridgeNoise(Ids.Planet.A), ReliefRawSim.ridgeNoise(Ids.Planet.B));
  assert.notEqual(ReliefRawSim.ridgeNoise(Ids.Planet.A), ReliefRawSim.continentNoise(Ids.Planet.A));
});

test("normalAt : normale unitaire au pôle et pour une direction non unitaire", () => {
  const out = new THREE.Vector3();
  const poleNormal = ReliefRawSim.normalAt(Ids.Planet.A, new THREE.Vector3(0, 1, 0), out);
  assert.ok(Math.abs(poleNormal.length() - 1) < 1e-6, `|n| = ${poleNormal.length()}`);

  const direction = new THREE.Vector3(1, 2, 3);
  const unitNormal = ReliefRawSim.normalAt(Ids.Planet.A, direction.clone().normalize(), new THREE.Vector3());
  const scaledNormal = ReliefRawSim.normalAt(Ids.Planet.A, direction, new THREE.Vector3());
  assert.ok(unitNormal.distanceTo(scaledNormal) < 1e-9, "dir non unitaire → normalisée d'abord");
});

test("biomeAt : chaque branche aux seuils de S1 § 4", () => {
  assert.equal(ReliefRawSim.biomeAt(-10, 0, 0), Ids.Biome.SEABED);
  assert.equal(ReliefRawSim.biomeAt(3, 0, 0), Ids.Biome.SAND);
  assert.equal(ReliefRawSim.biomeAt(50, 0, 0), Ids.Biome.GRASS);
  assert.equal(ReliefRawSim.biomeAt(50, 0.8, 0), Ids.Biome.ROCK); // 0,8 rad > ROCK_SLOPE 40° ≈ 0,698
  assert.equal(ReliefRawSim.biomeAt(150, 0, 0), Ids.Biome.SNOW);
});

test("biomeAt : la ligne de neige descend vers les pôles (S1 § 4)", () => {
  // À 90° : snowLine = 140 − 50 = 90 ; une hauteur de 100 est donc neigeuse au pôle, herbe à l'équateur.
  assert.equal(ReliefRawSim.biomeAt(100, 0, Math.PI / 2), Ids.Biome.SNOW);
  assert.equal(ReliefRawSim.biomeAt(100, 0, 0), Ids.Biome.GRASS);
});

// Tests de frontière des seuils de biome : S1 § 4 ligne 93 fige le sens de chaque comparaison
// (« height ≥ snowLine → snow ; slope > rockSlope → rock ; height < sandMaxHeight → sand ; sinon grass »).

test("biomeAt : height = SAND_MAX_HEIGHT exactement → GRASS (« height < sandMaxHeight » strict, S1 § 4 L93)", () => {
  // 6 m n'est pas < 6 : hors du test sand ; pente 0 hors rock, hauteur hors neige → herbe.
  assert.equal(ReliefRawSim.biomeAt(Cfg.Terrain.SAND_MAX_HEIGHT, 0, 0), Ids.Biome.GRASS);
});

test("biomeAt : height juste sous SAND_MAX_HEIGHT → SAND (« height < sandMaxHeight » strict, S1 § 4 L93)", () => {
  // 5,99 m < 6 m : la comparaison stricte inclut 5,99 mais exclut 6 (cf. test précédent).
  assert.equal(ReliefRawSim.biomeAt(Cfg.Terrain.SAND_MAX_HEIGHT - 0.01, 0, 0), Ids.Biome.SAND);
});

test("biomeAt : slope = ROCK_SLOPE exactement → GRASS (« slope > rockSlope » strict, S1 § 4 L93)", () => {
  // 40° exactement n'est pas > 40° : la roche exige une pente strictement supérieure.
  assert.equal(ReliefRawSim.biomeAt(50, Cfg.Terrain.ROCK_SLOPE, 0), Ids.Biome.GRASS);
});

test("biomeAt : slope juste au-dessus de ROCK_SLOPE → ROCK (« slope > rockSlope » strict, S1 § 4 L93)", () => {
  // 0,698 rad (40°) + 0,002 : le seul côté du seuil qui déclenche la branche rock.
  assert.equal(ReliefRawSim.biomeAt(50, Cfg.Terrain.ROCK_SLOPE + 0.002, 0), Ids.Biome.ROCK);
});

test("biomeAt : height = SNOW_MIN_HEIGHT à l'équateur → SNOW (« height ≥ snowLine », S1 § 4 L93)", () => {
  // À latitude 0, snowLine = SNOW_MIN_HEIGHT − SNOW_POLAR_DROP·|sin(0)| = 140 : 140 ≥ 140 → neige.
  assert.equal(ReliefRawSim.biomeAt(Cfg.Terrain.SNOW_MIN_HEIGHT, 0, 0), Ids.Biome.SNOW);
});

test("biomeAt : height juste sous SNOW_MIN_HEIGHT à l'équateur → GRASS (« height ≥ snowLine », S1 § 4 L93)", () => {
  // 139,9 m < 140 m à l'équateur : sous la ligne de neige, pente 0, hauteur au-dessus du sable → herbe.
  assert.equal(ReliefRawSim.biomeAt(Cfg.Terrain.SNOW_MIN_HEIGHT - 0.1, 0, 0), Ids.Biome.GRASS);
});

test("biomeFractions : Terra sur 20 000 points dans les tolérances du critère de sortie M1", () => {
  const fractions = ReliefRawSim.biomeFractions(Ids.Planet.A, 20000, 1);
  const expected = [0.38, 0.08, 0.32, 0.13, 0.09]; // SEABED, SAND, GRASS, ROCK, SNOW
  let sum = 0;
  for (let index = 0; index < 5; index += 1) {
    sum += fractions[index];
    assert.ok(Math.abs(fractions[index] - expected[index]) < 0.05,
      `fraction ${index} = ${fractions[index]}, attendu ≈ ${expected[index]} ± 0,05`);
  }
  assert.ok(Math.abs(sum - 1) < 1e-3, `somme = ${sum}`);
});

test("biomeFractions : 0 échantillon → Float32Array(5) de zéros", () => {
  const fractions = ReliefRawSim.biomeFractions(Ids.Planet.A, 0, 1);
  assert.ok(fractions instanceof Float32Array);
  assert.equal(fractions.length, 5);
  assert.deepEqual(Array.from(fractions), [0, 0, 0, 0, 0]);
});
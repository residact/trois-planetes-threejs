import assert from "node:assert/strict";
import { test } from "node:test";
import { createNoise3D } from "../../src/sim/noise.js";

// T-0011 : bruit simplex 3D seedé. Valeurs attendues du ticket : [−1,1], déterminisme par graine,
// graines différentes → écarts, continuité (pas de 0,01 → |Δ| ≤ 0,2), pas de NaN.

/**
 * Points « quelconques » déterministes (aucun Math.random : les tests doivent être reproductibles).
 * @param {number} index
 * @returns {[number, number, number]}
 */
function samplePoint(index) {
  const x = ((index * 7919) % 1013) / 13 - 30;
  const y = ((index * 6271) % 997) / 11 - 25;
  const z = ((index * 5209) % 1009) / 17 - 20;
  return [x, y, z];
}

test("bornes : 100 échantillons de createNoise3D(1337) restent dans [−1, 1]", () => {
  const noise = createNoise3D(1337);
  for (let index = 0; index < 100; index += 1) {
    const [x, y, z] = samplePoint(index);
    const value = noise(x, y, z);
    assert.ok(value >= -1 && value <= 1, `n(${x}, ${y}, ${z}) = ${value} hors de [−1, 1]`);
  }
});

test("déterminisme : même graine → valeurs identiques sur 50 points", () => {
  const noiseA = createNoise3D(1337);
  const noiseB = createNoise3D(1337);
  for (let index = 0; index < 50; index += 1) {
    const [x, y, z] = samplePoint(index + 100);
    assert.equal(noiseA(x, y, z), noiseB(x, y, z), `point ${index} divergent`);
  }
});

test("graines différentes : 1337 et 4242 diffèrent d'au moins 1e-6 sur 50 points", () => {
  const noiseTerra = createNoise3D(1337);
  const noiseMineria = createNoise3D(4242);
  let maxEcart = 0;
  for (let index = 0; index < 50; index += 1) {
    const [x, y, z] = samplePoint(index);
    maxEcart = Math.max(maxEcart, Math.abs(noiseTerra(x, y, z) - noiseMineria(x, y, z)));
  }
  assert.ok(maxEcart > 1e-6, `écart max observé : ${maxEcart}`);
});

test("continuité : pas de 0,01 en x → |variation| ≤ 0,2 (pas de craquement)", () => {
  const noise = createNoise3D(1337);
  for (let start = 0; start < 20; start += 1) {
    const [x0, y0, z0] = samplePoint(start + 200);
    let previous = noise(x0, y0, z0);
    for (let step = 1; step <= 10; step += 1) {
      const current = noise(x0 + 0.01 * step, y0, z0);
      assert.ok(Math.abs(current - previous) <= 0.2,
        `craquement au point ${start}, pas ${step} : Δ = ${current - previous}`);
      previous = current;
    }
  }
});

test("n(0, 0, 0) est fini (pas NaN)", () => {
  const noise = createNoise3D(1337);
  assert.ok(Number.isFinite(noise(0, 0, 0)));
});
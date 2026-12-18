import assert from "node:assert/strict";
import { test } from "node:test";
import { Assets } from "../../src/core/assets.js";
import { buildValidGlb, captureWarnings, installFakeXhr } from "../helpers/assets_test_helpers.js";

// T-0069 : Assets.getAnimations — cache parallèle des clips glTF (tableau gelé, même référence).
// Tests déplacés de assets.test.js par T-0071 (fichier trop long), logique identique.

test("getAnimations : modèle inconnu → tableau vide gelé", () => {
  const clips = Assets.getAnimations("modeles_inconnus");
  assert.ok(Array.isArray(clips));
  assert.equal(clips.length, 0);
  assert.ok(Object.isFrozen(clips));
});

test("getAnimations : modèle connu mais non chargé (clearCache) → tableau vide gelé", () => {
  Assets.clearCache();
  const clips = Assets.getAnimations("player_ship");
  assert.equal(clips.length, 0);
  assert.ok(Object.isFrozen(clips));
});

test("getAnimations : après preloadAsync mocké réussi → même référence à deux appels (tableau gelé)", async () => {
  const fake = installFakeXhr(buildValidGlb());
  const capture = captureWarnings();
  Assets.clearCache();
  try {
    const loadedCount = await Assets.preloadAsync();
    assert.equal(loadedCount, 1);
    const clipsA = Assets.getAnimations("player_ship");
    const clipsB = Assets.getAnimations("player_ship");
    assert.ok(clipsA === clipsB);
    assert.ok(Object.isFrozen(clipsA));
    // GLB minimal sans animation : tableau vide mais mis en cache au parse réussi.
    assert.equal(clipsA.length, 0);
  } finally {
    capture.restore();
    fake.restore();
  }
});

test("getAnimations : clearCache vide aussi le cache des clips", async () => {
  const fake = installFakeXhr(buildValidGlb());
  const capture = captureWarnings();
  Assets.clearCache();
  try {
    assert.equal(await Assets.preloadAsync(), 1);
    assert.ok(Assets.getAnimations("player_ship") === Assets.getAnimations("player_ship"));
  } finally {
    capture.restore();
    fake.restore();
  }
  Assets.clearCache();
  assert.equal(Assets.getAnimations("player_ship").length, 0);
});

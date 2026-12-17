import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { MODELS, MODELS_DIR, Assets } from "../../src/core/assets.js";

// Contrat T-0008 : préchargement GLTFLoader des .glb, cache et placeholder. Les .glb ne sont jamais servis
// en test (node) : tout doit se comporter proprement sans eux.

test("MODELS_DIR et MODELS : dossier servi et liste gelée contenant player_ship", () => {
  assert.equal(MODELS_DIR, "assets/models/");
  assert.ok(Object.isFrozen(MODELS));
  assert.ok(MODELS.includes("player_ship"));
});

test("preloadAll() ne lève pas et renvoie un nombre ≥ 0 (aucun .glb garanti en test)", () => {
  const loadedCount = Assets.preloadAll();
  assert.equal(typeof loadedCount, "number");
  assert.ok(loadedCount >= 0);
  // Sans .glb servi, rien n'entre en cache : preloadAll vaut 0.
  assert.equal(loadedCount, 0);
});

test("hasModel : nom inconnu faux, nom connu mais non chargé faux après clearCache", () => {
  Assets.clearCache();
  assert.equal(Assets.hasModel("inconnu"), false);
  assert.equal(Assets.hasModel("player_ship"), false);
});

test("instantiateModel : modèle inconnu → Group nommé avec un descendant « Placeholder », jamais null", () => {
  const group = Assets.instantiateModel("modeles_inconnus");
  assert.ok(group instanceof THREE.Group);
  assert.equal(group.name, "modeles_inconnus");
  let foundPlaceholder = false;
  group.traverse((child) => {
    if (child.name === "Placeholder") foundPlaceholder = true;
  });
  assert.ok(foundPlaceholder);
});

test("instantiateModel : modèle connu mais non chargé (cache vide) → placeholder nommé modelName", () => {
  Assets.clearCache();
  const group = Assets.instantiateModel("player_ship");
  assert.ok(group instanceof THREE.Group);
  assert.equal(group.name, "player_ship");
  const child = group.children[0];
  assert.ok(child instanceof THREE.Mesh);
  assert.equal(child.name, "Placeholder");
});

test("clearCache ne lève pas et peut être appelé plusieurs fois", () => {
  Assets.clearCache();
  assert.doesNotThrow(() => Assets.clearCache());
});
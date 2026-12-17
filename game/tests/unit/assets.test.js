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

// T-0027 : placeholder partagé (aucune allocation par instantiateModel) et .glb corrompu non compté chargé.

/** @typedef {{method: string, url: string, async: boolean}} FakeXhrCall */
/**
 * Remplace globalThis.XMLHttpRequest par un faux renvoyant toujours le même buffer, et note les appels.
 * @param {ArrayBuffer} response octets renvoyés par le faux serveur
 * @returns {{sent: Array<FakeXhrCall>, restore: () => void}}
 */
function installFakeXhr(response) {
  /** @type {Array<FakeXhrCall>} */
  const sent = [];
  class FakeXhr {
    /**
     * @param {string} method GET
     * @param {string} url chemin servi
     * @param {boolean} async toujours false (XHR synchrone conservé)
     */
    open(method, url, async) {
      sent.push({ method, url, async });
    }
    send() {
      this.status = 200;
      this.response = response;
    }
  }
  const original = globalThis.XMLHttpRequest;
  globalThis.XMLHttpRequest = /** @type {any} */ (FakeXhr);
  return { sent, restore: () => { globalThis.XMLHttpRequest = original; } };
}

/**
 * Remplace console.warn par un collecteur, à restaurer dans un finally.
 * @returns {{warnings: Array<Array<unknown>>, restore: () => void}}
 */
function captureWarnings() {
  /** @type {Array<Array<unknown>>} */
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = (...args) => { warnings.push(args); };
  return { warnings, restore: () => { console.warn = originalWarn; } };
}

test("instantiateModel : deux placeholders partagent la MÊME géométrie et le MÊME matériau", () => {
  const meshA = /** @type {THREE.Mesh} */ (Assets.instantiateModel("inconnu_a").children[0]);
  const meshB = /** @type {THREE.Mesh} */ (Assets.instantiateModel("inconnu_b").children[0]);
  assert.equal(meshA.name, "Placeholder");
  assert.equal(meshB.name, "Placeholder");
  assert.ok(meshA.geometry === meshB.geometry);
  assert.ok(meshA.material === meshB.material);
});

test("preloadAll : magic GLB invalide (« BADE ») → warn, non compté, cache vide", () => {
  const buffer = new ArrayBuffer(16);
  new Uint8Array(buffer).set([0x42, 0x41, 0x44, 0x45, 2, 0, 0, 0, 4, 0, 0, 0, 0x4a, 0x53, 0x4f, 0x4e]);
  const fake = installFakeXhr(buffer);
  const capture = captureWarnings();
  Assets.clearCache();
  try {
    const loadedCount = Assets.preloadAll();
    assert.equal(loadedCount, 0);
    assert.equal(Assets.hasModel("player_ship"), false);
    assert.ok(capture.warnings.length >= 1);
    assert.ok(capture.warnings.flat().join(" ").includes("illisible"));
    assert.equal(fake.sent[0].async, false);
  } finally {
    capture.restore();
    fake.restore();
  }
});

test("preloadAll : buffer vide (0 octet) → warn « illisible », non compté", () => {
  const fake = installFakeXhr(new ArrayBuffer(0));
  const capture = captureWarnings();
  Assets.clearCache();
  try {
    assert.equal(Assets.preloadAll(), 0);
    assert.equal(Assets.hasModel("player_ship"), false);
    assert.ok(capture.warnings.length >= 1);
    assert.ok(capture.warnings.flat().join(" ").includes("illisible"));
  } finally {
    capture.restore();
    fake.restore();
  }
});

test("preloadAll : buffer trop court (< 12 octets) → warn, non compté", () => {
  const buffer = new ArrayBuffer(8);
  new Uint8Array(buffer).set([0x67, 0x6c, 0x54, 0x46, 2, 0, 0, 0]);
  const fake = installFakeXhr(buffer);
  const capture = captureWarnings();
  Assets.clearCache();
  try {
    assert.equal(Assets.preloadAll(), 0);
    assert.equal(Assets.hasModel("player_ship"), false);
    assert.ok(capture.warnings.length >= 1);
  } finally {
    capture.restore();
    fake.restore();
  }
});

test("preloadAll : en-tête GLB valide → ne lève jamais, modèle jamais compté deux fois", async () => {
  const buffer = new ArrayBuffer(16);
  new Uint8Array(buffer).set([0x67, 0x6c, 0x54, 0x46, 2, 0, 0, 0, 4, 0, 0, 0, 0x4a, 0x53, 0x4f, 0x4e]);
  const fake = installFakeXhr(buffer);
  const capture = captureWarnings();
  Assets.clearCache();
  /** @type {number | undefined} */
  let loadedCount;
  try {
    loadedCount = Assets.preloadAll();
  } finally {
    capture.restore();
    fake.restore();
  }
  assert.equal(typeof loadedCount, "number");
  assert.ok(loadedCount !== undefined && loadedCount <= MODELS.length);
  // Le chunk JSON est tronqué : le parse échoue, le modèle n'entre jamais en cache.
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.equal(Assets.hasModel("player_ship"), false);
});
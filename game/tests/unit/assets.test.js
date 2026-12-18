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
 * Remplace globalThis.XMLHttpRequest par un faux dépendant de l'URL, et note les appels.
 * « player_ship.glb » → les octets passés en paramètre ; toute autre URL (ex. « assets/models/chasseur_v2.glb »,
 * ajouté par T-0061) → statut 404 : ce modèle n'entre jamais en cache et n'est jamais compté.
 * @param {ArrayBuffer} response octets renvoyés par le faux serveur pour player_ship.glb
 * @returns {{sent: Array<FakeXhrCall>, restore: () => void}}
 */
function installFakeXhr(response) {
  /** @type {Array<FakeXhrCall>} */
  const sent = [];
  class FakeXhr {
    constructor() {
      /** @type {string} */
      this.url = "";
    }
    /**
     * @param {string} method GET
     * @param {string} url chemin servi
     * @param {boolean} async toujours false (XHR synchrone conservé)
     */
    open(method, url, async) {
      sent.push({ method, url, async });
      this.url = url;
    }
    send() {
      if (this.url.endsWith("player_ship.glb")) {
        this.status = 200;
        this.response = response;
        return;
      }
      this.status = 404;
      this.response = null;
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

// T-0040 : preloadAsync (promesse) — le cache est rempli AVANT que la promesse ne résolve.

/**
 * Construit un GLB minimal VALIDE : en-tête + un chunk JSON (scène vide), padding d'espaces (obligatoire :
 * des octets nuls feraient échouer JSON.parse dans GLTFLoader).
 * @returns {ArrayBuffer} octets du .glb
 */
function buildValidGlb() {
  const json = JSON.stringify({ asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: [] }] });
  const jsonBytes = new TextEncoder().encode(json);
  const jsonLength = Math.ceil(jsonBytes.byteLength / 4) * 4;
  const total = 12 + 8 + jsonLength;
  const buffer = new ArrayBuffer(total);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  bytes.set([0x67, 0x6c, 0x54, 0x46]); // magic « glTF »
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);
  view.setUint32(12, jsonLength, true);
  bytes.set([0x4a, 0x53, 0x4f, 0x4e], 16); // type du chunk : « JSON »
  bytes.set(jsonBytes, 20);
  for (let index = 20 + jsonBytes.byteLength; index < total; index += 1) bytes[index] = 0x20;
  return buffer;
}

test("preloadAsync : XHR mocké + GLB valide → résout 1, hasModel vrai après await, pas de placeholder", async () => {
  const fake = installFakeXhr(buildValidGlb());
  const capture = captureWarnings();
  Assets.clearCache();
  /** @type {number | undefined} */
  let loadedCount;
  try {
    loadedCount = await Assets.preloadAsync();
  } finally {
    capture.restore();
    fake.restore();
  }
  assert.equal(loadedCount, 1);
  assert.equal(Assets.hasModel("player_ship"), true);
  const instance = Assets.instantiateModel("player_ship");
  assert.ok(instance instanceof THREE.Group);
  let foundPlaceholder = false;
  instance.traverse((child) => {
    if (child.name === "Placeholder") foundPlaceholder = true;
  });
  assert.equal(foundPlaceholder, false);
});

test("preloadAsync : XMLHttpRequest absent (node) → résout 0, promesse non rejetée", async () => {
  const original = globalThis.XMLHttpRequest;
  globalThis.XMLHttpRequest = /** @type {any} */ (undefined);
  const capture = captureWarnings();
  Assets.clearCache();
  try {
    const loadedCount = await Assets.preloadAsync();
    assert.equal(loadedCount, 0);
    assert.equal(Assets.hasModel("player_ship"), false);
  } finally {
    capture.restore();
    globalThis.XMLHttpRequest = original;
  }
});

test("preloadAsync : en-tête GLB invalide (« BADE ») → résout 0, cache vide", async () => {
  const buffer = new ArrayBuffer(16);
  new Uint8Array(buffer).set([0x42, 0x41, 0x44, 0x45, 2, 0, 0, 0, 4, 0, 0, 0, 0x4a, 0x53, 0x4f, 0x4e]);
  const fake = installFakeXhr(buffer);
  const capture = captureWarnings();
  Assets.clearCache();
  /** @type {number | undefined} */
  let loadedCount;
  try {
    loadedCount = await Assets.preloadAsync();
  } finally {
    capture.restore();
    fake.restore();
  }
  assert.equal(loadedCount, 0);
  assert.equal(Assets.hasModel("player_ship"), false);
});

test("preloadAsync : deux appels concurrents → pas de duplication, hasModel vrai", async () => {
  const fake = installFakeXhr(buildValidGlb());
  const capture = captureWarnings();
  Assets.clearCache();
  /** @type {[number, number] | undefined} */
  let counts;
  try {
    counts = await Promise.all([Assets.preloadAsync(), Assets.preloadAsync()]);
  } finally {
    capture.restore();
    fake.restore();
  }
  assert.ok(counts !== undefined);
  assert.deepEqual(counts, [1, 1]);
  assert.equal(Assets.hasModel("player_ship"), true);
  const instanceA = Assets.instantiateModel("player_ship");
  const instanceB = Assets.instantiateModel("player_ship");
  assert.ok(instanceA instanceof THREE.Group);
  assert.ok(instanceB instanceof THREE.Group);
});

// T-0069 : Assets.getAnimations — cache parallèle des clips glTF (tableau gelé, même référence).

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

test("mock XHR : URL ≠ player_ship.glb → 404 (régression T-0063)", () => {
  const fake = installFakeXhr(new ArrayBuffer(16));
  try {
    const xhr = new globalThis.XMLHttpRequest();
    xhr.open("GET", "assets/models/chasseur_v2.glb", false);
    xhr.send();
    assert.equal(xhr.status, 404);
  } finally {
    fake.restore();
  }
});
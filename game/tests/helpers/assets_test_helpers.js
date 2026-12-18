// Helpers partagés des tests de src/core/assets.js (T-0071 : extraits de assets.test.js, logique inchangée).

/** @typedef {{method: string, url: string, async: boolean}} FakeXhrCall */

/**
 * Remplace globalThis.XMLHttpRequest par un faux dépendant de l'URL, et note les appels.
 * « player_ship.glb » → les octets passés en paramètre ; toute autre URL (ex. « assets/models/chasseur_v2.glb »,
 * ajouté par T-0061) → statut 404 : ce modèle n'entre jamais en cache et n'est jamais compté.
 * @param {ArrayBuffer} response octets renvoyés par le faux serveur pour player_ship.glb
 * @returns {{sent: Array<FakeXhrCall>, restore: () => void}}
 */
export function installFakeXhr(response) {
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
export function captureWarnings() {
  /** @type {Array<Array<unknown>>} */
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = (...args) => { warnings.push(args); };
  return { warnings, restore: () => { console.warn = originalWarn; } };
}

/**
 * Construit un GLB minimal VALIDE : en-tête + un chunk JSON (scène vide), padding d'espaces (obligatoire :
 * des octets nuls feraient échouer JSON.parse dans GLTFLoader).
 * @returns {ArrayBuffer} octets du .glb
 */
export function buildValidGlb() {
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

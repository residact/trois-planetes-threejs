import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import * as THREE from "three";
import { Assets } from "../../src/core/assets.js";

// T-0042 : test de régression du .glb « player_ship » instancié (asset exact de la passe 1, T-0009).
// ANCRE DE RÉGRESSION : cotes VISUELLES de la spec T-0009 § 3.1, codées en dur ici — ce n'est PAS une valeur
// de réglage (aucune clé Cfg nouvelle) : l'ancre est la spec, pas la mesure du fichier.
// IMPORTANT : Cfg.Ship.COLLISION_BOX = (12 ; 1 ; 8,4) est la boîte de collision DE LA COQUE (hauteur 1,0 m,
// commentaire cfg.js:417). Elle NE décrit pas l'emprise visuelle du .glb : ce test ne la lit JAMAIS comme
// référence d'emprise (arbitrage pilote T-0042, option (a) : ni Cfg ni le modèle ne changent).

/** spec T-0009 § 3.1 (ancre de régression) : envergure X, en mètres. */
const ENVERGURE_SPEC_M = 12.48;
/** spec T-0009 § 3.1 (ancre de régression) : hauteur Y (y ∈ [−0,60 ; +2,24]), en mètres. */
const HAUTEUR_SPEC_M = 2.84;
/** spec T-0009 § 3.1 (ancre de régression) : longueur Z, en mètres. */
const LONGUEUR_SPEC_M = 8.7;
/** spec T-0009 § 3.1 (ancre de régression) : ordonnée du centre du bbox, en mètres. */
const CENTRE_Y_SPEC_M = 0.82;
/** Tolérance sur les empaquetages triés du bbox, en mètres. */
const TOLERANCE_EMPREINTE_M = 0.05;
/** Tolérance sur le centre du bbox, en mètres. */
const TOLERANCE_CENTRE_M = 0.1;
/** Taille attendue du .glb réel de la passe 1 (T-0009), en octets. */
const TAILLE_GLB_ATTENDUE_O = 48496;
/** Chemin du .glb réel, lu avec fs (aucun réseau en test). */
const CHEMIN_GLB = fileURLToPath(new URL("../../assets/models/player_ship.glb", import.meta.url));

/**
 * Lit les octets du .glb réel depuis game/assets/models/ (aucun réseau).
 * @returns {ArrayBuffer} octets du .glb, copiés dans un buffer exact
 */
function lireGlbReel() {
  const brut = readFileSync(CHEMIN_GLB);
  const octets = new Uint8Array(brut.byteLength);
  // Copie obligatoire : le Buffer node peut être une vue d'un ArrayBuffer poolé plus grand (byteOffset ≠ 0).
  octets.set(brut);
  return octets.buffer;
}

/**
 * Mock global de XMLHttpRequest dépendant de l'URL : « player_ship.glb » → octets du .glb réel (status 200) ;
 * toute autre URL (ex. « assets/models/chasseur_v2.glb », ajouté par T-0061) → statut 404, jamais compté.
 * Le mock global est TOUJOURS restauré, même en cas d'échec. Le cache est vidé avant chaque chargement.
 * @returns {Promise<number>} nombre de modèles chargés par preloadAsync
 */
async function chargerLeGlbReel() {
  Assets.clearCache();
  const octets = lireGlbReel();
  const xhrOriginal = globalThis.XMLHttpRequest;

  class FakeXhr {
    constructor() {
      /** @type {number} */
      this.status = 0;
      /** @type {unknown} */
      this.response = null;
      /** @type {string} */
      this.url = "";
    }
    /**
     * @param {string} _method toujours « GET »
     * @param {string} url chemin servi
     * @param {boolean} _async toujours false (XHR synchrone conservé)
     * @returns {void}
     */
    open(_method, url, _async) {
      this.url = url;
    }
    /** @returns {void} */
    send() {
      if (this.url.endsWith("player_ship.glb")) {
        this.status = 200;
        this.response = octets;
        return;
      }
      this.status = 404;
      this.response = null;
    }
  }
  globalThis.XMLHttpRequest = /** @type {any} */ (FakeXhr);
  try {
    return await Assets.preloadAsync();
  } finally {
    globalThis.XMLHttpRequest = xhrOriginal;
  }
}

/**
 * Toutes les géométries rencontrées sous un root, dans l'ordre de traverse.
 * @param {THREE.Object3D} root
 * @returns {Array<THREE.BufferGeometry>}
 */
function collecterGeometries(root) {
  /** @type {Array<THREE.BufferGeometry>} */
  const geometries = [];
  root.traverse((child) => {
    if (child instanceof THREE.Mesh) geometries.push(child.geometry);
  });
  return geometries;
}

test("glb Kite : preloadAsync mocké → 1, .glb réel de 48 496 octets à l'en-tête « glTF »", async () => {
  const octets = lireGlbReel();
  const magic = new Uint8Array(octets, 0, 4);
  assert.equal(new Uint8Array(octets).byteLength, TAILLE_GLB_ATTENDUE_O);
  assert.equal(String.fromCharCode(magic[0], magic[1], magic[2], magic[3]), "glTF");
  const charge = await chargerLeGlbReel();
  assert.equal(charge, 1);
});

test("glb Kite : instance « player_ship », aucun descendant « Placeholder », au moins un Mesh", async () => {
  await chargerLeGlbReel();
  const inst = Assets.instantiateModel("player_ship");
  assert.ok(inst instanceof THREE.Group);
  assert.equal(inst.name, "player_ship");
  let foundPlaceholder = false;
  inst.traverse((child) => {
    if (child.name === "Placeholder") foundPlaceholder = true;
  });
  assert.equal(foundPlaceholder, false);
  assert.ok(collecterGeometries(inst).length >= 1);
});

test("glb Kite : empaquetages bbox triés (2,84 ; 8,70 ; 12,48) ±0,05 m, centre (0 ; 0,82 ; 0) ±0,10 m", async () => {
  // Références = cotes VISUELLES spec T-0009 § 3.1, jamais Cfg.Ship.COLLISION_BOX (boîte de coque, cfg.js:417).
  await chargerLeGlbReel();
  const inst = Assets.instantiateModel("player_ship");
  const bbox = new THREE.Box3().setFromObject(inst);
  const taille = bbox.getSize(new THREE.Vector3());
  const centre = bbox.getCenter(new THREE.Vector3());
  const empaquetages = [taille.x, taille.y, taille.z].sort((a, b) => a - b);
  const specsTriees = [HAUTEUR_SPEC_M, LONGUEUR_SPEC_M, ENVERGURE_SPEC_M].sort((a, b) => a - b);
  for (const [mesure, spec] of empaquetages.map((valeur, index) => [valeur, specsTriees[index]])) {
    assert.ok(
      Math.abs(mesure - spec) < TOLERANCE_EMPREINTE_M,
      `empackage ${mesure} ≈ ${String(spec)} ± ${String(TOLERANCE_EMPREINTE_M)}`,
    );
  }
  assert.ok(Math.abs(centre.x) < TOLERANCE_CENTRE_M, "centre X ≈ 0");
  assert.ok(Math.abs(centre.y - CENTRE_Y_SPEC_M) < TOLERANCE_CENTRE_M, "centre Y ≈ 0,82");
  assert.ok(Math.abs(centre.z) < TOLERANCE_CENTRE_M, "centre Z ≈ 0");
});

test("partage : deux instances sont distinctes mais partagent les MÊMES références de géométries", async () => {
  await chargerLeGlbReel();
  const instA = Assets.instantiateModel("player_ship");
  const instB = Assets.instantiateModel("player_ship");
  assert.notEqual(instA, instB);
  const geometriesA = collecterGeometries(instA);
  const geometriesB = collecterGeometries(instB);
  assert.equal(geometriesA.length, geometriesB.length);
  assert.ok(geometriesA.length >= 1);
  for (let index = 0; index < geometriesA.length; index += 1) {
    assert.ok(geometriesA[index] === geometriesB[index], "géométrie partagée (cache)");
  }
});

test("clearCache → instantiateModel renvoie le Group de remplacement avec le Mesh « Placeholder »", async () => {
  await chargerLeGlbReel();
  Assets.clearCache();
  const inst = Assets.instantiateModel("player_ship");
  assert.ok(inst instanceof THREE.Group);
  assert.equal(inst.name, "player_ship");
  const mesh = inst.children[0];
  assert.ok(mesh instanceof THREE.Mesh);
  assert.equal(mesh.name, "Placeholder");
});

test("mock XHR : URL ≠ player_ship.glb → 404 (régression T-0063)", () => {
  // Même mock que chargerLeGlbReel (dépendant de l'URL), instancié directement pour éprouver la branche 404.
  class FakeXhr {
    constructor() {
      /** @type {number} */
      this.status = 0;
      /** @type {unknown} */
      this.response = null;
      /** @type {string} */
      this.url = "";
    }
    /**
     * @param {string} _method toujours « GET »
     * @param {string} url chemin servi
     * @param {boolean} _async toujours false (XHR synchrone conservé)
     * @returns {void}
     */
    open(_method, url, _async) {
      this.url = url;
    }
    /** @returns {void} */
    send() {
      if (this.url.endsWith("player_ship.glb")) {
        this.status = 200;
        this.response = new ArrayBuffer(0);
        return;
      }
      this.status = 404;
      this.response = null;
    }
  }
  const xhr = new FakeXhr();
  xhr.open("GET", "assets/models/chasseur_v2.glb", false);
  xhr.send();
  assert.equal(xhr.status, 404);
  assert.equal(xhr.response, null);
});
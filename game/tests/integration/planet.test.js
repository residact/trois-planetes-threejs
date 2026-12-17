// Tests d'intégration du rendu planète (T-0021) : structure three SANS WebGL — PlanetBody (nom, position,
// enfants Terrain/Océan) et PlanetRenderer (quadtree, demandes au pool, montage via onChunk, visibilité,
// isGroundMeshed, dispose). Le pool est factice (fabrique injectée) ; les ChunkGeometryData sont synthétiques.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { Cfg } from "../../src/core/cfg.js";
import { PlanetBody } from "../../src/world/planet.js";
import { PlanetRenderer } from "../../src/world/planet_renderer.js";

/**
 * @typedef {import("../../src/world/chunk_mesh.js").ChunkGeometryData} ChunkGeometryData
 * @typedef {{
 *   requests: { id: number, planet: number, key: string, priority: number }[],
 *   annulees: number[],
 *   pending: number,
 *   request: (planet: number, key: string, priority: number) => number,
 *   cancel: (id: number) => void,
 *   drain: (out: ChunkGeometryData[], max: number) => number,
 *   dispose: () => void,
 * }} PoolFactice
 */

/** Nombre de feuilles du préchargement : 6 faces × 4^STARTUP_DEPTH. */
const FEUILLES_PRELOAD = 6 * 4 ** Cfg.Lod.STARTUP_DEPTH;

/**
 * Pool factice : enregistre les demandes (jamais de résultat spontané), compte les annulations.
 * @returns {PoolFactice}
 */
function poolFactice() {
  /** @type {{ id: number, planet: number, key: string, priority: number }[]} */
  const requests = [];
  /** @type {number[]} */
  const annulees = [];
  const actifs = new Set();
  let nextId = 1;
  const pool = {
    requests,
    annulees,
    /**
     * @param {number} planet
     * @param {string} key
     * @param {number} priority
     * @returns {number}
     */
    request(planet, key, priority) {
      const id = nextId;
      nextId += 1;
      actifs.add(id);
      requests.push({ id, planet, key, priority });
      return id;
    },
    /** @param {number} id */
    cancel(id) {
      annulees.push(id);
      actifs.delete(id);
    },
    /**
     * @returns {number}
     */
    drain() {
      return 0;
    },
    /**
     * @returns {void}
     */
    dispose() {},
    /** Demandes en cours (le pool factice ne produit aucun résultat spontané). @returns {number} */
    get pending() {
      return actifs.size;
    },
  };
  return pool;
}

/**
 * Données de chunk synthétiques (un sommet, aucun WebGL) : le renderer ne lit que id/planet/key/center/
 * minHeight et passe les buffers à buildChunkGeometry.
 * @param {number} id
 * @param {number} planet
 * @param {string} key
 * @param {number} [minHeight]
 * @returns {ChunkGeometryData}
 */
function donneesFactices(id, planet, key, minHeight = 0) {
  return {
    id, planet, key,
    center: new THREE.Vector3(0, 0, Cfg.Planet.RADIUS),
    positions: new Float32Array(3), normals: new Float32Array(3), colors: new Float32Array(3),
    heights: new Float32Array(1), indices: new Uint32Array(0), minHeight, maxHeight: 0,
  };
}

/**
 * Monte tous les chunks demandés par le pool factice (drain simulé : onChunk pour chaque requête).
 * @param {PlanetRenderer} renderer
 * @param {PoolFactice} pool
 * @param {number} [minHeight]
 * @returns {void}
 */
function monterTout(renderer, pool, minHeight = 0) {
  for (const requete of pool.requests) {
    renderer.onChunk(donneesFactices(requete.id, requete.planet, requete.key, minHeight));
  }
}

/** Matériau terrain factice (ShaderMaterial vierge, aucun GL). @returns {THREE.ShaderMaterial} */
function materiaFactice() {
  return new THREE.ShaderMaterial();
}

test("PlanetBody.setup(0) : nom Planet_A, position (0,0,0), enfants Terrain et Océan (rayon 1000)", () => {
  const body = new PlanetBody();
  body.setup(0, materiaFactice());
  assert.equal(body.name, "Planet_A");
  assert.equal(body.planetId, 0);
  assert.ok(body.position.distanceTo(new THREE.Vector3(0, 0, 0)) < 1e-9);
  const terrain = body.getTerrain();
  assert.ok(terrain instanceof THREE.Group);
  assert.equal(terrain?.name, "Terrain");
  const ocean = body.getOcean();
  assert.ok(ocean instanceof THREE.Mesh);
  assert.equal(ocean?.name, "Ocean");
  const sphere = /** @type {THREE.SphereGeometry} */ (ocean?.geometry);
  assert.equal(sphere.parameters.radius, Cfg.Planet.RADIUS);
  assert.equal(sphere.parameters.widthSegments, Cfg.Ocean.RADIAL_SEGMENTS);
  assert.equal(sphere.parameters.heightSegments, Cfg.Ocean.RINGS);
  assert.equal(body.children.length, 2);
});

test("PlanetBody.setup(1) et (2) : Planet_B à (16000,0,0), Planet_C à (9000,0,6000)", () => {
  const bodyB = new PlanetBody();
  bodyB.setup(1, materiaFactice());
  assert.equal(bodyB.name, "Planet_B");
  assert.ok(bodyB.position.distanceTo(new THREE.Vector3(16000, 0, 0)) < 1e-9);
  const bodyC = new PlanetBody();
  bodyC.setup(2, materiaFactice());
  assert.equal(bodyC.name, "Planet_C");
  assert.ok(bodyC.position.distanceTo(new THREE.Vector3(9000, 0, 6000)) < 1e-9);
});

test("PlanetBody.setup deux fois : recrée proprement (pas d'enfants en double)", () => {
  const body = new PlanetBody();
  body.setup(0, materiaFactice());
  body.setup(0, materiaFactice());
  assert.equal(body.children.length, 2);
  assert.equal(body.getTerrain()?.children.length, 1);
  assert.equal(body.getTerrain()?.children[0].name, "planet-0");
});

test("PlanetBody.isGroundMeshed : faux avant montage, faux sans setup", () => {
  const body = new PlanetBody();
  assert.equal(body.isGroundMeshed(new THREE.Vector3(0, 0, Cfg.Planet.RADIUS)), false);
  body.setup(0, materiaFactice());
  assert.equal(body.isGroundMeshed(new THREE.Vector3(0, 0, Cfg.Planet.RADIUS)), false);
});

test("PlanetRenderer.preload : 96 feuilles demandées (priorité = profondeur), ready faux", () => {
  const pool = poolFactice();
  const renderer = new PlanetRenderer(0, pool, materiaFactice());
  assert.equal(renderer.ready, false);
  renderer.preload();
  assert.equal(pool.requests.length, FEUILLES_PRELOAD);
  assert.equal(FEUILLES_PRELOAD, 96);
  assert.ok(pool.requests.every((requete) => requete.priority === Cfg.Lod.STARTUP_DEPTH));
  assert.equal(renderer.ready, false);
  assert.equal(renderer.visibleChunks, 0);
});

test("après drain complet : ready vrai, visibleChunks = 96, aucun trou structurel", () => {
  const pool = poolFactice();
  const renderer = new PlanetRenderer(0, pool, materiaFactice());
  renderer.preload();
  monterTout(renderer, pool);
  assert.equal(renderer.ready, true);
  assert.equal(renderer.visibleChunks, 96);
  assert.equal(renderer.object3d.children.length, 96);
  assert.ok(renderer.object3d.children.every((mesh) => mesh.visible));
});

test("onChunk obsolète : autre planète ou id périmé → visibleChunks inchangé", () => {
  const pool = poolFactice();
  const renderer = new PlanetRenderer(0, pool, materiaFactice());
  renderer.preload();
  monterTout(renderer, pool);
  const requete = pool.requests[0];
  renderer.onChunk(donneesFactices(requete.id, 1, requete.key)); // autre planète
  renderer.onChunk(donneesFactices(999999, 0, requete.key)); // id inconnu
  renderer.onChunk(donneesFactices(requete.id, 0, "5:6:3:3")); // id déjà monté, autre clé
  assert.equal(renderer.visibleChunks, 96);
  assert.equal(renderer.object3d.children.length, 96);
});

test("update caméra au-dessus de la surface : demande des feuilles, isGroundMeshed vrai après montage", () => {
  const pool = poolFactice();
  const renderer = new PlanetRenderer(0, pool, materiaFactice());
  const cameraWorld = new THREE.Vector3(0, 0, Cfg.Planet.RADIUS + 1000);
  renderer.update(cameraWorld);
  // Les feuilles désirées (profondeur 1 ou 2 selon la distance au nœud) sont demandées.
  assert.ok(pool.requests.length > 0);
  assert.ok(pool.requests.every((requete) => requete.priority > 0));
  assert.equal(renderer.isGroundMeshed(new THREE.Vector3(0, 0, Cfg.Planet.RADIUS)), false);
  monterTout(renderer, pool);
  assert.equal(renderer.ready, true);
  assert.equal(renderer.isGroundMeshed(new THREE.Vector3(0, 0, Cfg.Planet.RADIUS)), true);
  // Hors de la planète (centre) : jamais maillé.
  assert.equal(renderer.isGroundMeshed(new THREE.Vector3(0, 0, 0)), false);
});

test("update caméra loin : fusion vers la profondeur 0, chunks lointains libérés après montage des parents", () => {
  const pool = poolFactice();
  const renderer = new PlanetRenderer(0, pool, materiaFactice());
  renderer.preload();
  monterTout(renderer, pool);
  renderer.update(new THREE.Vector3(0, 0, 12000));
  // Les 6 racines (profondeur 0) sont désirées ; les 96 chunks profonds restent des remplaçants visibles.
  assert.equal(pool.requests.length, 96 + 6);
  assert.equal(renderer.visibleChunks, 96);
  // Montage des 6 parents : les chunks profonds ne couvrent plus rien → libérés.
  for (const requete of pool.requests.slice(96)) {
    renderer.onChunk(donneesFactices(requete.id, requete.planet, requete.key));
  }
  assert.equal(renderer.object3d.children.length, 6);
  assert.equal(renderer.visibleChunks, 6);
  assert.equal(renderer.ready, true);
});

test("onChunk après disparition du quadtree (entrée annulée) : ignoré", () => {
  const pool = poolFactice();
  const renderer = new PlanetRenderer(0, pool, materiaFactice());
  renderer.preload();
  const obsolete = pool.requests[0];
  renderer.update(new THREE.Vector3(0, 0, 12000)); // les feuilles profondeur 2 cessent d'être désirées
  assert.ok(pool.annulees.includes(obsolete.id));
  renderer.onChunk(donneesFactices(obsolete.id, 0, obsolete.key));
  assert.equal(renderer.object3d.children.length, 0);
  assert.equal(renderer.visibleChunks, 0);
});

test("isGroundMeshed hors axe : direction (1, 0, −0,4)/√1,16 → seule la cellule exacte 0:2:3:2 la couvre", () => {
  // Vrai inverse vérifié indépendamment (résolution du système de spherification + recomposition à 1e-16) :
  // su = 0.525226, sv = 0 → faceUvToDir(0, 0.762613, 0.5) = direction ; cellule profondeur 2 = colonne 3.
  const pointSol = new THREE.Vector3(1, 0, -0.4).normalize().multiplyScalar(Cfg.Planet.RADIUS);
  // Monte UNIQUEMENT la cellule exacte : la direction doit y être couverte.
  const poolJuste = poolFactice();
  const rendererJuste = new PlanetRenderer(0, poolJuste, materiaFactice());
  rendererJuste.preload();
  const requeteJuste = poolJuste.requests.find((requete) => requete.key === "0:2:3:2");
  assert.ok(requeteJuste !== undefined, "la feuille 0:2:3:2 est demandée au preload");
  rendererJuste.onChunk(donneesFactices(requeteJuste.id, 0, requeteJuste.key));
  assert.equal(rendererJuste.isGroundMeshed(pointSol), true);
  // Monte UNIQUEMENT la cellule voisine (colonne 2) : la direction n'y est PAS (colonne exacte = 3).
  const poolVoisin = poolFactice();
  const rendererVoisin = new PlanetRenderer(0, poolVoisin, materiaFactice());
  rendererVoisin.preload();
  const requeteVoisin = poolVoisin.requests.find((requete) => requete.key === "0:2:2:2");
  assert.ok(requeteVoisin !== undefined, "la feuille 0:2:2:2 est demandée au preload");
  rendererVoisin.onChunk(donneesFactices(requeteVoisin.id, 0, requeteVoisin.key));
  assert.equal(rendererVoisin.isGroundMeshed(pointSol), false);
});

test("isGroundMeshed hors axe : 96 feuilles montées, toute direction du sol est couverte (pas de trou)", () => {
  const pool = poolFactice();
  const renderer = new PlanetRenderer(0, pool, materiaFactice());
  renderer.preload();
  monterTout(renderer, pool);
  let graine = 42; // rng déterministe (Math.random interdit dans les tests reproductibles)
  const suivant = () => {
    graine = (graine * 1103515245 + 12345) % 2147483648;
    return graine / 2147483648;
  };
  for (let tirage = 0; tirage < 200; tirage += 1) {
    const direction = new THREE.Vector3(
      suivant() * 2 - 1, suivant() * 2 - 1, suivant() * 2 - 1,
    ).normalize();
    const pointSol = direction.clone().multiplyScalar(Cfg.Planet.RADIUS);
    assert.equal(renderer.isGroundMeshed(pointSol), true, `direction non couverte : ${direction.toArray()}`);
  }
});

test("dispose : requêtes annulées (pending 0), géométries libérées, matériau terrain intact", (t) => {
  const pool = poolFactice();
  const material = materiaFactice();
  const spyMaterial = t.mock.method(material, "dispose");
  const renderer = new PlanetRenderer(0, pool, material);
  renderer.preload();
  assert.equal(pool.pending, 96);
  renderer.dispose();
  assert.equal(pool.pending, 0);
  assert.equal(pool.annulees.length, 96);

  // Géométries montées : 96 chunks montés puis dispose → chaque géométrie libérée, meshes retirés.
  const poolMonte = poolFactice();
  const rendererMonte = new PlanetRenderer(0, poolMonte, material);
  rendererMonte.preload();
  monterTout(rendererMonte, poolMonte);
  let liberees = 0;
  for (const enfant of rendererMonte.object3d.children) {
    const mesh = /** @type {THREE.Mesh} */ (enfant);
    mesh.geometry.addEventListener("dispose", () => { liberees += 1; });
  }
  rendererMonte.dispose();
  assert.equal(liberees, 96);
  assert.equal(rendererMonte.object3d.children.length, 0);
  assert.equal(spyMaterial.mock.callCount(), 0);
});

test("océan enfant : minHeight < 0 + matériau océan fourni → mesh enfant partageant la géométrie", () => {
  const pool = poolFactice();
  const oceanMaterial = materiaFactice();
  const renderer = new PlanetRenderer(0, pool, materiaFactice(), oceanMaterial);
  renderer.preload();
  const requete = pool.requests[0];
  renderer.onChunk(donneesFactices(requete.id, requete.planet, requete.key, -10));
  const mesh = /** @type {THREE.Mesh} */ (renderer.object3d.children[0]);
  assert.equal(mesh.children.length, 1);
  const oceanEnfant = /** @type {THREE.Mesh} */ (mesh.children[0]);
  assert.equal(oceanEnfant.material, oceanMaterial);
  assert.ok(oceanEnfant.geometry === mesh.geometry); // MÊME géométrie (S1 § 9.2)
  assert.equal(oceanEnfant.renderOrder, 1);
});
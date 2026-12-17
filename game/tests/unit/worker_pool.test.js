import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { Cfg } from "../../src/core/cfg.js";
import { TerrainWorkerPool } from "../../src/world/worker_pool.js";

/**
 * @typedef {import("../../src/world/chunk_mesh.js").ChunkGeometryData} ChunkGeometryData
 * @typedef {{
 *   recus: { id: number, planet: number, key: import("../../src/world/chunk_mesh.js").ChunkKey }[],
 *   termine: number,
 *   send: (req: import("../../src/world/chunk_mesh.js").ChunkRequest) => void,
 *   terminate: () => void,
 * }} UniteFactice
 * @typedef {{ unite: UniteFactice, onResult: (data: ChunkGeometryData) => void }} EntreePool
 */

/**
 * Données synthétiques (fabrique factice) : un sommet, aucun WebGL.
 * @param {number} id
 * @param {number} planet
 * @param {string} key
 * @returns {ChunkGeometryData}
 */
function donneesFictives(id, planet, key) {
  return {
    id, planet, key, center: new THREE.Vector3(0, 0, 1000),
    positions: new Float32Array(3), normals: new Float32Array(3), colors: new Float32Array(3),
    heights: new Float32Array(1), indices: new Uint32Array(0), minHeight: 0, maxHeight: 0,
  };
}

/**
 * Fabrique factice différée : chaque unité enregistre ses demandes ; le test déclenche les résultats.
 * @returns {{ unites: EntreePool[], fabrique: import("../../src/world/worker_pool.js").WorkerFactory }}
 */
function fabriqueDifferee() {
  /** @type {EntreePool[]} */
  const unites = [];
  /** @type {import("../../src/world/worker_pool.js").WorkerFactory} */
  const fabrique = (onResult) => {
    /** @type {UniteFactice} */
    const unite = {
      recus: [],
      termine: 0,
      send: (req) => unite.recus.push(req),
      terminate: () => { unite.termine += 1; },
    };
    unites.push({ unite, onResult });
    return unite;
  };
  return { unites, fabrique };
}

/**
 * Livre le résultat factice de la demande `id`, via l'unité qui l'a reçue.
 * @param {EntreePool[]} unites
 * @param {number} id
 * @param {number} planet
 * @param {string} key
 * @returns {void}
 */
function livrerResultat(unites, id, planet, key) {
  for (const entree of unites) {
    if (entree.unite.recus.some((req) => req.id === id)) {
      entree.onResult(donneesFictives(id, planet, key));
      return;
    }
  }
  assert.fail(`la demande ${id} n'a jamais été dispatchée`);
}

test("constructeur par défaut : Cfg.Lod.WORKER_COUNT unités créées (régression « count ?? 0 »)", () => {
  assert.equal(Cfg.Lod.WORKER_COUNT, 4);
  let creations = 0;
  const pool = new TerrainWorkerPool(undefined, (_onResult) => {
    creations += 1;
    return { send: () => {}, terminate: () => {} };
  });
  assert.equal(creations, 4, "4 fabriques créées par défaut, jamais 0");
  pool.dispose();
});

test("fabrique par défaut (null) : maillage synchrone via buildChunkData sur le fil principal", () => {
  const pool = new TerrainWorkerPool();
  const id = pool.request(0, "0:2:1:1", 1);
  assert.equal(id, 1);
  /** @type {ChunkGeometryData[]} */
  const out = [];
  assert.equal(pool.drain(out, 6), 1);
  assert.equal(out[0].key, "0:2:1:1");
  assert.equal(out[0].id, 1);
  assert.equal(out[0].positions.length, (33 * 33 + 4 * 33) * 3);
  pool.dispose();
});

test("request : ids croissants et uniques ; dédup de la même clé", () => {
  const { unites, fabrique } = fabriqueDifferee();
  const pool = new TerrainWorkerPool(4, fabrique);
  const ids = [];
  for (let index = 0; index < 10; index += 1) {
    ids.push(pool.request(0, `0:2:${index}:0`, index));
  }
  assert.equal(new Set(ids).size, 10, "10 ids uniques");
  assert.deepEqual(ids, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "ids croissants");
  // Dédup : la même (planète, clé) rend l'id existant, sans nouvelle unité dispatchée.
  const doublon = pool.request(0, "0:2:4:0", 0);
  assert.equal(doublon, ids[4], "même clé → id existant");
  assert.equal(pool.pending, 10, "4 en cours + 6 en attente");
  // Les 4 unités libres ont chacune reçu une demande ; les 6 autres attendent.
  for (const entree of unites) assert.equal(entree.unite.recus.length, 1);
  pool.dispose();
});

test("drain : au plus max résultats, du plus prioritaire au moins ; file vide → 0", () => {
  const { unites, fabrique } = fabriqueDifferee();
  const pool = new TerrainWorkerPool(4, fabrique);
  const priorites = [5, 3, 9, 1, 7, 2, 8, 4, 6, 0];
  priorites.forEach((priorite, index) => pool.request(0, `0:3:${index}:0`, priorite));
  /** @type {ChunkGeometryData[]} */
  const outVide = [];
  assert.equal(pool.drain(outVide, 6), 0, "drain sur file vide → 0");
  // Livraison de toutes les demandes : chaque résultat libère l'unité, qui reprend la file (en boucle
  // jusqu'à épuisement : une demande n'est dispatchée qu'après libération d'une unité).
  const livres = new Set();
  while (livres.size < 10) {
    for (const entree of unites) {
      for (const req of entree.unite.recus) {
        if (!livres.has(req.id)) {
          livres.add(req.id);
          // Le pool envoie un ChunkRequest (clé reconvertie en objet) : on recompose l'id de chunk.
          const cle = `${req.key.face}:${req.key.depth}:${req.key.x}:${req.key.y}`;
          entree.onResult(donneesFictives(req.id, 0, cle));
        }
      }
    }
  }
  /** @type {ChunkGeometryData[]} */
  const out = [];
  assert.equal(pool.drain(out, 6), 6, "drain borné à max = 6");
  const parPriorite = priorites.map((priorite, index) => ({ priorite, index }))
    .sort((entreeA, entreeB) => entreeA.priorite - entreeB.priorite);
  const attendu = parPriorite.slice(0, 6).map(({ index }) => `0:3:${index}:0`);
  assert.deepEqual(out.map((data) => data.key), attendu, "ordre par priorité croissante");
  /** @type {ChunkGeometryData[]} */
  const reste = [];
  assert.equal(pool.drain(reste, 6), 4, "les 4 restants au drain suivant");
  pool.dispose();
});

test("redistribution : un résultat livré libère l'unité pour la demande la plus prioritaire", () => {
  const { unites, fabrique } = fabriqueDifferee();
  const pool = new TerrainWorkerPool(2, fabrique);
  const urgent = pool.request(0, "0:2:0:0", 9); // dispatchée immédiatement (unité 0).
  pool.request(0, "0:2:1:0", 5); // dispatchée (unité 1).
  const enAttente = pool.request(0, "0:2:2:0", 1); // la plus prioritaire des deux en attente.
  pool.request(0, "0:2:3:0", 7);
  assert.equal(pool.pending, 4);
  livrerResultat(unites, urgent, 0, "0:2:0:0");
  // L'unité libérée reprend la demande la plus prioritaire en attente (priorité 1).
  assert.equal(unites[0].unite.recus[1].id, enAttente);
  pool.dispose();
});

test("cancel : retire de la file, ignore un résultat tardif, id inconnu sans effet", () => {
  const { unites, fabrique } = fabriqueDifferee();
  const pool = new TerrainWorkerPool(1, fabrique);
  const enCours = pool.request(0, "0:2:0:0", 1);
  const enAttente = pool.request(0, "0:2:1:0", 2); // l'unité est occupée : en file.
  pool.cancel(enAttente);
  pool.cancel(9999); // id inconnu : sans effet, sans erreur.
  assert.equal(pool.pending, 1, "seule la demande en cours reste");
  // Résultat tardif de la demande en cours annulée : ignoré à l'arrivée.
  pool.cancel(enCours);
  livrerResultat(unites, enCours, 0, "0:2:0:0");
  /** @type {ChunkGeometryData[]} */
  const out = [];
  assert.equal(pool.drain(out, 6), 0, "le résultat annulé n'est pas drainé");
  assert.equal(pool.pending, 0);
  pool.dispose();
});

test("fabrique synchrone : cancel après réception d'un résultat non drainé", () => {
  const pool = new TerrainWorkerPool(); // fabrique par défaut : résultats immédiats.
  const id = pool.request(0, "0:2:2:2", 1);
  pool.cancel(id);
  /** @type {ChunkGeometryData[]} */
  const out = [];
  assert.equal(pool.drain(out, 6), 0, "le résultat annulé n'est pas drainé");
  pool.dispose();
});

test("dispose : pending 0, toutes les unités terminées, drain vide", () => {
  const { unites, fabrique } = fabriqueDifferee();
  const pool = new TerrainWorkerPool(2, fabrique);
  pool.request(0, "0:2:0:0", 1);
  pool.request(0, "0:2:1:0", 2);
  pool.dispose();
  assert.equal(pool.pending, 0);
  for (const entree of unites) assert.equal(entree.unite.termine, 1, "terminate appelé une fois");
  /** @type {ChunkGeometryData[]} */
  const out = [];
  assert.equal(pool.drain(out, 6), 0);
});
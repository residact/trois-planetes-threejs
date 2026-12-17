import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { PlanetMaterials } from "../../src/world/planet_materials.js";
import { TERRAIN_VERTEX_SHADER, TERRAIN_FRAGMENT_SHADER } from "../../src/world/shaders/terrain.js";
import { Cfg } from "../../src/core/cfg.js";

// Contrat T-0017 : ShaderMaterial du terrain, un par planète en cache, uniforms d'après S1 § 9.3,
// setSunDirection propagate. Pas de compilation GPU ici : on vérifie uniforms, cache et gabarits GLSL.

test("terrainMaterial : cache — même objet à chaque appel pour une planète, différent entre planètes", () => {
  const terra0 = PlanetMaterials.terrainMaterial(0);
  const terra1 = PlanetMaterials.terrainMaterial(0);
  const kharon = PlanetMaterials.terrainMaterial(1);
  assert.equal(terra0, terra1);
  assert.notEqual(terra0, kharon);
  assert.ok(terra0 instanceof THREE.ShaderMaterial);
});

test("uniforms du terrain Terra : uSeed ≈ 58,82, uSunIntensity 3, uAmbient 0,15, vertexColors true", () => {
  const material = PlanetMaterials.terrainMaterial(0);
  assert.ok(Math.abs(material.uniforms.uSeed.value - 58.82) < 1e-6);
  assert.equal(material.uniforms.uSunIntensity.value, Cfg.Sun.INTENSITY);
  assert.equal(material.uniforms.uSunIntensity.value, 3);
  assert.equal(material.uniforms.uAmbient.value, Cfg.Sun.AMBIENT);
  assert.equal(material.uniforms.uAmbient.value, 0.15);
  assert.equal(material.vertexColors, true);
});

test("uPlanetCenter de Terra = (0, 0, 0) et uSunDir est un Vector3", () => {
  const material = PlanetMaterials.terrainMaterial(0);
  const center = material.uniforms.uPlanetCenter.value;
  assert.deepEqual([center.x, center.y, center.z], [0, 0, 0]);
  assert.ok(material.uniforms.uSunDir.value instanceof THREE.Vector3);
});

test("setSunDirection : normalise et propage à tous les matériaux, y compris ceux créés après l'appel", () => {
  PlanetMaterials.setSunDirection(new THREE.Vector3(0, 2, 0));
  const avant = PlanetMaterials.terrainMaterial(1);
  const sun = avant.uniforms.uSunDir.value;
  assert.ok(Math.abs(sun.x) < 1e-6 && Math.abs(sun.y - 1) < 1e-6 && Math.abs(sun.z) < 1e-6);
  // Matériau créé APRÈS l'appel : il hérite de la direction courante.
  const apres = PlanetMaterials.terrainMaterial(2);
  const sun2 = apres.uniforms.uSunDir.value;
  assert.ok(Math.abs(sun2.y - 1) < 1e-6);
  // L'input n'est pas muté.
  assert.equal(avant.uniforms.uSunDir.value.length(), 1);
});

test("setSunDirection avec vecteur nul : pas de division par zéro, direction conservée", () => {
  PlanetMaterials.setSunDirection(new THREE.Vector3(0, 2, 0));
  PlanetMaterials.setSunDirection(new THREE.Vector3(0, 0, 0));
  const material = PlanetMaterials.terrainMaterial(0);
  const sun = material.uniforms.uSunDir.value;
  assert.ok(Math.abs(sun.y - 1) < 1e-6, "la direction précédente doit être conservée");
});

test("gabarits GLSL : includes logdepthbuf_* et tonemapping_fragment présents", () => {
  assert.ok(TERRAIN_VERTEX_SHADER.includes("#include <logdepthbuf_pars_vertex>"));
  assert.ok(TERRAIN_VERTEX_SHADER.includes("#include <logdepthbuf_vertex>"));
  assert.ok(TERRAIN_FRAGMENT_SHADER.includes("#include <logdepthbuf_pars_fragment>"));
  assert.ok(TERRAIN_FRAGMENT_SHADER.includes("#include <logdepthbuf_fragment>"));
  assert.ok(TERRAIN_VERTEX_SHADER.includes("#include <logdepthbuf_vertex>"));
  assert.ok(TERRAIN_FRAGMENT_SHADER.includes("#include <tonemapping_fragment>"));
  assert.ok(TERRAIN_FRAGMENT_SHADER.includes("#include <colorspace_fragment>"));
});

test("terrainMaterial(9) : planète inconnue — ne lève pas (matériau vierge), pas de crash", () => {
  const originalError = console.error;
  console.error = () => {};
  try {
    const material = PlanetMaterials.terrainMaterial(9);
    assert.ok(material instanceof THREE.ShaderMaterial);
    assert.equal(material.uniforms.uSunDir, undefined);
  } finally {
    console.error = originalError;
  }
});
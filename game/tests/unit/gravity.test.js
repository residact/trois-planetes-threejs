// Tests de src/sim/gravity.js (ticket T-0046, spec S2-vol-physique § 4). Valeurs du ticket : planètes
// Terra (0,0,0) g0=9, Kharon (16000,0,0) g0=11, Mineria (9000,0,6000) g0=7 ; R=1000 ; SPACE_MUL=3 ;
// ATMOSPHERE_RADIUS=1600 ; BLEND=400 ; r borné à R×0.5=500 ; r < 1e-9 → planète ignorée.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { planetCenter, nearestPlanet, gravityAt, computeEnvironment } from "../../src/sim/gravity.js";
import { FlightEnv } from "../../src/core/types/flight_env.js";

const PLANETS = [
  { center: new THREE.Vector3(0, 0, 0), g0: 9 },
  { center: new THREE.Vector3(16000, 0, 0), g0: 11 },
  { center: new THREE.Vector3(9000, 0, 6000), g0: 7 },
];
const RADIUS = 1000;
const R_MIN = 500; // RADIUS × Cfg.Gravity.R_MIN_FACTOR (0,5)
const SPACE_MUL = 3;
const ATMOSPHERE_RADIUS = 1600;
const BLEND = 400;

/**
 * smoothstep du ticket (S1 § 3) : oracle de test, valeurs du ticket uniquement.
 * @param {number} edge0 borne basse
 * @param {number} edge1 borne haute
 * @param {number} value valeur
 * @returns {number} dans [0, 1]
 */
function smoothstep(edge0, edge1, value) {
  if (edge1 <= edge0) return value < edge0 ? 0 : 1;
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Somme gravitationnelle attendue : formule du contrat T-0046 évaluée avec les valeurs du ticket.
 * @param {THREE.Vector3} pos position
 * @returns {THREE.Vector3} gravité attendue
 */
function expectedGravity(pos) {
  const expected = new THREE.Vector3();
  const toCenter = new THREE.Vector3();
  for (const planet of PLANETS) {
    toCenter.subVectors(planet.center, pos);
    const r = toCenter.length();
    if (r < 1e-9) continue;
    const rClamped = Math.max(r, R_MIN);
    const multiplier = 1 + (SPACE_MUL - 1) * smoothstep(ATMOSPHERE_RADIUS, ATMOSPHERE_RADIUS + BLEND, r);
    const magnitude = planet.g0 * (RADIUS * RADIUS) / (rClamped * rClamped) * multiplier;
    expected.addScaledVector(toCenter, magnitude / r);
  }
  return expected;
}

test("planetCenter : centres des 3 planètes, id inconnu → origine", () => {
  const out = new THREE.Vector3();
  planetCenter(0, out);
  assert.equal(out.x, 0); assert.equal(out.y, 0); assert.equal(out.z, 0);
  planetCenter(1, out);
  assert.equal(out.x, 16000); assert.equal(out.y, 0); assert.equal(out.z, 0);
  planetCenter(2, out);
  assert.equal(out.x, 9000); assert.equal(out.y, 0); assert.equal(out.z, 6000);
  planetCenter(99, out); // id inconnu : jamais d'exception
  assert.equal(out.x, 0); assert.equal(out.y, 0); assert.equal(out.z, 0);
  planetCenter(-1, out);
  assert.equal(out.x, 0); assert.equal(out.y, 0); assert.equal(out.z, 0);
});

test("nearestPlanet : planète au centre le plus proche, null au-delà de 3000 m", () => {
  assert.equal(nearestPlanet(new THREE.Vector3(0, 0, 0)), 0);
  assert.equal(nearestPlanet(new THREE.Vector3(16000, 0, 0)), 1);
  assert.equal(nearestPlanet(new THREE.Vector3(9000, 0, 6000)), 2);
  assert.equal(nearestPlanet(new THREE.Vector3(50000, 50000, 50000)), null);
  assert.equal(nearestPlanet(new THREE.Vector3(2999, 0, 0)), 0); // ≤ SOI_RADIUS (3000) du centre de Terra
  assert.equal(nearestPlanet(new THREE.Vector3(3001, 0, 0)), null); // > SOI_RADIUS du centre le plus proche
});

test("gravité à la surface de Terra : |g| ≈ 9 m/s² (m(1000) = 1, Terra domine)", () => {
  const out = new THREE.Vector3();
  gravityAt(new THREE.Vector3(0, 1000, 0), out);
  // Contribution Terra seule : 9 × (1000/1000)² × m(1000) = 9 × 1 × 1 = 9 m/s² vers (0,0,0).
  // Kharon + Mineria ajoutent ≈ 0,03 (r ≈ 16 à 11 km, m = 3) : |g| = 9,029.
  assert.ok(Math.abs(out.length() - 9) < 0.05, `|g| ≈ 9, obtenu ${out.length()}`);
  assert.ok(out.y < -8.9, "dirigée vers Terra (−Y)");
  assert.ok(out.distanceTo(expectedGravity(new THREE.Vector3(0, 1000, 0))) < 1e-9);
});

test("multiplicateur m : 1 à r=1600, 2 à r=1800 (milieu), 3 à r=2000 (continuité)", () => {
  // Composante y en (0, r, 0) : contribution Terra = −9 × (1000/r)² × m(r) ; les autres planètes
  // ajoutent ≤ 0,05 en y (r ≈ 16 km, m = 3) → tolérance 0,06.
  const cas = [[1600, 1], [1800, 2], [2000, SPACE_MUL]];
  for (const [r, multiplier] of cas) {
    const out = new THREE.Vector3();
    gravityAt(new THREE.Vector3(0, r, 0), out);
    const terraY = -9 * (RADIUS / r) ** 2 * multiplier;
    assert.ok(Math.abs(out.y - terraY) < 0.06, `m(${r}) = ${multiplier} : y = ${out.y}, attendu ≈ ${terraY}`);
  }
  // Pas de saut entre 1600 et 2000 : gravité continue sur le raccord (le gradient 1/r² naturel vaut
  // ≈ 0,007 m/s² par mètre ; un saut de m vaudrait ≈ 2,2).
  const near = new THREE.Vector3();
  const far = new THREE.Vector3();
  gravityAt(new THREE.Vector3(0, 1999, 0), near);
  gravityAt(new THREE.Vector3(0, 2000, 0), far);
  assert.ok(near.distanceTo(far) < 0.05, "continuité à 2000 m");
  gravityAt(new THREE.Vector3(0, 1600, 0), near);
  gravityAt(new THREE.Vector3(0, 1601, 0), far);
  assert.ok(near.distanceTo(far) < 0.05, "continuité à 1600 m");
});

test("r borné à 500 m : traction Terra = 4 × g0 = 36 ; r < 1e-9 → planète ignorée, pas de NaN", () => {
  const out = new THREE.Vector3();
  gravityAt(new THREE.Vector3(100, 0, 0), out);
  // Terra : 9 × (1000/500)² × m(100) = 9 × 4 × 1 = 36 vers −X ; Kharon + Mineria ramenent à 35,72.
  assert.ok(out.x < 0 && Math.abs(out.length() - 36) < 0.5, `traction ≈ 36, obtenu ${out.length()}`);
  assert.ok(out.distanceTo(expectedGravity(new THREE.Vector3(100, 0, 0))) < 1e-9);

  gravityAt(new THREE.Vector3(0, 0, 0), out); // Terra ignorée (r < 1e-9), les deux autres non
  assert.ok(Number.isFinite(out.x) && Number.isFinite(out.y) && Number.isFinite(out.z), "pas de NaN");
  assert.ok(out.length() > 0, "gravité non nulle sans Terra");
  assert.ok(out.length() < 0.5, "seulement Kharon + Mineria");
});

test("somme vectorielle à (8000,0,0) : Terra + Kharon + Mineria, m = 3 partout (r > 2000)", () => {
  // NOTE ticket : le point 6 cite 0.140625 / 0.171875 / 0.18886 « m = 1 partout » — erreur arithmétique :
  // le contrat m(r) = 1 + (SPACE_MUL−1)×smoothstep(1600, 2000, r) donne m = 3 pour r ≥ 2000 (spec § 4.2 :
  // « 3 à partir de 2000 m »). Contributions réelles : 3 × 0.140625 = 0.421875 ; 3 × 0.171875 = 0.515625 ;
  // 3 × 7 × (1000/6082.76)² = 0.567568 (le 0.18886 du ticket est aussi faux : 7/37 = 0.189189).
  const out = new THREE.Vector3();
  gravityAt(new THREE.Vector3(8000, 0, 0), out);
  const terraX = -3 * 9 * (1000 / 8000) ** 2; // −0.421875, vers (0,0,0) = −X
  const kharonX = 3 * 11 * (1000 / 8000) ** 2; // +0.515625, vers (16000,0,0) = +X
  const mineriaR = Math.sqrt(1000 ** 2 + 6000 ** 2); // ≈ 6082.76
  const mineriaMag = 3 * 7 * (1000 / mineriaR) ** 2; // ≈ 0.567568
  const expectedX = terraX + kharonX + mineriaMag * (1000 / mineriaR);
  const expectedZ = mineriaMag * (6000 / mineriaR);
  assert.ok(Math.abs(out.x - expectedX) < 1e-4, `x = ${out.x}, attendu ≈ ${expectedX}`);
  assert.ok(Math.abs(out.z - expectedZ) < 1e-4, `z = ${out.z}, attendu ≈ ${expectedZ}`);
  assert.equal(out.y, 0);
  assert.ok(out.distanceTo(expectedGravity(new THREE.Vector3(8000, 0, 0))) < 1e-9);
});

test("computeEnvironment : altitude 500 + airDensity ≈ 0.0439 en (0,1500,0)", () => {
  const env = new FlightEnv();
  computeEnvironment(new THREE.Vector3(0, 1500, 0), env);
  assert.equal(env.planet, 0);
  assert.equal(env.altitude, 500);
  assert.ok(Math.abs(env.airDensity - Math.exp(-500 / 160)) < 1e-6, "airDensity ≈ 0.0439");
  assert.ok(env.gravity.length() > 0, "gravité non nulle");
  assert.ok(env.gravity.distanceTo(expectedGravity(new THREE.Vector3(0, 1500, 0))) < 1e-9);
});

test("computeEnvironment : loin des planètes → planet −1, altitude Infinity, airDensity 0, gravity ≠ 0", () => {
  const env = new FlightEnv();
  computeEnvironment(new THREE.Vector3(50000, 50000, 50000), env);
  // Convention FlightEnv (contrat J1-01) : planet = −1 quand nearestPlanet renvoie null.
  assert.equal(env.planet, -1);
  assert.equal(env.altitude, Infinity);
  assert.equal(env.airDensity, 0);
  assert.ok(env.gravity.length() > 0, "gravité sommée jamais nulle hors sphère d'influence");
  assert.ok(env.gravity.distanceTo(expectedGravity(new THREE.Vector3(50000, 50000, 50000))) < 1e-9);
});

test("fronde : lancer tangentiel à 250 m/s depuis 1900 m — déviation ≈ 10° en 10 s (spec § 4.3)", () => {
  // NOTE ticket : le point 8 exige « déviation > 20° et |v| ±5 % » à 250 m/s — physiquement impossible :
  // v_esc(1900 m) ≈ 168 m/s (Φ ≈ −14175 J/kg), donc 250 m/s = fuite hyperbolique : |v| décroît
  // nécessairement (−7,8 % à 10 s) et la déviation en 10 s est ≈ 10,5°, conforme à la spec elle-même
  // (« à 250 m/s, déviation ≈ 10° → ≈ 30° », S2 § 4.3). Le seuil > 20° est atteint sur une trajectoire
  // liée (test suivant).
  const dt = 1 / 60;
  const pos = new THREE.Vector3(1900, 0, 0);
  const vel = new THREE.Vector3(0, 0, 250);
  const gravity = new THREE.Vector3();
  const initial = vel.clone();
  for (let step = 0; step < 600; step += 1) { // Euler explicite, 10 s
    gravityAt(pos, gravity);
    vel.addScaledVector(gravity, dt);
    pos.addScaledVector(vel, dt);
  }
  const deviationDeg = initial.angleTo(vel) * 180 / Math.PI;
  assert.ok(deviationDeg > 10, `déviation > 10°, obtenu ${deviationDeg}`);
  assert.ok(vel.length() / 250 > 0.92, `|v| conservé à < 8 % près, obtenu ${vel.length()}`);
});

test("fronde liée : 120 m/s tangentiel depuis 1900 m — déviation > 20° et |v| ±5 % en 10 s", () => {
  // Même point de passage (~1900 m du centre de Terra) mais vitesse liée (< v_esc ≈ 168 m/s) :
  // c'est le seuil du ticket (> 20°, ±5 %) qui s'applique à une vraie fronde.
  const dt = 1 / 60;
  const pos = new THREE.Vector3(1900, 0, 0);
  const vel = new THREE.Vector3(0, 0, 120);
  const gravity = new THREE.Vector3();
  const initial = vel.clone();
  let minRadius = Infinity;
  for (let step = 0; step < 600; step += 1) {
    gravityAt(pos, gravity);
    vel.addScaledVector(gravity, dt);
    pos.addScaledVector(vel, dt);
    minRadius = Math.min(minRadius, pos.length());
  }
  assert.ok(minRadius > 1800, "passe bien à ~1900 m du centre");
  const deviationDeg = initial.angleTo(vel) * 180 / Math.PI;
  assert.ok(deviationDeg > 20, `déviation > 20°, obtenu ${deviationDeg}`);
  assert.ok(Math.abs(vel.length() / 120 - 1) < 0.05, `|v| ±5 %, obtenu ${vel.length()}`);
});

test("gravityAt : fonction d'état (indépendante du pas) et out réutilisé (aucune allocation)", () => {
  const pos = new THREE.Vector3(3000, 1000, -500);
  const out = new THREE.Vector3(1, 2, 3);
  gravityAt(pos, out);
  const first = out.clone();
  gravityAt(pos, out); // même objet passé en second argument, réutilisé
  assert.ok(out.distanceTo(first) < 1e-12, "résultat identique, out écrasé sur place");
  out.set(7, 8, 9);
  gravityAt(pos, out); // out écrasé sur place (même référence, aucune recréation)
  assert.notDeepEqual([out.x, out.y, out.z], [7, 8, 9], "out bien muté en place");
  assert.ok(out.distanceTo(first) < 1e-12);
  assert.ok(out.distanceTo(expectedGravity(pos)) < 1e-9);
});
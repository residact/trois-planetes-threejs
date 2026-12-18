// Tests du mapping pur état + commandes → demandes d'animation (ticket T-0067 ; plasma progressif : T-0080).
// Les exemples chiffrés viennent des tickets (plasma rampe à PLASMA_RATE 2/s, gear 0 / 1, cibles gimbal ±π/2,
// lissage 3 rad/s).

import assert from "node:assert/strict";
import { test } from "node:test";
import { Cfg } from "../../src/core/cfg.js";
import { computeShipAnim } from "../../src/entities/ship_animations.js";

/**
 * Nouvelle demande d'animation neutre pour un test.
 * @returns {{plasma: number, gear: number, floatSpeed: number, gimbalPitch: number, gimbalYaw: number}}
 */
function nouvelOut() {
  return { plasma: 0, gear: 0, floatSpeed: 0, gimbalPitch: 0, gimbalYaw: 0 };
}

/**
 * État du vaisseau par défaut (vivant, en vol, train rentré).
 * @returns {{alive: boolean, landed: boolean, gearDown: boolean}}
 */
function etatVol() {
  return { alive: true, landed: false, gearDown: false };
}

const ANIM = Cfg.Ship.ANIM;

test("plasma : rampe montée de 0 vers 0.5 : dt 0.1 → 0.2 ; dt 0.5 → 0.5 (saturée)", () => {
  assert.equal(ANIM.PLASMA_RATE, 2);
  const out = computeShipAnim(nouvelOut(), etatVol(), { forward: 1, lift: 0 }, false, 0.1);
  assert.ok(Math.abs(out.plasma - 0.2) < 1e-9);
  computeShipAnim(out, etatVol(), { forward: 1, lift: 0 }, false, 0.5);
  assert.ok(Math.abs(out.plasma - 0.5) < 1e-9, "delta 2 × 0.5 = 1 saturé à la cible 0.5");
});

test("plasma : rampe boost de 0 vers 1 : dt 0.25 → 0.5 ; deux appels → 1", () => {
  const out = computeShipAnim(nouvelOut(), etatVol(), { forward: 1, lift: 0 }, true, 0.25);
  assert.ok(Math.abs(out.plasma - 0.5) < 1e-9);
  computeShipAnim(out, etatVol(), { forward: 1, lift: 0 }, true, 0.25);
  assert.ok(Math.abs(out.plasma - 1) < 1e-9);
  assert.equal(ANIM.T_BOOST, 1);
});

test("plasma : extinction de 0.5 vers 0 : dt 0.1 → 0.3 ; dt 1 → 0 (jamais négatif)", () => {
  // Formule du contrat T-0080 : delta = min(|cible − courant|, PLASMA_RATE × dt) = min(0.5, 0.2) = 0.2.
  const out = nouvelOut();
  out.plasma = 0.5;
  computeShipAnim(out, etatVol(), { forward: 0, lift: 0 }, true, 0.1);
  assert.ok(Math.abs(out.plasma - 0.3) < 1e-9);
  computeShipAnim(out, etatVol(), { forward: 0, lift: 0 }, true, 1);
  assert.ok(Math.abs(out.plasma) < 1e-9);
  assert.equal(ANIM.T_OFF, 0);
});

test("plasma : dt ≤ 0 → valeur courante inchangée (rampe gelée)", () => {
  const out = nouvelOut();
  out.plasma = 0.3;
  computeShipAnim(out, etatVol(), { forward: 1, lift: 0 }, false, 0);
  assert.ok(Math.abs(out.plasma - 0.3) < 1e-9);
  computeShipAnim(out, etatVol(), { forward: 1, lift: 0 }, false, -0.5);
  assert.ok(Math.abs(out.plasma - 0.3) < 1e-9);
});

test("plasma : cible atteinte → delta 0 (stabilité)", () => {
  const out = nouvelOut();
  out.plasma = 0.5;
  computeShipAnim(out, etatVol(), { forward: 1, lift: 0 }, false, 10);
  assert.ok(Math.abs(out.plasma - 0.5) < 1e-9);
  computeShipAnim(out, etatVol(), { forward: 1, lift: 0 }, false, 10);
  assert.ok(Math.abs(out.plasma - 0.5) < 1e-9);
});

test("plasma : poussée normale (f = 1, boost false) → T_NORMAL 0.5", () => {
  // dt grand : la rampe sature immédiatement sur la cible discrète.
  const out = computeShipAnim(nouvelOut(), etatVol(), { forward: 1, lift: 0 }, false, 10);
  assert.ok(Math.abs(out.plasma - 0.5) < 1e-9);
  assert.equal(ANIM.T_NORMAL, 0.5);
});

test("plasma : BOOST (f = 1, boost true) → T_BOOST 1", () => {
  const out = computeShipAnim(nouvelOut(), etatVol(), { forward: 1, lift: 0 }, true, 10);
  assert.ok(Math.abs(out.plasma - 1) < 1e-9);
  assert.equal(ANIM.T_BOOST, 1);
});

test("plasma : poussée inactive (f = 0, l = 0) → T_OFF 0", () => {
  const out = computeShipAnim(nouvelOut(), etatVol(), { forward: 0, lift: 0 }, true, 10);
  assert.equal(out.plasma, 0);
  assert.equal(ANIM.T_OFF, 0);
});

test("plasma : lift seul au-delà de la zone morte allume le plasma", () => {
  const out = computeShipAnim(nouvelOut(), etatVol(), { forward: 0, lift: 0.5 }, false, 10);
  assert.ok(Math.abs(out.plasma - 0.5) < 1e-9);
});

test("mort : plasma 0 et floatSpeed 0 quelle que soit la poussée", () => {
  const etat = { alive: false, landed: false, gearDown: false };
  const out = computeShipAnim(nouvelOut(), etat, { forward: 1, lift: 1 }, true, 10);
  assert.equal(out.plasma, 0);
  assert.equal(out.floatSpeed, 0);
});

test("mort : le plasma ne saute pas : rampe de 0.5 vers 0, floatSpeed 0 immédiat", () => {
  const etat = { alive: false, landed: false, gearDown: false };
  const out = nouvelOut();
  out.plasma = 0.5;
  computeShipAnim(out, etat, { forward: 1, lift: 1 }, true, 0.1);
  assert.ok(Math.abs(out.plasma - 0.3) < 1e-9, "pas de saut immédiat, rampe vers 0");
  assert.equal(out.floatSpeed, 0);
});

test("gear : gearDown → GEAR_DOWN 0, sinon GEAR_UP 1", () => {
  const descendu = computeShipAnim(nouvelOut(), { alive: true, landed: false, gearDown: true },
    { forward: 0, lift: 0 }, false, 0.016);
  assert.equal(descendu.gear, 0);
  assert.equal(ANIM.GEAR_DOWN, 0);
  const rentre = computeShipAnim(nouvelOut(), etatVol(), { forward: 0, lift: 0 }, false, 0.016);
  assert.equal(rentre.gear, 1);
  assert.equal(ANIM.GEAR_UP, 1);
});

test("floatSpeed : en vol (vivant, non posé) → FLOAT_SPEED 1 ; posé au sol → 0", () => {
  const enVol = computeShipAnim(nouvelOut(), etatVol(), { forward: 0, lift: 0 }, false, 0.016);
  assert.equal(enVol.floatSpeed, 1);
  assert.equal(ANIM.FLOAT_SPEED, 1);
  const pose = computeShipAnim(nouvelOut(), { alive: true, landed: true, gearDown: true },
    { forward: 0, lift: 0 }, false, 0.016);
  assert.equal(pose.floatSpeed, 0);
});

test("gimbal : l = 1 (montée / stationnaire) → cible pitch +π/2 (jet vers le BAS)", () => {
  // dt grand : le gimbal atteint sa cible en un pas.
  const out = computeShipAnim(nouvelOut(), etatVol(), { forward: 0, lift: 1 }, false, 10);
  assert.ok(Math.abs(out.gimbalPitch - 1.5708) < 1e-3);
});

test("gimbal : l = −1 (descente) → cible pitch −π/2 (jet vers le HAUT)", () => {
  const out = computeShipAnim(nouvelOut(), etatVol(), { forward: 0, lift: -1 }, false, 10);
  assert.ok(Math.abs(out.gimbalPitch + 1.5708) < 1e-3);
});

test("gimbal : f = −1 (freinage) → cible yaw +π (jet vers l'AVANT, demi-tour)", () => {
  // dt grand : le gimbal atteint sa cible en un pas ; yaw +π/2 donnerait le BAS sur le rig réel.
  const out = computeShipAnim(nouvelOut(), etatVol(), { forward: -1, lift: 0 }, false, 10);
  assert.ok(Math.abs(out.gimbalYaw - Math.PI) < 1e-9);
});

test("gimbal : f = +1 (accélération) → cible yaw 0 (jet vers l'ARRIÈRE)", () => {
  const out = computeShipAnim(nouvelOut(), etatVol(), { forward: 1, lift: 0 }, false, 10);
  assert.ok(Math.abs(out.gimbalYaw) < 1e-9);
});

test("lissage : pitch et yaw depuis 0, dt = 0.5 → 1.5 puis cible (lift 1 → +π/2 ; forward −1 → +π)", () => {
  const out = nouvelOut();
  const commandes = { forward: -1, lift: 1 };
  assert.equal(ANIM.GIMBAL_RATE, 3);
  computeShipAnim(out, etatVol(), commandes, false, 0.5);
  assert.ok(Math.abs(out.gimbalPitch - 1.5) < 1e-9);
  assert.ok(Math.abs(out.gimbalYaw - 1.5) < 1e-9);
  // Pas suivant assez grand pour atteindre les deux cibles (π − 1,5 ≈ 1,64 rad > 3 × 0,5).
  computeShipAnim(out, etatVol(), commandes, false, 10);
  assert.ok(Math.abs(out.gimbalPitch - 1.5708) < 1e-3);
  assert.ok(Math.abs(out.gimbalYaw - Math.PI) < 1e-9);
});

test("lissage : dt ≤ 0 → aucun changement du gimbal", () => {
  const out = computeShipAnim(nouvelOut(), etatVol(), { forward: -1, lift: 1 }, false, 0);
  assert.equal(out.gimbalPitch, 0);
  assert.equal(out.gimbalYaw, 0);
  const outNegatif = computeShipAnim(nouvelOut(), etatVol(), { forward: -1, lift: 1 }, false, -0.5);
  assert.equal(outNegatif.gimbalPitch, 0);
  assert.equal(outNegatif.gimbalYaw, 0);
});

test("cas limite : out réutilisé (même référence renvoyée, aucune allocation)", () => {
  const out = nouvelOut();
  const renvoye = computeShipAnim(out, etatVol(), { forward: 1, lift: 0 }, false, 0.016);
  assert.strictEqual(renvoye, out);
});

test("cas limite : gimbal borné dans [−GIMBAL_MAX, +GIMBAL_MAX] et plasma rampé dans [0, 1]", () => {
  for (const forward of [-1, -0.5, 0, 0.5, 1]) {
    for (const lift of [-1, -0.2, 0, 0.2, 1]) {
      for (const boost of [false, true]) {
        const out = computeShipAnim(nouvelOut(), etatVol(), { forward, lift }, boost, 0.1);
        assert.ok(out.gimbalPitch >= -ANIM.GIMBAL_MAX && out.gimbalPitch <= ANIM.GIMBAL_MAX);
        assert.ok(out.gimbalYaw >= -ANIM.GIMBAL_MAX && out.gimbalYaw <= ANIM.GIMBAL_MAX);
        assert.ok(out.plasma >= 0 && out.plasma <= 1, `plasma ${out.plasma} hors [0, 1]`);
      }
    }
  }
  // Rampe saturée (dt grand) : plasma = cible discrète {0, 0.5, 1}.
  const valeursPlasma = new Set();
  for (const forward of [-1, 0, 1]) {
    for (const lift of [0, 1]) {
      for (const boost of [false, true]) {
        const out = computeShipAnim(nouvelOut(), etatVol(), { forward, lift }, boost, 10);
        valeursPlasma.add(out.plasma);
      }
    }
  }
  for (const valeur of valeursPlasma) {
    assert.ok(valeur === 0 || valeur === 0.5 || valeur === 1, `plasma ${valeur} hors {0, 0.5, 1}`);
  }
});
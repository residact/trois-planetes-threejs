// Tests du rig d'animation du vaisseau (T-0068) : clips glTF factices (THREE.NumberKeyframeTrack) passés en
// second argument, scène factice avec nœuds propulseur-1/2. Logique pure : node --test, sans navigateur.

import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { createShipRig } from "../../src/entities/ship_rig.js";
import { Cfg } from "../../src/core/cfg.js";

/**
 * Demandes d'animation (contrat T-0067).
 * @typedef {import("../../src/entities/ship_animations.js").ShipAnimOut} ShipAnimOut
 */

/**
 * Rig avec ses poignées internes (voir PoigneesShipRig dans ship_rig.js).
 * @typedef {{root: THREE.Object3D, update: (dt: number, anim: ShipAnimOut) => void,
 *   _mixer: THREE.AnimationMixer,
 *   _actionPlasma: THREE.AnimationAction | null,
 *   _actionFlottement: THREE.AnimationAction | null,
 *   _actionGear: THREE.AnimationAction | null}} RigDebug
 */

/**
 * Demandes d'animation par défaut, avec surcharges.
 * @param {Partial<ShipAnimOut>} surcharges champs à remplacer
 * @returns {ShipAnimOut}
 */
function animOut(surcharges = {}) {
  return { plasma: 0, gear: 0, floatSpeed: 0, gimbalPitch: 0, gimbalYaw: 0, ...surcharges };
}

/**
 * Scène factice : un Group « chasseur-v2 » avec les nœuds suivis par les clips et les propulseurs.
 * @param {boolean} avecPropulseurs false pour tester l'absence des nœuds gimbal
 * @returns {THREE.Group}
 */
function sceneFactice(avecPropulseurs = true) {
  const scene = new THREE.Group();
  scene.name = "chasseur-v2";
  const noms = avecPropulseurs
    ? ["propulseur-1", "propulseur-2", "plasma", "flotteur", "train"]
    : ["plasma", "flotteur", "train"];
  for (const nom of noms) {
    const noeud = new THREE.Object3D();
    noeud.name = nom;
    scene.add(noeud);
  }
  return scene;
}

/**
 * Clip factice : une piste numérique sur `pisteCible`, de 0 à `duree`.
 * @param {string} nom nom du clip
 * @param {number} duree durée (s)
 * @param {string} pisteCible chemin de piste (ex. "plasma.position[y]")
 * @param {readonly [number, number]} valeurs valeurs aux bornes
 * @returns {THREE.AnimationClip}
 */
function clipFactice(nom, duree, pisteCible, valeurs) {
  const piste = new THREE.NumberKeyframeTrack(pisteCible, [0, duree], [valeurs[0], valeurs[1]]);
  return new THREE.AnimationClip(nom, duree, [piste]);
}

/**
 * Clips du rig : plasma 1 s, flottement 6 s, train 1,5 s (durées du ticket T-0068).
 * @returns {THREE.AnimationClip[]}
 */
function clipsComplets() {
  const reglages = Cfg.Ship.ANIM;
  return [
    clipFactice(reglages.CLIP_PLASMA, 1, "plasma.position[y]", [0, 10]),
    clipFactice(reglages.CLIP_FLOAT, 6, "flotteur.position[y]", [0, 6]),
    clipFactice(reglages.CLIP_GEAR, 1.5, "train.rotation[x]", [0, 1]),
  ];
}

/**
 * Accès aux poignées internes du rig (cast depuis le contrat ShipRig).
 * @param {ReturnType<typeof createShipRig>} rig rig créé par createShipRig
 * @returns {RigDebug}
 */
function debugRig(rig) {
  return /** @type {RigDebug} */ (rig);
}

test("scène glTF null : rig inerte, root = Group vide nommé « ShipRig », update sans exception", () => {
  const rig = createShipRig(null, clipsComplets());
  assert.ok(rig.root instanceof THREE.Group);
  assert.equal(rig.root.name, "ShipRig");
  assert.equal(rig.root.children.length, 0);
  rig.update(0.5, animOut({ plasma: 1, floatSpeed: 1, gear: 1 }));
});

test("plasma : t = 1 → action.time = 1 et action en pause ; t = 0,5 → time 0,5 ; t = 0 → time 0", () => {
  const rig = createShipRig(sceneFactice(), clipsComplets());
  const { _actionPlasma: action } = debugRig(rig);
  assert.ok(action !== null);
  rig.update(0.1, animOut({ plasma: 1 }));
  assert.equal(action.paused, true);
  assert.ok(Math.abs(action.time - 1) < 1e-6);
  rig.update(0.1, animOut({ plasma: 0.5 }));
  assert.ok(Math.abs(action.time - 0.5) < 1e-6);
  rig.update(0.1, animOut({ plasma: 0 }));
  assert.equal(action.time, 0);
});

test("flottement : floatSpeed 1 → getEffectiveTimeScale() = 1 et loop ; floatSpeed 0 → timeScale 0", () => {
  const rig = createShipRig(sceneFactice(), clipsComplets());
  const { _actionFlottement: action } = debugRig(rig);
  assert.ok(action !== null);
  rig.update(0.1, animOut({ floatSpeed: 1 }));
  assert.equal(action.getEffectiveTimeScale(), 1);
  assert.equal(action.loop, THREE.LoopRepeat);
  assert.ok(action.isRunning());
  rig.update(0.1, animOut({ floatSpeed: 0 }));
  assert.equal(action.getEffectiveTimeScale(), 0);
});

test("train : gear = 1 → cible 1,5, rate = duration/1,5 = 1/s (0,5 après un pas, 1,5 après trois)", () => {
  const rig = createShipRig(sceneFactice(), clipsComplets());
  const { _actionGear: action } = debugRig(rig);
  assert.ok(action !== null);
  rig.update(0.5, animOut({ gear: 1 }));
  assert.ok(Math.abs(action.time - 0.5) < 1e-6);
  rig.update(0.5, animOut({ gear: 1 }));
  rig.update(0.5, animOut({ gear: 1 }));
  assert.ok(Math.abs(action.time - 1.5) < 1e-6);
});

test("train : gear = 0 → cible 0, la course est réversible", () => {
  const rig = createShipRig(sceneFactice(), clipsComplets());
  const { _actionGear: action } = debugRig(rig);
  assert.ok(action !== null);
  for (let pas = 0; pas < 3; pas += 1) rig.update(0.5, animOut({ gear: 1 }));
  assert.ok(Math.abs(action.time - 1.5) < 1e-6);
  rig.update(0.5, animOut({ gear: 0 }));
  assert.ok(Math.abs(action.time - 1.0) < 1e-6);
});

test("gimbal : gimbalPitch/gimbalYaw → rotation.x/.y des deux nœuds propulseur", () => {
  const scene = sceneFactice();
  const rig = createShipRig(scene, clipsComplets());
  rig.update(0.016, animOut({ gimbalPitch: 1.5708, gimbalYaw: 0.3 }));
  for (const nom of ["propulseur-1", "propulseur-2"]) {
    const propulseur = scene.getObjectByName(nom);
    assert.ok(propulseur);
    assert.ok(Math.abs(propulseur.rotation.x - 1.5708) < 1e-9);
    assert.ok(Math.abs(propulseur.rotation.y - 0.3) < 1e-9);
  }
});

test("gimbal : nœuds propulseur absents → aucun plantage", () => {
  const rig = createShipRig(sceneFactice(false), clipsComplets());
  assert.doesNotThrow(() => rig.update(0.016, animOut({ gimbalPitch: 1.5708, gimbalYaw: 0.3 })));
});

test("dt ≤ 0 : mixer.update ignoré (mixer.time inchangé) et gimbal inchangé", () => {
  const scene = sceneFactice();
  const rig = createShipRig(scene, clipsComplets());
  rig.update(0.5, animOut({ gimbalPitch: 1 }));
  const { _mixer: mixer } = debugRig(rig);
  const tempsMixer = mixer.time;
  rig.update(0, animOut({ gimbalPitch: 0 }));
  rig.update(-1, animOut({ gimbalPitch: 0 }));
  assert.equal(mixer.time, tempsMixer);
  const propulseur = scene.getObjectByName("propulseur-1");
  assert.ok(propulseur);
  assert.equal(propulseur.rotation.x, 1);
});

test("clip absent du tableau animations : action manquante ignorée sans exception", () => {
  const rig = createShipRig(sceneFactice(), []);
  const debug = debugRig(rig);
  assert.equal(debug._actionPlasma, null);
  assert.equal(debug._actionFlottement, null);
  assert.equal(debug._actionGear, null);
  rig.update(0.5, animOut({ plasma: 1, floatSpeed: 1, gear: 1, gimbalPitch: 1 }));
});

test("pivot_360 : référencé (réservé) mais JAMAIS joué — aucune action sur ce clip", () => {
  const reglages = Cfg.Ship.ANIM;
  const clipPivot = clipFactice(reglages.CLIP_PIVOT, 2, "plasma.position[y]", [0, 1]);
  const rig = createShipRig(sceneFactice(), [...clipsComplets(), clipPivot]);
  const { _mixer: mixer } = debugRig(rig);
  assert.equal(mixer.existingAction(clipPivot), null);
  rig.update(0.5, animOut({ plasma: 1 }));
  assert.equal(mixer.existingAction(clipPivot), null);
});
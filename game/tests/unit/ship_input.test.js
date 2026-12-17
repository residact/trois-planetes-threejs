import assert from "node:assert/strict";
import { test } from "node:test";
import { Actions } from "../../src/core/actions.js";
import { ShipInput } from "../../src/core/ship_input.js";
import { Cfg } from "../../src/core/cfg.js";

// T-0007 : manche virtuel souris, axes clavier et poll (S2 § 1). Les actions sont simulées avec Actions.feed(),
// comme une vraie touche ; aucune lecture de KeyboardEvent ni de DOM.

const DT = 1 / 60;

/** Nouveau ShipInput branché sur un vrai module Actions (structurellement un ActionsLike). */
function makeInput() {
  const actions = new Actions();
  return { actions, input: new ShipInput(actions) };
}

test("W → thrust = 1 ; W+S → thrust = 0", () => {
  const { actions, input } = makeInput();
  actions.feed("thrust_forward", true);
  assert.equal(input.poll(DT).thrust, 1);
  actions.feed("thrust_back", true);
  assert.equal(input.poll(DT).thrust, 0);
});

test("D → roll = 1, A → roll = −1", () => {
  const { actions, input } = makeInput();
  actions.feed("roll_right", true);
  assert.equal(input.poll(DT).roll, 1);
  actions.feed("roll_right", false);
  actions.feed("roll_left", true);
  assert.equal(input.poll(DT).roll, -1);
});

test("E → yaw > 0, Q → yaw < 0", () => {
  const { actions, input } = makeInput();
  actions.feed("yaw_right", true);
  assert.ok(input.poll(DT).yaw > 0);
  actions.feed("yaw_right", false);
  actions.feed("yaw_left", true);
  assert.ok(input.poll(DT).yaw < 0);
});

test("flèches → strafe : droite = 1, gauche = −1 ; Espace/Ctrl → lift ±1", () => {
  const { actions, input } = makeInput();
  actions.feed("strafe_right", true);
  assert.equal(input.poll(DT).strafe, 1);
  actions.feed("strafe_right", false);
  actions.feed("strafe_left", true);
  assert.equal(input.poll(DT).strafe, -1);
  actions.feed("strafe_left", false);
  actions.feed("lift_up", true);
  assert.equal(input.poll(DT).lift, 1);
  actions.feed("lift_up", false);
  actions.feed("lift_down", true);
  assert.equal(input.poll(DT).lift, -1);
});

test("+100 px sur x → 0 < stick.x ≤ 1 (0,4 avant décroissance, sensibilité 0,004 rad/px)", () => {
  const { input } = makeInput();
  input.setCaptured(true);
  input.feedMouseMove(100, 0);
  const controls = input.poll(DT);
  assert.ok(input.stick.x > 0 && input.stick.x <= 0.4);
  // Valeur exacte : 100 px × 0,004 = 0,4 puis décroissance exp(−0,8 × dt) dans le même poll.
  assert.ok(Math.abs(input.stick.x - 0.4 * Math.exp(-Cfg.Ship.MOUSE_RECENTER * DT)) < 1e-9);
  assert.ok(controls.yaw > 0 && controls.yaw <= 1);
});

test("sans mouvement, le stick décroît à chaque poll (× exp(−0,8 × dt))", () => {
  const { input } = makeInput();
  input.setCaptured(true);
  input.feedMouseMove(100, 0);
  input.poll(DT);
  const avant = input.stick.x;
  input.poll(0.1);
  const attendu = avant * Math.exp(-Cfg.Ship.MOUSE_RECENTER * 0.1);
  assert.ok(Math.abs(input.stick.x - attendu) < 1e-9);
  assert.ok(input.stick.x < avant);
  input.poll(0.1);
  assert.ok(input.stick.x < avant * Math.exp(-Cfg.Ship.MOUSE_RECENTER * 0.1));
});

test("souris vers le haut → pitch > 0", () => {
  const { input } = makeInput();
  input.setCaptured(true);
  input.feedMouseMove(0, -100);
  input.poll(DT);
  assert.ok(input.stick.y < 0);
  assert.ok(input.poll(DT).pitch > 0);
});

test("sans capture : stick = 0, yaw = pitch = 0, fire faux", () => {
  const { actions, input } = makeInput();
  input.feedMouseMove(100, 100);
  actions.feed("fire", true);
  const controls = input.poll(DT);
  assert.equal(input.stick.x, 0);
  assert.equal(input.stick.y, 0);
  assert.equal(controls.yaw, 0);
  assert.equal(controls.pitch, 0);
  assert.equal(controls.fire, false);
  // Deltas purgés même sans capture : un poll suivant sans nouveau mouvement garde le manche à zéro.
  input.poll(DT);
  assert.equal(input.stick.x, 0);
});

test("avec capture : fire = clic gauche maintenu", () => {
  const { actions, input } = makeInput();
  input.setCaptured(true);
  actions.feed("fire", true);
  assert.equal(input.poll(DT).fire, true);
  actions.feed("fire", false);
  assert.equal(input.poll(DT).fire, false);
});

test("missile = front montant pendant le pas, purgé par endFrame", () => {
  const { actions, input } = makeInput();
  actions.feed("missile", true);
  assert.equal(input.poll(DT).missile, true);
  actions.feed("missile", false);
  actions.endFrame();
  assert.equal(input.poll(DT).missile, false);
});

test("pressed(gear) vrai une fois par appui, faux au poll suivant", () => {
  const { actions, input } = makeInput();
  actions.feed("gear", true);
  assert.equal(input.pressed("gear"), true);
  input.poll(DT);
  assert.equal(input.pressed("gear"), false);
  // Nouvel appui après relâchement : le front redevient lisible.
  actions.feed("gear", false);
  input.poll(DT);
  actions.feed("gear", true);
  assert.equal(input.pressed("gear"), true);
});

test("poll() renvoie toujours la même instance (aucune allocation par frame)", () => {
  const { input } = makeInput();
  assert.equal(input.poll(DT), input.poll(DT));
});

test("releaseAll() remet touches, fronts, deltas et stick à zéro", () => {
  const { actions, input } = makeInput();
  input.setCaptured(true);
  actions.feed("thrust_forward", true);
  actions.feed("gear", true);
  input.feedMouseMove(200, -200);
  input.releaseAll();
  assert.equal(input.stick.x, 0);
  assert.equal(input.stick.y, 0);
  assert.equal(input.isDown("thrust_forward"), false);
  assert.equal(input.pressed("gear"), false);
  const controls = input.poll(DT);
  assert.equal(controls.thrust, 0);
  assert.equal(controls.yaw, 0);
  assert.equal(controls.pitch, 0);
  assert.equal(controls.fire, false);
});

test("setCaptured(false) remet manche et deltas à zéro", () => {
  const { input } = makeInput();
  input.setCaptured(true);
  input.feedMouseMove(100, 50);
  input.poll(DT);
  assert.ok(input.stick.x !== 0);
  input.setCaptured(false);
  assert.equal(input.isCaptured(), false);
  assert.equal(input.stick.x, 0);
  assert.equal(input.stick.y, 0);
  // Deltas purgés : sans capture, un nouveau poll ne réintègre rien.
  input.poll(DT);
  assert.equal(input.stick.x, 0);
});

test("stick borné ±1 par axe", () => {
  const { input } = makeInput();
  input.setCaptured(true);
  input.feedMouseMove(10000, -10000);
  const controls = input.poll(DT);
  assert.ok(Math.abs(input.stick.x) <= 1);
  assert.ok(Math.abs(input.stick.y) <= 1);
  assert.ok(controls.yaw <= 1 && controls.yaw >= -1);
});
import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { ALL, buildBindings } from "../../src/core/input_setup.js";
import { Cfg } from "../../src/core/cfg.js";
import { EventBus } from "../../src/core/events.js";
import { Ids, nextEntityId, resetEntityIds } from "../../src/core/ids.js";

// Contrats partagés (T-0001) : les valeurs chiffrées de docs/conception/ vivent dans Cfg, Ids et les liaisons
// d'entrées. Les valeurs attendues viennent de la conception, jamais du code testé.

test("Cfg.Planet : trois planètes de 1 km de rayon, positions et gravités de la conception", () => {
  assert.equal(Cfg.Planet.RADIUS, 1000);
  assert.equal(Cfg.Planet.ATMOSPHERE_RADIUS, 1600);
  assert.equal(Cfg.Planet.SOI_RADIUS, 3000);
  assert.equal(Cfg.Planet.PLANETS.length, 3);
  const [terra, kharon, mineria] = Cfg.Planet.PLANETS;
  assert.equal(terra.name, "Terra");
  assert.deepEqual(terra.position.toArray(), [0, 0, 0]);
  assert.equal(terra.g0, 9);
  assert.equal(terra.seed, 1337);
  assert.equal(kharon.name, "Kharon");
  assert.deepEqual(kharon.position.toArray(), [16000, 0, 0]);
  assert.equal(kharon.g0, 11);
  assert.equal(kharon.seed, 6661);
  assert.equal(mineria.name, "Mineria");
  assert.deepEqual(mineria.position.toArray(), [9000, 0, 6000]);
  assert.equal(mineria.g0, 7);
  assert.equal(mineria.seed, 4242);
});

test("Cfg.Ship : poussées, vitesses et turbo de la conception § 02", () => {
  assert.equal(Cfg.Ship.THRUST_MAIN, 60);
  assert.equal(Cfg.Ship.THRUST_VERTICAL, 25);
  assert.equal(Cfg.Ship.THRUST_LATERAL, 20);
  assert.equal(Cfg.Ship.MAX_SPEED_ATMO, 80);
  assert.equal(Cfg.Ship.MAX_SPEED_SPACE, 350);
  assert.equal(Cfg.Ship.BOOST_MULTIPLIER, 4);
  assert.equal(Cfg.Ship.BOOST_DURATION, 5);
  assert.equal(Cfg.Ship.BOOST_RECHARGE, 8);
  assert.equal(Cfg.Ship.SAFETY_MAX_SPEED, 1500);
  assert.equal(Cfg.Ship.HULL, 100);
  assert.equal(Cfg.Ship.MOUSE_SENSITIVITY, 0.004);
});

test("Cfg.Resources : prix et gisements de Mineria (fer 60, cristal 32, plasma 14)", () => {
  assert.equal(Cfg.Resources.TYPES.iron.price, 10);
  assert.equal(Cfg.Resources.TYPES.crystal.price, 25);
  assert.equal(Cfg.Resources.TYPES.plasma.price, 60);
  assert.equal(Cfg.Resources.TYPES.iron.deposits, 60);
  assert.equal(Cfg.Resources.TYPES.crystal.deposits, 32);
  assert.equal(Cfg.Resources.TYPES.plasma.deposits, 14);
});

test("Cfg.Upgrades : coque 100/150/220/300, arme 10/14/20/28, soute 10→50", () => {
  assert.deepEqual([...Cfg.Upgrades.TRACKS.hull.values], [100, 150, 220, 300]);
  assert.deepEqual([...Cfg.Upgrades.TRACKS.weapon.values], [10, 14, 20, 28]);
  assert.deepEqual([...Cfg.Upgrades.TRACKS.cargo.values], [10, 20, 35, 50]);
});

test("Cfg.Enemy.THREAT : seuils de menace 0/400/1000/2000/3500, raids 3→6 chasseurs", () => {
  const Seuils = Cfg.Enemy.THREAT.map((palier) => palier.delivered);
  assert.deepEqual([...Seuils], [0, 400, 1000, 2000, 3500]);
  assert.equal(Cfg.Enemy.THREAT[0].raidSize, 0);
  assert.equal(Cfg.Enemy.THREAT[1].raidSize, 3);
  assert.equal(Cfg.Enemy.THREAT[4].raidSize, 6);
  assert.equal(Cfg.Enemy.Fighter.HP, 40);
  assert.equal(Cfg.Enemy.Harvester.HP, 120);
  assert.equal(Cfg.EnemyBase.HQ_HP, 3000);
});

test("Cfg.Landing : atterrissage < 6 m/s et < 25°, destruction > 10 m/s, eau 20 PV/s", () => {
  assert.equal(Cfg.Landing.MAX_SPEED, 6);
  assert.ok(Math.abs(THREE.MathUtils.radToDeg(Cfg.Landing.MAX_TILT) - 25) < 1e-9);
  assert.equal(Cfg.Landing.DESTROY_SPEED, 10);
  assert.equal(Cfg.Landing.WATER_DPS, 20);
});

test("Cfg.Sun : cycle de 20 min, intensité 3, ambiance 0,15 ; Cfg.Reentry : alertes 0,3 et 0,7", () => {
  assert.equal(Cfg.Sun.CYCLE_PERIOD, 1200);
  assert.equal(Cfg.Sun.INTENSITY, 3);
  assert.equal(Cfg.Sun.AMBIENT, 0.15);
  assert.equal(Cfg.Reentry.WARN, 0.3);
  assert.equal(Cfg.Reentry.CRITICAL, 0.7);
});

test("Ids : énumérations gelées, valeurs stables de la conception", () => {
  assert.equal(Ids.Planet.A, 0);
  assert.equal(Ids.Planet.C, 2);
  assert.equal(Ids.Team.ENEMY, 1);
  assert.equal(Ids.Ore.PLASMA, 2);
  assert.equal(Ids.Biome.SNOW, 4);
  assert.equal(Ids.MessageKind.DANGER, 2);
  assert.equal(Ids.PLAYER_ID, 1);
  assert.ok(Object.isFrozen(Ids.Planet));
});

test("Ids : les ids d'entités sont croissants et réinitialisables", () => {
  resetEntityIds();
  const first = nextEntityId();
  const second = nextEntityId();
  assert.equal(first, Ids.PLAYER_ID + 1);
  assert.equal(second, first + 1);
});

test("EventBus : abonnement, émission, désabonnement sur un événement du jeu", () => {
  const bus = new EventBus();
  /** @type {string[]} */
  const recu = [];
  const off = bus.on("message", (payload) => recu.push(payload.text));
  bus.emit("message", { text: "Bienvenue sur Terra.", kind: Ids.MessageKind.INFO, duration: 12 });
  off();
  bus.emit("message", { text: "ignoré", kind: Ids.MessageKind.WARN, duration: 3 });
  assert.deepEqual(recu, ["Bienvenue sur Terra."]);
});

test("EventBus : cause de dégâts numérique Ids.DamageCause (CRASH 0, WATER 1), T-0056", () => {
  const bus = new EventBus();
  /** @type {number[]} */
  const causes = [];
  bus.on("player:damaged", (payload) => causes.push(payload.cause));
  bus.on("player:destroyed", (payload) => causes.push(payload.cause));
  bus.emit("player:damaged", { amount: 5, hp: 95, cause: Ids.DamageCause.CRASH });
  bus.emit("player:destroyed", { cause: Ids.DamageCause.WATER });
  assert.deepEqual(causes, [0, 1], "cause === 0 (CRASH) puis cause === 1 (WATER), forme numérique");
});

test("EventBus : threat_changed et raid_started transportent leur charge", () => {
  const bus = new EventBus();
  /** @type {number[]} */
  const niveaux = [];
  /** @type {number[]} */
  const tailles = [];
  bus.on("threat_changed", (payload) => niveaux.push(payload.level));
  bus.on("raid_started", (payload) => tailles.push(payload.size));
  bus.emit("threat_changed", { level: 2 });
  bus.emit("raid_started", { size: 4 });
  assert.deepEqual(niveaux, [2]);
  assert.deepEqual(tailles, [4]);
});

test("liaisons d'entrées : toutes les actions de ALL sont liées depuis Cfg.Keys", () => {
  const premier = buildBindings();
  const second = buildBindings();
  assert.deepEqual(second, premier, "idempotent");
  for (const action of ALL) assert.ok(Array.isArray(premier[action]), `action ${action} liée`);
  assert.equal(ALL.length, 19);
});

test("liaisons d'entrées : schéma conception (Q/D roulis ; A/E lacet ; Z/S poussée), T-0043", () => {
  const bindings = buildBindings();
  assert.deepEqual(bindings.thrust_forward, [Cfg.Keys.THRUST_FORWARD]);
  assert.deepEqual(bindings.thrust_forward, ["KeyW"], "étiquette Z en AZERTY = code physique KeyW");
  assert.deepEqual(bindings.thrust_back, ["KeyS"], "étiquette S");
  assert.deepEqual(bindings.yaw_left, ["KeyQ"], "étiquette A en AZERTY = code physique KeyQ");
  assert.deepEqual(bindings.yaw_right, ["KeyE"], "étiquette E");
  assert.deepEqual(bindings.roll_left, ["KeyA"], "étiquette Q en AZERTY = code physique KeyA");
  assert.deepEqual(bindings.roll_right, ["KeyD"], "étiquette D");
  assert.deepEqual(bindings.strafe_left, ["ArrowLeft"]);
  assert.deepEqual(bindings.lift_up, ["Space"]);
  assert.deepEqual(bindings.lift_down, ["ControlLeft"], "Ctrl gauche");
  assert.deepEqual(bindings.boost, ["ShiftLeft"], "Maj gauche");
  assert.deepEqual(bindings.missile, ["KeyR", "Mouse2"], "R et clic droit");
  assert.deepEqual(bindings.fire, ["Mouse0"], "clic gauche");
  assert.deepEqual(bindings.gear, ["KeyG"]);
  assert.deepEqual(bindings.flight_assist, ["KeyV"]);
  assert.deepEqual(bindings.base_menu, ["KeyB"]);
  assert.deepEqual(bindings.minimap, ["KeyM"]);
  assert.deepEqual(bindings.pause, ["Escape"]);
});

test("Cfg : blocs gelés, pas de réécriture possible", () => {
  assert.ok(Object.isFrozen(Cfg));
  assert.ok(Object.isFrozen(Cfg.Planet));
  assert.ok(Object.isFrozen(Cfg.Keys));
  assert.throws(() => {
    // @ts-expect-error écrit volontairement illégal : les blocs de Cfg sont gelés (THREEJS.md §2).
    Cfg.Sim.DT = 1;
  }, TypeError);
});
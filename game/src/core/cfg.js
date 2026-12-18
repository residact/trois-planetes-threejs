// Source unique de vérité de toutes les constantes du jeu (traduit de src/config.ts de l'original).
// Réservé à l'architecte : les agents lisent, ne modifient jamais (seul un ticket « contrat » ajoute une clé).
// Unités : mètres, secondes, radians (sauf mention « deg »). Couleurs RGB 0..1.
// Accès : Cfg.Ship.MAX_SPEED_SPACE, Cfg.Ship.ENGINES.FLAME_MAX, etc. (blocs imbriqués en UPPER_SNAKE_CASE).
// Objets gelés ; les THREE.Vector3 / THREE.Color sont immuables par convention (jamais réassignés par le code).
// Façade FINALE (contrats T-0081 lot A, T-0082 lot B, T-0083 lot C) : les 43 namespaces vivent dans les 6 modules
// cfg_core / cfg_space / cfg_ship / cfg_game / cfg_base / cfg_meta ; ils sont ré-assemblés ici SANS changer de
// référence (Cfg.Base === cfg_base.Base…). Aucun namespace n'est défini en dur dans ce fichier.
import { Sim, Render, Planet, Terrain, Lod, DeepSky, GasGiant } from "./cfg_core.js";
import { Gravity, Asteroids, Sun, StarField, Ocean, Atmosphere, Reentry, Air, Camera } from "./cfg_space.js";
import { Ship, Landing, Assist } from "./cfg_ship.js";
import {
  Resources, Mining, Upgrades, Shield, Base, EnemyBase, Defenses, Turret, Enemy, Death, Combat,
} from "./cfg_base.js";
import { Clouds, Minimap, Scanner, PlayerMissiles, Aim, Extractor } from "./cfg_game.js";
import { Keys, Spawn, Testbed, Messages, Perf, World, Hud } from "./cfg_meta.js";

// Ré-export des types des modules extraits : les importateurs (sim/relief_raw_sim.js…) lisent
// « import("../core/cfg.js").PlanetConfig » ; l'API publique de cfg.js reste inchangée.
/** @typedef {import("./cfg_core.js").PlanetConfig} PlanetConfig */
/** @typedef {import("./cfg_space.js").GravityPlanetConfig} GravityPlanetConfig */

/** Toutes les valeurs de réglage du jeu, groupées par domaine. Aucune logique, objets gelés. */
export const Cfg = Object.freeze({
  // Nomspaces extraits dans cfg_core.js (mêmes références d'objets congelés).
  Sim,
  Render,
  Planet,
  Terrain,
  Lod,
  DeepSky,
  GasGiant,
  // Nomspaces extraits dans cfg_space.js (mêmes références d'objets congelés).
  Gravity,
  Asteroids,
  Sun,
  StarField,
  Ocean,
  Atmosphere,
  Reentry,
  Air,
  Camera,
  // Nomspaces extraits dans cfg_ship.js (mêmes références d'objets congelés).
  Ship,
  Landing,
  Assist,
  // Nomspaces extraits dans cfg_base.js (mêmes références d'objets congelés).
  Resources,
  Mining,
  Upgrades,
  Shield,
  Base,
  EnemyBase,
  Defenses,
  Turret,
  Enemy,
  Death,
  Combat,
  // Nomspaces extraits dans cfg_game.js (mêmes références d'objets congelés).
  Clouds,
  Minimap,
  Scanner,
  PlayerMissiles,
  Aim,
  Extractor,
  // Nomspaces extraits dans cfg_meta.js (mêmes références d'objets congelés).
  Keys,
  Spawn,
  Testbed,
  Messages,
  Perf,
  World,
  Hud,
});

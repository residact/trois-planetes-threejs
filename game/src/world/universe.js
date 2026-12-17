// Module d'intégration du monde (docs/03-architecture-threejs.md § 1.2) : étoiles, planètes, environnement de
// vol. J1 : planète A seulement (Cfg.Spawn.BUILT_PLANETS). Le pool de maillage est CELUI, partagé par toutes
// les planètes, de world/planet.js (une seule instance) : Universe le draine vers les PlanetRenderer (budget
// Cfg.Lod.MAX_UPLOADS_PER_FRAME par image). Gravité : g0 × (R / r)² vers le centre de la planète la plus
// proche (≤ Cfg.Planet.SOI_RADIUS) ; GravitySim (somme des planètes, géante gazeuse) arrive au J2.
import * as THREE from "three";
import * as planetModule from "./planet.js";
import { Cfg } from "../core/cfg.js";
import { FlightSim } from "../sim/flight_sim.js";
import { PlanetMaterials } from "./planet_materials.js";
import { Stars } from "./stars.js";

/**
 * @typedef {import("../core/types/flight_env.js").FlightEnv} FlightEnv
 * @typedef {import("./chunk_mesh.js").ChunkGeometryData} ChunkGeometryData
 * @typedef {import("./planet.js").PlanetBody} PlanetBody
 * @typedef {import("./sun.js").SunLight} SunLight
 */

// Temporaires au niveau du module : updateView, fillEnv et isGroundMeshed n'allouent rien par frame.
const scratchOffset = new THREE.Vector3();

/** Buffer de drain du pool partagé (réutilisé, aucune allocation par image). @type {ChunkGeometryData[]} */
const drainBuffer = [];

export class Universe extends THREE.Group {
  constructor() {
    super();
    this.name = "Universe";
    /** Planètes construites, par ordre de construction. @type {PlanetBody[]} */
    this._planets = [];
    /** Planète construite par id (valeur de Ids.Planet), null si non construite.
     * @type {(PlanetBody | null)[]} */
    this._byPlanetId = Cfg.Planet.PLANETS.map(() => null);
    /** @type {Stars | null} */
    this._stars = null;
    /** @type {SunLight | null} */
    this._sun = null;
  }

  /**
   * Crée les enfants « Stars » et « Planet_A » (PlanetBody + PlanetMaterials + PlanetRenderer, pool partagé) :
   * une PlanetBody par entrée de Cfg.Spawn.BUILT_PLANETS, préchargée (STARTUP_DEPTH). La direction du soleil
   * est écrite dans les matériaux du terrain avant leur création.
   * @param {SunLight} sun soleil du système (direction lue pour les matériaux du terrain)
   * @returns {void}
   */
  build(sun) {
    this._sun = sun;
    PlanetMaterials.setSunDirection(sun.direction);
    this._stars = new Stars();
    this._stars.build(Cfg.StarField.COUNT, Cfg.StarField.SEED);
    this.add(this._stars);
    for (const planetId of Cfg.Spawn.BUILT_PLANETS) {
      const body = new planetModule.PlanetBody();
      body.setup(planetId, PlanetMaterials.terrainMaterial(planetId));
      body.getRenderer()?.preload();
      this._planets.push(body);
      this._byPlanetId[planetId] = body;
      this.add(body);
    }
  }

  /**
   * Pas de simulation (J1 : rien ; J3 : cycle du soleil).
   * @param {number} _dt durée du pas (secondes)
   * @returns {void}
   */
  step(_dt) {
    // J1 : aucun pas de simulation côté univers (le cycle du soleil arrive au J3).
  }

  /**
   * Par image : quadtree de chaque planète (caméra monde convertie en repère local par le renderer), drain
   * borné du pool partagé (Cfg.Lod.MAX_UPLOADS_PER_FRAME) vers les PlanetRenderer, direction du soleil dans
   * les matériaux du terrain, étoiles sur la caméra.
   * @param {THREE.Vector3} camPos position caméra (monde)
   * @param {number} _dt durée de l'image (s) ; inutilisée au J1 : la phase du soleil est fixe
   * @returns {void}
   */
  updateView(camPos, _dt) {
    if (this._sun !== null) PlanetMaterials.setSunDirection(this._sun.direction);
    for (const planetId of Cfg.Spawn.BUILT_PLANETS) {
      this._byPlanetId[planetId]?.getRenderer()?.update(camPos);
    }
    const pool = planetModule.sharedTerrainPool();
    drainBuffer.length = 0;
    const count = pool.drain(drainBuffer, Cfg.Lod.MAX_UPLOADS_PER_FRAME);
    for (let index = 0; index < count; index += 1) {
      const data = drainBuffer[index];
      this._byPlanetId[data.planet]?.getRenderer()?.onChunk(data);
    }
    drainBuffer.length = 0;
    this._stars?.follow(camPos);
  }

  /**
   * Nombre de planètes construites (J1 : 1).
   * @returns {number}
   */
  readyCount() {
    return this._planets.length;
  }

  /**
   * Planète construite (PlanetBody), null si absente.
   * @param {number} planet valeur de Ids.Planet
   * @returns {PlanetBody | null}
   */
  getPlanet(planet) {
    return this._byPlanetId[planet] ?? null;
  }

  /**
   * Remplit out pour un vaisseau en pos : planète = celle construite la plus proche dont la distance au centre
   * est ≤ Cfg.Planet.SOI_RADIUS (sinon −1, espace) ; altitude au-dessus du niveau de la mer ; densité d'air
   * via FlightSim.airDensity ; gravité vers le centre, g0 × (R / r)² (Terra : 9 m/s² à la surface).
   * @param {THREE.Vector3} pos position du vaisseau (monde)
   * @param {FlightEnv} out environnement réutilisé (aucune allocation)
   * @returns {void}
   */
  fillEnv(pos, out) {
    const planetId = this._nearestPlanet(pos);
    out.gasDensity = 0;
    if (planetId < 0) {
      out.planet = -1;
      out.gravity.set(0, 0, 0);
      out.airDensity = 0;
      out.altitude = Infinity;
      return;
    }
    const config = Cfg.Planet.PLANETS[planetId];
    scratchOffset.copy(pos).sub(config.position);
    const distance = scratchOffset.length();
    const altitude = distance - Cfg.Planet.RADIUS;
    out.planet = planetId;
    out.altitude = altitude;
    out.airDensity = FlightSim.airDensity(altitude);
    if (distance > 0) {
      const radius = Cfg.Planet.RADIUS;
      const magnitude = (config.g0 * radius * radius) / (distance * distance);
      out.gravity.copy(scratchOffset).multiplyScalar(-magnitude / distance);
    } else {
      out.gravity.set(0, 0, 0);
    }
  }

  /**
   * Vrai si le terrain de la planète la plus proche est maillé sous worldPos ; vrai si aucune planète proche.
   * @param {THREE.Vector3} worldPos position à tester (monde)
   * @returns {boolean}
   */
  isGroundMeshed(worldPos) {
    const planetId = this._nearestPlanet(worldPos);
    if (planetId < 0) return true;
    return this._byPlanetId[planetId]?.isGroundMeshed(worldPos) ?? false;
  }

  /**
   * Libère tout ce que build() a créé : chunks (PlanetRenderer), océan provisoire de chaque planète, étoiles
   * (géométrie et matériau). Le pool partagé et les matériaux du terrain (cache PlanetMaterials) appartiennent
   * au modules qui les partagent : ils ne sont PAS disposés ici.
   * @returns {void}
   */
  dispose() {
    for (const body of this._planets) {
      body.getRenderer()?.dispose();
      const ocean = body.getOcean();
      if (ocean !== null) {
        ocean.geometry.dispose();
        /** @type {THREE.MeshStandardMaterial} */ (ocean.material).dispose();
      }
      body.removeFromParent();
    }
    this._planets.length = 0;
    this._byPlanetId.fill(null);
    if (this._stars !== null) {
      this._stars.geometry.dispose();
      /** @type {THREE.PointsMaterial} */ (this._stars.material).dispose();
      this._stars.removeFromParent();
      this._stars = null;
    }
    this._sun = null;
    this.removeFromParent();
  }

  /**
   * Index de la planète construite la plus proche (distance au centre ≤ Cfg.Planet.SOI_RADIUS), −1 si aucune.
   * @param {THREE.Vector3} worldPos position (monde)
   * @returns {number} valeur de Ids.Planet ou −1
   */
  _nearestPlanet(worldPos) {
    let nearest = -1;
    let nearestDistance = Infinity;
    for (const planetId of Cfg.Spawn.BUILT_PLANETS) {
      if (this._byPlanetId[planetId] === null) continue;
      const distance = worldPos.distanceTo(Cfg.Planet.PLANETS[planetId].position);
      if (distance <= Cfg.Planet.SOI_RADIUS && distance < nearestDistance) {
        nearest = planetId;
        nearestDistance = distance;
      }
    }
    return nearest;
  }
}
// Une planète : groupe positionné au centre (Cfg.Planet.PLANETS[i].position), sans rotation, avec les enfants
// « Terrain » (chunks cube-sphère du PlanetRenderer, S1 § 9) et « Océan » (sphère provisoire au niveau de la
// mer, remplacée au J3 par l'océan sur la géométrie des chunks, S1 § 9.4 — D-20).
// Nom de classe « PlanetBody » conservé de la référence : évite toute confusion avec le bloc Cfg.Planet.
// Le pool de maillage est PARTAGÉ par les 3 planètes (une seule instance, S1 § 8) : créé paresseusement par
// sharedTerrainPool() ; l'intégration (Universe) envoie les résultats du pool aux PlanetRenderer (getRenderer).
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";
import { PlanetRenderer } from "./planet_renderer.js";
import { TerrainWorkerPool } from "./worker_pool.js";

/** Pool partagé des 3 planètes (une seule instance) ; créé au premier appel. @type {TerrainWorkerPool | null} */
let sharedPool = null;

/**
 * Le pool de maillage partagé (créé au premier appel, une seule instance pour les 3 planètes).
 * @returns {TerrainWorkerPool}
 */
export function sharedTerrainPool() {
  if (sharedPool === null) sharedPool = new TerrainWorkerPool();
  return sharedPool;
}

export class PlanetBody extends THREE.Group {
  constructor() {
    super();
    this.name = "PlanetBody";
    /** Planète (valeur de Ids.Planet), −1 avant setup(). @type {number} */
    this.planetId = -1;
    /** @type {PlanetRenderer | null} */
    this._renderer = null;
    /** Groupe enfant « Terrain ». @type {THREE.Group | null} */
    this._terrain = null;
    /** Mesh enfant « Océan » (sphère provisoire). @type {THREE.Mesh | null} */
    this._ocean = null;
  }

  /**
   * Construit la planète : position (Cfg.Planet.PLANETS[planet].position), nom « Planet_A/B/C », enfants
   * Terrain (PlanetRenderer avec le pool partagé) et Océan (sphère provisoire Cfg.Ocean).
   * Appelé deux fois : l'ancienne construction est détruite proprement (idempotent).
   * @param {number} planet valeur de Ids.Planet
   * @param {import("three").ShaderMaterial} terrainMaterial matériau du terrain (PlanetMaterials.terrainMaterial)
   * @returns {void}
   */
  setup(planet, terrainMaterial) {
    this._teardown();
    const config = Cfg.Planet.PLANETS[planet];
    if (config === undefined) {
      console.error(`PlanetBody : planète inconnue ${planet}`);
      return;
    }
    this.planetId = planet;
    this.name = `Planet_${config.id}`;
    this.position.copy(config.position);
    this._terrain = new THREE.Group();
    this._terrain.name = "Terrain";
    this._renderer = new PlanetRenderer(planet, sharedTerrainPool(), terrainMaterial);
    this._terrain.add(this._renderer.object3d);
    this.add(this._terrain);
    // Océan provisoire (D-20) : sphère au niveau de la mer, matériau simple translucide (Cfg.Ocean) ;
    // le vrai océan sur la géométrie des chunks arrive au J3.
    const oceanGeometry = new THREE.SphereGeometry(
      Cfg.Planet.RADIUS, Cfg.Ocean.RADIAL_SEGMENTS, Cfg.Ocean.RINGS,
    );
    const oceanMaterial = new THREE.MeshStandardMaterial({
      color: /** @type {THREE.Color} */ (config.palette.ocean_shallow),
      transparent: true,
      opacity: Cfg.Ocean.ALPHA,
      roughness: Cfg.Ocean.ROUGHNESS,
    });
    this._ocean = new THREE.Mesh(oceanGeometry, oceanMaterial);
    this._ocean.name = "Ocean";
    this._ocean.renderOrder = 1;
    this.add(this._ocean);
  }

  /**
   * Le groupe enfant « Terrain » (null avant setup()).
   * @returns {THREE.Group | null}
   */
  getTerrain() {
    return this._terrain;
  }

  /**
   * Le mesh enfant « Ocean » (sphère provisoire ; null avant setup()).
   * @returns {THREE.Mesh | null}
   */
  getOcean() {
    return this._ocean;
  }

  /**
   * Le PlanetRenderer de la planète (null avant setup()) : l'intégration (Universe) y envoie les résultats
   * du pool partagé (onChunk) et la position caméra (update).
   * @returns {PlanetRenderer | null}
   */
  getRenderer() {
    return this._renderer;
  }

  /**
   * Vrai si le terrain est maillé sous worldPos (commande « terrain_ready » des scénarios) : les chunks
   * couvrant le point du sol sous worldPos sont construits, à la profondeur désirée pour une caméra à
   * l'altitude courante (algorithme du quadtree, S1 § 6 ; PlanetRenderer.ready, S1 § 9).
   * @param {THREE.Vector3} worldPos
   * @returns {boolean}
   */
  isGroundMeshed(worldPos) {
    if (this._renderer === null) return false;
    return this._renderer.isGroundMeshed(worldPos);
  }

  /**
   * Détruit la construction courante : renderer (requêtes annulées, géométries libérées) et océan provisoire
   * (géométrie et matériau propres, créés par setup). Les matériaux partagés ne sont pas libérés ici.
   * @returns {void}
   */
  _teardown() {
    if (this._renderer !== null) {
      this._renderer.dispose();
      this._renderer = null;
    }
    if (this._terrain !== null) {
      this._terrain.removeFromParent();
      this._terrain = null;
    }
    if (this._ocean !== null) {
      this._ocean.removeFromParent();
      this._ocean.geometry.dispose();
      /** @type {THREE.MeshStandardMaterial} */ (this._ocean.material).dispose();
      this._ocean = null;
    }
  }
}
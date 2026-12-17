// Matériaux des planètes : ShaderMaterial du terrain (GLSL en gabarits de chaîne, src/world/shaders/terrain.js —
// pas de bundler, donc pas d'import « ?raw »), un par planète, en cache. Uniforms d'après S1 § 9.3 : uSunDir
// (monde, vers le soleil), uSunIntensity = Cfg.Sun.INTENSITY, uAmbient = Cfg.Sun.AMBIENT, uPlanetCenter =
// position de la planète, uSeed = (seed mod 997) × 0,173 ; vertexColors : true. Les shaders incluent les 4
// chunks logdepthbuf_* (S1 § 1, 14.1) + tonemapping_fragment + colorspace_fragment (sortie opaque).
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";
import { TERRAIN_VERTEX_SHADER, TERRAIN_FRAGMENT_SHADER } from "./shaders/terrain.js";

/** Formule de la graine du shader (S1 § 9.3) : (seed mod SEED_MODULO) × SEED_FACTEUR. */
const SEED_MODULO = 997;
const SEED_FACTEUR = 0.173;

/** Direction monde VERS le soleil (normalisée) ; état de module, relu à chaque création de matériau. */
const sunDirection = new THREE.Vector3(0, 1, 0);

/** Cache planète → matériau du terrain (même objet à chaque appel pour une planète).
 * @type {Map<number, THREE.ShaderMaterial>} */
const terrainCache = new Map();

export class PlanetMaterials {
  /**
   * Matériau du terrain de la planète (même objet à chaque appel pour une planète). Uniforms remplis depuis
   * Cfg (palette de la planète, soleil). Planète inconnue : console.error et matériau vierge (pas de crash).
   * @param {number} planet valeur de Ids.Planet
   * @returns {THREE.ShaderMaterial}
   */
  static terrainMaterial(planet) {
    const cached = terrainCache.get(planet);
    if (cached !== undefined) {
      return cached;
    }
    const config = Cfg.Planet.PLANETS[planet];
    /** @type {THREE.ShaderMaterial} */
    let material;
    if (config === undefined) {
      console.error(`PlanetMaterials : planète inconnue ${planet}, matériau vierge`);
      material = new THREE.ShaderMaterial();
    } else {
      material = new THREE.ShaderMaterial({
        vertexColors: true,
        uniforms: {
          uSunDir: { value: new THREE.Vector3().copy(sunDirection) },
          uSunIntensity: { value: Cfg.Sun.INTENSITY },
          uAmbient: { value: Cfg.Sun.AMBIENT },
          uPlanetCenter: { value: config.position.clone() },
          uSeed: { value: (config.seed % SEED_MODULO) * SEED_FACTEUR },
        },
        vertexShader: TERRAIN_VERTEX_SHADER,
        fragmentShader: TERRAIN_FRAGMENT_SHADER,
      });
    }
    terrainCache.set(planet, material);
    return material;
  }

  /**
   * Écrit la direction VERS le soleil (monde, normalisée) dans l'uniform uSunDir de tous les matériaux créés
   * (y compris ceux créés APRÈS l'appel : la direction est stockée dans l'état de module). Vecteur nul : ignoré
   * (pas de division par zéro).
   * @param {THREE.Vector3} dir
   * @returns {void}
   */
  static setSunDirection(dir) {
    if (dir.lengthSq() === 0) {
      return;
    }
    sunDirection.copy(dir).normalize();
    for (const material of terrainCache.values()) {
      const uniform = material.uniforms.uSunDir;
      if (uniform !== undefined) {
        uniform.value.copy(sunDirection);
      }
    }
  }
}
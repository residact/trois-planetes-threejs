// Environnement global (S1 § 1) : fond noir, tone mapping ACES Filmic, lumière ambiante Cfg.Sun.AMBIENT.
// Le ciel lointain (dôme BackSide, renderOrder −100) viendra au J12. Le renderer (WebGLRenderer, antialias,
// logarithmicDepthBuffer Cfg.Render.LOGARITHMIC_DEPTH_BUFFER, pixel ratio ≤ Cfg.Render.MAX_PIXEL_RATIO) est
// créé par main.js ; setup() le règle et prépare la scène.
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";

/**
 * @typedef {import("three").WebGLRenderer} WebGLRenderer
 * @typedef {import("three").Scene} Scene
 */

export class WorldEnv {
  /**
   * Règle le renderer (toneMapping ACESFilmic) et la scène (fond noir, AmbientLight Cfg.Sun.AMBIENT).
   * @param {WebGLRenderer} renderer
   * @param {Scene} scene
   * @returns {void}
   */
  setup(renderer, scene) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    scene.background = new THREE.Color(0x000000);
    const ambient = new THREE.AmbientLight(0xffffff, Cfg.Sun.AMBIENT);
    ambient.name = "Ambient";
    scene.add(ambient);
  }
}
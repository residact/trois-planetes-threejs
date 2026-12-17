// Bruit simplex 3D seeded (S1 § 3) : port de l'algorithme `simplex-noise` du jeu d'origine (D-21 — la pile
// Three.js n'embarque pas d'addon de bruit ; la version Godot utilisait FastNoiseLite). Pur et déterministe :
// même graine → même suite (le maillage des chunks et la sim recalculent chacun, D-03).
// NOTE T-0011 : la permutation est dérivée de la graine via l'algorithme mulberry32 standard. Le ticket cite
// MathSim.mulberry32 (T-0002) qui n'est PAS encore fusionné (stub renvoyant 0 → toute graine produirait la
// même permutation, critère « graines différentes → valeurs différentes » impossible) : l'algorithme est donc
// recopié ici (constantes d'algorithme, pas des réglages). À déléguer à MathSim.mulberry32 dès sa fusion.

/**
 * Fonction de bruit : coordonnées quelconques → valeur dans [−1, 1].
 * @typedef {(x: number, y: number, z: number) => number} Noise3D
 */

/** Escamotage du simplex 3D (Gustavson) : F3 = 1/3, G3 = 1/6. */
const SKEW_FACTOR = 1 / 3;
const UNSKEW_FACTOR = 1 / 6;
/** Rayon d'influence au carré d'un sommet (référence simplex-noise). */
const KERNEL_RADIUS_SQ = 0.6;
/** Normalisation empirique du simplex 3D pour rester dans [−1, 1] (référence simplex-noise). */
const NOISE_SCALE = 32;
/** Nombre de directions de gradient (arêtes d'un cube, algorithme de référence). */
const GRADIENT_COUNT = 12;

/**
 * Les 12 gradients classiques (milieux des arêtes d'un cube), à plat : 12 × 3 composantes.
 */
const GRADIENTS = new Float64Array([
  1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0,
  1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1,
  0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1,
]);

/**
 * RNG mulberry32 (algorithme standard du contrat MathSim.mulberry32) : même graine → même suite.
 * @param {number} seed
 * @returns {() => number} valeurs dans [0, 1)
 */
function mulberry32(seed) {
  let state = Math.floor(seed) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Table de permutation 512 : 256 entrées mélangées par Fisher-Yates avec le RNG seedé, puis dupliquées.
 * @param {number} seed
 * @returns {Uint8Array}
 */
function buildPermutation(seed) {
  const random = mulberry32(seed);
  /** @type {Uint8Array} */
  const source = new Uint8Array(256);
  for (let index = 0; index < 256; index += 1) {
    source[index] = index;
  }
  for (let index = 255; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const swap = source[index];
    source[index] = source[other];
    source[other] = swap;
  }
  /** @type {Uint8Array} */
  const perm = new Uint8Array(512);
  perm.set(source, 0);
  perm.set(source, 256);
  return perm;
}

/**
 * Crée un bruit simplex 3D seedé. La graine passe par une permutation dérivée de la graine (mulberry32) :
 * deux objets créés avec la même graine donnent la même suite, jamais avec deux graines différentes.
 * Les tables sont construites ici (une fois) : la closure rendue n'alloue rien par appel.
 * @param {number} seed
 * @returns {Noise3D}
 */
export function createNoise3D(seed) {
  const perm = buildPermutation(seed);

  /**
   * Contribution d'un sommet : (0,6 − d²)² × (0,6 − d²) × gradient·offset ; 0 hors du rayon d'influence.
   * @param {number} permIndex entrée de la permutation (cellule de hash)
   * @param {number} offsetX
   * @param {number} offsetY
   * @param {number} offsetZ
   * @returns {number}
   */
  const cornerContribution = (permIndex, offsetX, offsetY, offsetZ) => {
    let falloff = KERNEL_RADIUS_SQ - offsetX * offsetX - offsetY * offsetY - offsetZ * offsetZ;
    if (falloff <= 0) return 0;
    const gradientBase = (perm[permIndex] % GRADIENT_COUNT) * 3;
    falloff *= falloff;
    const dotProduct = GRADIENTS[gradientBase] * offsetX
      + GRADIENTS[gradientBase + 1] * offsetY
      + GRADIENTS[gradientBase + 2] * offsetZ;
    return falloff * falloff * dotProduct;
  };

  /**
   * @param {number} inputX
   * @param {number} inputY
   * @param {number} inputZ
   * @returns {number}
   */
  const noise3D = (inputX, inputY, inputZ) => {
    const skew = (inputX + inputY + inputZ) * SKEW_FACTOR;
    const cellX = Math.floor(inputX + skew);
    const cellY = Math.floor(inputY + skew);
    const cellZ = Math.floor(inputZ + skew);
    const unskew = (cellX + cellY + cellZ) * UNSKEW_FACTOR;
    const x0 = inputX - (cellX - unskew);
    const y0 = inputY - (cellY - unskew);
    const z0 = inputZ - (cellZ - unskew);

    // Ordre de parcours des 3 sommets intermédiaires du tétraèdre, selon le rang de x0, y0, z0.
    let step1X;
    let step1Y;
    let step1Z;
    let step2X;
    let step2Y;
    let step2Z;
    if (x0 >= y0) {
      if (y0 >= z0) {
        step1X = 1; step1Y = 0; step1Z = 0; step2X = 1; step2Y = 1; step2Z = 0;
      } else if (x0 >= z0) {
        step1X = 1; step1Y = 0; step1Z = 0; step2X = 1; step2Y = 0; step2Z = 1;
      } else {
        step1X = 0; step1Y = 0; step1Z = 1; step2X = 1; step2Y = 0; step2Z = 1;
      }
    } else {
      if (y0 < z0) {
        step1X = 0; step1Y = 0; step1Z = 1; step2X = 0; step2Y = 1; step2Z = 1;
      } else if (x0 < z0) {
        step1X = 0; step1Y = 1; step1Z = 0; step2X = 0; step2Y = 1; step2Z = 1;
      } else {
        step1X = 0; step1Y = 1; step1Z = 0; step2X = 1; step2Y = 1; step2Z = 0;
      }
    }

    const hashX = cellX & 255;
    const hashY = cellY & 255;
    const hashZ = cellZ & 255;
    const corner0 = perm[hashX + perm[hashY + perm[hashZ]]];
    const corner1 = perm[hashX + step1X + perm[hashY + step1Y + perm[hashZ + step1Z]]];
    const corner2 = perm[hashX + step2X + perm[hashY + step2Y + perm[hashZ + step2Z]]];
    const corner3 = perm[hashX + 1 + perm[hashY + 1 + perm[hashZ + 1]]];

    const doubleFactor = 2 * UNSKEW_FACTOR;
    const tripleFactor = 3 * UNSKEW_FACTOR;
    const total = cornerContribution(corner0, x0, y0, z0)
      + cornerContribution(corner1, x0 - step1X + UNSKEW_FACTOR,
        y0 - step1Y + UNSKEW_FACTOR, z0 - step1Z + UNSKEW_FACTOR)
      + cornerContribution(corner2, x0 - step2X + doubleFactor,
        y0 - step2Y + doubleFactor, z0 - step2Z + doubleFactor)
      + cornerContribution(corner3, x0 - 1 + tripleFactor,
        y0 - 1 + tripleFactor, z0 - 1 + tripleFactor);

    return Math.min(1, Math.max(-1, total * NOISE_SCALE));
  };

  return noise3D;
}
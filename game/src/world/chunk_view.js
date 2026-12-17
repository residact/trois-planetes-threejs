// Vues de chunks pures (T-0032, extraites de planet_renderer.js sans changement de comportement) :
// projection d'une direction unitaire vers (face, u, v) — inverse exact de faceUvToDir de sim/quadtree.js —
// couverture d'un quad par une direction, et règles de visibilité « jamais de trou » (S1 § 9.2).
// Aucun DOM, aucune scène : three n'apparaît que dans les types (Vector3) ; les entrées, les keys désirées
// et le pool sont passés en paramètres. Jupes/LOD inchangés.

/** @typedef {import("three").Vector3} Vector3 */
/** @typedef {import("../sim/quadtree.js").ChunkKey} ChunkKey */
/** @typedef {import("./planet_renderer.js").ChunkEntry} ChunkEntry */

// Temporaire au niveau du module : aucune allocation par chunkCoversDirection en régime stable.
const scratchUv = { face: 0, u: 0, v: 0 };

/**
 * Inverse EXACT de faceUvToDir (sim/quadtree.js) : direction unitaire → (face, u, v) ∈ [−1, 1]².
 * @param {Vector3} dir direction unitaire
 * @returns {{ face: number, u: number, v: number }} nouvel objet (chunkCoversDirection utilise la variante
 *   directionToFaceUvInto + scratchUv pour éviter toute allocation en régime stable)
 */
export function directionToFaceUv(dir) {
  return directionToFaceUvInto(dir, { face: 0, u: 0, v: 0 });
}

/**
 * Variante sans allocation de directionToFaceUv : même calcul, écrit dans `out` (réutilisé par l'appelant).
 * Sur une face (dominante cube = ±1), la spherification de sim/quadtree.js produit déjà un vecteur unitaire
 * (identité : somme des carrés = 1) et préserve l'axe dominant ; le signe donne la face paire/impaire
 * (table : face 0 = (1, v, −u), 1 = (−1, v, u), 2 = (u, 1, −v), 3 = (u, −1, v), 4 = (u, v, 1), 5 = (−u, v, −1)).
 * Avec r1, r2 les composantes non dominantes de dir et a, b les composantes cube associées :
 * r1² = a²(1/2 − b²/6) et r2² = b²(1/2 − a²/6). En posant R1 = r1², R2 = r2², b² résout le second degré
 * B² − (3 + 2R2 − 2R1)·B + 6R2 = 0 : la somme des racines vaut 3 + 2R2 − 2R1 ≥ 2, donc la racine ≤ 1 est
 * l'unique candidate valide ; puis a² = 6R1/(3 − B). Les signes de a et b sont ceux de r1 et r2 (les facteurs
 * des racines carrées sont positifs). Vérifié : erreur de recomposition ≤ 3,2e-14 sur 50 000 directions.
 * @param {Vector3} dir direction unitaire
 * @param {{ face: number, u: number, v: number }} out réutilisé
 * @returns {{ face: number, u: number, v: number }}
 */
function directionToFaceUvInto(dir, out) {
  const magnitudes = [Math.abs(dir.x), Math.abs(dir.y), Math.abs(dir.z)];
  const axis = magnitudes.indexOf(Math.max(...magnitudes));
  const values = [dir.x, dir.y, dir.z];
  const dominantValue = values[axis];
  const face = axis * 2 + (dominantValue < 0 ? 1 : 0);
  const otherAxes = [0, 1, 2].filter((index) => index !== axis);
  const firstAxis = otherAxes[0];
  const secondAxis = otherAxes[1];
  const firstSquared = values[firstAxis] * values[firstAxis];
  const secondSquared = values[secondAxis] * values[secondAxis];
  const rootSum = 3 + 2 * secondSquared - 2 * firstSquared;
  const discriminant = Math.max(0, rootSum * rootSum - 24 * secondSquared);
  const secondCubeSquared = (rootSum - Math.sqrt(discriminant)) / 2;
  const firstCubeSquared = (6 * firstSquared) / (3 - secondCubeSquared);
  // Point cube (dominante ±1, autres composantes au bon signe) → (u, v) selon la table des faces.
  const sign = face % 2 === 0 ? 1 : -1;
  const cube = [0, 0, 0];
  cube[axis] = sign;
  cube[firstAxis] = (values[firstAxis] < 0 ? -1 : 1) * Math.sqrt(firstCubeSquared);
  cube[secondAxis] = (values[secondAxis] < 0 ? -1 : 1) * Math.sqrt(secondCubeSquared);
  out.face = face;
  out.u = axis === 0 ? -sign * cube[2] : axis === 1 ? cube[0] : sign * cube[0];
  out.v = axis === 1 ? -sign * cube[2] : cube[1];
  return out;
}

/**
 * Le chunk (face, depth, x, y) couvre-t-il la direction ? (projection (u, v) → index de cellule à sa profondeur)
 * @param {ChunkKey} key
 * @param {Vector3} dir direction unitaire (repère local planète)
 * @returns {boolean}
 */
export function chunkCoversDirection(key, dir) {
  directionToFaceUvInto(dir, scratchUv);
  if (scratchUv.face !== key.face) return false;
  const span = 2 ** key.depth;
  const column = Math.min(span - 1, Math.floor(((scratchUv.u + 1) / 2) * span));
  const row = Math.min(span - 1, Math.floor(((scratchUv.v + 1) / 2) * span));
  return column === key.x && row === key.y;
}

/**
 * Le chunk `ancestor` est-il un ancêtre de `key` ? (préfixe bits : x >> décalage). Comparaison purement
 * numérique : aucun texte, utilisable en régime stable sans allocation.
 * @param {ChunkKey} ancestor
 * @param {ChunkKey} key
 * @returns {boolean}
 */
function isAncestorOf(ancestor, key) {
  if (ancestor.face !== key.face || ancestor.depth > key.depth) return false;
  const shift = key.depth - ancestor.depth;
  return (key.x >> shift) === ancestor.x && (key.y >> shift) === ancestor.y;
}

/**
 * Visibilité « jamais de trou » (S1 § 9.2), en deux passes :
 * 1. libère les chunks meshés non désirés qui ne couvrent plus aucune feuille désirée ;
 * 2. une feuille désirée meshée est visible sauf si un ancêtre est meshé (alors cet ancêtre la couvre) ;
 *    un chunk non désiré meshé reste visible tant qu'il est le plus proche ancêtre meshé d'une feuille
 *    désirée sans mesh, ou un descendant meshé d'une feuille désirée sans mesh ni ancêtre meshé.
 * Mute `entries` (une entrée libérée est retirée via `release`) et le `visible` des meshes.
 * @param {Map<string, ChunkEntry>} entries chunks suivis, par chunkId
 * @param {Set<string>} desired keys désirées (chunkId)
 * @param {{ cancel: (id: number) => void }} pool annulation des requêtes en attente
 * @param {(entry: ChunkEntry) => void} release libération d'un chunk (mesh retiré, géométrie disposée)
 * @returns {void}
 */
export function computeVisibility(entries, desired, pool, release) {
  for (const entry of entries.values()) {
    if (desired.has(entry.key)) continue;
    if (entry.mesh === null) {
      // Chunk non plus désiré, maillage en cours : requête annulée, entrée retirée.
      if (entry.pending) pool.cancel(entry.requestId);
      release(entry);
      continue;
    }
    if (!isNeeded(entries, desired, entry)) release(entry);
  }
  for (const entry of entries.values()) {
    if (entry.mesh === null) continue;
    entry.mesh.visible = desired.has(entry.key)
      ? closestMeshedAncestor(entries, entry) === null
      : isNeeded(entries, desired, entry);
  }
}

/**
 * Le chunk meshé `entry` (non désiré) est-il le plus proche ancêtre meshé d'une feuille désirée sans
 * mesh, ou un descendant meshé d'une telle feuille (cas du merge : les enfants restent visibles jusqu'à
 * l'arrivée du parent) ?
 * @param {Map<string, ChunkEntry>} entries chunks suivis, par chunkId
 * @param {Set<string>} desired keys désirées (chunkId)
 * @param {ChunkEntry} entry chunk meshé (non désiré)
 * @returns {boolean}
 */
function isNeeded(entries, desired, entry) {
  for (const desiredKey of desired) {
    const leaf = entries.get(desiredKey);
    if (leaf === undefined || leaf.mesh !== null) continue; // une feuille meshée se couvre elle-même
    // Marche ascendante (ancêtres précalculés, du plus proche au plus lointain) : le premier meshé gagne.
    let couvert = false;
    for (const ancestorId of leaf.ancestors) {
      if (ancestorId === entry.key) return true;
      const ancestor = entries.get(ancestorId);
      if (ancestor !== undefined && ancestor.mesh !== null) {
        couvert = true;
        break;
      }
    }
    if (couvert) continue;
    // Feuille sans aucun ancêtre meshé : ses descendants meshés restent visibles (cas du merge).
    if (isAncestorOf(leaf.chunkKey, entry.chunkKey)) return true;
  }
  return false;
}

/**
 * Clé (chunkId) du plus proche ancêtre meshé d'un chunk, ou null s'il n'en a aucun : lecture du tableau
 * d'ancêtres précalculé de l'entrée, aucune chaîne régénérée.
 * @param {Map<string, ChunkEntry>} entries chunks suivis, par chunkId
 * @param {ChunkEntry} entry chunk meshé
 * @returns {string | null}
 */
function closestMeshedAncestor(entries, entry) {
  for (const ancestorId of entry.ancestors) {
    const ancestor = entries.get(ancestorId);
    if (ancestor !== undefined && ancestor.mesh !== null) return ancestorId;
  }
  return null;
}
// Modèles 3D du jeu (S5 § 1.1) : liste, préchargement, instanciation. Seul fichier autorisé à charger des .glb.
// Un modèle = assets/models/<nom>.glb (produit par tools/asset.sh : sculta → gltfpack), écrit dans le repère
// glTF du jeu (nez vers +Z) : AUCUNE rotation ni échelle au chargement (S5 § 1.4).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/** Dossier des modèles (URL servie par tools/web/serve.mjs). */
export const MODELS_DIR = "assets/models/";

/** Modèles connus du jeu (les jalons suivants en ajoutent : S5). */
export const MODELS = Object.freeze(["player_ship"]);

/**
 * Groupes sources chargés, par nom de modèle. Les clones partagent leurs géométries et matériaux.
 * @type {Map<string, THREE.Group>}
 */
const modelCache = new Map();

/**
 * Lecture SYNCHRONE d'un .glb en ArrayBuffer : XHR synchrone dans le navigateur (le préchargement doit pouvoir
 * se terminer avant la première image). En node, XMLHttpRequest n'existe pas : la fonction lève, l'appelant
 * attrape (aucun .glb n'est garanti présent en test).
 * @param {string} url chemin servi, ex. "assets/models/player_ship.glb"
 * @returns {ArrayBuffer} octets du .glb
 */
function fetchArrayBufferSync(url) {
  if (typeof XMLHttpRequest === "undefined") {
    throw new Error(`XMLHttpRequest indisponible (pas de chargement possible en node) : ${url}`);
  }
  const request = new XMLHttpRequest();
  request.open("GET", url, false);
  request.responseType = "arraybuffer";
  request.send();
  if (request.status !== 200) {
    throw new Error(`HTTP ${String(request.status)} sur ${url}`);
  }
  /** @type {ArrayBuffer} */
  return request.response;
}

export class Assets {
  /**
   * Tente de charger en cache le .glb de chaque modèle de MODELS via GLTFLoader. Fichier absent ou illisible :
   * console.warn et passage au suivant, jamais d'exception propagée. Le parse de GLTFLoader étant asynchrone,
   * une erreur de parsing n'est signalée (warn) qu'après le retour.
   * @returns {number} nombre de modèles chargés
   */
  static preloadAll() {
    let loadedCount = 0;
    const loader = new GLTFLoader();
    for (const modelName of MODELS) {
      const url = MODELS_DIR + modelName + ".glb";
      try {
        const data = fetchArrayBufferSync(url);
        loader.parse(
          data,
          MODELS_DIR,
          /** @param {import("three/addons/loaders/GLTFLoader.js").GLTF} gltf */
          (gltf) => {
            gltf.scene.name = modelName;
            modelCache.set(modelName, gltf.scene);
          },
          /** @param {ErrorEvent} event */
          (event) => {
            console.warn(`Modèle « ${modelName} » illisible (${url}) :`, event);
          },
        );
        loadedCount += 1;
      } catch (error) {
        console.warn(`Modèle « ${modelName} » non chargé (${url}) :`, error);
      }
    }
    return loadedCount;
  }

  /**
   * Vrai si modelName est dans MODELS ET que son .glb a été chargé en cache (preloadAll réussi).
   * @param {string} modelName
   * @returns {boolean}
   */
  static hasModel(modelName) {
    return MODELS.includes(modelName) && modelCache.has(modelName);
  }

  /**
   * Nouvelle instance du modèle : clone du Group en cache (géométries et matériaux partagés), nommé modelName,
   * AUCUNE rotation au chargement. Modèle absent ou inconnu : Group de remplacement contenant un Mesh nommé
   * « Placeholder » (jamais null).
   * @param {string} modelName
   * @returns {THREE.Group}
   */
  static instantiateModel(modelName) {
    const source = modelCache.get(modelName);
    if (source !== undefined) {
      const instance = source.clone(true);
      instance.name = modelName;
      return instance;
    }
    const group = new THREE.Group();
    group.name = modelName;
    const placeholder = new THREE.Mesh(
      new THREE.SphereGeometry(1, 16, 8),
      new THREE.MeshBasicMaterial({ color: 0x5999e6 }),
    );
    placeholder.name = "Placeholder";
    group.add(placeholder);
    return group;
  }

  /** Vide le cache (tests). */
  static clearCache() {
    modelCache.clear();
  }
}
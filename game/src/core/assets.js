// Modèles 3D du jeu (S5 § 1.1) : liste, préchargement, instanciation. Seul fichier autorisé à charger des .glb.
// Un modèle = assets/models/<nom>.glb (produit par tools/asset.sh : sculta → gltfpack), écrit dans le repère
// glTF du jeu (nez vers +Z) : AUCUNE rotation ni échelle au chargement (S5 § 1.4).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/** Dossier des modèles (URL servie par tools/web/serve.mjs). */
export const MODELS_DIR = "assets/models/";

/**
 * Modèles connus du jeu (les jalons suivants en ajoutent : S5).
 * chasseur_v2 = assemblage validé atelier A-2 (T-0061).
 * @type {readonly string[]}
 */
export const MODELS = Object.freeze(["player_ship", "chasseur_v2"]);

/**
 * Groupes sources chargés, par nom de modèle. Les clones partagent leurs géométries et matériaux.
 * @type {Map<string, THREE.Group>}
 */
const modelCache = new Map();

/**
 * Clips glTF chargés, par nom de modèle : cache parallèle à modelCache, rempli au parse réussi et lu par
 * Assets.getAnimations (T-0069). Le tableau stocké est gelé (même référence à chaque lecture).
 * @type {Map<string, readonly THREE.AnimationClip[]>}
 */
const animationsCache = new Map();

/**
 * Tableau vide gelé : réponse de Assets.getAnimations pour un modèle absent, non chargé ou sans clip.
 * @type {readonly THREE.AnimationClip[]}
 */
const EMPTY_CLIPS = Object.freeze([]);

/**
 * Ressources du Mesh « Placeholder » partagées par toutes les instances de remplacement, créées paresseusement
 * une seule fois (AUCUNE allocation à chaque appel de instantiateModel).
 * @type {{geometry: THREE.SphereGeometry, material: THREE.MeshBasicMaterial} | null}
 */
let placeholderParts = null;

/**
 * Octets magiques du conteneur glTF binaire : « glTF » (0x67 0x6C 0x54 0x46), puis version (uint32).
 * @param {ArrayBuffer} data octets lus depuis le réseau
 * @returns {boolean} vrai si l'en-tête minimal GLB est présent (magic valide et ≥ 12 octets)
 */
function hasValidGlbHeader(data) {
  if (data.byteLength < 12) return false;
  const magic = new Uint8Array(data, 0, 4);
  return magic[0] === 0x67 && magic[1] === 0x6C && magic[2] === 0x54 && magic[3] === 0x46;
}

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
  // AUCUN responseType : une XHR synchrone faite depuis un document interdit responseType non vide
  // (InvalidAccessError). Forcer x-user-defined décode le corps en Latin-1 (1 caractère = 1 octet, sûr
  // pour du binaire ; sans quoi UTF-8 corromprait le .glb). Les mocks node n'ont pas cette méthode :
  // ils renvoient déjà un ArrayBuffer, retourné tel quel plus bas.
  if (typeof request.overrideMimeType === "function") {
    request.overrideMimeType("text/plain; charset=x-user-defined");
  }
  request.send();
  if (request.status !== 200) {
    throw new Error(`HTTP ${String(request.status)} sur ${url}`);
  }
  /** @type {unknown} */
  const body = request.response;
  if (typeof body === "string") {
    const bytes = new Uint8Array(body.length);
    for (let index = 0; index < body.length; index += 1) bytes[index] = body.charCodeAt(index);
    return bytes.buffer;
  }
  return /** @type {ArrayBuffer} */ (body);
}

export class Assets {
  /**
   * Tente de charger en cache le .glb de chaque modèle de MODELS via GLTFLoader. Fichier absent ou illisible :
   * console.warn et passage au suivant, jamais d'exception propagée. L'en-tête GLB (magic « glTF », ≥ 12 octets)
   * est validé AVANT le parse : un fichier corrompu n'est ni parsé ni compté. Le parse de GLTFLoader étant
   * asynchrone, une erreur de parsing n'est signalée (warn) qu'après le retour.
   * @returns {number} nombre de modèles chargés
   */
  static preloadAll() {
    let loadedCount = 0;
    const loader = new GLTFLoader();
    for (const modelName of MODELS) {
      const url = MODELS_DIR + modelName + ".glb";
      try {
        const data = fetchArrayBufferSync(url);
        if (!hasValidGlbHeader(data)) {
          console.warn(`Modèle « ${modelName} » illisible (${url}) : en-tête GLB absent ou fichier trop court.`);
          continue;
        }
        loader.parse(
          data,
          MODELS_DIR,
          /** @param {import("three/addons/loaders/GLTFLoader.js").GLTF} gltf */
          (gltf) => {
            gltf.scene.name = modelName;
            modelCache.set(modelName, gltf.scene);
            animationsCache.set(modelName, Object.freeze(gltf.animations));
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
   * Préchargement asynchrone : même boucle que preloadAll (fetch synchrone XHR + validation en-tête GLB), mais
   * chaque GLTFLoader.parse est encapsulé dans une Promise résolue au callback (true en succès, false en
   * erreur/warn). En node (XMLHttpRequest absent) le fetch lève : attrapé, le job résout false, la promesse
   * globale ne rejette jamais. Contrairement à preloadAll, la promesse ne résout QUAND le cache est rempli.
   * @returns {Promise<number>} nombre de modèles réellement parsés en cache
   */
  static preloadAsync() {
    const loader = new GLTFLoader();
    /** @type {Array<Promise<boolean>>} */
    const jobs = [];
    for (const modelName of MODELS) {
      const url = MODELS_DIR + modelName + ".glb";
      jobs.push(new Promise((resolve) => {
        let data;
        try {
          data = fetchArrayBufferSync(url);
        } catch (error) {
          console.warn(`Modèle « ${modelName} » non chargé (${url}) :`, error);
          resolve(false);
          return;
        }
        if (!hasValidGlbHeader(data)) {
          console.warn(`Modèle « ${modelName} » illisible (${url}) : en-tête GLB absent ou fichier trop court.`);
          resolve(false);
          return;
        }
        loader.parse(
          data,
          MODELS_DIR,
          /** @param {import("three/addons/loaders/GLTFLoader.js").GLTF} gltf */
          (gltf) => {
            gltf.scene.name = modelName;
            modelCache.set(modelName, gltf.scene);
            animationsCache.set(modelName, Object.freeze(gltf.animations));
            resolve(true);
          },
          /** @param {ErrorEvent} event */
          (event) => {
            console.warn(`Modèle « ${modelName} » illisible (${url}) :`, event);
            resolve(false);
          },
        );
      }));
    }
    return Promise.all(jobs.map((job) => job.catch(() => false)))
      .then((results) => results.filter((ok) => ok).length);
  }

  /**
   * Clips glTF chargés en cache pour un modèle (tableau gelé ; tableau vide gelé si modèle absent,
   * non chargé ou sans animation). Le tableau retourné est celui mis en cache : même référence à deux appels.
   * @param {string} modelName
   * @returns {readonly THREE.AnimationClip[]}
   */
  static getAnimations(modelName) {
    return animationsCache.get(modelName) ?? EMPTY_CLIPS;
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
    if (placeholderParts === null) {
      placeholderParts = {
        geometry: new THREE.SphereGeometry(1, 16, 8),
        material: new THREE.MeshBasicMaterial({ color: 0x5999e6 }),
      };
    }
    const group = new THREE.Group();
    group.name = modelName;
    const placeholder = new THREE.Mesh(placeholderParts.geometry, placeholderParts.material);
    placeholder.name = "Placeholder";
    group.add(placeholder);
    return group;
  }

  /** Vide le cache des modèles et celui des clips glTF (tests). */
  static clearCache() {
    modelCache.clear();
    animationsCache.clear();
  }
}
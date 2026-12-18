// Rig d'animation du vaisseau : branche les clips glTF (Cfg.Ship.ANIM) et le gimbal des nœuds propulseurs
// sur les demandes de computeShipAnim (T-0067). Les clips ne sont PAS chargés ici : ils sont passés en
// argument (fournis par Assets.getAnimations, contrat séparé). Le rig ne décide rien du rendu.

import * as THREE from "three";
import { Cfg } from "../core/cfg.js";

/**
 * Rig d'animation du vaisseau : branche les clips glTF et le gimbal sur les demandes de computeShipAnim
 * (T-0067).
 * @typedef {{root: THREE.Object3D,
 *   update: (dt: number, anim: import("./ship_animations.js").ShipAnimOut) => void}} ShipRig
 */

/**
 * Poignées internes du rig, exposées pour les tests unitaires (hors contrat ShipRig).
 * @typedef {{_mixer: THREE.AnimationMixer,
 *   _actionPlasma: THREE.AnimationAction | null,
 *   _actionFlottement: THREE.AnimationAction | null,
 *   _actionGear: THREE.AnimationAction | null}} PoigneesShipRig
 */

/** Noms des nœuds propulseurs du modèle chasseur-v2 (atelier A-2). */
const NOM_PROPULSEUR_1 = "propulseur-1";
const NOM_PROPULSEUR_2 = "propulseur-2";

/**
 * Crée le rig d'animation : un mixer branché sur la scène glTF, une action par clip présent dans `animations`
 * (recherche par clip.name), et le gimbal des nœuds propulseurs. Scène null → rig inerte (aucun plantage).
 * @param {THREE.Object3D | null} gltfScene scène glTF (null → rig inerte, pas de plantage)
 * @param {readonly THREE.AnimationClip[]} animations clips glTF du modèle (tableau gelé, vide si aucun)
 * @returns {ShipRig}
 */
export function createShipRig(gltfScene, animations) {
  if (gltfScene === null) {
    const racine = new THREE.Group();
    racine.name = "ShipRig";
    return { root: racine, update: () => {} };
  }

  const reglages = Cfg.Ship.ANIM;
  const mixer = new THREE.AnimationMixer(gltfScene);

  /**
   * Cherche un clip par nom dans la table fournie.
   * @param {string} nom nom du clip (Cfg.Ship.ANIM.CLIP_*)
   * @returns {THREE.AnimationClip | null} le clip ou null s'il est absent
   */
  const clipParNom = (nom) => animations.find((clip) => clip.name === nom) ?? null;

  const clipPlasma = clipParNom(reglages.CLIP_PLASMA);
  const clipFlottement = clipParNom(reglages.CLIP_FLOAT);
  const clipGear = clipParNom(reglages.CLIP_GEAR);
  // reglages.CLIP_PIVOT (pivot_360) : réservé, JAMAIS joué — boucle 360° incompatible avec un pointage.

  // Plasma : action en pause, son temps est piloté par anim.plasma × duration à chaque update.
  /** @type {THREE.AnimationAction | null} */
  const actionPlasma = clipPlasma === null ? null : mixer.clipAction(clipPlasma);
  if (actionPlasma !== null) {
    actionPlasma.play();
    actionPlasma.paused = true;
    actionPlasma.time = 0;
  }

  // Flottement : clip en boucle, échelle de temps pilotée par anim.floatSpeed à chaque update.
  /** @type {THREE.AnimationAction | null} */
  const actionFlottement = clipFlottement === null ? null : mixer.clipAction(clipFlottement);
  if (actionFlottement !== null) {
    actionFlottement.loop = THREE.LoopRepeat;
    actionFlottement.play();
    actionFlottement.setEffectiveTimeScale(0);
  }

  // Train : action en pause, temps rapproché de la cible (anim.gear × duration) à duration/DEPLOY_TIME par s.
  /** @type {THREE.AnimationAction | null} */
  const actionGear = clipGear === null ? null : mixer.clipAction(clipGear);
  if (actionGear !== null) {
    actionGear.play();
    actionGear.paused = true;
    actionGear.time = 0;
  }

  const propulseur1 = gltfScene.getObjectByName(NOM_PROPULSEUR_1);
  const propulseur2 = gltfScene.getObjectByName(NOM_PROPULSEUR_2);

  const rig = {
    root: gltfScene,

    /**
     * Avance le mixer puis applique les demandes : plasma (temps paramétré), flottement (échelle de temps),
     * train (rampe réversible) et gimbal des propulseurs. dt ≤ 0 → tout ignoré.
     * @param {number} dt pas de temps (s)
     * @param {import("./ship_animations.js").ShipAnimOut} anim demandes de computeShipAnim
     * @returns {void}
     */
    update(dt, anim) {
      if (dt <= 0) return;
      mixer.update(dt);

      if (actionPlasma !== null && clipPlasma !== null) {
        actionPlasma.time = anim.plasma * clipPlasma.duration;
      }

      if (actionFlottement !== null) {
        actionFlottement.setEffectiveTimeScale(anim.floatSpeed);
      }

      if (actionGear !== null && clipGear !== null) {
        const cible = anim.gear * clipGear.duration;
        const pas = (clipGear.duration / Cfg.Ship.GEAR.DEPLOY_TIME) * dt;
        const ecart = cible - actionGear.time;
        actionGear.time = Math.abs(ecart) <= pas ? cible : actionGear.time + Math.sign(ecart) * pas;
      }

      if (propulseur1) {
        propulseur1.rotation.x = anim.gimbalPitch;
        propulseur1.rotation.y = anim.gimbalYaw;
      }
      if (propulseur2) {
        propulseur2.rotation.x = anim.gimbalPitch;
        propulseur2.rotation.y = anim.gimbalYaw;
      }
    },

    _mixer: mixer,
    _actionPlasma: actionPlasma,
    _actionFlottement: actionFlottement,
    _actionGear: actionGear,
  };
  return rig;
}
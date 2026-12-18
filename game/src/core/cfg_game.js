// Nomspaces Cfg « gameplay » (contrat T-0082, lot B) : Clouds, Minimap, Scanner, PlayerMissiles, Aim,
// Extractor. Déplacés TELS QUELS depuis cfg.js (aucune valeur changée) ; la façade cfg.js les ré-assemble
// dans Cfg. Module PUR : aucun DOM, aucune scène, aucun import de cfg.js (pas de cycle).
// Unités : mètres, secondes, radians (sauf mention « deg »). Objets gelés. Réservé à l'architecte.
import * as THREE from "three";

const deg = THREE.MathUtils.degToRad;

/** Couche nuageuse : coque sphérique, bruit fbm 3D animé. */
export const Clouds = Object.freeze({
  /** Altitude de la couche au-dessus du niveau de la mer (m). */
  HEIGHT: 220,
  /** Rotation de la couche autour de l'axe Y de la planète (rad/s). */
  DRIFT_SPEED: 0.003,
  /** Fréquence de base du bruit (cycles par rayon unitaire). */
  NOISE_SCALE: 3.5,
  /** Opacité max d'un nuage plein. */
  OPACITY: 0.7,
  /** Fondu quand la caméra approche de la couche (m, de part et d'autre). */
  FADE_DISTANCE: 60,
  /** Couverture 0..1 et teinte par planète (clé = id). */
  PLANETS: Object.freeze({
    A: Object.freeze({ coverage: 0.38, color: new THREE.Color(1, 1, 1) }),
    B: Object.freeze({ coverage: 0.5, color: new THREE.Color(0.55, 0.47, 0.4) }),
    C: Object.freeze({ coverage: 0.25, color: new THREE.Color(0.98, 0.88, 0.75) }),
  }),
});

/** Minicarte : vue de dessus du système (plan XZ, +X à droite, +Z en bas). */
export const Minimap = Object.freeze({
  /** Côté du contrôle (px d'interface). */
  SIZE: 200,
  /** Centre de la vue (x = x monde, y = z monde) et demi-largeur couverte (m) :
   * A, B et C tiennent avec leur atmosphère. */
  CENTER: Object.freeze({ x: 8000, y: 3000 }),
  RANGE: 9500,
  /** Fréquence max de redessin (Hz). */
  REFRESH_RATE: 10,
});

/** Scanner 3D (à la Elite) : disque orienté selon le vaisseau, contacts sur tiges verticales. */
export const Scanner = Object.freeze({
  /** Portée (m) : au-delà, contacts ramenés sur le bord du disque. */
  RANGE: 2500,
  /** Viewport (px d'interface), centré en bas de l'écran, BOTTOM px au-dessus du bord. */
  WIDTH: 340,
  HEIGHT: 190,
  BOTTOM: 24,
  MAX_CONTACTS: 64,
});

/** Missiles du joueur : verrouillage dans un cône, tir sur la cible verrouillée. */
export const PlayerMissiles = Object.freeze({
  LOCK_RANGE: 1500,
  LOCK_CONE: deg(10),
  /** Temps continu dans le cône pour verrouiller (s). */
  LOCK_TIME: 1.2,
  DAMAGE: 60,
  SPEED: 480,
  /** Virage max (rad/s) et durée de vie (s). */
  TURN_RATE: 3.2,
  LIFETIME: 8,
  /** Délai min entre deux tirs (s). */
  COOLDOWN: 1.5,
  /** Munitions max ; rechargées en entier sur le pad de la base. */
  AMMO: 6,
  /** Largage : le missile tombe sous le vaisseau (vitesse du vaisseau + DROP_SPEED vers le bas du vaisseau),
   * sans guidage, pendant DROP_TIME (s). */
  DROP_TIME: 0.45,
  DROP_SPEED: 16,
  /** Allumage : la vitesse monte de la vitesse au largage jusqu'à SPEED en BOOST_TIME (s), guidage actif. */
  BOOST_TIME: 0.9,
});

/** Indicateurs de visée : point d'interception des lasers sur les ennemis proches. */
export const Aim = Object.freeze({
  /** Portée d'affichage (m). */
  RANGE: 1200,
  /** Indicateurs simultanés max. */
  MAX_INDICATORS: 6,
  /** Rayon écran (px) autour du centre pour « dans le viseur ». */
  ON_TARGET_PX: 18,
  /** Viseur flottant (style No Man's Sky) : rayon de débattement (fraction de min(largeur, hauteur)). */
  RETICLE_RADIUS: 0.22,
  /** Les lasers visent le viseur flottant, dans ce cône autour du nez (rad). */
  RETICLE_GIMBAL: deg(20),
  /** Distance (m) du point visé par le viseur flottant. */
  RETICLE_DISTANCE: 600,
});

/** Rayon extracteur : minage visuel + aspiration du butin proche quand F est maintenu en vol. */
export const Extractor = Object.freeze({
  LOOT_RANGE: 120,
  /** Vitesse d'aspiration (m/s), ajoutée à celle du vaisseau (le butin le rattrape même en vol rapide). */
  PULL_SPEED: 70,
  /** Aspiration automatique du butin (sans touche) dans ce rayon (m). */
  AUTO_RANGE: 400,
  /** Butin refusé (soute pleine) : ignoré par l'aspiration pendant ce délai (s). */
  REFUSE_DELAY: 5,
});

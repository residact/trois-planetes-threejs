// Nomspaces Cfg « vol » (contrat T-0082, lot B) : Ship, Landing, Assist.
// Déplacés TELS QUELS depuis cfg.js (aucune valeur changée) ; la façade cfg.js les ré-assemble dans Cfg.
// Module PUR : aucun DOM, aucune scène, aucun import de cfg.js (pas de cycle).
// Unités : mètres, secondes, radians (sauf mention « deg »). Objets gelés. Réservé à l'architecte.
import * as THREE from "three";

const deg = THREE.MathUtils.degToRad;

export const Ship = Object.freeze({
  HULL: 100,
  SHIELD: 0,
  /** Poussées (m/s²). */
  THRUST_MAIN: 60,
  THRUST_VERTICAL: 25,
  THRUST_LATERAL: 20,
  /** Boost : vitesse max et poussée avant × BOOST_MULTIPLIER (atmo 600 m/s, espace 1000 m/s).
   * Durée (s) et recharge (s). */
  BOOST_MULTIPLIER: 4,
  BOOST_DURATION: 5,
  BOOST_RECHARGE: 8,
  /** Limiteur de vitesse de l'assistance de vol (FA ON) : atmosphère / espace (m/s).
   * FA OFF : seulement SAFETY_MAX_SPEED. */
  MAX_SPEED_ATMO: 80,
  MAX_SPEED_SPACE: 350,
  /** Air : vitesse de survol MAX_SPEED_ATMO atteinte dès cette densité (≈ 220 m d'altitude).
   * Turbo coupé dans l'air. */
  ATMO_FULL_DENSITY: 0.25,
  SAFETY_MAX_SPEED: 1500,
  /** Atmosphère (FA ON ou OFF : c'est l'air), au-dessus de la vitesse max : frottement progressif (1/s),
   * × (0.35 + 0.65 × √densité) : faible en haute atmosphère, plein près du sol. */
  ATMO_BRAKE: 0.6,
  /** Vide, FA ON, poussée avant : la vitesse tourne vers le nez à ce taux (rad/s), norme conservée. */
  SPACE_STEER_RATE: 1.5,
  /** Coefficient de traînée à densité 1 (1/s). */
  DRAG_ATMO: 0.4,
  /** Vide : aucune traînée (newtonien). */
  DRAG_SPACE: 0,
  /** Freinage intelligent (FA ON, S) : décélération (m/s²) opposée à la vitesse, jusqu'à l'arrêt (× boost). */
  BRAKE_ACCEL: 90,
  /** Freinage vaisseau retourné (nez opposé à la vitesse) : le réacteur principal s'ajoute aux nacelles,
   * décélération × (1 + RETRO_BRAKE_BONUS × alignement). */
  RETRO_BRAKE_BONUS: 0.8,
  /** Poussée arrière (S) = THRUST_MAIN × REVERSE_FACTOR. */
  REVERSE_FACTOR: 0.9,
  /** Vitesses angulaires max visées par l'assistance (rad/s). */
  PITCH_RATE: 1.8,
  YAW_RATE: 1.5,
  ROLL_RATE: 2.6,
  /** Accélérations angulaires des propulseurs de manœuvre (rad/s²). */
  PITCH_ACCEL: 4,
  YAW_ACCEL: 3.5,
  ROLL_ACCEL: 6,
  /** Constante de temps (s) de l'assistance pour annuler la dérive latérale/verticale. */
  ASSIST_RESPONSE: 0.6,
  /** Sensibilité souris : radians de commande par pixel (saturé à 1). */
  MOUSE_SENSITIVITY: 0.004,
  /** Retour au centre du manche virtuel de la souris (1/s, décroissance exponentielle). */
  MOUSE_RECENTER: 0.8,
  /** Rayon de collision (m). */
  RADIUS: 5,
  /** Boîte de collision de la coque (m, centrée sur l'origine du vaisseau ; filet de sécurité : Rapier ou
   * collisions maison. Hauteur 1,0 : le ventre (-0,5) reste au-dessus du sol quand le vaisseau est posé
   * sur son train (1,75 m). */
  COLLISION_BOX: new THREE.Vector3(12, 1, 8.4),
  /** Capacité de soute (unités). */
  CARGO: 10,

  /** Tuyères (repère du vaisseau : avant +Z) et flammes animées des réacteurs. */
  ENGINES: Object.freeze({
    NOZZLES: Object.freeze([
      Object.freeze({ position: new THREE.Vector3(0.48, 0, -4.3), radius: 0.32 }),
      Object.freeze({ position: new THREE.Vector3(-0.48, 0, -4.3), radius: 0.32 }),
    ]),
    /** Longueur de flamme (m) au ralenti / à pleine poussée ; × BOOST_LENGTH_MUL en boost. */
    FLAME_IDLE: 0.8,
    FLAME_MAX: 9,
    BOOST_LENGTH_MUL: 2.2,
    /** Réponse de la poussée affichée (1/s). */
    RESPONSE: 8,
    CORE_COLOR: new THREE.Color(0.75, 0.9, 1),
    OUTER_COLOR: new THREE.Color(0.2, 0.5, 1),
    LIGHT_INTENSITY: 6,
    LIGHT_RANGE: 25,
  }),

  /** Propulseurs sous les ailes (modèle player_wing_pod, origine = pivot), montés en MOUNTS.
   * Tuyère du pod en repère pod. Repère du vaisseau : avant +Z. */
  WING_PODS: Object.freeze({
    /** Mi-envergure, dans une baie découpée dans l'aile : axe de rotation = X local au centre de la nacelle. */
    MOUNTS: Object.freeze([
      new THREE.Vector3(3.4, -0.03, -0.08),
      new THREE.Vector3(-3.4, -0.03, -0.08),
    ]),
    /** Vitesse de rotation max des nacelles (rad/s), réponse (1/s). */
    ROTATE_SPEED: 12,
    ROTATE_RESPONSE: 16,
    /** Angle de repos (nacelle rangée à l'horizontale, éteinte). Rotation libre sur 360°. */
    REST_ANGLE: deg(0),
    /** Roulis : demande verticale ± roll × ROLL_GAIN par nacelle (gauche +, droite −) ; une en haut, une en bas. */
    ROLL_GAIN: 0.8,
    /** Délai sans demande avant de ranger et d'éteindre les nacelles (s). */
    IDLE_DELAY: 0.4,
    /** Sous cette norme de demande, l'angle ne change pas. */
    IDLE_DEMAND: 0.05,
    /** Le boost n'allonge la flamme que si l'angle est sous cette valeur. */
    BOOST_MAX_ANGLE: deg(30),
    NOZZLE: Object.freeze({ position: new THREE.Vector3(0, 0, -1.05), radius: 0.22 }),
  }),

  /** Train d'atterrissage (repère du vaisseau : +Y haut, +Z avant, −X droite). Pivots des jambes ;
   * une jambe déployée pend vers −Y ; repliée = rotation de stow_angle autour de stow_axis
   * (axe local du vaisseau ; source : "x" → (1, 0, 0), "z" → (0, 0, 1)). */
  GEAR: Object.freeze({
    /** Durée de sortie / rentrée du train (s) et longueur d'une jambe (m). */
    DEPLOY_TIME: 1.5,
    LEG_LENGTH: 1.2,
    NOSE: Object.freeze({
      mount: new THREE.Vector3(0, -0.55, 2.4),
      stowAxis: new THREE.Vector3(1, 0, 0),
      stowAngle: deg(-90),
    }),
    MAINS: Object.freeze([
      Object.freeze({
        mount: new THREE.Vector3(1.3, -0.55, -0.9),
        stowAxis: new THREE.Vector3(0, 0, 1),
        stowAngle: deg(-90),
      }),
      Object.freeze({
        mount: new THREE.Vector3(-1.3, -0.55, -0.9),
        stowAxis: new THREE.Vector3(0, 0, 1),
        stowAngle: deg(90),
      }),
    ]),
  }),

  LASER: Object.freeze({
    DAMAGE: 10,
    /** Tirs par seconde. */
    FIRE_RATE: 6,
    PROJECTILE_SPEED: 900,
    RANGE: 800,
    /** Assistance de visée : le tir s'aligne sur le point d'interception s'il est à moins de cet angle du nez. */
    GIMBAL_ANGLE: deg(4),
  }),

  /** Animations du vaisseau chasseur-v2 (T-0061/T-0066) : clips glTF, paramètres et constantes de gimbal.
   * Le plasma rampe à PLASMA_RATE, le gimbal à GIMBAL_RATE (rampe linéaire saturée à la cible, T-0079).
   * Mapping (t = poussée du jeu ; jet = −direction de poussée commandée) :
   * 1. CLIP_PLASMA paramétré par t : 0 = moteur éteint, T_NORMAL = poussée normale, T_BOOST = BOOST.
   * 2. Gimbal des nœuds propulseurs (PAS CLIP_PIVOT, boucle 360° incompatible avec un pointage), orienté à
   *    l'OPPOSÉ de la poussée : freiner → jet avant (+GIMBAL_BRAKE_YAW = π) ;
   *    monter / stationnaire → jet bas (+GIMBAL_MAX) ; descendre → jet haut (−GIMBAL_MAX).
   * 3. CLIP_GEAR paramétré par gearDown ? GEAR_DOWN : GEAR_UP : 0 = train sorti au sol, 1 = rentré.
   * 4. CLIP_FLOAT en échelle de temps FLOAT_SPEED en vol (ni posé ni mort), 0 sinon.
   * 5. CLIP_PIVOT (pivot_360) réservé, non pointé. */
  /** @type {{CLIP_PLASMA: string, CLIP_FLOAT: string, CLIP_GEAR: string, CLIP_PIVOT: string,
   *   T_OFF: number, T_NORMAL: number, T_BOOST: number, GEAR_DOWN: number, GEAR_UP: number,
   *   GIMBAL_MAX: number, GIMBAL_BRAKE_YAW: number, GIMBAL_RATE: number, FLOAT_SPEED: number,
   *   PLASMA_RATE: number}} */
  ANIM: Object.freeze({
    CLIP_PLASMA: "poussee_plasma",
    CLIP_FLOAT: "flottement",
    CLIP_GEAR: "train_atterrissage",
    CLIP_PIVOT: "pivot_360",
    T_OFF: 0,
    T_NORMAL: 0.5,
    T_BOOST: 1,
    GEAR_DOWN: 0,
    GEAR_UP: 1,
    /** Amplitude max du gimbal des propulseurs (rad). */
    GIMBAL_MAX: Math.PI / 2,
    /** freinage (thrust_back) : les jets débatent de π vers l'AVANT (demi-tour dans le plan vertical ;
     * yaw +π/2 donnerait le BAS sur le rig réel). */
    GIMBAL_BRAKE_YAW: Math.PI,
    /** Vitesse de rotation des propulseurs vers leur angle demandé (rad/s). */
    GIMBAL_RATE: 3,
    /** Échelle de temps du flottement en vol (0 sinon). */
    FLOAT_SPEED: 1,
    /** Rampe du plasma vers sa cible (0 / 0.5 / 1) : delta = PLASMA_RATE × dt ; 0 → 1 en 0,5 s,
     * 0 → 0.5 en 0,25 s. */
    PLASMA_RATE: 2,
  }),
});

export const Landing = Object.freeze({
  /** Distance centre du vaisseau → sol quand il est posé (hauteur du train) / au contact du ventre (m). */
  GEAR_HEIGHT: 1.75,
  BELLY_HEIGHT: 0.6,
  /** Vitesse (m/s) et inclinaison max d'un atterrissage réussi. */
  MAX_SPEED: 6,
  MAX_TILT: deg(25),
  /** Même inclinaison max exprimée en degrés (spec S2-vol-physique § 6.1, contrat T-0045) : MAX_TILT reste
   * la valeur en radians (inchangée) ; sim/landing.js lit MAX_TILT_DEG. */
  MAX_TILT_DEG: 25,
  /** Dégâts d'atterrissage dur : PV par m/s d'excès, minimum. */
  DAMAGE_PER_MS: 5,
  MIN_DAMAGE: 5,
  BOUNCE: 0.3,
  /** Contact sol (hors atterrissage réussi) au-delà de cette vitesse : vaisseau détruit (explosion). */
  DESTROY_SPEED: 10,
  /** Dégâts dans l'eau (PV/s). */
  WATER_DPS: 20,
  /** Traînée dans l'eau (1/s). */
  WATER_DRAG: 3,
  /** Profondeur sous la surface (m, centre du vaisseau) à partir de laquelle c'est fatal. */
  WATER_KILL_DEPTH: 0,
  /** Rayon du pad (m) et réparation sur le pad (PV/s). */
  PAD_RADIUS: 25,
  PAD_REPAIR_RATE: 2,
  GEAR_AUTO_RETRACT_ALTITUDE: 40,
  /** Garde au sol (assistance ON, poussée avant sans descente) : hauteur mini (m), montée max (m/s),
   * anticipation du relief (s), temps de réponse (s). */
  GROUND_CLEARANCE: 6,
  GROUND_CLIMB_SPEED: 60,
  GROUND_LOOK_AHEAD: 1,
  GROUND_RESPONSE: 0.4,
  /** Décollage assisté : poussée avant × TAKEOFF_THRUST_SCALE tant que le vaisseau n'a pas atteint
   * GROUND_CLEARANCE. */
  TAKEOFF_THRUST_SCALE: 0.15,
  /** Limiteur de descente (assistance ON) : |v/s| ≤ max(DESCENT_MIN_SPEED, (alt − GEAR_HEIGHT) × DESCENT_RATE). */
  DESCENT_MIN_SPEED: 4,
  DESCENT_RATE: 1.5,
});

/** Assistance de vol : garde au sol, décollage assisté et limiteur de descente (spec S2-vol-physique § 7.2,
 * contrat T-0045). Valeurs miroir des clés GROUND_* / TAKEOFF_THRUST_SCALE / DESCENT_* de Landing : le contrat
 * n'ajoute que, aucune clé existante n'est déplacée (Landing garde les siennes pour le code déjà écrit). */
export const Assist = Object.freeze({
  /** Garde au sol (poussée avant sans descente) : hauteur mini (m). */
  GROUND_CLEARANCE: 6,
  /** Montée max pendant la garde au sol (m/s). */
  GROUND_CLIMB_SPEED: 60,
  /** Anticipation du relief (s). */
  GROUND_LOOK_AHEAD: 1,
  /** Temps de réponse de la garde au sol (s). */
  GROUND_RESPONSE: 0.4,
  /** Décollage assisté : poussée avant × ce facteur tant que le vaisseau n'a pas atteint GROUND_CLEARANCE. */
  TAKEOFF_THRUST_SCALE: 0.15,
  /** Limiteur de descente (assistance ON) : |v/s| ≥ DESCENT_MIN_SPEED au minimum. */
  DESCENT_MIN_SPEED: 4,
  /** Limiteur de descente : |v/s| ≤ max(DESCENT_MIN_SPEED, (alt − GEAR_HEIGHT) × DESCENT_RATE). */
  DESCENT_RATE: 1.5,
});

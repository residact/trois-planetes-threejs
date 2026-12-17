// Vaisseau du joueur (S2 § 8, T-0049) : porte l'état physique, les PV, branche les sims pures M2 dans l'ordre
// EXACT § 8.3 (gravité → assist avant → vol → assist après → contact → événements → dégâts → train → sync) et
// synchronise le groupe three. Pas de corps rigide (D-02) : FlightSim.step intègre DÉJÀ la position. Le relief
// (h signé, normale du sol) est fourni par l'appelant via world.heightAt(pos) / world.normalAt(pos, out)
// (câblé par T-0050) ; absent (espace, banc d'essai plat) : h = 0 et normale radiale. Aucune allocation par
// frame : env, commandes effectives, demande nacelles, ContactResult et mémoire d'assist préalloués au constructeur.
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";
import { events } from "../core/events.js";
import { FlightEnv } from "../core/types/flight_env.js";
import { PodDemand } from "../core/types/pod_demand.js";
import { ShipControls } from "../core/types/ship_controls.js";
import { ShipState } from "../core/types/ship_state.js";
import { postFlightAssist, preFlightAssist } from "../sim/assist.js";
import { FlightSim } from "../sim/flight_sim.js";
import { computeEnvironment } from "../sim/gravity.js";
import { altitudeAboveSurface, autoRetractGear, resolveContact, verticalSpeed } from "../sim/landing.js";
import { ReliefRawSim } from "../sim/relief_raw_sim.js";

/**
 * @typedef {import("../sim/assist.js").AssistMemory} AssistMemory
 * @typedef {import("../sim/landing.js").ContactResult} ContactResult
 * @typedef {{ heightAt?: (position: THREE.Vector3) => number,
 *   normalAt?: (position: THREE.Vector3, out: THREE.Vector3) => void }} PlayerWorld
 */

/** Temporaires de module (aucune allocation par pas) : placeAt, tangentBasis, setSpeed et update les partagent. */
const scratchDirection = new THREE.Vector3();
const scratchUp = new THREE.Vector3();
const scratchNorth = new THREE.Vector3();
const scratchRight = new THREE.Vector3();
const scratchForward = new THREE.Vector3();
const scratchBasis = new THREE.Matrix4();
const scratchRadial = new THREE.Vector3();
const scratchNormal = new THREE.Vector3();

/** Vertical monde de référence pour le « nord » (projection sur le plan tangent, S1 § 5). */
const WORLD_UP = new THREE.Vector3(0, 1, 0);

/** Seuil |up.y| au-delà duquel le nord local replie sur (0, 0, −1) (pôle, S2 § 8.3). */
const POLE_THRESHOLD = 0.99;

export class Player extends THREE.Group {
  constructor() {
    super();
    this.name = "Player";
    /** État physique (créé dans le constructeur, jamais remplacé). @type {ShipState} */
    this.state = new ShipState();
    /** Paramètres de vol, niveau moteur 0 au démarrage.
     * @type {import("../core/types/flight_params.js").FlightParams} */
    this.params = FlightSim.playerParams(0);
    /** Commandes du pas courant (copie, jamais l'objet de ShipInput). @type {ShipControls} */
    this.controls = new ShipControls();
    /** Points de vie courants (Cfg.Ship.HULL). @type {number} */
    this.hp = Cfg.Ship.HULL;
    /** Points de vie maximum. @type {number} */
    this.maxHp = Cfg.Ship.HULL;
    /** Vrai tant que le vaisseau existe (faux après 0 PV). */
    this.alive = true;
    /** Planète la plus proche (valeur de Ids.Planet), null hors sphère d'influence (maj par update).
     * @type {number|null} */
    this.nearestPlanet = null;
    /** Altitude au-dessus de la MER (m), Infinity hors planète (maj par update). @type {number} */
    this.altitude = Infinity;
    /** Altitude au-dessus du SOL (m), Infinity hors planète (maj par update). @type {number} */
    this.altitudeAboveSurface = Infinity;
    /** Vitesse radiale (m/s, positive = montante), 0 hors planète (maj par update). @type {number} */
    this.verticalSpeed = 0;
    /** Kind du dernier contact : « none », « landed », « water »… (S2 § 9.3). @type {string} */
    this.lastContact = "none";
    /** Vrai dans l'atmosphère (densité d'air > 0), maj par update. */
    this.inAir = false;
    /** Demande nacelles du pas courant (sim/assist), préallouée. @type {PodDemand} */
    this.podDemand = new PodDemand();
    /** Mémoire d'assist (verticale locale, décollage), préallouée. @type {AssistMemory} */
    this._mem = { prevUp: new THREE.Vector3(), takingOff: false };
    /** Environnement du pas courant, préalloué. @type {FlightEnv} */
    this._env = new FlightEnv();
    /** Commandes effectives du pas (copie assist), préallouées. @type {ShipControls} */
    this._effectiveControls = new ShipControls();
    /** Résultat de contact du pas courant, préalloué. @type {ContactResult} */
    this._contact = { kind: "none", damage: 0, impactSpeed: 0 };
  }

  /**
   * Copie les commandes champ par champ (aucune référence partagée avec l'objet source).
   * @param {ShipControls} c
   * @returns {void}
   */
  setControls(c) {
    this.controls.copyFrom(c);
  }

  /**
   * Sort ou rentre le train en vol ; sans effet posé (S2 § 8.3).
   * @returns {void}
   */
  toggleGear() {
    if (!this.state.landed) this.state.gearDown = !this.state.gearDown;
  }

  /**
   * Dégâts (S2 § 8.3) : ignorés si mort ou amount ≤ 0 ; PV plancher 0 ; émet player:damaged
   * {amount, hp, cause}, puis player:destroyed {cause} et alive = false à 0 PV. Cause : « crash », « water »…
   * @param {number} amount points de dégâts
   * @param {string} cause cause (forme texte de Ids.DamageCause, S2 § 9.3)
   * @returns {void}
   */
  damage(amount, cause) {
    if (!this.alive || amount <= 0) return;
    this.hp = Math.max(0, this.hp - amount);
    // EventMap déclare cause : number ; la spec S2 § 9.3 et le contrat T-0049 émettent la forme texte : cast.
    events.emit("player:damaged", /** @type {any} */ ({ amount, hp: this.hp, cause }));
    if (this.hp === 0) {
      this.alive = false;
      events.emit("player:destroyed", /** @type {any} */ ({ cause }));
    }
  }

  /**
   * Place le vaisseau EN VOL au-dessus du sol (S2 § 8.3 placeAt) : altitude m au-dessus de max(relief, 0)
   * (ReliefRawSim), vitesse nulle, haut = verticale locale, nez = nord local (tangentBasis) ;
   * téléportation sans interpolation (snap de la caméra, gérée par main.js).
   * @param {number} planet valeur de Ids.Planet
   * @param {number} altitude mètres au-dessus de max(relief, 0)
   * @param {number} latDeg degrés (commandes de debug, JSON)
   * @param {number} lonDeg degrés
   * @returns {void}
   */
  placeAt(planet, altitude, latDeg, lonDeg) {
    if (!Number.isInteger(planet) || planet < 0 || planet >= Cfg.Planet.PLANETS.length) {
      console.error(`Player.placeAt : planète inconnue ${planet}`);
      return;
    }
    const latRad = THREE.MathUtils.degToRad(latDeg);
    const lonRad = THREE.MathUtils.degToRad(lonDeg);
    const cosLat = Math.cos(latRad);
    // Direction sphérique (S1 § 5) : (cos lat × sin lon, sin lat, cos lat × cos lon), repère local planète.
    scratchDirection.set(cosLat * Math.sin(lonRad), Math.sin(latRad), cosLat * Math.cos(lonRad));
    const ground = Math.max(ReliefRawSim.heightAt(planet, scratchDirection), 0);
    const distance = Cfg.Planet.RADIUS + ground + altitude;
    this.state.position.copy(Cfg.Planet.PLANETS[planet].position).addScaledVector(scratchDirection, distance);
    this.state.velocity.set(0, 0, 0);
    this.state.landed = false;
    Player.tangentBasis(scratchDirection, scratchBasis);
    this.state.quaternion.setFromRotationMatrix(scratchBasis);
    this.position.copy(this.state.position);
    this.quaternion.copy(this.state.quaternion);
  }

  /**
   * Place le vaisseau à une position et une orientation monde (banc d'essai, debug), vitesse nulle, en vol.
   * @param {THREE.Vector3} position
   * @param {THREE.Quaternion} quaternion
   * @returns {void}
   */
  placeAtTransform(position, quaternion) {
    this.state.position.copy(position);
    this.state.quaternion.copy(quaternion);
    this.state.velocity.set(0, 0, 0);
    this.state.landed = false;
    this.position.copy(position);
    this.quaternion.copy(quaternion);
  }

  /**
   * Réapparition (S2 § 8.3) : PV pleins, vivant, posé sur son train à R + max(relief, 0) + hauteur du train,
   * vitesse nulle, boost plein et non épuisé, décollage oublié, lastContact « landed ».
   * @param {number} planet valeur de Ids.Planet
   * @param {number} latDeg degrés
   * @param {number} lonDeg degrés
   * @returns {void}
   */
  respawn(planet, latDeg, lonDeg) {
    this.placeAt(planet, Cfg.Landing.GEAR_HEIGHT, latDeg, lonDeg);
    this._revive();
    this.position.copy(this.state.position);
    this.quaternion.copy(this.state.quaternion);
  }

  /**
   * Réapparition à une pose imposée (pad de la base, S2 § 8.3) : idem respawn, position et orientation données,
   * vitesse angulaire remise à 0, nearestPlanet et altitude recalculés.
   * @param {THREE.Vector3} position
   * @param {THREE.Quaternion} quaternion
   * @returns {void}
   */
  respawnAt(position, quaternion) {
    this.state.position.copy(position);
    this.state.quaternion.copy(quaternion);
    this._revive();
    computeEnvironment(position, this._env);
    this.nearestPlanet = this._env.planet >= 0 ? this._env.planet : null;
    this.altitude = this._env.altitude;
    this.position.copy(position);
    this.quaternion.copy(quaternion);
  }

  /**
   * Remet PV, train, boost et mémoire d'assist pour une réapparition (S2 § 8.3).
   * @returns {void}
   */
  _revive() {
    this.hp = this.maxHp;
    this.alive = true;
    this.state.velocity.set(0, 0, 0);
    this.state.angularVelocity.set(0, 0, 0);
    this.state.gearDown = true;
    this.state.landed = true;
    this.state.boostRemaining = Cfg.Ship.BOOST_DURATION;
    this.state.boostDepleted = false;
    this._mem.takingOff = false;
    this.lastContact = "landed";
  }

  /**
   * Vitesse speed (m/s) le long du nez (local +Z tourné par le quaternion), posé = faux.
   * @param {number} speed
   * @returns {void}
   */
  setSpeed(speed) {
    scratchForward.set(0, 0, 1).applyQuaternion(this.state.quaternion);
    this.state.velocity.copy(scratchForward).multiplyScalar(speed);
    this.state.landed = false;
  }

  /**
   * Norme de la vitesse (m/s).
   * @returns {number}
   */
  speed() {
    return this.state.velocity.length();
  }

  /**
   * Un pas de simulation : FlightSim.step(state, controls, params, env, dt). La position est intégrée par
   * FlightSim (étape i) : on ne la ré-intègre PAS. Puis recopie position et quaternion sur le groupe three.
   * Ne modifie pas controls.
   * @param {number} dt durée du pas (secondes)
   * @param {FlightEnv} env environnement local du vaisseau
   * @returns {void}
   */
  step(dt, env) {
    FlightSim.step(this.state, this.controls, this.params, env, dt);
    this.position.copy(this.state.position);
    this.quaternion.copy(this.state.quaternion);
  }

  /**
   * Un pas complet (S2 § 8.3, ordre exact) : mort → rien ; environnement (sim/gravity) ; altitude avant ;
   * assist avant (sim/assist) ; vol (FlightSim.step, commandes effectives) ; altitude après ; assist après
   * (commandes d'origine) ; contact (sim/landing) si planète avec player:landed et dégâts ; player:tookOff ;
   * altitude au-dessus du sol et vitesse verticale (∞ / 0 hors planète) ; rentré automatique du train ;
   * synchronisation du groupe three. dt = 0 : aucun changement d'état ni d'événement.
   * @param {number} dt durée du pas (secondes)
   * @param {PlayerWorld} world relief optionnel (heightAt / normalAt) ; absent : h = 0, normale radiale
   * @returns {void}
   */
  update(dt, world) {
    if (!this.alive) return;
    const state = this.state;
    // 2. Environnement local : planète la plus proche, gravité sommée, densité, altitude (au-dessus de la mer).
    computeEnvironment(state.position, this._env);
    const env = this._env;
    const hasPlanet = env.planet >= 0;
    this.nearestPlanet = hasPlanet ? env.planet : null;
    this.altitude = env.altitude;
    this.inAir = env.airDensity > 0;
    const radius = Cfg.Planet.RADIUS;
    const center = hasPlanet ? Cfg.Planet.PLANETS[env.planet].position : null;
    let centerDistance = Infinity;
    let height = 0;
    if (center !== null) {
      scratchRadial.copy(state.position).sub(center);
      centerDistance = scratchRadial.length();
      height = typeof world.heightAt === "function" ? world.heightAt(state.position) : 0;
    }
    // 3. Assist avant (altitude au-dessus du sol), vol avec les commandes effectives, altitude après,
    // assist après (commandes d'origine), puis contact.
    const wasLanded = state.landed;
    const altBefore = hasPlanet ? altitudeAboveSurface(radius, centerDistance, height) : Infinity;
    preFlightAssist(state, this.controls, env, altBefore, this._mem, this._effectiveControls);
    FlightSim.step(state, this._effectiveControls, this.params, env, dt);
    if (center !== null) {
      scratchRadial.copy(state.position).sub(center);
      centerDistance = scratchRadial.length();
    }
    const altAfter = hasPlanet ? altitudeAboveSurface(radius, centerDistance, height) : Infinity;
    postFlightAssist(state, this.controls, env, altAfter, this._mem, dt, this.podDemand);
    // 4. Contact sol/eau (planète seule) : atterrissage, dégâts du contact, lastContact.
    if (center !== null) {
      if (typeof world.normalAt === "function") world.normalAt(state.position, scratchNormal);
      else scratchNormal.copy(scratchRadial).normalize();
      resolveContact(state, radius, centerDistance, height, scratchNormal, dt, this._contact);
      const contact = this._contact;
      if (contact.kind === "landed" && !wasLanded) {
        events.emit("player:landed", { planet: env.planet, onPad: false });
      }
      if (contact.damage > 0) {
        this.lastContact = contact.kind;
        this.damage(contact.damage,
          contact.kind === "water" || contact.kind === "drowned" ? "water" : "crash");
      } else {
        this.lastContact = "none";
      }
      scratchRadial.copy(state.position).sub(center);
      centerDistance = scratchRadial.length();
    }
    // 5. Décollage : posé au pas précédent, en vol maintenant.
    if (!state.landed && wasLanded && hasPlanet) events.emit("player:tookOff", { planet: env.planet });
    // 6. Altitude au-dessus du sol et vitesse verticale (∞ / 0 hors planète), rentré automatique du train.
    if (hasPlanet && centerDistance > 0) {
      this.altitudeAboveSurface = altitudeAboveSurface(radius, centerDistance, height);
      this.verticalSpeed = verticalSpeed(state, scratchRadial.divideScalar(centerDistance));
    } else {
      this.altitudeAboveSurface = hasPlanet ? altitudeAboveSurface(radius, centerDistance, height) : Infinity;
      this.verticalSpeed = 0;
    }
    autoRetractGear(state, this.altitudeAboveSurface);
    // 7. Synchronisation du groupe three.
    this.position.copy(state.position);
    this.quaternion.copy(state.quaternion);
  }

  /**
   * Base « haut = up, nez (+Z) = nord local » (S2 § 8.3, S1 § 5) : nord = projection de (0, 1, 0) sur le plan
   * tangent, repli sur (0, 0, −1) si |up.y| > 0,99. Colonnes : x = up × nord, y = up, z = nord. Orthonormée
   * (Gram-Schmidt), sans NaN. Écrit dans out et le renvoie.
   * @param {THREE.Vector3} up verticale locale (monde, normalisée)
   * @param {THREE.Matrix4} out
   * @returns {THREE.Matrix4}
   */
  static tangentBasis(up, out) {
    scratchUp.copy(up).normalize();
    if (Math.abs(scratchUp.y) > POLE_THRESHOLD) {
      scratchNorth.set(0, 0, -1);
    } else {
      scratchNorth.copy(WORLD_UP).addScaledVector(scratchUp, -scratchUp.dot(WORLD_UP));
      scratchNorth.normalize();
    }
    scratchRight.crossVectors(scratchUp, scratchNorth);
    return out.makeBasis(scratchRight, scratchUp, scratchNorth);
  }
}
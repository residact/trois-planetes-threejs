// Bus d'événements typé : la communication montante (simulation → monde → interface) passe par lui.
// Le bus est celui du gabarit (src/core/events.js, fourni par l'usine) ; le contrat J1-01 déclare l'EventMap du
// jeu (nom → type de la charge utile). Rien d'autre ne l'étend : un événement se crée par un ticket « contrat »
// AVANT d'être émis (docs/02-stack-threejs.md § 3, règle 7). Les signaux qui portent un type de données pas
// encore créé (Cargo, J5) seront ajoutés par le contrat de leur jalon.
// Différence avec la version Godot : un signal à N paramètres devient un événement à UNE charge utile objet
// (champs en camelCase). `duration` absente → Cfg.Messages.DEFAULT_DURATION (3 s).

/**
 * Événements du jeu : nom → charge utile. Les enums sont les valeurs numériques de src/core/ids.js.
 * `missile:locked` n'est pas recréé (jamais émis dans le jeu d'origine).
 * Les signaux `player:*` (noms à deux-points de la spec S2-vol-physique § 0.3, contrat T-0045) sont la forme
 * normative ; les entrées à underscores existantes sont conservées (player_spawned est déjà émis par main.js).
 * Champs `cause` (player:damaged, player:destroyed, player_damaged, player_destroyed) :
 * `cause : number = Ids.DamageCause (CRASH 0, WATER 1, COMBAT 2, HEAT 3, PRESSURE 4)` ; la forme texte est
 * OBSOLète (T-0049 = erreur de ticket, corrigée par T-0058), tout émetteur passe par Ids.DamageCause
 * (contrat T-0056, typedef DamageCauseNumber ci-dessous).
 * @typedef {{
 *   "player:landed": { planet: number, onPad: boolean },
 *   "player:tookOff": { planet: number },
 *   "player:damaged": { amount: number, hp: number, cause: number },
 *   "player:destroyed": { cause: number },
 *   "player:spawned": { position: import("three").Vector3 },
 *   player_spawned: { position: import("three").Vector3 },
 *   player_destroyed: { cause: number },
 *   player_landed: { planet: number, onPad: boolean },
 *   player_took_off: { planet: number },
 *   player_damaged: { amount: number, hp: number, cause: number },
 *   entity_destroyed: { id: number, team: number, position: import("three").Vector3 },
 *   credits_changed: { credits: number },
 *   upgrade_bought: { key: number, level: number },
 *   defense_bought: { key: number, level: number },
 *   base_repaired: { hp: number, cost: number },
 *   base_attacked: { kind: number },
 *   threat_changed: { level: number },
 *   raid_warning: { eta: number },
 *   raid_started: { size: number },
 *   message: { text: string, kind: number, duration: number },
 *   missile_fired: { targetId: number, ammo: number },
 *   victory: { time: number },
 * }} EventMap
 */

/**
 * Cause de dégâts numérique portée par les champs `cause` des événements de dégâts du joueur
 * (player:damaged.cause, player:destroyed.cause, player_damaged.cause, player_destroyed.cause).
 * cause : number = Ids.DamageCause (CRASH 0, WATER 1, COMBAT 2, HEAT 3, PRESSURE 4) ; la forme texte est
 * OBSOLète, tout émetteur passe par Ids.DamageCause (T-0056 ; la forme texte de T-0049 = erreur corrigée
 * par T-0058).
 * @typedef {import("./ids.js").DamageCause} DamageCauseNumber
 */

export class EventBus {
  constructor() {
    /** @type {Map<string, Set<(payload: any) => void>>} */
    this._handlers = new Map();
  }

  /**
   * Abonne `handler` à `name` ; renvoie la fonction de désabonnement.
   * @template {keyof EventMap} K
   * @param {K} name
   * @param {(payload: EventMap[K]) => void} handler
   * @returns {() => void}
   */
  on(name, handler) {
    let set = this._handlers.get(name);
    if (!set) this._handlers.set(name, (set = new Set()));
    set.add(handler);
    return () => this.off(name, handler);
  }

  /**
   * @template {keyof EventMap} K
   * @param {K} name
   * @param {(payload: EventMap[K]) => void} handler
   */
  off(name, handler) {
    this._handlers.get(name)?.delete(handler);
  }

  /**
   * @template {keyof EventMap} K
   * @param {K} name
   * @param {EventMap[K]} payload
   */
  emit(name, payload) {
    for (const handler of [...(this._handlers.get(name) ?? [])]) handler(payload);
  }

  /** Retire tous les abonnés (fin de partie, tests). */
  clear() {
    this._handlers.clear();
  }
}

/** Bus unique du jeu. */
export const events = new EventBus();

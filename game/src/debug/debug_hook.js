// Crochet de debug : joue un scénario JSON passé dans l'URL, prend des captures (navigateur pilote), puis termine.
// Inactif en jeu normal. Paramètres d'URL :
//   ?scenario=/scenarios/<nom>.json   scénario à jouer
//   &max-seconds=120                  délai maximum, puis résultat « délai dépassé » (code 2)
//
// Format du scénario :
//   { "steps": [ {"wait_frames": 30}, {"wait_seconds": 1.5},
//                {"call": "teleport", "args": [0, 1200, 0]},
//                {"press": "thrust", "seconds": 0.5},
//                {"screenshot": "vue-espace"}, {"expect": "player_alive", "equals": true},
//                {"expect": "player_speed", "min": 10, "max": 82},
//                {"wait_until": "terrain_ready", "equals": true, "timeout": 30} ] }
// Les commandes « call », « expect » et « wait_until » sont enregistrées par le jeu avec registerCommand().
// « expect » accepte « equals », « min », « max » (bornes incluses). « wait_until » attend qu'elles soient vraies.
// Commande intégrée : « hold » [action, secondes] appuie sur une action SANS bloquer le scénario.
// « press » et « hold » passent par le récepteur d'actions du jeu (setActionSink) : comme une vraie touche.
// Une étape inconnue, une commande absente ou une attente fausse termine en échec (code 1).
// Le résultat est publié dans `window.__usine` ({ done, code, failures }) : le pilote (tools/web/scenario.mjs) le lit.

const DEFAULT_MAX_SECONDS = 120;
const EPSILON = 1e-6;

/** @typedef {(...args: any[]) => any} Command */

class DebugHook {
  constructor() {
    /** @type {Map<string, Command>} */
    this._commands = new Map();
    this._active = false;
    /** @type {string[]} */
    this._failures = [];
    /** @type {(action: string, pressed: boolean) => void} */
    this._sink = () => {};
    /** @type {Map<string, () => void>} */
    this._shotWaiters = new Map();
    this.registerCommand("hold", (action, seconds) => this._hold(String(action), Number(seconds)));
  }

  /**
   * Enregistre une commande de debug utilisable par les scénarios (« call », « expect », « wait_until »).
   * @param {string} name
   * @param {Command} fn
   */
  registerCommand(name, fn) {
    this._commands.set(name, fn);
  }

  /** Vrai si un scénario est en cours (le jeu peut alors couper les menus, la capture du pointeur, etc.). */
  isActive() {
    return this._active;
  }

  /**
   * Le jeu indique où envoyer les actions simulées (ex. `actions.feed`).
   * @param {(action: string, pressed: boolean) => void} sink
   */
  setActionSink(sink) {
    this._sink = sink;
  }

  /** À appeler une fois le jeu prêt : démarre le scénario de l'URL, s'il y en a un. */
  start(search = globalThis.location?.search ?? "") {
    const params = new URLSearchParams(search);
    const scenario = params.get("scenario");
    if (!scenario) return;
    this._active = true;
    const maxSeconds = Number(params.get("max-seconds") ?? DEFAULT_MAX_SECONDS);
    // @ts-expect-error liaison posée par le pilote : la capture est faite par le navigateur (HUD compris).
    globalThis.__usineShotDone = (name) => this._shotWaiters.get(name)?.();
    setTimeout(() => this._finish(2, "délai maximum dépassé"), maxSeconds * 1000);
    void this._run(scenario);
  }

  /** @param {string} url */
  async _run(url) {
    let scenario;
    try {
      scenario = await (await fetch(url)).json();
    } catch (e) {
      this._fail(`scénario illisible : ${url} (${e})`);
      this._finish(1);
      return;
    }
    for (const step of scenario.steps ?? []) {
      await this._step(step);
      if (this._failures.length) break;
    }
    this._finish(this._failures.length ? 1 : 0);
  }

  /** @param {Record<string, any>} step */
  async _step(step) {
    if ("wait_frames" in step) {
      for (let i = 0; i < Number(step.wait_frames); i++) await nextFrame();
    } else if ("wait_seconds" in step) {
      await sleep(Number(step.wait_seconds) * 1000);
    } else if ("call" in step) {
      this._invoke(String(step.call), step);
    } else if ("expect" in step) {
      const name = String(step.expect);
      if (!this._commands.has(name)) return this._fail(`commande de debug inconnue : ${name}`);
      const got = this._invoke(name, step);
      const problem = check(got, step);
      if (problem) this._fail(`attente ${name} : obtenu ${JSON.stringify(got)}, ${problem}`);
      console.log(`[debug] ${name} = ${JSON.stringify(got)}`);
    } else if ("wait_until" in step) {
      const name = String(step.wait_until);
      if (!this._commands.has(name)) return this._fail(`commande de debug inconnue : ${name}`);
      const timeout = Number(step.timeout ?? 30);
      const deadline = performance.now() + timeout * 1000;
      let got = this._invoke(name, step);
      while (check(got, step)) {
        if (performance.now() > deadline) {
          const why = check(got, step);
          return this._fail(`wait_until ${name} : toujours ${JSON.stringify(got)} après ${timeout} s (${why})`);
        }
        await nextFrame();
        got = this._invoke(name, step);
      }
      console.log(`[debug] ${name} = ${JSON.stringify(got)}`);
    } else if ("press" in step) {
      const action = String(step.press);
      this._sink(action, true);
      await sleep(Number(step.seconds ?? 0.2) * 1000);
      this._sink(action, false);
    } else if ("screenshot" in step) {
      await this._shot(String(step.screenshot));
    } else {
      this._fail(`étape inconnue : ${JSON.stringify(step)}`);
    }
  }

  /** @param {string} command @param {Record<string, any>} step */
  _invoke(command, step) {
    const fn = this._commands.get(command);
    if (!fn) {
      this._fail(`commande de debug inconnue : ${command}`);
      return undefined;
    }
    try {
      return fn(...(step.args ?? []));
    } catch (e) {
      this._fail(`commande ${command} : ${e}`);
      return undefined;
    }
  }

  /**
   * Demande la capture au navigateur pilote (liaison `usineShot`) et attend sa fin.
   * @param {string} name
   */
  async _shot(name) {
    await nextFrame();
    await nextFrame();
    // @ts-expect-error liaison posée par le pilote (Runtime.addBinding).
    const bind = globalThis.usineShot;
    if (typeof bind !== "function") {
      console.warn(`[debug] capture « ${name} » ignorée : pas de navigateur pilote (lance tools/screens.sh)`);
      return;
    }
    const done = new Promise((resolve) => this._shotWaiters.set(name, () => resolve(undefined)));
    bind(name);
    await done;
    this._shotWaiters.delete(name);
  }

  /**
   * @param {string} action
   * @param {number} seconds
   */
  _hold(action, seconds) {
    this._sink(action, true);
    setTimeout(() => this._sink(action, false), seconds * 1000);
  }

  /**
   * @param {string} message
   */
  _fail(message) {
    this._failures.push(message);
    console.error(`[debug] ${message}`);
  }

  /**
   * @param {number} code
   * @param {string} [message]
   */
  _finish(code, message) {
    if (message) this._fail(message);
    const finalCode = this._failures.length ? Math.max(code, 1) : code;
    // @ts-expect-error état lu par le pilote.
    globalThis.__usine = { done: true, code: finalCode, failures: this._failures };
  }
}

/**
 * Chaîne vide si la valeur respecte « equals », « min » et « max » de l'étape ; sinon ce qui ne va pas.
 * @param {any} got
 * @param {Record<string, any>} step
 * @returns {string}
 */
function check(got, step) {
  if ("equals" in step && got !== step.equals) {
    const numeric = typeof got === "number" && typeof step.equals === "number";
    if (!(numeric && Math.abs(got - step.equals) <= EPSILON)) return `attendu ${JSON.stringify(step.equals)}`;
  }
  if ("min" in step && !(Number(got) >= Number(step.min))) return `attendu ≥ ${step.min}`;
  if ("max" in step && !(Number(got) <= Number(step.max))) return `attendu ≤ ${step.max}`;
  return "";
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
/**
 * @param {number} ms
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Crochet unique du jeu. */
export const debugHook = new DebugHook();

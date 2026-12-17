---
titre: Ajouter un module de simulation pure (src/sim/) + son test node --test
description: Recette du patron le plus fréquent du jeu « Trois Planètes » — une logique de jeu chiffrée (vol, gravité, combat, IA, économie…) vit dans game/src/sim/ en JavaScript PUR (ni DOM, ni scène three, ni renderer), testable avec node --test sans navigateur. Utiliser ce skill pour CHAQUE ticket de type « code » qui crée ou complète un fichier src/sim/*_sim.js.
fichiers:
  - game/src/sim/
  - game/tests/unit/
mots: [sim, logique pure, node test, flight, gravité, combat, ia]
---

# Ajouter un module de simulation pure

Le jeu sépare STRICTEMENT la logique (sim) du rendu (world/, entities/, fx/). Une `*Sim` ne connaît ni
`document`, ni `renderer`, ni `scene`, ni le bus `events` : elle reçoit des données typées (types de
`src/core/types/`), modifie-les sur place ou renvoie des résultats, et se teste sans navigateur. Elle peut
importer les classes mathématiques de three (`Vector3`, `Quaternion`, `MathUtils`) : elles sont pures.

## 1. Avant de coder

1. Lis `docs/architecture.md` (§ Contrats, § Configuration) et la section de la conception qui chiffre la
   règle (ex. `docs/conception/02-gameplay.md` pour le vol et le combat).
2. Vérifie que TOUTES les valeurs existent dans `Cfg` (`game/src/core/cfg.js`). Une clé manquante = tu es
   bloqué : le ticket doit déclarer un ticket `contrat` en dépendance (jamais de valeur inventée dans ton
   fichier).
3. Si un type de données partagé manque (ex. `ContactResult`), c'est un ticket `contrat` antérieur qui le crée
   dans `game/src/core/types/` (classe de données : champs JSDoc, `copyFrom`, PAS de logique).

## 2. Le module (`game/src/sim/<nom>_sim.js`)

- Fichier `snake_case.js`, classe `PascalCase` du même nom (`flight_sim.js` → `FlightSim`).
- Méthodes STATIQUES quand la logique est sans état ; un état de partie tient dans un objet `*State` passé en
  paramètre (réutilisé d'un pas à l'autre, aucune allocation par frame).
- Chaque fonction publique documentée : `@param {Type} nom` + description, `@returns {type}`. Les types de
  three sont exacts (`THREE.Vector3`, pas `Vector3` nu sans import).
- Pas de `Math.random()` : un RNG mulberry32 semé reçoit la graine en paramètre (`src/sim/noise.js` fournit
  `createNoise3D(seed)` ; la référence : `docs/reference/trois-planetes/05-lecons.md`).
- Fichier ≤ 300 lignes : une `*Sim` par sous-problème (le vol et l'atterrissage sont deux modules).

Modèle :

```js
import * as THREE from "three";
import { Cfg } from "../core/cfg.js";

/**
 * Gravité d'un vaisseau : sommée sur toutes les planètes, × Cfg.Gravity.SPACE_MUL hors atmosphère.
 * Pure : reçoit un FlightEnv rempli par l'appelant (Universe/GravitySim), ne connaît ni scène ni DOM.
 */
export class GravitySim {
  /**
   * Accélération gravitaire en un point du système.
   * @param {THREE.Vector3} position position monde (m)
   * @param {FlightEnv} env environnement local déjà rempli (planet, altitude)
   * @param {THREE.Vector3} out accélération monde (réutilisée, aucune allocation)
   * @returns {void}
   */
  static accelAt(position, env, out) {
    out.set(0, 0, 0);
    for (const planet of Cfg.Planet.PLANETS) {
      const toCenter = out.copy(position).sub(planet.position); // simplifié : voir le code réel de gravity_sim.js
      const distance = toCenter.length();
      if (distance <= 0 || distance > Cfg.Planet.SOI_RADIUS) continue;
      const g = (planet.g0 * Cfg.Planet.RADIUS * Cfg.Planet.RADIUS) / (distance * distance);
      out.addScaledVector(toCenter.normalize(), -g);
    }
    // × Cfg.Gravity.SPACE_MUL au-delà de Planet.ATMOSPHERE_RADIUS, raccord Cfg.Gravity.BLEND (m).
  }
}
```

## 3. Le test (`game/tests/unit/<nom>_sim.test.js`)

Skill `tests-node` à lire. Règles qui font échouer la vérification :

- Valeurs attendues = exemples chiffrés du TICKET / de la conception, jamais recalculées avec le code testé.
- Flottants : `assert.ok(Math.abs(got - expected) < 1e-3)` — jamais `assert.equal` sur un calcul.
- `Vector3` : comparer les composantes ou `distanceTo` — pas `deepEqual`.
- Un test par exemple chiffré + un test par cas limite (distance nulle, densité 0, vitesse négative…).
- Le test importe le VRAI module (`../../src/sim/mon_sim.js`, chemin relatif avec `.js`).

```js
import assert from "node:assert/strict";
import { test } from "node:test";
import { Cfg } from "../../src/core/cfg.js";

test("gravité : g0 à la surface de la planète", () => {
  // 9 m/s² à RADIUS mètres du centre de Terra (conception § 03).
  const g = /* appel de ta sim à RADIUS */;
  assert.ok(Math.abs(g - 9) < 1e-6);
});
```

## 4. Vérifier

```bash
tools/test.sh game/tests/unit/<nom>_sim.test.js   # ou l'outil three_test
run_check                                          # toujours en dernier
```

Puis, si la sim alimente un rendu : un ticket `integration` distinct branche la sim sur le pas fixe
(`step(dt)` appelé par `main.js`) — la sim ne s'occupe jamais de l'ordre des appels.
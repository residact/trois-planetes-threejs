---
titre: Ajouter un type d'ennemi (chasseur, récolteur, convoi, tourelle, J14…)
description: Recette complète du patron « ennemi » de « Trois Planètes » — du modèle 3D au scénario de capture, en respectant la séparation sim (règles chiffrées pures) / ai (machine à états) / entities (nœud three). Le jeu en contient déjà quatre (Cfg.Enemy.Fighter, .Harvester, .Convoy, Cfg.Turret) ; ce skill vaut pour tout nouvel ennemi (J14 : chasseur lourd, intercepteur, bombardier, drone…).
fichiers:
  - game/src/core/cfg.js
  - game/src/ai/
  - game/src/entities/enemy_ship.js
  - game/src/sim/
  - game/tests/unit/
mots: [ennemi, ia, machine à états, kharon, combat, raid, convoi]
---

# Ajouter un type d'ennemi

Un ennemi du jeu est la combinaison de CINQ couches, dans cet ordre (chacune = un ou deux tickets du plan) :

1. **Contrat** : ses valeurs dans `Cfg.Enemy.<Type>` (objet gelé) + ses événements s'il en émet.
2. **Règles pures** : `src/sim/<type>_ai_sim.js` — prédicats et calculs chiffrés, testés `node --test`.
3. **Machine à états** : `src/ai/<type>_states.js` — ENCHAÎNE les états, ne calcule aucun nombre.
4. **Entité** : `src/entities/enemy_ship.js` (ou un fichier dédié) — Group three posé sur le `*State` simulé.
5. **Intégration** : le module d'intégration (`src/enemies.js`, `src/warfare.js`) + un scénario de capture.

Repère du jeu : +Z avant (nez), +Y haut, −X droite. Style Kharon (conception § 05) : métal sombre, rouille,
rouge émissif, formes ANGULEUSES — jamais lisses.

## 1. Contrat (ticket `contrat`, toujours en premier)

Dans `game/src/core/cfg.js`, ajouter UN objet gelé par variante, à côté de `Fighter`/`Harvester`/`Convoy` :

```js
Lourd: Object.freeze({
  HP: 150,
  RADIUS: 5,
  MAX_SPEED_ATMO: 120,
  MAX_SPEED_SPACE: 300,
  THRUST: 55,          // m/s²
  TURN_RATE: 1.2,      // rad/s
  Laser: Object.freeze({ DAMAGE: 10, FIRE_RATE: 2.5, RANGE: 600, SPREAD: deg(2), PROJECTILE_SPEED: 800 }),
  LOOT_CREDITS_MIN: 60,
  LOOT_CREDITS_MAX: 120,
}),
```

- Les valeurs viennent de la spec chiffrée (ticket) ; jamais inventées.
- Les enums utilisés (équipe, cause de dégâts) existent déjà : `Ids.Team.ENEMY`, `Ids.DamageCause.COMBAT`.
- Un nouvel événement passe par l'`EventMap` de `src/core/events.js` (nom au passé, charge objet camelCase) —
  le nom est ajouté dans `docs/architecture.md` par le même ticket.
- Test : une ligne dans `game/tests/unit/contrats.test.js` vérifiant les valeurs de la spec.

## 2. Règles pures (`src/sim/`) — skill `ajouter-un-module-sim`

`<type>_ai_sim.js` contient les CALCULS, pas les décisions :
- point de visée d'une passe de mitraillage, distance de détection, angle de cône de tir,
- approche et freinage proportionnel vers une cible (cf. `harvester_ai_sim.js` : approche à 30 m),
- butin lâché (nombres), PV après multiplicateur de menace (`hpMul` de `Cfg.Enemy.THREAT`).
Chaque fonction a un test `node --test` avec les exemples chiffrés du ticket. Pas de `Math.random` : RNG semé.

## 3. Machine à états (`src/ai/`) — skill `ia-navigation`

`<type>_states.js` : un état par phase (exemple du chasseur : PATROL → ESCORT → CHASE → ATTACK → FLEE →
RETURN). Un état = `{ enter, update(dt, ship, ctx) }` ; il LIT les règles de la sim et ÉCRIT le `*State` ;
il ne contient aucun nombre de réglage (tout vient de `Cfg`). Le pilotage de vol (poursuite, évitement,
garde au sol) vient de `src/ai/steering.js` (partagé). Cas limite connus à conserver (conception § 10,
anomalies validées) : poursuite du joueur restreinte à `Cfg.Enemy.Fighter.ESCORT_THREAT_RADIUS` (800 m) ;
FLEE absorbant (pas de réparation au home).

## 4. Entité (`src/entities/`)

`enemy_ship.js` (ou fichier dédié) : un `THREE.Group` nommé, contenant le modèle via
`Assets.instantiateModel("<nom>")` (le .glb vient d'un ticket `asset` sculta, nez vers +Z, AUCUNE rotation au
chargement). L'entité :
- possède un état simulé (position, velocity, quaternion, hp…) modifié par la machine à états au pas fixe ;
- émet `entity_destroyed` (`{ id, team: Ids.Team.ENEMY, position }`) à sa destruction — le combat en déduit
  le butin (`loot.js`) ;
- `dispose()` libère SES ressources (le modèle instancié est un clone : dispose ses géométries/matériaux).

## 5. Intégration et scénario (tickets `integration`)

- Le module d'intégration (`src/enemies.js` / `src/warfare.js`) fait apparaître l'ennemi (cadence, lieu :
  au-dessus du pad ennemi pour les chasseurs, `Cfg.Enemy.Harvester.BASE_COUNT`…), branche la machine à états
  sur `step(dt)` et alimente les marqueurs (`MARKER_KIND.ENEMY`, portée radar selon le niveau de radar).
- Scénario `game/scenarios/<jalon>_<type>.json` : `call`/`expect` sur les commandes de debug
  (`enemies()`, `threat()`, `give_credits(n)`…), capture d'une vue où l'ennemi est visible (skill
  `scenarios-captures`). Vérification visuelle : laser ENNEMI VERT (0,3 ; 1 ; 0,25), joueur rouge.

## 6. Vérification

```bash
tools/test.sh                        # règles pures
run_check                            # types, lint, chargement headless
three_screenshot <scénario>          # capture : l'ennemi est visible et de style Kharon
```

Rappel de découpage : 1 à 4 fichiers par ticket ; un ticket `contrat` par jalon pour `cfg.js`/`events.js` ;
jamais deux tickets parallèles sur le même fichier.
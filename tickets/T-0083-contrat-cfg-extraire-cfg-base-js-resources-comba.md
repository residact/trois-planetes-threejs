---
id: T-0083
title: "Contrat cfg : extraire cfg_base.js (Resources→Combat) et cfg_meta.js (Keys→Hud) — façade finale"
status: termine
type: contrat
priority: 2
milestone: M1
labels: []
depends:
  - T-0082
files:
  - game/src/core/cfg.js
  - game/src/core/cfg_base.js
  - game/src/core/cfg_meta.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T16:20:31Z
updated: 2026-12-18T16:22:56Z
---

## Contexte
Lot C (dernier) du découpage de cfg.js (1129 lignes, réserve relecteurs T-0079) ; lots A (T-0081 : cfg_core.js Sim→GasGiant, cfg_space.js Gravity→Camera) et B (T-0082 : cfg_ship.js Ship→Assist, cfg_game.js Clouds→Extractor). Ce lot extrait les namespaces base/combat et méta/jeu ; la façade cfg.js finale passe SOUS 300 lignes (imports + assemblage des 41 clés). Skill utile : architecture-jeu.

## Contrats
game/src/core/cfg_base.js : exporte les namespaces FROZEN déplacés tels quels : Resources, Mining, Upgrades, Shield, Base, EnemyBase, Defenses, Turret, Enemy, Death, Combat (bloc actuel cfg.js:631-925). game/src/core/cfg_meta.js : exporte Keys, Spawn, Testbed, Messages, Perf, World, Hud (blocs actuels cfg.js:1027-1129). game/src/core/cfg.js : façade FINALE — importe les 6 modules (cfg_core, cfg_space, cfg_ship, cfg_game, cfg_base, cfg_meta) et ré-assemble `export const Cfg = Object.freeze({ ... })` avec les 41 clés (mêmes références d'objets congelés) ; ≤ 300 lignes ; aucun namespace défini en dur dans cfg.js.

## Comportement attendu
1. Valeurs inchangées : Cfg.Keys (codes physiques AZERTY, T-0043), Cfg.Testbed (graine 7, FLAT_RADIUS 300), Cfg.Hud, Cfg.Messages (durées 1,5 s), Cfg.Base/Enemy/Defenses (valeurs M3/M4/M5 intactes).
2. Identité : Cfg.Base === cfg_base.Base ; Cfg.Keys === cfg_meta.Keys (même référence).
3. Cas limite : pas d'import circulaire (les 6 modules n'importent pas cfg.js) ; modules PUR.
4. Régression : cfg.test.js et contrats.test.js inchangés et verts ; node --test complet vert ; headless j1_spawn.json code 0.

## Contraintes
- Trois fichiers uniquement : cfg.js, cfg_base.js, cfg_meta.js.
- NE PAS toucher les 4 modules déjà extraits (lots A/B) ni les modules importateurs (API Cfg inchangée).
- Les SIX modules extraits et la façade cfg.js ≤ 300 lignes chacun (dette refermée).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] wc -l des 7 fichiers (cfg.js + 6 modules) ≤ 300 chacun ; grep « Keys: Object.freeze » et « Base: Object.freeze » VIDE dans cfg.js.
- [ ] node --test tests/unit/cfg.test.js tests/unit/contrats.test.js verts (comptes inchangés).
- [ ] Headless : game/scenarios/j1_spawn.json code 0 ; en jeu les touches ZQSD et le banc d'essai inchangés.

## Tests attendus
- node --test game/tests/unit/cfg.test.js : vert, comptes inchangés.
- Régression : node --test complet vert ; headless game/scenarios/j1_spawn.json et j2_plasma.json code 0.

## Pièces jointes
- game/src/core/cfg.js
- game/src/core/cfg_base.js
- game/src/core/cfg_meta.js

## Journal
- 18/12/2026 17:20 · pilote · ticket créé
- 18/12/2026 17:21 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 17:22 · ouvrier · rapport : Lot C du découpage de cfg.js terminé : créé game/src/core/cfg_base.js (11 namespaces Resources, Mining, Upgrades, Shield, Base, EnemyBase, Defenses, Turret, Enemy, Death, Combat — 300 lignes) et game/src/core/cfg_meta.js (Keys, Spawn, Testbed, Messages, Perf, World, Hud — 117 lignes), en déplaçant les blocs TELS QUELS (mêmes valeurs, commentaires et objets gelés). cfg.js devient la façade finale (73 lignes, sous le `eslint-disable max-lines` retiré) : elle importe les 6 modules (A, B, C) et ré-assemble Cfg avec les 43 clés existantes, sans redéfinir aucun namespace en dur. Vérifié :
- 18/12/2026 17:22 · usine · statut en_cours → verification
- 18/12/2026 17:22 · usine · statut verification → revue
- 18/12/2026 17:22 · usine · réserves non bloquantes transmises au pilote (1)
- 18/12/2026 17:22 · usine · statut revue → termine : fusionné (T-0083#1)

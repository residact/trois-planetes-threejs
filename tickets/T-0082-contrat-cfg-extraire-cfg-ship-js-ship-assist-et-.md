---
id: T-0082
title: "Contrat cfg : extraire cfg_ship.js (Ship→Assist) et cfg_game.js (Clouds→Extractor)"
status: termine
type: contrat
priority: 2
milestone: M1
labels: []
depends:
  - T-0081
files:
  - game/src/core/cfg.js
  - game/src/core/cfg_ship.js
  - game/src/core/cfg_game.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T14:06:43Z
updated: 2026-12-18T16:20:56Z
---

## Contexte
Lot B du découpage de cfg.js (1129 lignes, réserve relecteurs T-0079) ; le lot A (T-0081) extrait cfg_core.js (Sim→GasGiant) et cfg_space.js (Gravity→Camera). Ce lot extrait les namespaces vol et gameplay courant ; la façade cfg.js continue de ré-assembler Cfg (API inchangée). Skill utile : architecture-jeu.

## Contrats
game/src/core/cfg_ship.js : exporte les namespaces FROZEN déplacés tels quels : Ship, Landing, Assist (bloc actuel cfg.js:395-630, dont Cfg.Ship.ANIM avec les 13 clés livrées par T-0066/T-0077 et Cfg.Ship.GEAR). game/src/core/cfg_game.js : exporte Clouds, Minimap, Scanner, PlayerMissiles, Aim, Extractor (bloc actuel cfg.js:926-1026). game/src/core/cfg.js : façade mise à jour — importe les namespaces des modules extraits (cfg_core, cfg_space, cfg_ship, cfg_game) et des blocs restants, ré-assemble `export const Cfg = Object.freeze({ ... })` avec les 41 clés (mêmes références d'objets congelés). Aucun namespace ne reste défini en dur dans cfg.js.

## Comportement attendu
1. Valeurs inchangées : Cfg.Ship.ANIM.GIMBAL_BRAKE_YAW === Math.PI (T-0077), PLASMA_RATE === 2 (T-0079), GEAR.DEPLOY_TIME 1,5, Cfg.Landing.* et Cfg.Assist.* conservés à l'identique.
2. Identité : Cfg.Ship === cfg_ship.Ship ; Cfg.Clouds === cfg_game.Clouds (même référence).
3. Cas limite : pas d'import circulaire (cfg_ship/cfg_game n'importent pas cfg.js) ; modules PUR.
4. Régression : cfg.test.js et contrats.test.js inchangés et verts ; node --test complet vert ; headless j2_landing.json et j2_atmo_entry.json code 0.

## Contraintes
- Trois fichiers uniquement : cfg.js, cfg_ship.js, cfg_game.js.
- NE PAS toucher cfg_core/cfg_space (lot A), cfg_base/cfg_meta (lot C) ni les modules importateurs.
- cfg_ship.js et cfg_game.js ≤ 300 lignes chacun ; façade cfg.js encore > 300 à ce lot (refermée au lot C).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] wc -l cfg_ship.js ≤ 300 et cfg_game.js ≤ 300 ; grep « Ship: Object.freeze » et « Clouds: Object.freeze » VIDE dans cfg.js.
- [ ] node --test tests/unit/cfg.test.js tests/unit/contrats.test.js verts (comptes inchangés).
- [ ] Headless : game/scenarios/j2_landing.json et j2_atmo_entry.json code 0.

## Tests attendus
- node --test game/tests/unit/cfg.test.js : vert, comptes inchangés (clés ANIM incl. GIMBAL_BRAKE_YAW et PLASMA_RATE).
- Régression : node --test complet vert ; headless game/scenarios/j2_landing.json et j2_atmo_entry.json code 0.

## Pièces jointes
- game/src/core/cfg.js
- game/src/core/cfg_ship.js
- game/src/core/cfg_game.js

## Journal
- 18/12/2026 15:06 · pilote · ticket créé
- 18/12/2026 15:17 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 15:54 · usine · statut en_cours → bloque : Le moteur du modèle n'a pas répondu après 6 relances (unanswered: faulted) — vérifie la RAM/le GPU, puis « Relancer ». — corrige puis « Relancer ».
- 18/12/2026 17:18 · humain · statut bloque → en_cours : repris à l'étape « travail »
- 18/12/2026 17:19 · ouvrier · rapport : Lot B du découpage de cfg.js : créé game/src/core/cfg_ship.js (Ship, Landing, Assist, 243 lignes) et game/src/core/cfg_game.js (Clouds, Minimap, Scanner, PlayerMissiles, Aim, Extractor, 100 lignes), en déplaçant les blocs TELS QUELS depuis cfg.js (aucune valeur changée, mêmes objets gelés). La façade cfg.js importe maintenant ces namespaces (plus cfg_core/cfg_space) et les ré-assemble dans Cfg sans changer de référence ; plus aucun « Ship: Object.freeze » / « Clouds: Object.freeze » en dur dans cfg.js (grep vide). Modules PUR sans import circulaire. Validation : cfg.test.js + contrat
- 18/12/2026 17:19 · usine · statut en_cours → verification
- 18/12/2026 17:20 · usine · statut verification → revue
- 18/12/2026 17:20 · usine · statut revue → termine : fusionné (T-0082#1)

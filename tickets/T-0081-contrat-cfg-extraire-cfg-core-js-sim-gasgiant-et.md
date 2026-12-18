---
id: T-0081
title: "Contrat cfg : extraire cfg_core.js (Sim→GasGiant) et cfg_space.js (Gravity→Camera)"
status: termine
type: contrat
priority: 2
milestone: M1
labels: []
depends: []
files:
  - game/src/core/cfg.js
  - game/src/core/cfg_core.js
  - game/src/core/cfg_space.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T14:05:43Z
updated: 2026-12-18T14:17:09Z
---

## Contexte
Réserve non bloquante des relecteurs sur T-0079 : game/src/core/cfg.js = 1129 lignes (> 300), dette préexistante grossie par chaque ticket contrat (Cfg.Ship.ANIM, Cfg.Gravity…). La grille exige ≤ 300 lignes par fichier ; découper en namespaces logiques + façade cfg.js qui ré-assemble Cfg (API publique inchangée : Cfg.X importé de core/cfg.js partout). Trois tickets séquentiels (A/B/C) ramènent la façade sous 300 ; celui-ci est le premier lot. Skill utile : architecture-jeu.

## Contrats
game/src/core/cfg_core.js : exporte les namespaces FROZEN déplacés tels quels (aucune valeur changée) : Sim, Render, Planet, Terrain, Lod, DeepSky, GasGiant (bloc actuel cfg.js:25-214). game/src/core/cfg_space.js : exporte Gravity, Asteroids, Sun, StarField, Ocean, Atmosphere, Reentry, Air, Camera (bloc actuel cfg.js:215-394). game/src/core/cfg.js : façade — importe les namespaces des modules extraits et des blocs restants, ré-assemble `export const Cfg = Object.freeze({ ... })` avec TOUTES les 41 clés (mêmes noms, mêmes références d'objets congelés : Cfg.Sim === cfg_core.Sim). Aucun namespace ne reste défini en dur dans cfg.js.

## Comportement attendu
1. Valeurs strictement inchangées : chaque namespace déplace son objet Object.freeze tel quel (ex. Cfg.Planet.PLANETS, Cfg.Ship.DRAG_ATMO 0,4, Cfg.Sun.AMBIENT).
2. Identité : Cfg.Sim / Cfg.Gravity etc. pointent vers les objets exportés par cfg_core.js / cfg_space.js (même référence).
3. Cas limite : aucun import circulaire (cfg_core/cfg_space n'importent pas cfg.js) ; modules PUR (aucun DOM, aucun three).
4. Régression : cfg.test.js et contrats.test.js inchangés et verts ; node --test complet vert.

## Contraintes
- Trois fichiers uniquement : cfg.js, cfg_core.js, cfg_space.js.
- NE PAS toucher cfg_ship/cfg_game/cfg_base/cfg_meta (lots B/C) ni aucun module importateur (l'API Cfg est inchangée).
- cfg_core.js et cfg_space.js ≤ 300 lignes chacun ; la façade cfg.js reste > 300 à ce lot (dette résiduelle assumée, refermée au lot C).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] wc -l cfg_core.js ≤ 300 et cfg_space.js ≤ 300 ; grep « Sim: Object.freeze » et « Gravity: Object.freeze » VIDE dans cfg.js (définis dans les modules extraits).
- [ ] node --test tests/unit/cfg.test.js tests/unit/contrats.test.js verts (comptes inchangés).
- [ ] Headless : game/scenarios/j1_spawn.json code 0 (Cfg inchangé en jeu).

## Tests attendus
- node --test game/tests/unit/cfg.test.js : vert, comptes inchangés.
- Régression : node --test complet vert ; headless game/scenarios/j1_spawn.json et j2_landing.json code 0.

## Pièces jointes
- game/src/core/cfg.js
- game/src/core/cfg_core.js
- game/src/core/cfg_space.js

## Journal
- 18/12/2026 15:05 · pilote · ticket créé
- 18/12/2026 15:05 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 15:13 · ouvrier · rapport : Découpage du lot A de cfg.js (T-0081) : création de game/src/core/cfg_core.js (Sim, Render, Planet, Terrain, Lod, DeepSky, GasGiant — 200 lignes) et de game/src/core/cfg_space.js (Gravity, Asteroids, Sun, StarField, Ocean, Atmosphere, Reentry, Air, Camera — 196 lignes), chacun exportant ses namespaces Object.freeze déplacés tels quels (aucune valeur changée, typedef PlanetConfig / GravityPlanetConfig emmenés avec eux). cfg.js devient une façade (775 lignes, dette résiduelle assumée refermée au lot C) qui importe ces namespaces et ré-assemble Cfg par shorthand : Cfg.Sim === cfg_core.S
- 18/12/2026 15:13 · usine · statut en_cours → verification
- 18/12/2026 15:13 · usine · statut verification → revue
- 18/12/2026 15:17 · usine · statut revue → termine : fusionné (T-0081#1)

---
id: T-0011
title: "Noise : bruit simplex 3D seedé + tests"
status: en_cours
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0002
files:
  - game/src/sim/noise.js
  - game/tests/unit/noise.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: ouvrier
created: 2026-12-17T15:28:11Z
updated: 2026-12-17T15:33:00Z
---

## Contexte
Jalon M1. Implémenter le stub posé par T-0002 : createNoise3D(seed) renvoie une closure Noise3D (simplex 3D seedée, valeurs dans [−1,1]) ; la permutation est dérivée de la graine via MathSim.mulberry32 (T-0002). Sert au relief (fBm continents, crêtes ridés) et au banc d'essai. Skill utile : tests-node.

## Contrats
Stub existant (T-0002) : typedef Noise3D = (x:number,y:number,z:number)=>number ; export function createNoise3D(_seed:number):Noise3D. Contrat : déterministe (même graine → même suite), valeurs dans [−1,1], continu (pas de discontinuité visible).

## Comportement attendu
1. Implémenter le bruit simplex 3D (table de permutation 512 dérivée de MathSim.mulberry32(seed), gradients 12 directionnels classiques).
2. Valeurs bornées : pour 100 points quelconques, |n(x,y,z)| ≤ 1.
3. Déterminisme : createNoise3D(1337) et createNoise3D(1337) donnent des valeurs identiques sur 50 points ; createNoise3D(4242) diffère (au moins un écart > 1e-6).
4. Continuité : |n(p+(0,01,0,0… en x)) − n(p)| ≤ 0,2 pour des pas de 0,01 (pas de craquement).
5. n(0,0,0) est fini (pas NaN).

## Contraintes
- Ne change AUCUNE signature du stub.
- Aucune DOM ; import uniquement de ../core/* et ./math_sim.js.
- Pas d'allocation dans la closure par appel (tables au niveau de createNoise3D).
- Fichier ≤ 300 lignes.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] noise.test.js vert : bornes [−1,1], déterminisme même graine, différence graines différentes, continuité, pas de NaN.

## Tests attendus
- noise.test.js : 100 échantillons de createNoise3D(1337) → toutes les valeurs dans [−1,1].
- noise.test.js : deux closures même graine → valeurs identiques sur 50 points ; graine 4242 → au moins un écart > 1e-6.
- noise.test.js : pas de 0,01 en x → |variation| ≤ 0,2.
- noise.test.js : n(0,0,0) fini.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/sim/noise.js
- docs/conception/04-mondes-vivants.md (relief procédural)

## Journal
- 17/12/2026 16:28 · pilote · ticket créé
- 17/12/2026 16:33 · usine · statut pret → en_cours : tentative 1/3

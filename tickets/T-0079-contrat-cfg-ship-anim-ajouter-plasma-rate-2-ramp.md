---
id: T-0079
title: "Contrat Cfg.Ship.ANIM : ajouter PLASMA_RATE = 2 (rampe d'allumage/extinction du plasma)"
status: pret
type: contrat
priority: 2
milestone: M1
labels: []
depends: []
files:
  - game/src/core/cfg.js
  - game/tests/unit/cfg.test.js
parent: null
thinking: null
captures: []
attempts: 0
assignee: ouvrier
created: 2026-12-18T13:53:08Z
updated: 2026-12-18T13:53:08Z
---

## Contexte
Retour humain sur la fiche M1 : « le plasma doit etre progressif ». Constat actuel : computeShipAnim renvoie un plasma DISCRET (0 éteint / 0,5 poussée normale / 1,0 BOOST) et ship_rig.js fige l'action à action.time = plasma × duration → les jets passaient d'un cran à l'autre d'un coup (pop visuel). Le plasma doit ramper vers sa cible au lieu de sauter. Règle : valeurs dans cfg.js, jamais en dur → clé dédiée. Skill utile : architecture-jeu.

## Contrats
game/src/core/cfg.js : Cfg.Ship.ANIM gagne la clé PLASMA_RATE: number = 2 (par seconde), commentaire : « rampe du plasma vers sa cible (0 / 0.5 / 1) : delta = PLASMA_RATE × dt ; 0 → 1 en 0,5 s, 0 → 0,5 en 0,25 s » ; commentaire d'en-tête ANIM complété (« le plasma rampe à PLASMA_RATE, le gimbal à GIMBAL_RATE »). Aucune autre clé modifiée (dont GIMBAL_BRAKE_YAW de T-0077, livré ou en cours). game/tests/unit/cfg.test.js : le test des clés ANIM inclut PLASMA_RATE === 2 ; aucune autre assertion modifiée.

## Comportement attendu
1. Cfg.Ship.ANIM.PLASMA_RATE === 2.
2. Cas limite : rate > 0 strict ; rampe linéaire (pas d'accélération), saturée à la cible.
3. Régression : les 12 autres clés ANIM inchangées (4 CLIP_*, T_OFF 0, T_NORMAL 0.5, T_BOOST 1, GEAR_DOWN 0, GEAR_UP 1, GIMBAL_MAX π/2, GIMBAL_RATE 3, FLOAT_SPEED 1) + GIMBAL_BRAKE_YAW π si T-0077 fusionné.
4. cfg.test.js et contrats.test.js verts.

## Contraintes
- Deux fichiers uniquement : game/src/core/cfg.js et game/tests/unit/cfg.test.js.
- NE PAS toucher game/src/entities/ (câblage de la rampe = ticket code suivant).
- Chaque fichier ≤ 300 lignes.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/cfg.test.js vert avec PLASMA_RATE === 2.
- [ ] grep « PLASMA_RATE » ≥ 1 dans cfg.js ; commentaire d'en-tête ANIM mentionne la rampe du plasma.

## Tests attendus
- node --test game/tests/unit/cfg.test.js : vert, clé PLASMA_RATE === 2 assertée.
- Régression : node --test complet vert (aucun autre compte modifié).

## Pièces jointes
- game/src/core/cfg.js
- game/tests/unit/cfg.test.js

## Journal
- 18/12/2026 14:53 · pilote · ticket créé

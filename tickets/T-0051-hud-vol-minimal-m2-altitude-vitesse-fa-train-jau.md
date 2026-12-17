---
id: T-0051
title: "HUD vol minimal M2 : altitude, vitesse, FA, train, jauge boost"
status: termine
type: integration
priority: 2
milestone: M1
labels: []
depends:
  - T-0049
files:
  - game/src/ui/hud.js
  - game/tests/unit/hud.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:28:56Z
updated: 2026-12-17T20:42:50Z
---

## Contexte
Jalon M2 « ATH minimal ». Le HUD minimal M1 affiche « image ${state.frame } » ; M2 ajoute les champs de vol alimentés UNIQUEMENT par le domaine vol (spec §0.3/§9.2) : altitude (m/mer), vitesse |v| (m/s), FA ON/OFF, train sorti/rentré, jauge de boost (boostRemaining/boostDuration). Skill utile : architecture-jeu, ia-navigation.

## Contrats
fillHud(state, env) — met à jour un conteneur DOM existant (pas de nouvelle création de nœuds par frame) : lignes « ALT ${alt} m », « VIT ${v} m/s », « FA ${on|off} », « TRAIN ${down|up} », « BOOST ${pct}% » ; alt Infinity → « ALT ∞ » ; v arrondi à 1 décimale ; pct = round(100 × boostRemaining/boostDuration). Signature : /** @param {ShipState} state @param {FlightEnv} env @returns {void} */ export function fillHud(state, env).

## Comportement attendu
1. state {altitude via env.altitude 500.4, velocity |v| 80.06, flightAssist true, gearDown true, boostRemaining 2.5, boostDuration 5} → « ALT 500.4 m », « VIT 80.1 m/s », « FA ON », « TRAIN DOWN », « BOOST 50% ».
2. env.altitude Infinity → « ALT ∞ » ; flightAssist false → « FA OFF » ; gearDown false → « TRAIN UP ».
3. boostRemaining 0 → « BOOST 0% » ; boostDepleted true → jauge à 0 (pas de valeur négative).
4. Cas limite : NaN dans velocity → « VIT 0.0 m/s » (borné) ; env null → lignes conservées sans exception.
5. Aucune allocation par frame : nœuds créés une fois (init), texte mis à jour in-place (textContent).

## Contraintes
- Deux fichiers : game/src/ui/hud.js + game/tests/unit/hud.test.js (stub DOM minimal node, pas de jsdom).
- Champs alimentés uniquement par state/env du domaine vol (aucune donnée monde/combat).
- HUD ≤ 6 lignes de texte (minimal) ; pas de canvas ni de WebGL.
- Fichier ≤ 300 lignes.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] hud.test.js vert : points 1-4 chiffrés.
- [ ] Aucun nœud DOM créé après init (comptage dans le test).
- [ ] Capture scenario optionnelle : non requise (HUD DOM lisible dans les captures existantes).

## Tests attendus
- formatage : ALT/VIT/FA/TRAIN/BOOST avec les valeurs 1 (500.4 / 80.1 / ON / DOWN / 50%).
- Infinity → ∞ ; OFF/UP ; boost 0 → 0%.
- NaN velocity → 0.0 ; env null → pas d'exception.
- init une seule fois (comptage nœuds).

## Pièces jointes
- game/src/ui/hud.js

## Journal
- 17/12/2026 21:28 · pilote · ticket créé
- 17/12/2026 21:41 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:42 · ouvrier · rapport : Implémentation du HUD de vol minimal M2 dans game/src/ui/hud.js : nouvelle fonction exportée fillHud(state, env) qui crée 5 lignes DOM une seule fois à l'init (div#hud sinon body) puis met à jour le texte en place (textContent) sans allocation par frame. Lignes : « ALT x m » (Infinity → « ALT ∞ »), « VIT x.x m/s » (NaN non fini borné à 0.0), « FA ON/OFF », « TRAIN DOWN/UP », « BOOST p% » (round(100×boostRemaining/Cfg.Ship.BOOST_DURATION), boostDepleted → 0, borné à [0,100]) ; env null → lignes conservées sans exception. La classe Hud existante (compteur d'images M1, utilisée par main
- 17/12/2026 21:42 · usine · statut en_cours → verification
- 17/12/2026 21:42 · usine · statut verification → revue
- 17/12/2026 21:42 · usine · statut revue → termine : fusionné (T-0051#1)

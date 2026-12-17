---
id: T-0019
title: "FlightSim 3/3 : updateTranslation (poussée, assistance, limiteurs) + tests"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0018
files:
  - game/src/sim/flight_sim.js
  - game/tests/unit/flight_sim.test.js
parent: null
thinking: high
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:29:30Z
updated: 2026-12-17T15:45:02Z
---

## Contexte
Jalon M1, dernier tiers du stub posé par T-0003 (ticket J1-07 de la référence) : updateTranslation, étapes d→i. Spécification : docs/reference/trois-planetes/specs/S2-vol-physique.md § 5 (poussée locale, assistance) et § 6 (freinage intelligent, traînée, limiteurs, V-06). Poussée locale (S2 § 3) : ax = −strafe × thrustLateral, ay = lift × thrustVertical, az = thrust × thrustMain, tournée par le quaternion du vaisseau. Critère de sortie M1 : vol à 350 m/s sans saut de position (pas par pas : |Δposition| = |v| × dt). Skill utile : three-js, tests-node.

## Contrats
Stub existant (T-0003, JSDoc complet) : static updateTranslation(state:ShipState,controls:ShipControls,params:FlightParams,env:FlightEnv,boosting:boolean,dt:number)→void — étapes d→i : poussée locale (ax = −strafe × thrustLateral, ay = lift × thrustVertical, az = thrust × thrustMain) ; assistance dans l'air (suppression de la dérive latérale, ASSIST_RESPONSE) ; redirection dans le vide (SPACE_STEER_RATE) ; freinage intelligent (BRAKE_ACCEL) ; traînée (dragAtmo × densité, dragSpace) ; limiteurs : vitesse ≤ maxSpeed(params, densité, boosting), friction progressive au-delà de Cfg.Ship.MAX_SPEED_ATMO (ATMO_BRAKE), garde de sécurité Cfg.Ship.SAFETY_MAX_SPEED 1500 ; gravité env.gravity ; position += velocity × dt.
FlightEnv : planet (Ids.Planet | null), gravity (Vector3 monde, écrit sur place), airDensity 0..1, altitude.

## Comportement attendu
1. Poussée : accélération locale (−strafe×thrustLateral, lift×thrustVertical, thrust×thrustMain) multipliée par boosting ? boostMultiplier : 1, tournée par state.quaternion vers le monde ; ex. poussée avant 1 s dans le vide : |v| += thrustMain (60 m/s par seconde).
2. Air (densité > 0) : assistance — suppression progressive de la composante latérale de la vitesse (ASSIST_RESPONSE, ~0,6 s) ; vide : redirection slowly de la vitesse vers le nez (SPACE_STEER_RATE).
3. Freinage intelligent (S maintenu et vitesse > seuil) : décélération BRAKE_ACCEL vers l'opposé de la vitesse.
4. Traînée : accélération −v × dragAtmo × densité (air) ou −v × dragSpace (vide) ; au-delà de MAX_SPEED_ATMO 80 en air plein, friction progressive (ATMO_BRAKE) ramenant vers 80.
5. Limiteurs : |v| ≤ maxSpeed(params, densité, boosting) en régime stationnaire ; garde absolue |v| ≤ SAFETY_MAX_SPEED 1500.
6. Gravité : velocity += env.gravity × dt (Terra g0 9 m/s² à la surface) ; position += velocity × dt (aucun saut : pas par pas, |Δposition| = |v| × dt ± 1e-9).
7. Cas limites : dt = 0 → rien ; env.planet null → pas de gravité (l'espace) ; densité 0 → pas de traînée atmosphérique ni d'assistance.

## Contraintes
- Ne change AUCUNE signature ; ne touche pas les autres méthodes (T-0016, T-0018).
- sim/ : aucune DOM, aucune scène ; aucune allocation par pas (temporaires de module).
- Valeurs via params/Cfg, jamais en dur.
- Après ce ticket, flight_sim.js est complet : plus aucun « non implémenté » dans le fichier.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] flight_sim.test.js vert : poussée 1 s dans le vide ≈ 60 m/s ; vitesse plafonnée à 80 en air plein ; garde 1500 ; gravité 9 m/s² après 1 s sans poussée ; |Δposition| = |v| × dt à 350 m/s (pas de saut).

## Tests attendus
- flight_sim.test.js : vide (densité 0), thrust 1 pendant 1 s → |velocity| ≈ 60 ± 1.
- flight_sim.test.js : air plein (densité 1), thrust 1 longtemps → |v| ≤ 80 + 1 (plafond atmosphérique) et converge vers 80.
- flight_sim.test.js : gravité env.gravity = (0,−9,0), aucune commande, 1 s → vy ≈ −9 ± 0,5.
- flight_sim.test.js : vitesse forcée à 2000 → après un pas |v| ≤ 1500 (garde SAFETY_MAX_SPEED).
- flight_sim.test.js : à 350 m/s constant, 60 pas de 1/60 s → chaque |Δposition| = 350/60 ± 1e-6 (aucun saut).
- flight_sim.test.js : frein (S) tenu à 100 m/s dans le vide → décélération vers 0 (BRAKE_ACCEL) ; dt = 0 → état inchangé.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/sim/flight_sim.js
- docs/reference/trois-planetes/specs/S2-vol-physique.md § 5 et § 6
- game/src/core/types/flight_env.js

## Journal
- 17/12/2026 16:29 · pilote · ticket créé
- 17/12/2026 16:41 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:43 · ouvrier · rapport : Implémentation de FlightSim.updateTranslation (étapes d → i de S2 § 3.4) dans game/src/sim/flight_sim.js : poussée locale (ax/ay/az, reverseFactor, boostMultiplier sur az), assistance dans l'air (annulation de dérive à ASSIST_RESPONSE + compensation de gravité sur les axes sans commande), redirection vers le nez dans le vide (SPACE_STEER_RATE), freinage intelligent (BRAKE_ACCEL, bonus retro RETRO_BRAKE_BONUS, jamais de marche arrière), traînée (lerp dragSpace/dragAtmo × densité + géante gazeuse), frottement progressif au-delà de maxSpeed en air (ATMO_BRAKE), garde SAFETY_MAX_SPEED da
- 17/12/2026 16:43 · usine · statut en_cours → verification
- 17/12/2026 16:43 · usine · statut verification → revue
- 17/12/2026 16:45 · usine · statut revue → termine : fusionné (T-0019#1)

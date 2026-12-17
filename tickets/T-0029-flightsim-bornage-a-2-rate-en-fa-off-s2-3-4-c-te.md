---
id: T-0029
title: "FlightSim : bornage ω à ±2×rate en FA OFF (S2 § 3.4 c) + test corrigé"
status: termine
type: correctif
priority: 2
milestone: M1
labels: []
depends:
  - T-0018
  - T-0019
files:
  - game/src/sim/flight_sim.js
  - game/tests/unit/flight_sim.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:41:56Z
updated: 2026-12-17T15:48:16Z
---

## Contexte
Jalon M1, dette de relecture du ticket T-0018 (accepté). Écart de spec documenté par l'ouvrier : le bornage « ω à ±2 × rate » du FA OFF (docs/reference/trois-planetes/specs/S2-vol-physique.md § 3.4 c) n'est pas implémenté, car le test du ticket (« pitch = 1 pendant 1 s → ω.x diminue de pitchAccel × 1 = 4 ») était incompatible : PITCH_ACCEL 4 (cfg.js:406) > 2 × PITCH_RATE 3,6 (cfg.js:402). ARBITRAGE DU PILOTE : la spec l'emporte (conception approuvée par l'humain) — le bornage EST implémenté et le test du ticket T-0018 était erroné, il est corrigé ici. Séquentiel : T-0019 touche les mêmes fichiers (en cours). Skills utiles : three-js, tests-node.

## Contrats
Fichiers fusionnés (T-0018, puis T-0019) : game/src/sim/flight_sim.js — static updateRotation(state,controls,params,dt) : FA ON → fondu vers (−pitch×pitchRate, −yaw×yawRate, +roll×rollRate) ; FA OFF → accumulation ω.x −= pitch×pitchAccel×dt, ω.y −= yaw×yawAccel×dt, ω.z += roll×rollAccel×dt. game/tests/unit/flight_sim.test.js — tests node --test existants.
Spec S2 § 3.4 c : en FA OFF, après accumulation, borner chaque composante de ω à ±2 × le rate correspondant (params.pitchRate, params.yawRate, params.rollRate). Valeurs par défaut FlightParams : PITCH_RATE 1,8 → borne 3,6 ; PITCH_ACCEL 4.

## Comportement attendu
1. updateRotation FA OFF : après l'accumulation, borner ω.x à ±2×params.pitchRate, ω.y à ±2×params.yawRate, ω.z à ±2×params.rollRate (bornage DUR, à la fin du pas).
2. FA ON : inchangé (la cible est déjà ±rate, sous la borne).
3. Corriger le test de T-0018 « pitch = 1 pendant 1 s → ω.x diminue de pitchAccel × 1 » : avec le bornage, ω.x = −min(pitchAccel × 1, 2×pitchRate) = −3,6 (la borne s'applique avant 1 s : 3,6 / 4 = 0,9 s). Le test vérifie ω.x ≈ −3,6 ± 1e-6 et jamais au-delà de −2×pitchRate.
4. Ajouter un test de bornage longue durée : pitch = 1 pendant 3 s en FA OFF → |ω.x| = 2×pitchRate exactement (la borne tient).
5. Style : saut de ligne final dans flight_sim.test.js (réserve de relecture).
6. Cas limites : dt = 0 → rien ; commandes à 0 → ω converge vers 0 (comportement existant conservé).

## Contraintes
- Signatures publiques inchangées.
- Ne pas toucher updateTranslation (T-0019) ni les autres méthodes.
- Valeurs via params (FlightParams), jamais en dur.
- Fichier ≤ 300 lignes.
- Séquentiel après T-0019 (mêmes fichiers).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] flight_sim.test.js vert : le test FA OFF corrigé attend −2×pitchRate (borne), pas −pitchAccel ; test de bornage longue durée ; les tests T-0016/T-0018/T-0019 existants restent verts.
- [ ] Aucun ω en FA OFF ne dépasse ±2×rate sur 10 000 pas.

## Tests attendus
- flight_sim.test.js : FA OFF, pitch = 1, 60 pas de 1/60 s → ω.x ≈ −3,6 (= −2×pitchRate) ± 1e-6, jamais < −3,6.
- flight_sim.test.js : FA OFF, pitch = 1 pendant 3 s → |ω.x| = 2×pitchRate exactement.
- flight_sim.test.js : FA ON inchangé (cible ±rate) ; dt = 0 → état inchangé ; 10 000 pas avec commandes variées → |quaternion| − 1 ≤ 1e-9 et |ω| borné par 2×rate maximal.

## Pièces jointes
- docs/reference/trois-planetes/specs/S2-vol-physique.md § 3.4 c
- game/src/core/cfg.js lignes 402 et 406 (PITCH_RATE, PITCH_ACCEL)
- rapport de relecture T-0018

## Journal
- 17/12/2026 16:41 · pilote · ticket créé
- 17/12/2026 16:45 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:47 · ouvrier · rapport : Bornage dur de ω en FA OFF implémenté dans FlightSim.updateRotation (S2 § 3.4 c) : après l'accumulation, chaque composante est bornée à ±2 × le rate correspondant via params.pitchRate/yawRate/rollRate (MathSim.clampRange), FA ON inchangé. Test T-0018 corrigé : pitch = 1 pendant 1 s → ω.x ≈ −3,6 (= −2×pitchRate) ± 1e-6 avec vérification pas à pas que ω.x ne descend jamais sous −3,6. Ajout d'un test de bornage longue durée (3 s → |ω.x| = 2×pitchRate exactement) et du test 10 000 pas (passé en FA OFF pour prouver le critère « aucun ω en FA OFF ne dépasse ±2×rate ») avec assertions de bo
- 17/12/2026 16:47 · usine · statut en_cours → verification
- 17/12/2026 16:47 · usine · statut verification → revue
- 17/12/2026 16:48 · usine · statut revue → termine : fusionné (T-0029#1)

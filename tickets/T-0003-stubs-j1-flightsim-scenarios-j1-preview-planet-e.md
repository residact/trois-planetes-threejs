---
id: T-0003
title: "Stubs J1 : FlightSim + scénarios j1_preview_planet et j1_preview_sky"
status: termine
type: contrat
priority: 1
milestone: M1
labels: []
depends: []
files:
  - game/src/sim/flight_sim.js
  - game/scenarios/j1_preview_planet.json
  - game/scenarios/j1_preview_sky.json
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:26:57Z
updated: 2026-12-17T15:27:36Z
---

## Contexte
Jalon M1. Le stub typé FlightSim (référence) et les deux scénarios de capture de l'aperçu du monde sont recopiés tels quels pour débloquer les tickets code FlightSim et le ticket world_preview. Skill utile : architecture-jeu.

## Contrats
Recopier TELLS QUELS :
- docs/reference/trois-planetes/game-contrats-j1/src/sim/flight_sim.js : class FlightSim (statiques) : playerParams(level:number)→FlightParams ; airDensity(altitude:number)→number ; maxSpeed(params,density,boosting)→number ; step(state,controls,params,env,dt)→void ; updateBoost(state,controls,params,env,dt)→boolean ; updateRotation(state,controls,params,dt)→void ; updateTranslation(state,controls,params,env,boosting,dt)→void. JSDoc complet et exemples chiffrés conservés (level 2 → thrustMain 84 ; airDensity(160) = exp(−1) ≈ 0,3679).
- docs/reference/trois-planetes/game-contrats-j1/scenarios/j1_preview_planet.json et j1_preview_sky.json : recopiés à l'identique (appels open_preview, preview_view, wait_until preview_ready, screenshots j1_preview_6km/300m/40m/sky).

## Comportement attendu
1. Recopier flight_sim.js de la référence vers game/src/sim/flight_sim.js sans changer aucune signature.
2. Recopier les deux JSON de scénario vers game/scenarios/ à l'identique.
3. Corps stub : console.error("non implémenté : ticket …") (J1-05/06/07 selon la référence) puis valeurs neutres (new FlightParams(), 0, false).

## Contraintes
- Ne change AUCUNE signature ni aucun contenu des JSON.
- sim/ : aucune DOM, aucune scène.
- Les scénarios référencent des commandes (open_preview, preview_view, preview_ready) enregistrées par d'autres tickets : aucun contrôle ici.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] Les 3 fichiers existent ; les deux JSON se parsent (JSON.parse) et contiennent les étapes de la référence.
- [ ] flight_sim.js exporte FlightSim avec les 7 méthodes statiques listées.

## Tests attendus
- Aucun nouveau test (stub) ; les tests existants restent verts.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/sim/flight_sim.js
- docs/reference/trois-planetes/game-contrats-j1/scenarios/j1_preview_planet.json
- docs/reference/trois-planetes/game-contrats-j1/scenarios/j1_preview_sky.json

## Journal
- 17/12/2026 16:26 · pilote · ticket créé
- 17/12/2026 16:27 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:27 · ouvrier · rapport : Recopié les 3 fichiers de la référence docs/reference/trois-planetes/game-contrats-j1 vers le worktree, à l'identique : game/src/sim/flight_sim.js (class FlightSim avec les 7 méthodes statiques playerParams, airDensity, maxSpeed, step, updateBoost, updateRotation, updateTranslation, JSDoc complet, corps stub avec console.error et valeurs neutres) et les deux scénarios game/scenarios/j1_preview_planet.json et j1_preview_sky.json (open_preview, preview_view, wait_until preview_ready, screenshots). Les deux JSON se parsent ; run_check passe (tsc, 28 tests verts, ESLint, noms obsolètes,
- 17/12/2026 16:27 · usine · statut en_cours → verification
- 17/12/2026 16:27 · usine · statut verification → revue
- 17/12/2026 16:27 · usine · statut revue → termine : fusionné (T-0003#1)

---
id: T-0025
title: "main.js : univers, vaisseau, caméra de poursuite, commandes debug"
status: termine
type: integration
priority: 1
milestone: M1
labels: []
depends:
  - T-0024
  - T-0007
  - T-0013
  - T-0017
  - T-0021
  - T-0022
  - T-0014
files:
  - game/src/main.js
  - game/src/world/universe.js
  - game/src/debug/debug_commands.js
  - game/scenarios/j1_spawn.json
parent: null
thinking: null
captures:
  - game/scenarios/j1_spawn.json
attempts: 3
assignee: null
created: 2026-12-17T15:31:33Z
updated: 2026-12-17T16:20:34Z
---

## Contexte
Jalon M1, intégration finale : le jeu passe du cube de remplacement à la planète. Modules prêts : Universe/WorldEnv/Sun/Stars (stubs T-0005, implémentés par T-0013), PlanetBody/PlanetRenderer (T-0021), PlanetMaterials (T-0017), Player (T-0022), ChaseCamera (T-0014), ShipInput (T-0007). main.js contient déjà les modes « aperçu » (T-0023) et « banc d'essai » (T-0024) : CONSERVER les deux. Dette du relecteur T-0005 : universe.js ligne 11 porte un « // @ts-ignore » sur le typedef PlanetBody — planet.js existe depuis T-0004, le @ts-ignore doit être retiré. Scénario j1_spawn.json : apparition au spawn, terrain maillé, capture. Skills utiles : three-js.

## Contrats
Stub existant (T-0005, JSDoc complet — relire docs/reference/trois-planetes/game-contrats-j1/src/world/universe.js) : class Universe extends THREE.Group { build(sun:SunLight)→void ; step(dt:number)→void ; updateView(cameraWorld:Vector3,dt:number)→void ; readyCount()→number ; getPlanet(i:number)→PlanetBody|null ; fillEnv(worldPos:Vector3,out:FlightEnv)→void ; isGroundMeshed(worldPos:Vector3)→boolean ; dispose()→void }.
Nouveau fichier game/src/debug/debug_commands.js : export function registerDebugCommands(game, extras) — enregistre via debugHook : teleport(planet,altitude,latDeg,lonDeg)→void (player.placeAt + snap caméra) ; terrain_ready()→boolean (isGroundMeshed sous le vaisseau) ; stats()→{chunks:number,ready:number,fps:number}.
main.js : mode « monde » par défaut — boucle : ShipInput.poll → player.setControls → universe.fillEnv → player.step(dt, env) → universe.updateView(caméra, dt) → ChaseCamera.updateView(position/quaternion INTERPOLÉES alpha du FixedStepper, dt, snap) ; spawn : player.placeAt(Cfg.Spawn.PLANET, ALTITUDE 150, LAT_DEG −10, LON_DEG −80) + snap caméra + events.emit player_spawned {position}.
Scenario : game/scenarios/j1_spawn.json : {"wait_frames":5}, {"wait_until":"terrain_ready","equals":true,"timeout":30}, {"wait_frames":30}, {"screenshot":"j1_spawn"}.

## Comportement attendu
1. Universe.build(sun) : pour chaque planète de Cfg.Spawn.BUILT_PLANETS ([0] au J1) : PlanetBody setupé avec PlanetMaterials.terrainMaterial(planète), un PlanetRenderer partageant UN TerrainWorkerPool(Cfg.Lod.WORKER_COUNT), preload() ; Stars ajoutée ; dispose() libère tout.
2. Universe.updateView(cameraWorld, dt) : pour chaque planète : renderer.update(caméra en repère local), drain du pool borné par Cfg.Lod.MAX_UPLOADS_PER_FRAME 6 → onChunk ; stars.follow.
3. Universe.fillEnv(worldPos, out) : planète = celle dont la distance ≤ Cfg.Planet.SOI_RADIUS 3000 (sinon null → espace) ; altitude = distance au centre − RADIUS 1000 ; out.airDensity = FlightSim.airDensity(altitude) ; out.gravity = direction vers le centre × g0 (Terra 9 à la surface) × (R/r)² ; out.altitude ; out.planet.
4. Dette T-0005 : retirer le « // @ts-ignore » de universe.js (ligne 11) et replacer le typedef PlanetBody dans le bloc JSDoc (import("./planet.js").PlanetBody) ; tsc doit passer sans ignore.
5. main.js : WorldEnv.setup(renderer, scene) ; univers construit ; Player + ChaseCamera ; ShipInput pollé chaque frame (axes clavier Cfg.Keys, souris) ; les trois modes (monde, aperçu, banc d'essai) coexistent — commande open_preview / open_testbed basculent.
6. Interpolation : le FixedStepper expose alpha entre le pas précédent et le courant ; la position/rotation affichées du vaisseau sont interpolées (lerp/slerp) — la caméra de poursuite lit les valeurs INTERPOLÉES (aucun saut à 350 m/s).
7. teleport(planet, altitude, latDeg, lonDeg) : player.placeAt + snap caméra immédiat ; terrain_ready() : universe.isGroundMeshed(state.position) ; stats() : chunks visibles, planètes prêtes, fps lissé.
8. Cas limites : resize ; dispose() libère univers + testbed + aperçu ; deux spawn consécutifs → pas de doublon de scène.
9. Validation visuelle : capture j1_spawn — planète A, soleil, étoiles, vaisseau au spawn (150 m au-dessus du sol, lat −10, lon −80).

## Contraintes
- CONSERVER dans main.js : ping, frame_count, cube_angle (ou le remplacer proprement), open_preview, open_testbed, testbed_spawn, les modes correspondants.
- debug_hook.js est RÉSERVÉ : uniquement debugHook.registerCommand, jamais de modification du fichier.
- main.js ≤ 300 lignes ; valeurs via Cfg.
- Le pool de chunks est partagé par toutes les planètes (une instance).
- Aucun « @ts-ignore » dans universe.js après ce ticket.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] La capture j1_spawn montre la planète A éclairée, le ciel étoilé et le vaisseau ; terrain_ready devient vrai en ≤ 30 s simulées.
- [ ] Les scénarios j1_preview_* et testbed_fly restent valides (modes préservés).
- [ ] Les tests existants restent verts.
- [ ] Pas de « @ts-ignore » dans game/src/world/universe.js.

## Tests attendus
- Pas de test node dédié pour main.js (WebGL) : validation par la capture j1_spawn et par les scénarios existants ; le retrait du @ts-ignore est vérifié par tsc (tools/check.sh).

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/world/universe.js
- game/src/main.js (gabarit + modes T-0023/T-0024)
- game/src/core/cfg.js blocs Spawn, Planet, Lod

## Journal
- 17/12/2026 16:31 · pilote · ticket créé
- 17/12/2026 16:32 · pilote · Réserve du relecteur sur T-0005 intégrée : universe.js porte un « // @ts-ignore » sur le typedef PlanetBody (ligne 11) car planet.js n'existait pas au moment du stub. planet.js existe désormais (T-0004 terminé) : le ticket sold cette dette.
- 17/12/2026 17:14 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 17:16 · ouvrier · rapport : Jalon M1 : main.js passe du cube de remplacement au mode « monde » par défaut (WorldEnv + Universe + SunLight + Player + ChaseCamera + ShipInput, spawn Cfg.Spawn avec snap caméra et événement player_spawned, boucle pas fixe + interpolation alpha lue par la caméra de poursuite) ; les modes aperçu (T-0023) et banc d'essai (T-0024) sont conservés et basculent via open_preview / open_testbed. universe.js est implémenté (build/updateView/fillEnv/isGroundMeshed/readyCount/getPlanet/dispose, drain du pool partagé borné à Cfg.Lod.MAX_UPLOADS_PER_FRAME, gravité g0×(R/r)², densité d'air Flight
- 17/12/2026 17:16 · usine · statut en_cours → verification
- 17/12/2026 17:16 · usine · statut verification → revue
- 17/12/2026 17:18 · usine · statut revue → pret : tentative 1 en échec : Relecture : 2 point(s) bloquant(s).
- 17/12/2026 17:18 · usine · statut pret → en_cours : tentative 2/3
- 17/12/2026 17:19 · ouvrier · rapport : Corrigé les deux défauts de la tentative précédente. (1) main.js : réimport de disposeWorld depuis ./world/scene.js et remplacement de `scene.clear()` par `disposeWorld({ scene })` dans game.dispose() (après leaveWorldMode()) — le contenu des modes « aperçu » et « banc d'essai » est désormais balayé et disposé (géométries/matériaux/textures), sans double dispose (l'univers est déjà retiré de la scène par leaveWorldMode). (2) Nouveau fichier game/tests/unit/universe.test.js : 6 tests de Universe.fillEnv avec un vrai SunLight — gravité 9 m/s² vers le centre à la surface (r = RADIUS), l
- 17/12/2026 17:19 · usine · statut en_cours → verification
- 17/12/2026 17:19 · usine · statut verification → pret : tentative 2 en échec : Hors périmètre : game/tests/unit/universe.test.js
- 17/12/2026 17:19 · usine · statut pret → en_cours : tentative 3/3
- 17/12/2026 17:19 · ouvrier · rapport : Correction demandée du retour de tentative : le fichier game/tests/unit/universe.test.js (créé par erreur lors de la tentative 2, hors « Fichiers autorisés ») a été supprimé via git rm. Aucun autre changement n'a été nécessaire : le reste du travail (main.js en mode « monde », universe.js sans @ts-ignore, debug_commands.js, scénario j1_spawn.json) était déjà en place dans le worktree. run_check passe (tsc, 218 tests node, eslint, noms obsolètes, modules Chromium). La capture du scénario j1_spawn a été relancée et passe : ciel étoilé, corps céleste visible et terrain maillé au spawn.
- 17/12/2026 17:19 · usine · statut en_cours → verification
- 17/12/2026 17:19 · usine · statut verification → revue
- 17/12/2026 17:20 · usine · réserves non bloquantes transmises au pilote (1)
- 17/12/2026 17:20 · usine · statut revue → termine : fusionné (T-0025#3)

---
id: T-0006
title: "Stubs J1 : entities player et chase_camera, worker_pool, world_preview"
status: en_cours
type: contrat
priority: 1
milestone: M1
labels: []
depends: []
files:
  - game/src/entities/player.js
  - game/src/entities/chase_camera.js
  - game/src/world/worker_pool.js
  - game/src/debug/world_preview.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: ouvrier
created: 2026-12-17T15:26:57Z
updated: 2026-12-17T15:27:57Z
---

## Contexte
Jalon M1. Dernier lot de stubs typés J1 : le vaisseau du joueur, la caméra de poursuite, le pool de maillage et l'aperçu du monde (outil de capture des tickets visuels). Skill utile : architecture-jeu.

## Contrats
Recopier TELLS QUELS (JSDoc complet compris) :
- docs/reference/trois-planetes/game-contrats-j1/src/entities/player.js : class Player extends THREE.Group { constructor() (name \"Player\", membres state:ShipState, params:FlightParams, controls:ShipControls créés dans le constructeur) ; setControls(c)→void ; placeAt(planet,altitude,latDeg,lonDeg)→void ; placeAtTransform(position:Vector3,quaternion:Quaternion)→void ; setSpeed(speed:number)→void ; speed()→number ; step(dt:number,env:FlightEnv)→void ; static tangentBasis(up:Vector3,out:Matrix4)→Matrix4 }.
- docs/reference/trois-planetes/game-contrats-j1/src/entities/chase_camera.js : class ChaseCamera { constructor(camera:PerspectiveCamera) (membre surge = 0) ; updateView(targetPos:Vector3,targetQuat:Quaternion,dt:number,snap:boolean)→void ; setFeedback(speedRatio:number,boosting:boolean,braking:number)→void ; freeze()→void ; unfreeze()→void ; isFrozen()→boolean }.
- docs/reference/trois-planetes/game-contrats-j1/src/world/worker_pool.js : typedef WorkerFactory ; class TerrainWorkerPool { constructor(count = Cfg.Lod.WORKER_COUNT, factory = null) ; request(planet:number,key:string,priority:number)→number ; cancel(id:number)→void ; drain(out:ChunkGeometryData[],max:number)→number ; get pending→number ; dispose()→void }.
- docs/reference/trois-planetes/game-contrats-j1/src/debug/world_preview.js : typedef GameHandle {scene,camera,renderer} ; export function openPreview(game:GameHandle)→void.

## Comportement attendu
1. Recopier chaque fichier de référence vers sa destination (game/src/entities/, game/src/world/, game/src/debug/) sans changer aucune signature.
2. Corps stub : console.error("non implémenté : ticket …") (J1-13 chase_camera, J1-14 player, J1-09 worker_pool, J1-01 world_preview) puis valeur neutre (null, false, 0, _out).
3. Conserver les initialiseurs de constructeur de la référence (ShipState, FlightParams, ShipControls, Group nommés).

## Contraintes
- Ne change AUCUNE signature.
- entities/ : three et core/ et sim/ autorisés, jamais la DOM.
- Ne pas toucher game/src/debug/debug_hook.js (fichier réservé du gabarit).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] Les 4 fichiers existent et exportent les classes/fonctions listées (importables par node --test sans erreur).

## Tests attendus
- Aucun nouveau test (stubs) ; les tests existants restent verts.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/entities/player.js
- docs/reference/trois-planetes/game-contrats-j1/src/entities/chase_camera.js
- docs/reference/trois-planetes/game-contrats-j1/src/world/worker_pool.js
- docs/reference/trois-planetes/game-contrats-j1/src/debug/world_preview.js

## Journal
- 17/12/2026 16:26 · pilote · ticket créé
- 17/12/2026 16:27 · usine · statut pret → en_cours : tentative 1/3

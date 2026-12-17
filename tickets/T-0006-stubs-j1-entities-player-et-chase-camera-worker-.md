---
id: T-0006
title: "Stubs J1 : entities player et chase_camera, worker_pool, world_preview"
status: termine
type: contrat
priority: 1
milestone: M1
labels: []
depends:
  - T-0004
files:
  - game/src/entities/player.js
  - game/src/entities/chase_camera.js
  - game/src/world/worker_pool.js
  - game/src/debug/world_preview.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:26:57Z
updated: 2026-12-17T15:33:05Z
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
- 17/12/2026 16:29 · ouvrier · rapport : Les 4 fichiers du ticket sont recopiés TELLS QUELS depuis docs/reference/trois-planetes/game-contrats-j1/ vers game/src/entities/player.js, game/src/entities/chase_camera.js, game/src/world/worker_pool.js et game/src/debug/world_preview.js (aucune signature changée ; initialiseurs Player conservés : name "Player", state:ShipState, params:FlightParams, controls:ShipControls ; corps stub = console.error("non implémenté : ticket …") puis valeur neutre). Les 4 modules sont importables par node sans erreur et le Player se construit correctement (vérifié par script jetable). run_check écho
- 17/12/2026 16:29 · usine · statut en_cours → bloque : bloqué par l'ouvrier : run_check impossible à faire passer dans ce worktree seul : game/src/world/worker_pool.js (recopié tel que le contrat du ticket l'exige) référence les typedefs de « ./chunk_mesh.js » en JSDoc, fichier non autorisé par ce ticket et absent du worktree → 3× « error TS2307: Cannot find module './chunk_mesh.js' ». Essayés : (1) copie verbatim des 4 fichiers seuls → CHECK ÉCHEC (tsc uniquement) ; (2) copie temporaire du stub chunk_mesh.js de la référence → CHECK OK complet, puis suppression pour ne laisser que les fichiers autorisés ; (3) contourneme
- 17/12/2026 16:31 · pilote · statut bloque → pret : Replanification : le blocage venait de ./chunk_mesh.js absent du worktree (typedef JSDoc de worker_pool.js). T-0004 est terminé et game/src/world/chunk_mesh.js existe désormais : la dépendance est ajoutée et le ticket repasse « pret » sans changer de contenu.
- 17/12/2026 16:32 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:32 · ouvrier · rapport : Copié les 4 fichiers de référence docs/reference/trois-planetes/game-contrats-j1/src/ vers leurs destinations (game/src/entities/player.js, game/src/entities/chase_camera.js, game/src/world/worker_pool.js, game/src/debug/world_preview.js) sans changer aucune signature. Les stubs contiennent déjà les console.error("non implémenté : ticket J1-14 / J1-13 / J1-09 / J1-01") et les valeurs neutres, ainsi que les initialiseurs de constructeur requis (ShipState, FlightParams, ShipControls, Group nommé "Player", surge = 0, défaut Cfg.Lod.WORKER_COUNT). Les tests existants (49) et tools/check.
- 17/12/2026 16:32 · usine · statut en_cours → verification
- 17/12/2026 16:32 · usine · statut verification → revue
- 17/12/2026 16:33 · usine · statut revue → termine : fusionné (T-0006#1)

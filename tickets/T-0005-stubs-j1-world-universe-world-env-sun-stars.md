---
id: T-0005
title: "Stubs J1 : world universe, world_env, sun, stars"
status: termine
type: contrat
priority: 1
milestone: M1
labels: []
depends: []
files:
  - game/src/world/universe.js
  - game/src/world/world_env.js
  - game/src/world/sun.js
  - game/src/world/stars.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:26:57Z
updated: 2026-12-17T15:32:29Z
---

## Contexte
Jalon M1. Stubs typés recopiés de la référence J1 (module d'intégration du monde, environnement de rendu, soleil, étoiles) pour débloquer les tickets code correspondants. Skill utile : architecture-jeu.

## Contrats
Recopier TELLS QUELS (JSDoc complet compris) :
- docs/reference/trois-planetes/game-contrats-j1/src/world/universe.js : class Universe extends THREE.Group { constructor() (name \"Universe\") ; build(sun:SunLight)→void ; step(dt)→void ; updateView(camPos:Vector3,time:number)→void ; readyCount()→number ; getPlanet(planet)→PlanetBody|null ; fillEnv(pos:Vector3,out:FlightEnv)→void ; isGroundMeshed(worldPos)→boolean }.
- docs/reference/trois-planetes/game-contrats-j1/src/world/world_env.js : class WorldEnv { setup(renderer:WebGLRenderer,scene:Scene)→void }.
- docs/reference/trois-planetes/game-contrats-j1/src/world/sun.js : class SunLight extends THREE.DirectionalLight { constructor() super(0xffffff, Cfg.Sun.INTENSITY), name \"SunLight\", membres direction (Vector3) et phase (number) ; static directionForPhase(sunPhase:number)→Vector3 ; setPhase(value:number)→void }.
- docs/reference/trois-planetes/game-contrats-j1/src/world/stars.js : class Stars extends THREE.Points { constructor() (PointsMaterial size Cfg.StarField.POINT_SIZE, name \"Stars\") ; build(count:number,seedValue:number)→void ; starCount()→number ; follow(cameraPos:Vector3)→void ; setOpacity(opacity:number)→void }.

## Comportement attendu
1. Recopier chaque fichier de référence vers game/src/world/<même nom> sans changer aucune signature.
2. Corps stub : console.error("non implémenté : ticket …") (J1-12 pour world_env/sun/stars, J1-17 pour universe) puis valeur neutre (null, false, 0, new THREE.Vector3(0,1,0)).
3. Conserver les noms de classes « SunLight » et « Universe » et les noms de groupes (évite la confusion avec les blocs Cfg.Sun / Cfg.Planet).

## Contraintes
- Ne change AUCUNE signature.
- Pas d'import de DOM ; universe.js n'importe que JSDoc les types (planet, sun) pour l'instant.
- Commentaires en français ; guillemets doubles.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] Les 4 fichiers existent et exportent les classes listées (importables par node --test sans erreur).

## Tests attendus
- Aucun nouveau test (stubs) ; les tests existants restent verts.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/world/universe.js
- docs/reference/trois-planetes/game-contrats-j1/src/world/world_env.js
- docs/reference/trois-planetes/game-contrats-j1/src/world/sun.js
- docs/reference/trois-planetes/game-contrats-j1/src/world/stars.js

## Journal
- 17/12/2026 16:26 · pilote · ticket créé
- 17/12/2026 16:27 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:28 · ouvrier · rapport : Copié les 4 stubs de contrat J1 de la référence (docs/reference/trois-planetes/game-contrats-j1/src/world/) vers game/src/world/ : universe.js, world_env.js, sun.js, stars.js — signatures, JSDoc et corps stub (console.error "non implémenté : ticket J1-17 / J1-12" + valeurs neutres) inchangés. run_check passe (tsc, 28 tests node, ESLint, noms obsolètes, modules chromium).
- 17/12/2026 16:28 · usine · statut en_cours → verification
- 17/12/2026 16:28 · usine · statut verification → revue
- 17/12/2026 16:29 · usine · réserves non bloquantes transmises au pilote (1)
- 17/12/2026 16:29 · usine · statut revue → termine : fusionné (T-0005#1)
- 17/12/2026 16:32 · pilote · Réserve du relecteur (@ts-ignore ligne 11, typedef PlanetBody) acceptée comme dette : planet.js existe depuis T-0004 ; le retrait du @ts-ignore est intégré au ticket T-0025 (qui implémente universe.js), avec critère « pas de @ts-ignore » vérifié par tsc.

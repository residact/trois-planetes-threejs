---
id: T-0002
title: "Stubs J1 : sim MathSim, Noise, ReliefRawSim, Quadtree"
status: termine
type: contrat
priority: 1
milestone: M1
labels: []
depends: []
files:
  - game/src/sim/math_sim.js
  - game/src/sim/noise.js
  - game/src/sim/relief_raw_sim.js
  - game/src/sim/quadtree.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:26:57Z
updated: 2026-12-17T15:27:55Z
---

## Contexte
Jalon M1. Les stubs typés du lot J1 (référence docs/reference/trois-planetes/game-contrats-j1/src/sim/) sont posés par l'architecte ; ce ticket les recopie tels quels pour débloquer les tickets code (MathSim, Noise, ReliefRawSim, Quadtree). Skill utile : architecture-jeu. Couche sim/ : aucune DOM, aucune scène ; seuls les classes mathématiques de three (Vector3, Quaternion) sont importées.

## Contrats
Recopier TELLS QUELS (JSDoc complet, exemples chiffrés) :
- docs/reference/trois-planetes/game-contrats-j1/src/sim/math_sim.js : class MathSim (méthodes statiques) : clampRange(value,a,b)→number ; lerpUnclamped(a,b,t)→number ; smoothStep(edge0,edge1,x)→number ; approach(current,target,maxDelta)→number ; angleBetween(a:Vector3,b:Vector3)→number ; anyPerpendicular(v:Vector3,out:Vector3)→Vector3 ; rotateTowards(v,targetDir,maxAngle,out)→Vector3 ; integrateRotation(q:Quaternion,omegaLocal:Vector3,dt:number,out:Quaternion)→Quaternion.
- AJOUT (plan J1 ticket 2, absent de la référence, JSDoc complet à écrire) : /** RNG mulberry32 : même graine → même suite dans [0,1), graines différentes → suites différentes. @param {number} _seed @returns {() => number} */ static mulberry32(_seed).
- docs/reference/trois-planetes/game-contrats-j1/src/sim/noise.js : typedef Noise3D = (x:number,y:number,z:number)=>number ; export function createNoise3D(_seed:number):Noise3D.
- docs/reference/trois-planetes/game-contrats-j1/src/sim/relief_raw_sim.js : class ReliefRawSim (statiques) : heightAt(planet:number,dir:Vector3)→number ; continentNoise(planet)→Noise3D ; ridgeNoise(planet)→Noise3D ; normalAt(planet,dir,out)→Vector3 ; biomeAt(height,slope,latitude)→number ; biomeFractions(planet,samples,seedValue)→Float32Array(5).
- docs/reference/trois-planetes/game-contrats-j1/src/sim/quadtree.js : typedef ChunkKey = {face,depth,x,y} ; chunkId(key)→string ; chunkSize(depth,radius)→number ; faceUvToDir(face,u,v,out)→Vector3 ; chunkCenterDir(key,out)→Vector3 ; class PlanetQuadtree { constructor(radius:number) ; update(cameraLocal:Vector3)→boolean ; leaves(out:ChunkKey[])→void ; splitTo(depth:number)→void }.

## Comportement attendu
1. Recopier chaque fichier de référence vers game/src/sim/<même nom> sans changer aucune signature ni aucun commentaire.
2. Dans math_sim.js, ajouter la méthode statique mulberry32(seed) : corps stub console.error("non implémenté : ticket J1-02") ; return () => 0. JSDoc : renvoie une closure produisant des valeurs dans [0,1) ; mulberry32(1337)() !== mulberry32(4242)() ; même graine deux fois → même suite.
3. Corps des stubs : console.error("non implémenté : ticket …") (numéro du ticket code de la référence) puis valeur neutre (0, false, "", _out, new Float32Array(5), () => 0).
4. Vérifier les imports : sim/ n'importe que ../core/* et les classes mathématiques de three ; aucun DOM, aucun renderer.

## Contraintes
- Ne change AUCUNE signature ni aucun nom de la référence.
- sim/ : aucune DOM, aucune scène, aucun renderer (docs/architecture.md).
- Commentaires en français, une ligne par idée ; guillemets doubles ; 2 espaces.
- Ne modifie pas cfg.js, events.js ni les fichiers existants.

## Critères d'acceptation
- [ ] tools/check.sh passe (tsc --checkJs, ESLint, node --test).
- [ ] Les 4 fichiers existent et chacun exporte les symboles listés dans « contrats » (importables par node --test sans erreur).
- [ ] Aucune divergence de signature avec les fichiers de référence (hors JSDoc de mulberry32 ajouté).

## Tests attendus
- Aucun nouveau test (stubs) ; game/tests/unit/contrats.test.js, types.test.js et smoke.test.js restent verts.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/sim/math_sim.js
- docs/reference/trois-planetes/game-contrats-j1/src/sim/noise.js
- docs/reference/trois-planetes/game-contrats-j1/src/sim/relief_raw_sim.js
- docs/reference/trois-planetes/game-contrats-j1/src/sim/quadtree.js

## Journal
- 17/12/2026 16:26 · pilote · ticket créé
- 17/12/2026 16:27 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:27 · ouvrier · rapport : Copié les 4 fichiers de référence du lot J1 (math_sim.js, noise.js, relief_raw_sim.js, quadtree.js) vers game/src/sim/ sans aucune modification de signature ni de commentaire (diff vérifié : identiques à la référence). Ajouté dans math_sim.js la méthode statique mulberry32(_seed) demandée en AJOUT (JSDoc complet, stub console.error + return () => 0). Vérifié que les 4 modules s'importent sous node sans erreur et que run_check passe (tsc, ESLint, 28 tests existants verts, noms obsolètes, modules Chromium). Aucun nouveau test ajouté, conformément au ticket.
- 17/12/2026 16:27 · usine · statut en_cours → verification
- 17/12/2026 16:27 · usine · statut verification → revue
- 17/12/2026 16:27 · usine · statut revue → termine : fusionné (T-0002#1)

---
id: T-0033
title: "world_preview : planète A, soleil, étoiles, preview_view/preview_ready"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0006
  - T-0013
  - T-0017
  - T-0020
  - T-0021
  - T-0032
files:
  - game/src/debug/world_preview.js
  - game/src/main.js
parent: null
thinking: null
captures:
  - game/scenarios/j1_preview_planet.json
  - game/scenarios/j1_preview_sky.json
attempts: 1
assignee: null
created: 2026-12-17T16:04:37Z
updated: 2026-12-17T16:07:45Z
---

## Contexte
Jalon M1. REMAKE de T-0023 (abandonné) : sa branche usine était coupée sur une base périmée (avant les fusions T-0021/T-0032) et l'usine la réutilisait à chaque tentative — les captures échouaient sur des stubs J1-10. Ce ticket repart du HEAD actuel où planet.js, planet_renderer.js, chunk_view.js sont IMPLÉMENTÉS. Compléter le stub fusionné de game/src/debug/world_preview.js (T-0006) : l'aperçu du monde sert aux captures des tickets visuels. Pas de fichier de scène (D-12) : la commande « open_preview » remplace le contenu de la scène. Scénarios fusionnés : game/scenarios/j1_preview_planet.json (6 km / 300 m / 40 m, lat −10, lon −80) et j1_preview_sky.json (pitch +60). Critère de sortie M1 : captures sans trou dans le maillage. DIAGNOSTICS DES TENTATTEURS PRÉCÉDENTS (relire le journal de T-0023) : (a) des taches noires à 6 km venaient de la target de SunLight ; (b) le pool de chunks doit être un singleton paresseux au niveau du module (une instance partagée). Skills utiles : three-js.

## Contrats
Stub fusionné (T-0006, relire game/src/debug/world_preview.js) : typedef GameHandle {scene:Scene, camera:PerspectiveCamera, renderer:WebGLRenderer} ; export function openPreview(game:GameHandle)→void.
Commandes DebugHook à enregistrer : preview_view(altitude:number, latDeg:number, lonDeg:number, pitchDeg:number)→void ; preview_ready()→boolean. pitchDeg > 0 : la caméra regarde AU-DESSUS de l'horizon ; −90 : droit vers le sol.
Repère tangent (S1 § 5) : up = (cos lat × sin lon, sin lat, cos lat × cos lon) ; nord = projection de (0,1,0) sur le plan tangent, repli (0,0,−1) si |up.y| > 0,99 ; droite = nord × up ; base caméra = (droite, up, −nord) puis rotation de pitchDeg autour de droite. Caméra à centre + up × (RADIUS 1000 + max(relief, 0) + altitude), fov/near/far = Cfg.Render.
AJOUT AUTORISÉ (nouvel export) : export function updatePreview(cameraPos:Vector3, time:number)→void (mis à jour par image par main.js).
main.js : enregistrer « open_preview » appelant openPreview(game) ; appeler updatePreview(camera.position, temps écoulé) dans frame() quand l'aperçu est actif.
APIs du monde FUSIONNÉES à utiliser TELLES QUELS (relire les fichiers du dépôt, ils sont implémentés) : PlanetBody.setup/getTerrain/getOcean/isGroundMeshed ; PlanetRenderer (constructor(planet, pool, terrainMaterial, oceanMaterial=null), preload, get ready, update, onChunk, get visibleChunks, dispose) ; PlanetMaterials.terrainMaterial/setSunDirection ; SunLight.setPhase/directionForPhase ; Stars.build/follow/setOpacity ; TerrainWorkerPool.

## Comportement attendu
1. openPreview(game) : remplace le contenu de la scène (cube du gabarit retiré) par : SunLight (setPhase(Cfg.Base.START_SUN_PHASE)) — Attention : la target de la lumière ne doit pas apparaître comme tache noire dans les captures (diagnostic tentative 3 ; la rendre non rendue ou la gérer conformément à sun.js fusionné) ; PlanetBody 0 setupé avec PlanetMaterials.terrainMaterial(0) et un PlanetRenderer branché sur un pool TerrainWorkerPool SINGLETON paresseux au niveau du module (une instance partagée, diagnostic tentative 4), preload() ; Stars build(Cfg.StarField.COUNT, Cfg.StarField.SEED) ; PlanetMaterials.setSunDirection(sun.direction).
2. preview_view(altitude, latDeg, lonDeg, pitchDeg) : place la caméra selon le repère tangent ci-dessus (ReliefRawSim.heightAt pour le sol) ; fov/near/far depuis Cfg.Render ; les étoiles suivent la caméra chaque image. Vérification : pitch +60 → dot(look, up) > 0 (au-dessus de l'horizon).
3. preview_ready() : vrai quand les 96 feuilles de démarrage (Cfg.Lod.STARTUP_DEPTH 2) sont toutes maillées (PlanetRenderer.ready) — avec l'implémentation fusionnée de T-0021, ready doit devenir vrai après drainage du pool.
4. updatePreview(cameraPos, time) : PlanetRenderer.update(caméra en repère local), drain du pool borné par Cfg.Lod.MAX_UPLOADS_PER_FRAME → onChunk, stars.follow(cameraPos).
5. main.js : import openPreview/updatePreview ; registerDebugCommands enregistre « open_preview » ; frame() appelle updatePreview si l'aperçu est actif (drapeau de module). CONSERVER les commandes existantes (ping, frame_count, cube_angle).
6. Cas limites : openPreview deux fois → pas de doublon de scène (l'ancienne est disposée) ; preview_view avant preload → ready faux puis vrai.
7. Validation visuelle par les captures j1_preview_6km/300m/40m/sky : relief continu, biomes colorés, PAS de tache noire (target du soleil), pas de trou entre chunks, ciel étoilé, soleil éclairant.
8. SI un défaut est constaté dans un module du monde : NE PAS le corriger ici (périmètre verrouillé) — terminer le ticket et le consigner au journal.

## Contraintes
- PÉRIMÈTRE VERROUILLÉ : seuls game/src/debug/world_preview.js et game/src/main.js sont modifiables. Ne JAMAIS synchroniser/recopier des fichiers du monde depuis main (c'était le piège des tentatives précédentes) : la base de ce ticket contient déjà l'implémentation fusionnée de T-0021/T-0032.
- Ne change AUCUNE signature existante du stub (ajout d'export updatePreview autorisé).
- Ne touche pas game/src/debug/debug_hook.js (réservé) — seulement debugHook.registerCommand.
- main.js ≤ 300 lignes ; valeurs via Cfg.
- Pas de fichier de scène (D-12).
- Pool de chunks : singleton paresseux au niveau du module.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] git diff limité à game/src/debug/world_preview.js et game/src/main.js.
- [ ] Les captures j1_preview_planet (6 km, 300 m, 40 m) et j1_preview_sky se produisent sans trou visible dans le maillage ni tache noire, preview_ready devient vrai en ≤ 30 s simulées.
- [ ] La caméra de j1_preview_sky regarde au-dessus de l'horizon (pitch +60).

## Tests attendus
- Pas de test node dédié (WebGL requis) : validation par les captures des scénarios j1_preview_planet.json et j1_preview_sky.json ; les tests existants restent verts.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/debug/world_preview.js
- game/scenarios/j1_preview_planet.json
- game/scenarios/j1_preview_sky.json
- docs/reference/trois-planetes/specs/S1-monde-rendu.md § 5
- journal de T-0023 (diagnostics des tentatives)

## Journal
- 17/12/2026 17:04 · pilote · ticket créé
- 17/12/2026 17:04 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 17:06 · ouvrier · rapport : Complété le stub world_preview.js (T-0033) : openPreview remplace le contenu de la scène (disposeWorld du gabarit au premier appel) par SunLight (phase Cfg.Base.START_SUN_PHASE, target remise à l'origine par compensation de position car sun.js la rend enfant de la lumière — sinon direction lumineuse nulle et océan noir, taches noires des captures), PlanetBody A setupé avec PlanetMaterials.terrainMaterial(0) (pool = singleton paresseux sharedTerrainPool de planet.js, preload()), Stars build(Cfg.StarField.COUNT/SEED), PlanetMaterials.setSunDirection. preview_view place la caméra selon
- 17/12/2026 17:06 · usine · statut en_cours → verification
- 17/12/2026 17:06 · usine · statut verification → revue
- 17/12/2026 17:07 · usine · réserves non bloquantes transmises au pilote (2)
- 17/12/2026 17:07 · usine · statut revue → termine : fusionné (T-0033#1)
- 17/12/2026 17:07 · pilote · Réserves de relecture consignées (non bloquantes). (1) Côté nuit presque noir : cause = absence d'AmbientLight dans la scène après dispose du gabarit ; le mesh Océan (MeshStandardMaterial) reste noir la nuit alors que le shader terrain embarque uAmbient. Correction portée par le ticket correctif T-0034 (openPreview appelle WorldEnv.setup), PAS dans ce ticket comme demandé par le relecteur. (2) Plaques blanches / traînées sur les pentes (j1_preview_40m.png) : facetage attendu dû à la résolution coarse de démarrage (Cfg.Lod.STARTUP_DEPTH 2) + seuil neige SNOW_MIN_HEIGHT−SNOW_POLAR_DROP ≈ 130 m ;

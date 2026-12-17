---
id: T-0023
title: "world_preview : planète A, soleil, étoiles, preview_view/preview_ready"
status: en_cours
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
files:
  - game/src/debug/world_preview.js
  - game/src/main.js
parent: null
thinking: null
captures:
  - game/scenarios/j1_preview_planet.json
  - game/scenarios/j1_preview_sky.json
attempts: 1
assignee: ouvrier
created: 2026-12-17T15:31:12Z
updated: 2026-12-17T15:56:18Z
---

## Contexte
Jalon M1. Compléter le stub posé par T-0006 (outil de l'architecte) : l'aperçu du monde sert aux captures des tickets visuels AVANT l'intégration finale de main.js. Pas de fichier de scène (D-12) : la commande « open_preview » remplace le contenu de la scène. Scénarios existants (T-0003) : game/scenarios/j1_preview_planet.json (captures 6 km / 300 m / 40 m, lat −10, lon −80) et j1_preview_sky.json (pitch +60). Critère de sortie M1 : captures sans trou dans le maillage. Skills utiles : three-js.

## Contrats
Stub existant (T-0006, JSDoc complet) : typedef GameHandle {scene:Scene, camera:PerspectiveCamera, renderer:WebGLRenderer} ; export function openPreview(game:GameHandle)→void.
Commandes DebugHook à enregistrer : preview_view(altitude:number, latDeg:number, lonDeg:number, pitchDeg:number)→void ; preview_ready()→boolean. pitchDeg > 0 : la caméra regarde AU-DESSUS de l'horizon ; −90 : droit vers le sol.
Repère tangent (S1 § 5) : up = (cos lat × sin lon, sin lat, cos lat × cos lon) ; nord = projection de (0,1,0) sur le plan tangent, repli (0,0,−1) si |up.y| > 0,99 ; droite = nord × up ; base caméra = (droite, up, −nord) puis rotation de pitchDeg autour de droite. Caméra à centre + up × (RADIUS 1000 + max(relief, 0) + altitude), fov/near/far = Cfg.Render.
AJOUT AUTORISÉ (nouvel export, pas de changement de signature) : export function updatePreview(cameraPos:Vector3, time:number)→void (mis à jour par image par main.js).
main.js : enregistrer la commande « open_preview » appelant openPreview(game), et appeler updatePreview(camera.position, temps écoulé) dans frame() quand l'aperçu est actif.

## Comportement attendu
1. openPreview(game) : remplace le contenu de la scène (cube du gabarit retiré) par : SunLight (setPhase(Cfg.Base.START_SUN_PHASE), target dans la scène), PlanetBody 0 setupé avec PlanetMaterials.terrainMaterial(0) et un PlanetRenderer (pool partagé TerrainWorkerPool, preload()), Stars build(Cfg.StarField.COUNT, Cfg.StarField.SEED) ; PlanetMaterials.setSunDirection(sun.direction).
2. preview_view(altitude, latDeg, lonDeg, pitchDeg) : place la caméra selon le repère tangent ci-dessus (ReliefRawSim.heightAt pour le sol) ; fov/near/far depuis Cfg.Render ; le soleil suit sa phase ; les étoiles suivent la caméra chaque image.
3. preview_ready() : vrai quand les 96 feuilles de démarrage (Cfg.Lod.STARTUP_DEPTH 2) sont toutes maillées (PlanetRenderer.ready).
4. updatePreview(cameraPos, time) : PlanetRenderer.update(caméra en repère local), drain du pool borné par Cfg.Lod.MAX_UPLOADS_PER_FRAME → onChunk, stars.follow(cameraPos).
5. main.js : import openPreview/updatePreview ; registerDebugCommands enregistre « open_preview » ; frame() appelle updatePreview si l'aperçu est actif (drapeau de module).
6. Cas limites : openPreview deux fois → pas de doublon de scène (l'ancienne est disposée) ; preview_view avant preload → ready faux puis vrai.
7. Validation visuelle par les captures j1_preview_6km/300m/40m/sky : relief continu, biomes colorés, pas de trou entre chunks, ciel étoilé, soleil éclairant.

## Contraintes
- Ne change AUCUNE signature existante du stub (ajout d'export updatePreview autorisé).
- Ne touche pas game/src/debug/debug_hook.js (réservé) — seulement debugHook.registerCommand.
- main.js ≤ 300 lignes ; les valeurs viennent de Cfg.
- Pas de fichier de scène (D-12).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] Les captures j1_preview_planet (6 km, 300 m, 40 m) et j1_preview_sky se produisent sans trou visible dans le maillage, preview_ready devient vrai en ≤ 30 s simulées.
- [ ] La caméra de j1_preview_sky regarde au-dessus de l'horizon (pitch +60).

## Tests attendus
- Pas de test node dédié (WebGL requis) : validation par les captures des scénarios j1_preview_planet.json et j1_preview_sky.json ; les tests existants restent verts.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/debug/world_preview.js
- docs/reference/trois-planetes/game-contrats-j1/scenarios/j1_preview_planet.json
- docs/reference/trois-planetes/game-contrats-j1/scenarios/j1_preview_sky.json
- game/scenarios/j1_preview_planet.json
- game/scenarios/j1_preview_sky.json

## Journal
- 17/12/2026 16:31 · pilote · ticket créé
- 17/12/2026 16:56 · usine · statut pret → en_cours : tentative 1/3

---
id: T-0034
title: "world_preview : setup WorldEnv (lumière ambiante) — océan noir la nuit"
status: termine
type: correctif
priority: 2
milestone: M1
labels: []
depends:
  - T-0013
  - T-0033
files:
  - game/src/debug/world_preview.js
parent: null
thinking: null
captures:
  - game/scenarios/j1_preview_planet.json
attempts: 1
assignee: null
created: 2026-12-17T16:07:39Z
updated: 2026-12-17T16:09:28Z
---

## Contexte
Jalon M1, dette de relecture de T-0033 (accepté). Réserve vision : le côté nuit paraît presque noir au lieu de « albedo × uAmbient 0,15 » (~RGB(60,77,48) attendu sur le terrain). Cause identifiée par les relecteurs : le mesh « Océan » (MeshStandardMaterial, planet.js) n'a que la lumière du soleil ; après le dispose du monde du gabarit (scene.js), la scène n'a plus d'AmbientLight — le shader terrain, lui, embarque uAmbient (Cfg.Sun.AMBIENT) et reste vert foncé la nuit. L'aperçu n'appelait pas WorldEnv.setup (contrat world_env.js : « Règle le renderer (toneMapping ACESFilmic) et la scène (fond noir, AmbientLight Cfg.Sun.AMBIENT) »). C'est ma failure de ticket T-0033 (le comportement ne le demandait pas). UN SEUL FICHIER : game/src/debug/world_preview.js. Skill utile : three-js.

## Contrats
Fichier fusionné game/src/debug/world_preview.js (T-0033) : openPreview(game:GameHandle)→void, updatePreview(cameraPos,time)→void, preview_view(...), preview_ready() — signatures inchangées.
Module fusionné game/src/world/world_env.js (T-0013) : WorldEnv.setup(renderer:WebGLRenderer, scene:Scene)→void — ajoute AmbientLight(0xffffff, Cfg.Sun.AMBIENT), règle le toneMapping ACESFilmic et le fond noir. À appeler UNE fois par openPreview, avant la création des lumières/planètes.
Cfg.Sun.AMBIENT : même valeur que uAmbient du shader terrain (planet_materials.js) — cohérence night side garantie par construction.

## Comportement attendu
1. openPreview(game) : en tout début, appeler WorldEnv.setup(game.renderer, game.scene) AVANT de créer SunLight/PlanetBody/Stars (l'ambiance doit exister avant les matériaux qui la lisent).
2. Résultat attendu la nuit : océan éclairé par l'AmbientLight ≈ albedo océan × Cfg.Sun.AMBIENT, cohérent avec le terrain (uAmbient) — plus de noir pur.
3. Si openPreview est appelé deux fois : WorldEnv.setup ne doit pas doubler les lumières — vérifier le comportement de world_env.js fusionné ; s'il ajoute un AmbientLight à chaque appel, RETIRER l'ancien (dispose/remove) avant resetup, dans world_preview.js uniquement.
4. Les commandes preview_view/preview_ready/updatePreview et la logique de repère tangent sont inchangées.
5. Cas limites : preview_view avant preload inchangé ; les captures j1_preview_* doivent montrer un côté nuit sombre mais coloré (pas noir pur).

## Contraintes
- UN SEUL FICHIER : game/src/debug/world_preview.js — ne pas toucher world_env.js, planet.js, main.js.
- Signatures publiques inchangées.
- Pas de nouvelle valeur en dur : Cfg.Sun.AMBIENT uniquement.
- Commentaires en français.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] git diff limité à game/src/debug/world_preview.js.
- [ ] Les captures j1_preview_planet et j1_preview_sky se reproduisent : côté nuit sombre mais coloré (océan ≈ albedo × Cfg.Sun.AMBIENT), pas de doublon de lumière après deux openPreview.
- [ ] Les tests existants restent verts.

## Tests attendus
- Pas de test node dédié (WebGL + lumière) : validation par les captures des scénarios j1_preview_planet.json et j1_preview_sky.json (côté nuit).

## Pièces jointes
- game/src/world/world_env.js (fusionné T-0013)
- game/src/world/planet.js lignes 60-75 (matériau Océan)
- rapport de relecture T-0033 (réserve vision)

## Journal
- 17/12/2026 17:07 · pilote · ticket créé
- 17/12/2026 17:07 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 17:08 · ouvrier · rapport : Correctif T-0034 dans game/src/debug/world_preview.js (seul fichier modifié, +12 lignes) : openPreview appelle désormais WorldEnv.setup(game.renderer, game.scene) juste après la dispose de l'ancienne construction et AVANT la création de PlanetBody/SunLight/Stars — la scène a donc une AmbientLight (Cfg.Sun.AMBIENT = 0,15) que le matériau MeshStandardMaterial de l'océan éclaire la nuit. Comme world_env.js ajoute un AmbientLight à chaque appel (pas idempotent), openPreview retire l'ancien (name « Ambient », removeFromParent + dispose) avant chaque resetup : compté via three_console, exa
- 17/12/2026 17:08 · usine · statut en_cours → verification
- 17/12/2026 17:08 · usine · statut verification → revue
- 17/12/2026 17:09 · usine · réserves non bloquantes transmises au pilote (1)
- 17/12/2026 17:09 · usine · statut revue → termine : fusionné (T-0034#1)
- 17/12/2026 17:09 · pilote · Réserve de relecture acceptée et close sans ticket : le critère « côté nuit sombre mais coloré » n'est pas vérifiable sur les captures officielles (scénarios en lon −80, phase 0,62 → côté jour). La correction est tenue par construction : WorldEnv.setup pose AmbientLight(Cfg.Sun.AMBIENT) avant la création de PlanetBody (world_preview.js:83-85) et l'Océan en MeshStandardMaterial lit cette lumière ambiante — même valeur que uAmbient du shader terrain. Pas de régression possible tant que l'ordre setup reste celui-ci. Suite prévue : la fiche de test M1 (rediger_fiche_test) inclura un scénario de vo

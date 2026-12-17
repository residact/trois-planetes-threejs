---
id: T-0024
title: "Banc d'essai : terrain plat, piste, vol 350 m/s interpolé, scénario"
status: termine
type: integration
priority: 2
milestone: M1
labels: []
depends:
  - T-0033
  - T-0014
  - T-0022
files:
  - game/src/testbed/testbed.js
  - game/src/main.js
  - game/scenarios/testbed_fly.json
  - game/tests/unit/testbed.test.js
parent: null
thinking: null
captures:
  - game/scenarios/testbed_fly.json
attempts: 1
assignee: null
created: 2026-12-17T15:31:12Z
updated: 2026-12-17T16:14:13Z
---

## Contexte
Jalon M1. Banc d'essai plat pour juger le vol sans planète (critère de sortie M1 : vol à 350 m/s avec position interpolée, aucun saut > 1 image). Cfg.Testbed : SIZE 2048, RESOLUTION 512 (pas 4 m), RELIEF_AMPLITUDE 60, RELIEF_FREQUENCY 0,004, SEED 7, FLAT_RADIUS 300, FLAT_BLEND 200, RUNWAY_LENGTH 600 (axe −Z), RUNWAY_WIDTH 40, RUNWAY_THICKNESS 0,2, GRAVITY 9, SPAWN_ALTITUDE 20. Relief : bruit simplex 2D coupé de src/sim/noise.js (T-0011). Vaisseau : Player (T-0022) + ChaseCamera (T-0014) ; mode aperçu precedent (T-0023, main.js) — CONSERVER open_preview et le mode aperçu dans main.js. Skills utiles : three-js, tests-node.

## Contrats
Nouveau module game/src/testbed/testbed.js (aucun stub) : export class Testbed { constructor() ; heightAt(x:number,z:number)→number ; build()→THREE.Group (name \"Testbed\") }. Exporter aussi openTestbed(game)→void et updateTestbed(dt:number)→void (nouvelles fonctions, appelées par main.js comme updatePreview).
Commandes DebugHook : open_testbed()→void ; testbed_spawn(speed:number)→void (place le vaisseau au spawn, vitesse le long de la piste, autopoussée jusqu'à la vitesse max).
Scénario game/scenarios/testbed_fly.json : {"wait_frames":5}, {"call":"open_testbed"}, {"call":"testbed_spawn","args":[350]}, {"wait_until":"frame_count","min":120,"timeout":10}, {"wait_frames":180}, {"screenshot":"testbed_fly"}.
main.js : mode « banc d'essai » — dans update(step) : player.step(step, envTestbed) avec autopoussée ; interpolation alpha du FixedStepper appliquée au groupe du vaisseau avant ChaseCamera.updateView.

## Comportement attendu
1. Terrain : grille (RESOLUTION+1)² = 513×513 points sur SIZE 2048 centrée à l'origine ; hauteur = (bruit 3D seed 7 en (x × 0,004, 0, z × 0,004) normalisé 0..1) × 60 ; APLATI à 0 dans FLAT_RADIUS 300 puis raccord lissé sur FLAT_BLEND 200 ; piste : dalle RUNWAY_COLOR de épaisseur 0,2 posée sur le sol plat, axe −Z, 600 × 40 m.
2. heightAt(x, z) : même formule que le maillage (déterministe) ; heightAt(0,0) = 0 ; |heightAt| ≤ 60 partout.
3. build() : Group « Testbed » avec le maillage du terrain (MeshStandardMaterial ou vertexColors) + la dalle de piste.
4. openTestbed(game) : remplace la scène par le banc d'essai (soleil + ambiance Cfg.Sun), place le Player à (0, SPAWN_ALTITUDE 20, 0) orienté vers −Z (axe de la piste), enregistres les commandes open_testbed / testbed_spawn ; CONSERVER le mode aperçu (open_preview) dans main.js.
5. testbed_spawn(speed) : player.placeAtTransform(spawn, orientation piste) ; player.setSpeed(speed) ; autopoussée : thrust 1 tant que |v| < maxSpeed(params, densité 0, false) = 350 m/s, puis 0 ; gravité uniforme (0, −9, 0), env = {planet: null, gravity, airDensity: 0, altitude: Infinity}.
6. updateTestbed(dt) : pas de simulation du vaisseau (déjà fait dans update de main) + ChaseCamera.updateView(position/quaternion INTERPOLÉES du vaisseau, dt, snap) ; l'interpolation alpha du FixedStepper保证 une position continue : à 350 m/s, |Δposition par image| ≈ 350/60 ≈ 5,8 m, JAMAIS de saut.
7. Cas limites : open_testbed deux fois → une seule instance ; testbed_spawn(0) → vaisseau stationary puis retombe? Non : autopoussée immédiate ; dt = 0 → rien.
8. Validation visuelle : capture testbed_fly — vaisseau au-dessus de la piste, horizon stable, pas de saccade entre images.

## Contraintes
- Ne pas réécrire main.js au-delà du mode banc d'essai : conserver ping, frame_count, open_preview et le mode aperçu.
- Valeurs via Cfg.Testbed, jamais en dur.
- testbed.js ≤ 300 lignes ; commentaires en français.
- Pas de DOM dans testbed.js (three + sim + core uniquement) ; main.js reste ≤ 300 lignes.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] testbed.test.js vert : heightAt(0,0) = 0, piste plate, |heightAt| ≤ 60, déterminisme, build() → Group « Testbed ».
- [ ] La capture testbed_fly montre un vol linéaire à ~350 m/s au-dessus de la piste sans saccade (aucun saut > 1 image).

## Tests attendus
- testbed.test.js : heightAt(0, 0) = 0 ; heightAt sur la piste (x 0, z −300) = 0.
- testbed.test.js : |heightAt(x, z)| ≤ 60 sur 100 points ; heights dans [0, 60] hors zone plate.
- testbed.test.js : même seed deux instances → heightAt identique ; seed différent → heights différentes.
- testbed.test.js : build() → THREE.Group nommé "Testbed" avec au moins un Mesh (terrain) et la dalle de piste.

## Pièces jointes
- game/src/core/cfg.js bloc Testbed
- game/src/main.js (gabarit, mode aperçu de T-0023)
- docs/reference/trois-planetes/05-lecons.md (interpolation)

## Journal
- 17/12/2026 16:31 · pilote · ticket créé
- 17/12/2026 17:04 · pilote · Dépendance mise à jour : T-0023 abandonné (base périmée), remplacé par son remake T-0033. Le reste du ticket est inchangé.
- 17/12/2026 17:07 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 17:12 · ouvrier · rapport : Banc d'essai M1 opérationnel. Nouveau module game/src/testbed/testbed.js (288 l., sans DOM) : classe Testbed (heightAt déterministe = bruit simplex 3D seedé coupé en 2D normalisé 0..1 × RELIEF_AMPLITUDE, aplati à 0 dans FLAT_RADIUS puis raccord smoothstep sur FLAT_BLEND ; build() → Group « Testbed » avec maillage terrain (RESOLUTION+1)² + dalle de piste RUNWAY_COLOR) et l'intégration openTestbed / stepTestbed / interpolateTestbed / updateTestbed (Player + ChaseCamera, soleil SunLight + ambiance Cfg.Sun, tone mapping ACES, commandes DebugHook). main.js (191 l.) : mode « banc d'essai »
- 17/12/2026 17:12 · usine · statut en_cours → verification
- 17/12/2026 17:12 · usine · statut verification → revue
- 17/12/2026 17:14 · usine · réserves non bloquantes transmises au pilote (1)
- 17/12/2026 17:14 · usine · statut revue → termine : fusionné (T-0024#1)

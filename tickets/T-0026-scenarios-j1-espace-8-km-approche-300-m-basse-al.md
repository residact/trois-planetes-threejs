---
id: T-0026
title: "Scénarios J1 : espace 8 km, approche 300 m, basse altitude 50 m"
status: termine
type: integration
priority: 2
milestone: M1
labels: []
depends:
  - T-0025
files:
  - game/scenarios/j1_space_8km.json
  - game/scenarios/j1_approach.json
  - game/scenarios/j1_low_50m.json
parent: null
thinking: null
captures:
  - game/scenarios/j1_space_8km.json
  - game/scenarios/j1_approach.json
  - game/scenarios/j1_low_50m.json
attempts: 1
assignee: null
created: 2026-12-17T15:31:42Z
updated: 2026-12-17T16:23:54Z
---

## Contexte
Jalon M1. Scénarios de capture couvrant le critère de sortie « 8 km → 50 m avec terrain_ready vrai en ≤ 10 s simulées par palier ». Commandes disponibles (T-0025) : teleport(planet, altitude, latDeg, lonDeg), terrain_ready(), frame_count. Spawn par défaut : planète 0, lat −10, lon −80. Format de scénario : voir game/scenarios/smoke.json et j1_preview_planet.json (steps : wait_frames, call, wait_until, expect, screenshot). Skills utiles : tests-node (aucun —纯 JSON).

## Contrats
Schéma des scénarios (existant) : {"steps":[{"wait_frames":n},{"call":"nom","args":[...]},{"wait_until":"commande","equals":v,"timeout":s},{"screenshot":"nom"}]}.
teleport(planet:number, altitude:number, latDeg:number, lonDeg:number) ; terrain_ready()→boolean ; frame_count()→number.

## Comportement attendu
1. j1_space_8km.json : {"wait_frames":5}, {"call":"teleport","args":[0, 8000, -10, -80]}, {"wait_until":"terrain_ready","equals":true,"timeout":30}, {"wait_frames":30}, {"screenshot":"j1_space_8km"} — vue de la planète depuis 8 km.
2. j1_approach.json : {"wait_frames":5}, {"call":"teleport","args":[0, 300, -10, -80]}, {"wait_until":"terrain_ready","equals":true,"timeout":30}, {"wait_frames":30}, {"screenshot":"j1_approach"} — approche à 300 m : relief et biomes visibles.
3. j1_low_50m.json : {"wait_frames":5}, {"call":"teleport","args":[0, 50, -10, -80]}, {"wait_until":"terrain_ready","equals":true,"timeout":30}, {"wait_frames":30}, {"screenshot":"j1_low_50m"} — 50 m au-dessus du sol : maillage fin, pas de trou.
4. Chaque wait_until terrain_ready doit réussir en ≤ 30 s simulées (critère M1 : ≤ 10 s par palier en pratique ; le timeout large évite les faux échecs sur machine lente).

## Contraintes
- Fichiers JSON purs ; pas de code.
- Pas de modification des scénarios existants (smoke, j1_preview_*, testbed_fly).
- Coordinates identiques aux trois scénarios (lat −10, lon −80) pour comparer les altitudes.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] Les 3 captures se produisent : j1_space_8km (orbite basse de la planète), j1_approach (relief), j1_low_50m (maillage fin sans trou).
- [ ] terrain_ready vrai à chaque palier (timeout 30 s non atteint).

## Tests attendus
- Pas de test node (JSON de capture) : exécution par tools/screens.sh pendant la validation du jalon.

## Pièces jointes
- game/scenarios/smoke.json
- game/scenarios/j1_preview_planet.json
- docs/conception/11-jalons.md (section M1)

## Journal
- 17/12/2026 16:31 · pilote · ticket créé
- 17/12/2026 17:20 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 17:22 · ouvrier · rapport : Créé les trois scénarios de capture J1 demandés : game/scenarios/j1_space_8km.json, j1_approach.json et j1_low_50m.json, chacun avec les étapes exactes du ticket (wait_frames 5 → teleport(0, altitude, −10, −80) → wait_until terrain_ready=true timeout 30 → wait_frames 30 → screenshot). Les trois scénarios s'exécutent en code 0 (terrain_ready vrai à chaque palier, vérifié via three_screenshot et three_console), run_check passe, et aucun autre fichier n'est modifié. La capture j1_low_50m montre bien le maillage fin sans trou (relief vert/neige au sol).
- 17/12/2026 17:22 · usine · statut en_cours → verification
- 17/12/2026 17:22 · usine · statut verification → revue
- 17/12/2026 17:23 · usine · réserves non bloquantes transmises au pilote (4)
- 17/12/2026 17:23 · usine · statut revue → termine : fusionné (T-0026#1)
- 17/12/2026 17:23 · pilote · Arbitrage pilote sur les 4 réserves (cause racine unique : chase_camera vise horizontalement, planète/relief hors FOV aux paliers 8 km et 300 m ; l'ouvrier avait appliqué les steps verbatim — défaut de mon ticket, pas de l'implémentation). Décision : OPTION « pitch caméra » retenue (plutôt que convertir les paliers en mode aperçu, qui perdrait la validation du mode monde : terrain_ready via Universe, chase camera, player). Portage en 2 tickets séquentiels : T-0038 (capacité : ChaseCamera.setLookPitch + commande debug camera_pitch + extras getChaseCamera, dépend de T-0036 pour main.js) puis T-0

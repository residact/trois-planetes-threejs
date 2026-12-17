---
id: T-0039
title: "Scénarios J1 : pitch de caméra aux paliers 8 km et 300 m"
status: termine
type: integration
priority: 2
milestone: M1
labels: []
depends:
  - T-0038
files:
  - game/scenarios/j1_space_8km.json
  - game/scenarios/j1_approach.json
parent: null
thinking: null
captures:
  - game/scenarios/j1_space_8km.json
  - game/scenarios/j1_approach.json
attempts: 1
assignee: null
created: 2026-12-17T16:23:47Z
updated: 2026-12-17T16:25:58Z
---

## Contexte
Jalon M1, dette de relecture de T-0026 : les captures j1_space_8km et j1_approach ne montraient ni la planète (à 8 km, ~90° sous la visée horizontale) ni le relief (à 300 m, limbe à ~40°, hors FOV 60°). Le pitch de visée debug camera_pitch est ajouté par T-0038 (dépendance). Ce ticket met à jour les DEUX scénarios pour cadrer le sujet ; j1_low_50m.json est inchangé (le relief y est déjà visible). Skill utile : aucun (JSON de scénario pur).

## Contrats
Scénarios fusionnés (relire) : j1_space_8km.json et j1_approach.json — steps {wait_frames}, {call: teleport, args: [planet, altitude, latDeg, lonDeg]}, {wait_until: terrain_ready, equals: true, timeout}, {screenshot}.
NOUVELLE commande (T-0038) : camera_pitch(pitchDeg) — pitch de visée de la caméra de poursuite ; pitchDeg > 0 = au-dessus de l'horizon, négatif = vers le sol ; borné ±80 ; 0 = visée par défaut.
Géométrie (rapports de relecture T-0026) : depuis 8 km (rayon Terra 1000), le centre planète est à ~90° sous l'horizontale, disque ≈ 14° ; depuis 300 m, le limbe/horizon est à ~40° sous l'horizontale.

## Comportement attendu
1. j1_space_8km.json : ajouter {"call": "camera_pitch", "args": [-75]} APRÈS le teleport et AVANT le wait_until terrain_ready — visée ~75° vers le bas : le disque de la planète (~14°) tombe dans le FOV 60° (centre ~15° sous la visée). Steps finaux : wait_frames 5 → teleport(0, 8000, −10, −80) → camera_pitch(−75) → wait_until terrain_ready true timeout 30 → wait_frames 30 → screenshot j1_space_8km.
2. j1_approach.json : ajouter {"call": "camera_pitch", "args": [-45]} après le teleport — visée ~45° vers le bas : l'horizon tangent (~40° sous l'horizontale) traverse le cadre, relief et biomes visibles. Steps finaux : wait_frames 5 → teleport(0, 300, −10, −80) → camera_pitch(−45) → wait_until terrain_ready true timeout 30 → wait_frames 30 → screenshot j1_approach.
3. j1_low_50m.json : NE PAS modifier (le relief y est déjà visible à 50 m).
4. Le pitch persistant (T-0038) ne gêne pas les autres scénarios : j1_spawn.json et testbed_fly.json n'appellent pas camera_pitch et leurs caméras (monde par défaut / banc d'essai) ne sont pas affectées.
5. Cas limites : camera_pitch avant teleport fonctionne aussi (l'ordre choisi ici : après, pour la lisibilité).

## Contraintes
- Deux fichiers JSON uniquement ; pas de code.
- Steps existants conservés verbatim (teleport, wait_until terrain_ready timeout 30, wait_frames) — seul l'ajout camera_pitch est permIS.
- Pas de pitch à 50 m (j1_low_50m inchangé).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] La capture j1_space_8km montre le disque de la planète (plus que le seul vaisseau) ; la capture j1_approach montre le relief et les biomes (plus d'image identique à j1_space_8km).
- [ ] wait_until terrain_ready devient vrai dans les deux scénarios (timeout 30 s inchangé).

## Tests attendus
- Pas de test node (scénarios de capture) : validation par les captures regenerées des deux scénarios (relecteur visuel).

## Pièces jointes
- game/scenarios/j1_space_8km.json
- game/scenarios/j1_approach.json
- rapports de relecture T-0026 (géométrie des paliers)

## Journal
- 17/12/2026 17:23 · pilote · ticket créé
- 17/12/2026 17:24 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 17:24 · ouvrier · rapport : Mise à jour des deux scénarios J1 pour cadrer le sujet : ajout de {"call": "camera_pitch", "args": [-75]} dans j1_space_8km.json et {"call": "camera_pitch", "args": [-45]} dans j1_approach.json, immédiatement après le teleport et avant le wait_until terrain_ready (steps existants conservés verbatim). La capture j1_space_8km montre désormais le disque de la planète dans le FOV ; j1_approach montre le relief et les biomes avec l'horizon tangent dans le cadre. j1_low_50m.json non modifié. run_check passe.
- 17/12/2026 17:24 · usine · statut en_cours → verification
- 17/12/2026 17:25 · usine · statut verification → revue
- 17/12/2026 17:25 · usine · statut revue → termine : fusionné (T-0039#1)

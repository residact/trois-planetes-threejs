---
id: T-0044
title: "Docs : note mapping mécaniques NMS → modules → tickets (vol)"
status: termine
type: integration
priority: 2
milestone: M1
labels: []
depends: []
files:
  - docs/vol-nms-mapping.md
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:28:03Z
updated: 2026-12-17T20:29:10Z
---

## Contexte
Briefing humain (mécaniques de vol No Man's Sky à reproduire en sensation, spec S2-vol-physique faisant foi). Cette note trace chaque mécanique → module du jeu → ticket existant (M1, fusionné) ou ticket M2 (créé par le pilote). Sert de référence pour les jalons M2+ et pour l'humain (divergences listées en bas). Skill utile : architecture-jeu.

## Contrats
Aucun contrat de code : document de référence Markdown (docs/vol-nms-mapping.md). Contenu imposé : tableau 5 colonnes (mécanique NMS | module du jeu | formule/spec | ticket existant | ticket M2) + section « Divergences spec ↔ NMS » reprenant la liste du comportement.

## Comportement attendu
1. Pilotage au pointeur (souris = tangage/lacet, lissage, manche virtuel) → src/core/ship_input.js (ShipInput feedMouseMove/poll) → spec §1.3 → T-0007 (stub) + T-0025 (intégration) — M1 fait.
2. FA ON défaut (ω → cibles −pitch×pitchRate, −yaw×yawRate, +roll×rollRate ; ω→0 au relâchement) / FA OFF touche V (intégration ω bornée ±2×rate) → src/sim/flight_sim.js updateRotation → spec §3.4 c → T-0018, T-0019, T-0029 — M1 fait.
3. Décélération/traînée/plafonds (dragAtmo 0,4 × densité ; vMax 80 m/s air / 350 vide ; atmoBrake progressif ; sécurité 1500) → flight_sim step §3.4 g/h + FlightEnv.airDensity → T-0016, T-0019 — M1 fait.
4. Poussée/boost en rafale (jauge 5 s, recharge 8 s, ×4 vide seulement) + niveaux moteur [1; 1,2; 1,4; 1,6] → flight_sim updateBoost + playerParams → T-0016, T-0018 — M1 fait (pulse engine NMS ≈ turbo du jeu).
5. Transition atmosphère ↔ espace sans coupure (densité continue, frottement progressif à l'entrée) → FlightEnv + maxSpeed §3.3 → T-0016 — M1 fait.
6. Gravité planétaire (somme sur toutes planètes, ×3 hors atmosphère, fronde) + environnement (altitude, airDensity) → src/sim/gravity.js → spec §4 → T-0045 (contrat cfg) + T-0046 (code gravity) — M2.
7. Décollage assisté (poussée ×0,15 jusqu'à 6 m), garde au sol, limiteur de descente, demande nacelles → src/sim/assist.js → spec §7 → T-0045 + T-0048 — M2.
8. Contact sol/eau, atterrissage automatique (train sorti, < 6 m/s, tilt < 25°), crash > 10 m/s, rebond dégâts → src/sim/landing.js + resolveContact → spec §6 → T-0045 + T-0047 — M2.
9. Caméra de poursuite lag/lissage, FOV, élan → src/entities/chase_camera.js → spec §10 → T-0014 — M1 fait.
10. Player M2 (ordre §8.3 : gravité, assist, contact, events player:*, dégâts) → src/entities/player.js → dépend de T-0046, T-0047, T-0048 → T-0049 — M2.
11. Boucle vol : fronts G (train) / V (FA) lus avant poll(), messages, world.heightAt/normalAt → src/main.js → spec §9.1/§1.5 → T-0050 — M2.
12. HUD vol minimal (altitude, vitesse, FA, train, jauge boost) → src/ui/hud.js + events player:* → spec §0.3/§9 → T-0045 (events) + T-0051 — M2.
13. Scénarios de validation M2 : décollage, atterrissage, dérive FA OFF, entrée atmosphère → game/scenarios/j2_*.json → T-0052 — M2.
14. Divergences (spec prime, NE PAS corriger vers NMS) : (a) vide = inertie pure (pas de contre-poulée au relâchement, spec §3.4 e « dans le vide : aucune assistance ») alors que NMS vanilla décélère ; (b) atterrissage automatique par physique (spec §6.2), PAS de touche E comme NMS ; (c) free look absent de la spec §10 (seul le pitch debug T-0038 existe) ; (d) strafe/lift existent dans le jeu (spec §0.1) mais pas dans NMS ; (e) FA OFF du jeu un peu plus newtonien que NMS vanilla (briefing humain) ; (f) hover = |g|/thrustVertical en FA ON (spec §7.4 d), pas de hover libre illimité.
15. Signalement humain : points (a), (b), (c) remontés dans le message de clôture du pilote (aucun gameplay inventé).

## Contraintes
- Un seul fichier : docs/vol-nms-mapping.md (docs/ réservé : type integration autorisé).
- Tableau markdown + liste ; pas de prose longue ; valeurs copiées de la spec S2 (aucune valeur inventée).
- Ne pas modifier docs/plan.md ni docs/conception/.
- IDs du tableau : note T-0044 ; contrat T-0045 ; gravity T-0046 ; landing T-0047 ; assist T-0048 ; player T-0049 ; boucle T-0050 ; HUD T-0051 ; scénarios T-0052.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] docs/vol-nms-mapping.md contient le tableau des 13 lignes de mapping et la liste des 6 divergences (grep « Divergences » ≥ 1).
- [ ] Chaque ligne cite un ticket existant (T-00xx) ou un ticket M2 (T-0045…T-0052) — vérifié par relecture.
- [ ] Aucune valeur contredisant la spec S2 (dragAtmo 0,4 ; destroySpeed 10 ; vMax 80/350 ; takeoffThrustScale 0,15).

## Tests attendus
- Pas de test node (document) : la relecture du tableau suffit ; tools/check.sh reste vert.

## Pièces jointes
- docs/reference/trois-planetes/specs/S2-vol-physique.md

## Journal
- 17/12/2026 21:28 · pilote · ticket créé
- 17/12/2026 21:28 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:28 · ouvrier · rapport : Créé docs/vol-nms-mapping.md : note de référence Markdown traduisant les mécaniques de vol No Man's Sky en modules du jeu et tickets. Contient le tableau imposé à 5 colonnes (mécanique NMS | module du jeu | formule/spec | ticket existant | ticket M2 manquant) sur les 10 lignes du comportement, la section « Divergences spec ↔ NMS » avec les 6 points (a)–(f), et le rappel du signalement humain pour (a), (b), (c). Toutes les valeurs (dragAtmo 0,4 ; destroySpeed 10 ; vMax 80/350 ; takeoffThrustScale 0,15 ; jauge 5 s/8 s ; niveaux moteur [1; 1,2; 1,4; 1,6]) sont copiées de la spec S2-vol-
- 17/12/2026 21:28 · usine · statut en_cours → verification
- 17/12/2026 21:28 · usine · statut verification → revue
- 17/12/2026 21:28 · usine · statut revue → termine : fusionné (T-0044#1)
- 17/12/2026 21:29 · pilote · Correction des IDs dans le tableau : la note est T-0044, le contrat cfg/events T-0045, gravity T-0046, landing T-0047, assist T-0048, player T-0049, boucle G/V T-0050, HUD T-0051, scénarios T-0052.

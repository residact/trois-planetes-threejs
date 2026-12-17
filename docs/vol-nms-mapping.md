# Note mapping : mécaniques de vol NMS → modules du jeu → tickets

> Référence pour les jalons M2+ et pour l'humain. Source de valeurs : spec `S2-vol-physique.md` (fait foi).
> Briefing : mécaniques de vol No Man's Sky à reproduire en sensation. « M1 fait » = ticket existant fusionné ;
> « M2 » = ticket manquant créé par le pilote (T-0044…T-0049).

## Tableau des mécaniques

| Mécanique NMS | Module du jeu | Formule / spec | Ticket existant | Ticket M2 manquant |
|---|---|---|---|---|
| Pilotage au pointeur (souris = tangage/lacet, lissage, manche virtuel) | `src/core/ship_input.js` (`ShipInput` feedMouseMove/poll) | spec §1.3 (stick ±1 px×0,004, recenter 0,8/s, yaw = clamp1(stick.x + E−Q), pitch = −stick.y) | T-0007 (stub) + T-0025 (intégration) — M1 fait | — |
| FA ON par défaut (ω → cibles ; ω → 0 au relâchement) / FA OFF touche V (ω bornée ±2×rate) | `src/sim/flight_sim.js` updateRotation | spec §3.4 c + §0.1 : cible x = −pitch×pitchRate, y = −yaw×yawRate, z = +roll×rollRate ; FA OFF intégration ω.x −= pitch×accel×dt, bornée ±2×rate | T-0018, T-0019, T-0029 — M1 fait | — |
| Décélération / traînée / plafonds (air « lourd », plafond progressif) | `src/sim/flight_sim.js` step §3.4 g/h + `FlightEnv.airDensity` | spec §3.2–§3.4 g/h : dragAtmo 0,4 × densité, vMax 80 m/s air / 350 m/s vide, atmoBrake 0,6/s progressif, sécurité 1500 m/s | T-0016, T-0019 — M1 fait | — |
| Poussée / boost en rafale + niveaux moteur | `src/sim/flight_sim.js` updateBoost + playerParams | spec §3.2 : ×4 vide seulement, jauge 5 s, recharge 8 s ; niveaux moteur [1 ; 1,2 ; 1,4 ; 1,6] (pulse engine NMS ≈ turbo du jeu) | T-0016, T-0018 — M1 fait | — |
| Transition atmosphère ↔ espace sans coupure (densité continue, frottement progressif à l'entrée) | `FlightEnv` + maxSpeed | spec §3.3 : airDensity exp(−alt/160), plafond 600 m ; maxSpeed lerp 350 → 80 selon densité/atmoFullDensity 0,25 | T-0016 — M1 fait | — |
| Gravité planétaire (somme sur toutes planètes, ×3 hors atmosphère, fronde) + environnement (altitude, airDensity) | `src/sim/gravity.js` | spec §4 : g0×(R/r)²×m(r), m = smoothstep 1→3 entre 1600 et 2000 m ; computeEnvironment (altitude m/mer, airDensity) | T-0044 (contrat cfg) | T-0045 |
| Décollage assisté (poussée ×0,15 jusqu'à 6 m), garde au sol, limiteur de descente, demande nacelles | `src/sim/assist.js` | spec §7 : takeoffThrustScale 0,15 jusqu'à groundClearance 6 m ; vrMin = −max(4, (alt−1,75)×1,5) ; PodDemand | T-0044 (contrat cfg) | T-0047 |
| Contact sol/eau, atterrissage automatique (train sorti, < 6 m/s, tilt < 25°), crash > 10 m/s, rebond dégâts | `src/sim/landing.js` + resolveContact | spec §6 : maxSpeed 6, maxTilt 25°, destroySpeed 10 (∞ dégâts), bounce 0,3, dégâts max(5, (v−6)×5) | T-0044 (contrat cfg) | T-0046 |
| Caméra de poursuite lag/lissage, FOV, élan | `src/entities/chase_camera.js` | spec §10 : slerp 7/s (rotation seule), élan +5/−9 m lissé 3/s, FOV 70 + 10 (vitesse) + 16 (boost) | T-0014 — M1 fait | — |
| HUD vol minimal (altitude, vitesse, FA, train, jauge boost) | `src/ui/hud.js` + events `player:*` | spec §0.3 (événements player:spawned/destroyed/landed/tookOff/damaged) + §9 (messages) | T-0044 (events) | T-0049 |

## Divergences spec ↔ NMS

La spec prime : NE PAS corriger le jeu vers NMS sur ces points.

- (a) Le vide = inertie pure : pas de contre-poulée au relâchement (spec §3.4 e « dans le vide : aucune assistance »), alors que NMS vanilla décélère.
- (b) Atterrissage automatique par physique (spec §6.2), PAS de touche E comme dans NMS.
- (c) Free look absent de la spec §10 : seul le pitch debug (T-0038) existe.
- (d) Strafe/lift existent dans le jeu (spec §0.1) mais pas dans NMS.
- (e) FA OFF du jeu un peu plus newtonien que NMS vanilla (briefing humain).
- (f) Hover = |g|/thrustVertical en FA ON (spec §7.4 d) : pas de hover libre illimité comme NMS.

## Signalement humain

Les points (a), (b) et (c) sont remontés dans le message de clôture du pilote. Aucun gameplay inventé.
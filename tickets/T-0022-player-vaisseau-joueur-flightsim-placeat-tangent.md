---
id: T-0022
title: "Player : vaisseau joueur (FlightSim, placeAt, tangentBasis) + tests"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0006
  - T-0015
  - T-0019
files:
  - game/src/entities/player.js
  - game/tests/unit/player.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:30:03Z
updated: 2026-12-17T15:47:54Z
---

## Contexte
Jalon M1. Implémenter le stub posé par T-0006 (J1-14). Le vaisseau du joueur (S2 § 8) : pas de corps rigide (D-02) — FlightSim (T-0016→T-0019) calcule vitesse, orientation ET position ; ce module applique ShipState au groupe three et place le vaisseau (relief pur T-0015). J1 : vol seul (pas de contact sol/eau, J2). Skill utile : three-js, tests-node.

## Contrats
Stubs existants (T-0006, JSDoc complet) : class Player extends THREE.Group { constructor() (name \"Player\", members state:ShipState, params:FlightParams, controls:ShipControls créés dans le constructeur — params doit valoir FlightSim.playerParams(0)) ; setControls(c:ShipControls)→void (copie champ par champ, jamais l'objet de ShipInput) ; placeAt(planet,altitude,latDeg,lonDeg)→void ; placeAtTransform(position:Vector3,quaternion:Quaternion)→void ; setSpeed(speed:number)→void ; speed()→number ; step(dt:number,env:FlightEnv)→void ; static tangentBasis(up:Vector3,out:Matrix4)→Matrix4 (nord = projection de (0,1,0) sur le plan tangent, repli (0,0,−1) si |up.y| > 0,99 ; colonnes x = up × nord, y = up, z = nord ; Gram-Schmidt, sans NaN) }.
FlightSim.step intègre DÉJÀ la position (étape i : position += velocity × dt) : Player.step ne la ré-intègre PAS (décision notée au journal, évite une double intégration).

## Comportement attendu
1. Constructeur : members conservés ; this.params = FlightSim.playerParams(0) (niveau moteur 0 au démarrage).
2. setControls(c) : copie champ par champ (thrust, strafe, lift, pitch, yaw, roll, boost, fire, missile, interact) dans this.controls.
3. placeAt(planet, altitude, latDeg, lonDeg) : direction = sphérique (lat, lon en degrés → radians, repère local de la planète + position Cfg.Planet.PLANETS[planet].position) ; sol = max(ReliefRawSim.heightAt(planet, dir), 0) ; position = (RADIUS 1000 + sol + altitude) × dir + centre ; velocity nulle ; quaternion = tangentBasis(dir) ; landed faux.
4. placeAtTransform(position, quaternion) : copie monde, velocity nulle, landed faux.
5. setSpeed(speed) : velocity = speed × avant (local +Z tourné par le quaternion) ; landed faux. speed() = |velocity|.
6. step(dt, env) : FlightSim.step(this.state, this.controls, this.params, env, dt) — la position est intégrée par FlightSim (étape i), NE PAS la ré-intégrer ; puis this.position.copy(state.position), this.quaternion.copy(state.quaternion). Ne modifie pas controls.
7. tangentBasis(up, out) : nord = (0,1,0) − ((0,1,0)·up) up, normalisé ; si |up.y| > 0,99 → nord = (0,0,−1) ; Gram-Schmidt : x = up × nord, y = up, z = nord ; out orthonormé sans NaN.
8. Cas limites : placeAt sur planète inconnue → console.error, pas de crash ; altitude 0 → posé sur le sol (position = (RADIUS + sol) × dir) ; dt = 0 → état inchangé.

## Contraintes
- Ne change AUCUNE signature du stub.
- entities/ : three, core/, sim/ autorisés ; jamais la DOM.
- Aucune allocation par pas (temporaires de module).
- Fichier ≤ 300 lignes ; commentaires en français.
- La caméra (snap après téléportation) est gérée par main.js, pas par Player.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] player.test.js vert : placeAt à la position exacte (RADIUS + sol + altitude), tangentBasis orthonormé sans NaN (pôle et équateur), step sans double intégration, setControls par copie.
- [ ] Après 60 pas à vitesse constante, |Δposition| = |v| × dt (une seule intégration).

## Tests attendus
- player.test.js : tangentBasis((0,1,0), out) → colonnes unitaires et orthogonales (±1e-9), z = (0,0,−1) (repli polaire) ; tangentBasis((1,0,0), out) → z ≈ (0,1,0), orthonormé.
- player.test.js : placeAt(0, 150, −10, −80) → |state.position| = 1000 + max(ReliefRawSim.heightAt, 0) + 150 ± 0,01 ; velocity nulle ; quaternion : y du groupe ≈ direction locale.
- player.test.js : placeAt(0, 0, lat, lon) → hauteur = sol (altitude 0 au-dessus du relief).
- player.test.js : step avec thrust 1, env vide (gravity 0, densité 0), 60 pas de 1/60 → speed() ≈ 60 ± 1 ; group.position ≈ state.position.
- player.test.js : pas de double intégration — 60 pas à 100 m/s constant → |Δposition| total = 100 × 1 s ± 0,01.
- player.test.js : setControls({thrust:1,...}) puis modification de l'objet source → controls du joueur inchangé (copie).
- player.test.js : setSpeed(100) → speed() = 100 ; placeAtTransform pose position/quaternion exactes ; dt = 0 → inchangé.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/entities/player.js
- docs/reference/trois-planetes/specs/S2-vol-physique.md § 8
- game/src/sim/flight_sim.js (T-0016→T-0019)
- game/src/sim/relief_raw_sim.js (T-0015)

## Journal
- 17/12/2026 16:30 · pilote · ticket créé
- 17/12/2026 16:45 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:46 · ouvrier · rapport : Implémenté le stub Player (T-0022) dans game/src/entities/player.js : constructeur avec params = FlightSim.playerParams(0), setControls par copie champ par champ (copyFrom), placeAt (direction sphérique lat/lon en degrés, sol = max(ReliefRawSim.heightAt, 0), position = (R + sol + altitude) × dir + centre, quaternion = tangentBasis, vitesse nulle, landed faux, console.error sur planète inconnue), placeAtTransform, setSpeed/speed (vitesse le long du nez local +Z), step (FlightSim.step intègre déjà la position — pas de double intégration — puis recopie position/quaternion sur le groupe)
- 17/12/2026 16:46 · usine · statut en_cours → verification
- 17/12/2026 16:46 · usine · statut verification → revue
- 17/12/2026 16:47 · usine · réserves non bloquantes transmises au pilote (1)
- 17/12/2026 16:47 · usine · statut revue → termine : fusionné (T-0022#1)

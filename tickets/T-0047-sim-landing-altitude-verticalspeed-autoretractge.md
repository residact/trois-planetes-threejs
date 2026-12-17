---
id: T-0047
title: "Sim landing : altitude, verticalSpeed, autoRetractGear, resolveContact (spec §6)"
status: termine
type: code
priority: 1
milestone: M1
labels: []
depends:
  - T-0045
files:
  - game/src/sim/landing.js
  - game/tests/unit/landing.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:28:27Z
updated: 2026-12-17T20:42:30Z
---

## Contexte
M2 « atterrissage, crash ». Module pur. Spec S2 §6 + encadré §0.7 : resolveContact reçoit la hauteur h et la normale du sol de l'APPELANT (relief pur ou banc d'essai) — landing.js n'importe PAS heightAt. Consomme Cfg.Landing (T-0045). Rayon planète : Cfg.Planet.RADIUS 1000. Skill utile : architecture-jeu, tests-node.

## Contrats
/** @typedef {import("../core/types/ship_state.js").ShipState} ShipState */
/** Altitude au-dessus de la surface (mer si sol immergé). @param {number} radius @param {number} r (distance au centre) @param {number} h (relief signé, fourni par l'appelant) @returns {number} */ export function altitudeAboveSurface(radius, r, h).
/** Composante radiale de la vitesse (positive = on s'éloigne). @param {ShipState} state @param {THREE.Vector3} radial (centre→position normalisé) @returns {number} */ export function verticalSpeed(state, radial).
/** Train rentré si altitude > GEAR_AUTO_RETRACT_ALTITUDE (40). @param {ShipState} state @param {number} alt @returns {void} */ export function autoRetractGear(state, alt).
/** Contact par pas après stepFlight ; out réinitialisé à {kind:"none",damage:0,impactSpeed:0}. h et normaux fournis par l'appelant (§0.7). @param {ShipState} state @param {number} radius @param {number} r @param {number} h @param {THREE.Vector3} normal @param {number} dt @param {{kind:string,damage:number,impactSpeed:number}} out @returns {{kind:string,damage:number,impactSpeed:number}} */ export function resolveContact(state, radius, r, h, normal, dt, out).

## Comportement attendu
1. altitudeAboveSurface(1000, 1000, −5) = 0 (sol immergé → surface = mer) ; (1000, 1010, 5) = 10 ; (1000, 1002.5, 2) = 0.5.
2. verticalSpeed : v = (0,−9,0), radial = (0,1,0) → −9 (descente) ; v tangentiel ⊥ radial → 0.
3. Déjà posé (state.landed) : position recalée à radius + max(h,0) + GEAR_HEIGHT le long du radial, vitesse nulle, kind "landed", retour immédiat.
4. Atterrissage réussi : gearDown true, |v| = 3 < 6, tilt 10° < 25°, r < radius + h + 1.75 → recalage sur le train (r = radius + h + 1.75), v = 0, landed true, kind "landed".
5. Train rentré à faible vitesse (|v| = 2, gearDown false, r < radius + h + 0.6) → bounce : damage = max(MIN_DAMAGE 5, (2−6)×5 = −20 → 5) ; composante normale entrante inversée amortie (v += n × −1.3 × vn si vn < 0) ; position remontée à radius + h + 0.6.
6. Impact 8 m/s train sorti → bounce, damage = (8−6)×5 = 10 ; rebond radial positif ; 11 m/s (> DESTROY_SPEED 10) → kind "destroyed", damage = Infinity (vitesse TOTALE, tangentielle incluse : v = (8, 8, 0) |v| = 11.31 → destroyed).
7. Incliné 40° > MAX_TILT 25° à 2 m/s → bounce (jamais landed).
8. Eau (h < 0) : r < radius → drowned, damage Infinity ; radius ≤ r < radius + 0.6 : vitesse radiale entrante > 10 → destroyed ; sinon kind "water", damage = 20×dt, v ×= max(0, 1−3×dt), composante radiale entrante annulée.
9. Loin du sol (r > radius + h + 1.75) → kind "none", damage 0 ; posé sans commande : vitesses à 0 (point 3) ; autoRetractGear : alt 50 → gearDown false ; alt 30 → inchangé (true conservé).
10. dt = 0 : water damage 0 ; aucune division par zéro (v nulle → pas de NaN dans le tilt ni le rebond).

## Contraintes
- Deux fichiers : game/src/sim/landing.js + game/tests/unit/landing.test.js.
- Aucun import de heightAt/relief (h et normal fournis par l'appelant, spec §0.7) ; aucune allocation par pas (Vector3 temporaires module).
- Valeurs uniquement via Cfg.Landing (T-0045) ; pas de codage en dur.
- Fichier ≤ 300 lignes ; out réutilisé par l'appelant.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] landing.test.js vert : points 1-10 chiffrés.
- [ ] Aucun import « relief » ni « world » dans landing.js (grep vide).
- [ ] resolveContact avec out réutilisé : même objet renvoyé.

## Tests attendus
- altitudeAboveSurface (immergé 0, sec 10, 0.5) + verticalSpeed (−9 / 0).
- landed recalage + immobile ; atterrissage 3 m/s train droit → landed ; train rentré 2 m/s → bounce damage 5.
- 8 m/s → bounce damage 10 + rebond radial > 0 ; 11.31 m/s → destroyed Infinity ; tilt 40° → bounce.
- eau : water 20×dt + drag ; r < radius → drowned ; radial entrant > 10 → destroyed.
- autoRetractGear 50/30 ; loin du sol → none ; dt 0 sans effet.

## Pièces jointes
- game/src/core/cfg.js
- docs/reference/trois-planetes/specs/S2-vol-physique.md

## Journal
- 17/12/2026 21:28 · pilote · ticket créé
- 17/12/2026 21:29 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:31 · ouvrier · rapport : Implémentation du module pur game/src/sim/landing.js (altitudeAboveSurface, verticalSpeed, autoRetractGear, resolveContact) conforme à la spec S2 § 6 et à l'encadré § 0.7 : h et la normale sont fournis par l'appelant, aucun import relief/world, toutes les valeurs via Cfg.Landing, temporaires Vector3 de module (aucune allocation par pas), out réinitialisé {kind:"none",damage:0,impactSpeed:0} et le même objet renvoyé. 18 tests node --test couvrant les points 1-10 chiffrés du ticket (altitude, vitesse verticale, recalage posé, atterrissage 3 m/s, bounce train rentré 2 m/s dégât 5, impac
- 17/12/2026 21:31 · usine · statut en_cours → verification
- 17/12/2026 21:31 · usine · statut verification → revue
- 17/12/2026 21:32 · usine · statut revue → termine : fusionné (T-0047#1)
- 17/12/2026 21:42 · pilote · Réserve relecteur T-0049 (note d'intégration, non bloquante en M2) : resolveContact dérive sa radiale depuis state.position normalisée (landing.js:76-78) donc suppose la planète à l'origine ; Player.update passe des positions MONDE et centreDistance relatif au centre. Cohérent pour Terra (centre (0,0,0), Cfg.Spawn.BUILT_PLANETS = [0]) mais cassé pour Kharon (16000,0,0) et Mineria (9000,0,6000) : aucun contact près de leur surface et atterrissage qui téléporterait près de l'origine monde. Dette tracée : contrat « repères local/monde » (centre/radiale explicites en paramètre de resolveContact) à

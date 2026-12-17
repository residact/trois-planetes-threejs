---
id: T-0049
title: "Player M2 : ordre §8.3 (gravité, assist, contact, events, dégâts) + tests"
status: termine
type: code
priority: 1
milestone: M1
labels: []
depends:
  - T-0046
  - T-0047
  - T-0048
files:
  - game/src/entities/player.js
  - game/tests/unit/player.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:28:56Z
updated: 2026-12-17T20:42:30Z
---

## Contexte
Intégration des sims pures M2 dans l'entité Player existante (M1 : T-0022/T-0031). Spec S2 §8.2/§8.3 font foi. HeightAt/normalAt du sol fournis par l'appelant via world.heightAt(pos)/world.normalAt(pos) (câblés dans main.js par T-0050) ; si absents (espace, banc d'essai plat) : h = 0 et normale = radiale. Skill utile : architecture-jeu, tests-node.

## Contrats
update(dt, world) — ordre EXACT §8.3 : (1) mort → rien ; (2) env = computeEnvironment(position) (sim/gravity.js) ; nearestPlanet, altitude ; (3) wasLanded, altBefore = altitudeAboveSurface(radius, r, h) (sim/landing.js) ; preFlightAssist (sim/assist.js) ; stepFlight(commandes effectives) ; altAfter ; postFlightAssist (commandes d'origine) ; (4) si planète : resolveContact(state, radius, r, h, normal, dt, out) ; kind \"landed\" et !wasLanded → Events.emit(\"player:landed\", {planet, onPad:false}) ; damage > 0 → damage(damage, kind ∈ {water,drowned} ? \"water\" : \"crash\") ; sinon lastContact = none ; (5) !landed && wasLanded && planète → emit(\"player:tookOff\", {planet}) ; (6) altitudeAboveSurface/verticalSpeed mis à jour (∞/0 hors planète) ; autoRetractGear ; (7) sync object3d. Plus : hp/maxHp/alive, damage(amount, cause) (§8.3 : ignoré si mort ou ≤ 0 ; emit player:damaged {amount,hp,cause} ; à 0 → alive false + player:destroyed {cause}), toggleGear, respawn/respawnAt (existant M1 conservé).

## Comportement attendu
1. Lâché à 50 m FA OFF sans world.heightAt (h=0) : tombe ; après contact à h=0 : v.y ≈ −90 avant impact (spec §3.8) puis resolveContact détruit si > 10 m/s radiaux → player:destroyed cause "crash".
2. Descente douce lift −1 au-dessus de la surface : se pose sans dégât, emit player:landed une seule fois (pas de doublon aux pas suivants : garde wasLanded).
3. Décollage : posé, hold thrust 5 s (FA ON) → emit player:tookOff une seule fois ; altitude ≥ 6 m ; aucun dégât (poussée ×0.15 pendant le décollage, T-0048).
4. Impact pleine vitesse vers le sol FA OFF → player:destroyed cause "crash" (resolveContact destroyed).
5. damage(5,"crash") à hp 100 → hp 95 + emit player:damaged {amount:5,hp:95,cause:"crash"} ; damage(0) ignoré ; damage(−1) ignoré ; mort → damage ignoré.
6. toggleGear en vol inverse gearDown ; posé sans effet (existant conservé).
7. world.heightAt absent (espace) : h = 0, normale radiale, resolveContact non appelé si planet null (étape 4 conditionnée).
8. autoRetractGear : au-dessus de 40 m gearDown passe false ; en dessous inchangé.
9. Aucune allocation par frame : env, controls effectifs, demande nacelles, ContactResult préalloués au niveau instance.
10. Cas limite : dt = 0 → aucun changement d'état ni d'event.

## Contraintes
- Deux fichiers : game/src/entities/player.js + game/tests/unit/player.test.js (fichier existant : mettre à jour les tests M1 impactés, ne pas les supprimer).
- Ordre d'appels §8.3 respecté à la lettre ; sims importées depuis game/src/sim/{gravity,landing,assist,flight_sim}.js.
- Events via le bus existant (game/src/core/events.js, signaux de T-0045) ; aucune valeur en dur (Cfg only).
- Fichier ≤ 300 lignes.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] player.test.js vert : points 1-10 chiffrés + tests M1 existants conservés (placeAt, respawn…).
- [ ] Aucun event émis deux fois pour un même transition (comptage dans le test).
- [ ] grep « new THREE.Vector3 » dans update : vide (préalloué).

## Tests attendus
- chute FA OFF 50 m → destroyed "crash" ; descente lift −1 → landed une seule fois, sans dégât.
- décollage 5 s → tookOff une seule fois, alt ≥ 6, 0 dégât.
- damage : 95 PV + event ; 0/−1/mort ignorés.
- toggleGear vol/posé ; autoRetractGear 40/30 ; world.heightAt absent → h 0 ; dt 0 inertie.

## Pièces jointes
- game/src/entities/player.js
- docs/reference/trois-planetes/specs/S2-vol-physique.md

## Journal
- 17/12/2026 21:28 · pilote · ticket créé
- 17/12/2026 21:35 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:40 · ouvrier · rapport : Intégration des sims pures M2 dans Player (game/src/entities/player.js) : update(dt, world) applique l'ordre EXACT § 8.3 (mort → computeEnvironment → altitudeBefore → preFlightAssist → FlightSim.step sur commandes effectives → altitudeAfter → postFlightAssist sur commandes d'origine → resolveContact si planète avec player:landed/dégâts/lastContact → player:tookOff → altitudeAboveSurface/verticalSpeed/autoRetractGear → sync Object3D). Ajout de hp/maxHp/alive, damage(amount, cause) avec player:damaged/player:destroyed, toggleGear, respawn/respawnAt ; env, commandes effectives, PodDeman
- 17/12/2026 21:40 · usine · statut en_cours → verification
- 17/12/2026 21:40 · usine · statut verification → revue
- 17/12/2026 21:41 · usine · réserves non bloquantes transmises au pilote (5)
- 17/12/2026 21:41 · usine · statut revue → termine : fusionné (T-0049#1)
- 17/12/2026 21:42 · pilote · Les 5 réserves non bloquantes sont traitées par 4 tickets : (1+2) taille player.js 343 / player.test.js 362 > 300 et JSDoc inAir → T-0057 (scission player.js + player_damage.js, player.test.js + player_m2.test.js, JSDoc @type boolean inAir, total de tests inchangé) ; (2) cause texte vs EventMap number → décision pilote : forme normative NUMÉRIQUE Ids.DamageCause (CRASH 0, WATER 1 ; précédent cfg.test.js cause: 1/3) → contrat T-0056 (JSDoc + test), alignement de l'émetteur T-0058 (suppression des casts any) ; (4) exemple « v.y ≈ −90 » AUTO-CONTRADICTOIRE (reconnaissance du rédacteur : chute de

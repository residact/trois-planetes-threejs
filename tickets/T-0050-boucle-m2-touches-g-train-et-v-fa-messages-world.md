---
id: T-0050
title: "Boucle M2 : touches G (train) et V (FA) + messages, world.heightAt/normalAt"
status: termine
type: integration
priority: 2
milestone: M1
labels: []
depends:
  - T-0049
files:
  - game/src/main.js
  - game/tests/unit/main.test.js
parent: null
thinking: null
captures: []
attempts: 2
assignee: null
created: 2026-12-17T20:28:56Z
updated: 2026-12-17T20:47:37Z
---

## Contexte
Spec S2 §9.1 ordre du pas : fronts montants lus AVANT poll() : G → player.toggleGear(), V → bascule state.flightAssist + message « Assistance de vol ACTIVÉE/DÉSACTIVÉE » (1,5 s, info/warn). Bug historique §1.5 : les fronts purgés par poll() ne marchent jamais. Main.js câble aussi world.heightAt(pos)/world.normalAt(pos) pour player.update (relief via le module relief existant ; banc d'essai plat → h 0, normale radiale ; espace → absents). Skill utile : architecture-jeu, ia-navigation.

## Contrats
Pas de step(dt) : lire Actions.pressed(\"KeyG\") et Actions.pressed(\"KeyV\") AVANT input.poll(dt) ; G → player.toggleGear() ; V → player.state.flightAssist = !player.state.flightAssist + bus.emit(\"message\", {text, kind, duration:1.5}) (text « Assistance de vol ACTIVÉE » kind \"info\" / « Assistance de vol DÉSACTIVÉE » kind \"warn\"). World : objet passé à player.update(dt, world) avec heightAt(pos) → number et normalAt(pos) → Vector3 si relief disponible (sinon propriétés absentes). Pause : Échap existant conservé.

## Comportement attendu
1. Appui G en vol → gearDown bascule ; posé → sans effet (géré par player).
2. Appui V → flightAssist bascule + message exact émis une fois par appui (compteur d'events dans le test).
3. Fronts lus avant poll : simuler feed("KeyG", true) puis poll → G effectif (régression §1.5) ; idem KeyV.
4. event.repeat ignoré (pas de double bascule).
5. world.heightAt : au-dessus du terrain du banc d'essai → 0 (plat) ; normalAt → radiale ; en espace (planet null) → hauteur sans effet (player ne l'appelle pas).
6. Cas limite : blur → tout à zéro (existant conservé) ; pause → pas de bascule G/V (fronts consommés sans effet ? NON : la pause return avant — documenter le choix : fronts lus seulement si non pause).

## Contraintes
- Deux fichiers : game/src/main.js + game/tests/unit/main.test.js (créé si absent ; tests existants de main mis à jour).
- Aucune valeur en dur (messages via constants locales documentées spec §9.1 ; durée 1.5 s).
- main.js ≤ 300 lignes (T-0036 : compresser si besoin).
- Fronts montants AVANT poll() — ordre vérifiable dans le code.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] main.test.js vert : G/V effectifs via feed+poll (régression §1.5), message émis une fois par appui V, repeat ignoré.
- [ ] world.heightAt/normalAt présents sur l'objet world passé à player.update (test avec stub relief).
- [ ] Ordre dans le code : lignes pressed() avant la ligne poll() (grep positionnel).

## Tests attendus
- feed KeyG + poll → toggleGear ; feed KeyV + poll → flightAssist bascule + message 1.5 s.
- event.repeat → pas de second front.
- world.heightAt banc d'essai → 0 ; normalAt → radiale.
- pause → fronts non consommés par le pilotage (documenté).

## Pièces jointes
- game/src/main.js
- docs/reference/trois-planetes/specs/S2-vol-physique.md

## Journal
- 17/12/2026 21:28 · pilote · ticket créé
- 17/12/2026 21:41 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:42 · pilote · Note intégration (réserve relecteur T-0049) : quand la boucle main.js branchera player/contact, NE PAS répliquer la dérive de radiale depuis state.position normalisée (landing.js suppose la planète à l'origine). Pour M2 (Terra seule, BUILT_PLANETS = [0]) le comportement existant est correct ; le contrat « repères local/monde » (centre + radiale explicites) est prévu en M3 avant J4. En M2, la boucle doit seulement transmettre l'ordre §8.3 (gravité, assist, contact, events, dégâts) tel quel ; toute modification de signature de resolveContact passera par un ticket contrat.
- 17/12/2026 21:44 · ouvrier · rapport : Câblage de la boucle M2 dans game/src/main.js : les fronts montants G (train) et V (assistance de vol) sont lus AVANT shipInput.poll() (bug historique §1.5) via la nouvelle fonction exportée readFlightFronts — G → player.toggleGear(), V → toggleFlightAssist() qui inverse state.flightAssist et émet « Assistance de vol ACTIVÉE » (info) / « DÉSACTIVÉE » (warn), durée 1,5 s, un message par appui. Échap bascule une pause documentée : en pause les fronts G/V ne sont pas lus (jetés par Actions.endFrame(), jamais consommés par le pilotage). stepWorld passe maintenant à player.update(step, re
- 17/12/2026 21:44 · usine · statut en_cours → verification
- 17/12/2026 21:44 · usine · statut verification → revue
- 17/12/2026 21:45 · usine · statut revue → pret : tentative 1 en échec : Relecture : 1 point(s) bloquant(s).
- 17/12/2026 21:45 · usine · statut pret → en_cours : tentative 2/3
- 17/12/2026 21:46 · ouvrier · rapport : Correction du défaut unique de la tentative 1 : dans createReliefWorld (game/src/main.js), heightAt passait désormais une direction unitaire à ReliefRawSim.heightAt (`reliefDirection.copy(position).sub(centre).normalize()`), comme tous les autres appelants (player.js, chunk_mesh.js, assist.js) ; normalAt n'a pas été touché (il normalise en interne). Ajout du test de régression demandé dans main.test.js : joueur placé près de la planète A, world.heightAt comparé à ReliefRawSim.heightAt avec direction unitaire (tolérance 1e-9). run_check vert : tsc, 304 tests, eslint, noms obsolètes, m
- 17/12/2026 21:46 · usine · statut en_cours → verification
- 17/12/2026 21:46 · usine · statut verification → revue
- 17/12/2026 21:46 · usine · réserves non bloquantes transmises au pilote (1)
- 17/12/2026 21:47 · usine · statut revue → termine : fusionné (T-0050#2)
- 17/12/2026 21:47 · pilote · Réserve non bloquante des relecteurs (taille) : game/src/main.js = 385 lignes > 300. Traitée par le correctif T-0060 : extraction de createReliefWorld, toggleFlightAssist, readFlightFronts + constantes FA (FLIGHT_ASSIST_MESSAGES, durée 1,5 s) et de l'état paused interne (isPaused/setPaused) vers game/src/flight_fronts.js (PAS src/core/, réservé) ; main.js re-exporte les trois noms pour la rétrocompat de main.test.js (non modifié) ; leaveWorldMode passe par setPaused(false). Aucun changement de comportement ni de signature publique.

---
id: T-0050
title: "Boucle M2 : touches G (train) et V (FA) + messages, world.heightAt/normalAt"
status: pret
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
attempts: 0
assignee: ouvrier
created: 2026-12-17T20:28:56Z
updated: 2026-12-17T20:28:56Z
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

---
id: T-0060
title: "main.js : extraire flight_fronts.js (relief, FA, fronts G/V) sous 300 lignes"
status: termine
type: correctif
priority: 3
milestone: M1
labels: []
depends:
  - T-0050
files:
  - game/src/main.js
  - game/src/flight_fronts.js
  - game/tests/unit/flight_fronts.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:47:28Z
updated: 2026-12-17T20:50:35Z
---

## Contexte
Réserve non bloquante des relecteurs sur T-0050 : game/src/main.js = 385 lignes > 300 (contrainte du ticket, rappel T-0036). Extraction proposée par les relecteurs : createReliefWorld, toggleFlightAssist, readFlightFronts et les constantes FA dans un module dédié. Le module est posé à game/src/flight_fronts.js (PAS src/core/, réservé aux types contrat/integration). game/src/main.js n'est pas réservé : un correctif peut le toucher. Skill utile : architecture-jeu, tests-node.

## Contrats
game/src/flight_fronts.js exporte :
/** Monde de relief pour player.update (S2 §8.3) : heightAt/normalAt planète proche, sinon 0/radiale. @returns {import("../entities/player.js").PlayerWorld} */ export function createReliefWorld().
/** Bascule l'assistance de vol (V) : inverse state.flightAssist puis émet UN message (« ACTIVÉE » info / « DÉSACTIVÉE » warn, durée 1,5 s). @param {import("../entities/player.js").Player} target @returns {void} */ export function toggleFlightAssist(target).
/** Fronts montants lus AVANT poll() (S2 §9.1) : PAUSE → bascule interne, G → toggleGear, V → toggleFlightAssist ; en pause aucun front de pilotage. Renvoie vrai si le pilotage continue. @param {import("../entities/player.js").Player|null} target @param {import("../core/input.js").ShipInput|null} input @returns {boolean} */ export function readFlightFronts(target, input).
/** État de pause interne (ex-main.js `paused`). @returns {boolean} */ export function isPaused(). /** @param {boolean} v @returns {void} */ export function setPaused(v).
Constantes privées : FLIGHT_ASSIST_MESSAGES (on/off, kind info/warn), FLIGHT_ASSIST_MESSAGE_DURATION = 1.5, temporaire reliefDirection au niveau module.
main.js conserve : export { createReliefWorld, readFlightFronts, toggleFlightAssist } from "./flight_fronts.js"; (rétrocompat des imports de main.test.js) et remplace « paused = false » (l.341) par setPaused(false).

## Comportement attendu
1. flight_fronts.js ≤ 300 lignes : createReliefWorld (heightAt/normalAt via nearestPlanet + ReliefRawSim, temporaire reliefDirection module), toggleFlightAssist (messages + durée 1,5 s), readFlightFronts (fronts PAUSE/GEAR/FLIGHT_ASSIST, paused interne), isPaused/setPaused.
2. main.js ≤ 300 lignes : les trois fonctions et les constantes FA disparaissent de main.js ; la ligne de re-export des trois noms est conservée ; stepWorld appelle readFlightFronts importé depuis flight_fronts.js ; leaveWorldMode appelle setPaused(false).
3. Aucun changement de comportement : toggleFlightAssist émet un seul message par front montant ; readFlightFronts gèle les fronts de pilotage en pause ; createReliefWorld renvoie 0/radiale hors planète (position (50000,50000,50000) → heightAt 0, normalAt radiale).
4. game/tests/unit/flight_fronts.test.js (nouveau, ≤ 300 lignes) : import DIRECT depuis flight_fronts.js — toggleFlightAssist inverse flightAssist + un seul event message (kind info puis warn, duration 1.5) ; readFlightFronts : pressed(GEAR) → gearDown inversé, pressed(FLIGHT_ASSIST) → flightAssist inversé, pressed(PAUSE) → isPaused() vrai puis readFlightFronts renvoie false et les fronts G/V sont ignorés, setPaused(false) réactive ; createReliefWorld : heightAt > 0 près de Terra (ex. (0,1010,0) ≈ relief de h(0, dir)), 0 à (50000,50000,50000), normalAt radiale hors planète.
5. game/tests/unit/main.test.js NON modifié : ses imports { createReliefWorld, readFlightFronts, toggleFlightAssist } depuis main.js passent par le re-export ; tous ses tests restent verts.
6. Cas limite : readFlightFronts(null, null) → false sans exception ; toggleFlightAssist n'alloue pas d'objet message au-delà du payload émis (payload objet ponctuel autorisé, comme aujourd'hui).

## Contraintes
- Trois fichiers : game/src/main.js, game/src/flight_fronts.js, game/tests/unit/flight_fronts.test.js.
- NE PAS modifier game/tests/unit/main.test.js (rétrocompat par re-export).
- NE PAS toucher game/src/core/ (réservé) : le module vit à game/src/flight_fronts.js.
- Aucun changement de comportement ni de signature publique (main.js re-exporte les trois noms).
- Chaque fichier ≤ 300 lignes.
- Pas de cycle d'import : flight_fronts.js n'importe pas main.js (types en JSDoc import() uniquement).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] wc -l : main.js ≤ 300 (avant : 385) ET flight_fronts.js ≤ 300 ET flight_fronts.test.js ≤ 300.
- [ ] node --test tests/unit/main.test.js tests/unit/flight_fronts.test.js : tous verts (main.test.js inchangé).
- [ ] grep « export function createReliefWorld » vide dans main.js ; grep « from "./flight_fronts.js" » ≥ 2 dans main.js (re-export + import des fonctions utilisées).

## Tests attendus
- node --test game/tests/unit/main.test.js : inchangé, tous verts (imports via re-export).
- node --test game/tests/unit/flight_fronts.test.js : toggle un message (info/warn, 1,5 s), fronts G/V/PAUSE, pause gèle le pilotage, relief 0/radiale hors planète.
- Régression : main.js ≤ 300 lignes ; pas de cycle main.js ↔ flight_fronts.js (grep vide).

## Pièces jointes
- game/src/main.js
- game/tests/unit/main.test.js

## Journal
- 17/12/2026 21:47 · pilote · ticket créé
- 17/12/2026 21:47 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:50 · ouvrier · rapport : Extraction de flight_fronts.js depuis main.js (T-0060) : createReliefWorld, toggleFlightAssist, readFlightFronts, les constantes FA (FLIGHT_ASSIST_MESSAGES, durée 1,5 s), le temporaire reliefDirection et l'état paused (isPaused/setPaused) vivent désormais dans game/src/flight_fronts.js (110 lignes). main.js (300 lignes, avant 385) re-exporte les trois noms pour la rétrocompat de main.test.js, importe createReliefWorld/readFlightFronts/setPaused depuis flight_fronts.js, et leaveWorldMode appelle setPaused(false). Nouveau game/tests/unit/flight_fronts.test.js (141 lignes, 7 tests) : ba
- 17/12/2026 21:50 · usine · statut en_cours → verification
- 17/12/2026 21:50 · usine · statut verification → revue
- 17/12/2026 21:50 · usine · statut revue → termine : fusionné (T-0060#1)

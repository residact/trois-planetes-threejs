---
id: T-0056
title: "Contrat events : cause de dégâts = Ids.DamageCause numérique (documenté)"
status: termine
type: contrat
priority: 1
milestone: M1
labels: []
depends: []
files:
  - game/src/core/events.js
  - game/src/core/ids.js
  - game/tests/unit/contrats.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:41:46Z
updated: 2026-12-17T20:43:23Z
---

## Contexte
Réserve des relecteurs sur T-0049 : player.js émet cause en texte (« crash ») alors qu'EventMap déclare number et que cfg.test.js émet déjà cause: 1 / cause: 3 (numériques). Décision (pilote, journal T-0056) : la forme normative est le NUMÉRIQUE Ids.DamageCause (ids.js : CRASH 0, WATER 1, COMBAT 2, HEAT 3, PRESSURE 4), cohérente avec l'en-tête d'events.js (« les enums sont les valeurs numériques de src/core/ids.js ») ; la forme texte de T-0049 est une erreur de ticket, corrigée par T-0058. Ce contrat documente la forme et fige un test. Skill utile : architecture-jeu.

## Contrats
/** @typedef {import("./ids.js").Ids.DamageCause} DamageCauseNumber — documenter dans events.js : « cause : number = Ids.DamageCause (CRASH 0, WATER 1, COMBAT 2, HEAT 3, PRESSURE 4) ; la forme texte est OBSOLète, tout émetteur passe par Ids.DamageCause ». Champs concernés : player:damaged.cause, player:destroyed.cause, player_damaged.cause, player_destroyed.cause (type number inchangé, JSDoc complété). ids.js : commentaire DAMAGE_CAUSE complété (« forme normative de EventMap cause ; T-0049 texte = erreur corrigée par T-0058 »).

## Comportement attendu
1. events.js : JSDoc des 4 champs cause complétée avec le typedef numérique et le renvoi vers Ids.DamageCause ; aucun changement runtime (EventBus inchangé).
2. ids.js : commentaire de DAMAGE_CAUSE complété (forme normative ; extension d'une cause = ticket contrat uniquement).
3. contrats.test.js : nouveau test — events.on("player:damaged") + emit("player:damaged", {amount: 5, hp: 95, cause: Ids.DamageCause.CRASH}) → handler reçoit cause === 0 ; emit("player:destroyed", {cause: Ids.DamageCause.WATER}) → cause === 1.
4. Cas limite : un émetteur qui passe une string violerait le typedef ; le test 3 prouve la forme attendue ; aucun test existant modifié.

## Contraintes
- Trois fichiers : game/src/core/events.js, game/src/core/ids.js, game/tests/unit/contrats.test.js.
- Aucun changement runtime dans EventBus (on/off/emit/clear inchangés).
- Chaque fichier ≤ 300 lignes.
- Ne pas toucher game/src/entities/player.js (correction émetteur = T-0058).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] contrats.test.js vert : cause numérique 0 (CRASH) et 1 (WATER) reçues par les handlers.
- [ ] grep « cause » events.js : JSDoc mentionne Ids.DamageCause et « texte OBSOLète ».
- [ ] EventBus inchangé (diff limité aux commentaires/JSDoc dans events.js et ids.js).

## Tests attendus
- node --test game/tests/unit/contrats.test.js : test « cause numérique » vert (cause 0 et 1).
- Régression : tous les tests contracts.test.js existants verts.

## Pièces jointes
- game/src/core/events.js
- game/src/core/ids.js
- game/tests/unit/cfg.test.js

## Journal
- 17/12/2026 21:41 · pilote · ticket créé
- 17/12/2026 21:41 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:42 · pilote · Décision pilote : la forme normative de cause est le NUMÉRIQUE Ids.DamageCause (CRASH 0, WATER 1, COMBAT 2, HEAT 3, PRESSURE 4), et non la forme texte émise par T-0049. Preuves : en-tête d'events.js (« les enums sont les valeurs numériques de src/core/ids.js »), EventMap déclaré number, et cfg.test.js émet déjà cause: 1 / cause: 3. La forme texte de T-0049 est une erreur de mon ticket (exemple §8.3) : alignement de l'émetteur par T-0058, après scission T-0057. Aucun consommateur de cause n'existe encore (grep : seul player.js émet), donc aucun risque de régression de fusion.
- 17/12/2026 21:43 · ouvrier · rapport : Contrat T-0056 : la cause de dégâts des événements joueur est le numérique Ids.DamageCause. events.js : JSDoc du typedef EventMap complétée (les 4 champs cause — player:damaged, player:destroyed, player_damaged, player_destroyed — documentés « cause : number = Ids.DamageCause (CRASH 0, WATER 1, COMBAT 2, HEAT 3, PRESSURE 4) ; forme texte OBSOLète ») + typedef exporté DamageCauseNumber ; EventBus inchangé (aucune ligne runtime modifiée). ids.js : commentaire de DAMAGE_CAUSE complété (forme normative de EventMap, T-0049 texte = erreur corrigée par T-0058, extension = ticket contrat uni
- 17/12/2026 21:43 · usine · statut en_cours → verification
- 17/12/2026 21:43 · usine · statut verification → revue
- 17/12/2026 21:43 · usine · statut revue → termine : fusionné (T-0056#1)

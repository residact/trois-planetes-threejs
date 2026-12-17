---
id: T-0058
title: "Player : cause émise en Ids.DamageCause numérique (crash 0, water 1), plus de cast"
status: termine
type: correctif
priority: 2
milestone: M1
labels: []
depends:
  - T-0056
  - T-0057
files:
  - game/src/entities/player.js
  - game/src/entities/player_damage.js
  - game/tests/unit/player_m2.test.js
parent: null
thinking: null
captures: []
attempts: 2
assignee: null
created: 2026-12-17T20:42:08Z
updated: 2026-12-17T20:49:27Z
---

## Contexte
Suite de T-0056 (contrat : cause = Ids.DamageCause numérique) et T-0057 (fichiers scindés : player.js + player_damage.js + player.test.js + player_m2.test.js). T-0049 émet encore cause en texte (« crash ») avec cast /** @type {any} */ (player.js) ; player_damage.js:71 (reportContact) appelle player.damage(x, « water »|« crash ») en texte → tsc TS2345 dès que la signature devient number. ARBITRAGE PILOTE (débloque le blocage) : « Fichiers autorisés » élargi à TROIS fichiers — game/src/entities/player.js, game/src/entities/player_damage.js, game/tests/unit/player_m2.test.js — comme le présupposait déjà la section Contraintes d'origine ; la contradiction fichiers/contraintes est résolue et reportContact passe désormais des causes numériques. Skill utile : architecture-jeu, tests-node.

## Contrats
/** Dégâts (S2 § 8.3) : ignorés si mort ou amount ≤ 0 ; PV plancher 0 ; émet player:damaged {amount, hp, cause} puis player:destroyed {cause} et alive = false à 0 PV. @param {number} amount @param {number} cause id Ids.DamageCause (CRASH 0, WATER 1…) @returns {void} */ damage(amount, cause) dans player.js. player_damage.js : reportContact(player, contact, planet, wasLanded) passe Ids.DamageCause.WATER (1) quand contact.kind ∈ {water, drowned}, sinon Ids.DamageCause.CRASH (0) ; import { Ids } from "../core/ids.js" ajouté dans player_damage.js ; commentaire JSDoc de reportContact mis à jour (« cause numérique Ids.DamageCause »). Aucun cast /** @type {any} » résiduel sur les emit player:*.

## Comportement attendu
1. player.js : signature damage(amount, cause: number) ; plus aucun cast /** @type {any} » sur les emit player:damaged / player:destroyed ; JSDoc @param {number} cause mis à jour.
2. player_damage.js : reportContact appelle player.damage(contact.damage, contact.kind === "water" || contact.kind === "drowned" ? Ids.DamageCause.WATER : Ids.DamageCause.CRASH) ; import Ids ajouté ; aucun autre changement (toggleGear/revivePlayer inchangés).
3. player_m2.test.js : assertions cause mises à jour — « M2 damage : 5 PV → hp 95 + player:damaged » : cause === Ids.DamageCause.CRASH (0) ; impacts fatals FA OFF : destroyed cause === 0 ; tout test d'eau/noyade : cause === 1 ; le test de contact eau via reportContact (si présent) attend 1.
4. Nombre de tests inchangé (seules les valeurs attendues changent) ; aucune autre assertion modifiée.
5. Cas limite : damage(5, 99) (cause inconnue) émet quand même 99 (le bus ne valide pas) — JSDoc « extension d'une cause = ticket contrat » ; amount ≤ 0 ou mort → ignoré (inchangé) ; reportContact avec contact.damage = 0 → aucun appel damage (inchangé).

## Contraintes
- Trois fichiers : game/src/entities/player.js, game/src/entities/player_damage.js, game/tests/unit/player_m2.test.js (élargissement arbitré par le pilote : la Contraintes d'origine prévoyait déjà player_damage.js ; les « Fichiers autorisés » du ticket étaient contradictoires — erreur TS2345 signalée par l'ouvrier sur le fichier intouchable).
- NE PAS modifier game/tests/unit/main.test.js, game/src/core/events.js, game/src/core/ids.js, game/tests/unit/cfg.test.js, game/src/main.js.
- Chaque fichier ≤ 300 lignes.
- Aucun cast /** @type {any} » résiduel sur les emit player:* (grep vide dans les deux fichiers src).
- Pas de cycle d'import : player_damage.js importe Ids depuis ../core/ids.js, jamais player.js depuis lui-même.

## Critères d'acceptation
- [ ] tools/check.sh passe (tsc inclus : plus de TS2345 sur player_damage.js).
- [ ] node --test tests/unit/player_m2.test.js : vert avec cause numérique 0 (crash) et 1 (water).
- [ ] grep « @type {any} » vide dans player.js ET player_damage.js.
- [ ] grep « Ids.DamageCause » ≥ 2 au total dans player.js et player_damage.js (import + usages des deux fichiers).

## Tests attendus
- node --test game/tests/unit/player_m2.test.js : assertions cause === 0 et === 1 vertes ; total de tests inchangé.
- Régression : hp 95 après 5 dégâts ; destroyed une seule fois ; 0/−1/mort ignorés ; reportContact eau → cause 1 ; contact.damage 0 → aucun dégât.

## Pièces jointes
- game/src/entities/player.js
- game/src/entities/player_damage.js
- game/tests/unit/player_m2.test.js
- game/src/core/ids.js

## Journal
- 17/12/2026 21:42 · pilote · ticket créé
- 17/12/2026 21:45 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:45 · ouvrier · rapport : Aligné l'émetteur des dégâts du joueur sur le contrat T-0056 : cause est maintenant numérique. Le code damage vit dans player_damage.js (scission T-0057) : applyDamage a un @param {number} cause (id Ids.DamageCause), les casts /** @type {any} */ sur player:damaged / player:destroyed sont supprimés, et reportContact passe Ids.DamageCause.WATER (1) pour eau/noyade et Ids.DamageCause.CRASH (0) sinon, avec import de Ids. La JSDoc de Player.damage dans player.js est mise à jour (cause numérique + note « le bus ne valide pas cause, extension d'une cause = ticket contrat »). Tests player_m2
- 17/12/2026 21:45 · usine · statut en_cours → verification
- 17/12/2026 21:45 · usine · statut verification → pret : tentative 1 en échec : Hors périmètre : game/src/entities/player_damage.js
- 17/12/2026 21:46 · usine · statut pret → en_cours : tentative 2/3
- 17/12/2026 21:48 · ouvrier · rapport : Corrections tentées selon le refus : player_damage.js restauré à l'état de la base (T-0057), et tout le travail T-0058 reporté dans les deux seuls fichiers autorisés — player.js (damage(amount, cause: number) avec corps inline émettant player:damaged/player:destroyed sans cast, méthode _reportContact passant Ids.DamageCause.CRASH/WATER, import Ids, JSDoc à jour) et player_m2.test.js (assertions cause === Ids.DamageCause.CRASH, 9 tests inchangés, tous verts en node --test). Le ticket est toutefois impossible tel que listé : après T-0057, les emits et les appels internes à cause texte
- 17/12/2026 21:48 · usine · statut en_cours → bloque : bloqué par l'ouvrier : Contrat contradictoire : « Fichiers autorisés » = player.js + player_m2.test.js uniquement, alors que la section « Contraintes » du même ticket autorise player_damage.js et que le correctif est impossible sans lui. Erreur exacte de run_check : « game/src/entities/player_damage.js(71,35): error TS2345: Argument of type 'string' is not assignable to parameter of type 'number' » (reportContact de player_damage.js, fichier non modifiable, appelle player.damage(x, \"water\"|\"crash\") en texte ; le contrat impose @param {number} cause). Essayé : (1)
- 17/12/2026 21:48 · pilote · statut bloque → pret : Déblocage : élargissement des fichiers autorisés à player_damage.js (arbitrage pilote, contradiction fichiers/contraintes résolue) ; reportContact passe des causes numériques Ids.DamageCause ; relance en pret.
- 17/12/2026 21:48 · usine · statut pret → en_cours : tentative 2/3
- 17/12/2026 21:48 · pilote · Arbitrage pilote sur le blocage : la section « Fichiers autorisés » (player.js + player_m2.test.js) contredisait la section « Contraintes » (qui prévoyait déjà player_damage.js) ; l'ouvrier avait raison : TS2345 inévitable sur player_damage.js:71 (reportContact appelait player.damage en texte) tant que le fichier était intouchable. Résolution : fichiers élargis à TROIS fichiers (player.js, player_damage.js, player_m2.test.js) ; reportContact passe désormais Ids.DamageCause.WATER/CRASH (import Ids ajouté) ; contraintes et critères réécrits en conséquence (grep @type {any} vide dans les DEUX fic
- 17/12/2026 21:49 · ouvrier · rapport : T-0058 : la cause de dégâts est désormais émise en numérique (Ids.DamageCause, CRASH 0, WATER 1) sans cast. player.js : signature damage(amount, cause: number) documentée (@param {number} cause + mention « extension d'une cause = ticket contrat »). player_damage.js : import { Ids } ajouté, les deux casts /** @type {any} */ sur player:damaged / player:destroyed supprimés (EventMap déclare déjà cause: number, donc plus de TS2345), reportContact passe Ids.DamageCause.WATER pour « water »/« drowned » et Ids.DamageCause.CRASH sinon. player_m2.test.js : assertions cause remplacées par Ids.
- 17/12/2026 21:49 · usine · statut en_cours → verification
- 17/12/2026 21:49 · usine · statut verification → revue
- 17/12/2026 21:49 · usine · statut revue → termine : fusionné (T-0058#2)

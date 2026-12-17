---
id: T-0058
title: "Player : cause émise en Ids.DamageCause numérique (crash 0, water 1), plus de cast"
status: pret
type: correctif
priority: 2
milestone: M1
labels: []
depends:
  - T-0056
  - T-0057
files:
  - game/src/entities/player.js
  - game/tests/unit/player_m2.test.js
parent: null
thinking: null
captures: []
attempts: 0
assignee: ouvrier
created: 2026-12-17T20:42:08Z
updated: 2026-12-17T20:42:08Z
---

## Contexte
Suite de T-0056 (contrat : cause = Ids.DamageCause numérique) et T-0057 (fichiers scindés) : player.js émet encore cause en texte (« crash ») avec un cast /** @type {any} */ (player.js:112-116) alors qu'EventMap et cfg.test.js utilisent le numérique. Ce ticket aligne l'émetteur sur le contrat : damage(amount, cause: number) avec cause = Ids.DamageCause.CRASH (0) ou Ids.DamageCause.WATER (1) ; suppression des casts any ; JSDoc @param {number} cause mis à jour. Skill utile : architecture-jeu, tests-node.

## Contrats
/** Dégâts (S2 § 8.3) : ignorés si mort ou amount ≤ 0 ; PV plancher 0 ; émet player:damaged {amount, hp, cause} puis player:destroyed {cause} et alive = false à 0 PV. @param {number} amount @param {number} cause id Ids.DamageCause (CRASH 0, WATER 1…) @returns {void} */ damage(amount, cause). Appels internes : contact sol/ventre → Ids.DamageCause.CRASH ; noyade/eau → Ids.DamageCause.WATER. Import : import { Ids } from "../core/ids.js".

## Comportement attendu
1. player.js : signature damage(amount, cause: number) ; plus aucun /** @type {any} */ sur les emit player:damaged / player:destroyed ; les appels internes passent Ids.DamageCause.CRASH (0) pour crash/impact/ventre et Ids.DamageCause.WATER (1) pour l'eau/noyade.
2. player_m2.test.js : assertions cause mises à jour — test « M2 damage : 5 PV → hp 95 + player:damaged » : cause === Ids.DamageCause.CRASH (0) ; test impacts fatals FA OFF : destroyed cause === 0 ; tout test d'eau/noyade : cause === 1.
3. Nombre de tests inchangé (seules les valeurs attendues changent) ; aucune autre assertion modifiée.
4. Cas limite : damage(5, 99) (cause inconnue) émet quand même 99 (le bus ne valide pas) — documenté en JSDoc « extension d'une cause = ticket contrat » ; amount ≤ 0 ou mort → ignoré (inchangé).

## Contraintes
- Deux fichiers : game/src/entities/player.js (ou player_damage.js si la logique y est après T-0057 : dans ce cas lister les deux ? NON — un seul des deux selon l'emplacement du code damage après scission ; l'ouvrier liste player.js et player_damage.js si nécessaire, max 3 fichiers au total avec le test).
- Correction simplifiée : fichiers autorisés = game/src/entities/player.js, game/src/entities/player_damage.js, game/tests/unit/player_m2.test.js (l'ouvrier n'en modifie que le nécessaire).
- Ne pas modifier events.js, ids.js, cfg.test.js, player.test.js.
- Chaque fichier ≤ 300 lignes.
- Aucun cast /** @type {any} » résiduel sur les emit player:* (grep vide).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/player_m2.test.js : vert avec cause numérique 0 (crash) et 1 (water).
- [ ] grep « @type {any} » vide dans player.js et player_damage.js.
- [ ] grep « Ids.DamageCause » ≥ 2 dans player.js (import + usages).

## Tests attendus
- node --test game/tests/unit/player_m2.test.js : assertions cause === 0 et === 1 vertes ; total de tests inchangé.
- Régression : hp 95 après 5 dégâts ; destroyed une seule fois ; 0/−1/mort ignorés.

## Pièces jointes
- game/src/entities/player.js
- game/tests/unit/player_m2.test.js
- game/src/core/ids.js

## Journal
- 17/12/2026 21:42 · pilote · ticket créé

---
id: T-0084
title: "Contrat cfg : newline final dans game/src/core/cfg.js (réserve T-0083)"
status: termine
type: contrat
priority: 2
milestone: M1
labels: []
depends:
  - T-0083
files:
  - game/src/core/cfg.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T16:23:33Z
updated: 2026-12-18T16:24:57Z
---

## Contexte
Réserve non bloquante des relecteurs sur T-0083 (lot C du découpage cfg.js, livré) : game/src/core/cfg.js se termine SANS newline de fin de fichier (diff « \ No newline at end of file ») — cosmétique, ESLint passe, mais la convention du dépôt (newline final, cf. T-0072 pour les tests assets) s'applique. Type « contrat » car game/src/core/ est réservé aux types contrat/integration ; un seul fichier, aucun changement de contenu logique. Skill utile : architecture-jeu.

## Contrats
game/src/core/cfg.js : le fichier se termine par « \n » (dernier octet) ; contenu par ailleurs IDENTIQUE octet à octet (aucun changement de clé, de valeur ni de commentaire) ; la façade ré-assemble toujours les 43 clés Cfg existantes depuis les 6 modules extraits (cfg_core, cfg_space, cfg_ship, cfg_game, cfg_base, cfg_meta).

## Comportement attendu
1. Ajout du newline final uniquement — aucun autre octet modifié.
2. Cas limite : vérification tail -c 1 | od -c : 1 octet « \n ».
3. Régression : node --test complet vert ; cfg.test.js et contrats.test.js inchangés ; headless j1_spawn.json code 0.

## Contraintes
- Un seul fichier : game/src/core/cfg.js (fichier réservé — type contrat).
- NE PAS toucher les 6 modules extraits.
- Diff limité à la dernière ligne (newline ajouté) : aucune ligne de contenu modifiée.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] tail -c 1 game/src/core/cfg.js | od -c : dernier octet « \n ».
- [ ] git diff : aucune ligne de contenu modifiée (seul le newline final ajouté) ; node --test complet vert.

## Tests attendus
- node --test game/tests/unit/cfg.test.js : vert, comptes inchangés (43 clés Cfg).
- Régression : node --test complet vert ; headless game/scenarios/j1_spawn.json code 0.

## Pièces jointes
- game/src/core/cfg.js

## Journal
- 18/12/2026 17:23 · pilote · ticket créé
- 18/12/2026 17:23 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 17:24 · ouvrier · rapport : Ajout du newline final manquant dans game/src/core/cfg.js (seul octet ajouté ; `tail -c 3 | od -c` donne `) ; \n`). Le diff git est limité à la dernière ligne (« \ No newline at end of file » → newline ajouté), contenu strictement identique par ailleurs. Vérifications : node --test complet vert (358 pass, cfg.test.js et contrats.test.js inchangés, 43 clés Cfg intactes), run_check OK (tsc, eslint, noms obsolètes, modules chromium), scénario headless j1_spawn.json code 0 sans failure.
- 18/12/2026 17:24 · usine · statut en_cours → verification
- 18/12/2026 17:24 · usine · statut verification → revue
- 18/12/2026 17:24 · usine · statut revue → termine : fusionné (T-0084#1)

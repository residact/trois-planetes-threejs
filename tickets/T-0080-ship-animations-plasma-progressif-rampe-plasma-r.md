---
id: T-0080
title: "ship_animations : plasma progressif (rampe PLASMA_RATE × dt) + tests"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0077
  - T-0078
  - T-0079
files:
  - game/src/entities/ship_animations.js
  - game/tests/unit/ship_animations.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-18T13:58:31Z
updated: 2026-12-18T16:21:30Z
---

## Contexte
Retour humain : « le plasma doit etre progressif ». Actuel : computeShipAnim renvoie un plasma DISCRET (0 / 0,5 / 1) et ship_rig.js fige action.time = plasma × duration → pop visuel d'un cran à l'autre. Le contrat T-0079 ajoute Cfg.Ship.ANIM.PLASMA_RATE = 2 (par seconde). La rampe se fait dans computeShipAnim (module PUR, out réutilisé : la valeur courante est relue dans out.plasma avant réécriture). Attention : T-0078 (freinage yaw π) touche le MÊME fichier → dépendance posée pour sérialiser. Skill utile : tests-node.

## Contrats
game/src/entities/ship_animations.js : dans computeShipAnim, la cible plasma reste DISCRÈTE (mort → 0 ; sinon thrust/boost → T_OFF 0 / T_NORMAL 0,5 / T_BOOST 1 selon f, l, boost) mais la valeur ÉCRITE dans out.plasma est la rampe : out.plasma = clamp(out.plasma + sign(cible − courant) × min(|cible − courant|, Cfg.Ship.ANIM.PLASMA_RATE × dt)) ; dt ≤ 0 → out.plasma inchangé ; aucune allocation (lecture/écriture dans out existant). Commentaire d'en-tête mis à jour (« plasma rampé à PLASMA_RATE × dt, gimbal à GIMBAL_RATE × dt »). Module PUR conservé. game/tests/unit/ship_animations.test.js : nouveaux/updated tests : (1) rampe montée : de 0 vers cible 0,5, dt 0.1 → 0.2 ; dt 0.5 → 0.5 (saturée) ; (2) rampe boost : cible 1 depuis 0, dt 0.25 → 0.5 ; (3) extinction : de 0.5 vers 0, dt 0.1 → 0.4 ; dt 1 → 0 ; (4) dt ≤ 0 → inchangé ; (5) mort → rampe vers 0 (cible 0), pas de saut immédiat ; assertions yaw freinage = Math.PI conservées (T-0078) ; aucun autre test modifié.

## Comportement attendu
1. Chiffres : rate = 2 ; de 0 vers 0,5 à dt 0.1 → delta 0.2 → out.plasma 0.2 ; à dt 0.5 → delta 1 saturé → 0.5.
2. De 0 vers 1 (boost) à dt 0.25 → delta 0.5 → 0.5 ; deux appels → 1.
3. Extinction de 0.5 vers 0 à dt 0.1 → 0.4 ; à dt 1 → 0 (jamais négatif, clamp).
4. Cas limites : dt = 0 → inchangé ; dt < 0 → inchangé ; cible atteinte → delta 0 (stabilité) ; mort : cible 0 avec rampe (pas de saut), floatSpeed inchangé (0 immédiat conservé).
5. out réutilisé : même référence entre appels (identité testée).
6. Régression : gimbal inchangé (cibles ±GIMBAL_MAX, freinage +Math.PI via T-0078), train gear = gearDown ? 0 : 1.

## Contraintes
- Deux fichiers uniquement : ship_animations.js et ship_animations.test.js.
- NE PAS toucher game/src/entities/ship_rig.js (il lit déjà out.plasma) ni game/src/core/cfg.js (T-0079).
- Chaque fichier ≤ 300 lignes ; module PUR (aucun import three, aucune allocation par appel).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] node --test tests/unit/ship_animations.test.js vert : 5 assertions de rampe ajoutées/mises à jour (0.2 / 0.5 saturé / 0.5 puis 1 / 0.4 / 0), comptes cohérents.
- [ ] grep « PLASMA_RATE » ≥ 1 dans ship_animations.js ; grep « three » vide (module pur).
- [ ] Les 15 tests existants restent verts hormis les assertions plasma mises à jour ; yaw freinage = π conservé.

## Tests attendus
- node --test game/tests/unit/ship_animations.test.js : vert (rampe montée/extinction/boost, dt ≤ 0, identité out).
- Régression : node --test complet vert ; headless game/scenarios/j2_plasma.json code 0 (plasma rampé, capture inchangée dans l'ensemble).

## Pièces jointes
- game/src/entities/ship_animations.js
- game/tests/unit/ship_animations.test.js

## Journal
- 18/12/2026 14:58 · pilote · ticket créé
- 18/12/2026 15:37 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 15:54 · usine · statut en_cours → bloque : Le moteur du modèle n'a pas répondu après 6 relances (unanswered: faulted) — vérifie la RAM/le GPU, puis « Relancer ». — corrige puis « Relancer ».
- 18/12/2026 17:18 · humain · statut bloque → en_cours : repris à l'étape « travail »
- 18/12/2026 17:19 · ouvrier · rapport : Plasma progressif implémenté dans computeShipAnim (game/src/entities/ship_animations.js) : la cible reste discrète (T_OFF/T_NORMAL/T_BOOST selon état, poussée, boost) mais out.plasma est écrit par rampe linéaire saturée : approach(out.plasma, cible, PLASMA_RATE × dt) borné à [0,1] ; dt ≤ 0 → inchangé ; module PUR conservé (aucun import three, aucune allocation, out réutilisé). En-tête et JSDoc mis à jour (« plasma rampé à PLASMA_RATE × dt, gimbal à GIMBAL_RATE × dt »). Tests : rampe montée (0→0.2 à dt 0.1, saturation 0.5 à dt 0.5), boost (0.5 puis 1), extinction (0.3 puis 0), dt ≤ 0
- 18/12/2026 17:19 · usine · statut en_cours → verification
- 18/12/2026 17:19 · usine · statut verification → revue
- 18/12/2026 17:20 · usine · réserves non bloquantes transmises au pilote (1)
- 18/12/2026 17:20 · usine · statut revue → termine : fusionné (T-0080#1)
- 18/12/2026 17:21 · pilote · Réserve non bloquante des relecteurs traitée — ERREUR D'EXEMPLE DANS LE TICKET, pas dans le test : le § Comportement 3 indiquait « extinction 0,5 → 0, dt 0.1 → 0.4 » alors que la formule normative du contrat (delta = PLASMA_RATE × dt = 2 × 0.1 = 0.2 ; 0.5 − 0.2 = 0.3) et l'exemple 1 du même ticket donnent 0.3. Le choix de l'ouvrier (formule à la lettre, écart documenté en commentaire ligne 45 de ship_animations.test.js) est CORRECT ; le test à 0.4 aurait échoué. Correction demandée aux relecteurs = correction de l'exemple du ticket : faite ici (journal) et reprise chiffrée en 0,3 dans la fiche

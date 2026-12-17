---
id: T-0035
title: "Testbed : remplacer le test tautologique de détermination par des ancres"
status: termine
type: correctif
priority: 3
milestone: M1
labels: []
depends:
  - T-0024
files:
  - game/tests/unit/testbed.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T16:14:22Z
updated: 2026-12-17T16:15:04Z
---

## Contexte
Jalon M1, dette de relecture du ticket T-0024 (accepté). Réserve : le test « heightAt est déterministe : même instance, même appel » (l.59) est un motif f(x)===f(x) — il passe pour toute implémentation, correcte ou non. Non bloquant car redondant (le test voisin l.62-72 prouve déjà détermination ET sensibilité à la graine de façon non tautologique), mais le remplacer par des ancres meaningful est suggéré par le relecteur. Ticket TEST SEUL : aucun fichier src/ modifié. Skill utile : tests-node.

## Contrats
Fichier fusionné game/tests/unit/testbed.test.js (T-0024) — node --test, imports du banc d'essai (game/src/testbed/testbed.js) et de Cfg. Tests existants conservés, SAUF le test tautologique l.59 qui est remplacé.
Valeurs Cfg.Testbed : RELIEF_AMPLITUDE 60, FLAT_RADIUS 300, FLAT_BLEND 200, SEED 7, RUNWAY_LENGTH 600.
Le banc aplati le terrain dans FLAT_RADIUS : heightAt(x,y) = 0 (± 1e-9) pour tout point à distance ≤ FLAT_RADIUS du centre, et |heightAt| ≤ RELIEF_AMPLITUDE partout.

## Comportement attendu
1. SUPPRIMER le test tautologique « heightAt est déterministe : même instance, même appel » (l.59).
2. Le remplacer par trois ancres non tautologiques : (a) borne d'amplitude — pour 200 points échantillonnés (grille + (640,-520)), |heightAt(x,y)| ≤ Cfg.Testbed.RELIEF_AMPLITUDE 60 + 1e-9 et valeur finie ; (b) zone plate — heightAt(x,y) = 0 ± 1e-9 pour des points à distance ≤ FLAT_RADIUS 300 du centre (ex. (0,0), (200,0), (0,−300)) ; (c) valeur dorée — heightAt(640,-520) comparée à une valeur fixe documentée (calculée UNE fois avec SEED 7, RELEXION : la valeur est recopiée dans le test avec un commentaire « valeur dorée T-0024, ancre de régression » — si elle change, c'est un changement de comportement visible, pas une mise à jour silencieuse).
3. Ne modifier AUCUN autre test ni fichier ; les tests voisins (détermination entre instances, sensibilité à la graine) restent tels quels.
4. Cas limites : points exactement à la frontière FLAT_RADIUS (300) et FLAT_RADIUS+FLAT_BLEND (500) — hauteur finite, dans la borne d'amplitude.

## Contraintes
- TEST SEUL : aucun fichier src/ modifié.
- Si une ancre échoue (ex. la zone plate n'est pas plate), NE PAS assouplir le test : le ticket devient bloqué et le journal explique l'écart.
- La valeur dorée porte un commentaire la documentant comme ancre.
- Commentaires en français.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] testbed.test.js ne contient plus de motif f(x)===f(x) ; contient les 3 ancres (amplitude, zone plate, valeur dorée) ; tous verts.
- [ ] Aucun fichier src/ modifié (git diff limité au test).

## Tests attendus
- testbed.test.js : 200 points → |heightAt| ≤ 60 + 1e-9, finis.
- testbed.test.js : heightAt(0,0), (200,0), (0,−300) = 0 ± 1e-9 (zone plate FLAT_RADIUS 300).
- testbed.test.js : |heightAt(640,-520) − VALEUR_DORÉE| < 1e-9 (valeur documentée en commentaire).
- testbed.test.js : les tests existants (détermination inter-instances, graine) restent verts sans modification.

## Pièces jointes
- game/tests/unit/testbed.test.js (fusionné, lignes 59-72 signalées)
- rapport de relecture T-0024
- game/src/core/cfg.js bloc Testbed

## Journal
- 17/12/2026 17:14 · pilote · ticket créé
- 17/12/2026 17:14 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 17:14 · ouvrier · rapport : Remplacé le test tautologique « heightAt est déterministe : même instance, même appel » de game/tests/unit/testbed.test.js par trois ancres non tautologiques : (a) borne d'amplitude sur 200 points (grille 20×10 avec le point (640,−520) en dernière position) — |heightAt| ≤ RELIEF_AMPLITUDE + 1e-9 et valeur finie ; (b) zone plate — heightAt = 0 ± 1e-9 en (0,0), (200,0), (0,−300) et exactement à la frontière FLAT_RADIUS (300,0), (0,300) ; (c) valeur dorée heightAt(640,−520) = 38.741262463999995 ± 1e-9, documentée en commentaire comme ancre de régression T-0024. Ajout d'un test des cas l
- 17/12/2026 17:14 · usine · statut en_cours → verification
- 17/12/2026 17:14 · usine · statut verification → revue
- 17/12/2026 17:15 · usine · statut revue → termine : fusionné (T-0035#1)

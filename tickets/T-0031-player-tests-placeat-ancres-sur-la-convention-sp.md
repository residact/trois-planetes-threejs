---
id: T-0031
title: "Player : tests placeAt ancrés sur la convention sphérique (S1 § 5)"
status: termine
type: correctif
priority: 3
milestone: M1
labels: []
depends:
  - T-0022
files:
  - game/tests/unit/player.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:48:01Z
updated: 2026-12-17T15:48:59Z
---

## Contexte
Jalon M1, dette de relecture du ticket T-0022 (accepté). Réserve : les tests placeAt (lignes 81-86) recopient la formule lat/lon → direction de l'implémentation — la convention sphérique elle-même n'est pas ancrée indépendamment (un sin/cos inversé dans player.js passerait les tests). La convention de référence est S1 § 5 : up = (cos lat × sin lon, sin lat, cos lat × cos lon). Ticket TEST SEUL : aucun fichier src/ modifié. Skill utile : tests-node.

## Contrats
Fichier fusionné game/tests/unit/player.test.js (T-0022) — node --test, imports de ../src/entities/player.js et des types. Tests existants conservés.
Player.placeAt(planet, altitude, latDeg, lonDeg) place le vaisseau à (RADIUS 1000 + max(relief,0) + altitude) × up + centre, quaternion = tangentBasis(up) ; S1 § 5 : up = (cos lat × sin lon, sin lat, cos lat × cos lon) ; nord = projection de (0,1,0), repli (0,0,−1) si |up.y| > 0,99.

## Comportement attendu
1. Ajouter des cas ANCRÉS sur la convention sphérique, avec des valeurs calculées À MAIN depuis la formule S1 § 5 (pas recopiées de l'implémentation) : (a) placeAt(0, 100, 90, 0) → latitude 90° : up = (0, 1, 0) → position.y ≈ 1000 + max(relief,0) + 100 et x, z ≈ 0 ; (b) placeAt(0, 100, 0, 0) → up = (0, 0, 1) → position.z ≈ hauteur, x ≈ y ≈ 0 ; (c) placeAt(0, 100, 0, 90) → up = (1, 0, 0) → position.x ≈ hauteur.
2. Ancrer aussi le nez : au pôle (cas a), |up.y| = 1 > 0,99 → nord de repli (0,0,−1) : l'axe avant du quaternion (0,0,1 tourné) ≈ (0,0,−1).
3. Chaque test porte un commentaire citant S1 § 5 et la valeur attendue calculée à la main.
4. Ne modifier AUCUN autre fichier ; les tests existants restent verts.

## Contraintes
- TEST SEUL : aucun fichier src/ modifié.
- Si un cas ancré échoue (convention inversée dans player.js), NE PAS assouplir le test : le ticket devient bloqué et le journal explique l'écart.
- Commentaires en français.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] player.test.js contient au moins 3 cas ancrés (pôle, lon 0, lon 90) avec valeurs calculées depuis S1 § 5 et commentaire de référence ; tous verts.
- [ ] Aucun fichier src/ modifié (git diff limité au test).

## Tests attendus
- player.test.js : placeAt(0, 100, 90, 0) → position.y ≈ 1000 + max(ReliefRawSim.heightAt(dir), 0) + 100 ± 0,01, |x|, |z| ≤ 0,01.
- player.test.js : placeAt(0, 100, 0, 0) → position.z ≈ hauteur, |x|, |y| ≤ 0,01 ; placeAt(0, 100, 0, 90) → position.x ≈ hauteur.
- player.test.js : au pôle, l'avant du quaternion ≈ (0,0,−1) (repli nord S1 § 5).

## Pièces jointes
- docs/reference/trois-planetes/specs/S1-monde-rendu.md § 5
- game/tests/unit/player.test.js (fusionné, lignes 81-86 signalées)
- rapport de relecture T-0022

## Journal
- 17/12/2026 16:48 · pilote · ticket créé
- 17/12/2026 16:48 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:48 · ouvrier · rapport : Ajouté à game/tests/unit/player.test.js 3 tests ancrés sur la convention sphérique S1 § 5 avec des valeurs calculées à la main (pas recopiées de l'implémentation) : (a) placeAt(0, 100, 90, 0) → up = (0,1,0), y ≈ 1000 + max(relief,0) + 100, |x|,|z| ≤ 0,01, et ancrage du nez au pôle (avant ≈ (0,0,−1), repli |up.y| > 0,99) ; (b) placeAt(0, 100, 0, 0) → up = (0,0,1), z ≈ hauteur ; (c) placeAt(0, 100, 0, 90) → up = (1,0,0), x ≈ hauteur. Chaque test porte un commentaire français citant S1 § 5 et la valeur attendue calculée à la main. Les tests existants restent verts, aucun fichier src/ mo
- 17/12/2026 16:48 · usine · statut en_cours → verification
- 17/12/2026 16:48 · usine · statut verification → revue
- 17/12/2026 16:48 · usine · statut revue → termine : fusionné (T-0031#1)

---
id: T-0009
title: "Modèle vaisseau joueur S-32 Kite : passe 1 (volume, dimensions, ancrages)"
status: termine
type: asset
priority: 2
milestone: M1
labels: []
depends: []
files:
  - game/assets/sculta/player_ship.sculta
  - game/assets/models/player_ship.glb
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:26:57Z
updated: 2026-12-17T15:32:58Z
---

## Contexte
Jalon M1. Vaisseau vu en permanence à la 3e personne. Spécification : docs/reference/trois-planetes/specs/S5-assets-3d.md § 3.1 (passe S5-T02 : volume + dimensions ; la fidélité Kite S5-T03 est remise plus tard — les images de référence assets/reference/kite/ ne sont pas dans le dépôt). Œuvre dérivée du S-32 Kite de madashstudio (CC BY 4.0) : AUCUNE inscription, AUCUNE gueule de requin (crédit conservé à l'écran, ticket M3). Skill utile : assets-3d (chaîne sculta → tools/asset.sh → .glb).

## Contrats
Repère jeu glTF : +Z avant (nez), +Y haut, −X droite. Correspondance sculta : (x, y, z)_sculta → (x, z, −y)_jeu.
Dimensions cibles (§ 3.1) : envergure 12,48 m × hauteur 2,84 m × longueur 8,70 m ; bbox jeu x ∈ [−6,24 ; 6,24], y ∈ [−0,60 ; +2,24], z ∈ [−4,35 ; 4,35].
Points d'attache (jeu) : tuyères (±0,48 ; 0 ; −4,30) rayon 0,32 (disque émissif à z ≈ −4,30) ; montage nacelles (±3,4 ; −0,03 ; −0,08) ; train avant (0 ; −0,55 ; +2,40) ; trains principaux (±1,3 ; −0,55 ; −0,90) ; ventre à y = −0,60 autour des ancrages.

## Comportement attendu
1. Écrire game/assets/sculta/player_ship.sculta : fuselage « raie manta » (nez arrondi à z = +4,35, ventre plat y = −0,60, dos bombé), aile unique par côté en flèche (corde d'emplanture ~4 m, saumon ~2 m, épaisseur 0,15 m), verrière facettée au premier tiers, deux dérives inclinées ~30° vers l'extérieur (sommet y = +2,24), deux nacelles réacteurs arrière (rayon 0,44, x = ±0,48), tuyères creuses sombres avec disque émissif.
2. Matériaux : hull, glass, dark, thruster, stripe (5 max). Budget passe 1 : ≤ 4 000 triangles.
3. Générer game/assets/models/player_ship.glb via tools/asset.sh (skill assets-3d) ; AUCUNE rotation au chargement.
4. Vérifier la bbox du .glb : x ±6,24 / y −0,60..+2,24 / z ±4,35, tolérance ±0,05 m ; nez vers +Z.
5. Pas de texte, pas d'inscriptions, pas de gueule de requin (déclaration CC BY 4.0).

## Contraintes
- Seuls les deux fichiers listés sont écrits.
- Ne pas modifier la coque pour les fenêtres de nacelles (viennent au jalon M3).
- Pivot au centre de masse ; origine ≈ ventre + 0,6 m.
- Commentaires sculta en français.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] player_ship.glb existe et se charge (GLTFLoader) ; bbox dans la tolérance ±0,05 m des cotes § 3.1 ; nez vers +Z.
- [ ] Le .glb contient au plus 5 matériaux nommés et ≤ 4 000 triangles ; aucun mesh avec inscription ni gueule de requin.

## Tests attendus
- Pas de test node --test : vérification par tools/asset.sh, lecture de la bbox du .glb et contrôle visuel (aperçu du skill assets-3d).

## Pièces jointes
- docs/reference/trois-planetes/specs/S5-assets-3d.md § 3.1
- game/src/core/assets.js (MODELS contient player_ship)

## Journal
- 17/12/2026 16:26 · pilote · ticket créé
- 17/12/2026 16:29 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:32 · ouvrier · rapport : Écrit game/assets/sculta/player_ship.sculta (passe 1 du S-32 Kite) et généré game/assets/models/player_ship.glb via tools/asset.sh. Le modèle comprend : fuselage « raie manta » en loft de 11 sections (nez arrondi à z jeu +4,35, ventre plat y = −0,60, dos bombé), verrière facettée 1,5 × 1,95 × 0,48 m au premier tiers, deux prises d'air sombres, ailes en flèche cassée (corde emplanture ~4 m, saumon ~2 m, épaisseur 0,15 m, anhédral 2,5°) avec trois bandes stripe par aile, deux dérives inclinées 30° (sommet y = +2,243), deux nacelles (rayon 0,44, x = ±0,48) avec tuyères creuses sombres e
- 17/12/2026 16:32 · usine · statut en_cours → verification
- 17/12/2026 16:32 · usine · statut verification → revue
- 17/12/2026 16:32 · usine · statut revue → termine : fusionné (T-0009#1)

---
id: T-0062
title: Intégrer l'asset « chasseur-v2 » (atelier A-2)
status: abandonne
type: asset
priority: 2
milestone: null
labels:
  - atelier
depends: []
files: []
parent: null
thinking: null
captures: []
attempts: 0
assignee: null
created: 2026-12-18T11:46:39Z
updated: 2026-12-18T11:47:13Z
---

## Contexte
L'humain a validé dans l'atelier A-2 l'ASSEMBLAGE de « chasseur-v2 » : assets_utilisateur/atelier/A-2-chasseur-v2/chasseur-v2.glb (toutes les pièces fusionnées, matières, textures et nœuds nommés inclus). Animations intégrées au .glb (clips glTF) : pivot_360 (boucle, 4s : les propulseurs pivotent à 360° dans leur cardan logé dans l'aile (palier transversal)) ; flottement (parametre, 6s : flottement doux du vaisseau entier en vol : léger balancement vertical en boucle) ; poussee_plasma (parametre, 1s : Poussée plasma : t = poussée du jeu (0 moteur éteint, 0.5 poussée normale, 1.0 BOOST). Quatre cibles : jets d'aile (effet_plasma_d/g) et jets arrière des tuyères de bouche-1 (effet_plasma_ar_d/g). Le jet s'allonge uniquement vers l'arrière) ; train_atterrissage (parametre, 1.5s : Sortie/rangement du train d'atterrissage : paramètre piloté par le jeu (0 = train sorti au sol, roues en bas ; 1 = train rentré à +0.85 m dans la soute). Interpolation réversible sortie/rentrement.). Points d'attache nommés (nœuds dans le .glb) : attache_plasma_d (sous propulseur-1) [propulsion], attache_plasma_g (sous propulseur-2) [propulsion], attache_plasma_ar_d (sous bouche-1) [propulsion], attache_plasma_ar_g (sous bouche-1) [propulsion]. Pièces séparées dans assets_utilisateur/atelier/A-2-chasseur-v2/pieces (coque, nez, aile, montage, derive, ventrale, propulseur, bouche, train, verriere), placements, animations et points d'attache dans assets_utilisateur/atelier/A-2-chasseur-v2/assemblage.json.
Demande d'origine : chasseur-v2
Usage dans le jeu : il remplasera le vaisau principal

## Contrats
À préciser par le pilote : chemin final dans game/assets/ et code qui l'utilise.

## Comportement attendu
1. Copie assets_utilisateur/atelier/A-2-chasseur-v2/chasseur-v2.glb dans le bon dossier de game/assets/.
2. Branche-le dans le jeu : il remplasera le vaisau principal.
3. Vérifie l'import et l'aspect dans le jeu (capture).

## Contraintes
- Ne modifie pas l'asset validé : c'est la version choisie par l'humain.

## Critères d'acceptation
- [ ] tools/check.sh passe
- [ ] l'asset validé apparaît dans le jeu (capture)

## Tests attendus
- capture d'un scénario où l'asset est visible

## Pièces jointes
- assets_utilisateur/atelier/A-2-chasseur-v2/chasseur-v2.glb
- assets_utilisateur/atelier/A-2-chasseur-v2/chasseur-v2.png
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/coque.glb
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/coque.sculta
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/nez.glb
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/nez.sculta
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/aile.glb
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/aile.sculta
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/montage.glb
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/montage.sculta
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/derive.glb
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/derive.sculta
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/ventrale.glb
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/ventrale.sculta
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/propulseur.glb
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/propulseur.sculta
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/bouche.glb
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/bouche.sculta
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/train.glb
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/train.sculta
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/verriere.glb
- assets_utilisateur/atelier/A-2-chasseur-v2/pieces/verriere.sculta
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/146d8dbd-coque_blanc_casse.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/649bfead-metal_sombre_mecanique.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/08ab2dd8-chasseur-v2_assemblage.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/649bfead-metal_sombre_mecanique.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/649bfead-metal_sombre_mecanique.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/649bfead-metal_sombre_mecanique.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/d73945fc-verriere_ambre.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/8cc97126-panneaux_coque.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/649bfead-metal_sombre_mecanique.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/649bfead-metal_sombre_mecanique.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/649bfead-metal_sombre_mecanique.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/146d8dbd-coque_blanc_casse.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/d0ff1a80-blindage_orange.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/146d8dbd-coque_blanc_casse.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/146d8dbd-coque_blanc_casse.png
- assets_utilisateur/atelier/A-2-chasseur-v2/textures/8cc97126-panneaux_coque.png
- assets_utilisateur/atelier/A-2-chasseur-v2/assemblage.json

## Journal
- 18/12/2026 12:46 · humain · ticket créé
- 18/12/2026 12:47 · pilote · statut brouillon → abandonne : Doublon exact de T-0061 (même titre, même contenu, même horodatage de création 18/12 12:46) : T-0061 est déjà réécrit au format ouvrier, type integration, 4 fichiers (copie chasseur_v2.glb + MODELS + main.js + testbed.js), captures j1_spawn/testbed_fly, statut pret. Deux tickets identiques en parallèle toucheraient les mêmes fichiers (conflit d'usine) : T-0062 abandonné au profit de T-0061. Si l'humain voulait un périmètre différent (câblage des animations pivot_360/flottement/poussee_plasma/train_atterrissage ou des points d'attache), ouvrir un ticket distinct l

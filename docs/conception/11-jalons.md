# Jalons

## M1 — Une planète, le vol, le banc d'essai (J1)

Voler autour de Terra de 8 km jusqu'à 50 m sans trou ni saut de LOD, et essayer le vol sur un banc d'essai plat.

Sortie :
- tools/check.sh vert ; stats de biomes de Terra (20 000 points) : fonds 38 %, herbe 32 %, roche 13 %, neige 9 %, sable 8 % (±5)
- Concordance maillage / relief pur ≤ 1e-3 m sur les bords ; écart perçu ≤ 0,5 m sur 200 directions
- Scénario 8 km → 50 m : terrain_ready vrai en ≤ 10 s simulées à chaque palier, captures sans trou
- Vol à 350 m/s dans le banc d'essai : position interpolée (aucun saut > 1 image) ; test humain : souris naturelle, décor qui ne tremble pas

## M2 — Gravité, atterrissage, assistance, ATH minimal, mers et ciel (J2 + J3)

Décoller, voler, se poser, entrer dans l'atmosphère avec océans, ciel, nuages, coucher de soleil et ATH lisible.

Sortie :
- posé < 6 m/s et < 25° → player_landed ; crash > 10 m/s → destruction ; eau à grande vitesse → mort ; décollage avec Z sans dégât en 5 s
- ATH affiche vitesse, altitude, V/S, train (SORTI posé), coque (capture)
- Halo visible depuis 8 km ; coucher de soleil orangé (phase 0,25) ; écume et reflets
- Entrée rasante à 1000 m/s, −10° : survie ; piqué à 1400 m/s, −30° : « COQUE EN FUSION » puis destruction ; test humain

## M3 — Système complet, bases, minage, marché (J4 + J5)

Voyager entre les 3 planètes, miner sur Mineria, vendre et améliorer via le menu de base.

Sortie :
- les 3 planètes visibles et posables ; réapparition sur le pad après crash ; nacelles à π/2 en stationnaire ; crédit S-32 Kite visible
- scénario « gisement à 20 m, F maintenu » : soute augmente ; vente → crédits ; achat → niveau +1 ; mort → soute vide
- test humain : un cycle complet miner 10 unités → vendre → acheter une amélioration

## M4 — Combat du joueur et ennemis (J6 + J7)

Tirer, intercepter des récolteurs escortés, subir la menace ennemie.

Sortie :
- un pas CombatSim avec 200 projectiles < 2 ms ; tir sur le relief → impact ; laser visible à 1 km ; butin aspiré sous 400 m
- en 300 s simulées : un récolteur escorté mine et livre (threat 1 → 2 à 400 livrés) ; abattre un récolteur fait tomber sa cargaison ; lasers ennemis verts, joueur rouges
- test humain : tirer sur une cible, survivability des lasers de loin, intercepter un récolteur sous escorte

## M5 — Tourelles, raids, gestion de base (J8 + J9)

Défendre sa base des raids et l'étendre aux défenses achetables.

Sortie :
- 8 tourelles sur Kharon, 2 sur Terra ; approche de Kharon sans amélioration → mort en < 60 s ; start_raid(3) à menace 2 → raiders visent une tourelle d'abord
- start_raid(6) à menace 4 contre base équipée → QG debout après 180 s ; QG détruit → services hors ligne ; réparation → rétablis ; aucun drone ne traverse un bâtiment ; le dôme tombe si le générateur est détruit
- test humain : survivre à un raid de menace 2 puis 4

## M6 — Finition de la boucle et espace (J10 + J11)

Sauvegarde, pause, victoire, fronde, missiles, minage d'astéroïdes, convois, minicarte et scanner.

Sortie :
- quitter et relancer → crédits et améliorations identiques ; damage_enemy_hq(99999) → écran de victoire après 3 s ; briefing 3 messages à la première partie
- fronde autour de Terra → déviation > 20° ; miner un astéroïde ; convoi abattu → butin ; scanner lisible (capture) ; missile verrouillé détruit un chasseur
- test humain : partie de 30 minutes, quitter, relancer ; fronde, abattre un convoi

## M7 — Décor lointain, géante gazeuse, polissage et performance (J12 + J13)

Nébuleuse, trou noir, Tempestas explorable, et 60 FPS sur vrai GPU.

Sortie :
- trou noir et nébuleuse visibles (capture look_dir) ; goto_gas_giant(-1200) → pression montante progressive ; voile et éclairs
- passe de performance mesurée : < 300 appels de dessin, 60 FPS visés, réglages consigné(s) dans DECISIONS
- test humain : plongée dans Tempestas (progressivité de la pression), nuit avec trou noir, vol sans à-coups

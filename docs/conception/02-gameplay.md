# Gameplay

## Boucle de jeu

**30 secondes** : voler, miner (F maintenu, rayon extracteur), esquiver des tirs, poser le vaisseau.
**5 minutes** : un cycle miner → rentrer → vendre → améliorer ; intercepter un récolteur escorté ; freiner la
menace ennemie.
**Partie complète : 60 à 90 minutes** (validé par l'humain) jusqu'à la destruction du QG ennemi ; « Continuer »
rejoint ensuite une partie sans ennemis, « Nouvelle partie » efface la sauvegarde (les deux proposés après la
victoire — validé).

Les 8 étapes de la boucle : départ posé sur le pad de Terra (briefing en 3 messages à la première partie) →
décoller, voler vers Mineria ou la ceinture d'astéroïdes → miner au rayon extracteur (posé ou en vol
stationnaire ≤ 50 m et ≤ 8 m/s) → rentrer, se poser sur le pad, menu de base (B) : vendre, améliorer le vaisseau
(6 améliorations × 3 niveaux), construire/améliorer les défenses → l'ennemi envoie récolteurs escortés et convois
de plasma, chaque livraison monte sa menace (1–5), déclenchant des raids de 3 à 6 chasseurs → le joueur
intercepte et récupère les butins (aspiration auto à 400 m) → victoire en détruisant le QG ennemi (3000 PV,
8 tourelles, écran de victoire avec statistiques) → mort : explosion, caméra figée 3 s, réapparition sur le
pad avec la soute vidée (crédits et améliorations conservés).

## Premières minutes (parcours validé par l'humain)

Le joueur part avec **0 crédit et une soute vide**. Parcours : décoller, aller à Mineria (le marqueur
« Mineria » est le seul guide — pas de marqueur de gisement), miner du fer, revenir vendre sur Terra
(premier achat : moteur, 150 cr). Briefing de la première partie (3 messages de 12 s, textes validés) :
1. « Bienvenue sur Terra. Décollez (Z) et suivez les marqueurs. »
2. « Les gisements sont sur Mineria : survolez-les lentement et maintenez F pour miner. »
3. « Kharon mine aussi. Interceptez leurs récolteurs : chaque livraison renforce leur menace. »

## Commandes (physiques, AZERTY = QWERTY ; table exacte dans 02-stack § 2.1)

Souris (pointer lock, manche virtuel, recentrage 0,8/s, sensibilité FIXE 0,004/px — pas de réglage en jeu,
validé) = tangage/lacet ; Z/S poussée avant / freinage ; Q/D roulis ; A/E lacet clavier ; flèches ←/→
translation latérale ; Espace/Ctrl gauche monter / descendre ; Maj turbo (vide seulement, ×4, 5 s, recharge
8 s) ; clic gauche laser ; R ou clic droit missile ; F miner/interagir (maintenu) ; G train ; V assistance de
vol ; B menu de base ; M minicarte ; Échap pause. Les fronts montants (G, V, B, M, Échap) sont lus AVANT le
vidage des entrées (bug historique « G ne marchait pas »). Perte du focus ou du pointer lock = pause.
**Assistance de vol ON par défaut** au démarrage (validé, comme l'original) ; la bascule V émet un message
« Assistance de vol ACTIVÉE/DÉSACTIVÉE ». Pas d'option de réduction des secousses de caméra (validé ; à
rouvrir seulement sur demande d'un test humain).

## Vol (deux régimes, newtonien, position intégrée par la sim — pas de corps rigide)

- **Dans l'air** (densité > 0 jusqu'à 600 m) : vitesse max 80 m/s en survol (< 220 m), raccord progressif vers
  350 m/s en haute atmosphère ; frottement au-delà ; pas de turbo (message). Poussées : principale 60 m/s²,
  verticale 25, latérale 20. Vitesse angulaire cible (FA ON) : tangage 1,8 / lacet 1,5 / roulis 2,6 rad/s.
- **Dans le vide** : inertie pure ; croisière 350 m/s, turbo ×4 (1400 m/s) ; plafond de sécurité 1500 m/s ;
  vitesse tournée vers le nez (1,5 rad/s) en poussée avant.
- **Assistance de vol (V, ON par défaut)** : dans l'air, annule la dérive, compense la gravité (vol
  stationnaire), suivi d'horizon, garde au sol 6 m, limiteur de descente, décollage à 15 % de poussée sous 6 m.
  Dans le vide : inertie pure ; freinage intelligent (S : 90 m/s² opposés à la vitesse réelle, jamais de marche
  arrière, ×1,8 si vaisseau retourné).
- **Gravité** : sommée sur les 3 planètes, ×3 hors atmosphère (fronde : déviation > 20° à 250 m/s, testée).
- **Rentrée atmosphérique** : charge thermique selon la vitesse (> 260 m/s), la pente et la profondeur ; alertes
  « SURCHAUFFE » (charge 0,3) puis « COQUE EN FUSION » (0,7), puis désintégration à 1. Entrer en rasant
  (≤ 15°) ; survivre jusqu'à ~1600 m/s en rasant, désintégration en piqué au-delà de 1200 m/s.
- **Atterrissage** : train sorti, < 6 m/s, < 25° d'inclinaison. Rebond au-delà (dégâts max(5, (v−6)×5)) ;
  destruction au-delà de 10 m/s ; l'eau fait 20 PV/s et noie sous la surface. Réparation au pad : 2 PV/s.
- **Caméra** : poursuite à 24 m derrière, 6 m au-dessus, regard à 30 m devant / 2,5 m au-dessus ; retard de
  ROTATION seulement (aucune dérive de position), raideur 7/s ; élan (recul 5 m en turbo, avance 9 m au
  freinage), FOV 70° + 10° (vitesse) + 16° (boost). Rendu interpolé (FixedStepper 60 Hz, alpha).

## Combat

Lasers : traits lumineux épais visibles de loin (largeur ≥ 1,8 m, longueur ≥ 32 m, proportions croissant avec la
distance caméra), tirés vers le viseur flottant (cône de 20° autour du nez), avec assistance d'interception à 4° ;
vitesse projectile 900 m/s, portée 800 m, cadence 6/s × (1 + 0,1 × niveau) ; dégâts 10/14/20/28 selon le niveau
d'arme. Bouclier : absorbe d'abord, régénère 5/s après 4 s sans dégât. Missiles : verrouillage en 1,2 s dans un
cône de 10° (portée 1500 m), 6 munitions rechargées sur le pad, vitesse 480 m/s, dégâts 60, tir sans verrou
possible (ligne droite, convergence à 800 m). Explosion : flash, boule de feu, onde de choc, 12 débris, fumée
3 s, lumière brève.

## Économie

Fer 10 cr, cristal 25 cr, plasma 60 cr. Gisements sur Mineria : 60 fer + 32 cristal + 14 plasma (partagés avec
les récolteurs ennemis), réapparition après 180 s ; astéroïdes minables (3 à 12 unités, réapparition 240 s).
Minage : 1 unité toutes les 1,5 s × facteur de foreuse (×0,75 par niveau ; sur astéroïdes, le facteur DIVISE le
temps — correction validée). Soute 10 → 50 unités. Améliorations (niveaux 0 à 3) : coque 100/150/220/300 PV ;
moteur ×1 → ×1,6 ; soute 10/20/35/50 ; arme 10/14/20/28 dégâts ; bouclier 0/50/100/160 ; foreuse ×1 → ×0,42.
Prix : 100 à 1600 cr par niveau.

## Ennemis et menace

Récolteurs (120 PV) minent sur Mineria et livrent à Kharon ; convois de plasma (2 cargos de 360 PV escortés de
2 chasseurs, **premier à 2 min 30 validé**, puis une toutes les 5 min, +900 de valeur livrée chacun) ; chasseurs
(40 PV, lasers verts, 6 dégâts, 3 tirs/s). Menace 1 à 5 selon la valeur livrée (seuils 0 / 400 / 1000 / 2000 /
3500) : chasseurs 3 → 8, PV ×1,0 → ×1,4, raids toutes les 360 → 180 s avec 3 → 6 chasseurs qui visent d'abord
les tourelles du joueur. Victoire : détruire le QG ennemi (3000 PV), butin de 2000 crédits.

**Alerte de raid (validé, comportement d'origine)** : avec radar niveau ≥ 1, avertissement 45 s avant le raid
(« Raid ennemi dans N s ! ») ; sans radar, annonce à l'arrivée seulement (« Raid ennemi en approche ! »).

## Difficulté, défaite, sauvegarde

Pas de réglage de difficulté (validé) : la menace ennemie (1–5) est la courbe de progression. Sauvegarde
automatique dans localStorage (clef `trois-planetes/save`, JSON version 1) toutes les 15 s et aux achats :
crédits, améliorations, défenses, progression ennemie. Non sauvegardés : soute, position, PV des structures
(une partie rechargée repart sur le pad, base réparée). Une sauvegarde invalide (JSON, version, champ) est
ignorée ; niveaux bornés par le haut (validation). Nouvelle partie : effacement + rechargement de la page.

# Interface

Interface = DOM/CSS en surimpression du canvas (`div#hud`, pointer-events none), minicarte en canvas 2D,
scanner en 2ᵉ scène three (même renderer, viewport/scissor), capture avec le rendu par `tools/screens.sh`.
Polices monospace (Consolas / DejaVu Sans Mono), accents cyan #5fd8ff / #6ee7ff.

## ATH holographique (4 panneaux À PLAT — l'humain a refusé l'inclinaison 3D)

Verre teinté (dégradé cyan 16 % → bleu nuit, backdrop-filter blur 3 px, coins biseautés 14 px), lignes de
balayage (traits tous les 3 px + bande descendante 5 s), allumage 0,9 s, scintillement toutes les 7 s. Barres
segmentées (parallélogrammes skew −24°). **Recul en perspective à l'accélération** (translateZ, cible
clamp(accel/120), lissage 6/s, ±40 px). Rafraîchissement limité à 15 Hz, écriture DOM seulement si la valeur
change (cache clé → valeur, la distance incluse).

- **VOL** (bas gauche) : jauge de vitesse circulaire 270° (ratio √(v/1000)), ALT, V/S (couleurs selon 4/6 m/s),
  TRAIN « SORTI »/« RENTRÉ », « POSÉ », mention ASSIST/LIBRE.
- **SYSTÈMES** (bas droite) : COQUE (barre, vert → rouge en dessous de 30 %), BOUCLIER, BOOST, CHALEUR (si > 1 %,
  clignote ≥ 0,7).
- **OPÉRATIONS** (haut droite) : CRÉDITS (« 1 250 cr », espace fine U+202F), MENACE 1–5 (couleurs), SOUTE
  « 7/20 (fer 5, …) », BASE OK/ATTAQUÉE (clignote 1 Hz)/QG DÉTRUIT, DÔME.
- **NAVIGATION** (haut gauche, left 232 pour ne pas couvrir la minicarte) : « Terra — 850 m » / « Espace profond ».
- Sous 30 % de coque : panneaux au rouge + animation de parasites.

## Viseur et indicateurs

Viseur flottant façon No Man's Sky : réticule (cercle 30 px + point) à rayon 0,22 × min(largeur, hauteur),
débattement 20°, ligne centre → réticule ; marqueur de vecteur vitesse (« prograde ») bleu à 2000 m si
|v| > 3 m/s. Indicateurs d'interception : jusqu'à 6, trait pointillé + losange 12 px + distance ; rouge plein
quand le point d'interception est à < 18 px du viseur. Réticule de verrouillage missile : carré 96 → 44 px,
jaune en acquisition, rouge verrouillé, « MISSILES n/6 ».

## Marqueurs, minicarte, scanner

- **Marqueurs DOM** (losange 10 px + nom + distance) : base #5ad1ff, QG ennemi #ff5a4a, planètes (contour)
  #e8e8e8, ennemis #ffa040 ; hors écran : collés au bord (marges 40/130 px) avec chevron ; portée radar des
  ennemis 1200 → 5000 m selon le niveau de radar, convois 8000 m.
- **Minicarte** (M, canvas 200 px, 10 Hz) : vue de dessus XZ, centre (8000, 3000), demi-largeur 9500 m ;
  planètes (disque teinté + anneau + nom), bases (carré vert/rouge), ennemis (points), joueur (flèche cyan
  ramenée au bord).
- **Scanner 3D** (bas centre, 340 × 190 px) : disque elliptique dans le repère du vaisseau (portée 2500 m),
  anneaux cyan, contacts (octaèdres/cubes colorés par type) reliés au plan par des tiges, max 64, anneau de
  verrouillage pulsant. Masqué si menu ou écran modal ouvert.

## Messages, menus, écrans

- **Messages** centrés à 18 % du haut, max 4, doublons rafraîchis, couleurs info blanc / warn #fb4 / danger
  #f55, fondu 0,5 s ; masqués menu de base ouvert. Briefing première partie : 3 messages de 12 s.
- **Menu de base** (B, posé sur le pad) : overlay z-index 20, 5 onglets — Marché, Chantier, Défenses, Économie,
  État ; boutons désactivés selon crédits ; bandeau « QG détruit — services hors ligne » (sauf onglet État).
- **Pause** (Échap ou perte du focus) : tableau des commandes AZERTY, Reprendre, Son activé/coupé, Nouvelle
  partie (confirmation), crédit du vaisseau.
- **Victoire** (z-index 30, après 3 s) : titre, sous-titre, 4 statistiques (durée, ennemis détruits, crédits
  gagnés, structures perdues), « Continuer » / « Nouvelle partie ».
- **Crédit permanent** : « Vaisseau d'après le S-32 Kite de madashstudio (CC BY 4.0) » bas de l'écran, 10 px,
  35 % d'opacité. Écran de chargement noir « CHARGEMENT… » jusqu'au terrain prêt autour du pad (seul écran de
  chargement du jeu).

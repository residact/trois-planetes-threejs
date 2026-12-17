# Direction artistique

## Style général

Style **« No Man's Sky » pour les commandes et la caméra** (vol assisté, viseur flottant), rendu spatial stylisé
réaliste (atmosphères Rayleigh/Mie, ACES Filmic). Modèles 3D **sans texture** : couleurs unies par matériau PBR
(couleur, métal, rugosité, émissif). Low-poly assumé, silhouettes lisibles de loin. Ambiance visuelle : ATH
holographique cyan, nébuleuse colorée et trou noir au loin.

**Références d'ambiance fournies par l'humain** (`assets_utilisateur/`, jugées) : `ambiance_eau.png` — coucher
de soleil orangé rasant l'horizon, terrain en ombre portée, étoiles denses, vaisseau aux flammes bleues, ATH
complet ; c'est la cible de lumière du J3 (couchers de soleil) et le rappel de la disposition de l'ATH.
`ambiance_coucher.png` — sommet de montagne aux biomes nets (vert, ocre, roche grise, neige blanche) sur fond
noir : cible de lisibilité des biomes en approche. `ambiance_planete.png` — disque planétaire simple vu de
l'espace : le halo et la nuit étoilée restent la priorité.

## Rendu global

WebGL 2, antialias, tone mapping ACES Filmic, buffer de profondeur logarithmique (0,5 m → 60 km sans
scintillement), fond noir, pixel ratio ≤ 2. Ordre de tri : ciel lointain −100 → atmosphère 0 → océan 1 → nuages
et brume de géante 5 → vaisseau et effets 10. Ciel lointain dessiné derrière tout, étoiles estompées à
l'entrée dans l'atmosphère de jour, bases éclairées la nuit.

## Palettes par planète (RGB 0–1, extraits de la spec S1 § 18)

- **Terra** : herbe (0,28 0,50 0,20), sable (0,82 0,76 0,55), roche (0,42 0,40 0,38), neige (0,95 0,96 0,98),
  océan peu profond (0,12 0,55 0,65) → profond (0,02 0,12 0,30), ciel bleu.
- **Kharon** : roche quasi noire (0,14 0,12 0,12), mer verte acide (0,45 0,85 0,15 → 0,10 0,30 0,05), ciel
  orangé (rayleigh inversé : rouge 3,3e-3, bleu 0,6e-3).
- **Mineria** : plateaux ocre (0,72 0,50 0,25), lagons turquoise (0,20 0,85 0,80), ciel violet pâle.

## Familles de modèles

- **Joueur (vaisseau, train)** : gris acier froid — hull (0,46 0,49 0,54), dark (0,12 0,13 0,15), verrière
  sombre, disques de tuyère émissifs bleus, bandes claires sur les ailes (confirmées par les références Kite :
  trois bandes blanches en bout d'aile). Coque éclaircie (la 1re passe était trop sombre) : ne pas re-foncer.
- **Base joueur** : deux variantes conservées — « acier » (QG, pad, hangar) et « clair » (gris 0,70–0,75),
  avec liserés bleus émissifs (0,15–0,2 ; 0,55–0,6 ; 1,2–2,0) ; style « militaire propre » : panneaux, bandeaux
  lumineux bleus, fenêtres émissives (rendus de nuit).
- **Ennemi Kharon** : métal sombre (0,15 0,13 0,14) + rouille (0,35 0,18 0,12) + rouge émissif (2,0 ; 0,25 ;
  0,10) ; formes **anguleuses** (octogones, pans coupés), jamais lisses. Distinction immédiate : sombre + rouge
  contre clair + bleu.
- **Gisements** : fer rouille métallique, cristal cyan translucide (alpha 0,78, émissif), plasma roche sombre
  + cœurs magenta pulsants (matériau « plasmaCore » distinct).

## Couleurs clés (lisibilité, demande d'Alexis dans l'original)

- **Lasers joueur rouges (1 ; 0,12 ; 0,08), ennemis verts (0,3 ; 1 ; 0,25)**, neutres jaunes. (Aide daltonisme
  reportée « plus tard » — validé par l'humain.)
- ATH : cyan #5fd8ff sur verre teinté, lueurs et lignes de balayage ; alerte coque < 30 % : rouge + parasites.
- Menace : 1 vert, 2 jaune, 3 orange, 4–5 rouge. V/S : vert < 4 m/s de descente, orange 4–6, rouge ≥ 6.
- Plasma de rentrée : blanc-jaune face au vent, orange flancs, rouge traîne.

## Éclairage et effets

Soleil directionnel 3,0 avec teinte de coucher de soleil, ambiance 0,15 ; 4 PointLight orange pour les grosses
explosions (pic 500, 0,4 s) ; lueur d'écran orange en rentrée (mix-blend screen) ; voile radial bandB dans la
géante ; éclairs sous les nuages. Coucher de soleil = cible visuelle de validation `std_sunset` /
`ambiance_eau.png`.

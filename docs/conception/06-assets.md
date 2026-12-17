# Assets

## Pipeline

Modèles écrits en **sculta** (`assets/sculta/<nom>.sculta`) → `tools/asset.sh` → `.glb` (gltfpack/meshoptimizer)
→ `game/assets/models/` + aperçu PNG (768 px, 4 vues F/R/T/ISO). sculta est GPL-3.0, outil de build uniquement :
jamais importé depuis `src/`. Chargés par `GLTFLoader` via `src/core/assets.js` (préchargement de la liste
`MODELS`, `instantiateModel` = clone). **Repère du jeu = repère glTF : +Y haut, nez/canon vers +Z, −X droite** ;
sculta : nez = −Y, haut = +Z ; AUCUNE conversion de cotes. Budgets : ≤ 25 000 triangles et ≤ 1024 Ko par .glb,
textures ≤ 2048 px. Pivots : vaisseaux au centre de masse, bâtiments posés à y = 0 avec fondations à −3 m,
gisements enfoncés de 1 m, pièces mobiles au pivot. Les modèles restent sans texture (couleurs unies par
matériau).

## Références reçues de l'humain (assets_utilisateur/, vues et jugées)

- **Vaisseau du joueur — six vues S-32 Kite (CC BY 4.0 madashstudio)** : `kite_top.png` (dessus, nez en haut :
  silhouette « raie manta », ailes à flèche cassée, deux dérives), `kite_side.png` (profil, nez à gauche :
  fuselage bombé au nez, dérive haute, tuyères arrière), `kite_front.png` (face : ailes longues quasi droites,
  Anhédral, dérive en V), `kite_front_3q.png` (3/4 avant : verrière facettée au premier tiers, prises d'air sur
  le dos, trois bandes claires en bout d'aile, décor de « gueule de requin » sur le nez — **à supprimer**,
  obligation de licence), `kite_rear_3q.png` (3/4 arrière : deux réacteurs juxtaposés, inscriptions « X-099 /
  SPACE SUPERIORITY » — **à supprimer**), `kite_gear_deployed.png` (train tricycle sorti : roue avant + deux
  roues principales jumelées, charge sous l'aile ; l'échelle jaune n'est pas le modèle). Cotes d'origine :
  longueur 8,73 m, hauteur 2,85 m, envergure 12,5 m. Fichier de crédits fourni : `kite_CREDITS.md`. Ces images
  sont obligatoires pour la boucle preview ↔ référence du ticket J1-15 et de la passe qualité J11.
- **Références d'ambiance (captures du jeu web d'origine)** : `ambiance_planete.png` (disque de planète vu de
  l'espace), `ambiance_coucher.png` (sommet de montagne aux couleurs de biome — vert/ocre/roche/neige — sur
  fond d'étoiles), `ambiance_eau.png` (coucher de soleil orangé à l'horizon, terrain sombre, étoiles, vaisseau
  avec flammes bleues, ATH complet visible). Elles servent de **juge de paix pour les captures de validation**
  du pilote (rendu, palette, disposition de l'ATH : minicarte/planneau haut gauche, OPÉRATIONS haut droite, VOL
  bas gauche, SYSTÈMES bas droite, marqueurs latéraux).
- **À générer par l'usine (au J14)** : `convoy_cargo` (cargo lourd ~21,6 × 10,8 × 25 m, style Kharon : métal
  sombre, rouille, rouge émissif, conteneurs de plasma magenta, 2–4 réacteurs, pas de pieds) et nouveaux types
  d'ennemis (vues multiples, style Kharon). Aucun n'est demandé avant le J14.

## Liste des modèles (fiches détaillées : spec S5)

| Modèle | Cotes (m) | Tris | Remarques |
|---|---|---|---|
| `player_ship` (S-32 Kite, CC BY 4.0) | 12,48 × 2,84 × 8,70 | ~10 800 | références fournies (6 vues) ; fenêtres de nacelles fermées ; sans inscriptions ni gueule de requin |
| `player_gear_nose` / `player_gear_main` | 0,22×1,2×0,45 / 0,48×1,25×0,60 | 1 262 / 2 260 | bas des roues à −1,20 ; modèle de train confirmé par `kite_gear_deployed.png` |
| `player_wing_pod` | 1,12 × 0,63 × 1,97 | 4 206 | giration ≤ 1,08 m dans le plan YZ, tuyère (0;0;−1,05) |
| `hq_player`, `pad`, `hangar` | 22,4/50,3/20,5 de large | 2 500–4 000 | fondations à −3, liserés émissifs |
| `hq_enemy` | 29 × 24 × 29,7 | 5 730 | frustum octogonal + tour + couronne |
| `turret_base`/`turret_head` (+ versions ennemies) | socle 4,00 exact, têtes bouches à z=+3,5 | 1 574–5 242 | gabarit identique joueur/ennemi |
| `deposit_iron` / `deposit_crystal` / `deposit_plasma` | 6–8 m | ~1 700–1 950 | plasmaCore matériau séparé (pulsation) |
| `loot_container` | 1,8 × 1,1 × 1,04 | 888 | bandes orange émissives |
| `enemy_fighter`, `enemy_harvester` | 6,6×7 / 12×13,9 | 3 456 / 5 978 | famille Kharon ; récolteur sert de cargo ×1,8 (provisoire) |
| `missile`, `missile_battery`, `shield_generator` | missile 2,50 long | 722–4 310 | croix d'ailerons |
| `radar_base` (plateforme à 10,00), `radar_dish` (6 m), `refinery`, `repair_drone` | — | 1 368–5 678 | |
| `crate` | 2 m | 292 | test de chaîne, non chargé |

## Textures

Aucune texture pour les modèles (couleurs unies). Matériaux de terrain : PNG 1024² produits par **Material
Maker** (roche, herbe, neige, sable, métal — J3-08, raccordables) pour le détail triplanal ; sinon textures
procédural GLSL (bruit de valeur dans le shader terrain, ≤ 12 évaluations/fragment). Textures de palette par
planète (spec S1 § 18).

## Audio

**Aucun fichier audio** : 100 % WebAudio procédural (voir section audio).

## Licence

- S-32 Kite de madashstudio (CC BY 4.0) : œuvre dérivée, modifications déclarées (géométrie refaite, sans
  inscriptions ni gueule de requin) ; crédit visible en permanence (bas d'écran + pause) ; les références et
  `CREDITS.md` reçus sont conservés comme source de licence.
- sculta GPL-3.0 : build uniquement. three/@types MIT. Tout modèle dérivé d'une œuvre tierce (y compris les
  images générées par l'usine) : provenance consignée dans DECISIONS.md + fichier de crédits.

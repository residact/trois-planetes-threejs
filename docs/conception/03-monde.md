# Monde et décor

## Échelle et structure du système

Tout est en mètres. Les trois planètes sont **fixes** (ni orbite ni rotation), rayon 1000 m (niveau de la mer),
relief borné entre −120 m et +180 m, atmosphère visible (coque) jusqu'à 1600 m du centre, air utile jusqu'à
600 m d'altitude, sphère d'influence 3000 m. Le système fait moins de 25 km de large : le système est petit,
lisible, sans scintillement de profondeur grâce au buffer logarithmique (near 0,5 / far 60000).

| Planète | Rôle | Position (m) | g surface | Ambiance |
|---|---|---|---|---|
| A **Terra** | base du joueur | (0, 0, 0) | 9 m/s² | tempérée : océans bleus, plaines vertes, montagnes enneigées, ciel bleu |
| B **Kharon** | base ennemie | (16000, 0, 0) | 11 m/s² | volcanique : roche sombre, mers vert acide, ciel orangé |
| C **Mineria** | ressources | (9000, 0, 6000) | 7 m/s² | minérale : plateaux ocre, lagons turquoise, ciel violet pâle |

Seeds : Terra 1337, Kharon 6661, Mineria 4242. Relief = 2 bruits simplex seedés par planète (continent fBm 5
octaves + crêtes ridged 3 octaves), amplitude continent 60 m + montagnes 150 m. Statistiques de biomes visées
sur Terra (20 000 points, ±5) : fonds 38 %, herbe 32 %, roche 13 %, neige 9 %, sable 8 % ; pente médiane des
plaines ≈ 7°. Terrains rendus en chunks cube-sphère avec quadtree de LOD (profondeur max 6 ≈ 25 m, jupes,
« jamais de trou »), maillage sur le fil principal avec budget de 6 uploads/image.

## Bases

- **Base du joueur sur Terra** : site déterministe (pente < 5°, altitude > 10 m, côté jour au démarrage, phase
  solaire 0,62), terrain aplani en dedans d'un rayon de 100 m + raccord de 40 m. QG (0, 40), pad centre (0, 0,
  rayon 25 m), hangar (−45, 30), 6 emplacements de tourelles. Réapparition du joueur sur le pad.
- **Base ennemie sur Kharon** : QG (3000 PV) + pad à (0, −60), 8 tourelles en couronne de rayon 90 m.
- Mineria : pas de base, uniquement les gisements (60 fer, 32 cristal, 14 plasma ; plasma seulement au-dessus
  de 60 m d'altitude ; pente < 15° ; espacement ≥ 60 m).

## Ciel, soleil, météo

- **Soleil** : tourne autour du système en 20 min (période 1200 s), inclinaison 20°, disque à 45 km de la
  caméra, intensité 3,0, ambiance 0,15 ; les bases s'éclairent la nuit (lumière ponctuelle bleue côté joueur,
  rouge côté ennemi, matériaux émissifs renforcés). Le jeu démarre à la phase 0,62 (matinée).
- **Atmosphère** : diffusion Rayleigh + Mie par shader (10 pas de vue × 6 vers le soleil), coefficients de
  palette ×0,5 (coque épaissie), intensité solaire 13 — halo fin vu de l'espace, ciel bleu/orangé/violet selon
  la planète, couchers de soleil.
- **Nuages** : couche procédurale à 1220 m (mer + 220 m), fBm 5 octaves, couverture Terra 0,38 (blanc), Kharon
  0,50 (brun), Mineria 0,25 (ocre), dérive 0,003 rad/s.
- **Étoiles** : 5000 points sur une sphère de 40 km, opacité pilotée par la luminosité du ciel ; **« aspirées »**
  (vide de 0,4 rad) autour du trou noir.
- **Ciel lointain** (inaccessible) : nébuleuse colorée (direction (−0,55 ; 0,35 ; 0,76), bleu/magenta/sarcelle,
  0,75 rad) et **trou noir supermassif** (direction (0,62 ; 0,22 ; −0,75)) : ombre noire, disque d'accrétion
  incliné avec Doppler, anneau de photons, lentille gravitationnelle. Dôme BackSide renderOrder −100, visible
  la nuit seulement.

## Géante gazeuse Tempestas

Rayon 4000 m (nuages) + brume 900 m, centre (−17000, 2500, 13000) — à ~21 km de Terra (note : le pitch dit
« environ 21 km de Terra », c'est la distance au centre). Bandes ocre/brun animées, tempête rouge, limbe
orangé côté jour ; voile uniforme sombre vu de l'intérieur. Gravité g0 14, influence 12 km (+ fondu 3 km),
g0 au sommet des nuages. Sans sol : la densité du gaz freine sans plafonner la vitesse ; la pression abîme la
coque au-delà de 300 m de profondeur (crushRate 6 PV/s × (profondeur−300/1000)², ≈ 3 PV/s à 1 km, ≈ 17 PV/s à
2 km) ; alertes par paliers, voile CSS, éclairs, tremblement de caméra.

## Astéroïdes

Ceinture inclinée (18°) autour de Mineria : 320 rochers de 4 à 34 m (rayon orbital 2100–2700 m, épaisseur
140 m) ; champ épars dans le système : 110 rochers de 8 à 60 m (boîte (−3000,−2500,−6000) à (19000,2500,10000),
à ≥ 1800 m des planètes). Fixes (seule la rotation visuelle tourne), 4 formes déformées par bruit (InstancedMesh
×4). Minables (3 à 12 unités, 40 m de portée, 1,2 s/unité, 55 % de gain), destructibles (PV = 1,2 × rayon),
dégâts de collision 0,5 PV par m/s au-delà de 8 m/s. Déterminisme : seed 9001, mulberry32, jamais Math.random.

## Ce que le joueur voit dans les 10 premières secondes

Écran de chargement (« CHARGEMENT… » noir) jusqu'à : modèles préchargés + terrain prêt autour du pad → le
vaisseau posé sur le pad de sa base sur Terra, lumière matinale, ATH allumée, crédit du vaisseau en bas, 3
messages de briefing (première partie). Un seul écran de chargement dans tout le jeu.

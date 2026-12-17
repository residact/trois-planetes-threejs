---
id: T-0037
title: "Test humain M1 : Une planète, le vol, le banc d'essai (J1)"
status: test_humain
type: test_humain
priority: 2
milestone: M1
labels: []
depends: []
files: []
parent: null
thinking: null
captures: []
attempts: 0
assignee: humain
created: 2026-12-17T16:23:20Z
updated: 2026-12-17T20:36:18Z
---

## Fiche de test du jalon M1

_Fiche complète : 14 scénarios couvrent 4 critères et 37 tickets livrés. Donne un verdict à chaque point._

### Scénarios à essayer
- [ ] S1 [C4, T-0022, T-0025, T-0009, T-0027, T-0031, T-0036, T-0040, T-0042] Lance le serveur (tools/web/serve.mjs) et ouvre l'URL du jeu (mode « monde » par défaut). Clique sur le canvas pour capturer la souris (pointer lock). Observe l'apparition et la silhouette du vaisseau, puis pilote : déplace la souris (tangage/lacet), maintiens Z (étiquette Z, poussée), relâche, appuie brièvement sur S pour freiner. Compare au scénario de capture j1_spawn.json. → attendu : Le vaisseau apparaît à 150 m au-dessus du sol (lat −10, lon −80), côté jour, nez vers le nord et haut vertical (convention placeAt S1 § 5, ancrée par T-0031) : silhouette du S-32 Kite (modèle .glb préchargé par boot via Assets.preloadAsync avant createGame, T-0040) — plus aucune sphère bleue placeholder ; proportions du Kite conformes à la passe 1 (régression T-0042, test player_ship_asset.test.js : empaquetages bbox triés (2,84 ; 8,70 ; 12,48) ±0,05 m et centre (0 ; 0,82 ; 0) ±0,10 m, cotes spec T-0009 § 3.1 ; mesures réelles (2,843 ; 8,700 ; 12,472) et (0 ; 0,822 ; 0)). La planète A, le terrain, le soleil et les étoiles sont visibles. La souris pilote naturellement (manche virtuel avec recentrage). Le HUD affiche « image N » croissant. L'intégration main.js est stable (≤ 300 lignes, T-0036).
- [ ] S2 [T-0010, T-0016, T-0018, T-0019, T-0029] Mode monde. Maintiens Z (poussée principale) puis Shift (turbo) ; S freine. Lacet avec A (gauche) / E (droite), roulis avec Q (gauche) / D (droite) — schéma conception 02-gameplay (étiquettes AZERTY). Appuie sur V pour basculer l'assistance de vol (FA ON/OFF). En FA OFF, maintiens la tangage (souris vers le bas) pendant plusieurs secondes. → attendu : Z accélère (poussée principale ~84 au niveau 2), Shift augmente la vitesse max et le FOV, S freine. Les touches étiquetées A/E commandent le LACET et Q/D le ROULIS (T-0043 : codes physiques yaw_left KeyQ, yaw_right KeyE, roll_left KeyA, roll_right KeyD ; étiquettes AZERTY A/E = lacet, Q/D = roulis — conception 02-gameplay ligne 33 ; T-0041 remplacé). FA ON : la rotation suit les commandes avec un léger délai. FA OFF : la vitesse angulaire s'accumule mais reste bornée à ±2×rate (tangage ~3,6 rad/s), aucun dépassement, quaternion normalisé (pas de NaN) — bornage S2 § 3.4 c (T-0029).
- [ ] S3 [C1, C2, T-0011, T-0015, T-0017, T-0020, T-0028, T-0030] Mode monde. Descends (Ctrl) vers ~50 m au-dessus du terrain. Vol en longeant le relief ; observe les couleurs ; traverse des limites de chunks de profondeurs différentes. → attendu : Cinq biomes visibles : fonds ~38 %, herbe ~32 %, roche ~13 %, neige ~9 %, sable ~8 % (±5 ; stats sur 20 000 points, T-0015 avec seuils de frontière figés par T-0028). Terrain continu, sans trou ni déchirure entre chunks ; les jupes masquent les décalages de profondeur (écart perçu ≤ 0,5 m sur 200 directions, T-0020/T-0030) ; le maillage concorde avec le relief pur ≤ 1e-3 m (vérifié par les tests node, T-0011/T-0017).
- [ ] S4 [C3, T-0012, T-0021, T-0032] Mode monde. Monte (Espace) ou vole vers l'horizon pour voir le terrain lointain ; compare le détail des chunks proches et lointains. → attendu : Chunks proches détaillés (profondeur jusqu'à 6), lointains plus grossiers (profondeur 0) ; terrain continu sans saut de LOD visible ; terrain_ready devient vrai en ≤ 10 s simulées. PlanetRenderer est découpé sous 300 lignes (helpers extraits dans chunk_view.js, T-0032).
- [ ] S5 [C4, T-0014] Mode monde. Vole vite (Z + Shift) puis fait des rotations nettes ; observe la caméra et le décor pendant le vol et les virages. → attendu : La caméra suit rigidement derrière le vaisseau (−Z local), sans dérive de position ; l'orientation a un léger retard (ROTATION_STIFFNESS) ; le décor ne tremble pas (position interpolée entre les pas, aucun saut > 1 image à 350 m/s) ; le FOV augmente avec la vitesse (T-0014).
- [ ] S6 [T-0013, T-0034] Mode monde. Observe le soleil (direction, il éclaire le côté jour) et les étoiles en arrière-plan ; vole vers le côté nuit (ou observe le terminateur jour/nuit). → attendu : Le soleil éclaire le côté jour ; les étoiles sont visibles dans l'espace profond ; le côté nuit est sombre mais coloré (océan ≈ albedo × Cfg.Sun.AMBIENT, pas noir pur — T-0034) ; tone mapping ACESFilmic (T-0013).
- [ ] S7 [T-0033] Ouvre l'aperçu du monde (commande open_preview via URL de scénario, ou observe la capture j1_preview_planet) ; varie l'altitude et le tangage (preview_view). → attendu : La planète A avec relief et biomes, le soleil, les étoiles et l'ambiance sont rendus ; preview_ready devient vrai ; aucune tache noire (target du soleil masquée) ; côté nuit coloré (T-0033).
- [ ] S8 [C4, T-0024, T-0035] Ouvre le banc d'essai (open_testbed puis testbed_spawn(350), ou observe la capture testbed_fly) ; observe le vol horizontal et la piste. → attendu : Terrain plat 2 km × 2 km + piste centrale (600 × 40 m) ; le vaisseau vole horizontalement à 350 m/s (autopilote, airDensity 0 → vitesse max 350) ; position interpolée, aucun saut > 1 image, décor stable ; relief déterministe (graine 7), zone plate de rayon 300 (ancres T-0035, intégration T-0024).
- [ ] S9 [C3, T-0026, T-0038, T-0039] Ouvre les scénarios j1_space_8km.json, j1_approach.json et j1_low_50m.json (ou observe les captures correspondantes) ; à chaque palier, observe la planète et le relief ; les scénarios 8 km et 300 m enchaînent teleport puis camera_pitch(−75) puis camera_pitch(−45) avant wait_until terrain_ready ; j1_low_50m.json est inchangé. → attendu : 8 km : disque de la planète visible (~14°, caméra pitchée −75° via camera_pitch, offset tan×LOOK_AHEAD ≈ −111,96 m — T-0038/T-0039) ; 300 m : relief et biomes visibles, horizon tangent dans le cadre (pitch −45°, ≈ −30 m — T-0039) ; 50 m : relief de près sans pitch ; terrain_ready vrai à chaque palier en ≤ 10 s simulées (timeout 30 des scénarios) ; captures sans trou et j1_approach distinct de j1_space_8km (T-0026).
- [ ] S10 [T-0044, T-0053] Lis docs/vol-nms-mapping.md (dépôt) : tableau de mapping et section « Divergences spec ↔ NMS ». Puis en jeu (mode monde) : pointer lock, appuie sur V (FA OFF), vole dans le vide (Espace au-delà de ~600 m d'altitude ou teleport 8 km), maintiens Z puis relâche : observe la vitesse pendant plusieurs secondes. → attendu : Document (après fusion T-0053) : tableau 5 colonnes (mécanique NMS | module du jeu | formule/spec | ticket existant | ticket M2) avec 13 lignes de mapping et IDs exacts (T-0045 contrat cfg/events, T-0046 gravity, T-0047 landing, T-0048 assist, T-0049 player, T-0050 boucle, T-0051 HUD, T-0052 scénarios) — plus aucune occurrence des anciens IDs faux (« T-0044 (contrat », « T-0045 (code gravity ») ; section « Divergences spec ↔ NMS » avec 6 points (a)-(f) et rappel du signalement humain. Config T-0045 (contrat, livré) : Cfg.Gravity/Landing/Assist présents dans game/src/core/cfg.js avec les valeurs spec §4/§6/§7 (cfg.test.js vert). En jeu : après relâchement de la poussée dans le vide (FA OFF), la vitesse est CONSERVÉE (inertie pure, spec §3.4 e — divergence (a) : pas de contre-poulée comme NMS vanilla) ; pas de touche E d'atterrissage (divergence (b) : atterrissage physique, M2) ; free look absent (divergence (c) : seul le pitch debug T-0038 existe).
- [ ] S11 [T-0047] Dans game/ : node --test tests/unit/landing.test.js (18 tests). Puis lis game/src/sim/landing.js : aucun import « relief » ni « world », valeurs via Cfg.Landing. Observation en jeu non possible à ce stade (câblage player M2 = T-0049, en attente) : le module est pur (spec S2 § 6, encadré § 0.7 — h et normale fournis par l'appelant). → attendu : Les 18 tests sont verts. altitudeAboveSurface : sol immergé 0, (1000,1010,5) = 10, (1000,1002.5,2) = 0,5 ; verticalSpeed : (0,−9,0) radial (0,1,0) → −9, tangentiel → 0. Déjà posé : recalage r = radius + max(h,0) + 1,75, v nulle, kind "landed" immédiat. Atterrissage 3 m/s train sorti tilt 10° → kind "landed", v = 0. Train rentré 2 m/s → bounce, damage 5 (MIN_DAMAGE), remontée à radius + h + 0,6. Impact 8 m/s train sorti → bounce damage 10 + rebond radial > 0 ; 11,31 m/s (v = (8,8,0)) → kind "destroyed", damage Infinity. Tilt 40° à 2 m/s → bounce (jamais landed). Eau (h < 0) : kind "water", damage 20×dt, v ×= max(0, 1−3dt), composante radiale entrante annulée ; r < radius → drowned Infinity ; radiale entrante > 10 → destroyed. Loin du sol → "none" ; autoRetractGear : alt 50 → gearDown false, alt 30 inchangé. dt = 0 → damage 0, aucun NaN. out réutilisé : même objet renvoyé.
- [ ] S12 [T-0048] Dans game/ : node --test tests/unit/assist.test.js (21 tests). Puis lis game/src/sim/assist.js : aucun new THREE.Vector3 dans les trois fonctions exportées, valeurs via Cfg.Assist. Observation en jeu non possible à ce stade (câblage player M2 = T-0049, en attente) : module pur (spec S2 §7). → attendu : Les 21 tests sont verts. preFlightAssist : copie champ par champ des commandes, missile exclu ; planet null ou FA OFF → takingOff false, pas d'échelle ; décollage landed + thrust > 0 → out.thrust = thrust × 0,15 jusqu'à altitude ≥ 6 m puis pleine poussée ; thrust négatif inchangé. postFlightAssist : garde au sol cible min(60, (radius + ground + 6 − r)/0,4) = 10 à altitude 2 m thrust 1 → v += dir×10 ; limiteur de descente vrMin = −max(4, (alt − 1,75) × 1,5) = −27,375 à alt 20 avec vr −50 → v += dir×22,625 ; demande nacelles : posé → 0, hover = 9/25 = 0,36 en stationnaire, climb saturé 1 en décollage ; suivi d'horizon en atmosphère (q et v tournés par T = rotation prevUp→dir), AUCUNE rotation en vide (inertie pure) ; FA OFF sans planète → demande brute (forward = thrust, up = lift, main = max(0,thrust)). brakeDemand : FA OFF → false ; thrust ≥ 0 → false ; |v|² < 1 → false ; vaisseau retourné → main 0 (réacteur coupé). Aucune allocation par appel ; dt ≤ 0 borné. Après fusion du correctif T-0054 (en attente), les tests sont scindés en assist.test.js + assist_brake.test.js avec total inchangé (21).
- [ ] S13 [T-0054] Dans game/ : wc -l tests/unit/assist.test.js tests/unit/assist_brake.test.js ; puis node --test tests/unit/assist.test.js tests/unit/assist_brake.test.js ; puis grep « brakeDemand » tests/unit/assist_brake.test.js et grep « preFlightAssist » tests/unit/assist.test.js. → attendu : assist.test.js ≤ 300 lignes (livré : 250) et assist_brake.test.js ≤ 300 (livré : 125) — l'ancien fichier unique faisait 336. Total de tests node identique à l'ancien fichier : 15 (assist.test.js : preFlightAssist + postFlightAssist) + 6 (assist_brake.test.js : 4 tests brakeDemand + cas limites prevUp nul et dt ≤ 0) = 21, tous verts. Assertions chiffrées conservées à l'identique (cible 10 à alt 2, limiteur −27,375 à alt 20, hover 0,36, main 0 vaisseau retourné). grep « brakeDemand » ≥ 1 dans assist_brake.test.js ; grep « preFlightAssist » ≥ 1 dans assist.test.js. Module src/sim/assist.js inchangé. Le correctif T-0055 (en attente) portera le total à 23 (test sans-allocation statique + identité d'objets) et ajoutera le newline final.
- [ ] S14 [T-0046] Dans game/ : node --test tests/unit/gravity.test.js (11 tests). Puis lis game/src/sim/gravity.js : aucun new THREE.Vector3 dans gravityAt/computeEnvironment, commentaire d'en-tête sur l'absence de géante gazeuse en M2 (Tempestas = M7). Observation en jeu non possible à ce stade (câblage player M2 = T-0049, en attente) : module pur (spec S2 §4). → attendu : Les 11 tests sont verts. planetCenter : Terra (0,0,0), Kharon (16000,0,0), Mineria (9000,0,6000), id inconnu → origine sans exception. nearestPlanet : 0/1/2 aux centres ; null à (50000,50000,50000) (> 3000 m de tout centre). Gravité : surface Terra r = 1000 → 9 m/s² ; m(1600) = 1, m(1800) = 2, m(2000) = 3 (continuité) ; r borné à 500 m → 36 m/s² (≤ 4·g0) ; r < 1e-9 → planète ignorée, pas de NaN. Somme à (8000,0,0) : Terra 0.140625, Kharon 0.171875, Mineria 0.18886 (±1e-4), somme vectorielle des trois. computeEnvironment((0,1500,0)) : planet 0, altitude 500, airDensity ≈ 0.0439 ; loin des planètes : planet null, altitude Infinity, airDensity 0, gravity ≠ 0. Fronde : (1900,0,0) avec vitesse tangentielle 250 m/s → déviation > 20° après 10 s et |v| conservé à ±5 %. out réutilisé entre appels : même référence.

### Critères de sortie
- [ ] C1 · tools/check.sh vert ; stats de biomes de Terra (20 000 points) : fonds 38 %, herbe 32 %, roche 13 %, neige 9 %, sable 8 % (±5)
- [ ] C2 · Concordance maillage / relief pur ≤ 1e-3 m sur les bords ; écart perçu ≤ 0,5 m sur 200 directions
- [ ] C3 · Scénario 8 km → 50 m : terrain_ready vrai en ≤ 10 s simulées à chaque palier, captures sans trou
- [ ] C4 · Vol à 350 m/s dans le banc d'essai : position interpolée (aucun saut > 1 image) ; test humain : souris naturelle, décor qui ne tremble pas

### Fonctionnalités livrées à vérifier
- [ ] T-0009 · Modèle vaisseau joueur S-32 Kite : passe 1 (volume, dimensions, ancrages) (asset)
- [ ] T-0010 · MathSim : helpers, mulberry32, integrateRotation + tests (code)
- [ ] T-0011 · Noise : bruit simplex 3D seedé + tests (code)
- [ ] T-0012 · Quadtree : clés de chunk, faces du cube, LOD split/merge + tests (code)
- [ ] T-0013 · WorldEnv + SunLight + Stars : environnement, soleil, fond d'étoiles + tests (code)
- [ ] T-0014 · ChaseCamera : caméra de poursuite, élan, FOV, freeze + tests (code)
- [ ] T-0015 · ReliefRawSim : continents, crêtes, normale, stats biomes + tests (code)
- [ ] T-0016 · FlightSim 1/3 : playerParams, airDensity, maxSpeed + tests (code)
- [ ] T-0017 · Shader terrain v1 : GLSL + PlanetMaterials (uniforms Cfg, cache) (shader)
- [ ] T-0018 · FlightSim 2/3 : step (posé), turbo, rotation + tests (code)
- [ ] T-0019 · FlightSim 3/3 : updateTranslation (poussée, assistance, limiteurs) + tests (code)
- [ ] T-0020 · ChunkMesh + TerrainWorkerPool : maillage, skirt, concordance, file (code)
- [ ] T-0021 · PlanetBody + PlanetRenderer : quadtree de chunks, océan, terrain_ready (code)
- [ ] T-0022 · Player : vaisseau joueur (FlightSim, placeAt, tangentBasis) + tests (code)
- [ ] T-0024 · Banc d'essai : terrain plat, piste, vol 350 m/s interpolé, scénario (integration)
- [ ] T-0025 · main.js : univers, vaisseau, caméra de poursuite, commandes debug (integration)
- [ ] T-0026 · Scénarios J1 : espace 8 km, approche 300 m, basse altitude 50 m (integration)
- [ ] T-0027 · Assets : placeholder partagé et .glb corrompu non compté chargé (integration)
- [ ] T-0028 · ReliefRawSim : tests de frontière des seuils de biome (spec S1 § 4) (correctif)
- [ ] T-0029 · FlightSim : bornage ω à ±2×rate en FA OFF (S2 § 3.4 c) + test corrigé (correctif)
- [ ] T-0030 · ChunkMesh : boucle de jupe sans allocation par sommet (correctif)
- [ ] T-0031 · Player : tests placeAt ancrés sur la convention sphérique (S1 § 5) (correctif)
- [ ] T-0032 · PlanetRenderer : découper sous 300 lignes (helpers + tests scindés) (code)
- [ ] T-0033 · world_preview : planète A, soleil, étoiles, preview_view/preview_ready (code)
- [ ] T-0034 · world_preview : setup WorldEnv (lumière ambiante) — océan noir la nuit (correctif)
- [ ] T-0035 · Testbed : remplacer le test tautologique de détermination par des ancres (correctif)
- [ ] T-0036 · main.js : réduire sous 300 lignes (JSDoc compressibles) (correctif)
- [ ] T-0038 · Caméra : pitch de visée debug (setLookPitch + commande camera_pitch) (code)
- [ ] T-0039 · Scénarios J1 : pitch de caméra aux paliers 8 km et 300 m (integration)
- [ ] T-0040 · Vaisseau visible au spawn : préchargement .glb attendu avant createGame (integration)
- [ ] T-0042 · Actif joueur : test de régression du .glb Kite instancié (passe 1, T-0009) (code)
- [ ] T-0044 · Docs : note mapping mécaniques NMS → modules → tickets (vol) (integration)
- [ ] T-0046 · Sim gravity : gravityAt, computeEnvironment, nearestPlanet (spec §4) + tests (code)
- [ ] T-0047 · Sim landing : altitude, verticalSpeed, autoRetractGear, resolveContact (spec §6) (code)
- [ ] T-0048 · Sim assist : preFlightAssist, postFlightAssist, brakeDemand (spec §7) (code)
- [ ] T-0053 · Docs : corriger les IDs du mapping vol dans docs/vol-nms-mapping.md (integration)
- [ ] T-0054 · Test assist : scinder assist.test.js (336 lignes) sous 300 par fichier (correctif)

## Objectif
Voler autour de Terra de 8 km jusqu'à 50 m sans trou ni saut de LOD, et essayer le vol sur un banc d'essai plat.

## Retour humain du 17/12/2026 20:22

> Retour de la feuille de test (point par point) :
> 
> DÉFAUTS (un ticket correctif par défaut, avec un test de régression) :
> D1. (point 1) S1 [C4, T-0022, T-0025, T-0009, T-0027, T-0031, T-0036] Lance le serveur (tools/web/serve.mjs) et ouvre l'URL du jeu (mode « monde » par défaut). Clique sur le…
>     Constaté : je ne vois pas le vasseaux integre le [captures : .usine/pieces/test-T-0037-mxry2ajy.png]
> D2. (point 2) S2 [T-0010, T-0016, T-0018, T-0019, T-0029] Mode monde. Maintiens W (poussée principale) puis Shift (turbo). Roule avec A/D, lacet avec Q/E. Appuie sur V pour …
>     Constaté : je veux zqsd pas qwerty
> D3. (point 14) T-0009 · Modèle vaisseau joueur S-32 Kite : passe 1 (volume, dimensions, ancrages) (asset)
>     Constaté : (pas de description)
> 
> OK, ne pas toucher : points 4
> 
> Non testés : points 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42

## Retour humain du 17/12/2026 20:49

> Retour de la feuille de test (point par point) :
> 
> DÉFAUTS (un ticket correctif par défaut, avec un test de régression) :
> D1. (point 2) S2 [T-0010, T-0016, T-0018, T-0019, T-0029] Mode monde. Maintiens Z (poussée principale) puis Shift (turbo) ; S freine. Lacet avec Q (gauche) / D (droite), rou…
>     Constaté : lasset avec a et e et roulie avec q et d
> 
> OK, ne pas toucher : points 4
> 
> Non testés : points 1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44

## Retour humain du 17/12/2026 21:15

> Retour de la feuille de test (point par point) :
> 
> DÉFAUTS (un ticket correctif par défaut, avec un test de régression) :
> D1. (point 2) S2 [T-0010, T-0016, T-0018, T-0019, T-0029] Mode monde. Maintiens Z (poussée principale) puis Shift (turbo) ; S freine. Lacet avec Q (gauche) / D (droite), rou…
>     Constaté : je veux le roulie avec q et d
> 
> OK, ne pas toucher : points 4
> 
> Non testés : points 1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44

## Journal
- 17/12/2026 17:23 · usine · ticket créé
- 17/12/2026 17:25 · pilote · Résumé du jalon M1 (5 lignes). (1) Livré : la planète Terra (relief 5 biomes, quadtree LOD, jupes anti-trous), le vol (FlightSim 3 tiers, caméra de poursuite interpolée, ShipInput souris+clavier) et le banc d'essai plat 2 km avec vol autopiloté à 350 m/s ; tools/check.sh vert, 36 tickets terminés. (2) Sorties couvertes : C1 stats biomes ±5 (fonds 38/herbe 32/roche 13/neige 9/sable 8), C2 concordance maillage ≤ 1e-3 m et écart perçu ≤ 0,5 m, C3 terrain_ready ≤ 10 s simulées aux paliers 8 km/300 m/50 m sans trou, C4 vol 350 m/s interpolé (aucun saut > 1 image) + souris naturelle, décor stable. (
- 17/12/2026 17:26 · pilote · Fiche de test réécrite après livraison de T-0038 (setLookPitch + commande camera_pitch) et T-0039 (scénarios j1_space_8km/j1_approach pitchés −75°/−45°) : scénario « Paliers J1 » élargi pour couvrir les deux tickets (steps teleport → camera_pitch → wait_until terrain_ready), les 8 autres scénarios conservés verbatim. Total : 9 scénarios, C1-C4, 29 tickets.
- 17/12/2026 20:22 · humain · refusé : Retour de la feuille de test (point par point) : DÉFAUTS (un ticket correctif par défaut, avec un test de régression) : D1. (point 1) S1 [C4, T-0022, T-0025, T-0009, T-0027, T-0031, T-0036] Lance le serveur (tools/web/serve.mjs) et ouvre l'URL du jeu (mode « monde » par défaut). Clique sur le…     Constaté : je ne vois pas le vasseaux integre le [captures : .usine/pieces/test-T-0037-mxry2ajy.png] D2. (point 2) S2 [T-0010, T-0016, T-0018, T-0019, T-0029] Mode monde. Maintiens W (poussée principale) puis Shift (turbo). Roule avec A/D, lacet avec Q/E. Appuie sur V pour …     Constaté : j
- 17/12/2026 20:23 · pilote · Retour humain du test M1 traité — correspondance : D1 (vaisseau invisible, sphère bleue placeholder au spawn ; preloadAll jamais appelé + GLTFLoader.parse asynchrone) → T-0040 (integration : Assets.preloadAsync + boot attend le préchargement avant createGame ; capture j1_spawn). D2 (« je veux zqsd pas qwerty ») → T-0041 (contrat : Cfg.Keys alignés sur les étiquettes AZERTY ZQSD — yaw KeyA/KeyD = Q/D étiquetés, roulis KeyQ/KeyE = A/E étiquetés ; contrats.test.js mis à jour). D3 (point 14 sur T-0009, modèle Kite jamais vérifié) → T-0042 (code : test de régression player_ship_asset.test.js — inst
- 17/12/2026 20:25 · pilote · Fiche réécrite après livraison des correctifs D1/D2 : scénario S1 enrichi (silhouette Kite au spawn via Assets.preloadAsync avant createGame, T-0040 ; régression T-0042 citée dans l'attendu), scénario S2 passé au schéma ZQSD AZERTY (poussée Z/S, lacet Q/D, roulis A/E — T-0041 cité dans l'attendu). L'outil refuse T-0041 et T-0042 dans les listes « couvre » (éléments hors vocabulaire de la fiche : contrat / encore en cours) : leur couverture reste tracée dans les textes d'attendu de S1/S2. Publication acceptée : 9 scénarios, C1-C4, 30 tickets.
- 17/12/2026 20:26 · pilote · Fiche réécrite après livraison de T-0042 : scénario S1 couvre désormais T-0040 + T-0042 (silhouette Kite au spawn + régression des cotes visuelles spec T-0009 § 3.1 : empaquetages triés (2,84 ; 8,70 ; 12,48) ±0,05 m, centre (0 ; 0,82 ; 0) ±0,10 m). Publication acceptée : 9 scénarios, C1-C4, 31 tickets livrés. T-0041 (contrat ZQSD) reste hors vocabulaire « couvre » de l'outil, tracé dans l'attendu de S2.
- 17/12/2026 20:49 · humain · refusé : Retour de la feuille de test (point par point) : DÉFAUTS (un ticket correctif par défaut, avec un test de régression) : D1. (point 2) S2 [T-0010, T-0016, T-0018, T-0019, T-0029] Mode monde. Maintiens Z (poussée principale) puis Shift (turbo) ; S freine. Lacet avec Q (gauche) / D (droite), rou…     Constaté : lasset avec a et e et roulie avec q et d OK, ne pas toucher : points 4 Non testés : points 1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44
- 17/12/2026 20:50 · pilote · Second retour humain (point 2) — D1 « lasset avec a et e et roulie avec q et d » : le constat correspond EXACTEMENT à la table Cfg.Keys D'AVANT T-0041 sous layout AZERTY (lacet = codes physiques KeyQ/KeyE = étiquettes A/E ; roulis = KeyA/KeyD = étiquettes Q/D). Or le dépôt fusionné (T-0041#1, 17/12 20:23) contient : YAW_LEFT « KeyA » (étiquette Q), YAW_RIGHT « KeyD » (étiquette D), ROLL_LEFT « KeyQ » (étiquette A), ROLL_RIGHT « KeyE » (étiquette E) — vérifié dans game/src/core/cfg.js (bloc Keys + commentaire ZQSD) et game/src/core/input_setup.js (buildBindings lit Cfg.Keys, aucun codage en dur
- 17/12/2026 21:15 · humain · refusé : Retour de la feuille de test (point par point) : DÉFAUTS (un ticket correctif par défaut, avec un test de régression) : D1. (point 2) S2 [T-0010, T-0016, T-0018, T-0019, T-0029] Mode monde. Maintiens Z (poussée principale) puis Shift (turbo) ; S freine. Lacet avec Q (gauche) / D (droite), rou…     Constaté : je veux le roulie avec q et d OK, ne pas toucher : points 4 Non testés : points 1, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44
- 17/12/2026 21:16 · pilote · 3e retour humain (point 2) — D1 « je veux le roulie avec q et d » : la conception tranche (docs/conception/02-gameplay.md ligne 33 : Z/S poussée ; Q/D roulis ; A/E lacet), soit le schéma observé par l'humain avant T-0041 (étiquettes AZERTY : lacet A/E = KeyQ/KeyE, roulis Q/D = KeyA/KeyD). T-0041 avait inversé ce schéma par rapport à la conception. Correspondance : D1 → T-0043 (contrat : rétablit les 4 valeurs Cfg.Keys + commentaires citant 02-gameplay + contrats.test.js mis à jour). Journal de T-0041 annoté (remplacé). Point 4 (OK) non touché ; aucune demande An ni idée In. T-0037 reste en tes
- 17/12/2026 21:30 · pilote · Fiche réécrite après livraison de T-0044 (note docs/vol-nms-mapping.md) : nouveau scénario S10 couvrant T-0044 (lecture du document + vérification en jeu de la divergence (a) : inertie pure en vide FA OFF). S2 mis à jour vers le schéma conception T-0043 (lacet étiquettes A/E, roulis Q/D ; T-0041 remplacé) — les 8 autres scénarios conservés verbatim. Publication acceptée : 10 scénarios, C1-C4, 32 tickets livrés. T-0043 (contrat) reste hors vocabulaire « couvre » de l'outil, tracé dans l'attendu de S2. Défaut repéré : docs/vol-nms-mapping.md livré par T-0044 avec les IDs décalés d'un rang (fusio
- 17/12/2026 21:31 · pilote · Fiche réécrite après livraison de T-0053 (correctif docs/vol-nms-mapping.md : 13 lignes de mapping, IDs exacts T-0045…T-0052) : le scénario S10 couvre désormais T-0044 + T-0053 (lecture du document corrigé + vérification en jeu de la divergence (a) inertie pure en vide FA OFF) ; l'attendu trace aussi le contrat T-0045 (Cfg.Gravity/Landing/Assist + events player:* livrés, cfg.test.js vert — contrat hors vocabulaire « couvre », tracé en attendu comme T-0041/T-0043). Les 9 autres scénarios conservés verbatim. Publication acceptée : 10 scénarios, C1-C4, 33 tickets livrés. T-0046…T-0052 toujours pr
- 17/12/2026 21:32 · pilote · Fiche réécrite après livraison de T-0047 (sim landing, module pur spec S2 §6) : nouveau scénario S11 couvrant T-0047 (node --test landing.test.js 18 tests + relecture du module : aucun import relief/world, valeurs via Cfg.Landing ; attendu chiffré : altitude 0/10/0,5, atterrissage 3 m/s → landed, train rentré 2 m/s → bounce dégât 5, 8 m/s → dégât 10, 11,31 m/s → destroyed, tilt 40° → bounce, eau 20×dt, drown, autoRetractGear 50/30, dt 0 sans NaN). Observation en jeu impossible à ce stade (câblage player = T-0049, en attente) : tracé dans l'attendu de S11. Les 10 scénarios précédents conservés
- 17/12/2026 21:34 · pilote · Fiche réécrite après livraison de T-0048 (sim assist, module pur spec S2 §7, 21 tests) : nouveau scénario S12 couvrant T-0048 (node --test assist.test.js + relecture du module : pas de new THREE.Vector3 dans les exports, valeurs via Cfg.Assist ; attendu chiffré : copie sans missile, décollage ×0,15 jusqu'à 6 m, garde au sol cible 10 à alt 2, limiteur −27,375 à alt 20, hover 0,36, climb saturé 1, pas de rotation en vide, brakeDemand retourné → main 0 ; scission T-0054 en attente tracée dans l'attendu). Observation en jeu impossible avant le câblage player (T-0049) : tracé dans l'attendu. Les 11
- 17/12/2026 21:35 · pilote · Fiche réécrite après livraison de T-0054 (scission des tests assist) : nouveau scénario S13 couvrant T-0054 (wc -l : assist.test.js 250 ≤ 300 et assist_brake.test.js 125 ≤ 300 ; node --test sur les deux fichiers : 15 + 6 = 21 tests verts, total identique à l'ancien fichier unique de 336 lignes ; assertions chiffrées conservées ; grep brakeDemand/preFlightAssist ; module src inchangé ; T-0055 en attente tracé dans l'attendu : total 23 + newline final). Les 12 scénarios précédents conservés verbatim. Publication acceptée : 13 scénarios, C1-C4, 36 tickets livrés. Restent hors fiche : T-0046 (grav
- 17/12/2026 21:36 · pilote · Fiche réécrite après livraison de T-0046 (sim gravity, module pur spec S2 §4, 11 tests) : nouveau scénario S14 couvrant T-0046 (node --test gravity.test.js + relecture du module : pas de new THREE.Vector3 dans gravityAt/computeEnvironment, commentaire d'en-tête géante gazeuse M7 ; attendu chiffré : centres + nearestPlanet/null > 3000 m, gravité surface 9 m/s², m(1600)=1/m(1800)=2/m(2000)=3, r borné 500 → 36 m/s², somme (8000,0,0) = 0.140625/0.171875/0.18886, computeEnvironment alt 500 + airDensity 0.0439, fronde > 20° et |v| ±5 %, out réutilisé). Observation en jeu impossible avant le câblage

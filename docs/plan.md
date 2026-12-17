# Plan des tickets — « Trois Planètes » (Three.js)

Découpage proposé au pilote : pour chaque jalon, la liste ORDONNÉE des tickets à venir. Les jalons du jeu
(conception § 11, validés) sont M1 → M7 ; le plan de production détaillé (référence
`docs/reference/trois-planetes/04-plan-jalons.md`) les découpe en lots techniques J1 → J13 :

| Jalon du jeu | Lots de production |
|---|---|
| M1 — Une planète, le vol, le banc d'essai | J1 |
| M2 — Gravité, atterrissage, assistance, ATH minimal, mers et ciel | J2 + J3 |
| M3 — Système complet, bases, minage, marché | J4 + J5 |
| M4 — Combat du joueur et ennemis | J6 + J7 |
| M5 — Tourelles, raids, gestion de base | J8 + J9 |
| M6 — Finition de la boucle et espace | J10 + J11 |
| M7 — Décor lointain, géante gazeuse, polissage et performance | J12 + J13 |

## État : ce que T-0001 (architecture) a déjà posé

Le ticket `contrat` J1-01 de la référence est FAIT par T-0001, à part les stubs de scène (sim/world/entities :
créés par les tickets `code` qui les implémentent, avec leur test) et les scénarios `j1_preview_*` (ticket
J1-01bis ci-dessous). Sont en place : `core/cfg.js` (complet, M1 → M6), `core/ids.js`, `core/events.js`
(EventMap du jeu), `core/types/` (5 types de vol), `core/ship_input.js` + `core/input_setup.js` (réel) +
`core/assets.js` (stub), `main.js` (démarrage minimal sans erreur), tests `contrats.test.js` + `types.test.js`
+ `smoke.test.js`, scénario `smoke.json`, `docs/architecture.md`, skills du projet.

## Règles du découpage (rappel)

1. Contrats d'abord : tout fichier lu par deux tickets est créé (même en stub typé) par un ticket `contrat`
   antérieur. `cfg.js` et `events.js` sont des goulets : un seul ticket `contrat` par jalon les modifie.
2. 1 à 4 fichiers par ticket, test compris ; deux tickets parallèles ne partagent AUCUN fichier.
   « → » dans Dép. = séquentiel (même fichier).
3. Un fichier ≤ 300 lignes : une `*Sim` par sous-problème.
4. Tout ticket `code` sur `src/sim/` crée son `tests/unit/<module>.test.js` ; tout ticket visuel a un scénario
   de capture. Les lignes « tests » ne sont pas répétées dans les tableaux.
5. Chaque ticket a des exemples chiffrés testables (conception § citée) ; le pilote les recopie dans le ticket.

---

## Jalon M1 — Une planète, le vol, le banc d'essai (lot J1)

Critère de sortie (conception § 11) : voler autour de Terra de 8 km jusqu'à 50 m sans trou ni saut de LOD ;
stats de biomes de Terra (20 000 points) : fonds 38 %, herbe 32 %, roche 13 %, neige 9 %, sable 8 % (±5) ;
concordance maillage/relief pur ≤ 1e-3 m ; scénario 8 km → 50 m sans trou ; vol à 350 m/s interpolé sur le
banc d'essai.

| # | Titre | Type | Fichiers | Dép. | Skill |
|---|---|---|---|---|---|
| 1 | Stubs sim/world/entities du J1 (signatures + valeurs neutres, d'après la référence game-contrats-j1) + scénarios `j1_preview_planet`, `j1_preview_sky` | contrat | `src/sim/math_sim.js`, `src/sim/flight_sim.js`, `src/sim/relief_raw_sim.js`, `src/sim/noise.js`, `src/sim/quadtree.js`, `src/world/*.js` (8 fichiers de la référence), `src/entities/*.js` (2), `src/debug/world_preview.js`, `scenarios/j1_preview_*.json` | — | architecture-jeu |
| 2 | MathSim : mulberry32, helpers (V-01) | code | `src/sim/math_sim.js` | 1 | tests-node |
| 3 | ShipInput : manche virtuel, fronts, poll (S2 § 1) | code | `src/core/ship_input.js` | 1 | three-js, tests-node |
| 4 | Noise : bruit simplex seedé, fBm, crêtes ridged (S1 § 3) | code | `src/sim/noise.js` | 1 | terrain-procedural |
| 5 | ReliefRawSim : hauteurs, normales, biomes, stats (S1 § 3-4) | code | `src/sim/relief_raw_sim.js` | 4 | terrain-procedural, tests-node |
| 6 | FlightSim : paramètres, densité de l'air, vitesse max (V-04) | code | `src/sim/flight_sim.js` | 2 | tests-node |
| 7 | FlightSim : boost, rotation, posé (V-05) | code | `src/sim/flight_sim.js` | 6 → | tests-node |
| 8 | FlightSim : translation, freinage intelligent, deux physiques (V-06) | code | `src/sim/flight_sim.js` | 7 → | tests-node |
| 9 | Assets : liste des modèles, préchargement GLTFLoader (S5 § 1.1) | code | `src/core/assets.js` | 1 | three-js |
| 10 | Quadtree du cube-sphère : conventions chunkId/chunkSize/faceUvToDir (S1-02, S1-11) | code | `src/sim/quadtree.js` | 1 | terrain-procedural, tests-node |
| 11 | ChunkMesh : maillage des chunks + concordance avec le relief pur ; pool avec file de priorité (fil principal, D-03) | code | `src/world/chunk_mesh.js`, `src/world/worker_pool.js` | 5, 10 | terrain-procedural |
| 12 | Planet : PlanetRenderer (LOD, jupes, budget d'uploads), PlanetBody, océan provisoire | code | `src/world/planet.js`, `src/world/planet_renderer.js` | 11 | three-js |
| 13 | Shader du terrain v1 : biomes par hauteur/pente/latitude, palette en uniforms, chunks logdepthbuf | shader | `src/world/shaders/terrain.js`, `src/world/planet_materials.js` | 1 | shaders-three |
| 14 | Environnement : renderer ACES + logarithmicDepthBuffer, soleil fixe, étoiles Points ; world_preview complété | code | `src/world/world_env.js`, `src/world/sun.js`, `src/world/stars.js`, `src/debug/world_preview.js` | 1 | three-js, pilotage-navigateur |
| 15 | ChaseCamera : poursuite 24/6 m, retard de ROTATION seulement (V-14, S2 § 10) | code | `src/entities/chase_camera.js` | 2 | three-js |
| 16 | Player : intégration maison (la sim intègre la position), place_at, step vol seul | code | `src/entities/player.js` | 8 | three-js |
| 17 | Modèle du vaisseau S-32 Kite (CC BY 4.0, sans inscriptions ni gueule de requin), nez vers +Z | asset | `assets/sculta/player_ship.sculta` (+ `.glb`, aperçu) | — | assets-3d |
| 18 | Banc d'essai plat : terrain 2 km × 2 km, piste, vaisseau, caméra, gravité uniforme | integration | `src/testbed/testbed.js`, `game/scenarios/testbed_fly.json` | 16 | three-js, scenarios-captures |
| 19 | Intégration : main.js, universe (planète A), apparition en l'air, commandes teleport/terrain_ready/stats | integration | `src/main.js`, `src/world/universe.js`, `src/debug/debug_commands.js` | 12, 14, 15, 16 | scenarios-captures |
| 20 | Scénarios M1 : `j1_space_8km`, `j1_approach`, `j1_low_50m` (captures sans trou) | integration | `game/scenarios/*.json` | 19 | scenarios-captures |

Test humain : sensation de la souris, lisibilité du relief, aucun tremblement du décor à pleine vitesse.

## Jalon M2 — Gravité, atterrissage, assistance, ATH minimal, mers et ciel (lots J2 + J3)

Critères de sortie : posé < 6 m/s et < 25° → `player_landed` ; crash > 10 m/s → destruction ; eau à grande
vitesse → mort ; ATH affiche vitesse, ALT, V/S, train, coque ; halo visible depuis 8 km ; coucher de soleil
orangé (phase 0,25) ; entrée rasante à 1000 m/s survit, piqué à 1400 m/s détruit.

| # | Titre | Type | Fichiers | Dép. | Skill |
|---|---|---|---|---|---|
| 1 | Contrats M2 : vérifier Cfg (Gravity, Air, Landing, Death, Hud, Messages), types `ContactResult`, `HudData`, événements | contrat | `src/core/cfg.js`, `src/core/events.js`, `src/core/types/contact_result.js`, `src/core/types/hud_data.js` | M1 | architecture-jeu |
| 2 | GravitySim : gravité sommée ×3 hors atmosphère,FlightEnv (V-07, S2 § 4) | code | `src/sim/gravity_sim.js` | 1 | tests-node |
| 3 | LandingSim : posé, rebond, crash, eau (V-09 ; hauteur/normale fournies par l'appelant) | code | `src/sim/landing_sim.js` | 1 | tests-node |
| 4 | MessageQueue (pur) + module Messages DOM (S4-09) | code | `src/ui/message_queue.js`, `src/ui/messages.js` | 1 | tests-node, three-js |
| 5 | Formatteurs de l'ATH purs (S4-07) | code | `src/ui/hud_format.js` | 1 | tests-node |
| 6 | Thème holographique CSS (verre teinté, lueur cyan, lignes de balayage, coins biseautés) | code | `src/ui/hud_theme.js` | 1 | three-js |
| 7 | ATH : 4 panneaux (VOL, SYSTÈMES, OPÉRATIONS, NAVIGATION), 15 Hz, écriture si changement | code | `src/ui/hud.js` | 5, 6 | three-js |
| 8 | AssistSim : avant-pas (annulation de dérive, demande de freinage) (V-10) | code | `src/sim/assist_sim.js` | 2 | tests-node |
| 9 | AssistSim : après-pas (garde au sol 6 m, horizon, limiteur de descente, décollage 15 %) (V-11) | code | `src/sim/assist_sim.js` | 8 →, 3 | tests-node |
| 10 | Modèles du train tricycle (S5-T04) | asset | `assets/sculta/player_gear_nose.sculta`, `player_gear_main.sculta` | — | assets-3d |
| 11 | LandingGear : animation de sortie/rentrée 1,5 s (V-16) | code | `src/entities/landing_gear.js` | 10 | three-js |
| 12 | Player.step complet + événements (posélanded, décollage, dégâts) (V-13) | code | `src/entities/player.js` | 9, 3 | three-js |
| 13 | Intégration : mort, caméra figée 3 s, réapparition, G et V lus AVANT le vidage, ATH rempli | integration | `src/main.js`, `src/game_messages.js`, `src/debug/debug_commands.js` | 7, 12 | scenarios-captures |
| 14 | Scénarios M2a : `j2_land_soft`, `j2_crash_60`, `j2_water`, `j2_takeoff_z`, `testbed_land` | integration | `game/scenarios/*.json` | 13 | scenarios-captures |
| 15 | Contrats M2b : vérifier Cfg (Atmosphere, Sun, Clouds, Reentry, palettes PLANETS) | contrat | `src/core/cfg.js` | 14 | architecture-jeu |
| 16 | SunPathSim + SkySim (S1-03) | code | `src/sim/sun_path_sim.js`, `src/sim/sky_sim.js` | 15 | tests-node |
| 17 | Soleil : trajectoire 20 min, couleur, jour/nuit, éclairage des bases (S1-08) | code | `src/world/sun.js` | 16 | three-js |
| 18 | Atmosphère Rayleigh + Mie par shader, fonction partagée (S1-05, S1 § 12) | shader | `src/world/atmosphere.js`, `src/world/shaders/atmosphere.js`, `src/world/shaders/atmosphere_common.js` | 15 | shaders-three |
| 19 | Océan : écume, vagues, reflets, Fresnel sur la géométrie des chunks (S1 § 9.4) ; remplace la sphère provisoire | shader | `src/world/shaders/ocean.js`, `src/world/planet_renderer.js` | 15 | shaders-three |
| 20 | Nuages : couche procédurale 1220 m, fBm, couverture par planète (S1-06) | shader | `src/world/clouds.js`, `src/world/shaders/clouds.js` | 15 | shaders-three |
| 21 | ReentrySim : charge thermique, alertes 0,3/0,7, désintégration (V-19) | code | `src/sim/reentry_sim.js` | 15 | tests-node |
| 22 | Plasma de coque (V-18) | shader | `src/fx/hull_plasma.js`, `src/fx/shaders/hull_plasma.js` | 15 | shaders-three, particules-three |
| 23 | Intégration rentrée : lueur d'écran, tremblement de caméra décalé, alertes, jauge CHALEUR (V-20) | integration | `src/atmos_entry.js` | 21, 22 | scenarios-captures |
| 24 | Scénarios M2b : `j3_sunset`, `j3_space_halo`, `j3_dive_1400`, `j3_graze_1000`, `j3_sea_2m` | integration | `game/scenarios/*.json` | 23 | scenarios-captures |

Test humain : décollage, atterrissage, vol stationnaire, rase-mottes à 80 m/s, crash volontaire, contact avec
l'eau ; entrée de jour, coucher de soleil, vue de l'espace, entrée trop rapide.

## Jalon M3 — Système complet, bases, minage, marché (lots J4 + J5)

Critères de sortie : les 3 planètes visibles et posables ; réapparition sur le pad après crash ; nacelles à
π/2 en stationnaire ; crédit S-32 Kite visible ; scénario « gisement à 20 m, F maintenu » → la soute augmente ;
vente → crédits ; achat → niveau +1 ; mort → soute vide.

| # | Titre | Type | Fichiers | Dép. | Skill |
|---|---|---|---|---|---|
| 1 | Contrats M3a : vérifier Cfg (Base, EnemyBase, Ship.ENGINES, Ship.WING_PODS), type `BaseSiteData` | contrat | `src/core/cfg.js`, `src/core/types/base_site_data.js` | M2 | architecture-jeu |
| 2 | BaseSiteSim : recherche du site déterministe (pente < 5°, altitude > 10 m, côté jour) (S1-10) | code | `src/sim/base_site_sim.js` | 1 | tests-node |
| 3 | ReliefSim : aplanissement de la base (rayon 100 m + raccord 40 m) (S1-09) | code | `src/sim/relief_sim.js` | 2 | tests-node |
| 4 | Chunks : l'aplanissement passe par ReliefSim, concordance ≤ 0,5 m | code | `src/world/chunk_mesh.js` | 3 | terrain-procedural |
| 5 | Modèles QG, pad, hangar joueur (S5-T07) | asset | `assets/sculta/hq_player.sculta`, `pad.sculta`, `hangar.sculta` | — | assets-3d |
| 6 | Modèle QG ennemi (S5-T08) | asset | `assets/sculta/hq_enemy.sculta` | — | assets-3d |
| 7 | Structure + Base (PV, emplacements, réparation) (S4-13) | code | `src/entities/structure.js`, `src/entities/base.js` | 2 | three-js |
| 8 | Marqueurs : edgePlacement pur + pool DOM (S4-10, S4-21) | code | `src/ui/marker_math.js`, `src/ui/markers.js` | 5 (J2-05) | tests-node, three-js |
| 9 | Modèle nacelle orientable (S5-T05), puis fenêtres d'aile (S5-T06) | asset | `assets/sculta/player_wing_pod.sculta`, `player_ship.sculta` | M1-17 → | assets-3d |
| 10 | Flammes des réacteurs (tuyères ±0,48 m, ×2,2 en turbo) (V-15) | shader | `src/entities/engine_fx.js`, `src/fx/shaders/thruster.js` | 1 | shaders-three |
| 11 | Nacelles orientables pilotées par PodDemand (jamais les touches) (V-17) | code | `src/entities/wing_pods.js` | 10, 9 | three-js |
| 12 | Intégration : bases.js, réapparition sur le pad, planètes B et C, crédit Kite à l'écran | integration | `src/bases.js`, `src/main.js`, `src/world/universe.js` | 4, 7 | scenarios-captures |
| 13 | Contrats M3b : types économie (`Cargo`…), événement `cargo_changed`, vérifier Cfg (Resources, Mining, Upgrades, Shield) | contrat | `src/core/cfg.js`, `src/core/events.js`, `src/core/types/cargo.js` | 12 | architecture-jeu |
| 14 | EconomySim : prix, ventes, achats, crédits (S4-01) | code | `src/sim/economy_sim.js` | 13 | tests-node |
| 15 | MiningSim : cycle 1,5 s × facteur foreuse, soute, réapparition 180 s (S4-02) | code | `src/sim/mining_sim.js` | 13 | tests-node |
| 16 | Modèles des gisements fer/cristal/plasma (S5-T09) | asset | `assets/sculta/deposit_iron.sculta`, `deposit_crystal.sculta`, `deposit_plasma.sculta` | — | assets-3d |
| 17 | Vue de gisement (échelle 0,5 + 0,5 × quantité/max), cœur de plasma pulsant (S4-14) | code | `src/entities/deposit.js` | 16 | three-js |
| 18 | Menu de base : socle + onglets Marché et Chantier (S4-23, S4-24 partie 1) | code | `src/ui/base_menu/base_menu.js`, `src/ui/base_menu/market.js`, `src/ui/base_menu/shipyard.js` | 14 | three-js |
| 19 | Rayon extracteur (S4-17) | shader | `src/fx/extractor_beam.js`, `src/fx/shaders/extractor.js` | 13 | shaders-three |
| 20 | Intégration gameplay.js : minage posé ou stationnaire ≤ 50 m et ≤ 8 m/s, soute vidée à la mort (S4-28) | integration | `src/gameplay.js`, `src/main.js` | 15, 17, 18 | scenarios-captures |
| 21 | Scénarios M3 : `m3_mine_deposit`, `m3_sell_upgrade`, `m3_death_cargo` | integration | `game/scenarios/*.json` | 20 | scenarios-captures |

Test humain : un cycle complet miner 10 unités → vendre → acheter une amélioration ; voyage entre les trois
planètes ; posé sur la base ; réapparition.

## Jalon M4 — Combat du joueur et ennemis (lots J6 + J7)

Critères de sortie : un pas CombatSim avec 200 projectiles < 2 ms ; tir sur le relief → impact ; laser visible
à 1 km ; butin aspiré sous 400 m ; en 300 s simulées un récolteur escorté mine et livre (threat 1 → 2 à 400
livrés) ; abattre un récolteur fait tomber sa cargaison ; lasers ennemis verts, joueur rouges.

| # | Titre | Type | Fichiers | Dép. | Skill |
|---|---|---|---|---|---|
| 1 | Contrats M4a : `Cfg.Fx` (pools : 512 projectiles, 64 impacts, 24 explosions, 12 grosses, 400 fumées), types `Hittable`, `Projectile` | contrat | `src/core/cfg.js`, `src/core/types/hittable.js`, `src/core/types/projectile.js` | M3 | architecture-jeu |
| 2 | CombatSim : pool de projectiles, collisions relief (C-01) | code | `src/sim/combat_sim.js` | 1 | tests-node |
| 3 | CombatSim : bouclier (5/s après 4 s), visée prédictive dans le repère du tireur (C-02) | code | `src/sim/combat_sim.js` | 2 → | tests-node |
| 4 | AimSim : cône 20°, assistance d'interception à 4° (C-03) | code | `src/sim/aim_sim.js` | 1 | tests-node |
| 5 | Traits de laser : InstancedMesh 512, billboard axial (largeur ≥ 1,8 m, longueur ≥ 32 m) (C-17) | shader | `src/fx/laser_bolts.js`, `src/fx/shaders/laser.js` | 2 | shaders-three, particules-three |
| 6 | Pools d'impacts (64) et d'explosions (24) en particules + shaders (C-18) | code | `src/fx/blast_pool.js`, `src/fx/shaders/blast.js` | 1 | particules-three |
| 7 | Grosses explosions (12) + 4 PointLight (C-19) | code | `src/fx/blasts.js` | 6 | particules-three |
| 8 | Modèle conteneur de butin (S5-T10) + entité butin (éjection, gravité, aspiration) (C-13) | asset + code | `assets/sculta/loot_container.sculta`, `src/entities/loot.js` | 1 | assets-3d, three-js |
| 9 | Viseur flottant NMS + indicateurs d'interception (V-22, C-21) | code | `src/ui/floating_reticle.js`, `src/ui/lead_indicator.js` | 4 | three-js |
| 10 | Intégration combat_system.js + aiming.js, aspiration du butin à 400 m (I-01, I-05) | integration | `src/combat_system.js`, `src/aiming.js` | 3, 5, 7, 8 | scenarios-captures |
| 11 | Scénarios M4a : `m4_shoot_terrain`, `m4_laser_1km`, `m4_loot_pull` | integration | `game/scenarios/*.json` | 10 | scenarios-captures |
| 12 | Contrats M4b : vérifier Cfg.Enemy (THREAT, .Fighter, .Harvester, .Convoy), types `ShipCommand`, `AiBody`, événements menace/raid | contrat | `src/core/cfg.js`, `src/core/events.js`, `src/core/types/ship_command.js`, `src/core/types/ai_body.js` | 11 | architecture-jeu |
| 13 | AiFlightSim : poursuite, approche, freinage communs (C-06) | code | `src/sim/ai_flight_sim.js` | 12 | tests-node |
| 14 | EnemyEconomySim : valeur livrée, seuils de menace, récolteurs 2 + menace − 1 (C-09) | code | `src/sim/enemy_economy_sim.js` | 12 | tests-node |
| 15 | FighterAiSim : prédicats et points de visée des passes de mitraillage (C-07, partie pure) | code | `src/sim/fighter_ai_sim.js` | 13 | tests-node |
| 16 | HarvesterAiSim : réservation de gisement, approche à 30 m, freinage proportionnel (C-08, partie pure) | code | `src/sim/harvester_ai_sim.js` | 12 | tests-node |
| 17 | Modèles chasseur et récolteur Kharon (S5-T11) | asset | `assets/sculta/enemy_fighter.sculta`, `enemy_harvester.sculta` | — | assets-3d |
| 18 | Audio procédural : moteur, vent, laser, explosion, impact, ramassage, alertes (S4-12) | code | `src/audio/sfx.js`, `src/audio/synth_voices.js` | 12 | three-js |
| 19 | Pilotage partagé : steerShip, garde au sol, évitement, ligne de vue sur le relief | code | `src/ai/steering.js` | 13 | ia-navigation |
| 20 | États du chasseur : PATROL → ESCORT → CHASE → ATTACK (passes) → FLEE/RETURN (C-07) | code | `src/ai/fighter_states.js` | 15, 19 | ia-navigation |
| 21 | États du récolteur : DEPART → TRAVEL → SELECT → LAND → MINE → RETURN → DELIVER, FLEE (C-08) | code | `src/ai/harvester_states.js` | 16, 19 | ia-navigation |
| 22 | Vaisseau ennemi : types, butin 30–60 cr (+30 % conteneur cristal) (C-25) | code | `src/entities/enemy_ship.js` | 20, 21 | three-js |
| 23 | Intégration enemies.js + warfare.js + game_audio.js, menace dans l'ATH (I-02) | integration | `src/enemies.js`, `src/warfare.js`, `src/game_audio.js` | 22, 14, 18 | scenarios-captures |
| 24 | Scénarios M4b : `m4_escort_deliver` (300 s simulées), `m4_harvester_loot` | integration | `game/scenarios/*.json` | 23 | scenarios-captures |

Test humain : tirer sur une cible, lisibilité des lasers de loin, intercepter un récolteur sous escorte.

## Jalon M5 — Tourelles, raids, gestion de base (lots J8 + J9)

Critères de sortie : 8 tourelles sur Kharon, 2 sur Terra ; approche de Kharon sans amélioration → mort en < 60 s ;
`start_raid(3)` à menace 2 → les raiders visent une tourelle d'abord ; `start_raid(6)` à menace 4 contre base
équipée → QG debout après 180 s ; QG détruit → services hors ligne ; le dôme tombe si le générateur est détruit ;
aucun drone ne traverse un bâtiment.

| # | Titre | Type | Fichiers | Dép. | Skill |
|---|---|---|---|---|---|
| 1 | Contrats M5a : vérifier Cfg.Turret et Cfg.Enemy (raids), alerte raid (45 s avec radar) | contrat | `src/core/cfg.js` | M4 | architecture-jeu |
| 2 | TurretAiSim : acquisition 1200 m, visée prédictive, ligne de vue sur le relief (C-12) | code | `src/sim/turret_ai_sim.js` | 1 | tests-node |
| 3 | RaidSim : intervalles 360 → 180 s, taille 3 → 6, ciblage tourelles d'abord (C-10) | code | `src/sim/raid_sim.js` | 1 | tests-node |
| 4 | Modèles tourelle joueur (S5-T12), puis ennemie (S5-T13) | asset | `assets/sculta/turret_base.sculta`, `turret_head.sculta` (+ versions ennemies) | — | assets-3d |
| 5 | États de la tourelle : veille, acquisition, poursuite 90°/s, tir | code | `src/ai/turret_states.js` | 2 | ia-navigation |
| 6 | Entité tourelle : 200 PV, 12 dégâts, 1,5 tir/s, projectiles 500 m/s (C-14) | code | `src/entities/turret.js` | 5, 4 | three-js |
| 7 | Intégration turrets.js + raids dans enemies.js (I-04) | integration | `src/turrets.js`, `src/enemies.js` | 6, 3 | scenarios-captures |
| 8 | Scénarios M5a : `m5_kharon_deadly`, `m5_raid_targets_turret` | integration | `game/scenarios/*.json` | 7 | scenarios-captures |
| 9 | Contrats M5b : types `DefenseState`, `BaseShieldState` ; clés Cfg.Drones si besoin (pas de bloc Nav, D-06) | contrat | `src/core/cfg.js`, `src/core/types/defense_state.js`, `src/core/types/base_shield_state.js` | 8 | architecture-jeu |
| 10 | BaseDefenseSim : prix, achats, multiplicateurs des 7 défenses (S4-03) | code | `src/sim/base_defense_sim.js` | 9 | tests-node |
| 11 | BaseDefenseSim : réparation, dôme 120 m, drones de réparation (S4-04) | code | `src/sim/base_defense_sim.js` | 10 → | tests-node |
| 12 | Menu de base : onglets Défenses, Économie, État + assemblage (S4-24 à S4-26) | code | `src/ui/base_menu/defenses.js`, `economy.js`, `status.js` | 11 | three-js |
| 13 | Modèles batterie, missile, générateur de bouclier (S5-T14) | asset | `assets/sculta/missile_battery.sculta`, `missile.sculta`, `shield_generator.sculta` | — | assets-3d |
| 14 | Modèles radar, raffinerie, drone de réparation (S5-T15) | asset | `assets/sculta/radar_base.sculta`, `radar_dish.sculta`, `refinery.sculta`, `repair_drone.sculta` | — | assets-3d |
| 15 | Dôme de bouclier : Fresnel + ondulations d'impact (S4-16) | shader | `src/fx/shield_dome.js`, `src/fx/shaders/shield.js` | 9 | shaders-three |
| 16 | MissileSim : verrouillage 1,2 s cône 10° (C-04) + batterie sol-air (C-16) | code | `src/sim/missile_sim.js`, `src/entities/missile_battery.js` | 9 | tests-node |
| 17 | Drones : évitement des bâtiments par cercles sur le plateau (pas de navmesh, D-06) | code | `src/ai/steering.js` | 9 | ia-navigation |
| 18 | Drone de réparation : quadricoptère, orbite 12 m, faisceau bleu (S4-15) | code | `src/entities/repair_drone.js` | 17 | three-js |
| 19 | Intégration base_manager.js + base_buildings.js (S4-30) | integration | `src/base_manager.js`, `src/base_buildings.js` | 12, 15, 16, 18 | scenarios-captures |
| 20 | Scénarios M5b : `m5_raid_defended`, `m5_dome_generator`, `m5_hq_offline` | integration | `game/scenarios/*.json` | 19 | scenarios-captures |

Test humain : survivre à un raid de menace 2 puis 4 avec des défenses.

## Jalon M6 — Finition de la boucle et espace (lots J10 + J11)

Critères de sortie : quitter et relancer → crédits et améliorations identiques ; `damage_enemy_hq(99999)` →
écran de victoire après 3 s ; briefing 3 messages à la première partie ; fronde autour de Terra → déviation
> 20° ; miner un astéroïde ; convoi abattu → butin ; scanner lisible (capture) ; missile verrouillé détruit un
chasseur.

| # | Titre | Type | Fichiers | Dép. | Skill |
|---|---|---|---|---|---|
| 1 | SaveGame : localStorage `trois-planetes/save`, version 1, validation stricte, niveaux bornés (S4-06) | code | `src/core/save_game.js` | — | tests-node |
| 2 | Pause : Échap ou perte du focus, tableau des commandes, crédit, nouvelle partie (S4-27) | code | `src/ui/pause.js` | — | three-js |
| 3 | Victoire : formats purs + écran, 4 statistiques, Continuer/Nouvelle partie (S4-11) | code | `src/ui/victory.js`, `src/ui/victory_format.js` | — | tests-node, three-js |
| 4 | Intégration : sauvegarde toutes les 15 s et aux achats, briefing 3 messages, nouvelle partie | integration | `src/base_manager.js`, `src/main.js` | 1, 2, 3 | scenarios-captures |
| 5 | Scénarios M6a : `m6_save_reload`, `m6_victory_screen`, `m6_briefing` | integration | `game/scenarios/*.json` | 4 | scenarios-captures |
| 6 | Contrats M6b : vérifier Cfg (Asteroids, PlayerMissiles, Enemy.Convoy, Minimap, Scanner) | contrat | `src/core/cfg.js` | 5 | architecture-jeu |
| 7 | AsteroidsSim : génération mulberry32 seed 9001 (S1-04), puis minage — foreuse DIVISE (S4-05, anomalie 1 validée) | code | `src/sim/asteroids_sim.js` | 6 | tests-node |
| 8 | Champ d'astéroïdes : 4 InstancedMesh (ceinture 320 + champ 110, formes déformées) (S1-15) | code | `src/world/asteroid_field.js` | 7 | three-js |
| 9 | LockOnSim : verrouillage missile (C-04, partie joueur) | code | `src/sim/lock_on_sim.js` | 6 | tests-node |
| 10 | Lance-missiles du joueur (C-15) + pylônes visibles (C-23) | code | `src/entities/player_missiles.js`, `src/missile_pylons.js` | 9 | three-js |
| 11 | Traînées de missiles (C-20) | shader | `src/fx/missile_trails.js`, `src/fx/shaders/missile_trail.js` | 6 | shaders-three |
| 12 | Minicarte : projection pure (S4-08) puis dessin canvas 2D (S4-22, icône convoi distincte — anomalie 3 validée) | code | `src/ui/minimap_project.js`, `src/ui/minimap.js` | 6 | tests-node, three-js |
| 13 | Scanner 3D : 2ᵉ scène viewport/scissor (S4-18) + réticule de verrouillage (C-22) | code | `src/ui/scanner_3d.js`, `src/ui/scanner_math.js`, `src/ui/lock_reticle.js` | 6 | three-js, scenarios-captures |
| 14 | ConvoyAiSim (C-11) + états du convoi : premier à 150 s puis 300 s, route spatiale 2000 m | code | `src/sim/convoy_ai_sim.js`, `src/ai/convoy_states.js` | M4-13 | ia-navigation |
| 15 | Astéroïdes cibles : marqueurs et intégration au scanner (C-24) | code | `src/asteroid_targets.js` | 7 | three-js |
| 16 | Intégration : extras.js, extraction.js, scanner_feed.js, convoys.js (I-03, I-07, S4-29 à S4-32) | integration | `src/extras.js`, `src/extraction.js`, `src/scanner_feed.js`, `src/convoys.js` | 8, 10, 11, 12, 13, 14, 15 | scenarios-captures |
| 17 | Scénarios M6b : `m6_slingshot`, `m6_mine_asteroid`, `m6_convoy_loot`, `m6_scanner`, `m6_missile_lock` | integration | `game/scenarios/*.json` | 16 | scenarios-captures |

Test humain : partie de 30 minutes, quitter, relancer ; fronde, minage d'astéroïde, abattre un convoi.

## Jalon M7 — Décor lointain, géante gazeuse, polissage et performance (lots J12 + J13)

Critères de sortie : trou noir et nébuleuse visibles (capture look_dir) ; `goto_gas_giant(-1200)` → pression
montante progressive, voile et éclairs ; passe de performance mesurée : < 300 appels de dessin, 60 FPS visés,
réglages consignés dans DECISIONS.md.

| # | Titre | Type | Fichiers | Dép. | Skill |
|---|---|---|---|---|---|
| 1 | Contrats M7 : vérifier Cfg.DeepSky et Cfg.GasGiant | contrat | `src/core/cfg.js` | M6 | architecture-jeu |
| 2 | Ciel lointain : nébuleuse, trou noir (ombre, disque Doppler, anneau), vide d'étoiles 0,4 rad (S1-13) — dôme BackSide renderOrder −100 | shader | `src/world/shaders/deep_sky.js`, `src/world/deep_sky.js` | 1 | shaders-three |
| 3 | GasGiantSim : gravité 14, densité, pression crushRate ∝ profondeur² (V-08) | code | `src/sim/gas_giant_sim.js` | 1 | tests-node |
| 4 | Rendu de la géante : bandes animées, tempête, limbe, brume (S1-14) | shader | `src/world/gas_giant.js`, `src/world/shaders/gas_giant.js` | 1 | shaders-three |
| 5 | Intégration gas_giant_zone.js : alertes par paliers, dégâts par paquets de 0,25 s, voile CSS, éclairs, tremblement décalé (V-21) | integration | `src/gas_giant_zone.js` | 3, 4 | scenarios-captures |
| 6 | Scénarios M7 : `m7_deep_sky`, `m7_gas_giant_pressure` | integration | `game/scenarios/*.json` | 5 | scenarios-captures |
| 7 | Polissage caméra et ATH : élan turbo/freinage (5/9 m), recul de l'ATH à l'accélération, alerte coque < 30 % (rouge + parasites), lueur de rentrée | code | `src/entities/chase_camera.js`, `src/ui/hud.js`, `src/ui/hud_theme.js` | M6 | three-js |
| 8 | Passe de performance : profondeur des chunks (Cfg.Lod.MAX_DEPTH, MERGE_FACTOR), budget d'uploads, ombres, appels de dessin — mesure avant/après sur vrai GPU | integration | `src/core/cfg.js`, `docs/DECISIONS.md` (entrée) | 6 | pilotage-navigateur |

Test humain : plongée dans Tempestas (progressivité de la pression), nuit avec trou noir, vol sans à-coups.

## J14 et au-delà (hors première version, conception § 10)

Cargo de convoi dédié (S5-T17), nouveaux types d'ennemis (S5-T18), modules visibles du vaisseau par niveau
(S5-T19), unités au sol, aide daltonisme, vrais workers de maillage si le budget ne suffit pas. Chaque idée de
l'humain suit le cycle : spec chiffrée → contrats → tickets → intégration → test humain.

## Estimation

~100 tickets d'ouvriers au total, dont ~14 `contrat` et ~20 `integration`. Les jalons M1 → M7 se enchaînent :
chaque critère de sortie est vérifié (scénarios + tests + test humain) avant le jalon suivant.
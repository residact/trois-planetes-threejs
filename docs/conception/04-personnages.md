# Personnages, ennemis, objets

Pas de personnages humains : ce sont des **vaisseaux, des structures et des unités**, tous chiffrés.

## Vaisseau du joueur

Dérivé du S-32 Kite (madashstudio, CC BY 4.0). 8,7 × 12,5 × 2,85 m, 5 m de rayon de collision, coque
100 → 300 PV selon le niveau. Train tricycle animé (1,5 s de sortie), deux nacelles orientables à 360° dans une
fenêtre à mi-aile (pivots ±3,4 m), deux réacteurs principaux (tuyères ±0,48 m, flammes 0,8 → 9 m, ×2,2 en
turbo), deux missiles visibles sous les ailes. PV pleins à la réapparition, missiles rechargés sur le pad.

## Chasseur ennemi (Kharon)

40 PV (×hpMul de la menace jusqu'à ×1,4), rayon 3 m, vitesse 140 m/s (air) / 350 m/s (vide), accélération
70 m/s², rotation 1,8 rad/s. Lasers : 6 dégâts, 3 tirs/s, portée 500 m, dispersion 2°. Machine à états :
PATROL (4 points à 600 m du pad, 250 m d'altitude, throttle 0,6) → ESCORT (à 60 m de l'escorté) → CHASE
(détect 1500 m) → ATTACK (**passes de mitraillage** : passe droite au-delà de 180 m, orbite en deçà, tir dans un
cône de 8°, évitement aléatoire toutes les 2–4 s pendant 1 s) ; FLEE sous 25 % PV (absorbant : rentre au home
sans se réparer — comportement d'origine conservé) ; RETURN après 10 s sans le joueur. Raiders : visent les
structures (tourelles d'abord), ne « voient » le joueur qu'à 350 m. Butin : 30–60 crédits (+30 % de chance
d'un conteneur de 1–2 cristal). Apparitions : toutes les 20 s au-dessus du pad ennemi.

## Récolteur ennemi

120 PV (×hpMul), rayon 6 m, soute 20 unités, 80/155 m/s, 45 m/s², 1,2 rad/s. Cycle : DEPART → TRAVEL (vers
Mineria) → SELECT (gisement non réservé, plasma > cristal > fer) → LAND (approche à 30 m avec freinage
proportionnel) → MINE (1 unité / 4 s — équilibrage de la menace) → RETURN → DELIVER (livraison à Kharon) ;
FLEE si attaqué sans escorte vivante (jamais en livraison). Lâche sa cargaison détruit (+40 crédits).
Base 2, max 4 (2 + menace − 1).

## Convoi de plasma

2 cargos lourds (360 PV, rayon 9 m, 60/120 m/s) escortés d'1 chasseur chacun, route spatiale à 2000 m du
centre de Mineria vers Kharon. Premier à 150 s, puis toutes les 300 s. Livré : +900 de valeur. Détruit :
3 conteneurs de 5 unités de plasma + 120 crédits par cargo. Modèle provisoire : récolteur ×1,8 (modèle dédié
en J14).

## Tourelles

200 PV, rayon 4 m, portée 1200 m, 12 dégâts, 1,5 tir/s, projectiles 500 m/s, rotation 90°/s, visée prédictive
et ligne de vue sur le relief (pas de tir à travers une montagne ni sous l'horizon). 8 autour du QG ennemi
(réapparition 90 s tant que le QG vit) ; 2 offertes au joueur, 6 maximum, niveau 0–3 (+25 % dégâts/portée/PV
par niveau).

## Structures de base

QG joueur 1500 PV (rayon 14), pad 600 PV (rayon 25), hangar 800 PV (rayon 12), QG ennemi 3000 PV (rayon 16) ;
défenses achetables : batterie de missiles (300 PV, salves de 1–2 missiles toutes les 6 s, portée 1500 m),
générateur de bouclier (300 PV, dôme 120 m, 500/1000/2000 PV de capacité, régén 20/s après 8 s), radar
(250 PV, portée marqueurs 1200 → 5000 m, alerte raid 45 s), drones de réparation (1 puis 2, 10/25 PV/s hors
combat 5 s), raffinerie (400 PV, vente +15 % puis +30 %). Le dôme ne protège que si son générateur est debout ;
QG détruit = services hors ligne (réparation possible).

## Autres entités

- **Gisements** : fer (amas rouille), cristal (14 cristaux translucides), plasma (cœurs magenta pulsants) ;
  échelle visuelle 0,5 + 0,5 × quantité/max.
- **Conteneur de butin** : 1,8 m, bandes jaune-orange émissives ; éjection (montée 8 m/s), gravité, se pose,
  aspiration auto < 400 m à 70 m/s, ramassage < 10 m.
- **Astéroïdes** : 320 + 110, voir section monde.
- **Drone de réparation** : quadricoptère de 1,3 m, orbite à 12 m, faisceau bleu vers la structure la plus
  endommagée.

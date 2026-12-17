# Périmètre et risques

## Dans la première version (jalons J1 → J13, ~100 tickets)

Tout le jeu décrit dans les sections gameplay/monde/personnages : les 3 planètes complètes (cube-sphère, LOD,
océan, atmosphère, nuages), le soleil et le cycle jour/nuit, le vol newtonien à deux régimes avec assistance,
gravité, rentrée atmosphérique, atterrissage, le combat joueur (lasers, missiles, visée), les ennemis
(chasseurs, récolteurs, convois, tourelles) avec leur économie et la menace, les raids, l'économie du joueur
(minage, marché, 6 améliorations), la base et ses 7 défenses, l'ATH et tous les écrans, le scanner, la
minicarte, l'audio procédural, la sauvegarde, la géante gazeuse, le ciel lointain (nébuleuse + trou noir), les
astéroïdes, le banc d'essai plat (`src/testbed/`), et la passe de performance J13. Ordre de production : le plan
J1 → J13 tel quel (validé par l'humain).

## Exclu de la première version (J14 et au-delà)

- **Support manette** : exclu de la première version (validé par l'humain) — clavier/souris avec pointer lock
  uniquement.
- **Aide daltonisme** (teintes alternatives des lasers) : reportée « plus tard » (validé par l'humain).
- Cargo de convoi dédié (modèle provisoire : récolteur ×1,8) — en J14, images de référence fournies par
  l'humain.
- Nouveaux types d'ennemis (chasseur lourd, intercepteur, bombardier, drone…) : non arrêtés, attendant les
  images générées de l'humain.
- Modules visibles du vaisseau par niveau d'amélioration (nacelles supplémentaires, canons, soutes).
- Unités au sol (évitement type navmesh ; les drones évitent par cercles sur le plateau).
- Vrais Web Workers pour le maillage (le fil principal avec budget d'uploads suffit au J1 ; ticket ultérieur
  optionnel si le budget ne suffit pas).
- Rapier / corps rigides (réservés).

## Exclu de la plateforme

- Mobile / tactile : le jeu suppose clavier + souris avec pointer lock. (proposition, cohérent avec le choix
  « pas de manette »)
- WebGPU, TSL, bundler, dépendances hors tableau de la stack : exclus par décision (D-01).
- Multijoueur, génération de contenu en ligne, téléchargement d'assets tiers : exclus.

## Anomalies d'origine — décisions VALIDÉES par l'humain (1re vague)

1. Foreuse sur astéroïdes : **DIVISER** (corriger le bug d'origine qui ralentissait le minage).
2. Sauvegarde : niveaux **bornés** par le haut (`min(niveau, max)`).
3. Minicarte : **icône de convoi** distincte de celle du récolteur.
4. Escortes : poursuite du joueur **restreinte à 800 m** (zone de menace, `Cfg.Enemy.Fighter.ESCORT_THREAT_RADIUS`)
   au lieu de 1500 m.
5. FLEE des chasseurs **absorbant** (pas de réparation au home) : conservé tel quel.

Chacune sera consignée dans DECISIONS.md au moment du ticket concerné.

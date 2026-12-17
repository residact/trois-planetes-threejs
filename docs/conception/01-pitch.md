# Pitch et intention

« Trois Planètes » est un jeu d'action, d'exploration et d'économie en 3D, à la troisième personne, jouable dans
un navigateur (Three.js r187, WebGL 2, sans installation). Le joueur pilote un vaisseau entre trois petites
planètes entièrement modélisées (Terra, Kharon, Mineria), passe de l'espace au sol **sans écran de chargement**,
mine des ressources, vend, améliore son vaisseau, fortifie sa base et affronte une faction ennemie (Kharon) qui a
sa propre économie. On gagne en détruisant le QG ennemi de Kharon.

- **Joueur visé** : adepte de l'exploration spatiale sandbox (No Man's Sky, Elite Dangerous, Star Citizen) à
  l'aise au clavier/souris. (proposition)
- **Émotion visée** : liberté (« je peux y aller, sans coupure »), sensation de pilotage newtonien maîtrisable
  (assistance de vol activable), progression économique concrète (miner → vendre → améliorer → fortifier).
- **Durée d'une partie complète (validé par l'humain)** : **60 à 90 minutes** de la première partie à la
  destruction du QG ennemi ; l'après-victoire reste jouable (« Continuer », partie sans ennemis).
- **Ce qui le rend unique** : la continuité espace ↔ sol sur des planètes de 2 km de diamètre avec un vrai
  cycle de jour/nuit, une menace ennemie qui monte par paliers (1 à 5) et frappe la base du joueur, et une
  géante gazeuse explorable sans sol + un trou noir en décor lointain.
- **Références** : commandes et caméra à la No Man's Sky ; ATH holographique cyan ; scanner 3D « à la Elite
  Dangerous ». Les références concernent les mécaniques et le ressenti, pas les assets.
- **Langue** : interface et messages en français seulement (validé par l'humain).
- **Licence** : le vaisseau est une œuvre dérivée du S-32 Kite de madashstudio (CC BY 4.0) ; le crédit
  « Vaisseau d'après le S-32 Kite de madashstudio (CC BY 4.0) » est affiché en permanence en bas de l'écran et
  dans le menu pause.

Plateforme et stack : navigateur servi en HTTP local, ES2023 + JSDoc typé, pas de bundler (voir section
technique). Le jeu est une reconstruction fidèle du jeu d'origine (Three.js) : le gameplay ne change pas.

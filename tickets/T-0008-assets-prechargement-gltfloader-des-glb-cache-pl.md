---
id: T-0008
title: "Assets : préchargement GLTFLoader des .glb, cache, placeholder"
status: termine
type: contrat
priority: 1
milestone: M1
labels: []
depends: []
files:
  - game/src/core/assets.js
  - game/tests/unit/assets.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:26:57Z
updated: 2026-12-17T15:31:36Z
---

## Contexte
Jalon M1. Le fichier game/src/core/assets.js existe en stub typé (ne change aucune signature). Seul fichier autorisé à charger des .glb. GLTFLoader vient de "three/addons/loaders/GLTFLoader.js" (importmap du navigateur ; résolu par node via game/node_modules). Le modèle game/assets/models/player_ship.glb peut être absent : le code ne doit jamais planter. Skill utile : three-js.

## Contrats
Signatures existantes dans le stub (à conserver) : export const MODELS_DIR = "assets/models/" ; export const MODELS: readonly string[] (gelé, contient "player_ship") ; class Assets { static preloadAll():number (nombre de modèles chargés) ; static hasModel(modelName:string):boolean ; static instantiateModel(modelName:string):THREE.Group ; static clearCache():void }.
instantiateModel : jamais null ; modèle absent ou inconnu → Group nommé modelName avec un enfant Mesh nommé « Placeholder » (corps stub existant).

## Comportement attendu
1. preloadAll() : pour chaque nom de MODELS, tentative de chargement de MODELS_DIR + nom + ".glb" via GLTFLoader ; succès → cache (Group source) ; échec (fichier absent, erreur de parse) → console.warn et passage au suivant ; renvoie le nombre chargés. En node (fichier non servi) : l'échec est attrapé, preloadAll renvoie 0 sans lever.
2. hasModel(nom) : vrai seulement si nom ∈ MODELS ET que le .glb a été chargé en cache (preloadAll réussi). Nom inconnu → false.
3. instantiateModel(nom) : cache présent → clone du Group source, nom = modelName, AUCUNE rotation au chargement ; sinon placeholder existant (Mesh « Placeholder »).
4. clearCache() vide le cache (tests).

## Contraintes
- Ne change AUCUNE signature du stub.
- Aucune exception non attrapée dans preloadAll (le .glb peut manquer en test).
- Le .glb est écrit dans le repère glTF du jeu (nez +Z) : aucune rotation/échelle au chargement.
- Fichier ≤ 300 lignes ; commentaires en français.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] assets.test.js vert : MODELS gelé et contient "player_ship" ; preloadAll() renvoie un nombre sans lever quand aucun .glb n'est présent ; hasModel("inconnu") faux ; instantiateModel("inconnu") → Group avec enfant nommé "Placeholder" ; clearCache ne lève pas.

## Tests attendus
- assets.test.js : MODELS est gelé (Object.isFrozen) et contient "player_ship".
- assets.test.js : preloadAll() ne lève pas et renvoie un nombre ≥ 0 (aucun .glb garanti en test).
- assets.test.js : instantiateModel("modeles_inconnus") renvoie un Group nommé, avec un descendant nommé "Placeholder".
- assets.test.js : hasModel("inconnu") === false.

## Pièces jointes
- game/src/core/assets.js (stub)
- docs/reference/trois-planetes/specs/S5-assets-3d.md § 1.1

## Journal
- 17/12/2026 16:26 · pilote · ticket créé
- 17/12/2026 16:29 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:30 · ouvrier · rapport : Implémentation du contrat T-0008 dans game/src/core/assets.js sans changer aucune signature : preloadAll() charge chaque .glb de MODELS via GLTFLoader (parse) et renvoie le nombre chargés ; hasModel() vérifie l'appartenance à MODELS et la présence au cache ; instantiateModel() clone le Group source (nommé modelName, aucune rotation/échelle) ou renvoie le placeholder existant (Mesh « Placeholder ») ; clearCache() vide le cache. Le chargement étant synchronisé par XHR synchrone (le contrat exige un nombre retourné immédiatement), en node XMLHttpRequest étant absent l'échec est attrapé,
- 17/12/2026 16:30 · usine · statut en_cours → verification
- 17/12/2026 16:30 · usine · statut verification → revue
- 17/12/2026 16:31 · usine · réserves non bloquantes transmises au pilote (2)
- 17/12/2026 16:31 · usine · statut revue → termine : fusionné (T-0008#1)

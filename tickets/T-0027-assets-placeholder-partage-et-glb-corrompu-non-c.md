---
id: T-0027
title: "Assets : placeholder partagé et .glb corrompu non compté chargé"
status: termine
type: integration
priority: 2
milestone: M1
labels: []
depends:
  - T-0008
files:
  - game/src/core/assets.js
  - game/tests/unit/assets.test.js
parent: null
thinking: null
captures: []
attempts: 2
assignee: null
created: 2026-12-17T15:33:18Z
updated: 2026-12-17T15:44:07Z
---

## Contexte
Jalon M1, dettes de relecture du ticket T-0008 (assets.js accepté) — ticket de type integration car game/src/core/ est réservé. Réserve 1 : instantiateModel alloue à chaque appel un SphereGeometry + MeshBasicMaterial jamais dispose() (fuite GPU si des placeholders sont instanciés puis retirés). Réserve 2 : GLTFLoader.parse étant asynchrone, preloadAll incrémente loadedCount dès le lancement du parse — un .glb corrompu est compté « chargé » alors que le cache restera vide. Décision actée : le XHR synchrone (async=false) est CONSERVÉ — la signature @returns {number} du contrat l'impose (préchargement avant la première image). Skill utile : three-js, tests-node.

## Contrats
Fichier existant game/src/core/assets.js (T-0008, fusionné) : export const MODELS_DIR = "assets/models/" ; export const MODELS = Object.freeze(["player_ship"]) ; class Assets { static preloadAll()→number ; static hasModel(modelName)→boolean ; static instantiateModel(modelName)→Group (clone du cache, ou Group de remplacement avec Mesh nommé « Placeholder », jamais null) ; static clearCache()→void }. Signatures inchangées.
Réserve 2 — correction déterministe possible en synchrone : valider les octets magiques du GLB avant le parse (les 4 premiers octets doivent valoir « glTF » = 0x67 0x6C 0x54 0x46, et byteLength ≥ 12 : en-tête minimal). Magic invalide ou fichier trop court → console.warn, PAS de parse, PAS compté dans loadedCount, cache vide.

## Comportement attendu
1. Placeholder partagé : géométrie SphereGeometry(1, 16, 8) et matériau MeshBasicMaterial({color: 0x5999e6}) en constantes de MODULE créées paresseusement une fois ; instantiateModel réutilise ces objets (AUCUNE nouvelle allocation par appel) ; le Mesh s'appelle toujours « Placeholder » ; les clones de cache restent inchangés.
2. preloadAll : après fetchArrayBufferSync, vérifier le magic GLB (octets 0..3 = « glTF », byteLength ≥ 12) ; invalide → console.warn « illisible », ne PAS appeler parse ni incrémenter loadedCount ; valide → parse comme aujourd'hui.
3. onError du parse : conserve le console.warn existant ; ne rien mettre en cache.
4. Les signatures, MODELS_DIR, MODELS, hasModel, clearCache sont inchangés.
5. Cas limites : buffer vide → warn, non compté ; modèle absent (XHR lève) → comportement existant conservé (warn, non compté).

## Contraintes
- Signatures publiques inchangées (contrat T-0008).
- Le XHR synchrone est conservé (décision actée, signature @returns {number}).
- Fichier ≤ 300 lignes.
- Tests node : faux XMLHttpRequest injectable via globalThis pour simuler les octets.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] assets.test.js vert : deux instantiateModel partagent la MÊME géométrie et le MÊME matériau de placeholder ; magic GLB invalide → preloadAll ne le compte pas et hasModel reste false ; le comportement nominal existant est inchangé.

## Tests attendus
- assets.test.js : instantiateModel("inconnu") appelé deux fois → les deux Mesh « Placeholder » ont geometry et material égaux (===) entre eux.
- assets.test.js : faux XMLHttpRequest renvoyant un buffer de 16 octets avec magic « BADE » → preloadAll() = 0, hasModel("player_ship") false, console.warn appelé.
- assets.test.js : buffer avec magic « glTF » et taille ≥ 12 → preloadAll ne lève jamais ; le modèle est en cache ou warné, jamais compté deux fois.
- assets.test.js : les tests existants de T-0008 restent verts.

## Pièces jointes
- game/src/core/assets.js (fusionné, lignes 47-70 et 96-104 signalées par les relecteurs)
- rapport de relecture T-0008

## Journal
- 17/12/2026 16:33 · pilote · ticket créé
- 17/12/2026 16:40 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:42 · ouvrier · rapport : Corrigé les deux réserves de relecture sur game/src/core/assets.js : (1) le Mesh « Placeholder » de remplacement réutilise désormais une géométrie SphereGeometry(1, 16, 8) et un matériau MeshBasicMaterial({color: 0x5999e6}) créés paresseusement UNE fois au niveau du module — plus aucune allocation par appel d'instantiateModel ; (2) preloadAll valide l'en-tête GLB (4 premiers octets = « glTF » 0x67 0x6C 0x54 0x46 et byteLength ≥ 12) AVANT GLTFLoader.parse : magic invalide ou fichier trop court → console.warn « illisible », pas de parse, pas compté dans loadedCount ; le XHR synchrone e
- 17/12/2026 16:42 · usine · statut en_cours → verification
- 17/12/2026 16:42 · usine · statut verification → revue
- 17/12/2026 16:43 · usine · statut revue → pret : tentative 1 en échec : Relecture : 1 point(s) bloquant(s).
- 17/12/2026 16:43 · usine · statut pret → en_cours : tentative 2/3
- 17/12/2026 16:43 · ouvrier · rapport : Défaut de relecture corrigé : ajout dans game/tests/unit/assets.test.js d'un test du cas limite « buffer vide » (ticket § Comportement 5). Un faux XMLHttpRequest renvoie new ArrayBuffer(0) ; le test vérifie preloadAll() === 0, hasModel("player_ship") === false et que console.warn reçoit bien un message contenant « illisible ». Le code de assets.js (validation magic GLB + longueur ≥ 12) couvre déjà ce cas. Tests unitaires verts (11/11 sur le fichier) et run_check complet OK (136 tests, tsc, eslint, chromium).
- 17/12/2026 16:43 · usine · statut en_cours → verification
- 17/12/2026 16:43 · usine · statut verification → revue
- 17/12/2026 16:44 · usine · statut revue → termine : fusionné (T-0027#2)

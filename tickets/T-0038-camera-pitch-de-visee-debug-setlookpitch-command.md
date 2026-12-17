---
id: T-0038
title: "Caméra : pitch de visée debug (setLookPitch + commande camera_pitch)"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0014
  - T-0025
  - T-0036
files:
  - game/src/entities/chase_camera.js
  - game/src/debug/debug_commands.js
  - game/src/main.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T16:23:39Z
updated: 2026-12-17T16:24:39Z
---

## Contexte
Jalon M1, dette de relecture de T-0026 : les captures j1_space_8km et j1_approach ne montrent ni la planète ni le relief — la chase_camera vise horizontalement devant le vaisseau (LOOK_AHEAD sur +Z local), donc à 8 km le centre planète est à ~90° sous la visée et à 300 m le limbe à ~40°, hors du FOV 60°. Aucun pitch n'existe en mode monde. ARBITRAGE PILOTE : ajouter un pitch de visée debug (convention preview : pitchDeg > 0 = au-dessus de l'horizon, −80 = presque vers le sol), persistant d'une frame à l'autre (l'orientation est recalculée chaque frame dans updateView). Séquentiel : T-0036 compresse main.js (en cours), ce ticket l'a en dépendance. Skills utiles : three-js, tests-node.

## Contrats
Fichiers fusionnés (relire) : game/src/entities/chase_camera.js (class ChaseCamera — updateView calcule _lookPoint = targetPos + forward×Cfg.Camera.LOOK_AHEAD 30 + up×Cfg.Camera.LOOK_HEIGHT 2,5 puis oriente la caméra vers ce point) ; game/src/debug/debug_commands.js (typedef DebugExtras {getPlayer, getUniverse, snapCamera, openPreview, openTestbed} ; registerDebugCommands(game, extras)) ; game/src/main.js (fournit extras).
NOUVEAU membre ChaseCamera : setLookPitch(pitchDeg:number)→void — stocke le pitch de visée (défaut 0 = comportement actuel inchangé).
NOUVELLE commande debug : camera_pitch(pitchDeg:number)→void — pitch de visée de la caméra de poursuite, persistant ; 0 rétablit la visée par défaut.
DebugExtras gagne : getChaseCamera: () => ChaseCamera|null.

## Comportement attendu
1. ChaseCamera : champ _lookPitchDeg = 0 au constructeur ; setLookPitch(pitchDeg) le stocke (Number, non fini → 0).
2. updateView : après calcul de _lookPoint, ajouter à sa composante hauteur l'offset vertical de la visée : _lookPoint.addScaledVector(_up, Math.tan(pitchRad) × Cfg.Camera.LOOK_AHEAD) où pitchRad = pitchDeg borné à [−80, 80] en radians (la borne 80 est une sécurité debug, constante de module commentée — pas une valeur de réglage). Pitch 0 → offset tan(0)×30 = 0 → comportement EXACTEMENT inchangé.
3. Exemple chiffré : pitch −75 → offset = tan(−75°)×30 ≈ −111,96 m → le point visé est ~112 m sous le vaisseau, 30 m devant → visée ~75° vers le bas ; pitch −45 → offset ≈ −30 m → visée ~45° vers le bas ; pitch +60 → offset ≈ +51,96 m → au-dessus de l'horizon.
4. debug_commands.js : DebugExtras gagne getChaseCamera ; registerDebugCommands enregistre camera_pitch(pitchDeg) → extras.getChaseCamera()?.setLookPitch(Number(pitchDeg)) (no-op hors mode monde).
5. main.js : extras gagne getChaseCamera: () => chaseCamera (ou null si le mode courant n'en a pas). L'ajout est minuscule (~3 lignes) : T-0036 vient de compresser les JSDoc, la contrainte ≤ 300 lignes doit tenir après ajout (wc -l).
6. Cas limites : camera_pitch hors monde → no-op sans erreur ; pitch non numérique → 0 ; deux appels successifs → dernier gagne.
7. Tests node (chase_camera.test.js existant — PAS dans les fichiers autorisés : voir contrainte) : non — pas de test node ajouté ici ; la validation est visuelle (captures du ticket scénarios suivant) + check.sh. SI un test existant casse (aucun ne devrait : pitch 0 = inchangé), le signaler au journal, ne pas le modifier.

## Contraintes
- Aucun test node ajouté ni modifié dans ce ticket (les fichiers de test ne sont pas autorisés) : pitch 0 doit laisser TOUS les tests existants verts sans changement.
- Signatures existantes inchangées (seuls AJOUT : setLookPitch, getChaseCamera, camera_pitch).
- main.js ≤ 300 lignes après l'ajout (wc -l) — T-0036 est en dépendance.
- debug_hook.js RÉSERVÉ : uniquement registerCommand.
- Borne de pitch = constante de module commentée (sécurité debug, pas un réglage Cfg).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] wc -l game/src/main.js ≤ 300.
- [ ] Pitch 0 → orientation de caméra identique à l'actuelle (tests existants verts sans modification).
- [ ] camera_pitch(−75) fait viser la caméra ~75° sous l'horizontale (offset tan×LOOK_AHEAD ≈ −111,96 m sur la composante hauteur du point visé).

## Tests attendus
- Pas de nouveau test node : pitch 0 = comportement inchangé (les tests chase_camera existants doivent rester verts sans modification) ; validation visuelle par le ticket scénarios J1 suivant (captures j1_space_8km / j1_approach avec pitch).

## Pièces jointes
- game/src/entities/chase_camera.js (fusionné)
- game/src/debug/debug_commands.js (fusionné)
- rapports de relecture T-0026 (géométrie : limbe à ~40° depuis 300 m, centre à ~90° depuis 8 km)

## Journal
- 17/12/2026 17:23 · pilote · ticket créé
- 17/12/2026 17:23 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 17:24 · ouvrier · rapport : Ajout du pitch de visée debug : ChaseCamera gagne le champ _lookPitchDeg (défaut 0) et setLookPitch(pitchDeg) (non numérique → 0) ; updateView décale le point visé en hauteur de tan(pitch borné à ±80°) × Cfg.Camera.LOOK_AHEAD, la borne 80 étant une constante de module commentée (sécurité debug, pas un réglage Cfg). Pitch 0 → offset nul → comportement strictement inchangé (221 tests existants verts sans modification). debug_commands.js : DebugExtras gagne getChaseCamera et la commande camera_pitch(pitchDeg) (no-op hors mode monde via optional chaining) ; main.js fournit getChaseCamera
- 17/12/2026 17:24 · usine · statut en_cours → verification
- 17/12/2026 17:24 · usine · statut verification → revue
- 17/12/2026 17:24 · usine · statut revue → termine : fusionné (T-0038#1)

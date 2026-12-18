---
id: T-0061
title: Intégrer l'asset « chasseur-v2 » (atelier A-2)
status: termine
type: integration
priority: 2
milestone: null
labels:
  - atelier
depends:
  - T-0063
files:
  - game/assets/models/chasseur_v2.glb
  - game/src/core/assets.js
  - game/src/main.js
  - game/src/testbed/testbed.js
parent: null
thinking: null
captures:
  - game/scenarios/j1_spawn.json
  - game/scenarios/testbed_fly.json
attempts: 2
assignee: null
created: 2026-12-18T11:46:39Z
updated: 2026-12-18T11:53:24Z
---

## Contexte
L'humain a validé dans l'atelier A-2 l'assemblage « chasseur-v2 » (assets_utilisateur/atelier/A-2-chasseur-v2/chasseur-v2.glb : pièces fusionnées, matières, textures, nœuds nommés, clips glTF pivot_360/flottement/poussee_plasma/train_atterrissage, points d'attache attache_plasma_d/g/ar_d/g). Demande : il remplace le vaisseau principal du jeu. État actuel : MODELS = ["player_ship"] (game/src/core/assets.js:11) ; instanciation en game/src/main.js:86-87 et game/src/testbed/testbed.js:174-175 avec repli placeholder + échelle Cfg.Ship.COLLISION_BOX.x/2 si le modèle n'est pas chargé. Le .glb de jeu vit dans game/assets/models/ (MODELS_DIR) et doit être écrit dans le repère glTF du jeu (nez vers +Z, AUCUNE rotation ni échelle au chargement, S5 §1.4). PRÉREQUIS T-0063 (déjà pret) : les mocks XHR des tests assets deviennent dépendants de l'URL (player_ship.glb → octets valides ; toute autre URL → octets invalides), ce qui garde les comptes attendus (1, [1,1]) inchangés quand MODELS gagne chasseur_v2. Skills utiles : architecture-jeu, ia-navigation.

## Contrats
Copie binaire : cp assets_utilisateur/atelier/A-2-chasseur-v2/chasseur-v2.glb game/assets/models/chasseur_v2.glb (octets IDENTIQUES, wc -c égaux ; l'asset validé n'est pas modifié). game/src/core/assets.js:11 : /** Modèles connus du jeu (les jalons suivants en ajoutent : S5). chasseur_v2 = assemblage validé atelier A-2 (T-0061). @type {string[]} */ export const MODELS = Object.freeze(["player_ship", "chasseur_v2"]); (player_ship CONSERVÉ : régression T-0042 player_ship_asset.test.js + assets.test.js). game/src/main.js:86-87 et game/src/testbed/testbed.js:174-175 : const shipModel = Assets.instantiateModel("chasseur_v2"); if (!Assets.hasModel("chasseur_v2")) shipModel.scale.setScalar(Cfg.Ship.COLLISION_BOX.x / 2); (logique de repli inchangée, seul le nom change).

## Comportement attendu
1. Copier le .glb validé vers game/assets/models/chasseur_v2.glb (octets identiques à la source ; wc -c des deux fichiers égaux ; NE PAS ré-encoder ni modifier le fichier validé).
2. Ajouter "chasseur_v2" à MODELS dans game/src/core/assets.js (player_ship conservé dans la liste gelée).
3. Basculer les DEUX sites d'instanciation (main.js:86-87 monde, testbed.js:174-175 banc d'essai) vers "chasseur_v2" ; le repli placeholder + échelle COLLISION_BOX.x/2 si !hasModel reste identique.
4. Aucun scale/rotation au chargement (S5 §1.4) : le .glb doit être dans le repère du jeu (nez +Z). Vérification par capture (j1_spawn, testbed_fly) et comparaison avec la snapshot assets_utilisateur/atelier/A-2-chasseur-v2/chasseur-v2.png ; SI l'orientation ou l'échelle est manifestement fausse (comparer l'empreinte au Kite (2,84 ; 8,70 ; 12,48) m), NE PAS corriger en code : signaler au pilote (ticket correctif atelier/câblage ultérieur).
5. Les clips glTF (pivot_360, flottement, poussee_plasma, train_atterrissage) et les nœuds d'attache (attache_plasma_d/g/ar_d/g) NE SONT PAS câblés dans ce ticket : rien ne les joue (suivis M2/M3 : effets plasma, train, flottement). Le vaisseau s'affiche en pose neutre.
6. Cas limite : .glb absent ou illisible → placeholder + échelle de repli (logique existante inchangée) ; grâce à T-0063 le mock XHR des tests répond des octets invalides pour « chasseur_v2.glb » : les comptes attendus (1, [1,1], 1) restent inchangés et node --test est vert SANS modifier les fichiers de test.

## Contraintes
- Quatre fichiers : game/assets/models/chasseur_v2.glb (copie), game/src/core/assets.js, game/src/main.js, game/src/testbed/testbed.js.
- Ne PAS modifier l'asset validé (copie octet à octet) ; ne PAS supprimer ni écraser game/assets/models/player_ship.glb (régression T-0042).
- Aucune rotation ni échelle au chargement (S5 §1.4) ; pas de scale de rattrapage en code.
- NE PAS câbler animations ni points d'attache dans ce ticket (suivis M2/M3).
- NE PAS toucher game/tests/unit/assets.test.js ni game/tests/unit/player_ship_asset.test.js : ils sont déjà dépendants de l'URL via le prérequis T-0063 (comptes inchangés) ; les retoucher ici violerait la limite de fichiers et doublonnerait T-0063.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] Captures j1_spawn et testbed_fly : silhouette du chasseur-v2 visible (comparée à la snapshot chasseur-v2.png), pas de Kite ni de sphère « Placeholder ».
- [ ] wc -c game/assets/models/chasseur_v2.glb == wc -c de assets_utilisateur/atelier/A-2-chasseur-v2/chasseur-v2.glb (copie identique).
- [ ] grep « chasseur_v2 » ≥ 1 dans game/src/core/assets.js ; grep « instantiateModel("chasseur_v2") » ≥ 1 dans game/src/main.js ET dans game/src/testbed/testbed.js.
- [ ] node --test tests/unit/assets.test.js tests/unit/player_ship_asset.test.js : verts avec les comptes actuels (1, [1,1], 1) grâce à T-0063, sans modifier ces fichiers.

## Tests attendus
- node --test game/tests/unit/assets.test.js : tests 26/29 verts (1 et [1,1]) ; MODELS contient player_ship ET chasseur_v2.
- node --test game/tests/unit/player_ship_asset.test.js : test 232 vert (1) ; régression Kite T-0042 verte (player_ship.glb intact).
- wc -c des deux .glb égaux ; grep chasseur_v2 dans assets.js, main.js, testbed.js.

## Pièces jointes
- assets_utilisateur/atelier/A-2-chasseur-v2/chasseur-v2.glb
- assets_utilisateur/atelier/A-2-chasseur-v2/assemblage.json
- assets_utilisateur/atelier/A-2-chasseur-v2/chasseur-v2.png

## Journal
- 18/12/2026 12:46 · humain · ticket créé
- 18/12/2026 12:47 · pilote · statut brouillon → pret : Pilot : réécriture au format ouvrier + type asset → integration (le câblage touche game/src/core/assets.js, réservé aux types contrat/integration) ; 4 fichiers (copie binaire du .glb validé + MODELS + deux sites d'instanciation) ; captures j1_spawn + testbed_fly ; animations et points d'attache NON câblés dans ce ticket (suivis M2/M3).
- 18/12/2026 12:47 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 12:48 · ouvrier · rapport : Tout le contrat du ticket est implémenté et vérifié : (1) copie octet à octet de assets_utilisateur/atelier/A-2-chasseur-v2/chasseur-v2.glb vers game/assets/models/chasseur_v2.glb (24 072 848 octets des deux côtés, cmp OK) ; (2) MODELS = ["player_ship", "chasseur_v2"] dans assets.js ; (3) les deux sites d'instanciation (main.js et testbed.js) basculés vers "chasseur_v2" avec le repli placeholder inchangé ; (4) captures j1_spawn et testbed_fly : silhouette du chasseur-v2 visible (fuselage blanc, ailes orange, doubles moteurs), cohérente avec la snapshot atelier chasseur-v2.png, nez or
- 18/12/2026 12:48 · usine · statut en_cours → bloque : bloqué par l'ouvrier : CONTRAT CONTRADICTOIRE — impossible de finir tel qu'écrit. Exigences incompatibles : (a) MODELS = ["player_ship", "chasseur_v2"] (contrat littéral) ; (b) game/tests/unit/assets.test.js et player_ship_asset.test.js « doivent rester verts sans modification » ; (c) run_check doit passer. Erreur exacte (3 tests) : « not ok 26 - preloadAsync : XHR mocké + GLB valide → résout 1 » (expected 1, actual 2) ; « not ok 29 - preloadAsync : deux appels concurrents → pas de duplication » (attendu [1,1], obtenu [2,2]) ; « not ok 232 - glb Kite : preloadAsync m
- 18/12/2026 12:48 · pilote · statut bloque → pret : Déblocage : le blocage était réel (mock XHR aveugle à l'URL : deux entrées MODELS → comptes 2 au lieu de 1 dans assets.test.js:26/29 et player_ship_asset.test.js:232). La limite de 4 fichiers interdit d'inclure les deux tests ici → prérequis T-0063 créé (mock dépendant de l'URL, comptes inchangés, vert avant et après T-0061). T-0061 prend T-0063 en dépendance ; la contrainte « tests verts sans modification » est remplacée par « comptes inchangés grâce à T-0063 ».
- 18/12/2026 12:49 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 12:50 · ouvrier · rapport : Intégration de l'asset « chasseur-v2 » : copie octet à octet du .glb validé (24 072 848 octets, wc -c identiques) vers game/assets/models/chasseur_v2.glb ; ajout de "chasseur_v2" à MODELS dans assets.js (player_ship conservé) ; bascule des deux sites d'instanciation (main.js monde, testbed.js banc d'essai) vers instantiateModel("chasseur_v2") avec repli placeholder + échelle COLLISION_BOX.x/2 inchangé. run_check OK (318 tests verts), captures j1_spawn et testbed_fly vérifiées : silhouette du chasseur-v2 visible (ailes orange, moteurs cylindriques à grilles, fuselage blanc — conforme
- 18/12/2026 12:50 · usine · statut en_cours → verification
- 18/12/2026 12:50 · usine · statut verification → pret : tentative 1 en échec : Contrôle « Captures des scénarios du ticket » en échec.
- 18/12/2026 12:50 · usine · statut pret → en_cours : tentative 2/3
- 18/12/2026 12:51 · ouvrier · rapport : Tout le contrat du ticket est en place et vérifié : (1) copie octet à octet du .glb validé (cmp OK, 24 072 848 octets des deux côtés) vers game/assets/models/chasseur_v2.glb ; (2) MODELS = ["player_ship", "chasseur_v2"] dans assets.js ; (3) les deux sites d'instanciation (main.js:86-87, testbed.js:174-175) basculés vers instantiateModel("chasseur_v2") avec le repli placeholder + échelle COLLISION_BOX.x/2 inchangé ; (4) node --test sur assets.test.js et player_ship_asset.test.js : 20/20 verts sans toucher aux fichiers de test ; run_check OK (318 tests) ; (5) captures vérifiées via thr
- 18/12/2026 12:51 · usine · statut en_cours → bloque : bloqué par l'ouvrier : Le gate « Captures des scénarios du ticket » (tools/screens.sh --out {out} {captures}) passe les valeurs du champ captures: du ticket tels quels (usine factory.ts:1893) ; le ticket T-0061 liste des noms nus « j1_spawn » et « testbed_fly », mais tools/web/scenario.mjs (identique au gabarit usine) résout chaque argument en chemin sous game/ (rel = argument amputé du préfixe « game/ », puis existsSync(game/<rel>)) — d'où « ✘ j1_spawn : échec (code 1) scénario introuvable : j1_spawn ». Erreurs exactes : « scénario introuvable : j1_spawn » et « scén
- 18/12/2026 12:52 · pilote · statut bloque → pret : Déblocage : le gate « Captures des scénarios du ticket » passe les valeurs du champ captures tels quels à tools/screens.sh ; le nom nu « j1_spawn » / « testbed_fly » n'est pas résolu (scenario.mjs attend un chemin sous game/). Champs captures corrigés en chemins complets « game/scenarios/j1_spawn.json » et « game/scenarios/testbed_fly.json » (format de T-0024/T-0025/T-0040). Le travail de l'ouvrier était déjà conforme (scénarios passants en code 0 avec chemin complet, chasseur-v2 visible, run_check OK) ; aucune section de corps modifiée.
- 18/12/2026 12:52 · usine · statut pret → en_cours : tentative 2/3
- 18/12/2026 12:52 · ouvrier · rapport : Intégration de l'asset « chasseur-v2 » (atelier A-2) comme vaisseau principal. Copie octet à octet de assets_utilisateur/atelier/A-2-chasseur-v2/chasseur-v2.glb vers game/assets/models/chasseur_v2.glb (wc -c identiques : 24 072 848). Ajout de "chasseur_v2" à MODELS dans game/src/core/assets.js (player_ship conservé, liste gelée). Bascuule des DEUX sites d'instanciation (main.js monde + testbed.js banc d'essai) vers instantiateModel("chasseur_v2") avec repli placeholder + échelle COLLISION_BOX.x/2 inchangé. Captures j1_spawn et testbed_fly vérifiées : silhouette du chasseur-v2 visible
- 18/12/2026 12:52 · usine · statut en_cours → verification
- 18/12/2026 12:53 · usine · statut verification → revue
- 18/12/2026 12:53 · usine · statut revue → termine : fusionné (T-0061#2)

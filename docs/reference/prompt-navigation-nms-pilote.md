# Prompt — « Explique au pilote comment implémenter la navigation NMS dans Trois Planètes »

> Document de référence (usine Tree.js, 17/12/2026). Le bloc ci-dessous est un **prompt prêt à l'emploi** à donner au
> pilote de l'usine (ou à coller dans un ticket / un message au pilote). Il croise le dossier « navigation de No Man's
> Sky » (`no-man-sky-navigation.md`, même dossier) avec l'architecture et la spec vol déjà en place dans le jeu.

---

## RÔLE

Tu es le pilote de « Trois Planètes » (jeu de vaisceaux Three.js construit par l'usine, dépôts et tickets à toi).
Avec le briefing ci-dessous — mécaniques de navigation de No Man's Sky + architecture existante du jeu — explique
d'abord comment ces mécaniques s'implémentent **dans le contexte de ce jeu**, puis découpe le travail en tickets.

## CE QUI EXISTE DÉJÀ DANS LE JEU (ne réinvente rien)

- **Spec `S2-vol-physique`** (`docs/reference/trois-planetes/specs/S2-vol-physique.md`) = référence des valeurs,
  formules et signes (repère glTF +Z avant / +Y haut / −X droite ; FA ON : cible ω = (−pitch×pitchRate, −yaw×yawRate,
  +roll×rollRate) ; FA OFF : ω.x −= pitch×accel×dt … ; quaternion en post-multiplication). NMS ne sert QUE d'inspiration
  de sensation : la spec prime sur toute valeur.
- **Modules déjà posés ou stubés** : `src/sim/flight_sim.js` (FlightSim : playerParams, airDensity, maxSpeed, step,
  updateBoost, updateRotation, updateTranslation — tickets J1-05/06/07 faits), `src/core/ship_input.js` (ShipInput :
  feedMouseMove en pointer lock, poll(dt) → ShipControls, manche virtuel), `src/entities/chase_camera.js`,
  `src/core/types/{ship_state,flight_params,flight_env,ship_controls}.js`, `src/core/cfg.js` (TOUTES les valeurs de
  réglage, objets gelés).
- **Gabarit** : `FixedStepper` 1/60 pas + alpha (interpolation rendu), bus `Events`, module `Actions`
  (`KeyboardEvent.code`, fronts montants lus avant poll()), crochet `debug_hook` + scénarios (`tools/screens.sh`),
  `tools/check.sh` (tsc checkJs, node --test, ESLint, noms obsolètes, modules chargés en headless).

## MÉCANIQUES NMS À REPRODUIRE (la sensation, pas les valeurs)

1. **Pilotage au pointeur** : le vaisseau se tourne vers le curseur (pitch/yaw souris), lissage ; roulis clavier.
2. **Flight Assist ON par défaut** : contre-poulée dès qu'on relâche la poussée (décélération aussi dans le vide),
   attitude stabilisée ; **FA OFF (touche V)** : momentum/dérive ( divergence assumée : le NMS vanilla n'est pas
   newtonien pur — celui du jeu peut l'être un peu plus, la spec tranche).
3. **Phases de propulsion** : décollage vertical (launch thrusters) ; poussée normale sans carburant, freinée par la
   traînée près du sol (plafond bas), bien plus rapide dans le vide ; boost en rafale ; surcharge intra-système
   (pulse engine ↔ jauge de turbo + niveaux moteur du jeu).
4. **Transition atmosphère ↔ espace sans coupure** : la traînée réajuste la vitesse à l'entrée ; altitudes continues.
5. **Caméra de poursuite avec lag/lissage**, FOV réglable, free look.
6. **Hover limité, atterrissage automatique (E), crash aux impacts trop rapides.**

## MAPPING MÉCANIQUE → MODULE DU JEU (respecte l'architecture, couches pures d'abord)

| Mécanique NMS | Module du jeu | Note |
|---|---|---|
| Pilotage au pointeur | `core/ship_input.js` → `ShipControls` (pitch/yaw/roll/strafe/lift) | souris = movementX/Y via feedMouseMove ; signes de la spec font foi |
| Attitude FA ON/OFF | `sim/flight_sim.js` updateRotation | cibles ω et intégration de la spec § 0.1 |
| Décélération, traînée, plafonds | `sim/flight_sim.js` pre/postFlightAssist + `FlightEnv.airDensity` | maxSpeed par altitude (FlightParams) |
| Poussée, boost, turbo | `sim/flight_sim.js` step/updateBoost | niveaux moteur (FlightParams (*) multipliés) |
| Transition espace/atmosphère | `FlightEnv` (planet −1 = aucune, altitude, airDensity) + gravité | pas de changement de scène, pas de chargement |
| Caméra poursuite + lag | `entities/chase_camera.js` | lissage/interpolation (alpha du stepper), drapeau snap |
| Atterrissage, crash, train | landing / resolveContact + gear | descente auto, vitesse de crash, dégâts |
| Free look / HUD vol | `ui/` (ATH) + events | champs alimentés par ce domaine uniquement |

**Divergences NMS ↔ spec** (le jeu a strafe/lift que NMS n'a pas ; hover libre ; etc.) : la spec prime — note-les dans
le ticket, ne les « corrige » pas vers NMS, et signale-les à l'humain si un choix de sensation les contredit.

## CE QUE TU (pilote) DOIS PRODUIRE

1. Une note courte (ticket ou `docs/`) qui mappe chaque mécanique NMS ci-dessus → module → ticket existant (J1-xx…)
   ou ticket manquant à créer.
2. Le découpage en tickets de la part « vol » des jalons M1/M2 : 1 à 4 fichiers par ticket, contrats (`core/types`)
   d'abord, sim pure ensuite, intégration (main, chase_camera, ATH) enfin, scénarios/captures pour la validation.
3. Pour chaque ticket : la liste des tests `node --test` (sim pure : décélération FA ON, signes de ω, |q| = 1 après
   10 000 pas, traînée par airDensity) et des scénarios (`tools/screens.sh`) : 8 km → 50 m, décollage, atterrissage,
   dérive FA OFF, entrée atmosphère.
4. Respect des contraintes : sim pure dans `src/sim` (aucun DOM/renderer), aucune allocation par pas, valeurs
   uniquement dans `cfg.js`, noms Three interdits (Clock, examples/jsm/…), `tools/check.sh` vert avant fusion.
5. Signaler à l'humain tout comportement NMS absent de la spec — ne pas inventer de gameplay.

## CONTRAINTES

- Aucune valeur inventée : spec S2 + `cfg.js` font foi ; NMS = inspiration de sensation seulement.
- API Three r187 uniquement via l'outil `three_api`.
- Réponse en français, concise, tableaux et listes plutôt que prose.
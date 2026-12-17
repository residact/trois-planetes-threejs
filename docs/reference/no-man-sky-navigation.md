# Prompt — « Explique la navigation de No Man's Sky »

> Document de référence (usine Tree.js). Le bloc ci-dessous est un **prompt prêt à l'emploi** : donne-le à un agent
> ou à un modèle pour produire l'explication de la navigation de No Man's Sky. Le dossier factuel y est inclus
> (recherches web du 17/12/2026 : wiki No Man's Sky, Polygon, discussions Steam, articles flight-assist, NexusMods),
> pour que le destinataire n'ait pas besoin de chercher.

---

## RÔLE

Tu es analyste en game design. Explique en français, clairement et précisément, comment fonctionne la navigation
(vol spatial et atmosphérique) de **No Man's Sky** — version vanilla PC, clavier/souris et manette — en te basant
uniquement sur le dossier factuel ci-dessous. N'invente aucune mécanique absente du dossier ; si un point est incertain
ou débattu par la communauté, dis-le.

## DOSSIER FACTUEL (vérifié, avec sources)

### 1. Pilotage et schémas de contrôle (défauts PC)
- La souris pilote pitch/yaw : le vaisseau se tourne vers la position du curseur (schéma « pointer » du update NEXT :
  cercle au centre de l'écran, on déplace la souris dehors → le vaisseau tourne vers le pointeur). Un second schéma,
  « Locked », fait tourner le vaisseau proportionnellement au déplacement de la souris, puis il tient sa attitude
  (la communauté se plaint d'un effet « collant » quand on dépasse la distance).
- Clavier : `W` poussée (thrust), `S` frein, `Maj` boost, roulis gauche/droite `A`/`D`. Manette : stick gauche
  pitch/yaw, roulis `L1`/`R1` (LB/RB), poussée `R2` (RT), frein `L2` (LT), boost `Cercle`/`B`.
- Pas de strafe latéral sur le vaisseau (contrairement à pied).
- Free look : `Alt` maintenu pour regarder autour sans piloter.
- Décollage : maintenir `W` (launch thrusters) ; atterrissage et sortie de vaisseau : `E` (« initiate landing » =
  descente automatique).

### 2. Flight Assist (réglages Starship)
- ON (défaut) : comportement « aérodynamique » même dans le vide — contre-poulée dès qu'on arrête d'accélérer :
  le vaisseau décélère et s'arrête, attitude stabilisée. C'est ce qui rend le jeu accessible.
- OFF : dérive et momentum dans l'espace (la vitesse persiste) ; mais la rotation n'est pas newtonienne pure (elle finit
  par s'arrêter — plainte récurrente de la communauté). Un module de tech du pulse engine, « Flight Assist Override »,
  ajoute une légère dérive quand on relâche les boutons moteur.

### 3. Propulsion par phases
- Launch thrusters : décollage vertical depuis le sol ou un pad (consomme plutonium / carburant de lancement).
- Poussée normale : sans carburant ; limitée à ~0–150 u/s à la surface d'une planète (traînée de l'atmosphère) ;
  beaucoup plus rapide hors atmosphère (pas de traînée).
- Boost (`Maj`) : accélération brusque.
- Pulse engine (`Espace` / `R1`) : surcharge de vitesse dans le système, dans l'espace ; consomme tritium/pyrite ;
  sert aussi aux « pulse jumps » (voyages rapides locaux).
- Hyperdrive : voyages interstellaires (hors périmètre de la navigation d'un système).

### 4. Transitions atmosphère ↔ espace
- Sans coupure ni écran de chargement ; l'entrée en atmosphère réajuste automatiquement la vitesse (la traînée
  décélère le vaisseau) ; les bandes d'altitude sont continues.

### 5. Caméra
- Caméra troisième personne (poursuite) par défaut ; un raccourci bascule les points de vue (même bind que à pied).
- Lag/lissage de caméra présent en vanilla pendant le vol (des mods communautaires le suppriment) ; FOV réglable
  (plafond 100 en jeu).

### 6. Assistance et atterrissage
- Vol stationnaire (hover/levitation) : seuls certains vaisseaux (Sentinel Interceptor, certaines expéditions) ;
  les autres accélèrent toujours vers l'avant quand la poussée est appliquée.
- Atterrissage (`E`) : descente automatique vers le sol/pad ; un impact trop rapide est un crash (dégâts).
- Les armes du vaisseau visent une cible verrouillée (cible suivante / précédente / la plus proche).

### 7. Vanilla vs mods
« Absolute Flight », « Voyagers », « Improved Camera » etc. sont des MODS : newtonien pur, suppression du lag caméra…
N'attribue jamais ces comportements au jeu de base.

### Sources
Wiki No Man's Sky (miraheze : Controls, Pulse Engine, Launch Thruster, Getting Around ; archive fandom : Travel,
Starships), Polygon (26/07/2018), discussions Steam (2018→2025), Cnta « NMS Flight Assist Off » (24/09/2022),
gaming.stackexchange « What does flight assist do? », NexusMods (mods de vol).

## CE QUE TU DOIS PRODUIRE

1. Une explication structurée en français (~600–900 mots) : pour chaque mécanique (pilotage et schémas, flight assist,
   phases de propulsion, régimes de vitesse, transitions, caméra, assistance/atterrissage) : ce qui se passe, comment
   ça se ressent, quel intention de design ça sert.
2. Distinguer clairement vanilla et mods, faits établis et débats de communauté.
3. Une section finale « implications pour un jeu inspiré de NMS » : 5 à 10 choix concrets pour reproduire la sensation
   (pilotage au pointeur avec lissage, décélération assistée dans l'espace, transitions sans coupure, caméra de
   poursuite avec lag, hover réservé à certains vaisseaux, etc.).
4. Citer la source de chaque affirmation importante.

## CONTRAINTES

- Ne pas inventer de mécanique absente du dossier ; incertitude → le dire.
- Pas de remplissage, pas de marketing : du factuel et de l'analyse.
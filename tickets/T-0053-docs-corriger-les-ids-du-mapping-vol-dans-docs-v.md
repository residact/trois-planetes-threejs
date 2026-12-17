---
id: T-0053
title: "Docs : corriger les IDs du mapping vol dans docs/vol-nms-mapping.md"
status: termine
type: integration
priority: 1
milestone: M1
labels: []
depends: []
files:
  - docs/vol-nms-mapping.md
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T20:29:41Z
updated: 2026-12-17T20:30:58Z
---

## Contexte
T-0044 fusionné (21:28) depuis le corps AVANT correction des IDs : le document livré cite « T-0044 (contrat cfg) », « T-0045 (code gravity) » etc. (décalage d'un rang) et contient 10 lignes de mapping au lieu de 13. Le corps du ticket T-0044 a été corrigé par le pilote à 21:29 (après fusion) : le fichier du dépôt est périmé. Ce ticket réécrit docs/vol-nms-mapping.md depuis le corps corrigé de T-0044. Skill utile : architecture-jeu.

## Contrats
Aucun contrat de code : réécriture du document Markdown depuis le corps corrigé de T-0044 (section « Comportement attendu » de T-0044 : 13 lignes de mapping + 6 divergences + signalement humain).

## Comportement attendu
1. Tableau 5 colonnes (mécanique NMS | module du jeu | formule/spec | ticket existant | ticket M2) avec 13 lignes de mapping : pilotage pointeur (T-0007/T-0025), FA ON/OFF (T-0018/T-0019/T-0029), traînée/plafonds (T-0016/T-0019), poussée/boost/niveaux moteur (T-0016/T-0018), transition atmo↔espace (T-0016), gravité (T-0045+T-0046), décollage/garde au sol (T-0045+T-0048), contact/atterrissage/crash (T-0045+T-0047), caméra (T-0014), player M2 (T-0049), boucle G/V (T-0050), HUD (T-0045+T-0051), scénarios j2 (T-0052).
2. Section « Divergences spec ↔ NMS » : 6 points (a) vide = inertie pure ; (b) atterrissage physique sans touche E ; (c) free look absent de la spec §10 ; (d) strafe/lift au jeu seulement ; (e) FA OFF plus newtonien ; (f) hover = |g|/thrustVertical.
3. Rappel : points (a), (b), (c) signalés à l'humain (message de clôture du pilote).
4. Valeurs copiées de la spec S2 (dragAtmo 0,4 ; destroySpeed 10 ; vMax 80/350 ; takeoffThrustScale 0,15 ; jauge 5 s/8 s ; niveaux [1; 1,2; 1,4; 1,6]) — aucune valeur inventée.

## Contraintes
- Un seul fichier : docs/vol-nms-mapping.md (docs/ réservé : type integration).
- Ne pas modifier docs/plan.md, docs/conception/, ni aucun fichier de code.
- IDs exacts : note T-0044 ; contrat cfg/events T-0045 ; gravity T-0046 ; landing T-0047 ; assist T-0048 ; player T-0049 ; boucle T-0050 ; HUD T-0051 ; scénarios T-0052.
- Tableau markdown ; pas de prose longue.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] docs/vol-nms-mapping.md : grep « Divergences » ≥ 1 ; grep « T-0045 » ≥ 1 ; grep « T-0052 » ≥ 1 ; 13 lignes de tableau de mapping (grep « T-0046 » ≥ 1, « T-0048 » ≥ 1, « T-0049 » ≥ 1, « T-0050 » ≥ 1, « T-0051 » ≥ 1).
- [ ] Aucune occurrence de « T-0044 (contrat » ni de « T-0045 (code gravity » (anciens IDs faux).

## Tests attendus
- Pas de test node (document) : relecture du tableau + greps ci-dessus ; tools/check.sh reste vert.

## Pièces jointes
- docs/vol-nms-mapping.md

## Journal
- 17/12/2026 21:29 · pilote · ticket créé
- 17/12/2026 21:29 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 21:30 · ouvrier · rapport : Réécrit docs/vol-nms-mapping.md depuis le corps corrigé de T-0044 (tel que résumé dans T-0053, le fichier du dépôt étant périmé). Le tableau à 5 colonnes contient maintenant 13 lignes de mapping avec les IDs exacts : gravity (T-0045 contrat cfg + T-0046), décollage/assist (T-0045 + T-0048), landing (T-0045 + T-0047), HUD (T-0045 events + T-0051), et ajout des lignes player M2 (T-0049), boucle G/V (T-0050) et scénarios j2 (T-0052). La section « Divergences spec ↔ NMS » garde les 6 points (a)–(f) et le rappel du signalement humain pour (a), (b), (c). Toutes les valeurs sont copiées de
- 17/12/2026 21:30 · usine · statut en_cours → verification
- 17/12/2026 21:30 · usine · statut verification → revue
- 17/12/2026 21:30 · usine · statut revue → termine : fusionné (T-0053#1)

---
id: T-0010
title: "MathSim : helpers, mulberry32, integrateRotation + tests"
status: termine
type: code
priority: 2
milestone: M1
labels: []
depends:
  - T-0002
files:
  - game/src/sim/math_sim.js
  - game/tests/unit/math_sim.test.js
parent: null
thinking: high
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:28:11Z
updated: 2026-12-17T15:33:58Z
---

## Contexte
Jalon M1. Implémenter le stub posé par T-0002 (ne change aucune signature). Conventions : docs/reference/trois-planetes/specs/S2-vol-physique.md § 0.2 (clamp échange les bornes si min > max ; angleBetween ∈ [0, π], 0 si vecteur nul ; integrateRotation : q ← q · Δq post-multiplication, Δq = axe ω/|ω| angle |ω|·dt, puis renormalisation). Skill utile : three-js, tests-node.

## Contrats
Stubs existants (T-0002) : class MathSim (statiques) : clampRange(value,a,b)→number ; lerpUnclamped(a,b,t)→number ; smoothStep(edge0,edge1,x)→number ; approach(current,target,maxDelta)→number ; angleBetween(a:Vector3,b:Vector3)→number ; anyPerpendicular(v:Vector3,out:Vector3)→Vector3 ; rotateTowards(v,targetDir,maxAngle,out:Vector3)→Vector3 ; integrateRotation(q:Quaternion,omegaLocal:Vector3,dt:number,out:Quaternion)→Quaternion ; mulberry32(seed:number)→(  )=>number.
Exemples JSDoc de la référence : clampRange(5,10,0)=5 ; lerpUnclamped(0,10,1.5)=15 ; smoothStep(0,1,0.5)=0.5 ; approach(0,5,2)=2.

## Comportement attendu
1. clampRange(value,a,b) : échange les bornes si a > b puis borne ; clampRange(5,10,0)=5 ; clampRange(12,0,10)=10.
2. lerpUnclamped(a,b,t) = a + (b−a)×t sans borner t ; (0,10,1.5) → 15.
3. smoothStep(edge0,edge1,x) : t = clamp((x−e0)/(e1−e0)) puis t²(3−2t) ; (0,1,0.5)=0.5 ; x ≤ e0 → 0 ; x ≥ e1 → 1.
4. approach(current,target,maxDelta) : avance au plus maxDelta vers target ; (0,5,2)=2 ; (0,5,10)=5 ; (3,3,2)=3.
5. angleBetween : 0 si l'un des vecteurs est nul ; (1,0,0) vs (0,1,0) → π/2 ; antiparallèles → π.
6. anyPerpendicular(v,out) : out ⊥ v (produit scalaire ~0) et |out| = 1 ; cas v nul → out inchangé.
7. rotateTowards(v,target,maxAngle,out) : angle(résultat, target) ≤ maxAngle + 1e-9 ; angle(v,target) ≤ maxAngle → résultat = v.
8. integrateRotation(q,ω,dt,out) : Δq d'axe ω/|ω| et d'angle |ω|·dt, q ← q·Δq, renormaliser ; ω nul → out = q ; après 10 000 pas combinés, ||q|−1| ≤ 1e-9.
9. mulberry32(seed) : closure mulberry32 déterministe dans [0,1) ; même graine → même suite ; 1337 ≠ 4242 au premier tirage.

## Contraintes
- Ne change AUCUNE signature du stub de T-0002.
- Aucune DOM, aucune scène ; seules les classes mathématiques de three.
- Aucune allocation dans integrateRotation (temporaires au niveau module).
- Fichier ≤ 300 lignes ; commentaires en français.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] math_sim.test.js vert avec les exemples chiffrés ci-dessus.
- [ ] Le test de norme : 10 000 pas d'integrateRotation avec ω varying → ||q|−1| ≤ 1e-9.

## Tests attendus
- math_sim.test.js : clampRange(5,10,0)=5 ; clampRange(12,0,10)=10 ; lerpUnclamped(0,10,1.5)=15.
- math_sim.test.js : smoothStep(0,1,0.5)=0.5, smoothStep(0,1,−1)=0, smoothStep(0,1,2)=1 ; approach(0,5,2)=2, approach(0,5,10)=5.
- math_sim.test.js : angleBetween((1,0,0),(0,1,0))≈π/2 ; vecteur nul → 0 ; antiparallèles → π.
- math_sim.test.js : anyPerpendicular → produit scalaire ≤ 1e-9 et |out| = 1 ; rotateTowards respecte maxAngle (±1e-9).
- math_sim.test.js : integrateRotation ω=(0,1,0), dt=1 sur q identique : (1,0,0) → (cos 1, 0, −sin 1) ; ω nul → q inchangé ; 10 000 pas → |q|−1 ≤ 1e-9.
- math_sim.test.js : mulberry32(1337) et mulberry32(4242) diffèrent ; valeurs dans [0,1) ; même graine deux fois → mêmes 5 valeurs.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/sim/math_sim.js
- docs/reference/trois-planetes/specs/S2-vol-physique.md § 0.2

## Journal
- 17/12/2026 16:28 · pilote · ticket créé
- 17/12/2026 16:31 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:33 · ouvrier · rapport : Implémentation de MathSim dans game/src/sim/math_sim.js selon le stub T-0002 (aucune signature changée) : clampRange (bornes échangées), lerpUnclamped, smoothStep (cas dégénéré edge0==edge1), approach, angleBetween, anyPerpendicular (règle v×X avec secours v×Y), rotateTowards (avec cas antiparallèle via anyPerpendicular), integrateRotation (q ← q·Δq puis renormalisation, temporaires au niveau module, aucune allocation) et mulberry32. 23 tests dans game/tests/unit/math_sim.test.js couvrent tous les exemples chiffrés du ticket, dont la norme ≤ 1e-9 après 10 000 pas avec ω variable. run
- 17/12/2026 16:33 · usine · statut en_cours → verification
- 17/12/2026 16:33 · usine · statut verification → revue
- 17/12/2026 16:33 · usine · statut revue → termine : fusionné (T-0010#1)

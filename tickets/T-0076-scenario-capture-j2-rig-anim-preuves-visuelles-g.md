---
id: T-0076
title: "Scénario capture j2_rig_anim : preuves visuelles gimbal et train (réserve T-0070)"
status: termine
type: correctif
priority: 2
milestone: M1
labels: []
depends:
  - T-0070
  - T-0074
files:
  - game/scenarios/j2_rig_anim.json
parent: null
thinking: null
captures:
  - game/scenarios/j2_rig_anim.json
attempts: 1
assignee: null
created: 2026-12-18T12:45:37Z
updated: 2026-12-18T12:52:55Z
---

## Contexte
Réserve non bloquante des relecteurs sur T-0070 (livré) : la capture unique j2_plasma.png ne permet PAS de vérifier le débattement du gimbal (pitch ±π/2 sur lift, yaw ±π/2 sur thrust_back) ni le train (touche G en 1,5 s, échelle de flottement) — aucune action lift/G n'y est jouée et une image figée ne montre ni débattement ni durée. Second point : aucune vidéo de gameplay jointe (dynamique temporelle : allumage progressif des jets, extinction au relâchement, fluidité du gimbal). Décision pilote : pas de vidéo (coûteuse, hors gate tools/screens.sh) — preuve par DEUX images dédiées (gimbal débattement + train sorti) ; la dynamique temporelle reste couverte par ship_rig.test.js / ship_animations.test.js. Le scénario attend « testbed_ready » (nom dédié livré par T-0074) car open_testbed n'enregistre plus « terrain_ready ». Skill utile : tests-node.

## Contrats
game/scenarios/j2_rig_anim.json : étapes EXACTES — {"wait_frames": 5}, {"call": "open_testbed"}, {"wait_until": "testbed_ready", "equals": true, "timeout": 30}, {"call": "hold", "args": ["lift_up", 2]}, {"wait_frames": 5}, {"screenshot": "j2_rig_gimbal"}, {"press": "gear", "seconds": 0.3}, {"wait_seconds": 2}, {"wait_frames": 5}, {"screenshot": "j2_rig_gear"}. Deux screenshots nommés d'après le scénario (j2_rig_gimbal.png, j2_rig_gear.png). Uniquement des commandes debug livrées (open_testbed, hold, press, wait_until, wait_frames, wait_seconds, screenshot) ; « testbed_ready » fourni par T-0074.

## Comportement attendu
1. Code 0 dans le max-seconds 120 par défaut (tools/web/scenario.mjs, DEFAULT_MAX_SECONDS = 120).
2. Image j2_rig_gimbal.png : lift_up maintenu 2 s → gimbalPitch tend vers +π/2 (lissage GIMBAL_RATE 3 rad/s × dt : après 2 s ≈ 1.5708) → les jets des propulseurs-1/2 sont débatés vers le BAS (rotation.x ≈ +1,5708) : le débattement est VISIBLE sur l'image (orientations des jets différentes de j2_plasma.png, jets arrière neutres).
3. Image j2_rig_gear.png : après press gear + 2 s (> rampe 1,5 s = clip.duration / Cfg.Ship.GEAR.DEPLOY_TIME), le train est SORTI (pattes visibles sous le vaisseau) ; contraste avec j2_rig_gimbal.png (train rentré).
4. Cas limite : si un refactor casse le gimbal ou le train, l'une des deux images montre l'état neutre → le relecteur visuel signale la régression.
5. Durée de la rampe et dynamiques temporelles : couvertes par ship_rig.test.js (rampe 0,5 → 0.5 à dt 0.5, 3 pas → 1.5) et ship_animations.test.js (lissage) — tracé dans la fiche, pas dans cette image.

## Contraintes
- Un seul fichier : game/scenarios/j2_rig_anim.json (création).
- NE PAS toucher game/src ni les autres scénarios.
- Aucune commande debug non livrée (grep contre game/src/debug/debug_commands.js et la liste testbed de T-0074).

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] Headless : game/scenarios/j2_rig_anim.json code 0 dans max-seconds 120 ; les deux PNG produits (j2_rig_gimbal.png, j2_rig_gear.png).
- [ ] Relance visuelle : les deux images diffèrent visiblement (orientation des jets / train sorti vs rentré) ; relecteur visuel confirme le débattement gimbal et le train déployé.
- [ ] grep des 10 étapes : uniquement des commandes debug livrées.

## Tests attendus
- Headless game/scenarios/j2_rig_anim.json : code 0, deux screenshots présents.
- Régression : headless game/scenarios/j2_plasma.json et j2_takeoff.json inchangés, code 0.

## Pièces jointes
- game/scenarios/j2_rig_anim.json
- game/scenarios/j2_plasma.json

## Journal
- 18/12/2026 13:45 · pilote · ticket créé
- 18/12/2026 13:45 · usine · statut pret → en_cours : tentative 1/3
- 18/12/2026 13:48 · ouvrier · rapport : Création de game/scenarios/j2_rig_anim.json avec exactement les 10 étapes du contrat : wait_frames 5, open_testbed, wait_until testbed_ready (timeout 30), hold lift_up 2 s, wait_frames 5, screenshot j2_rig_gimbal, press gear 0,3 s, wait_seconds 2, wait_frames 5, screenshot j2_rig_gear. Le scénario joue en headless avec code 0 (11 s < 120) et produit les deux PNG. Vérification visuelle : j2_rig_gimbal.png montre les jets des propulseurs 1/2 débatés vers le BAS (orientation différente de j2_plasma.png où ils sont neutres) ; j2_rig_gear.png montre le train sorti (pattes déployées) contr
- 18/12/2026 13:48 · usine · statut en_cours → verification
- 18/12/2026 13:48 · usine · statut verification → revue
- 18/12/2026 13:52 · usine · statut revue → termine : fusionné (T-0076#1)

# Audio

**Aucun fichier audio : 100 % synthèse procédurale WebAudio** (`AudioContext` : oscillateurs, filtres, bruit).
Le contexte se crée et se reprend sur geste utilisateur (pointerdown, keydown). Gain maître 0,6 derrière un
compresseur limiteur ; coupure = rampe linéaire de 0,1 s vers 0 ; atténuation par distance
`gain = 1 / (1 + distance/150)` avec l'auditeur à la caméra ; sans AudioContext (tests) : tous les appels sont
des no-op.

| Son | Synthèse | Gain / durée |
|---|---|---|
| Moteur (boucle) | bruit blanc 2 s passe-bas + dent de scie 50 Hz ; coupure du filtre (200 + 900 × poussée) ×1,8 en boost ; fréquence 50 + 40 × poussée | gain 0,05 + 0,25 × poussée, rampes 0,08 s ; continu (poussée = max(\|thrust\|, 0,5\|lift\|) en vol, 0 posé) |
| Vent (boucle) | bruit passe-bande, fréquence 300 + 4 × vitesse | gain min(0,4 ; densité × vitesse/400) — silence dans le vide |
| Laser | carré : joueur 1800 → 400 Hz, ennemi 900 → 200 Hz sur 0,12 s | 0,15 s, gain 0,3 × atténuation |
| Explosion | bruit passe-bas 800 → 80 Hz exponentiel | 0,8 s × max(0,1 ; taille/3), gain 0,8 × atténuation |
| Impact | bruit passe-haut 1200 Hz | 0,04 s, crête 0,35, anti-rafale 50 ms |
| Ramassage | deux sinus 660 puis 990 Hz | 0,12–0,14 s, crête 0,2 |
| Alerte raid | sirène carrée ×3 (600 puis 900 Hz) | 3 × 0,5 s, crête 0,12 |
| Alerte dégâts | carré 160 → 120 Hz | 0,18 s, crête 0,2, anti-rafale 0,6 s |
| Alerte info | sinus 440 Hz | 0,12 s, crête 0,15 |

Pont `game_audio.js` : tirs/explosions/impacts/butin du système de combat, événements raid (sirène), mort
(explosion taille 2 à distance 0), dégâts ; `update` par frame (moteur seulement vivant et non posé ; vent selon
densité et vitesse) ; bascule mute depuis la pause. (proposition) pas de musique : l'ambiance sonore procédurale
(vent, moteur, alertes) porte l'atmosphère ; une nappe d'ambiance lente (2 oscillateurs désaccordés + filtre)
pourrait être ajoutée au jalon de polissage si l'humain le demande.

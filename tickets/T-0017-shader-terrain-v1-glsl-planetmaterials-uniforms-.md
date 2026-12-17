---
id: T-0017
title: "Shader terrain v1 : GLSL + PlanetMaterials (uniforms Cfg, cache)"
status: termine
type: shader
priority: 2
milestone: M1
labels: []
depends:
  - T-0004
files:
  - game/src/world/shaders/terrain.js
  - game/src/world/planet_materials.js
  - game/tests/unit/planet_materials.test.js
parent: null
thinking: null
captures: []
attempts: 1
assignee: null
created: 2026-12-17T15:28:53Z
updated: 2026-12-17T15:40:24Z
---

## Contexte
Jalon M1. Implémenter le stub posé par T-0004 (J1-11) : ShaderMaterial du terrain, un par planète en cache, GLSL dans des gabarits de chaîne src/world/shaders/terrain.js (pas de bundler, donc pas d'import « ?raw »). Uniforms d'après S1 § 9.3. Le rendu n'est visible qu'via l'aperçu du monde : la validation visuelle est portée par les captures j1_preview_* du ticket world_preview (T-0019) ; ici, tests node sur les uniforms et le cache. Skill utile : three-js, shader-glb.

## Contrats
Stubs existants (T-0004) : class PlanetMaterials (statiques) : terrainMaterial(planet:number)→ShaderMaterial (même objet à chaque appel pour une planète) ; setSunDirection(dir:Vector3)→void (écrit la direction monde VERS le soleil, normalisée, dans uSunDir de tous les matériaux créés).
Uniforms (S1 § 9.3) : uSunDir (Vector3 monde), uSunIntensity = Cfg.Sun.INTENSITY 3, uAmbient = Cfg.Sun.AMBIENT 0,15, uPlanetCenter = Cfg.Planet.PLANETS[planet].position, uSeed = (Cfg.Planet.PLANETS[planet].seed mod 997) × 0,173 ; vertexColors : true.
GLSL : le vertex et le fragment incluent les 4 chunks logdepthbuf_* (logdepthbuf_pars_vertex/vertex, logdepthbuf_pars_fragment/fragment) + #include <tonemapping_fragment> + #include <colorspace_fragment> (sortie opaque).

## Comportement attendu
1. src/world/shaders/terrain.js : exporter les gabarits de chaîne GLSL (vertex + fragment). Vertex : position monde, normale monde, couleur par sommet (attribute color), includes logdepthbuf. Fragment : éclairage Lambert diffus = couleur sommet × (uAmbient + uSunIntensity × max(0, dot(N, uSunDir))) ; sortie opaque ; includes tonemapping_fragment et colorspace_fragment ; uniforms déclarés (uSunDir, uSunIntensity, uAmbient, uPlanetCenter, uSeed).
2. PlanetMaterials.terrainMaterial(planet) : cache Map planète → matériau ; même objet retourné à chaque appel ; uniforms remplis depuis Cfg (palette via vertexColors, uSeed de Terra = (1337 mod 997) × 0,173 = 58,82).
3. setSunDirection(dir) : stocke la direction normalisée dans un état de module ET l'écrit dans uSunDir de TOUS les matériaux créés (y compris ceux créés après l'appel).
4. Cas limites : planète inconnue → console.error et matériau vierge (pas de crash) ; setSunDirection avec vecteur nul → pas de division par zéro (garde).
5. Pas de compilation GPU en test : les tests node vérifient uniforms, cache, chaînes GLSL (présence des includes).

## Contraintes
- Ne change AUCUNE signature du stub.
- Pas de bundler : GLSL en gabarits de chaîne JS, jamais d'import « ?raw ».
- Uniforms alimentés par Cfg (Sun, Planet), jamais en dur.
- Fichiers ≤ 300 lignes ; commentaires en français.

## Critères d'acceptation
- [ ] tools/check.sh passe.
- [ ] planet_materials.test.js vert : cache (même objet), uSeed Terra ≈ 58,82, uSunIntensity 3, uAmbient 0,15, vertexColors true, setSunDirection propagate, includes logdepthbuf présents dans le GLSL.
- [ ] Le rendu sera validé visuellement par les captures j1_preview_* (ticket world_preview).

## Tests attendus
- planet_materials.test.js : terrainMaterial(0) === terrainMaterial(0) ; terrainMaterial(0) !== terrainMaterial(1).
- planet_materials.test.js : uniforms.uSeed.value ≈ 58,82 (Terra) ± 1e-6 ; uSunIntensity.value = 3 ; uAmbient.value = 0,15 ; vertexColors = true.
- planet_materials.test.js : uPlanetCenter.value = (0,0,0) pour Terra.
- planet_materials.test.js : setSunDirection(new Vector3(0,2,0)) → uSunDir.value ≈ (0,1,0) sur le matériau créé ; un matériau créé APRÈS l'appel hérite aussi de la direction.
- planet_materials.test.js : les gabarits GLSL contiennent "#include <logdepthbuf_vertex>" et "#include <tonemapping_fragment>".
- planet_materials.test.js : terrainMaterial(9) (planète inconnue) ne lève pas.

## Pièces jointes
- docs/reference/trois-planetes/game-contrats-j1/src/world/planet_materials.js
- docs/reference/trois-planetes/specs/S1-monde-rendu.md § 9.3
- game/src/core/cfg.js blocs Sun, Planet, Terrain

## Journal
- 17/12/2026 16:28 · pilote · ticket créé
- 17/12/2026 16:37 · usine · statut pret → en_cours : tentative 1/3
- 17/12/2026 16:39 · ouvrier · rapport : Implémentation du shader terrain v1 (T-0017) : nouveau fichier game/src/world/shaders/terrain.js exportant les gabarits GLSL (TERRAIN_VERTEX_SHADER : position/position monde, normale monde, couleur par sommet via l'attribute color, includes logdepthbuf + common ; TERRAIN_FRAGMENT_SHADER : Lambert diffus couleur × (uAmbient + uSunIntensity × max(0, dot(N, uSunDir))), sortie opaque, includes logdepthbuf/tonemapping/colorspace, 5 uniforms déclarés). PlanetMaterials complété : cache Map planète → matériau (même objet par planète), uniforms depuis Cfg (uSunIntensity 3, uAmbient 0,15, uPla
- 17/12/2026 16:39 · usine · statut en_cours → verification
- 17/12/2026 16:39 · usine · statut verification → revue
- 17/12/2026 16:40 · usine · statut revue → termine : fusionné (T-0017#1)

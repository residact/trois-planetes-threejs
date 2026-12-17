// Gabarits GLSL du terrain (T-0017, S1 § 9.3 version « éclairage de base » S1-19 : Lambert diffus + ambiant,
// sortie opaque). Pas de bundler : le GLSL vit dans des gabarits de chaîne JS (jamais d'import « ?raw »).
// Matériaux consommés par PlanetMaterials (src/world/planet_materials.js) via THREE.ShaderMaterial : three
// préfixe le code (position, normal, color, modelMatrix, projectionMatrix, viewMatrix, normalMatrix, precision),
// donc on ne les redéclare JAMAIS ici. Les 4 chunks logdepthbuf_* + tonemapping_fragment + colorspace_fragment
// sont inclus (S1 § 1, 14.1). Les valeurs réglables arrivent en uniforms (Cfg), jamais en dur dans le GLSL.

/**
 * Vertex du terrain : position monde, normale monde, couleur par sommet (attribute `color`, déclaré par le
 * préfixe de three quand vertexColors : true), includes logdepthbuf_pars_vertex/logdepthbuf_vertex.
 */
export const TERRAIN_VERTEX_SHADER = /* glsl */ `
#include <common>

varying vec3 vWorldPosition;
varying vec3 vWorldNormal;
varying vec3 vVertexColor;

#include <logdepthbuf_pars_vertex>

void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  vWorldPosition = worldPos.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  vVertexColor = color;
  gl_Position = projectionMatrix * viewMatrix * worldPos;

  #include <logdepthbuf_vertex>
}
`;

/**
 * Fragment du terrain : Lambert diffus = couleur de sommet × (uAmbient + uSunIntensity × max(0, dot(N, uSunDir))).
 * Sortie opaque, puis tonemapping_fragment + colorspace_fragment. Uniforms limités à la liste de S1 § 9.3 :
 * uSunDir, uSunIntensity, uAmbient, uPlanetCenter, uSeed (les deux derniers servent aux tickets suivants).
 */
export const TERRAIN_FRAGMENT_SHADER = /* glsl */ `
#include <common>

uniform vec3 uSunDir;
uniform float uSunIntensity;
uniform float uAmbient;
uniform vec3 uPlanetCenter;
uniform float uSeed;

varying vec3 vWorldPosition;
varying vec3 vWorldNormal;
varying vec3 vVertexColor;

#include <logdepthbuf_pars_fragment>

void main() {
  #include <logdepthbuf_fragment>

  vec3 albedo = vVertexColor;
  float sunFactor = max(dot(normalize(vWorldNormal), normalize(uSunDir)), 0.0);
  vec3 lit = albedo * (uAmbient + uSunIntensity * sunFactor);
  gl_FragColor = vec4(lit, 1.0);

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
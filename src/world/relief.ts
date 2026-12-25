// FLW-VISUAL-EVOLUTION-01 — material response for the large architectural surfaces.
//   relief  the material's own albedo map read as height (mortar, grout, grain and pebble gaps are painted darker), so
//           lamps and the low sun rake across real joints. Two extra taps of a texture that is already bound; no new maps.
//           Heights are metric, and mip-mapping flattens the slope with distance: far walls cannot sparkle.
//   sheen   waxed boards and honed flagstones reflect the baked daylight and the lamps at grazing angles (upward faces,
//           indoors only: the reflection fades where the light field sees open sky).
// Opt-in per material through defines, exactly like surfaces.ts; everything else compiles unchanged.
import * as THREE from 'three';
import { VE } from '../core/artflags';

let installed = false;
function installChunks() {
  if (installed) return;
  installed = true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  // must precede the light field's own block in this chunk: installRelief() runs before installLightField()
  C.normal_fragment_maps += `
#if defined(FLW_RELIEF) && defined(USE_MAP) && (defined(USE_SHADOWMAP) || defined(FLW_RELIEF_LOW))
{
  const vec3 LUM = vec3(0.299, 0.587, 0.114);
  vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv);
  float h0 = dot(sampledDiffuseColor.rgb, LUM);
  vec2 dH = FLW_RELIEF * (vec2(dot(texture2D(map, vMapUv + ux).rgb, LUM), dot(texture2D(map, vMapUv + uy).rgb, LUM)) - h0);
  vec3 X = dFdx(-vViewPosition), Y = dFdy(-vViewPosition);
  vec3 r1 = cross(Y, normal), r2 = cross(normal, X);
  float det = dot(X, r1);
  vec3 g = sign(det) * (dH.x * r1 + dH.y * r2) / max(abs(det), 1e-12);
  float s = length(g);
  normal = normalize(normal - g * (0.7 / max(0.7, s))); // steepest painted edge: 35 degrees
}
#endif
`;
  const find = 'getPointLightInfo( pointLight, geometryPosition, directLight );';
  if (!C.lights_fragment_begin.includes(find)) throw new Error('relief: three.js chunk lights_fragment_begin changed');
  C.lights_fragment_begin = C.lights_fragment_begin.replace(find, `${find}
#ifdef FLW_SHEEN
    flwSpec += directLight.color * pow(max(dot(geometryNormal, normalize(directLight.direction + geometryViewDir)), 0.0), 42.0);
#endif
`);
  C.normal_fragment_maps += `
#ifdef FLW_SHEEN
vec3 flwSpec = vec3(0.0);
#endif
`;
  C.aomap_fragment += `
#if defined(FLW_SHEEN) && defined(FLW_FIELD)
{
  float up = smoothstep(0.9, 0.98, flwN.y) * flwFieldK.x * (1.0 - smoothstep(0.75, 0.95, flwSkyW));
  if (up > 0.0) {
    vec3 V = normalize(cameraPosition - vFlwP), N = normalize((vec4(normal, 0.0) * viewMatrix).xyz);
    float c = max(dot(V, N), 0.0), fr = 0.05 + 0.85 * pow(1.0 - c, 3.0);
    vec3 R = reflect(-V, N), o = vFlwP + vec3(0.0, 0.2, 0.0);
    vec3 a = flwFieldAt(o + R * 1.2), b = flwFieldAt(o + R * 3.2);
    // old glass and wax: the sky's brightness, not its blue (blue on red oak turns lilac)
    vec3 env = dot(flwDay, vec3(0.333)) * vec3(1.03, 0.99, 0.92) * (0.35 * a.y * a.y + 0.65 * b.y * b.y) * 0.4 + flwInSky * 0.2; // squared: windows, not the lit walls beside them
    float gloss = FLW_SHEEN * smoothstep(0.02, 0.35, dot(sampledDiffuseColor.rgb, vec3(0.333))) * mix(0.5, 1.0, flwAo);
    reflectedLight.indirectDiffuse += up * gloss * (fr * env + flwSpec * (0.08 + 0.7 * fr));
  }
}
#endif
`;
}

export interface Response { relief?: number; sheen?: number; low?: boolean }
/** low: relief on Low quality too (Low has no shadow maps, which is what the shader tests). It is the dearest part per pixel, so
 *  only where joints are read from nearby: ashlar and flagstones. relief: metres of depth between the darkest and the lightest paint of the map; sheen: 0..1 polish. */
export function respond(m: THREE.Material, r: Response) {
  if (!VE.relief || !(m as THREE.MeshLambertMaterial).isMeshLambertMaterial || !(m as THREE.MeshLambertMaterial).map) return;
  installChunks();
  const mm = m as THREE.Material & { defines?: Record<string, unknown> };
  mm.defines = { ...(mm.defines ?? {}), ...(r.relief ? { FLW_RELIEF: r.relief.toFixed(4) } : {}), ...(r.relief && r.low ? { FLW_RELIEF_LOW: 1 } : {}), ...(r.sheen ? { FLW_SHEEN: r.sheen.toFixed(2) } : {}) };
  m.needsUpdate = true;
}

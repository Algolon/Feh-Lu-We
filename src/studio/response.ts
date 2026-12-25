// VIS-02A: how a surface answers light, per family. All arithmetic, no texture reads of its own.
//   FLW_WOOD   the map is the array of cut boards (wood.ts): colour + polish; wax lights up at a glance, open pores do not
//   FLW_CLOTH  velvet: the pile is dark where you look into it and lights along the rim
//   FLW_METAL  metal has no colour of its own: it shows its surroundings, bent
//   FLW_STONEH the map's alpha is a height: tooled faces and joints
import * as THREE from 'three';

let done = false;
export function installResponse() {
  if (done) return; done = true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  C.map_pars_fragment = `#ifdef FLW_WOOD\nuniform sampler2DArray map;\n#else\n${C.map_pars_fragment}\n#endif`;
  C.map_fragment = `#ifdef FLW_WOOD
  float flwLayer = floor(vMapUv.y / 64.0);
  vec4 sampledDiffuseColor = texture(map, vec3(vMapUv.x, vMapUv.y - flwLayer * 64.0, flwLayer));
  diffuseColor.rgb *= sampledDiffuseColor.rgb;
#else
${C.map_fragment}
#endif`;
  C.normal_fragment_maps += `
#if defined(FLW_WOOD) || defined(FLW_CLOTH) || defined(FLW_METAL)
vec3 flwLobe = vec3(0.0);
#endif
#ifdef FLW_STONEH
{
  float h0 = sampledDiffuseColor.a; vec2 dH = FLW_STONEH * vec2(dFdx(h0), dFdy(h0));
  vec3 X = dFdx(-vViewPosition), Y = dFdy(-vViewPosition), r1 = cross(Y, normal), r2 = cross(normal, X);
  float det = dot(X, r1); vec3 g = sign(det) * (dH.x * r1 + dH.y * r2) / max(abs(det), 1e-12);
  normal = normalize(normal - g * (0.7 / max(0.7, length(g))));
}
#endif
`;
  const find = 'getPointLightInfo( pointLight, geometryPosition, directLight );';
  if (!C.lights_fragment_begin.includes(find)) throw new Error('response: three.js chunk changed');
  C.lights_fragment_begin = C.lights_fragment_begin.replace(find, `${find}
#if defined(FLW_WOOD) || defined(FLW_METAL)
    flwLobe += directLight.color * pow(max(dot(geometryNormal, normalize(directLight.direction + geometryViewDir)), 0.0), FLW_POW);
#endif
`);
  C.aomap_fragment += `
#if defined(FLW_WOOD) || defined(FLW_CLOTH) || defined(FLW_METAL)
{
  float nv = saturate(dot(geometryViewDir, normal)), f5 = pow(1.0 - nv, 4.0);
  // what surrounds this point, estimated from the light that already reaches it
  vec3 alb = max(diffuseColor.rgb, vec3(0.02)), around = (reflectedLight.indirectDiffuse + totalEmissiveRadiance) / alb;
  vec3 R = (vec4(reflect(-geometryViewDir, normal), 0.0) * viewMatrix).xyz;
#ifdef FLW_WOOD
  float gl = sampledDiffuseColor.a;
  reflectedLight.indirectDiffuse += gl * (flwLobe * (0.04 + 0.4 * f5) + around * vec3(1.0, 0.86, 0.68) * (0.012 + 0.13 * f5) * smoothstep(-0.6, 0.7, R.y));
#endif
#ifdef FLW_CLOTH
  vec3 pile = mix(alb, sqrt(alb), 0.45);
  reflectedLight.directDiffuse *= 0.82 + 0.25 * (1.0 - nv);
  reflectedLight.indirectDiffuse *= 0.8 + 0.2 * (1.0 - nv);
  reflectedLight.indirectDiffuse += pile * (around + reflectedLight.directDiffuse / alb * 0.6) * FLW_CLOTH * pow(1.0 - nv, 2.5);
#endif
#ifdef FLW_METAL
  // a room in one line: bright ceiling and windows above, a dark band at the horizon, warm floor below
  float up = R.y; vec3 room = around * mix(vec3(0.5, 0.38, 0.27), mix(vec3(0.22), vec3(1.7), smoothstep(0.05, 0.75, up)), smoothstep(-0.25, 0.08, up));
  vec3 tint = mix(alb, vec3(1.0), f5 * 0.7);
  reflectedLight.directDiffuse *= 0.25; reflectedLight.indirectDiffuse = tint * (room * 1.5 + flwLobe * 1.1);
  totalEmissiveRadiance *= 0.0;
#endif
}
#endif
`;
}
type Def = THREE.Material & { defines?: Record<string, unknown> };
export function define<T extends THREE.Material>(m: T, d: Record<string, unknown>): T { installResponse(); const x = m as Def; x.defines = { ...(x.defines ?? {}), ...d }; m.needsUpdate = true; return m; }

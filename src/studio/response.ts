// VIS-02A: how a surface answers light, per family. All arithmetic, no texture reads of its own.
//   FLW_WOOD   the map is the array of cut boards (wood.ts): colour + polish; wax lights up at a glance, open pores do not
//   FLW_CLOTH  velvet: the pile is dark where you look into it and lights along the rim
//   FLW_METAL  metal has no colour of its own: it shows its surroundings, bent
//   FLW_GLAZE  glazed ceramics: a clear skin over a coloured body
//   FLW_ENV    the surroundings are a picture taken once from the room itself (probe.ts), bent to the room's walls
//   FLW_WORN   stone that is walked on: matt from above, a little of the room at a low angle (VIS-05C)
//   FLW_STONEH the map's alpha is a height: tooled faces and joints
//   FLW_FABRIC the map is the sheet of soft materials (fabric.ts): per layer its own relief, sheen, polish and drift of colour
import * as THREE from 'three';

const none = new THREE.CubeTexture(Array.from({ length: 6 }, () => { const c = document.createElement('canvas'); c.width = c.height = 1; return c; })); none.needsUpdate = true;
export const ENV = { none, map: { value: none as THREE.Texture }, lo: { value: new THREE.Vector3() }, hi: { value: new THREE.Vector3() }, at: { value: new THREE.Vector3() } };
let done = false;
export function installResponse() {
  if (done) return; done = true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  // VIS-03F, FLW_WOOD_CALM: how much of the figure stays. Planed and waxed oak shows less of its pores than the sheet does; the mean of each layer, measured
  C.map_pars_fragment = `#ifdef FLW_WOOD\nuniform sampler2DArray map;\n#ifdef FLW_WOOD_CALM\nconst vec3 FLW_MEAN[8] = vec3[8](vec3(.2166,.1020,.0372),vec3(.2526,.1218,.0455),vec3(.1164,.0589,.0232),vec3(.1139,.0504,.0246),vec3(.0587,.0263,.0131),vec3(.1031,.0583,.0300),vec3(.0616,.0345,.0176),vec3(.2210,.1088,.0428));\n#endif\n#else\n${C.map_pars_fragment}\n#endif`.replace('#else\n', `#elif defined(FLW_FABRIC)
uniform sampler2DArray map;
#if FLW_FABRIC > 1 // VIS-04B: a ninth layer, the cloth of a curtain study
//                              weave wool  hide  velvet linen blank curt  leaf  curtain study
const float FAB_DRIFT[9]  = float[9](0.0, .30, .07, .08, .20, .24, .22, .34, .40);
const float FAB_RELIEF[9] = float[9](0.0, .0011, .0009, 0.0, .0008, .0016, .0009, .0014, .0010);
const float FAB_SHEEN[9]  = float[9](.55, .42, 0.0, .80, .22, .55, .50, 0.0, .50);
const float FAB_EDGE[9]   = float[9](2.5, 2.2, 1.0, 2.0, 3.0, 2.0, 2.0, 1.0, 2.0);
const float FAB_DEEP[9]   = float[9](.18, .10, 0.0, .42, .05, .10, .16, 0.0, .16);
const float FAB_WAX[9]    = float[9](0.0, 0.0, 1.0, 0.0, .05, 0.0, 0.0, .55, 0.0);
#else
//                              weave wool  hide  velvet linen blank curt  leaf
const float FAB_DRIFT[8]  = float[8](0.0, .30, .07, .08, .20, .24, .22, .34);
const float FAB_RELIEF[8] = float[8](0.0, .0011, .0009, 0.0, .0008, .0016, .0009, .0014);
const float FAB_SHEEN[8]  = float[8](.55, .42, 0.0, .80, .22, .55, .50, 0.0);
const float FAB_EDGE[8]   = float[8](2.5, 2.2, 1.0, 2.0, 3.0, 2.0, 2.0, 1.0);
const float FAB_DEEP[8]   = float[8](.18, .10, 0.0, .42, .05, .10, .16, 0.0);
const float FAB_WAX[8]    = float[8](0.0, 0.0, 1.0, 0.0, .05, 0.0, 0.0, .55);
#endif
#else
`);
  C.map_fragment = `#ifdef FLW_WOOD
  float flwLayer = floor(vMapUv.y / 64.0);
  vec4 sampledDiffuseColor = texture(map, vec3(vMapUv.x, vMapUv.y - flwLayer * 64.0, flwLayer));
#ifdef FLW_WOOD_CALM
  sampledDiffuseColor.rgb = mix(FLW_MEAN[int(flwLayer)], sampledDiffuseColor.rgb, FLW_WOOD_CALM);
#endif
  diffuseColor.rgb *= sampledDiffuseColor.rgb;
#elif defined(FLW_FABRIC)
  int fab = vMapUv.y < 512.0 ? 0 : int((vMapUv.y - 512.0) / 32.0);
  vec4 fabS = texture(map, vec3(vMapUv, float(fab)));
  float fabBig = texture(map, vec3(vMapUv.yx * vec2(0.137, 0.171) + 0.31, float(fab)), 3.0).g; if (fab == 7) fabBig = 0.5; // the same layer again, seven times as large: no two places alike
  float fabD = (fabS.g - 0.5) * 0.7 + (fabBig - 0.5) * 0.8;
  diffuseColor.rgb *= fabS.r * 1.25 * (1.0 + FAB_DRIFT[fab] * fabD * vec3(1.12, 1.0, 0.74));
#else
${C.map_fragment}
#endif`;
  C.normal_fragment_maps += `
#if defined(FLW_WOOD) || defined(FLW_CLOTH) || defined(FLW_METAL) || defined(FLW_GLAZE) || defined(FLW_FABRIC)
vec3 flwLobe = vec3(0.0);
#endif
#ifdef FLW_FABRIC
{
  vec2 dH = FAB_RELIEF[fab] * vec2(dFdx(fabS.b), dFdy(fabS.b));
  vec3 X = dFdx(-vViewPosition), Y = dFdy(-vViewPosition), r1 = cross(Y, normal), r2 = cross(normal, X);
  float det = dot(X, r1); // seen exactly from the side there is no surface to measure on: keep the normal
  if (abs(det) > 1e-11) { vec3 g = sign(det) * (dH.x * r1 + dH.y * r2) / abs(det); normal = normalize(normal - g * (0.55 / max(0.55, length(g)))); }
}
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
#ifdef FLW_FABRIC
    if (fab == 7) reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3(0.24, 0.26, 0.08) * max(-dot(geometryNormal, directLight.direction), 0.0); // a leaf with a lamp behind it
    if (FAB_WAX[fab] > 0.0) flwLobe += directLight.color * pow(max(dot(geometryNormal, normalize(directLight.direction + geometryViewDir)), 0.0), 26.0);
#elif defined(FLW_WOOD) || defined(FLW_METAL) || defined(FLW_GLAZE)
    flwLobe += directLight.color * pow(max(dot(geometryNormal, normalize(directLight.direction + geometryViewDir)), 0.0), FLW_POW);
#endif
`);
  C.lights_pars_begin = `
#ifdef FLW_ENV
uniform samplerCube flwEnv; uniform vec3 flwEnvLo, flwEnvHi, flwEnvAt;
vec4 flwEnvSee(vec3 p, vec3 r, float lod) { // w = 1 inside the room
  vec3 in3 = step(flwEnvLo, p) * step(p, flwEnvHi); vec3 a = (flwEnvHi - p) / r, b = (flwEnvLo - p) / r, m = max(a, b);
  return vec4(textureLod(flwEnv, (p + r * min(m.x, min(m.y, m.z)) - flwEnvAt) * vec3(-1.0, 1.0, 1.0), lod).rgb, in3.x * in3.y * in3.z);
}
#endif
` + C.lights_pars_begin;
  C.aomap_fragment += `
#ifdef FLW_WORN
{ // honed by feet: at a low angle the room lies on it, faintly and without an outline
  float w5 = pow(1.0 - saturate(dot(geometryViewDir, normal)), 5.0);
  reflectedLight.indirectDiffuse += reflectedLight.indirectDiffuse / max(diffuseColor.rgb, vec3(0.05)) * w5 * 0.12;
}
#endif
#if defined(FLW_WOOD) || defined(FLW_CLOTH) || defined(FLW_METAL) || defined(FLW_GLAZE) || defined(FLW_FABRIC)
{
  float nv = saturate(dot(geometryViewDir, normal)), f5 = pow(1.0 - nv, 4.0);
  // what surrounds this point, estimated from the light that already reaches it
  vec3 alb = max(diffuseColor.rgb, vec3(0.02)), around = (reflectedLight.indirectDiffuse + totalEmissiveRadiance) / alb;
  vec3 R = (vec4(reflect(-geometryViewDir, normal), 0.0) * viewMatrix).xyz;
#ifdef FLW_ENV
  mat3 flwInv = transpose(mat3(viewMatrix)); vec3 flwWp = cameraPosition - flwInv * vViewPosition;
#endif
#ifdef FLW_GLAZE
  vec3 skin = around * vec3(1.0, 0.94, 0.85);
#ifdef FLW_ENV
  { vec4 s = flwEnvSee(flwWp, R, 1.0); skin = mix(skin, s.rgb, s.w); }
#endif
  reflectedLight.indirectDiffuse += flwLobe * 0.5 + skin * (0.05 + 0.7 * f5);
#endif
#ifdef FLW_WOOD
  float gl = sampledDiffuseColor.a;
#ifdef FLW_ENV
  { vec4 s = flwEnvSee(flwWp, R, 3.2); if (s.w > 0.5) { reflectedLight.indirectDiffuse += gl * s.rgb * (0.03 + 0.42 * f5); around = vec3(0.0); } }
#endif
  reflectedLight.indirectDiffuse += gl * (flwLobe * (0.04 + 0.4 * f5) + around * vec3(1.0, 0.86, 0.68) * (0.012 + 0.13 * f5) * smoothstep(-0.6, 0.7, R.y));
#endif
#ifdef FLW_CLOTH
  vec3 pile = mix(alb, sqrt(alb), 0.45);
  reflectedLight.directDiffuse *= 0.82 + 0.25 * (1.0 - nv);
  reflectedLight.indirectDiffuse *= 0.8 + 0.2 * (1.0 - nv);
  reflectedLight.indirectDiffuse += pile * (around + reflectedLight.directDiffuse / alb * 0.6) * FLW_CLOTH * pow(1.0 - nv, 2.5);
#endif
#ifdef FLW_FABRIC
  { float lie = fab == 3 ? 0.45 + 1.1 * clamp(0.5 + 0.55 * fabD, 0.0, 1.0) : 1.0, in1 = 1.0 - nv; vec3 pile = mix(alb, sqrt(alb), fab == 3 ? 0.35 : 0.45); // velvet: the pile lies light or dark
    float deep = FAB_DEEP[fab]; reflectedLight.directDiffuse *= 1.0 - deep + 1.4 * deep * in1; reflectedLight.indirectDiffuse *= 1.0 - deep + deep * in1;
    reflectedLight.indirectDiffuse += pile * (around + reflectedLight.directDiffuse / alb * 0.6) * FAB_SHEEN[fab] * lie * pow(in1, FAB_EDGE[fab]);
#if FLW_FABRIC > 1 && defined(FLW_FIELD)
    if (fab == 6 || fab == 8) { // lined wool with a window behind it: a little daylight comes through, most where the cloth is not folded double; it takes the colour of the dye twice
      vec3 back = flwFieldAt(vFlwP - flwN * 0.22), day = flwInSky; float seen = max(0.0, back.y - 0.25 * flwSkyW);
      reflectedLight.indirectDiffuse += alb * sqrt(alb) * day * flwRoom * seen * flwAo * FLW_THROUGH; }
#endif
    float wax = FAB_WAX[fab] * fabS.a; if (wax > 0.0) { vec3 sky = around * smoothstep(-0.5, 0.8, R.y);
#ifdef FLW_ENV
      { vec4 s = flwEnvSee(flwWp, R, fab == 2 ? 2.6 : 3.6); sky = mix(sky, s.rgb, s.w); }
#endif
      if (fab == 2) { reflectedLight.indirectDiffuse *= 0.8; reflectedLight.directDiffuse *= 0.86; } // a waxed skin: what it mirrors it does not scatter
      reflectedLight.indirectDiffuse += wax * (flwLobe * (0.16 + 0.5 * f5) + sky * vec3(1.0, 0.95, 0.88) * (fab == 2 ? 0.1 + 1.1 * f5 : 0.14 + 0.75 * f5)); } }
#endif
#ifdef FLW_METAL
  // a room in one line: bright ceiling and windows above, a dark band at the horizon, warm floor below
  float up = R.y; vec3 room = around * mix(vec3(0.5, 0.38, 0.27), mix(vec3(0.22), vec3(1.7), smoothstep(0.05, 0.75, up)), smoothstep(-0.25, 0.08, up));
#ifdef FLW_ENV
  { vec4 s = flwEnvSee(flwWp, R, 2.0); room = mix(room, s.rgb, s.w); }
#endif
  vec3 tint = mix(alb, vec3(1.0), f5 * 0.7);
  reflectedLight.directDiffuse *= 0.25; reflectedLight.indirectDiffuse = tint * (room * 1.5 + flwLobe * 1.1);
  totalEmissiveRadiance *= 0.0;
#endif
}
#endif
`;
}
const wired = new WeakSet<THREE.Material>(); // not in userData: a clone copies that, but not its shader hook
type Def = THREE.Material & { defines?: Record<string, unknown> };
export function define<T extends THREE.Material>(m: T, d: Record<string, unknown>): T { installResponse(); const x = m as Def;
  if (!wired.has(m)) { wired.add(m); const before = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { before.call(m, sh, r); Object.assign(sh.uniforms, { flwEnv: ENV.map, flwEnvLo: ENV.lo, flwEnvHi: ENV.hi, flwEnvAt: ENV.at }); }; }
  x.defines = { ...(x.defines ?? {}), ...d }; m.needsUpdate = true; return m; }

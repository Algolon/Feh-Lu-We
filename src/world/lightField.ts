// FLW-VISUAL-EVOLUTION-01 — baked light field: static light and shade for every lit material, at 0 draw calls.
//
// The sun never changes azimuth (env.ts), only elevation, and the house never moves. So how much light reaches a point
// can be baked once from the real scene (scripts/lightfield/bake.mjs) into a small 3D texture, 25 × 25 × 30 cm per voxel:
//   R  near occlusion     corners, under furniture, behind plinths, below eaves
//   G  daylight           visible sky + its bounces between the walls (already weighted): rooms brighten towards windows
//   B  sun visibility at 47° (daylight)      A  the same at 24° (golden afternoon)
// Low quality has no shadow maps: this is where its shadows and window light come from. High keeps its crisp shadow map
// and gains the occlusion and daylight. Outside the box, before the file has loaded, or if it cannot be loaded, the
// shader is an exact identity and env.ts uses its previous camera-based indoor dimming.
//
// Position-bound only (same rule as LIGHT-R06/R08): nothing here depends on where the player stands or looks.
import * as THREE from 'three';
import type { World } from '../interactions/world';
import { LEAN, VE } from '../core/artflags';
import { STUDY } from '../core/study';

export interface FieldBox { x0: number; y0: number; z0: number; nx: number; ny: number; nz: number; dx: number; dy: number; dz: number }
/** Plan metres; must equal scripts/lightfield/regions.mjs (unit-tested). */
export const LIGHTFIELDS = {
  manor: { x0: 65.75, y0: -0.3, z0: 57.75, nx: 208, ny: 33, nz: 220, dx: 0.25, dy: 0.3, dz: 0.25 },
} satisfies Record<string, FieldBox>;
export type FieldId = keyof typeof LIGHTFIELDS;
const FILES: Record<FieldId, () => string> = {
  manor: () => new URL('../assets/lightfield/manor.bin', import.meta.url).href,
};
const EDGE = 3; // m: fade to identity at the sides of the box
/** The only daylight into the foyer comes through the front door: it follows the door leaf. */
export const FOYER = { x0: 86.4, x1: 93.6, z0: 76.9, z1: 84.1, y1: 3.1 };

/** VIS-03C, review build only (STUDY.day): daylight inside one room, relative to the rest of the house.
 *  x: level, y: share of it far from a window, z: extra near one, w: what lamps and fire still add. */
export const ROOM_DAY = { value: new THREE.Vector4(1, 1, 0, 1) };
/** Colour of the light from outside in that room, w: how much of it there is. */
export const ROOM_TINT = { value: new THREE.Vector4(1, 1, 1, 0) };
/** VIS-05D, review build only (STUDY.hall): the same two for hall, stair, gallery and entrance, which have one air. */
export const HALL_DAY = { value: new THREE.Vector4(1, 1, 0, 1) };
export const HALL_TINT = { value: new THREE.Vector4(1, 1, 1, 0) };
/** The chandelier's light on everything in the hall: colour × strength. A pooled light would have to compete with every lamp in the house. */
export const HALL_CROWN = { value: new THREE.Vector4(0, 0, 0, 0) }; // rgb: the candles of the crown; w: the lantern in the vestibule, in the same colour as the eye sees them
/** VIS-05F: lamps that hang still need no moving light. Four in the hall: place (three.js world) and strength × fade. Fifth: height of the crown's heart. Without a
 *  place in the pool of three they glow whatever else is lit, and the pool is left for other rooms. */
export const HALL_FIXED = { value: Array.from({ length: 5 }, () => new THREE.Vector4()) };
/** VIS-06D: what the lamps of back hall (x) and landing (y) give to their own walls, ceiling and floor, beyond what they shine on: computed beforehand, times how much each is lit.
 *  z: the garden through the glass door, and the window at the head of the stair. A field of 25 cm boxes says how much sky a place sees, not from which side; without a side a room by day looks lit from everywhere. */
export const BACK_LAMPS = { value: new THREE.Vector3(0, 0, 0) };
/** The reading lamp behind the landing: where it stands, how bright it is now. */
export const READ_LAMP = { value: new THREE.Vector4(0, 0, 0, 0) };
export const HALL_AIR = { x0: 85.02, x1: 94.98, z0: 76.9, z1: 103.95, y1: 6.25 };
export const FIELD_SUN = { elevation: 47, /** 0 = 47°, 1 = 24° and lower */ low: 0 };

const blank = new THREE.Data3DTexture(new Uint8Array([176, 255, 255, 255]), 1, 1, 1);
blank.needsUpdate = true;
const U = {
  flwFieldMap: { value: blank as THREE.Data3DTexture },
  flwFieldK: { value: new THREE.Vector4(0, 0, 0, 0) }, // x: on (0..1), y: front door open (0..1), z: 47° → 24° mix
  flwInSky: { value: new THREE.Color(0, 0, 0) }, // indoor fill (colour × intensity) facing up / down
  flwInGround: { value: new THREE.Color(0, 0, 0) },
  flwDay: ROOM_DAY,
  flwTint: ROOM_TINT,
  flwHall: HALL_DAY,
  flwHallTint: HALL_TINT,
  flwCrown: HALL_CROWN,
  flwFix: HALL_FIXED,
  flwBack: BACK_LAMPS,
  flwRead: READ_LAMP,
};

const f = (n: number) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
export function fieldGlsl(b: FieldBox) {
  return /* glsl */ `
#ifdef FLW_FIELD
uniform highp sampler3D flwFieldMap;
uniform vec4 flwFieldK;
uniform vec3 flwInSky, flwInGround;
vec3 flwN = vec3(0.0, 1.0, 0.0);
#ifdef FLW_DAY
uniform vec4 flwDay, flwTint;
#endif
#ifdef FLW_HALL
uniform vec4 flwHall, flwHallTint; uniform vec4 flwCrown;
float flwCandle = 0.0, flwPorch = 0.0;
#if FLW_HALL > 2
uniform vec3 flwBack; uniform vec4 flwRead; float flwGlow = 0.0;
#define FLW_AIRZ -104.0
#else
#define FLW_AIRZ ${f(-HALL_AIR.z1)}
#endif
#if FLW_HALL > 1
uniform vec4 flwFix[5]; vec3 flwLit = vec3(0.0); float flwNear = 0.0, flwIn = 0.0, flwCeil = 0.0;
#endif
#endif
vec3 flwRoom = vec3(1.0), flwLime = vec3(1.0); float flwLimeK = 0.5, flwSunIn = 1.0, flwAo = 1.0, flwPt = 1.0, flwSkyW = 1.0, flwSun = 1.0;
// x: near occlusion, y: sky weight, z: sun visibility
vec3 flwFieldAt(vec3 p) {
#ifdef FLW_HALL
  // the wall between entrance and hall is thinner than a voxel: beside the glass passage each side keeps to its own voxels, or the corner shows a sliver of the other room
  if (abs(-p.z - 84.0) < 0.125 && p.x > 85.0 && p.x < 95.0 && abs(p.x - 90.0) > 1.8 && p.y > 0.1 && p.y < 3.2) p.z = -84.0 + (p.z > -84.0 ? 0.125 : -0.125);
#endif
  vec3 q = vec3(p.x - ${f(b.x0)}, -p.z - ${f(b.z0)}, p.y - ${f(b.y0)});
  const vec3 S = vec3(${f(b.nx * b.dx)}, ${f(b.nz * b.dz)}, ${f(+(b.ny * b.dy).toFixed(3))});
  vec2 e = min(q.xy, S.xy - q.xy);
  float w = flwFieldK.x * smoothstep(0.0, ${f(EDGE)}, min(e.x, e.y)) * step(0.0, q.z) * (1.0 - smoothstep(S.z, S.z + 2.0, q.z));
  if (w <= 0.0) return vec3(1.0);
  vec4 t = textureLod(flwFieldMap, q / S, 0.0);
  float sun = mix(t.b, t.a, flwFieldK.z), sky = t.g;
#ifdef FLW_FOYER
  float foyer = step(${f(FOYER.x0)}, p.x) * step(p.x, ${f(FOYER.x1)}) * step(${f(FOYER.z0)}, -p.z) * step(-p.z, ${f(FOYER.z1)}) * step(p.y, ${f(FOYER.y1)});
  float door = mix(1.0, flwFieldK.y, foyer);
  sun *= door; sky *= door;
#endif
#ifdef FLW_HALL
  // the hall's own voxels: no sun of its own, but daylight twice, with the front door open and shut, and what twelve candles see
  float hl = step(85.0, p.x) * step(p.x, 95.0) * smoothstep(83.95, 84.05, -p.z) * step(-p.z, 104.0) * step(p.y, 6.3); sky = mix(sky, mix(t.b, t.g, flwFieldK.y), hl); sun *= 1.0 - hl; flwCandle = t.a * hl * w;
#if FLW_HALL > 2
  // back hall and landing: the front door is far away and the crown out of sight below, so one channel there holds what their own lamps leave in the air
  { float bk = step(98.0, -p.z) * step(p.y, 3.2), up = step(97.0, -p.z) * step(3.2, p.y); hl = step(85.0, p.x) * step(p.x, 95.0) * step(-p.z, 104.09) * step(p.y, 6.4);
    flwGlow = hl * w * (bk * t.a * t.a * flwBack.x + up * t.b * t.b * flwBack.y); sky = mix(sky, t.g, hl * max(bk, up)); flwCandle *= 1.0 - bk; sun *= 1.0 - hl; }
#endif
#endif
  return mix(vec3(1.0), vec3(clamp(t.r * 1.45, 0.0, 1.0), sky, sun), w);
}
void flwFieldInit(vec3 p) {
  vec3 flwC = cross(dFdx(p), dFdy(p)); float flwC2 = dot(flwC, flwC); // geometric normal: sample in front of the surface, never inside the wall
  if (flwC2 > 1e-24) flwN = flwC * inversesqrt(flwC2); // seen exactly from the side it has none: 0 / 0 spoiled a pixel, and through the room's mirror picture a whole patch
  vec3 l = flwFieldAt(p + flwN * 0.2);
  flwAo = 0.24 + 0.76 * pow(l.x, 1.3); flwSkyW = l.y; flwSun = l.z;
  flwPt = mix(1.0, flwAo, 0.8);
#ifdef FLW_DAY
  { vec3 a = step(vec3(72.3, 0.0, -94.05), p) * step(p, vec3(85.02, 3.3, -80.3)); float r = a.x * a.y * a.z;
    float d = flwTint.w; // daylight is cooler than what a house at night is lit by, the last hour of it warmer
    flwRoom = mix(vec3(1.0), flwDay.x * mix(1.0, flwDay.y + flwDay.z * flwSkyW, d) * mix(vec3(1.0), flwTint.rgb, d), r); flwSunIn = 1.0 - 0.7 * d * r; flwLime = mix(vec3(1.0), mix(vec3(1.0), flwTint.rgb, 0.4) * vec3(0.98, 1.06, 1.26), d * r); flwPt *= mix(1.0, flwDay.w, r); }
#endif
#ifdef FLW_HALL
  { vec3 a = step(vec3(${f(HALL_AIR.x0)}, 0.0, FLW_AIRZ), p) * step(p, vec3(${f(HALL_AIR.x1)}, ${f(HALL_AIR.y1)}, ${f(-HALL_AIR.z0)})); float r = a.x * a.y * a.z, d = flwHallTint.w;
    flwRoom = mix(flwRoom, flwHall.x * mix(1.0, (flwHall.y + flwHall.z * flwSkyW) * (1.0 + 0.3 * flwN.z), d) * mix(vec3(1.0), flwHallTint.rgb, d), r); flwLime = mix(flwLime, mix(vec3(1.0), mix(vec3(1.0), flwHallTint.rgb, 0.5) * vec3(1.22, 1.37, 2.0), d), r); flwPt *= mix(1.0, flwHall.w, r); flwLimeK = mix(0.5, 1.0, r);
    
#if FLW_HALL > 1
    flwIn = r; flwCandle = mix(flwCandle, max(flwCandle, 0.8 * r * flwFieldK.x * step(p.z, -84.0)), smoothstep(5.6, 5.8, p.y)); // between the joists the baked boxes are coarser than the wood
    vec3 q = vec3(90.0, flwFix[4].x, -90.0) - p; float q2 = dot(q, q); flwNear = r * smoothstep(1.55, 1.1, sqrt(q2)); flwCandle *= min(1.0 / (1.6 + 1.2 * q2), 0.15);
    flwCeil = d * r;
    if (r > 0.0) { // the four lamps at once, one per channel: a soft source behind a shade, most of it up and down, on its own side of the glass and under its own floor
      vec4 lx = flwFix[0] - p.x, ly = flwFix[1] - p.y, lz = flwFix[2] - p.z, d2 = lx * lx + ly * ly + lz * lz, far = clamp(1.0 - d2 * d2 / 1800.0, 0.0, 1.0), q1 = inversesqrt(d2 + 0.03);
      vec4 keep = step(0.0, (p.z + 84.0) * (flwFix[2] + 84.0)) * mix(vec4(1.0), vec4(1.0 - smoothstep(3.0, 3.3, p.y)), step(flwFix[0], vec4(87.0)));
      flwLit = vec3(1.0, 0.6, 0.27) * dot(flwFix[3] * keep * far * far * clamp((flwN.x * lx + flwN.y * ly + flwN.z * lz) * q1 * 0.85 + 0.15, 0.0, 1.0), mix(vec4(0.62), vec4(1.5), smoothstep(0.35, 0.9, abs(ly * q1))) / (0.1 + d2)); }
    flwLit *= flwPt;
#else
    vec3 q = vec3(90.0, 4.72, -90.0) - p; flwCandle *= min(1.0 / (4.0 + dot(q, q)), 0.09);
#endif

#if FLW_HALL > 2
    { // the window seat behind the landing: by day bright under the window and calm away from it, in the evening the lamp behind the chair
      vec3 b = step(vec3(90.05, 3.3, -109.75), p) * step(p, vec3(95.02, 6.4, -104.09)); float n = b.x * b.y * b.z; vec3 l = flwRead.xyz - p; float d2 = dot(l, l);
      flwRoom *= mix(vec3(1.0), (0.74 + 1.0 * flwSkyW) * flwHallTint.rgb, n * d); flwLime = mix(flwLime, mix(vec3(1.0), flwHallTint.rgb, 0.5) * vec3(1.1, 1.2, 1.6), n * d); flwLit += vec3(1.0, 0.66, 0.34) * n * flwRead.w * flwPt * clamp(dot(flwN, l) * inversesqrt(d2 + 0.03) * 0.8 + 0.2, 0.0, 1.0) * mix(0.6, 1.35, smoothstep(0.35, 0.9, abs(l.y) * inversesqrt(d2 + 0.03))) / (0.35 + d2);
      // daylight from one side: the glass wall below, the window of the seat, and the opening in front of it for the landing
      float low = step(p.y, 3.2) * step(98.0, -p.z) * r, up = step(3.2, p.y) * step(97.0, -p.z) * r * (1.0 - n);
      vec3 g = low > 0.0 ? vec3(90.0, 1.35, -104.15) : n > 0.0 ? vec3(92.5, 4.75, -109.75) : vec3(92.7, 4.6, -104.15); g -= p; float g2 = dot(g, g), gi = inversesqrt(g2 + 0.05);
      flwLit += flwHallTint.rgb * vec3(0.94, 1.0, 1.05) * flwBack.z * (low + 0.55 * n + 0.6 * up) * mix(flwPt, 1.0, 0.3) * max(-g.z * gi, 0.0) * clamp(dot(flwN, g) * gi * 0.82 + 0.18, 0.0, 1.0) / (1.6 + g2); }
#endif
    q = vec3(90.0, 2.56, -81.2) - p; flwPorch = r * smoothstep(-84.05, -83.95, p.z) * step(p.y, 3.3) / (1.6 + dot(q, q)); }
#endif
#ifdef USE_SHADOWMAP
  flwSun = smoothstep(0.0, 0.3, flwSun); // the shadow map owns the crisp edge; the field only closes leaks
#endif
  flwSun *= 1.0 + 2.2 * (1.0 - flwSkyW); // an eye used to the room sees a sun patch far brighter; exactly 1 outdoors
#ifdef FLW_DAY
  flwSun *= flwSunIn; // this room draws its own, sharp ones (studio/daymap.ts)
#endif
}
#endif
`;
}

let installed = false;
/** Extend the shared shader chunks once (same mechanism as surfaces.ts). Materials opt in with the FLW_FIELD define. */
function installChunks(box: FieldBox) {
  if (installed) return;
  installed = true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  const patch = (chunk: string, find: string, add: string) => {
    if (!C[chunk].includes(find)) throw new Error(`light field: three.js chunk ${chunk} changed (${find})`);
    C[chunk] = C[chunk].replace(find, `${find}\n${add}`);
  };
  const on = (code: string) => `\n#ifdef FLW_FIELD\n${code}\n#endif\n`;
  C.lights_pars_begin = fieldGlsl(box) + C.lights_pars_begin;
  C.normal_fragment_maps += on('flwFieldInit(vFlwP);');
  patch('lights_fragment_begin', 'getPointLightInfo( pointLight, geometryPosition, directLight );', on(`directLight.color *= flwPt;
#if defined(FLW_HALL) && FLW_HALL > 1
{ vec3 flwAt = transpose(mat3(viewMatrix)) * pointLight.position + cameraPosition; vec3 flwB = step(vec3(${f(HALL_AIR.x0)}, 0.0, FLW_AIRZ), flwAt) * step(flwAt, vec3(${f(HALL_AIR.x1)}, ${f(HALL_AIR.y1)}, ${f(-HALL_AIR.z0)})); directLight.color *= mix(1.0, flwB.x * flwB.y * flwB.z, flwIn); } // a lamp in the next room does not shine through its wall
#endif`));
  patch('lights_fragment_begin', 'getDirectionalLightInfo( directionalLight, directLight );', on('directLight.color *= flwSun;'));
  patch('lights_fragment_begin', 'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );',
    on(`float flwUp = 0.5 * dot(geometryNormal, hemisphereLights[ i ].direction) + 0.5;
// a ceiling near an open door sees the lit floor below it, not the dark soil outside: it leaves the indoor light last
irradiance = flwAo * flwRoom * mix(flwLime, vec3(1.0), smoothstep(0.0, flwLimeK, flwUp)) * mix(mix(flwInGround, flwInSky, flwUp), irradiance, mix(flwSkyW * flwSkyW * flwSkyW * flwSkyW, flwSkyW, flwUp));
#ifdef FLW_HALL
#if FLW_HALL > 1
irradiance *= mix(vec3(1.0), vec3(1.04, 1.12, 1.32), flwCeil * (1.0 - smoothstep(0.05, 0.4, flwUp))); // lime between dark beams stays white by day
irradiance += flwCrown.rgb * flwCandle * mix(1.0, flwAo, 0.6) * mix(clamp(dot(geometryNormal, normalize((viewMatrix * vec4(90.0, flwFix[4].x, -90.0, 1.0)).xyz + vViewPosition)) * 0.62 + 0.38, 0.0, 1.0), 0.5 + 0.3 * dot(geometryNormal, hemisphereLights[ i ].direction), flwNear); // the crown itself: lit by its own twelve candles, from all round and a little from above
irradiance += flwLit;
#if FLW_HALL > 2
irradiance += vec3(1.0, 0.74, 0.44) * flwGlow * mix(1.0, flwAo, 0.7);
#endif
#else
irradiance += flwCrown.rgb * flwCandle * mix(1.0, flwAo, 0.6) * clamp(dot(geometryNormal, normalize((viewMatrix * vec4(90.0, 4.72, -90.0, 1.0)).xyz + vViewPosition)) * 0.8 + 0.2, 0.0, 1.0);
#endif
irradiance += vec3(1.0, 0.78, 0.5) * flwCrown.w * flwPorch * mix(1.0, flwAo, 0.6) * clamp(dot(geometryNormal, normalize((viewMatrix * vec4(90.0, 2.56, -81.2, 1.0)).xyz + vViewPosition)) * 0.75 + 0.25, 0.0, 1.0);
#endif`));
}

let undo: (() => void)[] = [];
const foyerBox = new THREE.Box3(new THREE.Vector3(FOYER.x0, -1, -FOYER.z1), new THREE.Vector3(FOYER.x1, FOYER.y1, -FOYER.z0));
/** Give a lit material the field (once). Keeps earlier shader hooks. */
function attach(m: THREE.Material, foyer: boolean) {
  const mm = m as THREE.Material & { defines?: Record<string, unknown> };
  if (mm.defines?.FLW_FIELD) return;
  const old = mm.defines, before = m.onBeforeCompile, beforeKey = m.customProgramCacheKey, key = beforeKey.call(m);
  mm.defines = { ...(mm.defines ?? {}), FLW_FIELD: 1, ...(foyer ? { FLW_FOYER: 1 } : {}), ...(LEAN.pos ? { FLW_LEANPOS: 1 } : {}), ...(STUDY.day ? { FLW_DAY: 1 } : {}), ...(STUDY.hall ? { FLW_HALL: STUDY.hall.back?.tiled ? 3 : STUDY.hall.fixed ? 2 : 1 } : {}) };
  // some materials outlive the world: hand them back as they were, so a rebuilt world decides for itself
  undo.push(() => { mm.defines = old; m.onBeforeCompile = before; m.customProgramCacheKey = beforeKey; m.needsUpdate = true; });
  m.onBeforeCompile = (sh, r) => { before.call(m, sh, r); Object.assign(sh.uniforms, U); };
  m.customProgramCacheKey = () => `${key}|field`;
  m.needsUpdate = true;
}

const tmpBox = new THREE.Box3(), region = new THREE.Box3();
let active: FieldBox | null = null;
let fade = 0, loaded = false;

export function activeField() { return active; }

/** 1 where the field replaces env.ts's camera-based indoor dimming, 0 elsewhere (or while it is not available). */
export function fieldAuthority(x: number, y: number, z: number): number {
  const b = active; // plan coordinates
  if (!b || !loaded) return 0;
  const e = Math.min(x - b.x0, b.x0 + b.nx * b.dx - x, z - b.z0, b.z0 + b.nz * b.dz - z);
  return y < b.y0 ? 0 : fade * THREE.MathUtils.smoothstep(e, 0, EDGE);
}

/** Hand the environment's indoor fill and the sun elevation to the shader. Called by env.ts every frame. */
export function setFieldLight(inSky: THREE.Color, inGround: THREE.Color, elevation: number) {
  U.flwInSky.value.copy(inSky); U.flwInGround.value.copy(inGround);
  FIELD_SUN.elevation = elevation; FIELD_SUN.low = 1 - THREE.MathUtils.clamp((elevation - 24) / (47 - 24), 0, 1);
  U.flwFieldK.value.z = 1 - THREE.MathUtils.clamp((elevation - 24) / (47 - 24), 0, 1);
}

export async function unpackField(buf: ArrayBuffer, b: FieldBox): Promise<Uint8Array> {
  const raw = new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return decodeField(raw, b);
}
/** Channel-planar, delta-coded along x, 6 bits per value → interleaved RGBA8. */
export function decodeField(raw: Uint8Array, b: FieldBox): Uint8Array {
  const n = b.nx * b.ny * b.nz;
  if (raw.length !== n * 4) throw new Error(`light field: ${raw.length} bytes, expected ${n * 4}`);
  const out = new Uint8Array(n * 4);
  for (let c = 0, o = 0; c < 4; c++) for (let i = 0, v = 0; i < n; i++, o++) {
    v = i % b.nx ? (v + raw[o]) & 255 : raw[o];
    out[i * 4 + c] = (v * 255 / 63) | 0;
  }
  return out;
}

/** Bind the field to every lit, opaque material that is used inside its box; load the data; follow the front door. */
export function installLightField(w: World, doorOpen: () => number) {
  if (!VE.field) return;
  const id: FieldId = 'manor', b: FieldBox = LIGHTFIELDS[id];
  installChunks(b);
  region.min.set(b.x0, b.y0, -(b.z0 + b.nz * b.dz)); region.max.set(b.x0 + b.nx * b.dx, b.y0 + b.ny * b.dy + 2, -b.z0);
  w.scene.updateMatrixWorld(true);
  const inFoyer = new Set<THREE.Material>(), all = new Set<THREE.Material>();
  w.scene.traverse((o) => {
    const m = o as THREE.Mesh & { isBatchedMesh?: boolean };
    if (!m.isMesh) return;
    let foyer = true;
    if (!m.isBatchedMesh && !(m as unknown as THREE.InstancedMesh).isInstancedMesh) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      if (!tmpBox.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld).intersectsBox(region)) return;
      foyer = !LEAN.foyer || tmpBox.intersectsBox(foyerBox);
    }
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      const lit = mat as THREE.Material & { isMeshLambertMaterial?: boolean; isMeshPhongMaterial?: boolean };
      if ((lit.isMeshLambertMaterial || lit.isMeshPhongMaterial) && !mat.transparent && mat.visible) { all.add(mat); if (foyer && mat.userData.surface !== 'tree') inFoyer.add(mat); }
    }
  });
  for (const m of all) attach(m, inFoyer.has(m));
  active = b; loaded = false; fade = 0; U.flwFieldK.value.set(0, doorOpen(), 0, 0);
  const tex = w.texture(new THREE.Data3DTexture(null, b.nx, b.nz, b.ny));
  tex.format = THREE.RGBAFormat; tex.type = THREE.UnsignedByteType; tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = tex.wrapR = THREE.ClampToEdgeWrapping; tex.unpackAlignment = 1; tex.generateMipmaps = false;
  let gone = false;
  w.scene.userData.lightField = 'loading'; // readable by tests and capture scripts
  fetch(FILES[id]()).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.arrayBuffer(); }).then((a) => unpackField(a, b)).then(async (data) => { await STUDY.hall?.field(data, b); return data; }).then((data) => {
    if (gone) return;
    tex.image.data = data as unknown as typeof tex.image.data; tex.needsUpdate = true;
    U.flwFieldMap.value = tex; loaded = true; w.scene.userData.lightField = 'ready';
  }).catch((e) => console.warn('light field not available, previous lighting stays:', e)); // identity shader: the game plays on
  w.onUpdate((dt) => {
    if (loaded && fade < 1) fade = Math.min(1, fade + dt * 1.5);
    U.flwFieldK.value.x = fade;
    U.flwFieldK.value.y += (doorOpen() - U.flwFieldK.value.y) * Math.min(1, dt * 3); // light follows the leaf
  });
  const dispose = w.dispose.bind(w);
  w.dispose = () => { gone = true; loaded = false; active = null; U.flwFieldMap.value = blank; for (const u of undo) u(); undo = []; dispose(); };
}

// VIS-03C: daylight that comes from the windows, worked out beforehand. The sun of this estate only climbs and sinks, it
// never turns, so its patches on floor and walls (with the shadow of the glazing bars), the light the sky sends in and what
// floor and lime throw back can be computed once for two heights of the sun. Together with the lamps and the fire (as in
// lampmap.ts) that is one picture of 1024 × 1024 with four channels and one see-through layer: one draw call, one texture read.
//   R lamps   G fire   B daylight with the sun at 47°   A the same at 24°      0.5 = leave what is there as it is
// What the layer cannot reach (furniture, posts) gets its share from the light field: `flwDay` in world/lightField.ts.
import * as THREE from 'three';
import type { World, GameApi } from '../interactions/world';
import { CEIL, GF } from '../world/layout';
import { FIELD_SUN, ROOM_DAY, ROOM_TINT } from '../world/lightField';
import { LAMPS } from './living';
import { tree } from './lampmap';
import { FIRE_UNIFORMS } from '../world/fire';
import { FRAME } from './heerd';
import { BEDSTEE } from './heerdParts';
import { NOOK } from './heerdPlusParts';
import { BEAMS } from './heerdPlus';
import { CHOICE, type Room } from './variants';

const X0 = 72.425, X1 = 84.915, Z0 = 80.425, Z1 = 93.915, H = CEIL - GF, N = 1024, CELL = 0.025;
interface Side { o: number[]; u: number[]; v: number[]; at: [number, number]; n: number[]; alb: number; holes?: [number, number, number, number][] }
const made: Partial<Record<Room, Side[]>> = {};
/** The same three strips of ceiling in both versions: in E the outer two slope down over the aisles, in E+ all are flat. */
const plan = () => (CHOICE.living === 'E+' ? { rows: BEAMS.z, up: H - 0.012, lo: H - 0.012, wall: NOOK } : { rows: FRAME.rows, up: H - 0.1, lo: FRAME.wall, wall: BEDSTEE });
/** Plan space: x, height, z north. */
export function sides(): Side[] {
  const P = plan(), BEDSTEE = P.wall, had = made[CHOICE.living]; if (had) return had; const W = X1 - X0, D = Z1 - Z0, win = (a: number): [number, number, number, number] => [a - 0.56, 0.9, a + 0.56, 2.5], [RS, RN] = P.rows, up = P.up, lo = P.lo, q = 0.014, bz = Z1 - BEDSTEE.d;
  const slope = (z0: number, z1: number, at: [number, number]): Side => { const dz = z1 - z0, dy = lo - up, l = Math.hypot(dz, dy), n = [0, -Math.abs(dz) / l, Math.sign(dz) * dy / l]; return { o: [X0, GF + up + n[1] * q, z0 + n[2] * q], u: [W, 0, 0], v: [0, dy, dz], at, n, alb: 0.72 }; };
  return (made[CHOICE.living] = [
    { o: [X0, GF + 0.032, Z0], u: [W, 0, 0], v: [0, 0, D], at: [0, 0], n: [0, 1, 0], alb: 0.26 },
    { o: [X0, CEIL - 0.022, RS], u: [W, 0, 0], v: [0, 0, RN - RS], at: [512, 0], n: [0, -1, 0], alb: 0.5 },
    slope(RS, Z0, [512, 240]), slope(RN, Z1, [512, 380]),
    { o: [X0 + 0.022, GF, Z0], u: [0, 0, D], v: [0, H, 0], at: [0, 545], n: [1, 0, 0], alb: 0.74, holes: [win(83 - Z0), win(90.5 - Z0)] },
    { o: [X1 - 0.022, GF, Z0], u: [0, 0, D], v: [0, H, 0], at: [0, 670], n: [-1, 0, 0], alb: 0.74, holes: [[86.9 - Z0, 0, 90.1 - Z0, 2.62]] },
    { o: [X0, GF, Z0 + 0.022], u: [W, 0, 0], v: [0, H, 0], at: [0, 795], n: [0, 0, 1], alb: 0.74, holes: [75.5, 79, 82.5].map((x) => win(x - X0)) },
    { o: [X0, GF, Z1 - 0.022], u: [W, 0, 0], v: [0, H, 0], at: [512, 556], n: [0, 0, -1], alb: 0.74, holes: [[78.09 - X0, 0, 79.91 - X0, 2.3]] },
    { o: [X0, GF, bz - 0.026], u: [BEDSTEE.w, 0, 0], v: [0, 2.7, 0], at: [560, 690], n: [0, 0, -1], alb: 0.25, holes: [[BEDSTEE.w / 2 - BEDSTEE.a1, BEDSTEE.y0, BEDSTEE.w / 2 - BEDSTEE.a0, 2.1]] },
  ]);
}
const len = (a: number[]) => Math.hypot(a[0], a[1], a[2]), size = (s: Side): [number, number] => [Math.round(len(s.u) / CELL), Math.round(len(s.v) / CELL)];

// ------------------------------------------------------------------------------------------------------ in the game
const IMG: Partial<Record<Room, Uint8Array>> = {}, sheet = (v: Room) => (v === 'E+' ? new URL('./day-EP.webp', import.meta.url) : new URL('./day-E.webp', import.meta.url)).href;
/** Four grey pictures on one sheet → four channels of one texture. */
export async function loadDay(v: Room = 'E') { if (IMG[v]) return; const r = await fetch(sheet(v)); if (!r.ok) return; try { const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), x = new OffscreenCanvas(2 * N, 2 * N).getContext('2d', { willReadFrequently: true })!; x.drawImage(b, 0, 0); b.close(); const out = new Uint8Array(N * N * 4); for (let k = 0; k < 4; k++) { const d = x.getImageData((k & 1) * N, (k >> 1) * N, N, N).data; for (let i = 0; i < N * N; i++) out[i * 4 + k] = d[i * 4]; } IMG[v] = out; } catch { /* the room does without */ } }
/** k: how much of the light in the room is daylight (0 at night … 1). */
export const dayLight: { k: number; install: ((w: World, g: GameApi, chunk: string) => void) | null; gain: number } = { k: 0, install, gain: 1 };
const ss = THREE.MathUtils.smoothstep;
function install(w: World, g: GameApi, chunk: string) {
  const uni = { map: { value: null as THREE.Texture | null }, on: { value: new THREE.Vector2() }, gold: { value: 0 }, sun: { value: new THREE.Vector2() }, uTime: FIRE_UNIFORMS.uTime, uMotion: FIRE_UNIFORMS.uMotion }, beam = { ray: { value: new THREE.Vector3() }, how: { value: new THREE.Vector4() } }; let a = 1, b = 1;
  const fresh = () => { const el = FIELD_SUN.elevation, day = ss(el, -3, 18), gold = FIELD_SUN.low * ss(el, 2, 16), blue = ss(el, -10.5, -4) * (1 - day), L = CHOICE.living === 'E+' ? ROOM_LOOK_PLUS : ROOM_LOOK; uni.gold.value = gold; dayLight.k = day; uni.sun.value.set(day * (1 - FIELD_SUN.low), day * FIELD_SUN.low); { const r = THREE.MathUtils.degToRad(Math.max(el, 6)), z = THREE.MathUtils.degToRad(245), low = FIELD_SUN.low, up = ss(el, 1, 12); beam.ray.value.set(-Math.sin(z) / Math.tan(r), -1, Math.cos(z) / Math.tan(r)); beam.how.value.set(1.0, 0.93 - 0.17 * low, 0.8 - 0.36 * low, up * (0.05 + 0.06 * low)); }
    uni.on.value.set(a * (1 - 0.82 * day), b * (1 - 0.84 * day)); // by day a lamp hardly shows, and a fire only just
    const warm = (1 - day) * (1 - blue), sum = Math.max(day + 0.62 * blue + 0.6 * warm, 1e-3), c = [0, 1, 2].map((i) => (day * (L.cool[i] + (L.gold[i] - L.cool[i]) * gold) + 0.62 * blue * L.blue[i] + 0.6 * warm * L.lamp[i]) / sum); ROOM_TINT.value.set(c[0], c[1], c[2], Math.min(1, sum));
    ROOM_DAY.value.set(L.night + (L.ambient - L.night) * day - 0.3 * gold - 0.28 * blue, L.floor - 0.2 * blue - 0.12 * gold + 0.1 * warm, L.window * (1 + 0.25 * gold) * day + 1.5 * blue, 1 - L.lampsAway * day); };
  w.onSync(() => { a = g.state.lit['lamp.livingFloor'] ?? true ? 1 : 0; b = g.state.lit['fire.living'] ?? true ? 1 : 0; }); w.onUpdate(fresh); fresh();
  const undo = w.dispose.bind(w); w.dispose = () => { ROOM_DAY.value.set(1, 1, 0, 1); ROOM_TINT.value.set(1, 1, 1, 0); undo(); };
  const IMG_ = IMG[CHOICE.living]; if (!IMG_) return;
  const t = w.texture(new THREE.DataTexture(IMG_, N, N)); t.colorSpace = THREE.NoColorSpace; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; uni.map.value = t;
  const pos: number[] = [], uv: number[] = [], ix: number[] = []; for (const s of sides()) { const q = pos.length / 3, [m, n] = size(s); for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(s.o[0] + s.u[0] * i + s.v[0] * j, s.o[1] + s.u[1] * i + s.v[1] * j, -(s.o[2] + s.u[2] * i + s.v[2] * j)); uv.push((s.at[0] + 0.5 + i * (m - 1)) / N, (s.at[1] + 0.5 + j * (n - 1)) / N); } ix.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix);
  const m = w.material(new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D map; uniform vec2 on, sun; uniform float uTime, uMotion, gold; varying vec2 vU; void main(){ vec4 t=texture2D(map,vU)*2.0;
  float a=mix(1.0,1.0+(t.r-1.0)*(t.r>1.0?2.0:1.15),on.x), b=mix(1.0,1.0+(t.g-1.0)*(t.g>1.0?2.0:1.0),on.y), d=1.0+(t.b-1.0)*sun.x+(t.a-1.0)*sun.y*(t.a>1.0?1.25:1.1);
  float q=uTime*uMotion, f=sin(q*7.3)*0.5+sin(q*11.9+1.3)*0.3+sin(q*3.1+0.4)*0.6; b=1.0+(b-1.0)*(1.0+0.055*f*uMotion); // the wall answers the flame
  float leaf=sin(vU.x*410.0+q*0.9)*sin(vU.y*370.0-q*0.7)+0.6*sin(vU.x*190.0-vU.y*230.0+q*0.43); d*=1.0-smoothstep(1.55,1.9,d)*0.09*(1.0+leaf)*0.8; // and the sun comes past the trees
  vec3 k=a<1.0?vec3(a):pow(vec3(a),vec3(1.12,1.0,0.8)); k*=b<1.0?vec3(b):pow(vec3(b),vec3(1.2,0.95,0.7));
  k*=(d<1.0?pow(vec3(d),vec3(1.04,1.0,0.94)):pow(vec3(d),mix(vec3(0.98,1.0,1.06),vec3(1.12,1.0,0.66),gold))); gl_FragColor=vec4(k*0.5,1.0); }` }));
  const mesh = new THREE.Mesh(geo, m); mesh.userData.chunk = chunk; mesh.userData.static = true; mesh.userData.noCull = true; mesh.userData.lampmap = true; mesh.renderOrder = 1; mesh.castShadow = false; w.scene.add(mesh);
  // light in the air: per window five upright sheets, slid along the rays by the vertex shader; one draw call, gone without sun
  const bp: number[] = [], bt: number[] = [], bi: number[] = []; for (const [ax, at] of [[0, 83], [0, 90.5], [2, 75.5], [2, 79], [2, 82.5]] as const) for (let i = 0; i < 5; i++) { const o = bp.length / 3, u = at + (i - 2) * 0.205, L = [ax ? u : X0 + 0.02, ax ? Z0 + 0.02 : u]; for (const h of [0.95, 2.4]) for (const t of [0, 1]) { bp.push(L[0], GF + h, -L[1]); bt.push(t, (h - 0.95) / 1.45); } bi.push(o, o + 1, o + 3, o, o + 3, o + 2); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bt, 2)); bg.setIndex(bi);
  const bm = w.material(new THREE.ShaderMaterial({ uniforms: { ...beam, uTime: FIRE_UNIFORMS.uTime, uMotion: FIRE_UNIFORMS.uMotion }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `uniform vec3 ray; varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vP=position+ray*(position.y-${GF.toFixed(2)})*uv.x; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0); }`,
    fragmentShader: `uniform vec4 how; uniform float uTime, uMotion; varying vec2 vU; varying vec3 vP; void main(){ float q=uTime*uMotion*0.05; float n=0.75+0.25*sin(vP.x*5.0+vP.y*3.0+q*9.0)*sin(vP.z*4.0-vP.y*6.0-q*7.0);
  float a=how.w*(1.0-vU.x)*(1.0-0.5*vU.x)*smoothstep(0.0,0.12,vU.y)*smoothstep(1.0,0.86,vU.y)*n; gl_FragColor=vec4(how.rgb*a,1.0); }` }));
  const air = new THREE.Mesh(bg, bm); air.frustumCulled = false; air.userData.chunk = chunk; air.userData.static = true; air.userData.noCull = true; air.userData.lampmap = true; air.renderOrder = 3; air.castShadow = false; w.scene.add(air); w.onUpdate(() => { bm.visible = beam.how.value.w > 0.001; });
}
/** The look by day: room light as a whole, how dark it is far from a window, how much it gains near one, how far lamps step back. */
export const ROOM_LOOK = { night: 0.9, ambient: 1.45, floor: 0.9, window: 1.2, lampsAway: 0.76, /** colour of the light from outside: at noon, in the last sun, just after it, and by lamplight */ cool: [0.93, 1.0, 1.19], gold: [1.08, 1.0, 0.9], blue: [0.72, 0.94, 1.42], lamp: [1.22, 1.0, 0.72] };
/** E+: the same day; a warmer evening, and less light where no lamp stands. */
export const ROOM_LOOK_PLUS = { ...ROOM_LOOK, lamp: [1.28, 1.0, 0.68] };

// ------------------------------------------------------------------------------------------------------ made beforehand
export function bakeDay(scene: THREE.Scene): Uint8Array {
  const S = sides(), list: number[] = [], v = new THREE.Vector3(); scene.updateMatrixWorld(true);
  scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.userData.chunk !== 'mLiv' || m.userData.lampmap || (m.material as THREE.Material).transparent || (m.userData.noCull && !m.userData.detail)) return; const g = m.geometry, P = g.attributes.position, n = g.index ? g.index.count : P.count; for (let i = 0; i < n; i += 3) { const q: number[] = []; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(P, g.index ? g.index.getX(i + k) : i + k).applyMatrix4(m.matrixWorld); q.push(v.x, v.y, -v.z); } if (Math.max(q[1], q[4], q[7]) < GF + 0.034 || Math.min(q[1], q[4], q[7]) > GF + 2.56) continue; if (Math.max(q[2], q[5], q[8]) < Z0 + 0.024 || Math.max(q[0], q[3], q[6]) < X0 + 0.024) continue; list.push(...q); } });
  const hit = tree(Float32Array.from(list)), out = new Uint8Array(4 * N * N).fill(128), G = 2.399963;
  /** One value for every place on a side, on a grid `step` cells wide. */
  const grid = (s: Side, step: number, f: (x: number, y: number, z: number, mu: number, mv: number) => number) => { const [a, b] = size(s), m = Math.ceil(a / step), n = Math.ceil(b / step), d = new Float32Array(m * n), lu = len(s.u), lv = len(s.v); for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const p = Math.min(1, (i + 0.5) * step / a), q = Math.min(1, (j + 0.5) * step / b); d[j * m + i] = f(s.o[0] + s.u[0] * p + s.v[0] * q, s.o[1] + s.u[1] * p + s.v[1] * q, s.o[2] + s.u[2] * p + s.v[2] * q, p * lu, q * lv); } return { m, n, step, d, see: (i: number, j: number) => { const x = Math.min(m - 1, Math.max(0, (i + 0.5) / step - 0.5)), y = Math.min(n - 1, Math.max(0, (j + 0.5) / step - 0.5)), x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(m - 1, x0 + 1), y1 = Math.min(n - 1, y0 + 1), fx = x - x0, fy = y - y0; return (d[y0 * m + x0] * (1 - fx) + d[y0 * m + x1] * fx) * (1 - fy) + (d[y1 * m + x0] * (1 - fx) + d[y1 * m + x1] * fx) * fy; } }; };
  const hole = (s: Side, mu: number, mv: number) => !!s.holes?.some(([p, q, r, t]) => mu > p && mu < r && mv > q && mv < t);
  // ---- lamps and fire, as in lampmap.ts
  const SA = 14, ball = Array.from({ length: SA }, (_, i) => { const y = 1 - 2 * (i + 0.5) / SA, q = Math.sqrt(1 - y * y); return [Math.cos(i * G) * q * 0.075, y * 0.075, Math.sin(i * G) * q * 0.075]; }), fire = Array.from({ length: SA }, (_, i) => [72.74 + 0.12 * ((i * 0.618) % 1), GF + 0.2 + 0.4 * ((i + 0.5) / SA), 86.7 + 0.8 * (((i * 0.3819 + 0.5) % 1) - 0.5)]);
  const ray = (s: Side, x: number, y: number, z: number, px: number, py: number, pz: number) => { const dx = px - x, dy = py - y, dz = pz - z, d = Math.hypot(dx, dy, dz), c = (dx * s.n[0] + dy * s.n[1] + dz * s.n[2]) / d; return c <= 0 ? null : { d, c, el: -dy / d, free: () => (hit(x + s.n[0] * 0.006, y + s.n[1] * 0.006, z + s.n[2] * 0.006, dx / d, dy / d, dz / d, d - 0.02) ? 0 : 1) }; };
  // ---- the sun through a window with one upright bar and three across, 0.17 m between bars and wall (the splay of the reveal lets in more than its depth says)
  const AZ = THREE.MathUtils.degToRad(245), bars = (u: number, h: number) => Math.abs(u) < 0.5 && h > 0.05 && h < 1.55 && Math.abs(u) > 0.018 && [0.4, 0.8, 1.2].every((y) => Math.abs(h - y) > 0.012), WALLS = [{ ax: 0, f: X0, at: [83, 90.5] }, { ax: 2, f: Z0, at: [75.5, 79, 82.5] }];
  const sunAt = (s: Side, x: number, y: number, z: number, deg: number) => { let sum = 0; const M = 6; for (let i = 0; i < M; i++) { const el = THREE.MathUtils.degToRad(deg + 0.35 * Math.cos(i * G) * Math.sqrt((i + 0.5) / M)), az = AZ + 0.007 * Math.sin(i * G) * Math.sqrt((i + 0.5) / M), d = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)], c = d[0] * s.n[0] + d[1] * s.n[1] + d[2] * s.n[2]; if (c <= 0.02) continue;
    for (const w of WALLS) { const t = (w.f - (w.ax ? z : x)) / d[w.ax]; if (t <= 0.001) continue; const t2 = t + 0.17 / Math.abs(d[w.ax]), P = (q: number) => [(w.ax ? x + d[0] * q : z + d[2] * q), y + d[1] * q - GF - 0.9], a = P(t), b = P(t2), at = w.at.find((q) => Math.abs(a[0] - q) < 0.56 && Math.abs(b[0] - q) < 0.56); if (at === undefined || a[1] < 0 || a[1] > 1.6 || !bars(b[0] - at, b[1])) continue; if (!hit(x + s.n[0] * 0.006, y + s.n[1] * 0.006, z + s.n[2] * 0.006, d[0], d[1], d[2], t)) sum += c / M; break; } } return sum; };
  // ---- the sky, and what the room throws back: 72 directions per place, remembered; three rounds
  const RAYS = 224, dirs = Array.from({ length: RAYS }, (_, i) => { const r = Math.sqrt((i + 0.5) / RAYS), a = i * G; return [Math.cos(a) * r, Math.sin(a) * r, Math.sqrt(1 - r * r)]; });
  const base = S.map((s) => { const t0 = Math.abs(s.n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], b = [s.n[1] * t0[2] - s.n[2] * t0[1], s.n[2] * t0[0] - s.n[0] * t0[2], s.n[0] * t0[1] - s.n[1] * t0[0]], l = len(b); for (let k = 0; k < 3; k++) b[k] /= l; return { b, t: [b[1] * s.n[2] - b[2] * s.n[1], b[2] * s.n[0] - b[0] * s.n[2], b[0] * s.n[1] - b[1] * s.n[0]] }; });
  const Q = 6, dims = S.map((s) => { const [a, b] = size(s); return [Math.ceil(a / Q), Math.ceil(b / Q)]; }), start: number[] = []; let total = 0; for (const [a, b] of dims) { start.push(total); total += a * b; }
  const to = new Int32Array(total * RAYS), sky = new Float32Array(total); { let id = 0; S.forEach((s, si) => { const { b, t } = base[si]; grid(s, Q, (x, y, z, mu, mv) => { const k = id++; if (hole(s, mu, mv)) { to.fill(-2, k * RAYS, (k + 1) * RAYS); return 0; } const turn = ((k * 0.754877) % 1) * 6.2832, cr = Math.cos(turn), sr = Math.sin(turn); let sum = 0; for (let i = 0; i < RAYS; i++) { const [p0, q0, r] = dirs[i], p = p0 * cr - q0 * sr, q = p0 * sr + q0 * cr, d = [b[0] * p + t[0] * q + s.n[0] * r, b[1] * p + t[1] * q + s.n[1] * r, b[2] * p + t[2] * q + s.n[2] * r]; let best = 1e9, j = -1;
    const plane = (n: number, tt: number) => { if (tt > 0.01 && tt < best) { best = tt; j = n; } }; if (d[1] < 0) plane(0, (GF - y) / d[1]); else { const tn = (GF + 2.86 - y) / d[1], hz = z + d[2] * tn, rows = plan().rows; plane(hz > rows[1] ? 3 : hz < rows[0] ? 2 : 1, tn); } if (d[0] < 0) plane(4, (X0 - x) / d[0]); else plane(5, (X1 - x) / d[0]); if (d[2] < 0) plane(6, (Z0 - z) / d[2]); else plane(7, (Z1 - z) / d[2]);
    if (hit(x + s.n[0] * 0.006, y + s.n[1] * 0.006, z + s.n[2] * 0.006, d[0], d[1], d[2], Math.max(0.01, best - 0.04))) { to[k * RAYS + i] = -1; continue; }
    const h = S[j], X = x + d[0] * best, Y = y + d[1] * best, Z = z + d[2] * best, ru = Math.abs(h.u[0]) > 0 ? X - h.o[0] : Z - h.o[2], rv = j < 4 ? Math.abs(Z - h.o[2]) * (len(h.v) / Math.abs(h.v[2])) : Y - GF; if (j > 3 && hole(h, ru, rv)) { to[k * RAYS + i] = -2; if (j === 4 || j === 6) sum += 0.82 * (d[1] > 0 ? 0.75 + 0.5 * d[1] : 0.3); else sum += 0.05; continue; }
    const [m, n] = dims[j], ci = Math.min(m - 1, Math.max(0, Math.floor(ru / CELL / Q))), cj = Math.min(n - 1, Math.max(0, Math.floor(rv / CELL / Q))); to[k * RAYS + i] = start[j] + cj * m + ci; } sky[k] = sum / RAYS; return 0; }); }); }
  const whole = [47, 24].map((deg) => { const SUN = 5.5, direct = S.map((s) => grid(s, 1, (x, y, z, mu, mv) => (hole(s, mu, mv) ? 0 : sunAt(s, x, y, z, deg)))), D = new Float32Array(total); S.forEach((s, si) => { const [m, n] = dims[si]; for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { let a = 0, c = 0; for (let q = 0; q < Q; q++) for (let p = 0; p < Q; p++) { const X = i * Q + p, Y = j * Q + q; if (X < direct[si].m && Y < direct[si].n) { a += direct[si].d[Y * direct[si].m + X]; c++; } } D[start[si] + j * m + i] = SUN * a / Math.max(1, c); } });
    const alb = new Float32Array(total); S.forEach((s, si) => alb.fill(s.alb, start[si], start[si] + dims[si][0] * dims[si][1])); let E = Float32Array.from(sky); for (let round = 0; round < 4; round++) { const next = Float32Array.from(sky); let mean = 0; for (let k = 0; k < total; k++) mean += alb[k] * (E[k] + D[k]); mean /= total; for (let k = 0; k < total; k++) { let a = 0; for (let i = 0; i < RAYS; i++) { const q = to[k * RAYS + i]; if (q >= 0) a += alb[q] * (E[q] + D[q]); else if (q === -1) a += 0.45 * mean; } next[k] += a / RAYS; } E = next; } return { direct, E, SUN }; });
  const all = Array.from(whole[0].E).sort((a, b) => a - b), ref = all[Math.floor(all.length * 0.5)];
  S.forEach((s, si) => { const [a, b] = size(s), [m] = dims[si];
    const lit = grid(s, 2, (x, y, z, mu, mv) => { if (hole(s, mu, mv)) return 1; let l = 0, flat = 0; for (const L of LAMPS) { if (Math.hypot(L.x - x, L.y - y, L.z - z) > 6.5) continue; const down = L.y > GF + 1.45 && L.z < 84; for (const [ox, oy, oz] of ball) { const r = ray(s, x, y, z, L.x + ox, L.y + oy, L.z + oz); if (!r) continue; const e = r.c / (0.25 + r.d * r.d) / SA, shade = Math.max(ss(-r.el, 0.42, 0.56), down ? 0 : ss(r.el, 0.62, 0.76), down ? 0.02 : 0.2); flat += e; if (e * SA * shade > 0.004) l += e * shade * r.free(); } } return ((1 + 1.9 * l) / (1 + 0.62 * flat)) ** 0.75; });
    const fr = grid(s, 2, (x, y, z, mu, mv) => { if (hole(s, mu, mv)) return 1; let f = 0, f0 = 0; for (const [fx, fy, fz] of fire) { const r = ray(s, x, y, z, fx, fy, fz); if (!r) continue; const e = r.c / (0.35 + r.d * r.d) / SA; f0 += e; if (e * SA > 0.004) f += e * r.free(); } return ((1 + 5 * f) / (1 + 3 * f0)) ** 0.75; });
    const gi = whole.map((w) => grid(s, Q, () => 0)).map((g, i) => { const src = whole[i].E, [gm, gn] = dims[si]; for (let y = 0; y < gn; y++) for (let x = 0; x < gm; x++) { let a = 0, c = 0; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) { const X = x + p, Y = y + q; if (X < 0 || Y < 0 || X >= gm || Y >= gn) continue; const v = src[start[si] + Y * gm + X], w = v > 0 ? 1 / (1 + p * p + q * q) : 0; a += v * w; c += w; } g.d[y * gm + x] = c ? a / c : ref; } return g; }); void m;
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const o = ((s.at[1] + j) * N + s.at[0] + i) * 4, c = (f: number) => Math.round(255 * Math.min(1, 0.5 * f)); out[o] = c(lit.see(i, j)); out[o + 1] = c(fr.see(i, j)); for (const k of [0, 1]) { const g = gi[k].see(i, j) / ref, d = whole[k].direct[si].d[j * a + i] * whole[k].SUN / ref; out[o + 2 + k] = c((g < 1 ? (0.4 + 0.6 * g) ** 0.6 : 1 + 0.33 * (1 - Math.exp(-0.7 * (g - 1)))) * (1 + 0.95 * Math.min(1, d / 5))); } } });
  return out;
}

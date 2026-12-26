// VIS-02F, "B+": the light of the table lamps and the fire on floor, ceiling and walls, with the soft shadows of the furniture,
// worked out once (scripts/assets/pack.mjs … lamps) and laid over the room as one see-through layer. It multiplies what is
// there: 0.5 = leave it, darker = in the furniture's shadow, lighter = in the lamp's cone. Two pictures side by side: lamps
// and fire; each follows its own switch in the game. One draw call, two texture reads, no shadow map.
import * as THREE from 'three';
import type { World, GameApi } from '../interactions/world';
import { CEIL, GF, LIVING_PLASTER_UNDERSIDE } from '../world/layout';
import { LAMPS } from './living';

const X0 = 72.42, X1 = 84.92, Z0 = 80.42, Z1 = 93.92, H = CEIL - GF, N = 512, CELL = 0.05, OFF = 0.076;
/** Where the layer lies: origin and two edges in plan space (x, y up, z north), its place in the picture, its normal. */
interface Side { o: [number, number, number]; u: [number, number, number]; v: [number, number, number]; at: [number, number]; n: [number, number, number]; holes?: [number, number, number, number][] }
const W = X1 - X0, D = Z1 - Z0, win = (a: number): [number, number, number, number] => [a - 0.56, 0.9, a + 0.56, 2.5];
export const SIDES: Side[] = [
  { o: [X0, GF + 0.032, Z0], u: [W, 0, 0], v: [0, 0, D], at: [0, 0], n: [0, 1, 0] },
  { o: [X0, LIVING_PLASTER_UNDERSIDE - 0.004, Z0], u: [W, 0, 0], v: [0, 0, D], at: [256, 0], n: [0, -1, 0] },
  { o: [X0 + OFF, GF, Z0], u: [0, 0, D], v: [0, H, 0], at: [0, 272], n: [1, 0, 0], holes: [win(83 - Z0), win(90.5 - Z0)] },
  { o: [X1 - OFF, GF, Z0], u: [0, 0, D], v: [0, H, 0], at: [0, 332], n: [-1, 0, 0], holes: [[86.9 - Z0, 0, 90.1 - Z0, 2.75]] },
  { o: [X0, GF, Z0 + OFF], u: [W, 0, 0], v: [0, H, 0], at: [0, 392], n: [0, 0, 1], holes: [75.5, 79, 82.5].map((x) => win(x - X0)) },
  { o: [X0, GF, Z1 - OFF], u: [W, 0, 0], v: [0, H, 0], at: [0, 452], n: [0, 0, -1], holes: [[78.09 - X0, 0, 79.91 - X0, 2.3]] },
];
const len = (a: number[]) => Math.hypot(a[0], a[1], a[2]);

const IMG = new Map<string, ImageBitmap>();
export async function loadLamps(id: 'B' | 'D') { if (IMG.has(id)) return; const r = await fetch(id === 'B' ? new URL('./lamps-B.webp', import.meta.url).href : new URL('./lamps-D.webp', import.meta.url).href); if (r.ok) await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }).then((b) => IMG.set(id, b), () => undefined); }
export function lampLight(w: World, g: GameApi, chunk: string, id: 'B' | 'D') {
  const im = IMG.get(id); if (!im) return; // not made yet: the room simply does without
  const t = w.texture(new THREE.Texture(im as unknown as HTMLImageElement)); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
  const pos: number[] = [], uv: number[] = [], ix: number[] = []; for (const s of SIDES) { const b = pos.length / 3, a = len(s.u) / CELL, c = len(s.v) / CELL; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { pos.push(s.o[0] + s.u[0] * i + s.v[0] * j, s.o[1] + s.u[1] * i + s.v[1] * j, -(s.o[2] + s.u[2] * i + s.v[2] * j)); uv.push((s.at[0] + 0.5 + i * (a - 1)) / N, (s.at[1] + 0.5 + j * (c - 1)) / N); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix);
  const uni = { map: { value: t }, on: { value: new THREE.Vector2() } };
  const m = w.material(new THREE.ShaderMaterial({ uniforms: uni, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    // light is warm: what it adds is amber; a shadow has no colour of its own
    fragmentShader: 'uniform sampler2D map; uniform vec2 on; varying vec2 vU; void main(){ float a=mix(0.5,texture2D(map,vec2(vU.x*0.5,vU.y)).r,on.x), b=mix(0.5,texture2D(map,vec2(vU.x*0.5+0.5,vU.y)).r,on.y); vec3 k=a<0.5?vec3(a*2.0):pow(vec3(a*2.0),vec3(1.12,1.0,0.8)); k*=b<0.5?vec3(b*2.0):pow(vec3(b*2.0),vec3(1.2,0.95,0.7)); gl_FragColor=vec4(k*0.5,1.0); }' }));
  const mesh = new THREE.Mesh(geo, m); mesh.userData.chunk = chunk; mesh.userData.static = true; mesh.userData.noCull = true; mesh.userData.lampmap = true; mesh.renderOrder = 1; mesh.castShadow = false; w.scene.add(mesh);
  w.onSync(() => { const a = g.state.lit['lamp.livingFloor'] ?? true, b = g.state.lit['fire.living'] ?? true; uni.on.value.set(a ? 1 : 0, b ? 1 : 0); mesh.userData.off = !a && !b; });
}

// ------------------------------------------------------------------------------------------------------ making it (offline)
/** Any-hit rays through a box tree of the room's own triangles. */
export function tree(tri: Float32Array) {
  const n = tri.length / 9, ord = Uint32Array.from({ length: n }, (_, i) => i), cen = new Float32Array(n * 3), nodes: number[][] = []; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) cen[i * 3 + k] = (tri[i * 9 + k] + tri[i * 9 + 3 + k] + tri[i * 9 + 6 + k]) / 3;
  const build = (a: number, b: number): number => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9]; for (let i = a; i < b; i++) for (let k = 0; k < 3; k++) { const o = ord[i], c = cen[o * 3 + k]; cl[k] = Math.min(cl[k], c); ch[k] = Math.max(ch[k], c); for (let v = 0; v < 3; v++) { const q = tri[o * 9 + v * 3 + k]; lo[k] = Math.min(lo[k], q); hi[k] = Math.max(hi[k], q); } }
    const id = nodes.length; nodes.push([...lo, ...hi, a, b, -1, -1]); const ext = [0, 1, 2].map((k) => ch[k] - cl[k]), ax = ext.indexOf(Math.max(...ext)); if (b - a <= 4 || ext[ax] < 1e-6) return id; const mid = (a + b) >> 1; ord.subarray(a, b).sort((p, q) => cen[p * 3 + ax] - cen[q * 3 + ax]); const l = build(a, mid), r = build(mid, b); nodes[id][8] = l; nodes[id][9] = r; return id; }; build(0, n);
  const st = new Int32Array(64); return (ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number) => { const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let sp = 0; st[sp++] = 0;
    while (sp) { const q = nodes[st[--sp]]; const x0 = (q[0] - ox) * ix, x1 = (q[3] - ox) * ix, y0 = (q[1] - oy) * iy, y1 = (q[4] - oy) * iy, z0 = (q[2] - oz) * iz, z1 = (q[5] - oz) * iz, t0 = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0), t1 = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), max); if (t0 > t1) continue; if (q[8] >= 0) { st[sp++] = q[8]; st[sp++] = q[9]; continue; }
      for (let i = q[6]; i < q[7]; i++) { const o = ord[i] * 9, ax = tri[o], ay = tri[o + 1], az = tri[o + 2], e1x = tri[o + 3] - ax, e1y = tri[o + 4] - ay, e1z = tri[o + 5] - az, e2x = tri[o + 6] - ax, e2y = tri[o + 7] - ay, e2z = tri[o + 8] - az, px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-12) continue; const inv = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue; const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue; const t = (e2x * qx + e2y * qy + e2z * qz) * inv; if (t > 1e-4 && t < max) return true; } }
    return false; };
}
/** Bake both pictures for the room as it stands in the scene. Returns grey values, 2·512 × 512. */
export function bakeLamps(scene: THREE.Scene, samples = 14): Uint8Array {
  const list: number[] = [], v = new THREE.Vector3(); scene.updateMatrixWorld(true);
  scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.userData.chunk !== 'mLiv' || m.userData.lampmap || (m.material as THREE.Material).transparent || (m.userData.noCull && !m.userData.detail)) return; const g = m.geometry, P = g.attributes.position, n = g.index ? g.index.count : P.count; for (let i = 0; i < n; i += 3) { const q: number[] = []; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(P, g.index ? g.index.getX(i + k) : i + k).applyMatrix4(m.matrixWorld); q.push(v.x, v.y, -v.z); } const lo = Math.min(q[1], q[4], q[7]), hi = Math.max(q[1], q[4], q[7]); if (hi < GF + 0.03 || lo > LIVING_PLASTER_UNDERSIDE - 0.012) continue; list.push(...q); } });
  const hit = tree(Float32Array.from(list)), ss = THREE.MathUtils.smoothstep, out = new Uint8Array(2 * N * N).fill(128), G = 2.399963;
  const soft = (r: number) => Array.from({ length: samples }, (_, i) => { const y = 1 - 2 * (i + 0.5) / samples, q = Math.sqrt(1 - y * y); return [Math.cos(i * G) * q * r, y * r, Math.sin(i * G) * q * r]; });
  const ball = soft(0.075), fire = Array.from({ length: samples }, (_, i) => [72.74 + 0.1 * ((i * 0.618) % 1), GF + 0.2 + 0.38 * ((i + 0.5) / samples), 86.7 + 0.72 * (((i * 0.3819 + 0.5) % 1) - 0.5)]);
  for (const s of SIDES) { const a = Math.round(len(s.u) / CELL), b = Math.round(len(s.v) / CELL);
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const fu = (i + 0.5) / a, fv = (j + 0.5) / b, mu = fu * len(s.u), mv = fv * len(s.v); if (s.holes?.some(([p, q, r, t]) => mu > p && mu < r && mv > q && mv < t)) continue;
      const x = s.o[0] + s.u[0] * fu + s.v[0] * fv, y = s.o[1] + s.u[1] * fu + s.v[1] * fv, z = s.o[2] + s.u[2] * fu + s.v[2] * fv; let lit = 0, flat = 0, f = 0, f0 = 0;
      const ray = (px: number, py: number, pz: number) => { const dx = px - x, dy = py - y, dz = pz - z, d = Math.hypot(dx, dy, dz), c = (dx * s.n[0] + dy * s.n[1] + dz * s.n[2]) / d; return c <= 0 ? null : { d, c, el: -dy / d, free: () => (hit(x + s.n[0] * 0.004, y + s.n[1] * 0.004, z + s.n[2] * 0.004, dx / d, dy / d, dz / d, d - 0.02) ? 0 : 1) }; };
      for (const L of LAMPS) { if (Math.hypot(L.x - x, L.y - y, L.z - z) > 6.5) continue; const down = L.y > GF + 1.5; for (const [ox, oy, oz] of ball) { const r = ray(L.x + ox, L.y + oy, L.z + oz); if (!r) continue; const E = r.c / (0.25 + r.d * r.d) / samples, shade = Math.max(ss(-r.el, 0.42, 0.56), down ? 0 : ss(r.el, 0.62, 0.76), down ? 0.02 : 0.2); flat += E; if (E * samples * shade > 0.004) lit += E * shade * r.free(); } }
      for (const [fx, fy, fz] of fire) { const r = ray(fx, fy, fz); if (!r) continue; const E = r.c / (0.35 + r.d * r.d) / samples; f0 += E; if (E * samples > 0.004) f += E * r.free(); }
      const o = (s.at[1] + j) * 2 * N + s.at[0] + i; out[o] = Math.round(255 * Math.min(1, 0.5 * ((1 + 1.9 * lit) / (1 + 0.62 * flat)) ** 0.75)); out[o + N] = Math.round(255 * Math.min(1, 0.5 * ((1 + 5 * f) / (1 + 3 * f0)) ** 0.75)); } }
  return out;
}

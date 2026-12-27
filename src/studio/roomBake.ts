// VIS-02J: makes the room files of world/roomFiles.ts, from the very geometry the game would have built (review build only;
// scripts/assets/rooms.mjs writes the result). Welded and quantised, triangle order untouched: World's own order (closedRoom's
// strips) stays valid. Reports the largest rounding error, so that "the same picture" can be checked and not only claimed.
import * as THREE from 'three';
import { LATER } from '../core/study';
import { encode, levelBytes, liteBytes, materialId, note, type MeshInfo, type RoomInfo } from '../world/roomFiles';
import type { World } from '../interactions/world';

const BLOCK = 0.35;
export interface Baked { info: RoomInfo; body: Uint8Array; /** The sketch of the room. */ lite: Uint8Array; report: Record<string, number> }
const shades = new Map<THREE.Texture, THREE.Color>();
/** What a material's picture does to the colour on average, for the blocks. */
function shade(mat: THREE.Material) {
  const t = (mat as THREE.MeshLambertMaterial).map; if (!t?.image) return new THREE.Color(1, 1, 1); let c = shades.get(t); if (c) return c; const im = t.image as { data?: ArrayLike<number> }, x = new OffscreenCanvas(16, 16).getContext('2d')!; let d = im.data; if (!d) { x.drawImage(t.image as CanvasImageSource, 0, 0, 16, 16); d = x.getImageData(0, 0, 16, 16).data; }
  const n = [0, 0, 0], step = 4 * Math.max(1, Math.floor(d.length / 4 / 4096)); let k = 0; for (let i = 0; i + 3 < d.length; i += step, k++) for (let j = 0; j < 3; j++) n[j] += d[i + j] / 255; shades.set(t, (c = new THREE.Color().setRGB(n[0] / k, n[1] / k, n[2] / k, THREE.SRGBColorSpace))); return c;
}
/** Listen while the world is built; then finish(world). */
/** share: a coarser level does not store again what it has in common with the one before it (a file for a third less). */
export function record(chunks: string[], share = false) {
  const seeds = new Map(chunks.map((c) => [c, [] as number[]])), meshes = new Map<THREE.Mesh, { m: string; cast: boolean }>(), blocks = new Map(chunks.map((c) => [c, [] as { m: THREE.Matrix4; c: THREE.Color; v: number }[]])); const own = new Map<string, THREE.Material[]>(); let last = '';
  LATER.part = (chunk, raw, geo, m, color, seed, mat) => {
    const s = seeds.get(chunk); if (!s) { last = chunk; return; }
    note(own, chunk, raw); if (last !== chunk) s.push(seed); else s[s.length - 1] = seed; last = chunk;
    const box = new THREE.Box3().setFromBufferAttribute(geo.attributes.position as THREE.BufferAttribute), size = box.getSize(new THREE.Vector3()), k = new THREE.Vector3().setFromMatrixScale(m); if (Math.max(size.x * k.x, size.y * k.y, size.z * k.z) < BLOCK) return;
    const c = color.clone(), a = geo.userData.keepColor && geo.attributes.color as THREE.BufferAttribute | undefined; if (a) { let r = 0, g = 0, b = 0; for (let i = 0; i < a.count; i++) { r += a.getX(i); g += a.getY(i); b += a.getZ(i); } c.r *= r / a.count; c.g *= g / a.count; c.b *= b / a.count; }
    c.multiply(shade(mat)); const mid = box.getCenter(new THREE.Vector3()), M = m.clone().multiply(new THREE.Matrix4().makeTranslation(mid)).multiply(new THREE.Matrix4().makeScale(Math.max(size.x, 0.004), Math.max(size.y, 0.004), Math.max(size.z, 0.004))); blocks.get(chunk)!.push({ m: M, c, v: size.x * k.x * size.y * k.y + size.y * k.y * size.z * k.z + size.x * k.x * size.z * k.z });
  };
  LATER.built = (mesh) => { if (seeds.has(mesh.userData.chunk)) meshes.set(mesh, { m: materialId(mesh.material as THREE.Material, own.get(mesh.userData.chunk)), cast: mesh.castShadow }); };
  return { finish: (w: World): Baked[] => { LATER.part = LATER.built = null; return chunks.map((c) => bake(c, seeds.get(c)!, [...meshes].filter(([m]) => m.userData.chunk === c), blocks.get(c)!, w, share)); } };
}

/** A material's picture, 64 × 64, read at a texture coordinate; in linear light. */
type Pic = (u: number, v: number) => [number, number, number];
const pics = new Map<THREE.Texture, Pic>();
function picture(mat: THREE.Material): Pic {
  const t = (mat as THREE.MeshLambertMaterial).map, S = 64; if (!t?.image) return () => [1, 1, 1]; const had = pics.get(t); if (had) return had;
  const im = t.image as { data?: ArrayLike<number>; width: number; height: number }, out = new Float32Array(S * S * 3), n = new Float32Array(S * S), c = new THREE.Color(); let d = im.data, w = im.width, h = im.height;
  if (!d) { const x = new OffscreenCanvas(S, S).getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(t.image as CanvasImageSource, 0, 0, S, S); d = x.getImageData(0, 0, S, S).data; w = h = S; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, k = Math.floor(y * S / h) * S + Math.floor(x * S / w); c.setRGB(d[i] / 255, d[i + 1] / 255, d[i + 2] / 255, t.colorSpace === THREE.SRGBColorSpace ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace); out[k * 3] += c.r; out[k * 3 + 1] += c.g; out[k * 3 + 2] += c.b; n[k]++; }
  const f: Pic = (u, v) => { const a = u - Math.floor(u), b = v - Math.floor(v), k = Math.min(S - 1, Math.floor((t.flipY ? 1 - b : b) * S)) * S + Math.min(S - 1, Math.floor(a * S)); return [out[k * 3] / (n[k] || 1), out[k * 3 + 1] / (n[k] || 1), out[k * 3 + 2] / (n[k] || 1)]; }; pics.set(t, f); return f;
}
/** VIS-03D: the same room in a few thousand triangles. Corners that share a cell of `cell` metres become one, whatever folds flat
 *  or double goes; colours are read from the material's picture. What lies on the floor becomes one sheet of large squares:
 *  boards and tiles are too narrow for the cells and would leave gaps. Coarser until it fits `most`. */
export function sketch(list: { P: ArrayLike<number>; C: ArrayLike<number>; U: ArrayLike<number>; pic: Pic }[], box: THREE.Box3, most = 9000, cell = 0.05): { info: NonNullable<RoomInfo['lite']>; body: Uint8Array } {
  const at = new Map<number, number>(), sum: number[] = [], tri = new Set<number>(), ix: number[] = [], N = 1024, lo = box.min, B = 2 ** 17, SQ = 0.4, low = lo.y + 0.05, sheet = new Map<number, number[]>();
  const corner = (key: number) => { let v = at.get(key); if (v === undefined) { at.set(key, (v = at.size)); sum.push(0, 0, 0, 0, 0, 0, 0); } return v; };
  const add = (v: number, x: number, y: number, z: number, r: number, g: number, b: number, w = 1) => { const s = v * 7; [x, y, z, r, g, b, 1].forEach((q, k) => { sum[s + k] += q * w; }); };
  for (const { P, C, U, pic } of list) for (let i = 0; i < P.length / 3; i += 3) {
    const q = [i, i + 1, i + 2], y = (P[i * 3 + 1] + P[i * 3 + 4] + P[i * 3 + 7]) / 3, up = (P[i * 3 + 5] - P[i * 3 + 2]) * (P[i * 3 + 6] - P[i * 3]) - (P[i * 3 + 3] - P[i * 3]) * (P[i * 3 + 8] - P[i * 3 + 2]);
    if (q.every((j) => P[j * 3 + 1] < low)) { // the sheet: the uppermost colour counts
      const area = up / 2; if (area <= 0) continue; const n = Math.max(1, Math.ceil(area / 0.004)); for (let k = 0; k < n; k++) { let a = ((k + 0.5) * 0.754878) % 1, b = ((k + 0.5) * 0.56984) % 1; if (a + b > 1) { a = 1 - a; b = 1 - b; } const m = [1 - a - b, a, b], mix = (A: ArrayLike<number>, d: number, o: number) => q.reduce((t, j, e) => t + A[j * d + o] * m[e], 0), t = pic(mix(U, 2, 0), mix(U, 2, 1)), key = Math.floor((mix(P, 3, 0) - lo.x) / SQ) + N * Math.floor((mix(P, 3, 2) - lo.z) / SQ), w = (area / n) * Math.exp((y - lo.y) * 600), s = sheet.get(key) ?? sheet.set(key, [0, 0, 0, 0, 0, 0]).get(key)!; s[0] += area / n; s[1] += w; s[2] += w * y; for (let e = 0; e < 3; e++) s[3 + e] += w * mix(C, 3, e) * t[e]; }
      continue;
    }
    const t = q.map((j) => { const v = corner(Math.floor((P[j * 3] - lo.x) / cell) + N * (Math.floor((P[j * 3 + 1] - lo.y) / cell) + N * Math.floor((P[j * 3 + 2] - lo.z) / cell))), c = pic(U[j * 2], U[j * 2 + 1]); add(v, P[j * 3], P[j * 3 + 1], P[j * 3 + 2], C[j * 3] * c[0], C[j * 3 + 1] * c[1], C[j * 3 + 2] * c[2]); return v; });
    if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue; const [a, b, c] = [...t].sort((x, y) => x - y), key = (a * B + b) * B + c; if (tri.has(key)) continue; tri.add(key); ix.push(...t);
  }
  if (ix.length / 3 + sheet.size * 2 > most && cell < 0.3) return sketch(list, box, most, cell * 1.18);
  for (const [key, s] of sheet) { if (s[0] < SQ * SQ * 0.35) continue; const X = key % N, Z = Math.floor(key / N), c = [3, 4, 5].map((e) => s[e] / s[1]), v = [[0, 0], [0, 1], [1, 1], [1, 0]].map(([a, b]) => { const k = corner(-1 - (X + a) - N * (Z + b)); add(k, Math.min(box.max.x, lo.x + (X + a) * SQ), s[2] / s[1] + 0.004, Math.min(box.max.z, lo.z + (Z + b) * SQ), c[0], c[1], c[2]); return k; }); ix.push(v[0], v[1], v[2], v[0], v[2], v[3]); }
  // only corners that are still used, numbered in the order they come by (as in the room file)
  const num = new Map<number, number>(), pos: number[] = [], col: number[] = [], out: number[] = [], size = box.getSize(new THREE.Vector3()).toArray(), L = lo.toArray();
  for (const v of ix) { let j = num.get(v); if (j === undefined) { out.push(0); num.set(v, num.size); const s = v * 7, n = sum[s + 6]; for (let q = 0; q < 3; q++) { pos.push(Math.round(((sum[s + q] / n - L[q]) / size[q]) * 4095)); col.push(Math.min(255, Math.round(Math.sqrt(sum[s + 3 + q] / n / 2) * 255))); } } else out.push(num.size - j); }
  const info = { v: num.size, i: out.length, box: [...L, ...box.max.toArray()] }, body = new Uint8Array(liteBytes(info)); let o = encode(pos, 3, 2, body, 0); o = encode(col, 3, 1, body, o); out.forEach((x, i) => { body[o + i] = x & 255; body[o + out.length + i] = x >> 8; });
  return { info, body };
}

function bake(chunk: string, seeds: number[], list: [THREE.Mesh, { m: string; cast: boolean }][], blocks: { m: THREE.Matrix4; c: THREE.Color; v: number }[], w: World, share: boolean): Baked {
  const out: Uint8Array[] = [], meshes: MeshInfo[] = [], all = new THREE.Box3(), rep = { vertices: 0, welded: 0, triangles: 0, posError: 0, normalError: 0, uvError: 0, colorError: 0, colorMax: 0, blocks: 0 };
  const strips = (w as unknown as { closed: { beyond: { m: THREE.Mesh; bins?: MeshInfo['bins']; own?: number }[] }[] }).closed.flatMap((c) => c.beyond);
  for (const [mesh, { m, cast }] of list) {
    const d = mesh.userData.detail as { levels: THREE.BufferGeometry[]; from: number[] } | undefined, geos = d ? d.levels : [mesh.geometry], box = new THREE.Box3(); for (const g of geos) box.union(new THREE.Box3().setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute)); all.union(box);
    const strip = strips.find((b) => b.m === mesh), high = (w as unknown as { sills: { mesh: THREE.Mesh; high: number }[] }).sills.find((q) => q.mesh === mesh)?.high;
    const lo = box.min.toArray(), hi = box.max.toArray(), s = lo.map((v, k) => (hi[k] - v) / 65535 || 1);
    let prev = new Map<string, number>(); const levels = geos.map((g, depth) => {
      const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, U = g.attributes.uv.array, n = P.length / 3; if (g.index) throw new Error('indexed'); let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (const U of share ? geos.map((x) => x.attributes.uv.array) : [g.attributes.uv.array]) for (let i = 0; i < U.length / 2; i++) { u0 = Math.min(u0, U[i * 2]); u1 = Math.max(u1, U[i * 2]); v0 = Math.min(v0, U[i * 2 + 1]); v1 = Math.max(v1, U[i * 2 + 1]); }
      const su = Math.max((u1 - u0) / 16777215, (v1 - v0) / 16777215, 1e-4), half = THREE.DataUtils.toHalfFloat, back = THREE.DataUtils.fromHalfFloat, seen = new Map<string, number>(), p: number[] = [], nr: number[] = [], co: number[] = [], t: number[] = [], ix: number[] = [];
      for (let i = 0; i < n; i++) {
        const a = [0, 1, 2].map((k) => Math.round((P[i * 3 + k] - lo[k]) / s[k])), b = [0, 1, 2].map((k) => Math.round(N[i * 3 + k] * 127)), c = [0, 1, 2].map((k) => half(C[i * 3 + k])), e = [Math.round((U[i * 2] - u0) / su), Math.round((U[i * 2 + 1] - v0) / su)];
        for (let k = 0; k < 3; k++) { rep.posError = Math.max(rep.posError, Math.abs(lo[k] + a[k] * s[k] - P[i * 3 + k])); rep.normalError = Math.max(rep.normalError, Math.abs(b[k] / 127 - N[i * 3 + k])); rep.colorError = Math.max(rep.colorError, Math.abs(back(c[k]) - C[i * 3 + k])); rep.colorMax = Math.max(rep.colorMax, C[i * 3 + k]); }
        rep.uvError = Math.max(rep.uvError, Math.abs(u0 + e[0] * su - U[i * 2]), Math.abs(v0 + e[1] * su - U[i * 2 + 1]));
        const key = `${a},${b},${c},${e}`; let j = seen.get(key); if (j === undefined) { ix.push(0); seen.set(key, seen.size); p.push(...a); nr.push(...b); co.push(...c); t.push(...e); } else ix.push(seen.size - j);
      }
      const v = seen.size, same: [number, number, number][] = []; if (share && depth) {
        const keys = [...seen.keys()]; for (let i = 0; i < v;) { const from = prev.get(keys[i]); let c = 0; if (from !== undefined) while (i + c < v && prev.get(keys[i + c]) === from + c) c++; if (c >= 32) same.push([i, from!, c]); i += c || 1; }
        for (const [list, k] of [[p, 3], [nr, 3], [co, 3], [t, 2]] as const) { const own: number[] = []; let at = 0; for (const [to, , c] of [...same, [v, 0, 0]]) { for (let i = at * k; i < to * k; i++) own.push(list[i]); at = to + c; } list.length = 0; for (const x of own) list.push(x); }
      } prev = new Map(seen);
      const sorts = new Map<number, number>(), id = (i: number) => (co[i] * 65536 + co[i + 1]) * 65536 + co[i + 2]; if (share) { for (let i = 0; i < co.length; i += 3) sorts.set(id(i), 0); [...sorts.keys()].sort((x, y) => x - y).forEach((x, i) => sorts.set(x, i)); }
      const pal = sorts.size && sorts.size < 65536 && sorts.size * 6 < co.length / 3 * 4 ? sorts.size : undefined, u = new Uint8Array(levelBytes({ v, i: ix.length, same, pal })); let o = encode(p, 3, 2, u, 0); o = encode(nr, 3, 1, u, o);
      if (pal) { o = encode([...sorts.keys()].sort((x, y) => x - y).flatMap((x) => [Math.floor(x / 2 ** 32), Math.floor(x / 65536) % 65536, x % 65536]), 3, 2, u, o); const w: number[] = []; for (let i = 0; i < co.length; i += 3) w.push(sorts.get(id(i))!); o = encode(w, 1, 2, u, o); } else o = encode(co, 3, 2, u, o); o = encode(t, 2, 3, u, o); ix.forEach((x, i) => { u[o + i] = x & 255; u[o + ix.length + i] = (x >> 8) & 255; u[o + 2 * ix.length + i] = x >> 16; }); out.push(u); rep.vertices += n; rep.welded += v; rep.triangles += n / 3;
      return { v, i: ix.length, uv: [u0, v0, su] as [number, number, number], ...(same.length ? { same } : {}), ...(pal ? { pal } : {}) };
    });
    const short = (x: number) => +x.toFixed(4);
    meshes.push({ m, cast, box: [...lo, ...hi], ...(d ? { from: d.from } : {}), ...(strip?.bins ? { bins: strip.bins.map((b) => ({ x0: short(b.x0), x1: short(b.x1), from: b.from })) } : {}), ...(high ? { high } : {}), ...(strip?.own ? { own: strip.own } : {}), levels });
  }
  const best = blocks.sort((a, b) => b.v - a.v).slice(0, 300), q = new Int16Array(best.length * 15); rep.blocks = best.length;
  best.forEach(({ m, c }, i) => { const e = m.elements; [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10], e[12] - all.min.x, e[13] - all.min.y, e[14] - all.min.z, c.r, c.g, c.b].forEach((v, k) => { q[i * 15 + k] = Math.round(v * 1000); }); });
  const body = new Uint8Array(out.reduce((n, u) => n + u.length, 0)); let o = 0; for (const u of out) { body.set(u, o); o += u.length; }
  const solid = list.filter(([m]) => !(m.material as THREE.Material).transparent).map(([m]) => { const g = (m.userData.detail as { levels: THREE.BufferGeometry[] } | undefined)?.levels.at(-1) ?? m.geometry; return { P: g.attributes.position.array, C: g.attributes.color.array, U: g.attributes.uv.array, pic: picture(m.material as THREE.Material) }; }), lite = sketch(solid, all);
  let b64 = ''; for (const x of new Uint8Array(q.buffer)) b64 += String.fromCharCode(x);
  return { info: { chunk, bytes: body.length, seeds, meshes, blocks: btoa(b64), lite: lite.info }, body, lite: lite.body, report: { ...rep, lite: lite.info.i / 3 } };
}

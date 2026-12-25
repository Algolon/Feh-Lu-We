// VIS-02J: makes the room files of world/roomFiles.ts, from the very geometry the game would have built (review build only;
// scripts/assets/rooms.mjs writes the result). Welded and quantised, triangle order untouched: World's own order (closedRoom's
// strips) stays valid. Reports the largest rounding error, so that "the same picture" can be checked and not only claimed.
import * as THREE from 'three';
import { LATER } from '../core/study';
import { encode, levelBytes, materialId, note, type MeshInfo, type RoomInfo } from '../world/roomFiles';
import type { World } from '../interactions/world';

const BLOCK = 0.35;
export interface Baked { info: RoomInfo; body: Uint8Array; report: Record<string, number> }
const shades = new Map<THREE.Texture, THREE.Color>();
/** What a material's picture does to the colour on average, for the blocks. */
function shade(mat: THREE.Material) {
  const t = (mat as THREE.MeshLambertMaterial).map; if (!t?.image) return new THREE.Color(1, 1, 1); let c = shades.get(t); if (c) return c; const im = t.image as { data?: ArrayLike<number> }, x = new OffscreenCanvas(16, 16).getContext('2d')!; let d = im.data; if (!d) { x.drawImage(t.image as CanvasImageSource, 0, 0, 16, 16); d = x.getImageData(0, 0, 16, 16).data; }
  const n = [0, 0, 0], step = 4 * Math.max(1, Math.floor(d.length / 4 / 4096)); let k = 0; for (let i = 0; i + 3 < d.length; i += step, k++) for (let j = 0; j < 3; j++) n[j] += d[i + j] / 255; shades.set(t, (c = new THREE.Color().setRGB(n[0] / k, n[1] / k, n[2] / k, THREE.SRGBColorSpace))); return c;
}
/** Listen while the world is built; then finish(world). */
export function record(chunks: string[]) {
  const seeds = new Map(chunks.map((c) => [c, [] as number[]])), meshes = new Map<THREE.Mesh, { m: string; cast: boolean }>(), blocks = new Map(chunks.map((c) => [c, [] as { m: THREE.Matrix4; c: THREE.Color; v: number }[]])); const own = new Map<string, THREE.Material[]>(); let last = '';
  LATER.part = (chunk, raw, geo, m, color, seed, mat) => {
    const s = seeds.get(chunk); if (!s) { last = chunk; return; }
    note(own, chunk, raw); if (last !== chunk) s.push(seed); else s[s.length - 1] = seed; last = chunk;
    const box = new THREE.Box3().setFromBufferAttribute(geo.attributes.position as THREE.BufferAttribute), size = box.getSize(new THREE.Vector3()), k = new THREE.Vector3().setFromMatrixScale(m); if (Math.max(size.x * k.x, size.y * k.y, size.z * k.z) < BLOCK) return;
    const c = color.clone(), a = geo.userData.keepColor && geo.attributes.color as THREE.BufferAttribute | undefined; if (a) { let r = 0, g = 0, b = 0; for (let i = 0; i < a.count; i++) { r += a.getX(i); g += a.getY(i); b += a.getZ(i); } c.r *= r / a.count; c.g *= g / a.count; c.b *= b / a.count; }
    c.multiply(shade(mat)); const mid = box.getCenter(new THREE.Vector3()), M = m.clone().multiply(new THREE.Matrix4().makeTranslation(mid)).multiply(new THREE.Matrix4().makeScale(Math.max(size.x, 0.004), Math.max(size.y, 0.004), Math.max(size.z, 0.004))); blocks.get(chunk)!.push({ m: M, c, v: size.x * k.x * size.y * k.y + size.y * k.y * size.z * k.z + size.x * k.x * size.z * k.z });
  };
  LATER.built = (mesh) => { if (seeds.has(mesh.userData.chunk)) meshes.set(mesh, { m: materialId(mesh.material as THREE.Material, own.get(mesh.userData.chunk)), cast: mesh.castShadow }); };
  return { finish: (w: World): Baked[] => { LATER.part = LATER.built = null; return chunks.map((c) => bake(c, seeds.get(c)!, [...meshes].filter(([m]) => m.userData.chunk === c), blocks.get(c)!, w)); } };
}

function bake(chunk: string, seeds: number[], list: [THREE.Mesh, { m: string; cast: boolean }][], blocks: { m: THREE.Matrix4; c: THREE.Color; v: number }[], w: World): Baked {
  const out: Uint8Array[] = [], meshes: MeshInfo[] = [], all = new THREE.Box3(), rep = { vertices: 0, welded: 0, triangles: 0, posError: 0, normalError: 0, uvError: 0, colorError: 0, colorMax: 0, blocks: 0 };
  const strips = (w as unknown as { closed: { beyond: { m: THREE.Mesh; bins?: MeshInfo['bins']; own?: number }[] }[] }).closed.flatMap((c) => c.beyond);
  for (const [mesh, { m, cast }] of list) {
    const d = mesh.userData.detail as { levels: THREE.BufferGeometry[]; from: number[] } | undefined, geos = d ? d.levels : [mesh.geometry], box = new THREE.Box3(); for (const g of geos) box.union(new THREE.Box3().setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute)); all.union(box);
    const strip = strips.find((b) => b.m === mesh), high = (w as unknown as { sills: { mesh: THREE.Mesh; high: number }[] }).sills.find((q) => q.mesh === mesh)?.high;
    const lo = box.min.toArray(), hi = box.max.toArray(), s = lo.map((v, k) => (hi[k] - v) / 65535 || 1);
    const levels = geos.map((g) => {
      const P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array, U = g.attributes.uv.array, n = P.length / 3; if (g.index) throw new Error('indexed'); let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
      for (let i = 0; i < n; i++) { u0 = Math.min(u0, U[i * 2]); u1 = Math.max(u1, U[i * 2]); v0 = Math.min(v0, U[i * 2 + 1]); v1 = Math.max(v1, U[i * 2 + 1]); }
      const su = Math.max((u1 - u0) / 16777215, (v1 - v0) / 16777215, 1e-4), half = THREE.DataUtils.toHalfFloat, back = THREE.DataUtils.fromHalfFloat, seen = new Map<string, number>(), p: number[] = [], nr: number[] = [], co: number[] = [], t: number[] = [], ix: number[] = [];
      for (let i = 0; i < n; i++) {
        const a = [0, 1, 2].map((k) => Math.round((P[i * 3 + k] - lo[k]) / s[k])), b = [0, 1, 2].map((k) => Math.round(N[i * 3 + k] * 127)), c = [0, 1, 2].map((k) => half(C[i * 3 + k])), e = [Math.round((U[i * 2] - u0) / su), Math.round((U[i * 2 + 1] - v0) / su)];
        for (let k = 0; k < 3; k++) { rep.posError = Math.max(rep.posError, Math.abs(lo[k] + a[k] * s[k] - P[i * 3 + k])); rep.normalError = Math.max(rep.normalError, Math.abs(b[k] / 127 - N[i * 3 + k])); rep.colorError = Math.max(rep.colorError, Math.abs(back(c[k]) - C[i * 3 + k])); rep.colorMax = Math.max(rep.colorMax, C[i * 3 + k]); }
        rep.uvError = Math.max(rep.uvError, Math.abs(u0 + e[0] * su - U[i * 2]), Math.abs(v0 + e[1] * su - U[i * 2 + 1]));
        const key = `${a},${b},${c},${e}`; let j = seen.get(key); if (j === undefined) { ix.push(0); seen.set(key, seen.size); p.push(...a); nr.push(...b); co.push(...c); t.push(...e); } else ix.push(seen.size - j);
      }
      const v = seen.size, u = new Uint8Array(levelBytes({ v, i: ix.length })); let o = encode(p, 3, 2, u, 0); o = encode(nr, 3, 1, u, o); o = encode(co, 3, 2, u, o); o = encode(t, 2, 3, u, o); ix.forEach((x, i) => { u[o + i] = x & 255; u[o + ix.length + i] = (x >> 8) & 255; u[o + 2 * ix.length + i] = x >> 16; }); out.push(u); rep.vertices += n; rep.welded += v; rep.triangles += n / 3;
      return { v, i: ix.length, uv: [u0, v0, su] as [number, number, number] };
    });
    const short = (x: number) => +x.toFixed(4);
    meshes.push({ m, cast, box: [...lo, ...hi], ...(d ? { from: d.from } : {}), ...(strip?.bins ? { bins: strip.bins.map((b) => ({ x0: short(b.x0), x1: short(b.x1), from: b.from })) } : {}), ...(high ? { high } : {}), ...(strip?.own ? { own: strip.own } : {}), levels });
  }
  const best = blocks.sort((a, b) => b.v - a.v).slice(0, 300), q = new Int16Array(best.length * 15); rep.blocks = best.length;
  best.forEach(({ m, c }, i) => { const e = m.elements; [e[0], e[4], e[8], e[1], e[5], e[9], e[2], e[6], e[10], e[12] - all.min.x, e[13] - all.min.y, e[14] - all.min.z, c.r, c.g, c.b].forEach((v, k) => { q[i * 15 + k] = Math.round(v * 1000); }); });
  const body = new Uint8Array(out.reduce((n, u) => n + u.length, 0)); let o = 0; for (const u of out) { body.set(u, o); o += u.length; }
  let b64 = ''; for (const x of new Uint8Array(q.buffer)) b64 += String.fromCharCode(x);
  return { info: { chunk, bytes: body.length, seeds, meshes, blocks: btoa(b64) }, body, report: rep };
}

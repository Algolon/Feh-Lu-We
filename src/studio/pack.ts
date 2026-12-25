// VIS-02G: the room pack. Anything worth computing once is computed by scripts/assets/pack.mjs and shipped; the game only
// unpacks it. `made(key, make)` is the whole interface: a key that is not in the pack is simply made on the spot, so a
// piece under development needs no build step, and tests/visual-studies.test.ts tells when the shipped pack is out of date.
import * as THREE from 'three';
import { artMats, projectUV } from '../world/artkit';
import { getKit } from '../world/kit';
import { LATER } from '../core/study';
import type { Piece } from './sculpt';

const PACK = new Map<string, Piece[]>();
/** Filled only while the pack is being made: every key asked for, its pieces and what it cost. */
export const REC: { on: boolean; out: Map<string, { ms: number; parts: Piece[] }> } = { on: false, out: new Map() };
export function made(key: string, make: () => Piece[]): Piece[] {
  if (LATER.idle) return []; // VIS-02J: this room comes from a file
  const p = PACK.get(key); if (p) return p;
  if (!REC.on) return make();
  const t = performance.now(), q = make(); if (!REC.out.has(key)) REC.out.set(key, { ms: performance.now() - t, parts: q.map((x) => ({ ...x, g: Object.assign(x.g.clone(), { userData: x.g.userData }) })) }); return q;
}

const MATS = { timber: () => artMats().timber, cloth: () => artMats().upholstery, brass: () => artMats().brass, stone: () => artMats().stone, ceramic: () => artMats().ceramic, paint: () => getKit().M.paint, wood: () => getKit().M.wood, bark: () => getKit().M.bark, plaster: () => getKit().M.plaster } as const;
type MatId = keyof typeof MATS;
/** s = metres per step of the 16-bit positions; far = this mesh is the distant version of the piece before it. */
export interface PackEntry { k: string; m: MatId; c: [number, number, number]; s: number; n: number; t: number; grain?: 0 | 1 | 2; far?: number }
const pad = (n: number) => Math.ceil(n / 4) * 4;

/** One piece → welded, quantised arrays (runs in the browser while the pack is made). */
export function pack(entries: [string, Piece[]][]): { head: PackEntry[]; body: Uint8Array; skipped: string[] } {
  const head: PackEntry[] = [], chunks: Uint8Array[] = [], skipped: string[] = [];
  const one = (k: string, p: Piece, g0: THREE.BufferGeometry, far?: number) => {
    const m = (Object.keys(MATS) as MatId[]).find((id) => MATS[id]() === p.mat); if (!m) return false;
    const g = g0, P = g.attributes.position as THREE.BufferAttribute; if (!g.attributes.normal) g.computeVertexNormals();
    const N = g.attributes.normal as THREE.BufferAttribute, C = g0.userData.keepColor ? g.attributes.color as THREE.BufferAttribute | undefined : undefined; let max = 1e-6; for (const v of P.array as Float32Array) max = Math.max(max, Math.abs(v));
    const s = max / 32767, seen = new Map<string, number>(), pos: number[] = [], nor: number[] = [], col: number[] = [], ix: number[] = [], n = g.index ? g.index.count : P.count;
    for (let t = 0; t < n; t += 3) {
      const id = [0, 1, 2].map((q) => { const i = g.index ? g.index.getX(t + q) : t + q, a = [P.getX(i) / s, P.getY(i) / s, P.getZ(i) / s, N.getX(i) * 127, N.getY(i) * 127, N.getZ(i) * 127, C ? Math.min(1, C.getX(i)) * 255 : 255].map(Math.round), key = a.join();
        let j = seen.get(key); if (j === undefined) { j = seen.size; seen.set(key, j); pos.push(a[0], a[1], a[2]); nor.push(a[3], a[4], a[5]); col.push(a[6]); } return j; });
      if (id[0] !== id[1] && id[1] !== id[2] && id[0] !== id[2]) ix.push(...id);
    }
    if (seen.size > 65535) throw new Error(`${k}: too many vertices`);
    const c = new THREE.Color(p.color), put = (a: ArrayBufferView) => { const u = new Uint8Array(pad(a.byteLength)); u.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); chunks.push(u); };
    head.push({ k, m, c: [c.r, c.g, c.b].map((v) => +v.toFixed(5)) as [number, number, number], s, n: seen.size, t: ix.length / 3, ...(g0.userData.grain !== undefined ? { grain: g0.userData.grain } : {}), ...(far ? { far } : {}) });
    put(Int16Array.from(pos)); put(Int8Array.from(nor)); put(Uint8Array.from(col)); put(Uint16Array.from(ix)); return true;
  };
  for (const [k, parts] of entries) {
    if (parts.some((p) => !(Object.keys(MATS) as MatId[]).some((id) => MATS[id]() === p.mat))) { skipped.push(k); continue; }
    for (const p of parts) { one(k, p, p.g); const lod = p.g.userData.lod as { levels: THREE.BufferGeometry[]; from: number[] } | undefined; lod?.levels.forEach((l, i) => { l.userData = { ...p.g.userData, ...l.userData }; one(k, p, l, lod.from[i]); }); }
  }
  const body = new Uint8Array(chunks.reduce((n, c) => n + c.length, 0)); let o = 0; for (const c of chunks) { body.set(c, o); o += c.length; }
  return { head, body, skipped };
}

const loading: Partial<Record<'all' | 'shared', Promise<void>>> = {};
/** shared: only the pieces that other rooms use too (bookcases, armchairs, newels). */
export const loadPack = (shared = false) => (loading[shared && !loading.all ? 'shared' : 'all'] ??= load(shared ? new URL('./shared.pack', import.meta.url).href : new URL('./room.pack', import.meta.url).href));
async function load(url: string) {
  const r = await fetch(url); if (!r.ok) return; // no pack: everything is made on the spot
  const b = await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), hl = new Uint32Array(b, 0, 1)[0];
  const head = (JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))) as { parts: PackEntry[] }).parts; let p = pad(4 + hl);
  if (PACK.size) PACK.clear(); // the whole pack holds the shared one
  for (const e of head) {
    const q = new Int16Array(b, p, e.n * 3); p += pad(e.n * 6); const nr = new Int8Array(b, p, e.n * 3); p += pad(e.n * 3); const sh = new Uint8Array(b, p, e.n); p += pad(e.n); const ix = new Uint16Array(b, p, e.t * 3); p += pad(e.t * 6);
    // straight to unindexed: that is what the batcher wants, and it saves a copy
    const n = ix.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const j = ix[i]; for (let k = 0; k < 3; k++) { pos[i * 3 + k] = q[j * 3 + k] * e.s; nor[i * 3 + k] = nr[j * 3 + k] / 127; col[i * 3 + k] = sh[j] / 255; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (e.m === 'cloth') projectUV(g, 0.25); else if (e.m === 'stone') projectUV(g, 0.9); else if (e.m === 'plaster') projectUV(g, 2.4); else projectUV(g, 1, e.grain === undefined ? 'x' : (['x', 'y', 'z'] as const)[e.grain]);
    g.userData = { keepColor: true, ...(e.grain !== undefined ? { grain: e.grain } : {}) };
    const list = PACK.get(e.k) ?? []; PACK.set(e.k, list);
    if (e.far) { const l = (list[list.length - 1].g.userData.lod ??= { levels: [], from: [] }) as { levels: THREE.BufferGeometry[]; from: number[] }; l.levels.push(g); l.from.push(e.far); }
    else list.push({ mat: MATS[e.m](), color: new THREE.Color(...e.c), g });
  }
}

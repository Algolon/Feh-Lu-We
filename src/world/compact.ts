// VIS-03G: the same shapes in a third of the memory.
//
// The generators merge everything into loose triangles with 32-bit numbers: 44 bytes for each of the three corners of every triangle,
// also where neighbours share a corner. This stores every different corner once and numbers them (as the room files do): place 32-bit as
// it was, normal in 3 × 8 bits, colour in 3 × 16-bit floats, texture coordinates 32-bit as they were. Same triangles in the same order.
import * as THREE from 'three';
import type { World } from '../interactions/world';

/** `house`: in the worlds built from now on (the review build says so). `only`: which chunks; null = every large still shape. */
export const COMPACT = { house: false, only: null as RegExp | null, /** triangles */ least: 1000 };
export interface CompactState { shapes: number; before: number; after: number; ms: number }
const bytes = (g: THREE.BufferGeometry) => { let n = g.index?.array.byteLength ?? 0; for (const a of Object.values(g.attributes)) n += (a as THREE.BufferAttribute).array.byteLength; return n; };

/** Packs one shape of loose triangles; false when it is not made of the usual four plain attributes. */
export function compact(g: THREE.BufferGeometry): boolean {
  const names = Object.keys(g.attributes), [P, N, U, C] = ['position', 'normal', 'uv', 'color'].map((k) => g.attributes[k] as THREE.BufferAttribute | undefined);
  if (g.index || !P || !N || !U || !C || names.length !== 4 || g.morphAttributes.position || [P, N, U, C].some((a, i) => !(a!.array instanceof Float32Array) || a!.itemSize !== [3, 3, 2, 3][i])) return false;
  const n = P.count, p = P.array as Float32Array, q = N.array, u = U.array as Float32Array, c = C.array, size = 1 << Math.ceil(Math.log2(n * 1.6)), slot = new Int32Array(size).fill(-1), pb = new Uint32Array(p.buffer, p.byteOffset, n * 3), ub = new Uint32Array(u.buffer, u.byteOffset, n * 2);
  const nor = new Int8Array(n * 4), col = new Uint16Array(n * 4), from = new Uint32Array(n), index = new Uint32Array(n), n32 = new Uint32Array(nor.buffer), c32 = new Uint32Array(col.buffer); let m = 0;
  const half = THREE.DataUtils.toHalfFloat, s8 = (v: number) => Math.max(-127, Math.min(127, Math.round(v * 127)));
  for (let i = 0; i < n; i++) { // written at m, kept there when it is new
    const a = i * 3; nor[m * 4] = s8(q[a]); nor[m * 4 + 1] = s8(q[a + 1]); nor[m * 4 + 2] = s8(q[a + 2]); col[m * 4] = half(c[a]); col[m * 4 + 1] = half(c[a + 1]); col[m * 4 + 2] = half(c[a + 2]);
    let h = Math.imul(pb[a], 0x9e3779b1) ^ Math.imul(pb[a + 1], 0x85ebca6b) ^ Math.imul(pb[a + 2], 0xc2b2ae35) ^ Math.imul(ub[i * 2], 0x27d4eb2f) ^ Math.imul(ub[i * 2 + 1], 0x165667b1) ^ Math.imul(n32[m], 0x2545f491) ^ c32[m * 2]; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = (h ^ (h >>> 13)) & (size - 1);
    for (;;) {
      const k = slot[h]; if (k < 0) { slot[h] = m; from[m] = i; index[i] = m++; break; }
      const f = from[k]; if (n32[k] === n32[m] && c32[k * 2] === c32[m * 2] && c32[k * 2 + 1] === c32[m * 2 + 1] && pb[f * 3] === pb[a] && pb[f * 3 + 1] === pb[a + 1] && pb[f * 3 + 2] === pb[a + 2] && ub[f * 2] === ub[i * 2] && ub[f * 2 + 1] === ub[i * 2 + 1]) { index[i] = k; break; }
      h = (h + 1) & (size - 1);
    }
  }
  if (m * 32 + n * (m > 65535 ? 4 : 2) >= n * 44) return false;
  const pos = new Float32Array(m * 3), uv = new Float32Array(m * 2); for (let k = 0; k < m; k++) { const f = from[k]; pos[k * 3] = p[f * 3]; pos[k * 3 + 1] = p[f * 3 + 1]; pos[k * 3 + 2] = p[f * 3 + 2]; uv[k * 2] = u[f * 2]; uv[k * 2 + 1] = u[f * 2 + 1]; }
  const packed = (a: Int8Array | Uint16Array, halves: boolean) => new THREE.InterleavedBufferAttribute(Object.assign(new THREE.InterleavedBuffer(a as never, 4), halves ? { isFloat16BufferAttribute: true } : {}), 3, 0, !halves);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('normal', packed(nor.slice(0, m * 4), false)); g.setAttribute('color', packed(col.slice(0, m * 4), true));
  g.setIndex(new THREE.BufferAttribute(m > 65535 ? index : new Uint16Array(index), 1)); return true;
}

/** Everything large and still in this world, before it goes to the GPU. */
export function compactWorld(w: World): CompactState {
  const t = performance.now(), s: CompactState = { shapes: 0, before: 0, after: 0, ms: 0 }, seen = new Set<THREE.BufferGeometry>();
  w.scene.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || !m.userData.static || m.userData.levels || m.userData.batched || (m as THREE.InstancedMesh).isInstancedMesh || (COMPACT.only && !COMPACT.only.test(String(m.userData.chunk)))) return;
    for (const g of [m.geometry, ...((m.userData.detail as { levels?: THREE.BufferGeometry[] } | undefined)?.levels ?? [])]) {
      if (seen.has(g) || (g.attributes.position?.count ?? 0) < COMPACT.least * 3) continue; seen.add(g); const b = bytes(g); if (!compact(g)) continue; s.shapes++; s.before += b; s.after += bytes(g);
    }
  });
  s.ms = performance.now() - t; w.scene.userData.compact = s; return s;
}

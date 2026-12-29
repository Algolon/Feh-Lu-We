// VIS-07B: rooms seen from the garden through glass, 15 to 40 m away. Larger openings show more of the house, and all of it was drawn as if one stood in it.
// From a distance their batches get a second list of triangles: points that lie closer together than a picture can show there become one point. Same points in memory
// (only the list is new), same mesh, same material, no extra draw call; World.updateDetail swaps them, as it does for hedges and carved work.
import * as THREE from 'three';
import type { World } from '../interactions/world';

/** Chunk, distance to its box from which the light version is drawn, and the size of what becomes one point there (1 to 1.5 px on a phone). */
const ROOMS: [RegExp, number, number][] = [[/^mBil$/, 7, 0.022], [/^(mHall|mUp|mWing)$/, 12, 0.032]];
export function light(g: THREE.BufferGeometry, cell: number): THREE.BufferGeometry | null {
  const p = g.attributes.position as THREE.BufferAttribute, x = g.index, n = x?.count ?? p.count, first = new Map<string, number>(), to = new Uint32Array(p.count).fill(0xffffffff), out: number[] = [];
  const point = (v: number) => { if (to[v] !== 0xffffffff) return to[v]; const k = `${Math.round(p.getX(v) / cell)},${Math.round(p.getY(v) / cell)},${Math.round(p.getZ(v) / cell)}`, f = first.get(k); if (f === undefined) first.set(k, v); return (to[v] = f ?? v); };
  for (let i = 0; i < n; i += 3) { const q = [0, 1, 2].map((j) => (x ? x.getX(i + j) : i + j)), [a, b, c] = q.map(point); if (a !== b && b !== c && a !== c) out.push(...[a, b, c]); }
  if (out.length > n * 0.75) return null; const o = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) o.setAttribute(k, a);
  o.setIndex(new THREE.BufferAttribute(p.count > 65535 ? new Uint32Array(out) : new Uint16Array(out), 1)); g.computeBoundingSphere(); g.computeBoundingBox(); o.boundingSphere = g.boundingSphere; o.boundingBox = g.boundingBox; return o;
}
export function afar(w: World) {
  for (const o of w.scene.children) {
    const m = o as THREE.Mesh, r = ROOMS.find(([q]) => q.test(String(m.userData.chunk))); if (!r || !m.isMesh || !m.userData.static || m.userData.opaqueAggregate || Array.isArray(m.material) || m.material.transparent || !(m.geometry.attributes.position?.array) || m.geometry.attributes.position.count < 1500) continue;
    const d = m.userData.detail as { levels: THREE.BufferGeometry[]; from: number[] } | undefined, g = light(d ? d.levels[d.levels.length - 1] : m.geometry, r[2]); if (!g) continue;
    if (!d) m.userData.detail = { levels: [m.geometry, g], from: [r[1]] }; else if (r[1] > d.from[d.from.length - 1]) m.userData.detail = { levels: [...d.levels, g], from: [...d.from, r[1]] }; // (`from` is shared between batches)
  }
}

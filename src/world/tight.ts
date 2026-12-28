// VIS-05F: the same picture in fewer draw calls. Five habits of the scene cost calls and give nothing; each is taken away by itself:
//  1. three.js draws every see-through, two-sided material twice, back faces first, and rebuilds the program's key both times. A flat pane, a flame or a
//     sheet of shade has no inside that the order could matter for: one pass (`forceSinglePass`);
//  2. the painted pools of light under lamps came as two sets, hard and soft, with a small picture each: now one set and one picture (LightPatches.together);
//  3. candles and rooms wholly below the ground were drawn for somebody in the garden, dozens of metres away. The walls list knows walls, not earth.
//     This one works inside occlusion.ts, so scripts/occlusion-check.mjs compares it too. Water under the open sky is not below
//     the ground: see `buried`;
//  4. pieces of one room in one material came as two meshes, because their numbers were stored in another order: now one (`fuse`);
//  5. a batch of plants without one plant in view was submitted all the same.
// Only for a version that asks for it (review build). The game itself is not changed. Proof: scripts/vis-05f-same.mjs HD HDT.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { World } from '../interactions/world';
import { POOL } from './layout';

export const TIGHT = { house: false, /** metres: nearer than this somebody can look down a stairwell */ buried: 20 };
/** Holes one can look into from afar, x and z of the world: the swimming pool behind its glass, and the well. */
const OPEN = [[POOL.x0, POOL.x1, -POOL.z1, -POOL.z0], [142.8, 145.2, -40.2, -37.8]];
/** Wholly below the ground, with earth or a floor on top. The pond lies 30 cm down, flat and in the open, so a thing must also reach half a metre down. */
export const buried = ({ min, max }: THREE.Box3) => max.y < -0.25 && min.y < -0.5 && !OPEN.some(([x0, x1, z0, z1]) => max.x > x0 && min.x < x1 && max.z > z0 && min.z < z1);
/** Call when the scene is complete, and again when a room arrived from a file. */
export function onePass(w: World) {
  const done = new Set<THREE.Material>();
  const run = () => w.scene.traverse((o) => { const m = (o as THREE.Mesh).material; if (!m) return; for (const x of Array.isArray(m) ? m : [m]) if (x.transparent && x.side === THREE.DoubleSide && !x.forceSinglePass) { x.forceSinglePass = true; done.add(x); } });
  run(); const undo = w.dispose.bind(w); w.dispose = () => { for (const x of done) x.forceSinglePass = false; undo(); }; // some materials outlive the world
  return run;
}
const KEYS = ['chunk', 'static', 'cast0', 'regionOff'];
/** Meshes of one chunk that differ in nothing but the order of their attributes: the first one gets all triangles. Returns how many meshes went. */
export function fuse(w: World) {
  const sets = new Map<string, THREE.Mesh[]>(); let gone = 0;
  for (const o of w.scene.children) {
    const m = o as THREE.Mesh, g = m.geometry, u = m.userData; if (!m.isMesh || !u.static || !u.chunk || m.children.length || Object.keys(u).some((k) => !KEYS.includes(k)) || Array.isArray(m.material) || m.material.transparent || m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender) continue;
    if (g.groups.length || g.morphAttributes.position || g.drawRange.start || g.drawRange.count !== Infinity || Object.values(g.attributes).some((a) => !(a as THREE.BufferAttribute).isBufferAttribute || !(a.array as Float32Array)?.length)) continue;
    const key = [u.chunk, m.material.uuid, m.castShadow, u.cast0, m.receiveShadow, m.renderOrder, m.frustumCulled, m.layers.mask, m.customDepthMaterial?.uuid, m.matrixWorld.elements.join(), ...Object.entries(g.attributes).map(([k, a]) => [k, a.itemSize, a.normalized, a.array.constructor.name, (a as THREE.BufferAttribute).gpuType].join(':')).sort()].join('|');
    (sets.get(key) ?? sets.set(key, []).get(key)!).push(m);
  }
  for (const l of sets.values()) {
    if (l.length < 2) continue;
    const parts = l.map(({ geometry: g }) => { if (g.index) return g; const c = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) c.setAttribute(k, a); c.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); return c; });
    const g = mergeGeometries(parts); if (!g) continue; g.userData = { ...l[0].geometry.userData }; for (const m of l) m.geometry.dispose(); l[0].geometry = g; for (const m of l.slice(1)) { m.removeFromParent(); m.visible = false; gone++; }
  }
  return gone;
}
/** Batches of plants: is there one to be seen at all? */
export function emptyBatches(w: World) {
  const all: { m: THREE.BatchedMesh; on: Set<number> }[] = [];
  w.scene.traverse((o) => { const m = o as THREE.BatchedMesh; if (!m.isBatchedMesh) return; const on = new Set<number>(); for (let i = 0; i < m.instanceCount; i++) if (m.getVisibleAt(i)) on.add(i); all.push({ m, on }); const set = m.setVisibleAt.bind(m); m.setVisibleAt = (i, v) => { if (v) on.add(i); else on.delete(i); return set(i, v); }; });
  return (out: THREE.Object3D[]) => { for (const { m, on } of all) if (!on.size && m.visible) { m.visible = false; out.push(m); } };
}

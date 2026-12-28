// VIS-03F: materials are used once, out of sight, before their room comes into view (world/firstDraws.ts).
import { expect, it } from 'vitest';
import * as THREE from 'three';
import { FIRST, firstDraws } from '../src/world/firstDraws';
import type { GameApi, World } from '../src/interactions/world';

const box = () => new THREE.BoxGeometry(1, 1, 1);
let camera: THREE.Camera | null = null;
let atOnce = false;
function world(...meshes: THREE.Mesh[]) {
  const scene = new THREE.Scene(), ticks: ((dt: number, t: number) => void)[] = []; scene.add(...meshes); scene.updateMatrixWorld(true);
  const w = { scene, onUpdate: (f: (dt: number, t: number) => void) => { ticks.push(f); } } as unknown as World, s = firstDraws(w, { playerXZ: () => ({ x: 0, z: 0 }) } as unknown as GameApi, atOnce);
  /** One picture; gives the meshes that were drawn and how many corners of each. */
  const frame = () => { for (const f of ticks) f(0.02, 0); scene.onBeforeRender(null as never, scene, camera as never, null as never, null as never, null as never); const drawn = meshes.filter((m) => m.visible).map((m) => [meshes.indexOf(m), Math.min(m.geometry.drawRange.count, m.geometry.index!.count)]); scene.onAfterRender(null as never, scene, null as never, null as never, null as never, null as never); return drawn; };
  return { frame, s };
}
const mesh = (x: number, visible: boolean, m: THREE.Material = new THREE.MeshLambertMaterial()) => { const o = new THREE.Mesh(box(), m); o.position.x = x; o.visible = visible; return o; };

it('draws one triangle of one hidden mesh a frame, the nearest first, and each material once', () => {
  const shared = new THREE.MeshLambertMaterial(), a = mesh(0, true), far = mesh(12, false), near = mesh(4, false, shared), same = mesh(6, false, shared), { frame, s } = world(a, far, near, same);
  expect(frame()).toEqual([[0, 36], [2, 3]]); expect(frame()).toEqual([[0, 36], [1, 3]]); for (let i = 0; i < 60; i++) expect(frame()).toEqual([[0, 36]]); expect(s.done).toBe(2);
});
it('leaves everything as it was', () => {
  const m = mesh(4, false), { frame } = world(m); m.geometry.setDrawRange(6, 12); frame(); expect([m.visible, m.frustumCulled, m.geometry.drawRange.start, m.geometry.drawRange.count]).toEqual([false, true, 6, 12]);
});
it('leaves alone: what is on screen already, far away, empty, or inside something hidden', () => {
  const m = new THREE.MeshLambertMaterial(), empty = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3)).setIndex([]), new THREE.MeshBasicMaterial()); empty.visible = false;
  const inside = mesh(3, false), group = new THREE.Group(); group.visible = false; const { frame, s } = world(mesh(0, true, m), mesh(4, false, m), mesh(60, false), empty, inside); group.add(inside); inside.parent = group; for (let i = 0; i < 40; i++) frame(); expect(s.done).toBe(0);
});
it('can be switched off', () => { FIRST.on = false; const { frame, s } = world(mesh(4, false)); frame(); FIRST.on = true; expect(s.done).toBe(0); });
it('prepares what is open to the player but behind their back, before what is hidden, and never cuts a hole in the picture', () => {
  const eye = new THREE.PerspectiveCamera(70, 1.6, 0.1, 100); eye.rotation.y = -Math.PI / 2; eye.updateMatrixWorld(true); camera = eye; // looks along +x
  const front = mesh(5, true), hidden = mesh(3, false), behind = mesh(-8, true), { frame, s } = world(front, hidden, behind);
  expect(frame()).toEqual([[0, 36], [2, 3]]); expect(frame()).toEqual([[0, 36], [1, 3], [2, 36]]); expect(frame()).toEqual([[0, 36], [2, 36]]); expect(s.done).toBe(2); expect(behind.visible).toBe(true);
  const late = mesh(-6, true), next = world(mesh(5, true), mesh(-3, true), late); next.frame(); eye.rotation.y = Math.PI / 2; eye.updateMatrixWorld(true); expect(next.frame().find((d) => d[0] === 2)).toEqual([2, 36]); camera = null; // turned round before its turn came: drawn whole
});
it('at the start: everything near in the first picture, then one a picture; a shape that is on screen keeps all its triangles', () => {
  atOnce = true; const shape = box(), a = mesh(0, true), b = mesh(4, false), c = mesh(6, false), far = mesh(60, false), twin = mesh(5, false); a.geometry = twin.geometry = shape; const { frame, s } = world(a, b, c, far, twin); atOnce = false;
  expect(frame()).toEqual([[0, 36], [1, 3], [2, 3]]); expect(s.done).toBe(2); expect(frame()).toEqual([[0, 36]]); for (const m of [b, c]) expect([m.visible, m.frustumCulled, m.geometry.drawRange.count]).toEqual([false, true, Infinity]);
});
it('PERF-01: together with leaving out what is behind a wall, also when the sun draws in between: nothing stays away or keeps a piece missing', async () => {
  const { occlusion } = await import('../src/world/occlusion'), eye = new THREE.PerspectiveCamera(70, 1.6, 0.1, 100); eye.position.set(0, 1.6, 0); eye.updateMatrixWorld(true); // looks north, at a wall 5 m away
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(); sun.castShadow = true; const m = mesh(0, true); m.position.set(0, 1.6, -9); m.userData.static = true;
  // a long shape through the wall: of this one a run of pieces is left out, not the whole
  const long = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 30, 1, 1, 1600), new THREE.MeshLambertMaterial()); long.position.set(3, 1.6, -8); long.userData.static = true; scene.add(m, long, sun); scene.updateMatrixWorld(true);
  const ticks: ((dt: number, t: number) => void)[] = [], w = { scene, rooms: null, hereRoom: 'hall', updateCulling() {}, doorShows: () => true, onUpdate: (f: (dt: number, t: number) => void) => { ticks.push(f); } } as unknown as World;
  occlusion(w, { walls: [{ axis: 'x', f: 5, t: 0.2, a0: -20, a1: 20, y0: -5, y1: 20, holes: [] }], slabs: [], sweeps: [] } as unknown as Parameters<typeof occlusion>[1]); firstDraws(w, { playerXZ: () => ({ x: 0, z: 0 }) } as unknown as GameApi, true);
  const renderer = { shadowMap: { enabled: true } } as never; let left = 0;
  for (let i = 0; i < 40; i++) {
    for (const f of ticks) f(0.05, 0); scene.onBeforeRender(renderer, scene, eye, null as never, null as never, null as never); if (!m.visible) left++; if (i % 2 === 0) sun.shadow.updateMatrices(sun); scene.onAfterRender(renderer, scene, eye, null as never, null as never, null as never);
    expect([i, m.visible, long.visible, long.geometry.drawRange.start, long.geometry.drawRange.count]).toEqual([i, true, true, 0, Infinity]);
  }
  expect(left).toBeGreaterThan(20); // it was left out: the test looks at what it says
});

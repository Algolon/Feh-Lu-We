// VIS-03F: first use of a material, before anybody sees it.
//
// The game makes every shader at the start (renderer.compile), but the graphics driver finishes the job only when something is
// really drawn with it. A room with eight materials of its own therefore stopped the picture in the one frame in which it first came
// into view, whether its shapes came from a file or had been there from the start (scripts/room-hitch.mjs).
// On the way to a room this draws ONE triangle a frame of a mesh whose material has not been on screen yet, at its own place, in the
// ordinary picture. The mesh is hidden because walls stand in between; the same walls hide the triangle. Nothing is kept or changed.
// A room that is open to the player but behind their back counts as not drawn either: turning round in the hall is a first view too.
// Those go first, and need no wall: what is outside the picture stays outside it.
import * as THREE from 'three';
import type { GameApi, World } from '../interactions/world';
import { onFrame } from './vegbatch';

export const FIRST = { on: true, near: 26, /** seconds between two looks round */ every: 0.5 };
const key = (m: THREE.Mesh) => `${[m.material].flat().map((x) => x.uuid).join()}${(m as THREE.InstancedMesh).isInstancedMesh ? 'i' : ''}${m.receiveShadow}`;
const drawable = (m: THREE.Mesh) => m.isMesh && !(m as THREE.BatchedMesh).isBatchedMesh && !!m.geometry?.attributes.position?.count && (m.geometry.index?.count ?? 3) >= 3 && m.geometry.drawRange.count >= 3;

export interface FirstDraws { /** How many materials were prepared, and how many are waiting. */ done: number; waiting: number }
/** Starts preparing for this world; free when there is nothing new near. */
export function firstDraws(w: World, g: GameApi): FirstDraws {
  const seen = new Set<string>(), state: FirstDraws = { done: 0, waiting: 0 }, s = new THREE.Sphere(), eye = new THREE.Vector3(); const view = new THREE.Frustum(), pv = new THREE.Matrix4(); let queue: THREE.Mesh[] = [], look = 0, now = 0, busy: (() => void) | null = null, all = true;
  /** On screen in this picture. (Without a camera: everything that is not hidden.) */
  const inView = (m: THREE.Mesh) => m.visible && (all || !m.frustumCulled || view.intersectsObject(m));
  w.onUpdate((dt) => { now += dt; });
  const scan = () => {
    const p = g.playerXZ() as { x: number; z: number; y?: number }; eye.set(p.x, (p.y ?? 0) + 1.6, -p.z); const shown = new Set<THREE.Object3D>(), found = new Map<string, { m: THREE.Mesh; d: number }>();
    w.scene.traverseVisible((o) => { shown.add(o); const m = o as THREE.Mesh; if (drawable(m) && inView(m)) seen.add(key(m)); });
    w.scene.traverse((o) => {
      const m = o as THREE.Mesh; if (!drawable(m) || !m.parent || !shown.has(m.parent) || !m.layers.isEnabled(0)) return; const k = key(m); if (seen.has(k)) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); s.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld); const r = eye.distanceTo(s.center) - s.radius, d = m.visible ? r - FIRST.near * 9 : r;
      if (r < FIRST.near && d < (found.get(k)?.d ?? Infinity)) found.set(k, { m, d });
    });
    queue = [...found.values()].sort((a, b) => b.d - a.d).map((f) => f.m);
  };
  onFrame(w, (camera) => {
    if (!FIRST.on || busy) return; all = !camera; if (camera) view.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    if (now >= look) { look = now + FIRST.every; scan(); }
    let m = queue.pop(); while (m && (inView(m) || seen.has(key(m)))) m = queue.pop(); state.waiting = queue.length; if (!m) return;
    const t = m, q = t.geometry, { start, count } = q.drawRange, cull = t.frustumCulled, was = t.visible, n = (t as THREE.InstancedMesh).count; seen.add(key(t)); state.done++;
    q.setDrawRange(start, 3); t.visible = true; t.frustumCulled = false; if ((t as THREE.InstancedMesh).isInstancedMesh) (t as THREE.InstancedMesh).count = Math.min(1, n);
    busy = () => { q.setDrawRange(start, count); t.visible = was; t.frustumCulled = cull; if ((t as THREE.InstancedMesh).isInstancedMesh) (t as THREE.InstancedMesh).count = n; };
  }, true);
  const prev = w.scene.onAfterRender; w.scene.onAfterRender = function (...a) { busy?.(); busy = null; prev.apply(this, a); };
  w.scene.userData.firstDraws = state; return state;
}

// SHELL-R01: with its door shut, a room still has its own walls, floor and furniture (regions list every room they belong to).
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { World } from '../src/interactions/world';

let w: World;
beforeAll(async () => {
  const ctx: unknown = new Proxy({}, {
    get: (_t, k) => (k === 'measureText' ? () => ({ width: 0 }) : k === 'getImageData' || k === 'createImageData' ? (...a: number[]) => { const [W, H] = a.length > 2 ? [a[2], a[3]] : a; return { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) }; } : () => new Proxy({}, { get: () => () => undefined })),
    set: () => true,
  });
  (globalThis as unknown as { document: unknown }).document = { createElement: () => ({ width: 64, height: 64, getContext: () => ctx }) };
  Object.assign(globalThis, { Path2D: class {}, Image: class {} });
  const { buildEstate } = await import('../src/world/estate');
  const { defaultState } = await import('../src/core/state');
  const noop = () => undefined;
  const g = new Proxy({ state: defaultState(), playerXZ: () => ({ x: 0, y: 0, z: 0 }), playerRadius: 0.32 } as Record<string, unknown>, { get: (t, k: string) => (k in t ? t[k] : noop) });
  const est = buildEstate(g as never); w = est.world; w.rooms = est.extras.rooms ?? null; // as Game does
}, 60000);

/** What stands inside a room is still drawn with every door shut (the room's own regions). */
const drawnIn = (room: string, x: number, y: number, z: number) => {
  const cam = new THREE.PerspectiveCamera(70, 2, 0.1, 400); cam.position.set(x, y + 1.6, -z); cam.updateMatrixWorld();
  w.isOpen = () => false; w.updateCulling(cam.position, cam);
  expect(w.hereRoom).toBe(room);
  return (test: THREE.Box3) => w.scene.children.filter((o) => o.visible && (o as THREE.Mesh).isMesh && triangleIn(o as THREE.Mesh, test)).length;
};
const v = new THREE.Vector3();
function triangleIn(m: THREE.Mesh, b: THREE.Box3) {
  const p = m.geometry.attributes.position; m.updateWorldMatrix(true, false);
  for (let i = 0; i < p.count; i++) if (b.containsPoint(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld))) return true;
  return false;
}
const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => new THREE.Box3(new THREE.Vector3(x0, y0, -z1), new THREE.Vector3(x1, y1, -z0));

describe('SHELL-R01: a shut door hides nothing of the room you are in', () => {
  it('BOSLUST: the headwall stands behind the shut door, seen from the hut, the stair and the cellar', () => {
    for (const [room, x, y, z] of [['hut', 63, 0, 19.1], ['descent', 63, -1.7, 23], ['entry', 63, -3.4, 29.5]] as const)
      expect(drawnIn(room, x, y, z)(box(59.5, 62.3, 0.2, 2.3, 18.1, 18.39)), room).toBeGreaterThan(0);
  });
  it('sauna: floor, benches and stove stay when the glass door is shut', () => {
    const seen = drawnIn('sauna', 134, 0.65, 102);
    expect(seen(box(132.6, 133.3, 1.05, 1.15, 100.7, 103.8)), 'bench').toBeGreaterThan(0);
    expect(seen(box(133.5, 134.5, 1.3, 1.4, 100.2, 100.8)), 'stove').toBeGreaterThan(0);
    expect(seen(box(132.6, 135.4, 0.6, 0.66, 100, 104)), 'floor').toBeGreaterThan(0);
  });
  it('the glass sauna door is no way round: from the hall the outdoors stays off behind shut doors', () => {
    drawnIn('hall', 90, 0.15, 88);
    expect([...w.visibleRooms]).not.toContain('sauna');
  });
});

// VIS-02F/G: inside a room with solid walls only its own openings show the rest of the house; the asset pack fits its sources.
import { beforeAll, describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { World } from '../src/interactions/world';

let w: World;
const at = { x: 0, y: 0, z: 0 }, made: { material: unknown; lights: number }[] = [];
const lit = () => { let n = 0; w.scene.traverseVisible((o) => { if ((o as THREE.PointLight).isPointLight) n++; }); return n; };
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
  const g = new Proxy({ state: defaultState(), playerXZ: () => at, precompile: (m: THREE.Mesh) => made.push({ material: m.material, lights: lit() }), playerRadius: 0.32 } as Record<string, unknown>, { get: (t, k: string) => (k in t ? t[k] : noop) });
  const est = buildEstate(g as never); w = est.world; w.rooms = est.extras.rooms ?? null;
}, 60000);

/** Triangles of a chunk the renderer is asked for (looking from plan x, z along a heading; 0 = north). */
function asked(chunk: string, x: number, z: number, yaw: number, open: string[] = [], on = true) {
  World.closedRooms = on; w.isOpen = (d) => open.includes(d);
  const cam = new THREE.PerspectiveCamera(68, 844 / 390, 0.1, 400); cam.position.set(x, 1.75, -z); cam.rotation.set(0, -yaw, 0, 'YXZ'); cam.updateMatrixWorld();
  w.updateCulling(cam.position, cam); expect(w.hereRoom).toBe('living');
  return w.scene.children.reduce((n, o) => { const m = o as THREE.Mesh; if (!m.visible || !m.isMesh || m.userData.chunk !== chunk) return n; const all = m.geometry.index?.count ?? m.geometry.attributes.position.count, r = m.geometry.drawRange; return n + Math.min(all - r.start, r.count) / 3; }, 0);
}
const W = -Math.PI / 2;

describe('VIS-02F: the living room and what lies behind its walls', () => {
  it('looking at the hearth, most of the hall and the kitchen wing is not drawn; the room itself is', () => {
    for (const c of ['mHall', 'mWing']) { expect(asked(c, 79, 86.7, W, [], false), c).toBeGreaterThan(0); expect(asked(c, 79, 86.7, W), c).toBeLessThan(asked(c, 79, 86.7, W, [], false) / 2); }
    expect(asked('mLiv', 79, 86.7, W)).toBe(asked('mLiv', 79, 86.7, W, [], false));
  });
  it('looking at the hall opening, what shows there is there as before', () => {
    for (const c of ['mHall', 'mWing', 'mIn']) expect(asked(c, 79, 88.5, Math.PI / 2), c).toBeGreaterThan(asked(c, 79, 88.5, Math.PI / 2, [], false) * 0.95);
  });
  it('through the library door only the strip behind the doorway is drawn, and all of it from the doorway', () => {
    for (const c of w.byId.get('door.livLib')!.ignore ?? []) (w.visualPassThrough as Set<unknown>).add(c); // the leaf stands open
    const open = ['door.livLib'], far = asked('mLib', 79, 86, 0, open), all = asked('mLib', 79, 86, 0, open, false);
    expect(far).toBeGreaterThan(0); expect(far).toBeLessThan(all * 0.7);
    expect(asked('mLib', 79, 93.2, 0, open)).toBe(all);
    asked('mLib', 79, 86, 0, open); World.closedRooms = true; // walking on into the library puts everything back
    const cam = new THREE.PerspectiveCamera(68, 2, 0.1, 400); cam.position.set(79, 1.75, -98); cam.updateMatrixWorld(); w.updateCulling(cam.position, cam);
    expect(w.hereRoom).toBe('library');
    for (const o of w.scene.children) if (o.userData.chunk === 'mLib' && (o as THREE.Mesh).isMesh) { expect(o.visible).toBe(true); expect((o as THREE.Mesh).geometry.drawRange.count).toBe(Infinity); }
  });
});

describe('VIS-02G: the packed room', () => {
  it('was made from the sources as they are now (else: node scripts/assets/pack.mjs LB,LD)', () => {
    const at = (f: string) => `src/studio/${f}`, list = /SOURCES = \[([^\]]+)\]/.exec(readFileSync('scripts/assets/pack.mjs', 'utf8'))![1].match(/[\w.]+\.ts/g)!;
    const h = createHash('sha256').update(list.map((f) => readFileSync(at(f), 'utf8')).join(''));
    const b = gunzipSync(readFileSync(at('room.pack'))), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + new DataView(b.buffer, b.byteOffset).getUint32(0, true)))) as { src: string };
    expect(head.src).toBe(h.digest('hex').slice(0, 16));
  });
});

describe('VIS-02G: the shaders for the mushroom grove', () => {
  it('are not made at the start, but one a frame on the way there, each with the grove lights counted', () => {
    const tick = (x: number, z: number, n: number) => { at.x = x; at.z = z; for (let i = 0; i < n; i++) w.update(1 / 30, (clock += 1 / 30)); };
    let clock = 0; made.length = 0;
    expect(lit()).toBe(0); // the first frame ever drawn sees the ordinary number of lights
    tick(90, 60, 10); expect(made.length).toBe(0); expect(lit()).toBe(0);
    tick(179 - 80, 160, 1); expect(made.length).toBeLessThanOrEqual(1);
    tick(179 - 80, 160, 300); expect(made.length).toBeGreaterThan(20); expect(made.every((m) => m.lights === 2)).toBe(true);
    expect(new Set(made.map((m) => m.material)).size).toBe(made.length); expect(lit()).toBe(0);
    tick(179 - 20, 160, 2); const n = made.length; w.scene.traverse((o) => { if ((o as THREE.PointLight).isPointLight) for (let p: THREE.Object3D | null = o; p; p = p.parent) p.visible = p.visible || p.type === 'Group'; });
    expect(lit()).toBe(2); tick(179 - 20, 160, 5); expect(made.length).toBe(n);
  });
});

// The mushroom grove's two lights change the light count, and with it every lit shader. They may not cost anything at the
// start of the game, and the shaders they need are made one at a time on the way there.
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { World } from '../src/interactions/world';

const at = { x: 0, y: 0, z: 0 };
let made: { what: string; lights: number; toTexture: boolean }[] = [];
const lit = (w: World) => { let n = 0; w.scene.traverseVisible((o) => { if ((o as THREE.PointLight).isPointLight) n++; }); return n; };
let build: (estate?: { x: number; z: number }) => World;
beforeAll(async () => {
  const ctx: unknown = new Proxy({}, {
    get: (_t, k) => (k === 'measureText' ? () => ({ width: 0 }) : k === 'getImageData' || k === 'createImageData' ? (...a: number[]) => { const [W, H] = a.length > 2 ? [a[2], a[3]] : a; return { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) }; } : () => new Proxy({}, { get: () => () => undefined })),
    set: () => true,
  });
  (globalThis as { document?: unknown }).document = { createElement: () => ({ width: 64, height: 64, getContext: () => ctx, style: {} }) };
  Object.assign(globalThis, { Path2D: class {}, Image: class {} });
  const { buildEstate } = await import('../src/world/estate');
  const { defaultState } = await import('../src/core/state');
  build = (estate) => {
    const state = defaultState(); if (estate) state.player.estate = { ...estate, y: 0, yaw: 0, pitch: 0 };
    let w: World | null = null;
    const g = new Proxy({ state, playerXZ: () => at, precompile: (m: THREE.Mesh, _s: unknown, toTexture = false) => made.push({ what: [m.material].flat().map((x) => x.uuid).join() + !!(m as THREE.InstancedMesh).isInstancedMesh + !!(m as THREE.BatchedMesh).isBatchedMesh + !!(m as THREE.InstancedMesh).instanceColor + m.receiveShadow, lights: lit(w!), toTexture }), playerRadius: 0.32 } as Record<string, unknown>, { get: (t, k: string) => (k in t ? t[k] : () => undefined) });
    const est = buildEstate(g as never); w = est.world; w.rooms = est.extras.rooms ?? null;
    return w;
  };
}, 60000);

describe('shaders for the mushroom grove', () => {
  it('are not made at the start, but one at a time on the way there, each with the grove lights counted', () => {
    const w = build(); let clock = 0; made = [];
    const tick = (x: number, z: number, n: number) => { at.x = x; at.z = z; for (let i = 0; i < n; i++) w.update(1 / 30, (clock += 1 / 30)); };
    expect(lit(w)).toBe(0); // the first frame ever drawn sees the ordinary number of lights
    tick(90, 60, 10); expect(made.length).toBe(0); expect(lit(w)).toBe(0);
    tick(99, 160, 1); expect(made.length).toBeLessThanOrEqual(1);
    tick(99, 160, 700); const far = [...made]; expect(far.length).toBeGreaterThan(20); expect(far.every((m) => m.lights === 2 && !m.toTexture)).toBe(true);
    expect(new Set(far.map((m) => m.what)).size).toBe(far.length); expect(lit(w)).toBe(0);
    made = []; tick(139, 160, 2); expect(lit(w)).toBe(2); expect(made.length).toBeLessThanOrEqual(2);
    tick(139, 160, 300); expect(made.length).toBeGreaterThan(5); expect(made.every((m) => m.toTexture)).toBe(true); // the vision pass inside the grove draws into a texture
    expect(new Set(made.map((m) => m.what)).size).toBe(made.length); expect(lit(w)).toBe(2);
  }, 60000);
  it('are right from the first frame when the saved game starts at the grove', () => {
    expect(lit(build({ x: 170, z: 150 }))).toBe(2);
    expect(lit(build({ x: 90, z: 60 }))).toBe(0);
  }, 60000);
});

// VIS-06B/C/D: the definitive back hall and landing as measurements. Walking them with the real player is scripts/vis-06-loop.mjs
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';

let backStudy: typeof import('../src/studio/back').backStudy, BACK: typeof import('../src/studio/backFinal').BACK, CONFIGS: Record<string, { study: { hall: { back: string } } }>, b: ReturnType<typeof import('../src/studio/backFinal').backFinal>;
beforeAll(async () => { // the studio draws its small textures on a canvas while loading
  const ctx: unknown = new Proxy({}, { get: (_t, k) => (k === 'getImageData' || k === 'createImageData' ? (...a: number[]) => { const [w, h] = a.length > 2 ? [a[2], a[3]] : a; return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; } : () => ctx), set: () => true });
  (globalThis as unknown as { document: unknown }).document = { createElement: () => ({ width: 64, height: 64, getContext: () => ctx }) }; Object.assign(globalThis, { Path2D: class {}, Image: class {} });
  ({ backStudy } = await import('../src/studio/back')); const f = await import('../src/studio/backFinal'); BACK = f.BACK; b = f.backFinal(); CONFIGS = (await import('../src/review/bench')).CONFIGS as never;
}, 60000);

const luma = (h: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
describe('VIS-06: definitive back hall and landing', () => {
  const door = { x0: 89.5, x1: 90.5, h: 2.25 };
  it('keeps the door to the billiard room inside its wider opening, and the garden behind the closed glass', () => {
    expect(b.billiard.at - b.billiard.w / 2).toBeLessThan(door.x0); expect(b.billiard.at + b.billiard.w / 2).toBeGreaterThan(door.x1); expect(b.billiard.h).toBeGreaterThan(door.h); expect(b.billiard.leaf).toBeTypeOf('function'); expect(b.billiard.clear).toBe(true);
  });
  it('leaves the wall between the washroom and the glass to the painting, and the landing its two walls', () => {
    expect(b.billiard.at - b.billiard.w / 2 - (86.5 + 0.45)).toBeGreaterThan(1.2); // 0.70 m of painting with air on both sides
    expect(b.nook.at + b.nook.w / 2).toBeLessThan(94.92); expect(b.nook.at - b.nook.w / 2 - b.art).toBeGreaterThan(0.85 + 0.5);
  });
  it('is another place than the hall and than itself upstairs: lighter panelling, no shared colour', () => { expect(new Set(Object.values(BACK)).size).toBe(Object.keys(BACK).length); for (const k of ['dado', 'linen'] as const) expect(luma(BACK[k])).toBeGreaterThan(0.55); expect(luma(BACK.white)).toBeGreaterThan(luma(BACK.linen)); });
  it('stands beside the four studies, which stay as they were', () => {
    for (const id of ['A', 'B', 'C', 'M'] as const) { const s = backStudy(id); expect(s.tiled, id).toBeFalsy(); expect(s.rear, id).toBeUndefined(); expect(s.billiard.clear, id).toBeUndefined(); expect(CONFIGS[`V6${id}`].study.hall.back).toBe(id); }
    expect(CONFIGS.V6D.study.hall.back).toBe('D');
  });
  it('ships its own light, as large as the part of the house it lights', () => { const gz = readFileSync('src/studio/achter-licht.bin'); expect(gz.length).toBeLessThan(130_000); expect(gunzipSync(gz).length).toBe(40 * 112 * 22 * 4); });
});

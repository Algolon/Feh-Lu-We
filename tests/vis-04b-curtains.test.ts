// VIS-04B: the curtains that were let fall offline: do the four files hang from the rail, stand on the floor and stay clear of the wall?
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { PAIRS, RAIL, SHAPES, TOP } from '../src/studio/curtainShapes';

describe('VIS-04B: curtains', () => {
  it('are four different falls, and no window has the same one twice', () => {
    expect(SHAPES).toHaveLength(4);
    for (const [a, b] of PAIRS) { expect(a).not.toBe(b); expect(SHAPES[a]).toBeTruthy(); expect(SHAPES[b]).toBeTruthy(); }
    expect(new Set(PAIRS.map((p) => p.join())).size).toBe(PAIRS.length);
  });
  it('hang from the rail to the floor, before the wall, with the weight of a real cloth', () => {
    expect(TOP).toBeLessThan(RAIL.y); expect(RAIL.z).toBeLessThan(0);
    for (const k of SHAPES.keys()) {
      const { out } = JSON.parse(gunzipSync(readFileSync(`scripts/assets/soft/made/curtain-${k}.json.gz`)).toString()) as { out: { level: number; m: { key: string; pos: number[]; ix?: number[] } }[] }, lo = [9, 9, 9], hi = [-9, -9, -9], at: number[][] = [];
      for (const { level, m } of out) if (!level) for (let i = 0; i < m.pos.length; i += 3) { const p = m.pos.slice(i, i + 3); at.push(p); p.forEach((v, a) => { lo[a] = Math.min(lo[a], v); hi[a] = Math.max(hi[a], v); }); }
      expect(lo[1]).toBeGreaterThan(-0.001); expect(lo[1]).toBeLessThan(0.02); // it stands on the floor, not in it and not above it
      expect(hi[1]).toBeGreaterThan(TOP - 0.02); expect(hi[1]).toBeLessThan(RAIL.y); // under the rail
      expect(hi[2]).toBeLessThan(0); expect(lo[2]).toBeGreaterThan(-0.4); // clear of the wall, and not into the room
      const width = (y0: number, y1: number) => { const x = at.filter((p) => p[1] > y0 && p[1] < y1).map((p) => p[0]); return Math.max(...x) - Math.min(...x); };
      expect(width(0, 0.3)).toBeGreaterThan(width(2.4, 2.7) * 0.7); // cloth, not a rolled up pole
    }
  });
});

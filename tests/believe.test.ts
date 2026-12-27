import { describe, expect, it } from 'vitest';
import { believe, carried, type Thing } from '../scripts/believe-core.mjs';
/** A closed box, faces outward: from (x0,y0,z0), size (w,h,d). */
type V = [number, number, number];
const box = (name: string, [x, y, z]: V, [w, h, d]: V, more: Partial<Thing> = {}): Thing => { const P: number[] = [], q = (a: number[], b: number[], c: number[], e: number[]) => P.push(...a, ...b, ...c, ...a, ...c, ...e), v = (i: number, j: number, k: number) => [x + i * w, y + j * h, z + k * d]; q(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)); q(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0)); q(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)); q(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0)); q(v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0)); q(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1)); return { name, pos: Float32Array.from(P), ...more }; };
const table = box('table', [0, 0, 0], [1, 0.7, 1]);
describe('believe', () => {
  it('leaves a box on a table alone', () => expect(believe([table, box('box', [0.4, 0.701, 0.4], [0.2, 0.2, 0.2])])).toEqual([]));
  it('sees a box that hangs over the table', () => expect(believe([table, box('box', [0.4, 0.72, 0.4], [0.2, 0.2, 0.2])])).toMatchObject([{ kind: 'floating', a: 'box', mm: 20 }]));
  it('sees the underside of a die', () => expect(believe([table, box('die', [0.4, 0.701, 0.4], [0.013, 0.013, 0.013])])).toEqual([]));
  it('sees a box in the table and says how deep', () => { const f = believe([table, box('box', [0.4, 0.65, 0.4], [0.2, 0.2, 0.2])]).filter((x) => x.kind === 'through'); expect(f.length).toBeGreaterThan(0); expect(Math.max(...f.map((x) => x.mm))).toBeGreaterThanOrEqual(45); expect(Math.max(...f.map((x) => x.mm))).toBeLessThanOrEqual(55); });
  it('sees a box that would fall off', () => expect(believe([table, box('box', [0.95, 0.701, 0.4], [0.4, 0.2, 0.2])])).toMatchObject([{ kind: 'tipping', a: 'box' }]));
  it('sees that three points carry', () => { const legs = [[0.3, 0.3], [0.6, 0.3], [0.45, 0.6]].map(([x, z]) => box('stool', [x, 0.7, z], [0.004, 0.1, 0.004]).pos), top = box('stool', [0.3, 0.8, 0.3], [0.3, 0.03, 0.3]).pos; expect(believe([table, { name: 'stool', pos: Float32Array.from([...legs, top].flatMap((a) => Array.from(a))) }])).toEqual([]); });
  it('knows a joint by name, and only as deep as the joint is', () => { const j: [RegExp, RegExp, number, string][] = [[/^box$/, /^table$/, 0.06, 'peg']], F = (y: number) => believe([table, box('box', [0.4, y, 0.4], [0.2, 0.2, 0.2])], { allow: j }).filter((x) => !x.allowed); expect(F(0.65)).toEqual([]); expect(F(0.6).length).toBeGreaterThan(0); });
  it('asks no support of what hangs, and no quarrel within the building', () => expect(believe([box('beam', [0, 2, 0], [1, 0.2, 0.2], { house: true, hangs: true }), box('post', [0, 0, 0], [0.2, 2.1, 0.2], { house: true, hangs: true })])).toEqual([]));
  it('hull with room to spare', () => { const P = [[0, 0], [1, 0], [0, 1]]; expect(carried(0.3, 0.3, P)).toBe(true); expect(carried(0.7, 0.7, P)).toBe(false); expect(carried(0, 0, [])).toBe(false); });
});

import { describe, expect, it } from 'vitest';
import { Awake, swapTest, type Swap, type Tools } from '../src/review/swaps';
// A small world with its own clock: nap() moves the time.
function bench() {
  let t = 0; const f: (() => void)[] = [], doc = { hidden: false, addEventListener: (_: string, g: () => void) => f.push(g), removeEventListener: () => {} }, wait: { at: number; go: () => void }[] = [];
  const clock = new Awake(doc as never, () => t), nap = (ms: number) => new Promise<void>((go) => { wait.push({ at: t + ms, go }); });
  const run = async <T>(p: Promise<T>) => { let end = false; void p.finally(() => { end = true; }); for (let i = 0; i < 1e6 && !end; i++) { for (let k = 0; k < 12; k++) await Promise.resolve(); if (end) break; wait.sort((a, b) => a.at - b.at); const w = wait.shift(); if (w) { t = Math.max(t, w.at); w.go(); } } return p; };
  const hide = (v: boolean) => { doc.hidden = v; f.forEach((g) => g()); }, kept: Swap[][] = [];
  const tools = (o: Partial<Tools<'A' | 'B'>> = {}): Tools<'A' | 'B'> => ({ build: async (_id, part) => { part('wereld bouwen'); await nap(5000); }, picture: () => ({ done: () => true, drop: () => {} }), stock: () => ({ n: 1 }), say: () => {}, keep: (a) => { kept.push(structuredClone(a)); }, nap, clock, lost: () => false, ...o });
  return { clock, nap, run, hide, tools, kept, later: (ms: number) => { t += ms; } };
}
describe('PERF-02 memory swaps', () => {
  it('times every part and keeps every swap at once', async () => { const b = bench(), r = await b.run(swapTest(b.tools(), ['A', 'B'])); expect(r.map((s) => s.gestopt)).toEqual([undefined, undefined]); expect(r[0].delen.find((d) => d.deel === 'wereld bouwen')!.ms).toBe(5000); expect(b.kept.some((k) => k.length === 1 && k[0].voorraad)).toBe(true); });
  it('a build that never ends stops the test and loses nothing', async () => { let n = 0; const b = bench(), r = await b.run(swapTest(b.tools({ build: (_i, part) => { part('lichtveld'); return ++n === 4 ? new Promise(() => {}) : b.nap(5000); } }), ['A', 'B', 'A', 'B', 'A'])); expect(r).toHaveLength(4); expect(r[2].voorraad).toBeTruthy(); expect(r[3].gestopt).toBe('na 60 seconden nog bezig met lichtveld'); });
  it('a card that never says it is done stops the test', async () => { const b = bench(), r = await b.run(swapTest(b.tools({ picture: () => ({ done: () => false, drop: () => {} }) }), ['A', 'B'])); expect(r).toHaveLength(1); expect(r[0].gestopt).toContain('wachten op de videokaart'); });
  it('time in the pocket does not count and repeats only that swap', async () => { let n = 0; const b = bench(), r = await b.run(swapTest(b.tools({ build: async (_i, part) => { part('wereld bouwen'); if (++n === 2) { b.hide(true); b.later(103000); b.hide(false); } await b.nap(5000); } }), ['A', 'B', 'A'])); expect(r.map((s) => [s.cfg, !!s.onderbroken])).toEqual([['A', false], ['B', true], ['B', false], ['A', false]]); expect(r[1].weg).toBe(103); expect(r[1].ms).toBeLessThan(7000); expect(r.every((s) => !s.gestopt)).toBe(true); });
  it('an error names the part and keeps the rest', async () => { let n = 0; const b = bench(), r = await b.run(swapTest(b.tools({ build: async (_i, part) => { part('materialen vertalen'); if (++n === 2) throw new Error('kapot'); } }), ['A', 'B', 'A'])); expect(r).toHaveLength(2); expect(r[1].gestopt).toBe('materialen vertalen: kapot'); });
});

import { describe, expect, it } from 'vitest';
import { GF, UF } from '../src/world/layout';
import { end, figures, moved, OLD, STAIR_IDS, stairPlan, topOf } from '../src/review/stairPlans';

// VIS-05A: the three stairs (and one alternative) as measurements, before anything is drawn
describe.each(STAIR_IDS)('stair study %s', (id) => {
  const p = stairPlan(id), f = figures(p);
  it('starts on the hall floor, ends on the gallery, and every part takes over where the last one stopped', () => {
    let y = GF; for (const q of p.flights) { expect(q.y0).toBeCloseTo(y, 6); y = topOf(q); } expect(y).toBeCloseTo(UF, 6);
    for (const l of p.landings) expect(p.flights.some((q) => Math.abs(topOf(q) - l.y) < 1e-6)).toBe(true);
    expect(new Set(p.flights.map((q) => q.rise.toFixed(6))).size).toBe(1); expect(new Set(p.flights.map((q) => q.going)).size).toBe(1);
  });
  it('has steps a person walks easily: rise, going and the step formula', () => { expect(f.rise).toBeLessThanOrEqual(18.8); expect(f.going).toBeGreaterThanOrEqual(22); expect(f.step).toBeGreaterThanOrEqual(57); expect(f.step).toBeLessThanOrEqual(63.5); });
  it('is wide enough for two people and stays in the hall', () => { expect(f.width).toBeGreaterThanOrEqual(1.4); for (const q of p.flights) { const a = [q.from, end(q)]; const [x, z] = q.axis === 'z' ? [q.side, a] : [a, q.side]; expect(Math.min(...x)).toBeGreaterThan(86.8); expect(Math.max(...x)).toBeLessThanOrEqual(95); expect(Math.min(...z)).toBeGreaterThan(86.15); /* clear of the dining room door */ expect(Math.max(...z)).toBeLessThanOrEqual(95.5 + 1e-6); } });
  it('has a place for everybody who saved on the old stair, and leaves everybody else alone', () => {
    for (let z = OLD.z0 + 0.05; z < OLD.z1; z += 0.1) for (const x of [93.3, 94, 94.6]) { const y = GF + (z - OLD.z0) / (OLD.z1 - OLD.z0) * (UF - GF), m = moved(p, { x, y, z }); expect(m).not.toBeNull(); expect(Math.abs(m!.y - y)).toBeLessThan(0.3); }
    expect(moved(p, { x: 90, y: GF, z: 90 })).toBeNull(); expect(moved(p, { x: 80, y: GF, z: 90 })).toBeNull();
  });
});

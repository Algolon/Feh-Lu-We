import { describe, expect, it } from 'vitest';
import { GF, UF } from '../src/world/layout';
import { end, figures, moved, OLD, PASSAGES, sees, STAIR_IDS, stairPlan, topOf } from '../src/review/stairPlans';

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

describe('VIS-05A2: arrival', () => {
  it('keeps the first four studies as they were judged', () => {
    const f = Object.fromEntries((['A', 'B', 'C', 'C2'] as const).map((id) => { const p = stairPlan(id), q = figures(p); return [id, [q.risers, +q.width.toFixed(2), +p.flights[0].from.toFixed(2), +q.free.toFixed(2), p.refined ?? false]]; }));
    expect(f).toEqual({ A: [20, 1.87, 88.7, 2.5, false], B: [19, 2.2, 90.28, 4.08, false], C: [19, 1.5, 91.2, 5, false], C2: [19, 1.5, 91.87, 4.32, false] });
  });
  it('B+: the seat and the cupboard fit under the string and beside each other', () => {
    const p = stairPlan('Bp'), f = p.flights[0], under = (z: number) => f.y0 + f.rise + (z - f.from) / f.going * f.rise - 0.27, [a, e, h] = p.niche!, [c0, c1] = p.cupboard!;
    expect(GF + h + 0.08).toBeLessThan(under(a - 0.05)); expect(GF + 2.09).toBeLessThan(under(c0 - 0.05)); expect(c0).toBeGreaterThan(e + 0.1); expect(c1).toBeLessThan(95.5);
  });
  it('leaves walking room between the smaller runner and the foot of every refined stair', () => { for (const id of ['Bp', 'C2p', 'D'] as const) { const p = stairPlan(id), f = p.flights[0], west = p.wrap ? p.landings[0].x0 - 2 * f.going : f.axis === 'x' ? f.from : f.side[0] - f.flare * f.flareBy!; expect(west - p.rug![1]).toBeGreaterThan(0.7); expect((p.rug![0] + p.rug![1]) / 2).toBeCloseTo(90, 6); } });
  it('every passage stays centred, leaves a door two people can pass, and the wide ones show the foot of the stair from the front door', () => {
    for (const p of Object.values(PASSAGES)) { expect(p.leaf * 2).toBeGreaterThanOrEqual(1.8); expect(p.leaf * 2).toBeLessThanOrEqual(p.w + 1e-9); expect(90 + p.w / 2).toBeLessThan(94.9); }
    const d = stairPlan('D'), west = d.landings[0].x0, foot = d.freeWall[1]; expect(sees(2.4, foot)).toBeLessThan(west); expect(sees(3.4, foot)).toBeGreaterThan(west);
  });
});

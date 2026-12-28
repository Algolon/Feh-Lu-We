import { describe, expect, it } from 'vitest';
import { GF, UF } from '../src/world/layout';
import { HALL, nosing, offOldStair, OLD_STAIR, slope, step } from '../src/world/hallPlan';

// VIS-05B: the definitive hall as measurements. Walking it with the real player is scripts/vis-05-hal-loop.mjs
describe('definitive hall plan', () => {
  it('has one rise from the hall floor to the gallery, three of stone and sixteen of oak', () => {
    expect(HALL.stone + HALL.oak).toBe(HALL.risers); expect(GF + HALL.risers * HALL.rise).toBeCloseTo(UF, 6); expect(step(2).y).toBeCloseTo(HALL.landing.y, 6);
    expect(HALL.rise).toBeLessThan(0.17); expect(2 * HALL.rise + HALL.going).toBeGreaterThan(0.57); expect(2 * HALL.rise + HALL.going).toBeLessThan(0.65);
  });
  it('walks on a slope that joins the low landing and the gallery', () => { expect(slope(HALL.z0 - HALL.going)).toBeCloseTo(HALL.landing.y, 6); expect(slope(HALL.top)).toBeCloseTo(UF, 6); expect(nosing(HALL.top)).toBeCloseTo(UF, 6); });
  it('keeps the passage open for two and centred on the front door', () => { const p = HALL.passage; expect(p.x).toBe(90); expect(p.leaf * 2).toBeGreaterThanOrEqual(1.8); expect(p.leaf * 2).toBeLessThan(p.w); expect(p.leafH).toBeGreaterThan(2.05); });
  it('gives everybody who saved on the old stair a place at the same height', () => {
    const o = OLD_STAIR; for (let z = o.z0 + 0.02; z < o.z1; z += 0.05) for (const x of [o.x0 + 0.1, 94, o.x1 - 0.3]) { const y = GF + (z - o.z0) / (o.z1 - o.z0) * (UF - GF), m = offOldStair({ x, y, z })!; expect(m, `${x} ${z}`).not.toBeNull(); expect(Math.abs(m.y - y)).toBeLessThan(0.36); expect(m.y).toBeGreaterThanOrEqual(GF); expect(m.y).toBeLessThanOrEqual(UF); }
  });
  it('leaves everybody else where they were', () => { for (const p of [{ x: 90, y: GF, z: 90 }, { x: 80, y: GF, z: 90 }, { x: 94, y: UF, z: 97 }, { x: 94, y: GF, z: 85 }, { x: 94, y: 5, z: 90 }, { x: 94, y: -2.6, z: 90 }]) expect(offOldStair(p)).toBeNull(); });
});

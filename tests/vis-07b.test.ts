// VIS-07B: the garden fronts keep to the house, the light versions really are lighter, and the production front is not touched.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { FRONT, front, glassArea } from '../src/studio/facade';
import { light } from '../src/studio/afar';
import { MANOR_WINDOWS } from '../src/world/manorWindowLayout';
import { STUDY } from '../src/core/study';

describe('VIS-07B garden fronts', () => {
  for (const id of ['P', 'Q'] as const) it(`${id}: on the axis, under the string course, between the walls, with stone left between the openings`, () => {
    const f = FRONT[id], [w, e] = f.windows; expect(f.door.at).toBe(90); expect((w.at + e.at) / 2).toBe(90);
    for (const q of f.windows) { expect(q.sill + q.h).toBeCloseTo(f.door.h, 5); expect([87.5, 92.5]).toContain(q.at); expect(MANOR_WINDOWS.some((m) => m.id.startsWith('north') && m.at === q.at)).toBe(true); }
    expect(f.door.h + 0.33).toBeLessThanOrEqual(3.23 + 1e-9); expect(w.at - w.w / 2).toBeGreaterThan(85.08); expect(e.at + e.w / 2).toBeLessThan(94.92);
    expect(f.door.at - f.door.w / 2 - (w.at + w.w / 2)).toBeGreaterThanOrEqual(0.55); expect(f.door.w - 0.11).toBeGreaterThan(1.5); expect(front(id).low).toBe(f.windows[0].sill < 0.62);
  });
  it('more glass from one to the next', () => { expect(glassArea('P')).toBeGreaterThan(8); expect(glassArea('Q')).toBeGreaterThan(glassArea('P') * 1.3); });
  it('the game itself has no other front', () => { expect(STUDY.billiard).toBeNull(); });
});
describe('VIS-07B light versions for a distance', () => {
  it('shares the points and drops what a picture cannot show', () => {
    const g = new THREE.SphereGeometry(0.1, 48, 32), l = light(g, 0.03)!; expect(l.attributes.position).toBe(g.attributes.position); expect(l.index!.count).toBeLessThan(g.index!.count * 0.3); expect(l.index!.count).toBeGreaterThan(60);
  });
  it('leaves alone what is simple already', () => { expect(light(new THREE.BoxGeometry(1, 1, 1), 0.03)).toBeNull(); });
});

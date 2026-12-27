// VIS-03G: what stands wholly behind a wall is not drawn, and nothing else is left out; large shapes in order of place; compact shapes.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { takeApart, WallPicture } from '../src/world/occlusion';
import { compact } from '../src/world/compact';
import type { WallPlane } from '../src/world/openings';

const cam = (aspect = 16 / 9) => { const c = new THREE.PerspectiveCamera(70, aspect, 0.05, 500); c.position.set(0, 1.65, 0); c.lookAt(0, 1.65, -10); c.updateMatrixWorld(true); return c; }; // looks north: plan z = −three z
const wall = (over: Partial<WallPlane> = {}): WallPlane => ({ axis: 'x', f: 5, t: 0.2, a0: -20, a1: 20, y0: -5, y1: 20, holes: [], ...over });
const box = (x: number, y: number, z: number, s = 0.2) => new THREE.Box3(new THREE.Vector3(x - s, y - s, -z - s), new THREE.Vector3(x + s, y + s, -z + s));
const look = (o: WallPlane, open = (_: WallPlane['holes'][number]) => true, c = cam()) => { const p = new WallPicture(); expect(p.begin(c)).toBe(true); p.clear(); p.wall(o, open); p.finish(); return p; };
const door = { a0: -0.5, a1: 0.5, y0: 0, y1: 2.3, door: true };

describe('the picture of the walls', () => {
  it('leaves out what is behind a wall, not what stands before it or sticks through it', () => {
    const p = look(wall()); expect(p.hides(box(0, 1.6, 8))).toBe(true); expect(p.hides(box(0, 1.6, 3))).toBe(false);
    expect(p.hides(box(0, 1.6, 5, 0.4))).toBe(false); expect(p.hides(box(0, 1.6, -3))).toBe(true); // behind the viewer
  });
  it('sees through an open door, not through a shut one', () => {
    const o = wall({ holes: [door] }); expect(look(o).hides(box(0, 1.6, 8))).toBe(false); expect(look(o).hides(box(4, 1.6, 8))).toBe(true);
    const shut = look(o, () => false); expect(shut.hides(box(0, 1.6, 8))).toBe(true); expect(shut.hides(box(0, 1.6, 5.05, 0.04))).toBe(false); // the leaf itself, within the wall
  });
  it('never hides anything a line of sight can reach: 4000 places against the exact answer', () => {
    const o = wall({ a0: -3, a1: 4, y0: 0, y1: 3, holes: [door, { a0: 1.2, a1: 1.24, y0: 0.5, y1: 2, door: false }] }), c = cam(), p = look(o, undefined, c), v = new THREE.Vector3(); let s = 11, hidden = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 4000; i++) {
      const b = box(rnd() * 16 - 8, rnd() * 6 - 1, 5.6 + rnd() * 9, 0.02 + rnd() * 0.3); if (!p.hides(b)) continue; hidden++;
      for (let k = 0; k < 27; k++) { // none of these points may be in the picture and in the open
        v.set(k % 3 / 2, (k / 3 | 0) % 3 / 2, (k / 9 | 0) / 2).multiply(b.getSize(new THREE.Vector3())).add(b.min); const n = v.clone().project(c); if (Math.abs(n.x) > 1 || Math.abs(n.y) > 1) continue;
        const f = 4.9 / -v.z, x = v.x * f, y = 1.65 + (v.y - 1.65) * f, inHole = o.holes.some((h) => x > h.a0 && x < h.a1 && y > h.y0 && y < h.y1); expect(x >= o.a0 && x <= o.a1 && y >= o.y0 && y <= o.y1 && !inHole).toBe(true);
      }
    }
    expect(hidden).toBeGreaterThan(800); // and it does do something
  });
  it('keeps the last picture while the camera stands still', () => { const p = new WallPicture(), c = cam(); expect(p.begin(c)).toBe(true); expect(p.begin(c)).toBe(false); c.rotation.y += 0.01; c.updateMatrixWorld(true); expect(p.begin(c)).toBe(true); });
});

/** A long row of loose tiles, as the generators make them. */
function row(n: number) {
  const p: number[] = [], q: number[] = [], u: number[] = [], c: number[] = []; for (let i = 0; i < n; i++) { const x = (i * 37 % n) / n * 40; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { p.push(x + a * 0.01, b * 0.01, 0); q.push(0, 0, 1); u.push(a, b); c.push(0.25, 0.5, 1); } }
  const g = new THREE.BufferGeometry(); for (const [k, v, m] of [['position', p, 3], ['normal', q, 3], ['uv', u, 2], ['color', c, 3]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(v, m)); return g;
}
const corners = (g: THREE.BufferGeometry) => { const x = g.index, P = g.attributes.position, U = g.attributes.uv, out: string[] = []; for (let i = 0; i < (x?.count ?? P.count); i += 3) out.push([0, 1, 2].map((k) => { const j = x ? x.getX(i + k) : i + k; return [P.getX(j), P.getY(j), P.getZ(j), U.getX(j), U.getY(j)].join(); }).join('|')); return out; };

it('takes a large shape apart by place: the same triangles, every run within its own box', () => {
  const g = row(2000), was = corners(g).sort(), parts = takeApart(g)!; expect(parts.length).toBeGreaterThan(8); expect(corners(g).sort()).toEqual(was);
  let at = 0; for (const q of parts) { expect(q.from).toBe(at); at = q.to; const P = g.attributes.position; for (let i = q.from; i < q.to; i++) { const x = P.getX(g.index!.getX(i)); expect(x >= q.box.min.x - 1e-4 && x <= q.box.max.x + 1e-4).toBe(true); } } expect(at).toBe(g.index!.count);
  for (let i = 1; i < parts.length; i++) expect(parts[i].box.min.x).toBeGreaterThan(parts[i - 1].box.min.x); expect(takeApart(row(100))).toBeNull(); // small ones stay as they are
});

it('compact: the same triangles in the same order, in little over half of the bytes at the least; odd shapes are left alone', () => {
  const g = row(2000), was = corners(g), size = (q: THREE.BufferGeometry) => Object.values(q.attributes).reduce((n, a) => n + ((a as THREE.InterleavedBufferAttribute).data?.array ?? a.array).byteLength, q.index?.array.byteLength ?? 0), before = size(g); expect(compact(g)).toBe(true);
  expect(corners(g)).toEqual(was); expect(size(g)).toBeLessThan(before * 0.55); expect(g.attributes.normal.getZ(5)).toBeCloseTo(1, 2); expect(compact(g)).toBe(false);
  const odd = row(10); odd.setAttribute('extra', new THREE.Float32BufferAttribute(new Float32Array(60), 1)); expect(compact(odd)).toBe(false);
});

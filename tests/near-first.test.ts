import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { boxOf, NearFirst, type Item } from '../src/core/nearFirst';

const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 1.6, 0); cam.updateMatrixWorld();
const make = () => { let sort: ((a: Item, b: Item) => number) | null = null; const r = { info: { render: { frame: 1 } }, setOpaqueSort(f: typeof sort) { sort = f; } }; const n = new NearFirst(r as unknown as THREE.WebGLRenderer, () => cam); return { r, n, get sort() { return sort; } }; };
let id = 0;
const item = (o: THREE.Mesh, extra: Partial<Item> = {}): Item => { o.updateMatrixWorld(); return { id: id++, object: o, material: o.material as THREE.Material, groupOrder: 0, renderOrder: o.renderOrder, ...extra }; };
const block = (z: number, size = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshBasicMaterial()); m.position.z = z; return m; };

describe('near to far (VIS-05G)', () => {
  it('draws near parts first, the room around you after what stands in it, and the sky last', () => {
    const t = make(); t.n.set(true);
    const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 8, 6), new THREE.MeshBasicMaterial({ depthWrite: false })); sky.renderOrder = -10;
    const far = item(block(-9)), near = item(block(-2)), shell = item(block(0, 30)), dome = item(sky), late = item(block(-1), { renderOrder: 4 });
    expect([dome, late, shell, far, near].sort(t.sort!)).toEqual([near, shell, far, late, dome]);
  });
  it('keeps the order a part asks for itself', () => {
    const t = make(); t.n.set(true); const first = item(block(-9), { renderOrder: -1 }), near = item(block(-1));
    expect([near, first].sort(t.sort!)).toEqual([first, near]);
  });
  it('gives three.js its own order back', () => { const t = make(); t.n.set(true); t.n.set(false); expect(t.sort).toBeNull(); });
  it('follows a part that moves, once per picture', () => {
    const t = make(); t.n.set(true); const a = block(-2), b = block(-5), x = item(a), y = item(b); expect(t.sort!(x, y)).toBeLessThan(0);
    a.position.z = -20; a.updateMatrixWorld(); expect(t.sort!(x, y)).toBeLessThan(0); t.r.info.render.frame++; expect(t.sort!(x, y)).toBeGreaterThan(0);
  });
  it('leaves no box behind on the geometry', () => { const m = block(-2); expect(boxOf(m).max.x).toBe(0.5); expect(m.geometry.boundingBox).toBeNull(); });
});

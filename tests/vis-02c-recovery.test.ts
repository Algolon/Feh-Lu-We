// VIS-02C: the recovery may only skip what cannot be seen, or simplify what is a few pixels large.
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { addEnvironment } from '../src/world/env';
import * as THREE from 'three';
import { World } from '../src/interactions/world';
import { makeDoor } from '../src/interactions/props';
import { Batcher } from '../src/world/kit';
import { CLIMBER_WALLS, climberLeafGeo, climberLeafLevels } from '../src/world/exteriorGreenery';
import { lionHeadSculptGeometry } from '../src/world/lionKnocker';
import { LION_LODS } from '../src/world/lionSculptLods';

const eye = (x: number, z: number, y = 1.65) => new THREE.Vector3(x, y, -z);
const boxAt = (x: number, z: number, r: number, h: number) => new THREE.Box3(new THREE.Vector3(x - r, 0, -z - r), new THREE.Vector3(x + r, h, -z + r));
const house = () => { const w = new World('estate'); w.solid = new THREE.Box3(new THREE.Vector3(72, 0, -110), new THREE.Vector3(108, 6, -80)); return w; };
afterEach(() => { World.recover = true; });

// a minimal 2D canvas so the art-kit textures can be built under node (nothing is drawn or uploaded)
beforeAll(() => {
  const ctx: unknown = new Proxy({}, {
    get: (_t, k) => (k === 'measureText' ? () => ({ width: 0 }) : () => new Proxy({}, { get: () => () => undefined })),
    set: () => true,
  });
  (globalThis as unknown as { document: unknown }).document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
});

describe('VIS-02C behindSolid', () => {
  it('hides a tree only when every sight line to it enters the house', () => {
    const w = house();
    expect(w.behindSolid(eye(90, 60), boxAt(90, 118, 3, 8))).toBe(true);
    expect(w.behindSolid(eye(90, 60), boxAt(90, 140, 3, 25))).toBe(false); // its crown rises over the eaves
    expect(w.behindSolid(eye(90, 60), boxAt(40, 105, 3, 8))).toBe(false); // beside the house
    expect(w.behindSolid(eye(90, 60), boxAt(90, 70, 3, 8))).toBe(false); // in front of it
  });
  it('agrees with ray casting for random trees and eyes, also after the camera moved 0.3 m', () => {
    const w = house(), s = w.solid!, ray = new THREE.Ray(), hit = new THREE.Vector3(); let hidden = 0, seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 4000; i++) {
      const a = rnd() * 6.283, d = 24 + rnd() * 40, e = eye(90 + Math.cos(a) * d, 95 + Math.sin(a) * d);
      const b = boxAt(50 + rnd() * 80, 55 + rnd() * 80, 1 + rnd() * 3, 2 + rnd() * 9);
      if (!w.behindSolid(e, b)) continue; hidden++;
      const moved = e.clone().add(new THREE.Vector3(Math.cos(a * 3) * 0.29, 0, Math.sin(a * 3) * 0.29));
      for (let k = 0; k < 12; k++) {
        const q = new THREE.Vector3(b.min.x + rnd() * (b.max.x - b.min.x), b.min.y + rnd() * (b.max.y - b.min.y), b.min.z + rnd() * (b.max.z - b.min.z));
        ray.set(moved, q.clone().sub(moved).normalize());
        expect(ray.intersectBox(s, hit) && hit.distanceTo(moved) <= q.distanceTo(moved) + 1e-6).toBe(true);
      }
    }
    expect(hidden).toBeGreaterThan(150);
  });
  it('keeps a tree that shows through two openings in line, and only that one', () => {
    const w = house(), door = (z: number, x = 90) => ({ door: `d${z}${x}`, x, y: 1.6, z, r: 0.9 }), e = eye(90, 70);
    w.exteriorDoors.push(door(80)); expect(w.behindSolid(e, boxAt(90, 118, 1, 4))).toBe(true); // one opening shows a room, not the garden
    const v = house(); v.exteriorDoors.push(door(80), door(110));
    expect(v.behindSolid(e, boxAt(90, 118, 1, 4))).toBe(false);
    expect(v.behindSolid(e, boxAt(100, 118, 1, 4))).toBe(true);
    const u = house(); u.exteriorDoors.push(door(80), door(110, 104)); expect(u.behindSolid(e, boxAt(90, 118, 1, 4))).toBe(true); // not in line
  });
  it('lets an inner wall close the view, a doorway in it open it again', () => {
    const e = eye(90, 70), b = boxAt(90, 118, 1, 4), make = (gap: boolean) => {
      const w = house(); for (const z of [80, 110]) w.exteriorDoors.push({ door: `d${z}`, x: 90, y: 1.6, z, r: 0.9 });
      if (gap) { w.col.addBox(72, 89.5, 94.9, 95.1, 0, 3.1, { occludes: true }); w.col.addBox(90.4, 108, 94.9, 95.1, 0, 3.1, { occludes: true }); } else w.col.addBox(72, 108, 94.9, 95.1, 0, 3.1, { occludes: true });
      return w; };
    const shut = make(false); expect(shut.behindSolid(e, b)).toBe(false); // not looked at to the end yet: drawn
    let n = 0; while (!shut.behindSolid(eye(90, 70 - 0.01 * ++n), b) && n < 20); expect(n).toBeLessThan(5);
    const gap = make(true); for (let k = 0; k < 6; k++) expect(gap.behindSolid(eye(90, 70 - 0.01 * k), b)).toBe(false);
  });
  it('never hides a point that a straight line through two openings reaches', () => {
    const w = house(), s = w.solid!; let seed = 11, through = 0; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const x of [76, 84, 90, 97, 104]) for (const z of [80, 110]) w.exteriorDoors.push({ door: `${x}${z}`, x, y: 1.6, z, r: 0.9 });
    for (const z of [85, 95, 105]) for (const x of [72, 108]) w.exteriorDoors.push({ door: `${x}${z}`, x, y: 1.6, z, r: 0.9 });
    for (let i = 0; i < 60000; i++) { // aim from outside through an opening and follow the line out at the other side
      const a = rnd() * 6.283, d = 20 + rnd() * 25, e = eye(90 + Math.cos(a) * d, 95 + Math.sin(a) * d), o = w.exteriorDoors[Math.floor(rnd() * w.exteriorDoors.length)];
      if (s.containsPoint(e)) continue;
      const wall = o.z === 80 || o.z === 110, to = new THREE.Vector3(o.x + (wall ? (rnd() - 0.5) * 1.8 : 0), 0.2 + rnd() * 2.6, -o.z + (wall ? 0 : (rnd() - 0.5) * 1.8)).sub(e), at = (t: number) => e.clone().addScaledVector(to, t);
      const hit = w.exteriorDoors.some((q) => { if (q === o) return false; const on = q.z === 80 || q.z === 110, t = on ? (-q.z - e.z) / to.z : (q.x - e.x) / to.x, p = at(t); return t > 1 && Math.abs(on ? p.x - q.x : -p.z - q.z) < 0.9 && p.y > 0.2 && p.y < 2.8; });
      if (!hit) continue;
      const p = at(1 + (45 + rnd() * 10) / to.length()); if (s.containsPoint(p) || p.y < 0) continue; through++;
      expect(w.behindSolid(e, new THREE.Box3(p.clone().addScalar(-0.5), p.clone().addScalar(0.5)))).toBe(false);
    }
    expect(through).toBeGreaterThan(300);
  });
  it('is off with shadow maps, inside the house and with the comparison switch', () => {
    const w = house(), b = boxAt(90, 118, 3, 8), e = eye(90, 60);
    w.shadows = true; expect(w.behindSolid(e, b)).toBe(false); w.shadows = false;
    w.hereRoom = 'hall'; expect(w.behindSolid(e, b)).toBe(false); w.hereRoom = 'out';
    World.recover = false; expect(w.behindSolid(e, b)).toBe(false);
  });
});

describe('VIS-02C ivy behind its own wall', () => {
  const behind = (e: THREE.Vector3, f: 'W' | 'N') => (new World('estate') as unknown as { behindWall: (e: THREE.Vector3, w: unknown) => boolean }).behindWall(e, CLIMBER_WALLS[f]);
  it('is hidden from the forecourt and drawn from its own side and along the wall', () => {
    expect(behind(eye(90, 60), 'N')).toBe(true);
    expect(behind(eye(90, 60), 'W')).toBe(true);
    expect(behind(eye(66, 95), 'W')).toBe(false);
    expect(behind(eye(90, 125), 'N')).toBe(false);
    expect(behind(eye(72.6, 60), 'W')).toBe(false); // grazing: the sight line passes the corner
  });
});

describe('VIS-02C aboveSill', () => {
  it('keeps every triangle, puts those reaching over the sill first and draws only them from the grounds', () => {
    const w = house(), g = new THREE.PlaneGeometry(4, 4, 60, 60).toNonIndexed().translate(0, 5, 0), n = g.attributes.position.count;
    const key = (geo: THREE.BufferGeometry) => { const p = geo.attributes.position, o: string[] = []; for (let i = 0; i < p.count; i += 3) o.push([0, 1, 2].map((k) => `${p.getX(i + k)},${p.getY(i + k)}`).join('|')); return o; };
    const before = key(g).sort(), m = new THREE.Mesh(g); m.userData.chunk = 'mUpE'; w.scene.add(m);
    w.aboveSill(['mUpE'], 4.0);
    expect(key(g).sort()).toEqual(before);
    w.updateCulling(eye(90, 60)); const cut = g.drawRange.count; expect(cut).toBeLessThan(n);
    const p = g.attributes.position; for (let i = cut; i < n; i++) expect(p.getY(i)).toBeLessThanOrEqual(4.0);
    w.updateCulling(eye(90, 60, 4.6)); expect(g.drawRange.count).toBe(Infinity); // an eye above the sill can look down
  });
});

describe('VIS-02C distance detail', () => {
  it('swaps a batch by distance with hysteresis and restores it', () => {
    const w = house(), b = new Batcher(), near = new THREE.SphereGeometry(0.2, 32, 24), far = new THREE.SphereGeometry(0.2, 8, 6), mat = new THREE.MeshBasicMaterial();
    near.userData.lod = { levels: [far], from: [5] }; b.add(mat, near, new THREE.Matrix4(), '#fff'); b.add(mat, new THREE.BoxGeometry(), new THREE.Matrix4(), '#fff');
    const [m] = b.build(w.scene); w.setupCulling(); const full = m.geometry;
    const count = () => m.geometry.attributes.position.count / 3;
    expect(count()).toBe(near.index!.count / 3 + 12);
    w.updateCulling(new THREE.Vector3(0, 0, 5.4)); expect(m.geometry).toBe(full);
    w.updateCulling(new THREE.Vector3(0, 0, 5.6)); expect(count()).toBe(far.index!.count / 3 + 12);
    w.updateCulling(new THREE.Vector3(0, 0, 4.8)); expect(m.geometry).not.toBe(full);
    w.updateCulling(new THREE.Vector3(0, 0, 4.2)); expect(m.geometry).toBe(full);
  });
  it('the ivy leaf keeps the authored outline exactly until its far level', () => {
    const outline = (g: THREE.BufferGeometry) => { const p = g.attributes.position, s = new Set<string>(); for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i)) < 1e-6) s.add(`${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)}`); return [...s].sort(); };
    const [near, mid, far] = climberLeafLevels(), full = climberLeafGeo();
    expect(outline(near)).toEqual(outline(full)); expect(outline(mid)).toEqual(outline(full));
    expect(far.attributes.position.count).toBeLessThan(mid.attributes.position.count);
  });
  it('the knocker levels index the authored sculpt', () => {
    const n = lionHeadSculptGeometry().attributes.position.count, sizes = LION_LODS.map((d) => { const a = new Uint16Array(Uint8Array.from(atob(d), (c) => c.charCodeAt(0)).buffer); expect(Math.max(...a)).toBeLessThan(n); return a.length / 3; });
    expect(sizes).toEqual([6000, 900]);
  });
});

describe('VIS-02C sun shadow indoors', () => {
  it('draws every frame outdoors and every fourth frame indoors, never without a map', () => {
    const w = new World('estate'), e = addEnvironment(w, false), s = e.sun.shadow, at = new THREE.Vector3(80, 1.8, -88);
    e.setShadows(true, 1024); e.update(0, at, 0); expect(s.autoUpdate).toBe(true);
    e.update(0, at, 0.99); expect(s.autoUpdate).toBe(false); expect(s.needsUpdate).toBe(true); // no map yet: draw at once
    s.map = new THREE.WebGLRenderTarget(4, 4) as never; let drawn = 0;
    for (let i = 0; i < 40; i++) { s.needsUpdate = false; e.update(0, at, 1); if (s.needsUpdate) drawn++; }
    expect(drawn).toBe(10);
    e.update(0, at, 0.5); expect(s.autoUpdate).toBe(true); w.dispose();
  });
});

describe('VIS-02C doors on their way', () => {
  it('a doorway stays in view until its leaf is shut, and shows from the first moment the leaf moves', () => {
    const w = new World('estate'), open: Record<string, boolean> = {};
    const g = { state: { open, unlocked: [] as string[] }, playerXZ: () => ({ x: 0, y: 0, z: 0 }), playerRadius: 0.3 };
    makeDoor(w, g as never, { id: 'door.t', x: 50, z: 50, dir: 'x+', width: 1, height: 2.2, y0: 0, swing: 1 });
    w.isOpen = (d) => open[d] === true;
    const leaf = [...w.byId.get('door.t')!.ignore!][0], step = (n: number) => { for (let i = 0; i < n; i++) w.update(0.05, 0); };
    w.syncAll(); expect(w.doorShows('door.t')).toBe(false); // starts shut
    open['door.t'] = true; w.syncAll();
    expect(w.visualPassThrough.has(leaf)).toBe(true); // its collider still stands, the view goes past it
    step(30); expect([w.doorShows('door.t'), w.ajar.size, w.visualPassThrough.has(leaf)]).toEqual([true, 0, false]);
    open['door.t'] = false; w.syncAll();
    step(3); expect(w.isOpen('door.t')).toBe(false); expect(w.doorShows('door.t')).toBe(true); // halfway
    step(30); expect([w.doorShows('door.t'), w.visualPassThrough.has(leaf)]).toEqual([false, false]);
  });
});

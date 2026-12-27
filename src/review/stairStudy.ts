// VIS-05A: the stair studies of stairPlans.ts, built over the finished world of the review build, to look at and to walk on. Simple forms and one
// neutral set of colours for every study; colliders, ramps and floors are the real ones. A version applied again takes the study away.
import * as THREE from 'three';
import { artMats } from '../world/artkit';
import { balustrade, type Ctx, segBox } from '../world/arch';
import { wainscot } from '../world/d3a';
import { propMats } from '../world/propkit';
import { rug } from '../world/furniture';
import { OAK } from '../world/hallJoinery';
import { Batcher, boxMM, getKit, planMatrix } from '../world/kit';
import { CEIL, GF, UF } from '../world/layout';
import type { CollisionWorld } from '../player/collision';
import { lampParts, sideboardParts } from '../studio/families';
import { cutOldStair, each, same } from './hallStudy';
import { fineStair, type Look } from './stairFine';
import { end, type Flight, nose, OLD, stairPlan, type StairId, topOf } from './stairPlans';

/** VIS-05A2: 'stof' hints at the materials (oak, lime white, natural stone, brass, a woven runner); 'neutraal' is the set of tones VIS-05A was judged in. */
export type Tones = 'neutraal' | 'stof';
const LOOKS: Record<Tones, Look & { volume: string }> = {
  neutraal: { tread: '#a98c68', riser: '#d9d3c7', rail: '#8a7155', panel: '#a08a6c', field: '#d9d3c7', stone: '#cbc5b9', cloth: null, metal: '#b9a57c', volume: '#c3beb4' },
  stof: { tread: '#93683f', riser: '#e9e3d5', rail: '#8a5a34', panel: OAK, field: '#ece4d2', stone: '#d8cbb1', cloth: ['#7a2f2a', '#27374a', '#b98a3c'], metal: '#c9a14e', volume: '#6d4a2c' },
};
export function stairStudy(scene: THREE.Object3D, col: CollisionWorld, id: StairId, tones: Tones = 'neutraal') {
  const LOOK = LOOKS[tones], WOOD = LOOK.tread, PALE = LOOK.riser, RAIL = LOOK.rail, VOL = LOOK.volume;
  const p = stairPlan(id), b = new Batcher(), K = getKit().M, M = artMats(), group = new THREE.Group(); group.name = 'stairStudy';
  const c = { b, k: getKit(), chunk: 'study', col: { addBox() {}, addRamp() {}, addFloor() {}, addCircle() {} } } as unknown as Ctx, o = { chunk: 'study', jitter: 0.02, uv: 1.1 };
  const B = (mat: THREE.Material, tone: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => boxMM(b, mat, tone, Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1), o);
  // ---- the old stair goes: its picture, its solids, its slope, and the balustrade of the upper landing that is made anew
  cutOldStair(scene);
  for (const q of col.colliders) if (q.kind === 'box' && (q.tag === 'railing.S01' || (q.minX === OLD.x0 && q.maxX === OLD.x1 && q.minZ >= OLD.z0 - 0.01 && q.maxZ <= OLD.z1 + 0.01) || (q.minX === 86.8 && q.maxX === 93 && Math.abs(q.minZ - 95.42) < 0.01 && q.minY === UF))) q.enabled = false;
  { const i = col.ramps.findIndex((r) => r.minX === OLD.x0 && r.minZ === OLD.z0); if (i < 0) throw new Error('old stair not found'); col.ramps.splice(i, 1); }
  // ---- flights
  const box = (f: Flight, a0: number, a1: number, s0: number, s1: number): [number, number, number, number] => (f.axis === 'z' ? [s0, s1, Math.min(a0, a1), Math.max(a0, a1)] : [Math.min(a0, a1), Math.max(a0, a1), s0, s1]);
  if (p.refined) fineStair(b, c, col, p, LOOK); else for (const f of p.flights) {
    const [s0, s1] = f.side, tread = (mat: THREE.Material, t: string, y0: number, y1: number, a0: number, a1: number, e0 = s0, e1 = s1) => { const [x0, x1, z0, z1] = box(f, a0, a1, e0, e1); B(mat, t, x0, x1, y0, y1, z0, z1); };
    for (let i = 0; i < f.risers - 1; i++) {
      const a = f.from + f.dir * i * f.going, e = a + f.dir * f.going, y = f.y0 + f.rise * (i + 1), wide = i < f.flare ? (f.flare - i) * 0.28 : 0, back = i < f.flare ? a + f.dir * f.going * 1.4 : e;
      tread(M.paint, PALE, GF, y - 0.045, a, back, s0 - wide); tread(K.wood, WOOD, y - 0.045, y, a - f.dir * 0.03, back, s0 - wide - (f.open.includes('lo') ? 0.02 : 0), s1 + (f.open.includes('hi') ? 0.02 : 0));
      if (wide) { for (const [r, y0, h, t, m] of [[f.going * 0.72, GF, y - 0.045 - GF, PALE, M.paint], [f.going * 0.72 + 0.03, y - 0.045, 0.045, WOOD, K.wood]] as const) { const g = new THREE.CylinderGeometry(r, r, h, 20); b.add(m, g, planMatrix(s0 - wide, y0 + h / 2, a + f.going * 0.68), t, 'study', false, 0); }
        col.addFloor(s0 - wide - 0.2, s0, a, back, y); }
      col.addBox(...box(f, a, e, s0, s1), GF, y);
    }
    { const [x0, x1, z0, z1] = box(f, f.from - f.dir * f.going, end(f), s0, s1); col.addRamp({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, axis: f.axis, a: f.from - f.dir * f.going, ya: f.y0, b: end(f), yb: topOf(f) }); }
    const lo = f.from + f.dir * f.flare * f.going * 0.9, P = (s: number, a: number, y: number): [number, number, number] => (f.axis === 'z' ? [s, y, a] : [a, y, s]);
    for (const k of f.open) { const s = k === 'lo' ? s0 : s1, side = k === 'lo' ? -1 : 1;
      segBox(c, K.wood, RAIL, P(s - side * 0.01, lo, nose(f, lo) - 0.13), P(s - side * 0.01, end(f), topOf(f) - 0.13), 0.05, 0.34);
      balustrade(c, f.axis, s - side * 0.03, lo, end(f), nose(f, lo) - 0.02, topOf(f) - 0.02, RAIL, 0.95, 0.145);
      const [x0, x1, z0, z1] = box(f, lo, end(f), s, s + side * 0.12); col.addBox(x0, x1, z0, z1, GF, topOf(f) + 1.1, { tag: 'railing.S01' }); }
    if (!f.open.includes('hi') && f.axis === 'z') { segBox(c, K.wood, RAIL, P(s1 - 0.07, f.from, nose(f, f.from) + 0.9), P(s1 - 0.07, end(f), topOf(f) + 0.9), 0.05, 0.05); segBox(c, K.wood, RAIL, P(s1 - 0.02, f.from, nose(f, f.from) - 0.02), P(s1 - 0.02, end(f), topOf(f) - 0.02), 0.04, 0.3); }
  }
  // ---- landings, the new piece of gallery, level balustrades
  if (!p.refined) for (const l of p.landings) { B(M.paint, PALE, l.x0, l.x1, GF, l.y - 0.045, l.z0, l.z1); B(K.wood, WOOD, l.x0 - 0.02, l.x1, l.y - 0.045, l.y, l.z0 - 0.02, l.z1); col.addFloor(l.x0, l.x1, l.z0, l.z1, l.y); col.addBox(l.x0, l.x1, l.z0, l.z1, GF, l.y); }
  if (p.deck) { const d = p.deck; B(K.wood, WOOD, d.x0, d.x1, UF - 0.045, UF, d.z0, d.z1); B(M.paint, PALE, d.x0, d.x1, CEIL - 0.03, UF - 0.045, d.z0, d.z1); col.addFloor(d.x0, d.x1, d.z0, d.z1, UF); col.addOccluder(d.x0, d.x1, d.z0, d.z1, CEIL, UF); }
  for (const g of p.guards) { balustrade(c, g.axis, g.at, g.a0, g.a1, g.y, g.y, RAIL, 1, 0.16); if (g.axis === 'x') col.addBox(g.a0, g.a1, g.at - 0.08, g.at + 0.08, g.y, g.y + 1.6); else col.addBox(g.at - 0.08, g.at + 0.08, g.a0, g.a1, g.y, g.y + 1.6); }
  if (p.wall) { B(M.paint, PALE, p.wall.x0, p.wall.x1, GF, CEIL - 0.03, p.wall.z - 0.02, p.wall.z + 0.1); col.addBox(p.wall.x0, p.wall.x1, p.wall.z - 0.06, p.wall.z + 0.1, GF, CEIL, { occludes: true }); }
  // ---- what carries the gallery: a beam under its edge, a post where the stair meets it, struts from the west wall. No post in the room.
  B(M.timber, RAIL, 85.08, E, CEIL - 0.34, CEIL - 0.02, 95.5, 95.74); B(M.timber, RAIL, p.post - 0.02, p.post + 0.2, GF, CEIL - 0.34, 95.52, 95.74); col.addBox(p.post - 0.02, p.post + 0.2, 95.52, 95.74, GF, CEIL);
  B(M.timber, RAIL, 85.08, 85.26, GF, CEIL - 0.34, 95.52, 95.74); B(M.timber, RAIL, 86.62, 86.8, CEIL - 0.26, CEIL - 0.02, 84.08, 95.5);
  for (const z of [84.3, 86.78, 90.22, 92.8, 95.62]) { B(M.timber, RAIL, 85.08, 86.7, CEIL - 0.2, CEIL - 0.02, z - 0.07, z + 0.07); segBox(c, M.timber, RAIL, [85.12, CEIL - 0.95, z], [86.1, CEIL - 0.16, z], 0.11, 0.12); }
  // ---- the free wall: the house's own dado, and a plain volume where something could stand
  const [w0, w1] = p.freeWall, len = Math.min(1.6, (w1 - w0) * 0.45), mid = (w0 + w1) / 2 + 0.1; wainscot(c, GF, [{ axis: 'z', f: E, dir: -1, a0: w0, a1: w1 + (p.refined ? 0.015 : -0.02) }], OAK);
  if (tones === 'stof') { const put = (P: { mat: THREE.Material; color: THREE.ColorRepresentation; g: THREE.BufferGeometry }[], x: number, y: number, z: number) => { for (const q of P) b.add(q.mat, q.g, planMatrix(x, y, z, -Math.PI / 2), q.color, 'study', false, 0); }; // a side table of the house's own, with a lamp, in place of the plain volume
    put(sideboardParts({ w: len, d: 0.42, h: 0.86, e: 0.004, wood: VOL, bays: 2 }), E - 0.26, GF, mid); const l = lampParts('jar', '#3d5a72', 0.003, 1.1); put(l.body, E - 0.26, GF + 0.86, mid + len * 0.3); b.add(K.glow, l.shade, planMatrix(E - 0.26, GF + 0.86, mid + len * 0.3, -Math.PI / 2), '#ffdf9e', 'study', false, 0);
  } else B(M.paint, VOL, E - 0.44, E - 0.02, GF, GF + 0.86, mid - len / 2, mid + len / 2); col.addBox(E - 0.44, E, mid - len / 2, mid + len / 2, GF, GF + 0.9);
  if (p.rug) { const [x0, x1, z0, z1] = p.rug, was = propMats().rug; each(scene, [88.2, 91.8, GF, GF + 0.06, 86.6, 93.4], (m) => same(m.material, was)); rug(c, (x0 + x1) / 2, (z0 + z1) / 2, GF + 0.01, x1 - x0, z1 - z0, 0, '#f2e8dc', 'runner'); }
  b.build(group, false); for (const m of group.children) { m.userData.chunk = undefined; m.frustumCulled = false; } scene.add(group);
  return { triangles: Math.round(group.children.reduce((n, m) => n + ((m as THREE.Mesh).geometry.index?.count ?? (m as THREE.Mesh).geometry.attributes.position.count) / 3, 0)), draws: group.children.length };
}
const E = OLD.x1;

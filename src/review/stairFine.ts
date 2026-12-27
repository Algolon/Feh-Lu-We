// VIS-05A2: the three refined stairs of stairPlans.ts (B+, C2+, D). The solids, slopes and floors to walk on and the joinery that is drawn come from
// the same measurements. One set of joinery for all three, so that a comparison is about the room and not about who got the most ornament.
import * as THREE from 'three';
import { artMats } from '../world/artkit';
import { balustrade, type Ctx, segBox } from '../world/arch';
import { type Batcher, boxMM, getKit, planMatrix } from '../world/kit';
import { CEIL, GF } from '../world/layout';
import type { CollisionWorld } from '../player/collision';
import { end, type Flight, nose, OLD, run, type StairPlan, topOf } from './stairPlans';

export interface Look { tread: string; riser: string; rail: string; panel: string; field: string; stone: string; cloth: [string, string, string] | null; metal: string }
const E = OLD.x1, dark = (h: string, k: number) => `#${new THREE.Color(h).multiplyScalar(k).getHexString()}`;

export function fineStair(b: Batcher, c: Ctx, col: CollisionWorld, p: StairPlan, L: Look) {
  const K = getKit().M, M = artMats(), o = { chunk: 'study', jitter: 0.02, uv: 1.1 };
  const B = (mat: THREE.Material, tone: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => boxMM(b, mat, tone, Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1), o);
  /** A flat piece of any outline in plan, from y0 to y1. */
  const slab = (mat: THREE.Material, tone: string, s: THREE.Shape, y0: number, y1: number) => { const g = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 7 }); g.rotateX(-Math.PI / 2); b.add(mat, g, new THREE.Matrix4().makeTranslation(0, y0, 0), tone, 'study', false, 0.02); };
  /** Rectangle against the east wall (or up to x1), round at its south-west corner and, if asked, the north-west one. */
  const lip = (x0: number, x1: number, z0: number, z1: number, r: number, north: boolean) => { const s = new THREE.Shape(); s.moveTo(x1, z0); s.lineTo(x1, z1); if (north) { s.lineTo(x0 + r, z1); s.absarc(x0 + r, z1 - r, r, Math.PI / 2, Math.PI, false); } else s.lineTo(x0, z1); s.lineTo(x0, z0 + r); s.absarc(x0 + r, z0 + r, r, Math.PI, Math.PI * 1.5, false); s.closePath(); return s; };
  const strip = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => B(M.upholstery, L.cloth![0], x0, x1, y0, y1, z0, z1);
  /** A post with plinth, sunk panel, cap and ball. */
  const post = (x: number, z: number, y: number, h: number, s = 0.17) => { const q = s / 2; B(M.timber, L.rail, x - q, x + q, y, y + h, z - q, z + q); B(M.timber, dark(L.rail, 0.84), x - q - 0.025, x + q + 0.025, y, y + 0.16, z - q - 0.025, z + q + 0.025);
    for (const [dx, dz] of [[-1, 0], [0, -1], [0, 1], [1, 0]]) B(M.timber, dark(L.rail, 0.8), x + dx * (q + 0.004) - (dx ? 0.004 : q * 0.55), x + dx * (q + 0.004) + (dx ? 0.004 : q * 0.55), y + 0.26, y + h - 0.16, z + dz * (q + 0.004) - (dz ? 0.004 : q * 0.55), z + dz * (q + 0.004) + (dz ? 0.004 : q * 0.55));
    B(M.timber, L.rail, x - q - 0.03, x + q + 0.03, y + h - 0.05, y + h, z - q - 0.03, z + q + 0.03); b.add(M.timber, new THREE.CylinderGeometry(s * 0.26, s * 0.34, 0.05, 12), planMatrix(x, y + h + 0.025, z), dark(L.rail, 0.9), 'study', false, 0); b.add(M.timber, new THREE.SphereGeometry(s * 0.46, 14, 10), planMatrix(x, y + h + 0.05 + s * 0.4, z), L.rail, 'study', false, 0); };

  for (const [k, f] of p.flights.entries()) {
    const [s0, s1] = f.side, by = f.flareBy ?? 0, box = (a0: number, a1: number, e0 = s0, e1 = s1): [number, number, number, number] => (f.axis === 'z' ? [e0, e1, Math.min(a0, a1), Math.max(a0, a1)] : [Math.min(a0, a1), Math.max(a0, a1), e0, e1]);
    if (k === 0 && p.wrap) { // ---- D: stone steps all round the landing
      const l = p.landings[0], n = f.risers - 1, W = (n + 1) * f.going;
      for (let i = 0; i <= n; i++) { const off = (n - i) * f.going, y = f.y0 + f.rise * (i + 1), r = p.wrap.r + off, X = l.x0 - off, Z0 = l.z0 - off, Z1 = l.z1 + off;
        slab(M.paint, dark(L.stone, 0.93), lip(X, E, Z0, Z1, r, true), GF, y - 0.05); slab(M.paint, L.stone, lip(X - 0.02, E, Z0 - 0.02, Z1 + 0.02, r + 0.02, true), y - 0.05, y);
        col.addBox(X + 0.08, E, Z0 + 0.08, Z1 - 0.08, GF, y - 0.01); col.addFloor(X + 0.05, E, Z0 + 0.05, Z1 - 0.05, y); }
      const up = { ya: GF, yb: l.y }; col.addRamp({ minX: l.x0, maxX: E, minZ: l.z0 - W, maxZ: l.z0, axis: 'z', a: l.z0 - W, b: l.z0, ...up }); col.addRamp({ minX: l.x0 - W, maxX: l.x0, minZ: l.z0, maxZ: l.z1, axis: 'x', a: l.x0 - W, b: l.x0, ...up }); col.addRamp({ minX: l.x0, maxX: p.flights[1].side[0], minZ: l.z1, maxZ: l.z1 + W, axis: 'z', a: l.z1 + W, b: l.z1, ...up });
      if (L.cloth) runner(p.flights[1].side, f.from, n, f.going, f.y0, f.rise, l.z1);
      continue;
    }
    // ---- treads and risers; the lowest ones run on past the open side and are round at the corner
    for (let i = 0; i < f.risers; i++) { const a = f.from + f.dir * i * f.going, e = a + f.dir * f.going, y = f.y0 + f.rise * (i + 1), wide = i < f.flare ? (f.flare - i) * by : 0, y0 = y - f.rise;
      if (wide) { const back = f.from + f.dir * f.flare * f.going * 1.05; // plan outlines are made for a flight that goes north or east with its open side west or south
        if (f.axis === 'z') { slab(M.paint, L.riser, lip(s0 - wide, s1, a, back, Math.min(0.26, wide), false), GF, y - 0.045); slab(K.wood, L.tread, lip(s0 - wide - 0.025, s1, a - 0.025, back, Math.min(0.28, wide + 0.02), false), y - 0.045, y); }
        else { slab(M.paint, L.riser, lip(a, back, s0 - wide, s1, Math.min(0.26, wide), false), GF, y - 0.045); slab(K.wood, L.tread, lip(a - 0.025, back, s0 - wide - 0.025, s1 + 0.02, Math.min(0.28, wide + 0.02), false), y - 0.045, y); }
        { const [x0, x1, z0, z1] = box(a, back, s0 - wide + 0.06, s0); col.addFloor(x0, x1, z0, z1, y); } }
      if (i < f.risers - 1) { if (!wide || i === f.flare - 1) { const [x0, x1, z0, z1] = box(a - f.dir * 0.03, e + f.dir * 0.02, s0 + 0.01, s1); B(K.wood, L.tread, x0, x1, y - 0.045, y, z0, z1); } col.addBox(...box(a, e), GF, y); }
      if (!wide) { const [x0, x1, z0, z1] = box(a, a + f.dir * 0.02, s0 + 0.03, s1); B(M.paint, L.riser, x0, x1, y0, y - 0.045, z0, z1); if (i === f.risers - 1) { const [x2, x3, z2, z3] = box(a - f.dir * 0.03, a + f.dir * 0.04, s0 + 0.01, s1); B(K.wood, L.tread, x2, x3, y - 0.045, y + 0.001, z2, z3); } } }
    { const [x0, x1, z0, z1] = box(f.from - f.dir * f.going, end(f)); col.addRamp({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, axis: f.axis, a: f.from - f.dir * f.going, ya: f.y0, b: end(f), yb: topOf(f) }); }
    // ---- strings, rails and posts
    const lo = f.from + f.dir * (f.flare ? f.flare * f.going * 0.92 : 0.04), P = (s: number, a: number, y: number): [number, number, number] => (f.axis === 'z' ? [s, y, a] : [a, y, s]);
    for (const q of f.open) { const s = q === 'lo' ? s0 : s1, d = q === 'lo' ? -1 : 1, at = s - d * 0.03;
      if (run(f) < 0.3) continue;
      segBox(c, M.timber, L.rail, P(s - d * 0.01, lo, nose(f, lo) - 0.12), P(s - d * 0.01, end(f), topOf(f) - 0.12), 0.05, 0.3); segBox(c, M.timber, dark(L.rail, 0.88), P(s, lo, nose(f, lo) + 0.05), P(s, end(f), topOf(f) + 0.05), 0.085, 0.035); segBox(c, M.timber, dark(L.rail, 0.82), P(s + d * 0.01, lo, nose(f, lo) - 0.27), P(s + d * 0.01, end(f), topOf(f) - 0.27), 0.05, 0.035);
      balustrade(c, f.axis, at, lo, end(f), nose(f, lo) - 0.02, topOf(f) - 0.02, L.rail, 0.95, 0.145);
      const [x0, x1, z0, z1] = box(lo, end(f), s, s + d * 0.12); col.addBox(x0, x1, z0, z1, GF, topOf(f) + 1.1, { tag: 'railing.S01' });
      post(...(f.axis === 'z' ? [at, lo] as const : [lo, at] as const), f.y0 + (f.flare ? f.flare * f.rise : 0), 1.24, f.axis === 'x' ? 0.12 : p.wrap ? 0.2 : 0.165); }
    if (f.axis === 'z' && L.cloth) runner(f.side, f.from, f.risers - 1, f.going, f.y0, f.rise, end(f) + 0.02);
    if (f.axis === 'z') wallSide(f);
  }
  /** Cloth over treads and risers, a border on both sides, a rod in every inner corner. */
  function runner(side: [number, number], from: number, n: number, going: number, y0: number, rise: number, to: number) {
    const m = (side[0] + side[1]) / 2, w = Math.min(0.5, (side[1] - side[0]) / 2 - 0.34), T = L.cloth!, t = 0.012;
    const lay = (x0: number, x1: number, tone: string, q: number) => { for (let i = 0; i <= n; i++) { const y = y0 + rise * (i + 1), a = from + i * going, last = i === n; B(M.upholstery, tone, x0, x1, y - rise + (i ? 0 : 0.002), y + q, a - 0.034 - q, a - 0.022); B(M.upholstery, tone, x0, x1, y, y + t + q, a - 0.034 - q, last ? to : a + going - 0.022); } };
    lay(m - w, m + w, T[0], 0); for (const q of [-1, 1]) { lay(m + q * (w - 0.06) - 0.06, m + q * (w - 0.06) + 0.06, T[1], 0.0015); lay(m + q * (w - 0.15) - 0.012, m + q * (w - 0.15) + 0.012, T[2], 0.002); }
    for (let i = 1; i <= n; i++) B(M.brass, L.metal, m - w - 0.05, m + w + 0.05, y0 + rise * i + 0.014, y0 + rise * i + 0.032, from + i * going - 0.055, from + i * going - 0.037);
  }
  /** The dado of the hall climbs along on the wall side as one line, from the dado's own height over steps and landing to the gallery; a half post where it starts, a hand rail over the flight. */
  function wallSide(f: Flight) {
    const X = E, H = 0.86, l = p.landings[0], top = (z: number) => nose(f, z) + H - 0.02, first: [number, number][] = l ? (p.wrap ? [[p.freeWall[1], GF + 0.8], [l.z0, l.y + H]] : [[l.z0, l.y + H]]) : [[f.from, f.y0 + f.rise * 0.6 + H]];
    const line: [number, number][] = [...first, [f.from + (l ? 0 : f.going * 0.6), l ? l.y + H : top(f.from + f.going * 0.6)], ...(l ? [[f.from + f.going * 0.6, top(f.from + f.going * 0.6)] as [number, number]] : []), [end(f), top(end(f))]], at = (z: number) => { let i = 0; while (i < line.length - 2 && line[i + 1][0] < z) i++; const [a, b2] = [line[i], line[i + 1]]; return a[1] + (b2[1] - a[1]) * Math.min(1, Math.max(0, (z - a[0]) / (b2[0] - a[0] || 1))); };
    face(X - 0.012, [...line, ...[...line].reverse().map(([z, y]) => [z, y - H] as [number, number])], dark(L.panel, 0.84), []);
    for (let i = 0; i + 1 < line.length; i++) { const [a, b2] = [line[i], line[i + 1]], q = (dy: number, w: number, h: number, t: string, x = X - w / 2) => segBox(c, M.timber, t, [x, a[1] + dy, a[0]], [x, b2[1] + dy, b2[0]], w, h); q(-0.1, 0.03, 0.08, L.panel); q(-0.02, 0.055, 0.045, dark(L.panel, 0.92)); q(-H + 0.08, 0.035, 0.17, dark(L.panel, 0.9)); }
    const z0 = line[0][0], z1 = end(f), n = Math.round((z1 - z0) / 0.6); for (let i = 1; i <= n; i++) { const z = z0 + (z1 - z0 - 0.04) * i / n; B(M.timber, L.panel, X - 0.03, X, at(z) - H + 0.12, at(z) - 0.08, z - 0.035, z + 0.035); }
    if (!p.wrap) post(X - 0.055, l ? l.z0 + 0.06 : f.from + 0.02, l ? l.y : GF, 1.12, 0.11); else post(X - 0.055, l!.z1 - 0.1, l!.y, 1.12, 0.11);
    segBox(c, M.timber, L.rail, [X - 0.09, nose(f, f.from) + 0.98, f.from], [X - 0.09, topOf(f) + 0.98, z1], 0.05, 0.05);
  }
  /** Upright plane x = const facing west, outline and holes in [plan z, y]. */
  function face(x: number, pts: [number, number][], tone: string, holes: [number, number][][], mat: THREE.Material = M.timber) {
    const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))); for (const h of holes) s.holes.push(new THREE.Path(h.map(([z, y]) => new THREE.Vector2(z, y))));
    const g = new THREE.ShapeGeometry(s), Q = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < Q.count; i++) { Q.setXYZ(i, x, Q.getY(i), -Q.getX(i)); N.setXYZ(i, -1, 0, 0); }
    const v = [0, 1, 2].map((i) => new THREE.Vector3().fromBufferAttribute(Q, g.index!.getX(i))); if (v[1].sub(v[0]).cross(v[2].sub(v[0])).x > 0) g.setIndex([...g.index!.array].reverse()); b.add(mat, g, new THREE.Matrix4(), tone, 'study', false, 0);
  }
  // ---- the closed side of the long flight: the hall's dado runs on under it, framed fields above, both cut off by the string
  const f = p.flights.at(-1)!, X = f.side[0], under = (z: number) => Math.min(CEIL - 0.34, nose(f, z) - 0.27), l = p.landings[0], from = f.from + 0.05, DADO = GF + 0.8, D2 = p.niche, C = p.cupboard, foot = GF, z1 = TOPZ;
  const zAt = (y: number) => f.from + (y + 0.27 - f.y0 - f.rise) / f.rise * f.going; // where the string comes down to y
  { const s0 = Math.max(from, zAt(foot + 0.05)), out: [number, number][] = [[s0, foot], [z1, foot], [z1, under(z1)], [Math.min(z1 - 0.01, zAt(CEIL - 0.34)), under(zAt(CEIL - 0.34))], [s0, Math.max(foot + 0.02, under(s0))]], holes: [number, number][][] = []; if (D2) holes.push([[D2[0], GF + 0.45], [D2[1], GF + 0.45], [D2[1], GF + D2[2]], [D2[0], GF + D2[2]]]);
    face(X, out, L.field, holes, M.paint);
    const T = (y0: number, y1: number, z0: number, z2: number, d = 0.026, tone = L.panel) => { if (z2 > z0 && y1 > y0) B(M.timber, tone, X - d, X, y0, y1, z0, z2); }, free = (z: number) => !(D2 && z > D2[0] - 0.06 && z < D2[1] + 0.06) && !(C && z > C[0] - 0.06 && z < C[1] + 0.06);
    const spans = (y: number) => { const cutAt = [D2, C].filter(Boolean).map((q) => [q![0] - 0.05, q![1] + 0.05]); let at = Math.max(s0, zAt(y)); const R: [number, number][] = []; for (const [a, e] of cutAt) { if (a > at) R.push([at, a]); at = Math.max(at, e); } if (z1 > at) R.push([at, z1]); return R; };
    for (const [a, e] of spans(DADO)) { face(X - 0.01, [[a, GF], [e, GF], [e, DADO], [a, DADO]], dark(L.panel, 0.84), []); T(DADO - 0.14, DADO - 0.04, a, e); T(DADO - 0.04, DADO, a, e, 0.045, dark(L.panel, 0.9)); } { const a = Math.max(s0, zAt(GF + 0.16)), e = zAt(DADO); face(X - 0.01, [[a, GF], [e, GF], [e, DADO], [a, Math.max(GF + 0.05, under(a))]], dark(L.panel, 0.84), []); }
    for (const [a, e] of spans(GF + 0.16)) { T(GF, GF + 0.15, a, e, 0.032, dark(L.panel, 0.7)); T(GF + 0.15, GF + 0.23, a, e); }
    const n = Math.max(2, Math.round((z1 - s0) / 0.74)); for (let i = 0; i <= n; i++) { const z = Math.min(z1 - 0.045, Math.max(s0 + 0.2, s0 + (z1 - s0) * i / n)); if (free(z)) T(GF + 0.2, Math.min(DADO - 0.1, under(z - 0.045)), z - 0.045, z + 0.045); if (free(z) && under(z) > DADO + 0.12) T(DADO, under(z - 0.045), z - 0.045, z + 0.045); }
    if (D2) { const [a, e, h] = D2, y = GF + 0.45, t = GF + h, q = 0.52; B(M.timber, dark(L.panel, 0.72), X + q, X + q + 0.02, y, t, a, e); B(M.timber, dark(L.panel, 0.8), X, X + q, y, t, a - 0.02, a); B(M.timber, dark(L.panel, 0.8), X, X + q, y, t, e, e + 0.02); B(M.timber, dark(L.panel, 0.66), X, X + q, t, t + 0.02, a, e); B(M.timber, L.panel, X - 0.05, X + q, y - 0.05, y, a - 0.02, e + 0.02); B(M.upholstery, L.cloth ? '#46553c' : L.field, X - 0.02, X + q - 0.04, y, y + 0.07, a + 0.03, e - 0.03);
      face(X - 0.01, [[a - 0.05, GF], [e + 0.05, GF], [e + 0.05, y - 0.05], [a - 0.05, y - 0.05]], dark(L.panel, 0.84), []); T(GF, GF + 0.15, a - 0.05, e + 0.05, 0.032, dark(L.panel, 0.7)); for (const z of [a - 0.05, e]) T(GF + 0.15, t + 0.06, z, z + 0.05, 0.04); T(t, t + 0.08, a - 0.05, e + 0.05, 0.05, dark(L.panel, 0.94)); T(GF + 0.15, y - 0.05, (a + e) / 2 - 0.04, (a + e) / 2 + 0.04); }
    if (C) { const [a, e] = C, t = GF + 2.02; T(GF, t, a, e, 0.012, dark(L.panel, 0.86)); for (const [y0, y1] of [[GF + 0.2, GF + 0.92], [GF + 1.06, t - 0.14]]) T(y0, y1, a + 0.13, e - 0.13, 0.024, dark(L.panel, 0.95)); for (const z of [a - 0.05, e]) T(GF, t + 0.05, z, z + 0.05, 0.04); T(t, t + 0.07, a - 0.05, e + 0.05, 0.045); B(M.brass, L.metal, X - 0.07, X - 0.02, GF + 0.98, GF + 1.02, a + 0.06, a + 0.1); }
  }
  // ---- landing: C2+ in wood (D made its own of stone)
  if (l && !p.wrap) { B(M.paint, L.riser, l.x0 + 0.02, l.x1, GF, l.y - 0.045, l.z0 + 0.02, l.z1); B(K.wood, L.tread, l.x0 - 0.02, l.x1, l.y - 0.045, l.y, l.z0 - 0.02, l.z1); col.addFloor(l.x0, l.x1, l.z0, l.z1, l.y); col.addBox(l.x0, l.x1, l.z0, l.z1, GF, l.y);
    for (let i = 0; i <= 2; i++) { const x = l.x0 + 0.05 + (l.x1 - l.x0 - 0.1) * i / 2; B(M.timber, L.panel, x - 0.045, x + 0.045, GF + 0.15, l.y - 0.05, l.z0 - 0.012, l.z0 + 0.02); } B(M.timber, dark(L.panel, 0.84), l.x0, l.x1, GF, l.y - 0.05, l.z0, l.z0 + 0.02); B(M.timber, dark(L.panel, 0.7), l.x0, l.x1, GF, GF + 0.15, l.z0 - 0.02, l.z0 + 0.02); B(M.timber, L.panel, l.x0, l.x1, l.y - 0.13, l.y - 0.045, l.z0 - 0.014, l.z0 + 0.02);
    post(l.x0 + 0.03, l.z0, l.y, 1.14, 0.14); if (L.cloth) { const m = (l.x0 + l.x1) / 2; strip(m - 0.41, m + 0.41, l.y, l.y + 0.012, l.z0 + 0.35, l.z1); } }
}
const TOPZ = OLD.z1;

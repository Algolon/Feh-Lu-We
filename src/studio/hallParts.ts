// VIS-05B: what the hall needed that no family made yet: stone cut into slabs (floor, thresholds, steps) and joinery that follows a slope.
// Everything else comes from families.ts, veluwe.ts and heerdPlusParts.ts.
import * as THREE from 'three';
import { artMats, softBox } from '../world/artkit';
import type { Piece } from './sculpt';
import * as F from './families';

type Col = THREE.ColorRepresentation;
const e = 1.4e-3, h2 = (x: number, y: number, s: number) => { let h = Math.imul(Math.round(x * 97) | 0, 374761393) ^ Math.imul(Math.round(y * 97) | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---------------------------------------------------------------------------------------------- stone
/** A corner of a slab in plan; `out`: the edge from here to the next corner is in sight (rounded by hand and feet), otherwise it is a joint. */
export interface Corner { x: number; z: number; out: boolean }
export type Poly = Corner[];
export const rect = (x0: number, x1: number, z0: number, z1: number, out = false): Poly => [{ x: x0, z: z0, out }, { x: x1, z: z0, out }, { x: x1, z: z1, out }, { x: x0, z: z1, out }];
/** Keep the part where n·x + m·z ≤ d; the cut is a joint. */
export function cut(P: Poly, n: number, m: number, d: number): Poly {
  const R: Poly = [], f = (a: Corner) => n * a.x + m * a.z - d;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], u = f(a), v = f(b); if (u <= 1e-7) R.push(a); if ((u <= 1e-7) !== (v <= 1e-7)) { const t = u / (u - v); R.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, out: u <= 1e-7 ? false : a.out }); } }
  return R.filter((a, i) => { const b = R[(i + 1) % R.length]; return Math.hypot(a.x - b.x, a.z - b.z) > 0.004; });
}
export const within = (P: Poly, x0: number, x1: number, z0: number, z1: number) => cut(cut(cut(cut(P, -1, 0, -x0), 1, 0, x1), 0, -1, -z0), 0, 1, z1);
/** A step against the east wall: straight edges, round at both corners on the west side. */
export function lip(x0: number, x1: number, z0: number, z1: number, r: number, n = 7): Poly {
  const P: Poly = []; for (let i = 0; i <= n; i++) { const a = Math.PI * (1 + i / n / 2); P.push({ x: x0 + r + r * Math.cos(a), z: z0 + r + r * Math.sin(a), out: true }); } P.push({ x: x1, z: z0, out: false }, { x: x1, z: z1, out: true });
  for (let i = 0; i <= n; i++) { const a = Math.PI * (0.5 + i / n / 2); P.push({ x: x0 + r + r * Math.cos(a), z: z1 - r + r * Math.sin(a), out: true }); } return P;
}
const TILE = 1.6; // metres per repeat of the natural stone
/** Many slabs in one mesh. Every slab has its own place in the quarry (uv), its own shade, eased edges and a joint round it. */
export class Slabs {
  pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = []; count = 0;
  /** `edge`: how deep the sight edge goes; 0 = a flag in a floor, only its arris is made. `spread`: how much one slab may differ from the next. */
  add(P: Poly, y: number, o: { edge?: number; spread?: number; shade?: number; tint?: [number, number, number]; joint?: number; seed?: number; /** VIS-05F: a cut block instead of a cast one: a thinner arris, darker under the lip, and how it wore, place by place */ worn?: (x: number, z: number) => number } = {}) {
    if (P.length < 3) return; const n = P.length, c = P.reduce((s, p) => [s[0] + p.x / n, s[1] + p.z / n], [0, 0]); let area = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a.x * b.z - b.x * a.z; } if (area < 0.004) return; this.count++;
    const sd = o.seed ?? 1, r = (k: number) => h2(c[0], c[1], k + sd * 31), turn = Math.floor(r(1) * 4) * Math.PI / 2 + (r(2) - 0.5) * 0.12, ct = Math.cos(turn), st = Math.sin(turn), ou = r(3), ov = r(4), j = o.joint ?? 0.0025;
    const dk = (o.shade ?? 1) * (1 + (r(5) - 0.5) * (o.spread ?? 0.16)), w = (r(6) - 0.5) * 0.05, t = o.tint ?? [1, 1, 1], T = [t[0] * (1 + w), t[1], t[2] * (1 - w)];
    const D = o.edge && o.worn ? [[0, j, -o.edge, 0, 0.5], [0, j, -0.016, 0.12, 0.84], [0.004, j + 0.0015, -0.004, 0.72, 0.98], [0.015, j + 0.007, 0, 1, 1.0]] : o.edge ? [[0, j, -o.edge, 0, 0.62], [0, j, -0.02, 0.15, 0.94], [0.0065, j + 0.001, -0.0055, 0.72, 1.07], [0.024, j + 0.006, 0, 1, 1.02]] : [[j, j, -0.006, 0.3, 0.7], [j + 0.007, j + 0.007, 0, 1, 1.0]];
    const E = P.map((a, i) => { const b = P[(i + 1) % n], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; return { nx: dz / l, nz: -dx / l, out: a.out, l }; });
    const at = (i: number, k: number) => { const a = E[(i + n - 1) % n], b = E[i], da = D[k][a.out ? 0 : 1], db = D[k][b.out ? 0 : 1], q = a.nx * b.nz - a.nz * b.nx, p = P[i]; if (Math.abs(q) < 0.25) { const mx = a.nx + b.nx, mz = a.nz + b.nz, l = Math.hypot(mx, mz) || 1, d = (da + db) / 2; return [p.x - mx / l * d, p.z - mz / l * d]; } return [p.x - (da * b.nz - db * a.nz) / q, p.z - (db * a.nx - da * b.nx) / q]; };
    const push = (x: number, yy: number, z: number, nx: number, ny: number, nz: number, k: number, ux: number, uz: number) => { if (o.worn) k *= o.worn(x, z); this.pos.push(x, yy, -z); this.nor.push(nx, ny, -nz); this.col.push(T[0] * k * dk, T[1] * k * dk, T[2] * k * dk); this.uv.push((ux * ct - uz * st) / TILE + ou, (ux * st + uz * ct) / TILE + ov); };
    const R = D.map((_, k) => P.map((_p, i) => at(i, k))), L = D.length - 1;
    for (let i = 0; i < n; i++) { const g = E[i], m = (i + 1) % n, h = E[m], b0 = E[(i + n - 1) % n], mix = (u: typeof g, v: typeof g) => { if (u.nx * v.nx + u.nz * v.nz < 0.8 || u.out !== v.out) return [g.nx, g.nz]; const x = u.nx + v.nx, z = u.nz + v.nz, l = Math.hypot(x, z); return [x / l, z / l]; }, na = mix(b0, g), nb = mix(g, h);
      for (let k = 0; k < L; k++) { const v = (q: number, idx: number, nn: number[]) => { const [x, z] = R[q][idx], up = D[q][3], s = Math.sqrt(1 - up * up), dn = -D[q][2]; push(x, y + D[q][2], z, nn[0] * s, up, nn[1] * s, D[q][4], x + g.nx * dn, z + g.nz * dn); }; v(k, i, na); v(k, m, nb); v(k + 1, m, nb); v(k, i, na); v(k + 1, m, nb); v(k + 1, i, na); } }
    if (o.worn) { // the top in small pieces, so that the wear has somewhere to be
      const top: Poly = R[L].map(([x, z]) => ({ x, z, out: false })), xs = top.map((p) => p.x), zs = top.map((p) => p.z), G = 0.17, x0 = Math.floor(Math.min(...xs) / G), x1 = Math.ceil(Math.max(...xs) / G), z0 = Math.floor(Math.min(...zs) / G), z1 = Math.ceil(Math.max(...zs) / G);
      for (let u = x0; u < x1; u++) for (let v = z0; v < z1; v++) { const Q = cut(cut(cut(cut(top, -1, 0, -u * G), 1, 0, (u + 1) * G), 0, -1, -v * G), 0, 1, (v + 1) * G); for (let i = 1; i + 1 < Q.length; i++) for (const q of [Q[0], Q[i], Q[i + 1]]) push(q.x, y, q.z, 0, 1, 0, 1, q.x, q.z); }
      return; }
    for (let i = 0; i < n; i++) { const a = R[L][i], b = R[L][(i + 1) % n], k = D[L][4]; push(c[0], y, c[1], 0, 1, 0, 1.03, c[0], c[1]); push(a[0], y, a[1], 0, 1, 0, k, a[0], a[1]); push(b[0], y, b[1], 0, 1, 0, k, b[0], b[1]); }
  }
  /** Upright stone under the lip of a step, set back, in blocks; darkest right under the lip and where it meets the floor. */
  riser(P: Poly, y0: number, y1: number, back: number, block: number, stop?: { x: number; z: number }, dark = 1, spread = 0) {
    const pts: { x: number; z: number; nx: number; nz: number; s: number }[] = []; let s = 0; const n = P.length, k0 = P.findIndex((p, i) => !P[(i + n - 1) % n].out && p.out); const run: Corner[] = []; for (let i = 0; i < n; i++) { const p = P[(k0 + i) % n]; run.push(p); if (!p.out) break; }
    for (let i = 0; i < run.length; i++) { const p = run[i], a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; if (i) s += Math.hypot(p.x - run[i - 1].x, p.z - run[i - 1].z); pts.push({ x: p.x - dz / l * back, z: p.z + dx / l * back, nx: dz / l, nz: -dx / l, s }); }
    const cuts: [number, number][] = pts.map((p) => [p.s, 1]); for (let q = block * 0.62; q < s - 0.1; q += block * (0.85 + 0.3 * h2(q, y0, 9))) for (const [d, k] of [[-0.004, 1], [-0.0015, 0.4], [0.0015, 0.4], [0.004, 1]] as const) cuts.push([q + d, k]); cuts.sort((a, b) => a[0] - b[0]);
    const seams = cuts.filter(([, k]) => k < 1).map(([q]) => q), own = (q: number) => seams.filter((x) => x < q).length; // which block this is
    const V = cuts.map(([q, k]) => { let i = 0; while (i < pts.length - 2 && pts[i + 1].s < q) i++; const a = pts[i], b = pts[i + 1], t = Math.min(1, Math.max(0, (q - a.s) / (b.s - a.s || 1))), m = (u: number, v: number) => u + (v - u) * t; return { x: m(a.x, b.x), z: m(a.z, b.z), nx: m(a.nx, b.nx), nz: m(a.nz, b.nz), s: q, k }; });
    const rows: [number, number][] = [[y0, 0.6], [y0 + 0.035, 0.86], [(y0 + y1) / 2, 0.97], [y1 - 0.025, 0.72], [y1, 0.42]];
    for (let i = 0; i + 1 < V.length; i++) { const a = V[i], b = V[i + 1]; if (b.s - a.s < 1e-5) continue; if (stop && a.x > stop.x && a.z > stop.z) continue; for (let r = 0; r + 1 < rows.length; r++) for (const [p, q] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]] as const) { const [y, k] = rows[r + q]; this.pos.push(p.x, y, -p.z); this.nor.push(p.nx, 0, -p.nz); this.uv.push(p.s / TILE, y / TILE + y0 * 3.1); const c = k * p.k * 0.94 * dark * (1 + (h2(own(p.s + (p === a ? 1e-3 : -1e-3)), y0, 17) - 0.5) * spread); this.col.push(c, c, c); } }
  }
  geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.userData.keepColor = true; return g; }
}

// ---------------------------------------------------------------------------------------------- the floor, three ways
export type FloorId = 'A' | 'B' | 'C';
const DARK: [number, number, number] = [0.6, 0.62, 0.64];
/** Fill the rectangles with a pattern. Everything is measured from the axis of the house, x = 90. A and C: large flags in courses. B: octagons with small dark ones between. */
export function flags(S: Slabs, id: FloorId, rooms: readonly (readonly [number, number, number, number])[], y: number) {
  const X0 = 85, Z0 = 76, AX = 90;
  if (id === 'B') { const p = 0.62, k = 0.125, a = p / 2; for (let j = 0; j * p < 29; j++) for (let i = -9; i <= 9; i++) { const x = AX + i * p, z = Z0 + j * p, oct: Poly = ([[-a + k, -a], [a - k, -a], [a, -a + k], [a, a - k], [a - k, a], [-a + k, a], [-a, a - k], [-a, -a + k]] as const).map(([u, v]) => ({ x: x + u, z: z + v, out: false })), sq: Poly = ([[0, -k], [k, 0], [0, k], [-k, 0]] as const).map(([u, v]) => ({ x: x + a + u, z: z + a + v, out: false }));
      for (const r of rooms) { S.add(within(oct, ...r), y, { spread: 0.13 }); S.add(within(sq, ...r), y, { shade: 0.72, tint: [0.9, 0.96, 1.04], spread: 0.08 }); } } return; }
  let z = Z0, row = 0; const H = [0.74, 0.62, 0.86, 0.66, 0.78, 0.6]; while (z < 104.2) { const h = H[row % 6], ws: number[] = []; let x = row % 2 ? 0 : -(0.46 + 0.1 * h2(row, 1, 2)); // every course starts from the axis, so left and right mirror in rhythm, never in detail
    const edges = [x === 0 ? 0 : x]; { let q = x; while (q < 5.4) { const w = 0.84 + 0.42 * h2(row, q, 3); q += w; edges.push(q); } q = x; while (q > -5.4) { const w = 0.84 + 0.42 * h2(row, q, 4); q -= w; edges.unshift(q); } } void ws; void X0;
    for (let i = 0; i + 1 < edges.length; i++) { const P = rect(AX + edges[i], AX + edges[i + 1], z, z + h); for (const r of rooms) S.add(within(P, ...r), y, { spread: id === 'A' ? 0.2 : 0.14 }); }
    z += h; row++; }
}
/** C: a narrow band of darker stone laid round the field of the hall and round the foot of the stair, 2 mm proud. */
export function bands(S: Slabs, y: number, loops: { ring: (off: number) => { x: number; z: number }[]; closed: boolean }[], w: number, len = 0.72) {
  for (const { ring, closed } of loops) { const A = ring(0), B = ring(w), n = A.length; let s = 0; const cum = [0]; for (let i = 0; i + 1 < n + (closed ? 1 : 0); i++) { s += Math.hypot(A[(i + 1) % n].x - A[i].x, A[(i + 1) % n].z - A[i].z); cum.push(s); }
    for (let i = 0; i + 1 < cum.length; i++) { const l = cum[i + 1] - cum[i], a = A[i], b = A[(i + 1) % n], c = B[(i + 1) % n], d = B[i], m = l > 0.5 ? Math.max(1, Math.round(l / len)) : 1; for (let k = 0; k < m; k++) { const f = (p: { x: number; z: number }, q: { x: number; z: number }, t: number) => ({ x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, out: false }), P: Poly = [f(a, b, k / m), f(a, b, (k + 1) / m), f(d, c, (k + 1) / m), f(d, c, k / m)]; let ar = 0; for (let q = 0; q < 4; q++) { const u = P[q], v = P[(q + 1) % 4]; ar += u.x * v.z - v.x * u.z; } S.add(ar < 0 ? P.reverse() : P, y, { tint: DARK, spread: 0.1, joint: 0.0015, seed: 5 }); } } }
}

// ---------------------------------------------------------------------------------------------- wood along walls and slopes
export type Dir = 'n' | 's' | 'e' | 'w';
/** Where a length of joinery goes. Its own x runs along the wall, y up, the room lies at −z. `dir`: the side the room is on. `k`: rise per metre of plan z
 *  (walls that run north–south only): a shear, so stiles, balusters and ends stay plumb while rails follow the stair, as a joiner makes it. */
export const wallAt = (x: number, y: number, z: number, dir: Dir, k = 0) => { const X = { w: [0, k, -1], e: [0, -k, 1], s: [-1, 0, 0], n: [1, 0, 0] }[dir], Z = { w: [1, 0, 0], e: [-1, 0, 0], s: [0, 0, -1], n: [0, 0, 1] }[dir]; return new THREE.Matrix4().set(X[0], 0, Z[0], x, X[1], 1, Z[1], y, X[2], 0, Z[2], -z, 0, 0, 0, 1); };
export type Make = (g: THREE.BufferGeometry, k: 0 | 1) => Piece;
/** Panelling in the hall's height: skirting, framed fields, a cap that can take a hand. Oak or painted. */
export function dado(len: number, hi: number, make: (k: number) => Make, o: { wide?: number; low?: number; base?: boolean; cap?: boolean } = {}): Piece[] {
  const n = Math.max(1, Math.round(len / (o.wide ?? 0.86))), pw = len / n, P: Piece[] = [], b0 = o.low ?? 0.13, h = hi - 0.03 - b0;
  for (let i = 0; i < n; i++) for (const p of F.panel(pw, h, e, (g, k) => make(0.97 + 0.05 * h2(i, len, 5))(g, k), { stile: 0.08, depth: 0.012, raise: 0.05 })) { F.at(p.g, -len / 2 + pw * (i + 0.5), b0 + h / 2, -0.022); P.push(p); }
  if (o.base !== false) P.push(make(0.86)(F.run([[0.022, 0, 1], [0.04, 0, 1], [0.04, 0.1, 1], [0.033, 0.118], [0.03, 0.13, 1], [0.022, 0.136, 1]], len, e), 0));
  if (o.cap !== false) P.push(make(1.05)(F.run([[0.022, -0.05, 1], [0.03, -0.048, 1], [0.034, -0.03], [0.048, -0.018, 1], [0.056, -0.016, 1], [0.058, -0.002], [0.052, 0.008], [0, 0.01, 1]], len, e), 0));
  return P.map((p, i) => (i === P.length - 1 && o.cap !== false ? { ...p, g: F.at(p.g, 0, hi - 0.01, 0) } : p));
}
/** The rail under the hand: closed all round, 6 cm wide. */
export const RAIL: F.Pt[] = [[0, 0, 1], [0.022, 0, 1], [0.027, 0.01], [0.02, 0.02, 1], [0.031, 0.032], [0.029, 0.05], [0, 0.061], [-0.029, 0.05], [-0.031, 0.032], [-0.02, 0.02, 1], [-0.027, 0.01], [-0.022, 0, 1], [0, 0, 1]];
/** Turned baluster with square ends, few facets: a hundred and fifty of them stand in one view. y from 0 to h. */
export function baluster(h: number, wood: Col): Piece[] {
  const s = 0.017, box = (y0: number, y1: number) => { const g = new THREE.CylinderGeometry(s * 1.414, s * 1.414, y1 - y0, 4, 1, true).rotateY(Math.PI / 4).toNonIndexed(); g.computeVertexNormals(); return F.at(g, 0, (y0 + y1) / 2, 0); }, a = 0.13, b = h - 0.15, H = b - a;
  const g = F.turned([[0.017, a, 1], [0.012, a + 0.02, 1], [0.018, a + 0.035, 1], [0.0115, a + 0.05, 1], [0.0195, a + H * 0.3], [0.0105, a + H * 0.72], [0.0095, b - 0.05, 1], [0.0165, b - 0.035, 1], [0.0115, b - 0.02, 1], [0.017, b, 1]], 3.2e-3);
  return [F.timber(box(-0.02, a), wood, 1), F.timber(g, wood, 1), F.timber(box(b, h + 0.03), wood, 1)];
}
/** Stops the raked moulding of the string at the foot and carries the rail: a plain squared post with moulded cap, for corners and ends above. */
export function post(h: number, s: number, wood: Col): Piece[] {
  const P: Piece[] = [], bx = (w: number, hh: number, y: number, k = 1, r = 0.004) => P.push(F.timber(F.at(softBox(w, hh, w, r, 1), 0, y + hh / 2, 0), F.shadeOf(wood, k), 1)); bx(s, h, 0, 1, 0.006); bx(s + 0.022, 0.12, 0, 0.92); bx(s + 0.02, 0.018, h - 0.11, 1.02, 0.007); bx(s + 0.036, 0.026, h, 1.04, 0.009); P.push(F.timber(F.at(F.turned([[s * 0.36, 0, 1], [s * 0.3, 0.008], [s * 0.4, 0.024], [s * 0.42, 0.045], [s * 0.3, 0.068], [0, 0.078, 1]], 2e-3), 0, h + 0.026, 0), wood, 1)); return P;
}
/** Wall lamp of the house: brass plate, one swept arm, a small parchment cap over the light. Wall at z = 0, room at −z. Returns the light separately: it glows. */
export function wallLamp(e0 = 1.2e-3): { body: Piece[]; cap: THREE.BufferGeometry } {
  const br = '#a98a4c', P: Piece[] = [F.brass(F.at(F.turned([[0, 0, 1], [0.05, 0, 1], [0.052, 0.005], [0.042, 0.011, 1], [0.022, 0.016], [0.013, 0.03], [0, 0.034, 1]], e0).rotateX(-Math.PI / 2), 0, -0.06, 0), br)];
  const cv = new THREE.CubicBezierCurve3(new THREE.Vector3(0, -0.06, -0.02), new THREE.Vector3(0, -0.2, -0.1), new THREE.Vector3(0, -0.16, -0.17), new THREE.Vector3(0, -0.055, -0.17)); P.push(F.brass(new THREE.TubeGeometry(cv, 14, 0.0065, 7), br));
  P.push(F.brass(F.at(F.turned([[0, 0, 1], [0.012, 0, 1], [0.03, 0.012], [0.032, 0.018, 1], [0.012, 0.022], [0.011, 0.06, 1], [0, 0.06, 1]], e0), 0, -0.065, -0.17), br));
  const cap = new THREE.CylinderGeometry(0.052, 0.088, 0.135, 18, 1, true); return { body: P, cap: F.at(cap, 0, 0.075, -0.17) };
}
/** A stay for a coat rail, pull or rod: small brass turned piece from the wall outwards. */
export const stud = (len: number, r = 0.007): Piece => F.brass(F.turned([[0, 0, 1], [r * 2.4, 0, 1], [r * 2.5, 0.003], [r * 1.2, 0.008, 1], [r, 0.012], [r, len - 0.012, 1], [r * 1.7, len - 0.006], [r * 1.5, len], [0, len + 0.003, 1]], 8e-4).rotateX(-Math.PI / 2), '#a98a4c');
export { artMats };

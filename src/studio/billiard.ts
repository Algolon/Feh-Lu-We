// VIS-07: the billiard table as an object of its own. The game has a table with six pockets; so has this one (never a carom table), the same balls in the
// same nine places, no physics. B is made to the house's production rules, C is the same drawing without regard to cost.
import * as THREE from 'three';
import { artMats, softBox } from '../world/artkit';
import * as F from './families';
import type { Piece } from './sculpt';
import { shade } from './veluwe';

export interface TableSpec { /** outside of the rails, metres */ w: number; L: number; level: 'B' | 'C'; wood: string; cloth: string }
/** The regular seven-foot table: a bed of 0.99 × 1.98 m between the cushions. */
export const SEVEN = { w: 1.29, L: 2.28 } as const;
/** The table the game has had from the start. */
export const HOUSE_SIZE = { w: 1.9, L: 3.5 } as const;
/** Height of the cloth. The old table had 0.84, five centimetres more than any table that is played on. */
export const BED = 0.79;
const RAIL = 0.105, NOSE = 0.045, BR = '#a98a4c', LEATHER = '#4a3324';
type Q = { e: number; arc: number; fine: boolean };

/** Top of one long or short rail in plan, inner edge at 0, with half a pocket cut out of both ends and (long side) one in the middle. Mitred at the corners. */
function railShape(half: number, outer: number, mid: boolean, R: number, n: number) {
  // u along the rail, v outward from the inner edge. Corner pocket: centre on the diagonal, a little outside the corner of the bed.
  const s = new THREE.Shape(), cu = half + 0.012, cv = 0.012, end = half + outer, pts: [number, number][] = [];
  const arc = (x: number, y: number, a0: number, a1: number) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([x + Math.cos(a) * R, y + Math.sin(a) * R]); } };
  const a0 = Math.asin(-cv / R); // where the circle meets the inner edge
  arc(-cu, cv, Math.PI / 4 + Math.PI / 2, a0); // from the mitre to the inner edge
  if (mid) { const r = R * 0.94, y = 0.03, b = Math.asin(-y / r); for (let i = 0; i <= n; i++) { const a = Math.PI - b + (b - (Math.PI - b)) * i / n; pts.push([Math.cos(a) * r, y + Math.sin(a) * r]); } }
  arc(cu, cv, Math.PI - a0, Math.PI / 4);
  s.moveTo(-end, outer); for (const [x, y] of pts) s.lineTo(x, y); s.lineTo(end, outer); s.closePath(); return s;
}
/** Leg: square where the frame is let in, a bulb with reeds, a ring, a tapering foot in a brass shoe. */
function leg(h: number, k: number, wood: string, q: Q): Piece[] {
  const t = 0.2, y = h - t, P: Piece[] = [F.timber(F.at(softBox(0.13 * k, t, 0.13 * k, 0.006, q.fine ? 3 : 1), 0, h - t / 2, 0), wood, 1)];
  const pts: F.Pt[] = [[0, 0.05, 1], [0.034, 0.05, 1], [0.036, 0.09], [0.043, 0.18, 1], [0.052, 0.186], [0.052, 0.2], [0.044, 0.208, 1], [0.047, 0.24], [0.066, 0.31], [0.071, 0.37], [0.062, 0.43], [0.046, 0.465, 1], [0.058, 0.474], [0.06, 0.486], [0.052, 0.498, 1], [0.05, y - 0.03, 1], [0.062, y - 0.018], [0.062, y, 1], [0, y, 1]];
  P.push(F.timber(shade(F.turned(pts.map(([r, v, c]) => (c ? [r * k, v, 1] : [r * k, v]) as F.Pt), q.e, q.fine ? { n: 14, k: (v) => 0.022 * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (v - 0.215) / 0.24)))) } : undefined), (_x, v) => 0.78 + 0.26 * Math.min(1, v / 0.4)), wood, 1));
  P.push(F.brass(F.turned([[0, 0, 1], [0.04 * k, 0, 1], [0.046 * k, 0.008], [0.04 * k, 0.045], [0.036 * k, 0.056, 1], [0, 0.058, 1]], q.e), BR)); return P;
}
export function tableParts(o: TableSpec): Piece[] {
  const fine = o.level === 'C', q: Q = { fine, e: fine ? 2.5e-4 : 2.2e-3, arc: fine ? 22 : 7 }, { wood } = o, P: Piece[] = [], bw = o.w / 2 - RAIL - NOSE, bl = o.L / 2 - RAIL - NOSE; // half the bed between the noses
  const top = BED + 0.043, R = 0.062, W = (g: THREE.BufferGeometry, k = 1, d: 0 | 1 | 2 = 0) => P.push(F.timber(g, F.shadeOf(wood, k), d)), ho = RAIL, iw = bw + NOSE, il = bl + NOSE;
  // rails: one board per side, grain along it, mitred, the pockets sawn out
  const bev = { depth: 0.036, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.0045, bevelOffset: -0.0045, bevelSegments: fine ? 4 : 1, curveSegments: 4 };
  for (const [half, off, turn, mid] of [[il, iw, 0, true], [il, iw, Math.PI, true], [iw, il, Math.PI / 2, false], [iw, il, -Math.PI / 2, false]] as const) {
    const g0 = new THREE.ExtrudeGeometry(railShape(half, ho, mid, R, q.arc), bev), g = g0.index ? g0 : g0; // u → x, v → away from the bed
    g.rotateX(-Math.PI / 2); g.translate(0, top - 0.042, -off); // now lies flat, outer edge at −z
    const p = F.timber(g, F.shadeOf(wood, 1.04), 0); p.g.rotateY(turn + Math.PI / 2); P.push(p);
    // moulding under the board, on the outside
    { const m = F.timber(F.at(F.run(fine ? [[0, 0, 1], [0.008, 0, 1], [0.01, 0.008], [0.018, 0.02], [0.03, 0.028, 1], [0.034, 0.034], [0.03, 0.042, 1], [0, 0.042, 1]] : [[0, 0, 1], [0.01, 0, 1], [0.03, 0.028, 1], [0.03, 0.042, 1]], 2 * (half + ho - 0.05), q.e, 1), 0, top - 0.084, -(off + ho - 0.05)), F.shadeOf(wood, 0.9), 0); m.g.rotateY(turn + Math.PI / 2); P.push(m); }
    // cushions: rubber under cloth, nose at 36 mm, cut back beside each pocket
    const cl = mid ? half - 0.1 : 2 * (half - 0.088), pc: F.Pt[] = fine ? [[0, 0.0, 1], [0.026, 0.012, 1], [0.04, 0.029, 1], [0.046, 0.034], [0.045, 0.038], [0.036, 0.0405, 1], [0, 0.043, 1]] : [[0, 0.0, 1], [0.026, 0.012, 1], [0.046, 0.033, 1], [0.038, 0.0405, 1], [0, 0.043, 1]];
    for (const s of mid ? [-1, 1] : [0]) { const g1 = F.run(pc, cl, q.e, -0.75); g1.rotateY(Math.PI); F.at(g1, s * (half / 2 + 0.004), BED, -off); const c = F.cloth(g1, F.shadeOf(o.cloth, 1.08)); c.g.rotateY(turn + Math.PI / 2); P.push(c); }
    // sights: three between two pockets
    for (const s of mid ? [-1, 1] : [0]) for (const k of [-1, 0, 1]) { const x = mid ? s * half / 2 + k * half / 4 : k * half / 2, d = new THREE.CircleGeometry(0.0075, 4).rotateX(-Math.PI / 2).scale(1, 1, 1.5); F.at(d, x, top + 0.0007, -(off + ho * 0.52)); d.rotateY(turn + Math.PI / 2); P.push(F.paint(d, '#d9cfb4')); }
  }
  // bed
  // in the middle one field, along the edge a strip that knows how near the cushion is, sawn out at the pockets
  { const n = fine ? 24 : 6, m = 0.11, ax = iw - m, az = il - m, wear = (x: number, z: number) => 1 + 0.04 * Math.exp(-((x / 0.3) ** 2 + ((z - il * 0.5) / 0.35) ** 2)) + 0.025 * Math.exp(-((x / 0.5) ** 2));
    P.push(F.cloth(shade(F.at(new THREE.PlaneGeometry(2 * ax, 2 * az, n, n * 2).rotateX(-Math.PI / 2), 0, BED, 0), (x, _y, z) => wear(x, z)), o.cloth));
    const s = new THREE.Shape(), pts: [number, number][] = [], hole = (cx: number, cz: number, r: number) => { const out: [number, number][] = [], N = q.arc * 8; for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (Math.abs(x) <= iw && Math.abs(z) <= il) out.push([x, z]); } return out; };
    // round the bed against the clock; at every pocket the arc that lies on the bed, from the side one comes from
    for (const [px, pz, r, from] of [[iw + 0.03, 0, R * 0.94, [0, -1]], [iw + 0.012, il + 0.012, R, [0, -1]], [-iw - 0.012, il + 0.012, R, [1, 0]], [-iw - 0.03, 0, R * 0.94, [0, 1]], [-iw - 0.012, -il - 0.012, R, [0, 1]], [iw + 0.012, -il - 0.012, R, [-1, 0]]] as const) { const a = hole(px, pz, r), key = (p: [number, number]) => (p[0] - px) * from[0] + (p[1] - pz) * from[1]; a.sort((u, v) => key(v) - key(u)); pts.push(...a); }
    s.moveTo(...pts[0]); for (const p of pts.slice(1)) s.lineTo(...p); s.closePath(); const h = new THREE.Path(); h.moveTo(-ax, -az); for (let i = 1; i <= 8; i++) h.lineTo(-ax, -az + 2 * az * i / 8); for (let i = 1; i <= 4; i++) h.lineTo(-ax + 2 * ax * i / 4, az); for (let i = 1; i <= 8; i++) h.lineTo(ax, az - 2 * az * i / 8); for (let i = 1; i < 4; i++) h.lineTo(ax - 2 * ax * i / 4, -az); h.closePath(); s.holes.push(h);
    const g = new THREE.ShapeGeometry(s, 1).rotateX(Math.PI / 2), ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, a); } const N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0);
    P.push(F.cloth(shade(F.at(g, 0, BED, 0), (x, _y, z) => (Math.abs(x) > ax + 0.01 || Math.abs(z) > az + 0.01 ? 0.4 : wear(x, z))), o.cloth)); }
  { const c = F.paint(F.at(new THREE.CircleGeometry(0.0055, 10).rotateX(-Math.PI / 2), 0, BED + 0.0007, il / 2), '#d9cfb4'); P.push(c); } // the spot
  // pockets: a leather cup, a brass iron round the mouth, a strap to the apron
  for (const sx of [-1, 1]) for (const lz of [-1, 0, 1]) { const x = sx * (iw + (lz ? 0.012 : 0.03)), z = lz * (il + 0.012), r = lz ? R : R * 0.94, S: F.Pt[] = [[r - 0.004, 0, 1], [r - 0.006, -0.03], [r - 0.014, -0.075], [0.026, -0.105], [0, -0.112, 1]];
    P.push(F.paint(shade(F.at(flip(F.turned(S, q.e)), x, top - 0.004, z), (_x, y) => 0.42 + 0.5 * Math.max(0, (y - top + 0.12) / 0.12)), '#33261c'));
    P.push({ mat: artMats().upholstery, color: LEATHER, g: F.cloth(F.at(F.turned([[0, -0.118, 1], [0.03, -0.111], [r - 0.008, -0.078], [r + 0.001, -0.03], [r + 0.002, -0.012, 1]].reverse() as F.Pt[], q.e), x, top - 0.004, z), LEATHER).g });
    P.push(F.brass(F.at(new THREE.TorusGeometry(r - 0.001, 0.0042, fine ? 10 : 5, fine ? 48 : 18).rotateX(Math.PI / 2), x, top + 0.0005, z), BR)); }
  // frame: panelled, set back, a bead along its foot
  const ax = o.w / 2 - 0.075, az = o.L / 2 - 0.075, ah = 0.155, ay = top - 0.078 - ah / 2, bays = o.L > 3 ? 3 : 2;
  for (const [half, off, turn, n] of [[az, ax, Math.PI / 2, bays * 1], [az, ax, -Math.PI / 2, bays], [ax, az, 0, 1], [ax, az, Math.PI, 1]] as const) for (let i = 0; i < n; i++) { const pw = 2 * half / n; for (const p of F.panel(pw, ah, q.e, (g, d) => F.timber(g, F.shadeOf(wood, 0.92), d), { stile: 0.034, depth: 0.012, raise: 0.03, field: 0 })) { F.at(p.g, -half + pw * (i + 0.5), ay, -off); p.g.rotateY(turn); P.push(p); } if (!i) { const b = F.timber(F.at(F.run([[0, 0, 1], [0.01, 0.002], [0.012, 0.01], [0.008, 0.018], [0, 0.02, 1]], 2 * half, q.e, 1), 0, ay - ah / 2 - 0.01, -off), F.shadeOf(wood, 0.82), 0); b.g.rotateY(turn); P.push(b); } }
  W(F.at(new THREE.BoxGeometry(2 * ax - 0.02, 0.02, 2 * az - 0.02), 0, ay - ah / 2 + 0.02, 0), 0.5); // seen from a chair: closed
  const k = o.L > 3 ? 1.12 : 1; for (const sx of [-1, 1]) for (const lz of o.L > 3 ? [-1, 0, 1] : [-1, 1]) for (const p of leg(ay + ah / 2 - 0.02, k, wood, q)) P.push({ ...p, g: F.at(p.g, sx * (ax - 0.075), 0, lz * (az - 0.085)) });
  return P;
}
/** A surface seen from inside. */
function flip(g: THREE.BufferGeometry) { const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, a); } const n = g.attributes.normal; for (let i = 0; i < n.array.length; i++) (n.array as Float32Array)[i] *= -1; return g; }
export const BALL = 0.0286;
export const ball = (color: string, level: 'B' | 'C'): Piece[] => [F.glazed(F.at(new THREE.SphereGeometry(BALL, level === 'C' ? 40 : 14, level === 'C' ? 28 : 10), 0, BALL, 0), color)];
/** The shade under a ball: cloth, darker towards the middle. */
export function ballShade(cloth: string): Piece { const g = new THREE.RingGeometry(0, 0.044, 14, 3).rotateX(-Math.PI / 2); F.at(g, 0, 0.0006, 0); return F.cloth(shade(g, (x, _y, z) => 1 - 0.62 * Math.max(0, 1 - Math.hypot(x, z) / 0.044)), cloth); }
/** A cue, butt at 0, tip at 1.45 along +y: ash, a dark butt let in with four points, brass where the two halves meet. */
export function cue(level: 'B' | 'C', butt = '#4a2c1c'): Piece[] {
  const e = level === 'C' ? 1.2e-4 : 1.4e-3; return [F.timber(F.turned([[0, 0.0, 1], [0.0125, 0, 1], [0.0148, 0.006], [0.0146, 0.03, 1], [0.0122, 0.42, 1]], e), butt, 1), F.brass(F.turned([[0.0124, 0.42, 1], [0.0128, 0.424], [0.0126, 0.446, 1]], e), BR), F.timber(F.turned([[0.0121, 0.446, 1], [0.0098, 0.8], [0.0066, 1.425, 1]], e), '#c9a877', 1), F.paint(F.turned([[0.0066, 1.425, 1], [0.0064, 1.44, 1]], e), '#e8dfc8'), F.paint(F.turned([[0.0064, 1.44, 1], [0.005, 1.447], [0, 1.45, 1]], e), '#5b6f86')];
}

// VIS-06B and VIS-06C: the definitive back hall ("achterhal") and landing ("overloop"), beside the four studies of VIS-06A (back.ts), which stay as they were.
// Chosen by the owner: the joinery of A, the two openings of C, a little of what B keeps at hand.
//   back hall  the way from the house to the garden. Fired tiles instead of flags, one direction in the ceiling (outward), painted joinery, and the glass
//              takes the wall: thin stiles, a low foot, so grass is what one sees from the front door. Oak stays where the hall ends.
//   landing    the end of climbing. One beam, limed joists, linen panelling, a runner from the last tread to the window, and beside that window the only chair.
// No clue, door, switch, lamp name or collider that a puzzle needs is another than in the game.
import * as THREE from 'three';
import type { BackStudy } from '../core/study';
import type { World } from '../interactions/world';
import { type Ctx, floor } from '../world/arch';
import { softBox } from '../world/artkit';
import { armchair } from '../world/furniture';
import { type Batcher, getKit, planMatrix } from '../world/kit';
import { READ_LAMP } from '../world/lightField';
import { CEIL, GF, UCEIL, UF } from '../world/layout';
import { along, birches, lampOn, restart, type Run } from './back';
import * as B from './botany';
import * as F from './families';
import { clearGlass, flagMat, lay, look } from './hall';
import * as P_ from './hallParts';
import { named, rugParts } from './hallRoom';
import * as H from './heerdParts';
import { EIK } from './heerdPlusParts';
import { patch, type Piece } from './sculpt';
import * as V from './veluwe';

/** Colours that belong to these two places. Hall: pine green and blue-grey stone. Here: weathered sage over red tiles; upstairs linen and heather. */
export const BACK = { dado: '#b5a47d', white: '#cfbd97', tile: '#bb9a82', sill: '#8d8a80', linen: '#bcaa88', heather: '#7d6a61', oat: '#8b7a5e', moss: '#6f6a4e' } as const;
const e = 1.4e-3, { wallAt } = P_, HI = 0.86, U = CEIL - 0.035, W0 = 85.08, E0 = 91.92, S0 = 98.08, N0 = 103.92, E1 = 94.92, CH = 'mHall';
const paintD = (col: string) => (k: number): P_.Make => (g) => F.paint(g, F.shadeOf(col, k)), oak = (g: THREE.BufferGeometry, s = 1, d: 0 | 1 | 2 = 0) => F.timber(g, F.shadeOf(look().frame, s), d), white = (g: THREE.BufferGeometry, s = 1) => F.paint(g, F.shadeOf(BACK.white, s));
/** Matt stoneware and weathered zinc instead of a glaze: for these few pieces a batch of their own would cost the view from the front door a draw call per room. */
const matt = (P: Piece[]): Piece[] => P.map((p) => ({ ...p, mat: F.paint(p.g, '#ffffff').mat }));
/** Plain edges, for what is too thin to show a rounded one. */
const slat = (x0: number, x1: number, y0: number, y1: number, d: number) => F.at(new THREE.BoxGeometry(x1 - x0, y1 - y0, d), (x0 + x1) / 2, (y0 + y1) / 2, 0);
const bar = (x0: number, x1: number, y0: number, y1: number, d: number) => F.at(softBox(x1 - x0, y1 - y0, d, 0.004, 1), (x0 + x1) / 2, (y0 + y1) / 2, 0);

// ================================================================================================ the glass between back hall and billiard room
const GLASS = { at: 90, w: 3.0, h: 2.31 }, LEAF = { w: 1.0, h: 2.25 }, FOOT = 0.3;
/** One glazed panel, x from 0 to w: 48 mm stiles, a kick board no higher than a shoe needs, two by four panes. */
function light2(w: number, h: number, o: { stile: number; cols: number; rows: number; foot: number }): Piece[] {
  const s = o.stile, y0 = o.foot, y1 = h - 0.07, t = 0.044, P: Piece[] = [white(bar(0, s, 0, h, t)), white(bar(w - s, w, 0, h, t), 0.98), white(bar(s, w - s, 0, y0, t * 0.8), 0.95), white(bar(s, w - s, y1, h, t), 1.02)];
  for (const q of [-1, 1]) P.push(white(F.at(slat(s + 0.05, w - s - 0.05, 0.07, y0 - 0.05, 0.008), 0, 0, q * t * 0.42), 1.03)); // a raised field on the kick board
  for (let i = 1; i < o.cols; i++) { const x = s + (w - 2 * s) * i / o.cols; P.push(white(slat(x - 0.009, x + 0.009, y0, y1, 0.03), 0.99)); }
  for (let i = 1; i < o.rows; i++) { const y = y0 + (y1 - y0) * i / o.rows; P.push(white(slat(s, w - s, y - 0.009, y + 0.009, 0.03), 1.0)); }
  P.push({ mat: clearGlass(), color: '#eef0ea', g: F.at(new THREE.BoxGeometry(w - 2 * s, y1 - y0, 0.005), w / 2, (y0 + y1) / 2, 0) }); return P;
}
/** The door in it: the same glass, brass to hold and brass where a boot pushes. Same hinge, width and height as the door it replaces. */
function leaf(b: Batcher) {
  const w = LEAF.w - 0.006, br = '#a98a4c', P = light2(w, LEAF.h - 0.012, { stile: 0.075, cols: 2, rows: 4, foot: FOOT });
  for (const q of [-1, 1]) { const x = w - 0.038, z = q * 0.026; P.push(F.brass(F.at(softBox(0.036, 0.2, 0.004, 0.0015, 1), x, 1.05, z), br), F.brass(F.at(new THREE.CylinderGeometry(0.008, 0.008, 0.036, 8).rotateX(Math.PI / 2), x, 1.08, z + q * 0.018), br), F.brass(F.at(softBox(0.115, 0.016, 0.011, 0.005, 1), x - 0.048, 1.08, z + q * 0.036), br), F.brass(F.at(softBox(w - 0.12, 0.13, 0.0016, 0.0006, 1), w / 2, 0.085, q * 0.0235), F.shadeOf(br, 0.9))); }
  for (const y of [0.24, 1.14, 2.02]) P.push(F.brass(F.at(new THREE.CylinderGeometry(0.0085, 0.0085, 0.1, 8), 0.002, y, 0.03), br));
  for (const p of P) { p.g.userData.hue = 0.78; F.at(p.g, 0.003, 0.008, 0); b.add(p.mat, p.g, new THREE.Matrix4(), p.color, 'main', false, 0); p.g.dispose(); }
}
/** The doors to the washroom and the bath: painted like the wall they stand in, two fields, one brass knob. Nobody has to notice them before they are needed. */
function quietDoor(b: Batcher, color: string) {
  const w = 0.89, h = 2.185, s = 0.105, mid = 0.92, br = '#a98a4c', k = (g: THREE.BufferGeometry, v = 1) => F.paint(g, F.shadeOf(color, v)), P: Piece[] = [k(bar(0, s, 0, h, 0.042)), k(bar(w - s, w, 0, h, 0.042), 0.99), k(slat(s, w - s, 0, 0.2, 0.042), 0.97), k(slat(s, w - s, mid, mid + 0.13, 0.042)), k(slat(s, w - s, h - 0.12, h, 0.042), 1.01), k(slat(s, w - s, 0.2, h - 0.12, 0.014), 0.9)];
  for (const q of [-1, 1]) { for (const [a, z] of [[0.2, mid], [mid + 0.13, h - 0.12]]) P.push(k(F.at(new THREE.BoxGeometry(w - 2 * s - 0.07, z - a - 0.07, 0.012), w / 2, (a + z) / 2, q * 0.0085), 1.01)); P.push(F.paint(F.at(new THREE.BoxGeometry(0.036, 0.16, 0.004), w - 0.052, 1.0, q * 0.022), br), F.paint(F.at(new THREE.SphereGeometry(0.024, 10, 6).scale(1, 1, 0.8), w - 0.052, 1.02, q * 0.052), br), F.paint(F.at(new THREE.CylinderGeometry(0.008, 0.008, 0.03, 8).rotateX(Math.PI / 2), w - 0.052, 1.02, q * 0.034), br)); }
  for (const p of P) { F.at(p.g, 0.003, 0.008, 0); b.add(p.mat, p.g, new THREE.Matrix4(), p.color, 'main', false, 0); p.g.dispose(); }
}
function screen(c: Ctx, w: World) {
  const Z = 104, x0 = GLASS.at - GLASS.w / 2, x1 = GLASS.at + GLASS.w / 2, top = GF + GLASS.h, at = planMatrix(0, 0, Z), P: Piece[] = [], jamb = 0.05, side = GLASS.w / 2 - 0.5 - 0.06 - jamb;
  const solid = (a: number, b: number, lo: number, hi: number) => w.visualPassThrough.add(c.col.addBox(a, b, Z - 0.07, Z + 0.07, lo, hi, { occludes: true }));
  for (const s of [-1, 1]) { const a = GLASS.at + s * 0.5, o = GLASS.at + s * GLASS.w / 2, m = [Math.min(a, a + s * 0.06), Math.max(a, a + s * 0.06)], j = [Math.min(o, o - s * jamb), Math.max(o, o - s * jamb)]; P.push(white(bar(m[0], m[1], GF, top - 0.05, 0.09), 1), white(bar(j[0], j[1], GF, top, 0.16), 0.97));
    lay(c, light2(side, LEAF.h, { stile: 0.048, cols: 2, rows: 4, foot: FOOT }), planMatrix(s > 0 ? m[1] : j[1], GF, Z), CH); solid(Math.min(o, a), Math.max(o, a), GF, top); }
  P.push(white(bar(x0, x1, top - 0.05, top, 0.16), 0.97)); // no light over the door: through it one saw only the dark boards over the billiard room
  lay(c, P, at, CH);
}

// ================================================================================================ back hall
/** Where feet go here: from the hall to the glass, to the library, to the cellar. */
const path = (x: number, z: number) => { const g = (d: number, s: number) => Math.exp(-d * d / (2 * s * s)), seg = (ax: number, az: number, bx: number, bz: number, s: number) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return g(Math.hypot(x - ax - t * dx, z - az - t * dz), s); }; return Math.min(1, Math.max(seg(88.7, 98, 90, 104, 0.55), 0.8 * seg(88.4, 98.2, 85, 101, 0.42), 0.5 * seg(89, 98.6, 92, 98.9, 0.35))); };
/** Red tiles a foot square, laid in half bond with the long joints running out to the garden; a stone threshold where the flags of the hall stop. */
function tiles(c: Ctx) {
  const M = flagMat(), S = new P_.Slabs(), s = 0.3; floor(c, 85, 92, 98, 104, GF - 0.007, M, '#8a7663', 0.193, false, 1.6);
  const worn = (x: number, z: number) => 0.9 + 0.2 * path(x, z), h = (i: number, j: number) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return v - Math.floor(v); };
  for (let i = 0; 85 + i * s < 92; i++) for (let j = -1; j < 21; j++) { const x = 85 + i * s, z = 98.12 + j * s + (i % 2) * s / 2, r = h(i, j), hot: [number, number, number] = r > 0.86 ? [0.95, 0.82, 0.74] : r < 0.12 ? [1.14, 0.92, 0.72] : [1.08, 0.86, 0.74]; S.add(P_.within(P_.rect(x, x + s, z, z + s), 85, 92, 98.12, 104), GF, { spread: 0.24, tint: hot, joint: 0.003, seed: 9, worn }); }
  c.b.add(M, S.geometry(), new THREE.Matrix4(), BACK.tile, CH, true, 0);
  const D = new P_.Slabs(); for (const [a, b] of [[86.4, 87.86], [87.86, 89.2], [89.2, 90.6]] as const) D.add(P_.rect(a, b, 97.9, 98.12), GF + 0.002, { spread: 0.08, tint: [0.92, 0.95, 1], seed: 4 }); for (const [a, b] of [[85, 86.4], [90.6, 92]] as const) D.add(P_.rect(a, b, 98, 98.12), GF, { spread: 0.08, tint: [0.92, 0.95, 1], seed: 4 });
  c.b.add(M, D.geometry(), new THREE.Matrix4(), BACK.sill, CH, true, 0);
}
/** Limed boards on nine limed joists, all pointing at the garden. No dark timber: this ceiling is there to hand the daylight on. */
function ceilingDown(c: Ctx) {
  lay(c, [V.plaster(F.at(new THREE.PlaneGeometry(E0 - W0 + 0.1, N0 - S0 + 0.1), 0, 0, 0, Math.PI / 2), '#efe8d8')], planMatrix((W0 + E0) / 2, U, (S0 + N0) / 2), CH, 'wool', false);
  for (let i = 0; i < 9; i++) lay(c, [V.plaster(F.at(softBox(N0 - S0, 0.11, 0.085, 0.005, 1), 0, -0.055, 0), F.shadeOf('#e4dac3', 0.97 + 0.02 * (i * 5 % 3)))], planMatrix(85.3 + i * 0.8, U, (S0 + N0) / 2, Math.PI / 2), CH, 'wool', false);
}
/** A north wall as one sheet of lime with its openings cut out: the wall behind it is built of blocks, and by low light their joints drew lines over the doors. */
function sheet(c: Ctx, x0: number, x1: number, y0: number, y1: number, holes: [number, number, number][]) {
  const s = new THREE.Shape(); s.moveTo(x0, y0); for (const [a, b, h] of holes) { s.lineTo(a, y0); s.lineTo(a, y0 + h); s.lineTo(b, y0 + h); s.lineTo(b, y0); } s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.closePath();
  const g = new THREE.ShapeGeometry(s), uv = g.attributes.uv as THREE.BufferAttribute, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.4, p.getY(i) / 2.4);
  lay(c, [V.plaster(g, '#f3e9d4')], new THREE.Matrix4().makeTranslation(0, 0, -(N0 - 0.004)), CH, 'wool', false);
}
const cove = (l: number, col: string, k = 1): Piece[] => [F.paint(F.run([[0, 0, 1], [0.014, 0, 1], [0.02, 0.012], [0.03, 0.03], [0.05, 0.05], [0.054, 0.066, 1], [0, 0.066, 1]], l, e), F.shadeOf(col, k))];
const WALLS: Run[] = [['n', S0, W0, 86.4], ['n', S0, 90.6, E0], ['e', W0, S0, N0], ['s', N0, W0, E0], ['w', E0, S0, N0]];
/** Clear wall between doors; the cellar door with its three seals keeps the wall round it. */
const DADO: Run[] = [['n', S0, W0, 86.3], ['n', S0, 90.7, E0], ['e', W0, S0, 100.34], ['e', W0, 101.66, N0], ['s', N0, W0, 85.92], ['s', N0, 87.08, 88.38], ['s', N0, 91.62, E0], ['w', E0, 99.5, N0]];
/** The door to the library is the one door here that leads to a great room: a head on its casing says so from the hall. */
function libraryDoor(c: Ctx) { const y = GF + 2.3 + 0.075; lay(c, [oak(F.at(softBox(1.3, 0.13, 0.04, 0.004, 1), 0, 0.065, -0.02), 0.98), oak(F.run([[0, 0, 1], [0.05, 0, 1], [0.056, 0.012], [0.084, 0.034], [0.09, 0.05, 1], [0, 0.056, 1]].map(([a, b, q]) => [a, b + 0.13, q] as F.Pt), 1.42, e), 1.03)], wallAt(W0, y, 101, 'e'), CH); }

// ---- what stands ready there: things for outside, each in the singular
/** A wooden shoe, carved from one block, toe up. `side`: +1 the right one. */
function klomp(side: 1 | -1): Piece[] {
  // sections heel → toe: z, floor, half width, height, lean of the axis outward
  const K = [[0.128, 0.012, 0.012, 0.05], [0.122, 0.004, 0.032, 0.066], [0.09, 0, 0.041, 0.076], [0.03, 0, 0.04, 0.078], [-0.03, 0.001, 0.046, 0.083], [-0.085, 0.002, 0.05, 0.082], [-0.13, 0.008, 0.041, 0.07], [-0.158, 0.022, 0.026, 0.062], [-0.176, 0.044, 0.008, 0.066]], at5 = (u: number, k: number) => { const t = u * (K.length - 1), i = Math.min(K.length - 2, Math.floor(t)), f = t - i, s = f * f * (3 - 2 * f); return K[i][k] + (K[i + 1][k] - K[i][k]) * s; };
  const g = patch((u, v, o) => { const a = v * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), y0 = at5(u, 1), y1 = at5(u, 3), hw = at5(u, 2), m = (y0 + y1) / 2, h = (y1 - y0) / 2; o.set(side * 0.012 * Math.sin(u * Math.PI) + hw * Math.sign(c) * Math.abs(c) ** 0.8, m + h * Math.sign(s) * Math.abs(s) ** 0.75, at5(u, 0)); }, 16, 14, { closeV: true });
  const hole = patch((u, v, o) => { const a = v * Math.PI * 2; o.set(side * 0.004 + Math.cos(a) * 0.029 * u, 0.0795, 0.055 + Math.sin(a) * 0.056 * u); }, 1, 14, { closeV: true, dir: [0, 1, 0] }), rim = F.at(new THREE.TorusGeometry(0.031, 0.0055, 5, 16).rotateX(Math.PI / 2).scale(1, 1, 1.8), side * 0.004, 0.0775, 0.055);
  return [F.timber(V.shade(g, (_x, y, z) => 0.8 + 0.24 * Math.min(1, y / 0.05) - 0.12 * Math.max(0, (-z - 0.1) / 0.08)), '#b89a6c', 2), F.paint(hole, '#3a2c1f'), F.timber(rim, '#a88a5e', 2)];
}
/** A zinc watering can: body, long spout with its rose, one hoop over and one behind. */
function gieter(): Piece[] {
  const z = '#8f8b7c', T = THREE.Vector3, tube = (pts: [number, number, number][], r: number, n = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new T(...p))), n, r, 6), P: Piece[] = [F.glazed(V.shade(F.turned([[0, 0, 1], [0.104, 0, 1], [0.108, 0.008], [0.105, 0.016, 1], [0.106, 0.12, 1], [0.109, 0.124], [0.106, 0.128, 1], [0.105, 0.235, 1], [0.109, 0.24], [0.104, 0.245, 1], [0.098, 0.2, 1]], e), (_x, y) => 0.82 + 0.2 * Math.min(1, y / 0.14)), z)];
  P.push(F.paint(F.at(new THREE.CircleGeometry(0.1, 18).rotateX(-Math.PI / 2), 0, 0.2, 0), '#2f3433'), F.glazed(tube([[0.09, 0.045, 0], [0.17, 0.11, 0], [0.24, 0.215, 0], [0.285, 0.29, 0]], 0.0135), z));
  { const rose = F.turned([[0.012, 0, 1], [0.036, 0.04, 1], [0.037, 0.044], [0, 0.05, 1]], e); rose.rotateZ(-0.56); P.push(F.glazed(F.at(rose, 0.282, 0.284, 0), z)); }
  P.push(F.glazed(tube([[0.075, 0.238, 0], [0.06, 0.32, 0], [-0.03, 0.335, 0], [-0.095, 0.24, 0]], 0.0065, 14), z), F.glazed(tube([[-0.1, 0.235, 0], [-0.17, 0.2, 0], [-0.165, 0.1, 0], [-0.104, 0.055, 0]], 0.0065, 14), z)); return P;
}
/** A shallow gathering basket, coiled straw, one hoop. Hangs by the hoop from y = 0. */
function mand(): Piece[] { const P: Piece[] = [], n = 6, y0 = -0.4; for (let i = 0; i < n; i++) { const t = i / (n - 1), g = new THREE.TorusGeometry(0.115 + 0.075 * Math.sqrt(t), 0.0125, 5, 22).rotateX(Math.PI / 2).scale(1.35, 1, 1); P.push(F.timber(V.shade(F.at(g, 0, y0 + 0.012 + i * 0.021, 0), () => 0.82 + 0.05 * i + 0.05 * (i % 2)), '#b0925c', 0)); } P.push(F.timber(F.at(new THREE.CylinderGeometry(0.115, 0.115, 0.01, 20).scale(1.35, 1, 1), 0, y0 + 0.008, 0), '#8f744a', 0), F.timber(F.at(new THREE.TorusGeometry(0.19, 0.0085, 5, 18, Math.PI).scale(1, 1.55, 1).rotateY(Math.PI / 2), 0, y0 + 0.105, 0), '#8c6f45', 1)); return P; }
/** A walking stick, hung by its crook from y = 0. */
const stok = (): Piece[] => [F.timber(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.055, -0.075, 0], [0.052, -0.02, 0], [0.028, 0.012, 0], [-0.004, -0.004, 0], [-0.014, -0.05, 0], [-0.012, -0.4, 0], [-0.006, -0.86, 0]].map((p) => new THREE.Vector3(...p))), 26, 0.0095, 7), '#7a5a3a', 1), F.brass(F.at(new THREE.CylinderGeometry(0.0105, 0.009, 0.03, 8), -0.006, -0.87, 0), '#8f7a4a')];
/** The long bench under its rail, where the light from the garden falls. */
function readyWall(c: Ctx) {
  const zb = 101.62, len = 2.2, rail = 1.72, X = E0; lay(c, named('bank', H.bench(len, 0.38, 0.45, EIK.piece)), wallAt(X - 0.045, GF, zb, 'w').multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.21)), CH); c.col.addBox(X - 0.47, X, zb - len / 2, zb + len / 2, GF, GF + 0.46);
  lay(c, [F.paint(F.run([[0, 0, 1], [0.02, 0, 1], [0.026, 0.008], [0.026, 0.086], [0.02, 0.094, 1], [0, 0.094, 1]], len, e), F.shadeOf(BACK.dado, 0.96))], wallAt(X, GF + rail - 0.047, zb, 'w'), CH);
  const peg = (z: number, P: Piece[] | null, out: number, dy = 0) => { lay(c, [P_.stud(0.085, 0.0075)], wallAt(X - 0.024, GF + rail, z, 'w'), CH); if (P) lay(c, P, wallAt(X - 0.024 - out, GF + rail + dy, z, 'w'), CH); };
  peg(100.72, named('stok', stok()), 0.05, 0.004); peg(101.17, null, 0); peg(101.62, named('mand', mand()), 0.2, 0.012); peg(102.07, null, 0); peg(102.52, named('strohoed', H.hatOnHook()), 0.03, 0.005);
  for (const [s, dz, dy] of [[-1, 0.0, 0.05], [1, 0.12, -0.12]] as const) lay(c, named('klomp', klomp(s)), planMatrix(X - 0.3, GF + 0.001, 102.86 + dz, Math.PI / 2 + dy), CH);
  lay(c, named('gieter', matt(gieter())), planMatrix(X - 0.24, GF + 0.001, 103.5, 0.5), CH); c.col.addBox(X - 0.38, X - 0.06, 103.36, 103.68, GF, GF + 0.35);
}

// ================================================================================================ landing
const NOOK = { at: 92.7, w: 3.0, h: 2.56 };
const UP: Run[] = [['e', W0, 100.66, N0], ['s', N0, W0, 86.92], ['s', N0, 88.08, 91.07], ['s', N0, 94.33, E1], ['w', E1, 98.42, N0]];
/** One main beam where the hall had five; between it and both ends the limed joists of the hall run on. */
function ceilingUp(c: Ctx) {
  const top = UCEIL + 0.01, at = [97.0, 100.5, N0 + 0.12], z = 100.5; lay(c, V.beamParts(9.84, 0.24, 0.27, look().frame, 80, 0.012, 0.6), planMatrix(90, top, z), CH); for (const s of [-1, 1]) lay(c, [oak(F.at(softBox(0.5, 0.17, 0.2, 0.02, 1), 0.25, -0.085, 0), 0.98)], planMatrix(90 + s * 4.92, top - 0.262, z, s > 0 ? Math.PI : 0), CH);
  for (let i = 0; i + 1 < at.length; i++) for (let k = 0; k < 15; k++) { const a = at[i] + 0.12, b = at[i + 1] - 0.12; lay(c, [V.plaster(F.at(softBox(b - a, 0.1, 0.085, 0.004, 1), 0, -0.05, 0), F.shadeOf('#d9ccb2', 0.98 + 0.02 * ((k * 3 + i) % 4)))], planMatrix(85.66 + k * 0.62, top, (a + b) / 2, Math.PI / 2), CH, 'wool', false); }
  for (const r of [['e', W0, 97, N0], ['w', E1, 97, N0], ['s', N0, W0, E1]] as Run[]) along(r, UCEIL - 0.062, (l) => cove(l, BACK.white, 0.98), c);
  along(['e', W0, 95.5, 99.34], UF, (l) => [oak(F.run([[0, 0, 1], [0.024, 0, 1], [0.024, 0.11, 1], [0.018, 0.125], [0.014, 0.13, 1], [0, 0.13, 1]], l, e), 0.95)], c); // the wall of the lake painting stays bare, as along the gallery; the panelling begins at the library door
}
/** The opening at the head of the stair, cased in linen white and deep as the wall: a frame round a window, not another timber portal. */
function nookCase(c: Ctx) {
  const { at, w, h } = NOOK, x0 = at - w / 2, x1 = at + w / 2, P: Piece[] = [white(bar(x0, x0 + 0.03, UF, UF + h, 0.2), 0.97), white(bar(x1 - 0.03, x1, UF, UF + h, 0.2), 0.97), white(bar(x0, x1, UF + h - 0.03, UF + h, 0.2), 0.95)];
  lay(c, P, planMatrix(0, 0, 104), CH);
  lay(c, [white(F.run([[0, 0, 1], [0.03, 0, 1], [0.036, 0.012], [0.06, 0.03], [0.066, 0.044, 1], [0, 0.05, 1]], w + 0.3, e), 1.02)], wallAt(at, UF + h + 0.1, N0, 's'), CH);
}
const rug = (c: Ctx, x: number, z: number, w: number, l: number, field: string, band: string, yaw = 0) => lay(c, named('vloerkleed', rugParts(w, l, field, band)), planMatrix(x, UF + 0.012, z, yaw), CH, 'wool', false);
/** Under the painting: low shelves that carry on what the library behind the next door begins. */
function shelves(c: Ctx, x: number) {
  const w = 1.7, d = 0.3, h = 0.78, P: Piece[] = [], t = (g: THREE.BufferGeometry, s = 1, k: 0 | 1 | 2 = 0) => P.push(F.timber(g, F.shadeOf(EIK.piece, s), k)); t(F.at(softBox(w + 0.05, 0.032, d + 0.03, 0.006, 1), 0, h - 0.016, 0), 1.06); for (const q of [-1, 0, 1]) t(F.at(softBox(0.028, h - 0.032, d - (q ? 0 : 0.02), 0.003, 1), q * (w / 2 - 0.014), (h - 0.032) / 2, 0), 0.94, 1);
  for (const y of [0.09, 0.42]) t(F.at(softBox(w - 0.05, 0.024, d - 0.02, 0.003, 1), 0, y, 0), 0.95); t(F.at(softBox(w - 0.05, 0.07, 0.02, 0.003, 1), 0, 0.045, -d / 2 + 0.03), 0.88); t(F.at(new THREE.BoxGeometry(w - 0.05, h - 0.1, 0.012), 0, h / 2, d / 2 - 0.01), 0.7);
  const r = V.rng(23), C = ['#6e5a4a', '#5d6550', '#4f5d66', '#7a4f42', '#8a7a5c', '#5f5560', '#a3957a']; // books as they are left: some leaning, two lying, gaps where one is being read
  for (const [y, a, b] of [[0.102, -0.8, -0.14], [0.102, 0.06, 0.6], [0.432, -0.8, -0.36], [0.432, 0.2, 0.79]] as const) for (let q = a; q < b;) { const th = 0.018 + 0.026 * r(), hh = 0.19 + 0.075 * r(), dd = 0.13 + 0.05 * r(); P.push(F.paint(F.at(new THREE.BoxGeometry(th - 0.002, hh, dd), q + th / 2, y + hh / 2, -d / 2 + 0.05 + dd / 2), F.shadeOf(C[Math.floor(r() * C.length)], 0.85 + 0.25 * r()))); q += th; }
  for (const p of F.bookPile([[0.26, 0.18, 0.034, '#5d6550', 0.06], [0.23, 0.16, 0.026, '#8a7a5c', -0.1]], e)) P.push({ ...p, g: F.at(p.g, 0.04, 0.434, 0) });
  const m = wallAt(x, UF, N0 - 0.045, 's').multiply(new THREE.Matrix4().makeTranslation(0, 0, -d / 2)); lay(c, named('boekenplank', P), m, CH); c.col.addBox(x - w / 2, x + w / 2, N0 - d - 0.05, N0, UF, UF + h);
  const on = (P2: Piece[], dx: number, y = h) => lay(c, P2, m.clone().multiply(new THREE.Matrix4().makeTranslation(dx, y, 0)), CH); on(named('schaal', matt(B.crock(0.1, 0.15, '#8a8672'))), 0.55);
}
/** In the middle of ten metres of boards: one round table, so that the open floor is a place one walks round, not a rest. Beside the way from the stair to every door, and clear of the place where the game itself sets a player down (checkpoint `landing`, 89 / 100). */
function middle(c: Ctx) {
  const x = 90.7, z = 101.4; lay(c, named('ronde tafel', F.pedestalParts({ r: 0.55, h: 0.75, e, wood: EIK.piece })), planMatrix(x, UF, z), CH); c.col.addBox(x - 0.42, x + 0.42, z - 0.42, z + 0.42, UF, UF + 0.76);
  const y = UF + 0.75; lay(c, named('kruik', matt(H.jar(0.3, 0.12, '#a3927a'))), planMatrix(x + 0.06, y, z + 0.08), CH); lay(c, named('pijpenstro', B.moorGrass(24, 0.46, 12)), planMatrix(x + 0.06, y + 0.26, z + 0.08), CH);
  lay(c, named('boeken', F.bookPile([[0.27, 0.2, 0.032, '#5f5560', 0.3], [0.22, 0.16, 0.024, '#8a7a5c', 0.12]], e)), planMatrix(x - 0.26, y, z - 0.14, 0.5), CH);
}
/** The chair the runner leads to: daylight over one shoulder, a lamp behind the other, a book left open on the stool. */
function readingPlace(c: Ctx, w: World) {
  const x = 93.72, z = 107.75, yaw = Math.PI * 1.3, was = c.chunk; c.chunk = CH; armchair(c, x, z, UF, yaw, BACK.moss); c.chunk = was;
  rug(c, 92.95, 107.35, 2.1, 2.9, BACK.heather, BACK.oat, 0);
  const sx = x + Math.sin(yaw) * -0.98, sz = z; void sx; void sz; // kept clear: the way to the seat beside the linen room runs past here
  const st = { x: 92.78, z: 107.12, h: 0.36 }; lay(c, named('voetenbank', F.footstoolParts({ w: 0.52, d: 0.4, h: st.h, e, q: 0.5, color: F.shadeOf(BACK.moss, 0.94), wood: EIK.piece })), planMatrix(st.x, UF, st.z, yaw), CH); c.col.addBox(st.x - 0.22, st.x + 0.22, st.z - 0.22, st.z + 0.22, UF, UF + st.h);
  lay(c, named('boek', F.openBook(e, '#5d4a44')), planMatrix(st.x, UF + st.h + 0.042, st.z, yaw + 0.25), CH);
  // reading lamp: a slim brass standard behind the shoulder, linen shade
  const lx = 94.42, lz = 108.5, br = '#a08349', K = getKit(); lay(c, named('leeslamp', [F.brass(F.turned([[0, 0, 1], [0.125, 0, 1], [0.128, 0.008], [0.12, 0.018], [0.03, 0.03], [0.0095, 0.05], [0.0085, 1.3, 1], [0.014, 1.31], [0.012, 1.34], [0, 1.345, 1]], e), br)]), planMatrix(lx, UF, lz), CH);
  const cap = new THREE.CylinderGeometry(0.1, 0.17, 0.2, 20, 1, true).translate(0, 1.36, 0); c.b.add(K.M.glow, cap, planMatrix(lx, UF, lz), '#c99a5c', CH, false, 0); cap.dispose(); c.col.addBox(lx - 0.1, lx + 0.1, lz - 0.1, lz + 0.1, UF, UF + 1.4);
  READ_LAMP.value.set(lx, UF + 1.3, -lz, 0); // drawn by the room itself, so it is there whichever lamps the player stands near (world/lightField.ts)
}

// ================================================================================================
export function backFinal(): BackStudy {
  const panel = (c: Ctx, runs: Run[], y: number, col: string) => { for (const r of runs) along(r, y, (l) => P_.dado(l, HI, paintD(col)), c); };
  return {
    nook: NOOK, art: 89.55, billiard: { ...GLASS, leaf, clear: true }, tiled: true, boards: '#a98a66', frame: BACK.white, doors: { wc: BACK.white, bath: BACK.white, leaf: quietDoor },
    room(w, _g, c) { restart(); tiles(c); ceilingDown(c); panel(c, DADO, GF, BACK.dado); for (const r of WALLS) along(r, U - 0.066, (l) => cove(l, BACK.white), c); sheet(c, W0, E0, GF, U, [[86.03, 86.97, 2.22], [88.5, 91.5, GLASS.h]]); screen(c, w); libraryDoor(c); readyWall(c); birches(c, 87.72, GF + 1.86, 1.3); lampOn(c, w, 'e', W0, 99.72, 2.1, 2.6, 5.5); lampOn(c, w, 'w', E0, 100.1, 2.1, 2.8, 6); },
    landing(_w, _g, c) { ceilingUp(c); panel(c, UP, UF, BACK.linen); nookCase(c); sheet(c, W0, E1, UF, UCEIL, [[87.03, 87.97, 2.22], [NOOK.at - NOOK.w / 2, NOOK.at + NOOK.w / 2, NOOK.h]]); rug(c, 92.95, 100.3, 1.2, 6.2, BACK.heather, BACK.oat); shelves(c, 89.55); middle(c); return { x: 88.42, z: 103.9, /* so close to the corner 4 burnt a white spot in both walls */ dim: 1.7 }; },
    rear(w, _g, c) { readingPlace(c, w); },
  };
}

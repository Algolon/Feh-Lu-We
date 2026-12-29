// VIS-07: three directions for the billiard room, on the house of V6D. Studies: walkable, true to size, no light worked out for them.
//   A  garden room: the table stays upstairs. Stone floor, trellis, a table to pot at, one place to sit
//   B  classic: the table of the game in the middle, dark boards, oak and moss all round
//   C  garden salon: a regular seven-foot table beside the way to the garden. Stone where one walks, oak where one stays
// The room is an L: 6.84 m from the washroom wall to the east wall, a corner in the west with a window of its own. East of x 91.92 the back stair takes 0.8 m
// off the south side: the bay there is 4.69 m deep. That, and not the 5.5 m of the rest, decides which table can be played on.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BilliardStudy } from '../core/study';
import type { GameApi, World } from '../interactions/world';
import { makeAction, makeLamp } from '../interactions/props';
import type { Ctx } from '../world/arch';
import { artMats, softBox } from '../world/artkit';
import type { LampModel } from '../world/furniture';
import { getKit, planMatrix, v3 } from '../world/kit';
import { BILLIARD_GALLERY_R02, GF, UCEIL, UF } from '../world/layout';
import { light, type Run } from './back';
import { BALL, BED, HOUSE_SIZE, SEVEN, ball, ballShade, cue, tableParts, type TableSpec } from './billiard';
import * as B from './botany';
import { FRONT, front, glassArea, type FrontId } from './facade';
import type { Fabric } from './fabric';
import * as F from './families';
import { flagMat, lay as put_ } from './hall';
import * as P_ from './hallParts';
import { named, rugParts } from './hallRoom';
import * as H from './heerdParts';
import { EIK } from './heerdPlusParts';
import { cord, patch, stuffedCushion, type Piece } from './sculpt';
import { soft } from './soft';
import * as V from './veluwe';

export type SalonId = 'A' | 'B' | 'C' | FrontId;
/** Inner faces of the room; the washroom takes the corner x < 88, z < 107. */
export const ROOM = { w: 85.08, wc: 88.08, e: 94.92, s: 104.08, wcN: 107.08, n: 109.572, /** the back stair: its corner and its face */ jx: 91.92, js: 104.885 } as const;
/** Where the table stands, centre and long side ('z' = towards the garden). */
export const PLACE = { B: { x: 91.5, z: 107.23, along: 'x', ...HOUSE_SIZE }, C: { x: 92.875, z: 107.23, along: 'z', ...SEVEN } } as const;
const e = 1.4e-3, CH = 'mBil', U = 3.112, /* the boards of the old ceiling hang under CEIL */ { wallAt } = P_, BR = '#a98a4c';
const K = { moss: '#6f7a5e', laken: '#3c6847', dark: '#6d4c34', oak: EIK.piece, linen: '#cbbf9f', chalk: '#e6dcc4', sage: '#9aa088', stone: '#dccfb2', leather: '#6b4630' } as const;
const T = (g: THREE.BufferGeometry, col: string, s = 1, d: 0 | 1 | 2 = 0) => F.timber(g, F.shadeOf(col, s), d), PT = (g: THREE.BufferGeometry, col: string, s = 1) => F.paint(g, F.shadeOf(col, s));
/** Nothing glazed in this room: the pots, balls and shades take the paint and the metal that are here already. One more glazed batch and the hall can no longer draw its own in one go (five calls more from the front door). */
let noMetal = false; // VIS-07B: the few nails of the sofa are painted and the stalks of three plants take the wood, or each costs a draw call of its own
const lay: typeof put_ = (c, P, m, chunk, cloth, shadow) => { const G = F.glazed(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)), '#fff').mat, pot = (P as { called?: string }).called === 'pot', shiny = /^(bal|biljartlamp)$/.test((P as { called?: string }).called ?? ''); put_(c, Object.assign(P.map((p) => (noMetal && p.mat === getKit().M.bark ? { ...p, mat: artMats().timber } : p)).map((p) => (p.mat === G || pot || (noMetal && p.mat === artMats().brass) ? { ...p, mat: shiny ? artMats().brass : getKit().M.paint } : p)), { called: (P as { called?: string }).called }) as Piece[], m, chunk, cloth, shadow); };
const at = (c: Ctx, P: Piece[], x: number, y: number, z: number, yaw = 0, cloth: Fabric = 'wool') => lay(c, P, planMatrix(x, y, z, yaw), CH, cloth);
const box = (c: Ctx, x: number, z: number, w: number, d: number, h: number, y = GF) => c.col.addBox(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y, y + h);

// ------------------------------------------------------------------------------------------------ the shell
const SOUTH_W: Run = ['n', ROOM.s, 88.08, 88.5], POST: Run = ['n', ROOM.s, 91.5, ROOM.jx], JOG: Run = ['w', ROOM.jx, ROOM.s, ROOM.js + 0.006], SOUTH_E: Run = ['n', ROOM.js, ROOM.jx - 0.006, ROOM.e], EAST: Run = ['w', ROOM.e, ROOM.js, ROOM.n], WC_E: Run = ['e', ROOM.wc, ROOM.s, ROOM.wcN + 0.006], WC_N: Run = ['n', ROOM.wcN, ROOM.w, ROOM.wc + 0.006], WEST: Run = ['e', ROOM.w, ROOM.wcN, ROOM.n];
const NORTH: Run[] = [['s', ROOM.n, ROOM.w, 87.33], ['s', ROOM.n, 88.67, 90.78], ['s', ROOM.n, 92.22, ROOM.e]], ALL: Run[] = [SOUTH_W, POST, JOG, SOUTH_E, EAST, WC_E, WC_N, WEST, ...NORTH];
/** The cornice does not stop for a door. */
const NW: Run = ['s', ROOM.n, ROOM.w, ROOM.e], SW: Run = ['n', ROOM.s, ROOM.wc, ROOM.jx], TOP: Run[] = [NW, SW, JOG, SOUTH_E, EAST, WC_E, WC_N, WEST];
/** Under the window the panelling runs on. */
const LOW: Run[] = [['s', ROOM.n, ROOM.w, 90.78], NORTH[2]];
/** Lime paint in another colour on a wall as it stands. */
function lime(c: Ctx, runs: Run[], y0: number, y1: number, col: string) { for (const r of runs) along2(r, (y0 + y1) / 2, (l) => { const g = new THREE.PlaneGeometry(l, y1 - y0), u = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * l / 2.4, u.getY(i) * (y1 - y0) / 2.4); return [V.plaster(F.at(g.rotateY(Math.PI), 0, 0, -0.006), col)]; }, c); }
/** What is left over the window, the garden door and the glass. */
function heads(c: Ctx, col: string, glass = col) { lime(c, [['s', ROOM.n, 87.33, 88.67]], 2.86, U, col); lime(c, [['s', ROOM.n, 87.33, 88.67]], GF, 1.12, col); lime(c, [['s', ROOM.n, 90.78, 92.22]], 2.6, U, col); lime(c, [['n', ROOM.s, 88.5, 91.5]], 2.75, U, glass); }
/** As along() of the back hall, in this room's batch. */
function along2(r: Run, y: number, f: (l: number) => Piece[], c: Ctx) { const [dir, face, a, b] = r, m = (a + b) / 2, ns = dir === 'n' || dir === 's'; if (b - a > 0.06) lay(c, f(b - a), wallAt(ns ? m : face, y, ns ? face : m, dir), CH); }
const panels = (c: Ctx, runs: Run[], hi: number, col: string, wood: boolean, wide = 0.7) => { for (const r of runs) along2(r, GF, (l) => P_.dado(l, hi, (k) => (g, d) => (wood ? T(g, col, k, d) : PT(g, col, k)), { wide }), c); };
const cornice = (c: Ctx, runs: Run[], col: string, wood = false) => { for (const r of runs) along2(r, U - 0.09, (l) => { const g = F.run([[0, 0, 1], [0.018, 0, 1], [0.024, 0.014], [0.036, 0.04], [0.062, 0.062], [0.068, 0.09, 1], [0, 0.09, 1]], l, e); return [wood ? T(g, col) : PT(g, col)]; }, c); };
/** Boards overhead, limed, running to the garden. */
function sky(c: Ctx, col: string, joists: string | null, step = 0.72) {
  const put = (x0: number, x1: number, z0: number, z1: number) => lay(c, [V.plaster(F.at(new THREE.PlaneGeometry(x1 - x0, z1 - z0), 0, 0, 0, Math.PI / 2), col)], planMatrix((x0 + x1) / 2, U, (z0 + z1) / 2), CH, 'wool', false);
  put(ROOM.wc, ROOM.jx, ROOM.s, ROOM.n); put(ROOM.jx, ROOM.e, ROOM.js, ROOM.n); put(ROOM.w, ROOM.wc, ROOM.wcN, ROOM.n);
  if (joists) for (let x = 85.44; x < 94.9; x += step) { const z0 = x < 88.1 ? ROOM.wcN : x > ROOM.jx ? ROOM.js : ROOM.s; lay(c, [V.plaster(F.at(softBox(ROOM.n - z0, 0.1, 0.075, 0.004, 1), 0, -0.05, 0), joists)], planMatrix(x, U, (z0 + ROOM.n) / 2, Math.PI / 2), CH, 'wool', false); }
}
type Zone = [x0: number, x1: number, z0: number, z1: number];
/** Blocks of oak laid in fishbone at 45°, cut along the walls. Two meshes: one per direction of the grain. */
function fishbone(c: Ctx, zones: Zone[], col: string, W = 0.1, n = 5) {
  const L = W * n, q = Math.SQRT1_2, r = V.rng(17);
  for (const dir of [0, 1] as const) { const pos: number[] = [], cl: number[] = []; for (const [x0, x1, z0, z1] of zones) {
    const cx = 90, cz = 107, N = 90; for (let i = -N; i < N; i++) for (let k = -14; k < 14; k++) { // in the turned frame a lies along (1,1), b along (−1,1)
      const a = i * W + k * 2 * L + (dir ? L - W : 0) + (dir ? 0 : 0), b = i * W + (dir ? 0 : 0), P0 = dir ? [[a + 0, b], [a + W, b], [a + W, b + L], [a + 0, b + L]] : [[a - 0, b], [a + L, b], [a + L, b + W], [a, b + W]]; void P0;
      const base = [i * W + k * 2 * L, i * W], A = dir ? [[base[0] + L, base[1]], [base[0] + L + W, base[1]], [base[0] + L + W, base[1] - L], [base[0] + L, base[1] - L]] : [[base[0], base[1]], [base[0] + L, base[1]], [base[0] + L, base[1] + W], [base[0], base[1] + W]];
      const pl = A.map(([u, v]) => ({ x: cx + (u - v) * q, z: cz + (u + v) * q, out: false })), xs = pl.map((p) => p.x), zs = pl.map((p) => p.z); if (Math.max(...xs) < x0 || Math.min(...xs) > x1 || Math.max(...zs) < z0 || Math.min(...zs) > z1) continue;
      const tone = 0.84 + 0.3 * r(), full = P_.within(pl, x0, x1, z0, z1); if (full.length < 3) continue; const mx = full.reduce((s, p) => s + p.x, 0) / full.length, mz = full.reduce((s, p) => s + p.z, 0) / full.length;
      const back = (p: { x: number; z: number }) => [((p.x - cx) + (p.z - cz)) * q, (-(p.x - cx) + (p.z - cz)) * q], w = 0.0035, inr = full.map((p) => { const dx = p.x - mx, dz = p.z - mz, d = Math.hypot(dx, dz) || 1, s = Math.max(0, 1 - w * 1.5 / d); return { x: mx + dx * s, z: mz + dz * s }; });
      const tri = (list: [{ x: number; z: number }, number][]) => { for (const [p, t] of list) { const [u, v] = back(p); pos.push(u, 0, -v); cl.push(t, t, t); } };
      for (let j = 0; j < full.length; j++) { const j2 = (j + 1) % full.length; tri([[full[j], tone * 0.55], [full[j2], tone * 0.55], [inr[j2], tone]]); tri([[full[j], tone * 0.55], [inr[j2], tone], [inr[j], tone]]); if (j && j2) tri([[inr[0], tone], [inr[j], tone], [inr[j2], tone]]); } } }
    const g = new THREE.BufferGeometry(), nn = pos.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); for (let i = 0; i < nn; i += 3) { const ax = pos[i * 3 + 3] - pos[i * 3], az = pos[i * 3 + 5] - pos[i * 3 + 2], bx = pos[i * 3 + 6] - pos[i * 3], bz = pos[i * 3 + 8] - pos[i * 3 + 2]; if (az * bx - ax * bz < 0) for (let t = 0; t < 3; t++) { const s = pos[i * 3 + 3 + t]; pos[i * 3 + 3 + t] = pos[i * 3 + 6 + t]; pos[i * 3 + 6 + t] = s; const u = cl[i * 3 + 3 + t]; cl[i * 3 + 3 + t] = cl[i * 3 + 6 + t]; cl[i * 3 + 6 + t] = u; } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_v, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.userData.keepColor = true;
    const p = F.timber(g, col, dir ? 2 : 0); p.g.rotateY(Math.PI / 4); lay(c, [p], planMatrix(90, GF + 0.008, 107), CH); }
}
const FLOOR: Zone[] = [[ROOM.wc, ROOM.jx, ROOM.s, ROOM.n], [ROOM.jx, ROOM.e, ROOM.js, ROOM.n], [ROOM.w, ROOM.wc, ROOM.wcN, ROOM.n]];
/** Pale sandstone in courses across the way, longer than wide; rubbed smooth where one walks from glass to garden. */
function flags(c: Ctx, zones: Zone[], col: string, seed = 3) {
  const S = new P_.Slabs(), r = V.rng(seed), way = (x: number, z: number) => { const m = 90 + (z - 104) * 0.27; return 0.93 + 0.14 * Math.exp(-(((x - m) / 0.6) ** 2)); };
  for (const [x0, x1, z0, z1] of zones) { let z = z0; while (z < z1 - 0.01) { let d = 0.42 + 0.16 * r(); if (z1 - z - d < 0.25) d = z1 - z; let x = x0 - 0.7 * r(); while (x < x1 - 0.01) { let l = 0.62 + 0.5 * r(); if (x1 - x - l < 0.22) l = x1 - x; S.add(P_.within(P_.rect(x, x + l, z, z + d), x0, x1, z0, z1), GF + 0.012, { spread: 0.14, tint: [1.02, 1, 0.94], joint: 0.003, seed, worn: way }); x += l; } z += d; } }
  for (const [x0, x1, z0, z1] of zones) lay(c, [PT(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), '#8d836f')], planMatrix((x0 + x1) / 2, GF + 0.0055, (z0 + z1) / 2), CH, 'wool', false); // the bed the joints show
  c.b.add(flagMat(), S.geometry(), new THREE.Matrix4(), col, CH, true, 0);
}
/** Soft shade on the floor under what stands there. One mesh for the room. */
function ground(c: Ctx, w: World, list: [x: number, z: number, w: number, d: number, k: number, far: number][]) {
  const pos: number[] = [], col: number[] = [], put = (p: number[]) => { pos.push(p[0], GF + 0.0145, -p[1]); col.push(0.05, 0.045, 0.04, p[2]); };
  for (const [x, z, sx, sz, k, far] of list) { const R: [number, number][][] = [0, 0.35, 1].map((f) => { const o: [number, number][] = []; for (const [ax, az, q] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let j = 0; j <= 4; j++) { const a = (q + j / 4) * Math.PI / 2; o.push([x + ax * sx / 2 + Math.cos(a) * far * f, z + az * sz / 2 + Math.sin(a) * far * f]); } return o; }), S = [k, k * 0.45, 0];
    for (let i = 1; i + 1 < R[0].length; i++) for (const p of [R[0][0], R[0][i], R[0][i + 1]]) put([...p, k]); for (let q = 0; q < 2; q++) for (let i = 0; i < R[0].length; i++) { const j = (i + 1) % R[0].length; for (const [a, b] of [[q, i], [q, j], [q + 1, j], [q, i], [q + 1, j], [q + 1, i]]) put([...R[a][b], S[a]]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  const m = new THREE.Mesh(g, w.material(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))); m.renderOrder = 0.5; m.name = 'salonGround'; g.translate(-90, 0, 107);
  const far = new THREE.LOD(); far.addLevel(m, 0).addLevel(new THREE.Object3D(), 13); far.position.set(90, 0, -107); far.userData.region = c.chunk; w.scene.add(far); // from the great hall nobody sees it: one call less in the heaviest view
}

// ------------------------------------------------------------------------------------------------ the table and what goes with it
/** Balls as the game has them: a grid of three by three, the window at the top. `up`: which way that is on the plan. */
const BALLS: [r: number, c: number, col: string][] = [[0, 0, '#b2332b'], [1, 2, '#d9ae35'], [2, 2, '#2f4f9a'], [2, 1, '#efe8d6']];
export function setTable(c: Ctx, o: { x: number; z: number; along: 'x' | 'z'; w: number; L: number }, y: number, spec: Omit<TableSpec, 'w' | 'L'>, chunk = CH, /** the window is on the other side: whoever stands with it before him sees the same nine places */ turn = false) {
  const yaw = o.along === 'x' ? Math.PI / 2 : 0, put = (P: Piece[], x: number, h: number, z: number, a = 0, f: Fabric = 'wool') => lay(c, P, planMatrix(x, h, z, a), chunk, f);
  put(named('biljarttafel', tableParts({ ...spec, w: o.w, L: o.L })), o.x, y, o.z, yaw); const sx = o.along === 'x' ? o.L : o.w, sz = o.along === 'x' ? o.w : o.L; c.col.addBox(o.x - sx / 2, o.x + sx / 2, o.z - sz / 2, o.z + sz / 2, y, y + 0.95);
  const bx = (sx - 0.34) / 3, bz = (sz - 0.34) / 3; for (const [r, k, col] of BALLS) { const s = turn ? -1 : 1, x = o.x + s * (k - 1) * bx, z = o.z + s * (1 - r) * bz; put(named('bal', [ballShade(spec.cloth)]), x, y + BED, z); put(named('bal', ball(col, spec.level)), x, y + BED + 0.0004, z); } void BALL;
  // laid down where no ball is, on the side away from the door
  { const lx = o.along === 'x', s = turn ? -1 : 1; lay(c, named('keu', cue(spec.level).map((p) => ({ ...p, g: F.at(F.at(p.g, 0, -0.72, 0), 0, 0, 0, Math.PI / 2) }))), planMatrix(o.x + s * (lx ? 0.55 : 0.12), y + BED + 0.0145, o.z + s * (lx ? 0.42 : 0.24), lx ? Math.PI / 2 + 0.1 : 0.09), chunk); }
}
/** Three shades of green glass on a brass bar, hung low enough to leave the eyes of the players in the dark. Same switch as the standing lamp. */
function barLamp(w: World, c: Ctx, o: { x: number; z: number; along: 'x' | 'z'; L: number }, y = GF + 1.72, top = U - 0.02, chunk = CH): LampModel {
  const half = o.L * 0.27, m = planMatrix(o.x, 0, o.z, o.along === 'x' ? 0 : Math.PI / 2), P: Piece[] = [F.brass(F.at(F.turned([[0.011, -half - 0.16, 1], [0.011, half + 0.16, 1]], e).rotateZ(Math.PI / 2), 0, y + 0.26, 0), BR)];
  for (const s of [-1, 1]) { P.push(F.brass(F.at(F.turned([[0.007, y + 0.26, 1], [0.007, top, 1]], e), s * half * 0.62, 0, 0), BR), F.brass(F.at(F.turned([[0.008, 0, 1], [0.045, 0.012], [0.05, 0.03, 1], [0, 0.03, 1]], e), s * half * 0.62, top - 0.03, 0), BR), F.brass(F.at(new THREE.SphereGeometry(0.02, 10, 8), s * (half + 0.17), y + 0.26, 0), BR)); }
  const bowls: THREE.BufferGeometry[] = []; for (const k of [-1, 0, 1]) { const x = k * half, r = 0.19, out: F.Pt[] = [[r, 0, 1], [r * 1.01, 0.006], [r * 0.96, 0.03], [r * 0.72, 0.105], [r * 0.4, 0.15], [0.045, 0.165, 1], [0.045, 0.2, 1]], inn: F.Pt[] = [[0.02, 0.15, 1], [r * 0.4, 0.14], [r * 0.7, 0.098], [r * 0.94, 0.028], [r * 0.985, 0.002, 1]];
    P.push((chunk === CH ? F.glazed : F.paint)(F.at(F.turned(out, e), x, y, 0), '#3f5a40'), F.brass(F.at(F.turned([[0.047, 0, 1], [0.05, 0.02], [0.03, 0.05], [0.012, 0.07, 1]], e), x, y + 0.195, 0), BR)); bowls.push(F.at(F.turned(inn, e), x, y, 0)); }
  lay(c, named('biljartlamp', P), m, chunk);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(bowls.flatMap((b) => Array.from(b.toNonIndexed().attributes.position.array)), 3)); g.applyMatrix4(m); g.translate(-o.x, -y, o.z);
  const mat = w.material(new THREE.MeshBasicMaterial({ color: '#ffd27a', side: THREE.DoubleSide })), obj = new THREE.Group(); obj.add(new THREE.Mesh(g, mat)); obj.position.set(o.x, y, -o.z); w.scene.add(obj); return { obj, glow: [mat], light: v3(o.x, y - 0.08, o.z) };
}
/** A standing lamp with a linen shade, for the direction without a table. */
function standing(w: World, c: Ctx, x: number, z: number, make: (g: THREE.BufferGeometry, col: string) => Piece = F.brass, col: string = BR): LampModel {
  at(c, named('staande lamp', [make(F.turned([[0, 0, 1], [0.13, 0, 1], [0.133, 0.008], [0.125, 0.018], [0.03, 0.03], [0.015, 0.05], [0.012, 1.42, 1], [0, 1.425, 1]], e), col)]), x, GF, z); box(c, x, z, 0.24, 0.24, 1.6);
  const mat = w.material(new THREE.MeshBasicMaterial({ color: '#ffd27a', side: THREE.DoubleSide })), obj = new THREE.Group(); obj.add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.21, 0.24, 20, 1, true).translate(0, 1.5, 0), mat)); obj.position.set(x, GF, -z); w.scene.add(obj); return { obj, glow: [mat], light: v3(x, GF + 1.45, z) };
}
/** Six cues upright in an oak rack, a shelf for the balls under a rail of brass. Back to the wall. */
function rack(c: Ctx, dir: P_.Dir, face: number, a: number, wood: string, floor = GF, chunk = CH) {
  const w = 0.86, P: Piece[] = [T(F.at(new THREE.BoxGeometry(w, 1.5, 0.014), 0, 0.98, -0.008), wood, 0.86, 1), T(F.at(softBox(w + 0.05, 0.05, 0.13, 0.006, 1), 0, 0.25, -0.066), wood), T(F.at(softBox(w + 0.02, 0.07, 0.05, 0.006, 1), 0, 1.5, -0.03), wood, 0.96), T(F.run([[0, 1.72, 1], [0.03, 1.72, 1], [0.036, 1.735], [0.075, 1.765], [0.08, 1.785, 1], [0, 1.79, 1]], w + 0.05, e, 1), wood, 1.05)];
  for (const s of [-1, 1]) P.push(T(F.at(softBox(0.045, 1.5, 0.03, 0.004, 1), s * (w / 2 - 0.02), 0.98, -0.02), wood, 1, 1));
  for (let i = 0; i < 6; i++) { if (i === 4) continue; for (const p of cue('B', i % 2 ? '#4a2c1c' : '#2f2621')) P.push({ ...p, g: F.at(p.g, -0.3 + i * 0.12, 0.277, -0.07, -0.02) }); } for (let i = 0; i < 6; i++) P.push(F.brass(F.at(new THREE.TorusGeometry(0.014, 0.003, 4, 10, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI), -0.3 + i * 0.12, 1.5, -0.056), BR));
  const ns = dir === 'n' || dir === 's'; lay(c, named('keuenrek', P), wallAt(ns ? a : face, floor, ns ? face : a, dir), chunk);
}
/** A long bench with a leather pad, for those who wait their turn. */
function pad(c: Ctx, x: number, z: number, w: number, yaw: number, col: string = K.leather) { const P: Piece[] = [...H.bench(w, 0.42, 0.4, EIK.piece)]; at(c, named('bank', P), x, GF, z, yaw); const n = 2; for (let i = 0; i < n; i++) at(c, named('kussen', [F.cloth(stuffedCushion({ w: w / n - 0.02, h: 0.07, d: 0.42, n: 11, fill: 1.15, seat: true }).g, col)]), x + Math.cos(yaw) * (i - 0.5) * w / n, GF + 0.4, z - Math.sin(yaw) * (i - 0.5) * w / n * -1, yaw, 'leather'); const t = Math.abs(Math.sin(yaw)) > 0.5; box(c, x, z, t ? 0.44 : w, t ? w : 0.44, 0.46); }
const pots = (c: Ctx, x: number, z: number, h: number, r: number, col: string, plant: Piece[], y = GF) => { at(c, named('pot', [...B.crock(h, r, col), B.soil(r * 0.88, h * 0.84, 5)]), x, y, z); at(c, named('plant', plant), x, y + h * 0.86, z, x * 3); if (y < GF + 0.1) box(c, x, z, r * 1.6, r * 1.6, 0.9); };
const herb = (c: Ctx, dir: P_.Dir, face: number, a: number, y: number, w: number, h: number, kind: number, wood: string = K.oak) => { const ns = dir === 'n' || dir === 's'; lay(c, named('gedroogde plant', F.pressedParts(w, h, kind, 8e-4, wood)), wallAt(ns ? a : face, GF + y, ns ? face : a, dir).multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.008)), CH); };
/** Two chairs that have been sat in, a small table between: the corner with the window in the west. */
function corner(c: Ctx, o: { rug: [string, string]; lamp?: boolean }) {
  at(c, named('vloerkleed', rugParts(2.0, 2.1, o.rug[0], o.rug[1])), 86.72, GF + 0.016, 108.32); at(c, named('fauteuil', soft('leather', K.leather)), 85.86, GF + 0.016, 108.72, Math.PI * 0.62, 'leather'); box(c, 85.86, 108.72, 0.86, 0.86, 0.8);
  at(c, named('fauteuil', soft('reading', K.linen, { ochre: '#8c7a4a' })), 86.6, GF + 0.016, 107.68, Math.PI * 0.14, 'linen'); box(c, 86.6, 107.68, 0.84, 0.8, 0.8);
  at(c, named('tafeltje', F.pedestalParts({ r: 0.25, h: 0.54, e, wood: EIK.piece })), 85.62, GF + 0.01, 107.72); box(c, 85.62, 107.72, 0.36, 0.36, 0.55); at(c, named('mok', F.ceramic('mug', '#8f9a94', e, 1)), 85.56, GF + 0.55, 107.78, 0.8); at(c, named('boeken', F.bookPile([[0.22, 0.16, 0.026, '#5d6550', 0.3], [0.2, 0.14, 0.02, '#8a7a5c', 0.1]], e)), 85.68, GF + 0.55, 107.64);
}
/** Upstairs, where the table stood: a place to look out over the forecourt. */
function lookout(c: Ctx) {
  const up = (P: Piece[], x: number, h: number, z: number, yaw = 0, f: Fabric = 'wool') => lay(c, P, planMatrix(x, UF + h, z, yaw), 'mHall', f), x = 90.3, z = 78.95;
  up(named('vloerkleed', rugParts(2.5, 3.3, '#6e6a5c', '#8b7a5e')), x, 0.012, z, Math.PI / 2); up(named('fauteuil', soft('chair1', K.moss)), x - 0.95, 0.012, z + 0.42, Math.PI * 0.86); c.col.addBox(x - 1.38, x - 0.52, z, z + 0.84, UF, UF + 0.8); up(named('fauteuil', soft('chair2', K.moss, { wine: '#7a4f42' })), x + 0.95, 0.012, z + 0.42, Math.PI * 1.14); c.col.addBox(x + 0.52, x + 1.38, z, z + 0.84, UF, UF + 0.8);
  up(named('ronde tafel', F.pedestalParts({ r: 0.34, h: 0.58, e, wood: EIK.piece })), x, 0.01, z + 0.1); c.col.addBox(x - 0.28, x + 0.28, z - 0.18, z + 0.38, UF, UF + 0.6); up(named('kijker', V.fieldGlasses(e)), x + 0.08, 0.592, z + 0.06, 0.5); up(named('boek', F.openBook(e, '#5d6550')), x - 0.12, 0.592, z + 0.18, 0.3);
}

// ================================================================================================ A
function trellis(c: Ctx, r: Run, y0: number, y1: number, col: string) { along2(r, 0, (l) => { const P: Piece[] = [], n = Math.max(1, Math.round(l / 0.27)), h = y1 - y0, m = Math.round(h / 0.27); for (let i = 0; i <= n; i++) P.push(PT(F.at(new THREE.BoxGeometry(0.026, h, 0.012), -l / 2 + 0.013 + (l - 0.026) * i / n, (y0 + y1) / 2, -0.03), col, 0.97)); for (let i = 0; i <= m; i++) P.push(PT(F.at(new THREE.BoxGeometry(l, 0.026, 0.012), 0, y0 + 0.013 + (h - 0.026) * i / m, -0.042), col)); P.push(PT(F.at(softBox(l, 0.05, 0.06, 0.004, 1), 0, y1 + 0.025, -0.03), col, 1.02)); return P; }, c); }
function roomA(w: World, c: Ctx) {
  flags(c, FLOOR, K.stone); lime(c, [POST, JOG, SOUTH_E, EAST, ...NORTH, SOUTH_W], GF, U, K.chalk); heads(c, K.chalk); lime(c, [WC_E, WC_N, WEST], GF, U, '#b9bda3'); for (const r of [WC_E, WC_N, WEST]) trellis(c, r, GF + 0.12, GF + 2.5, '#ddd3b8'); sky(c, '#efe8d8', '#e6dcc5'); cornice(c, TOP, K.chalk);
  for (const r of [POST, JOG, SOUTH_E, EAST, ...LOW]) along2(r, GF, (l) => [PT(F.run([[0, 0, 1], [0.024, 0, 1], [0.024, 0.14, 1], [0.016, 0.16], [0, 0.165, 1]], l, e), K.sage)], c);
  // the seat, turned to the garden
  at(c, named('kleed', rugParts(2.3, 3.0, '#8d8a72', '#a79a78')), 93.35, GF + 0.016, 107.0); at(c, named('bank', soft('sofa', '#b5ab90', { ochre: '#8c7a4a', heather: K.sage, linen: K.linen, throw: '#8d917c', throwBand: K.moss })), 93.45, GF + 0.016, 105.45, 0, 'linen'); box(c, 93.45, 105.4, 2.7, 0.9, 0.8);
  at(c, named('fauteuil', soft('reading', K.sage, { ochre: '#8c7a4a' })), 94.05, GF + 0.016, 108.15, Math.PI * 1.2, 'linen'); box(c, 94.05, 108.15, 0.9, 0.86, 0.8); at(c, named('lage tafel', F.tableParts({ w: 0.95, d: 0.6, h: 0.42, e, wood: EIK.piece, shelf: true })), 93.2, GF + 0.016, 106.95); box(c, 93.2, 106.95, 0.95, 0.6, 0.45); at(c, named('boek', F.openBook(e, '#5d6550')), 93.15, GF + 0.438, 106.9, 0.3);
  // where things are sown and potted, under the window in the west
  const tx = 86.35, tz = 109.2; at(c, named('oppottafel', F.tableParts({ w: 1.9, d: 0.56, h: 0.84, e, wood: '#8a7350', shelf: true })), tx, GF, tz); box(c, tx, tz, 1.9, 0.56, 0.86); for (const [dx, h, r, col, P] of [[-0.72, 0.17, 0.105, '#a5745a', B.fern(0.42, 21)], [-0.4, 0.13, 0.085, '#9a6e54', B.fern(0.3, 8)], [0.62, 0.2, 0.12, '#a98067', B.linden(0.5, 6)]] as const) pots(c, tx + dx, tz + 0.02, h, r, col, P as Piece[], GF + 0.84);
  for (const [dx, r] of [[-0.6, 0.12], [-0.3, 0.1], [0.45, 0.13]] as const) at(c, named('pot', B.crock(r * 1.5, r, '#a07058')), tx + dx, GF + 0.125, tz); at(c, named('mand', B.crock(0.2, 0.16, '#8f7a52')), 88.4, GF, 109.2);
  pots(c, 85.62, 107.66, 0.4, 0.24, '#8d8a7c', B.linden(1.25, 14)); pots(c, 88.55, 104.55, 0.34, 0.21, '#8d8a7c', B.aspidistra(1.05, 3)); pots(c, 92.62, 109.15, 0.36, 0.22, '#9a8c74', B.fern(1.0, 5));
  for (const [i, z] of [104.75, 105.55, 106.35].entries()) { const y = GF + 1.55 + 0.27 * (i % 2); at(c, named('plank', [PT(F.at(softBox(0.2, 0.022, 0.24, 0.004, 1), 0, -0.011, 0), '#ddd3b8')]), ROOM.wc + 0.15, y, z); pots(c, ROOM.wc + 0.16, z, 0.13, 0.085, ['#a5745a', '#9a6e54', '#a98067'][i], B.fern(0.42, 30 + i), y); }
  for (const [i, x] of [92.05, 92.75, 93.45, 94.15].entries()) herb(c, 'n', ROOM.js, x, 1.85, 0.42, 0.56, i % 3, '#8a7350');
  ground(c, w, [[93.45, 105.4, 2.5, 0.7, 0.4, 0.3], [94.05, 108.15, 0.7, 0.66, 0.4, 0.25], [93.2, 106.95, 0.8, 0.45, 0.3, 0.2], [tx, tz, 1.8, 0.45, 0.3, 0.25], [85.62, 107.66, 0.3, 0.3, 0.5, 0.18], [88.55, 104.55, 0.26, 0.26, 0.5, 0.16], [92.62, 109.15, 0.28, 0.28, 0.5, 0.16]]);
  light(w, 90.0, 2.6, 107.6, 2.2, 7);
}
// ================================================================================================ B
function roomB(w: World, c: Ctx) {
  fishbone(c, FLOOR, '#80603f'); lime(c, ALL, GF, U, K.moss); heads(c, K.moss); panels(c, [SOUTH_W, POST, JOG, SOUTH_E, EAST, WC_E, WC_N, WEST, ...LOW], 0.96, K.dark, true, 0.62); sky(c, '#e2d8bf', null); cornice(c, TOP, K.dark, true);
  { const t = 0.16; for (const [x, z, l, a] of [[91.5, 105.65, 6.84, 0], [91.5, 108.81, 6.84, 0], [89.15, 107.23, 3.0, 1], [93.85, 107.23, 3.0, 1]] as const) lay(c, [T(F.at(softBox(l, 0.12, t, 0.008, 1), 0, -0.06, 0), K.dark, 1.05)], planMatrix(x, U, z, a ? Math.PI / 2 : 0), CH); }
  setTable(c, PLACE.B, GF + 0.004, { level: 'B', wood: K.dark, cloth: K.laken }); rack(c, 'n', ROOM.js, 93.4, K.dark); corner(c, { rug: ['#5f3f38', '#8a7348'] }); pad(c, 88.38, 105.55, 1.7, Math.PI / 2);
  for (const [i, z] of [108.0, 108.62].entries()) herb(c, 'e', ROOM.w, z, 1.75, 0.4, 0.54, i, K.dark); herb(c, 'e', ROOM.wc, 105.55, 1.8, 0.9, 0.62, 1, K.dark);
  ground(c, w, [[91.5, 107.23, 3.1, 1.5, 0.46, 0.55], [85.86, 108.72, 0.66, 0.66, 0.45, 0.25], [86.6, 107.68, 0.66, 0.62, 0.45, 0.25], [88.38, 105.55, 0.36, 1.6, 0.4, 0.2]]); light(w, 86.6, 2.1, 108.3, 2.2, 5);
}
// ================================================================================================ C
const EDGE = ROOM.jx; // where stone stops and oak begins
function roomC(w: World, c: Ctx) {
  flags(c, [[ROOM.wc, EDGE - 0.12, ROOM.s, ROOM.n], [EDGE - 0.12, EDGE, ROOM.s, ROOM.js]], K.stone); fishbone(c, [[EDGE, ROOM.e, ROOM.js, ROOM.n], [ROOM.w, ROOM.wc - 0.12, ROOM.wcN, ROOM.n]], '#8a6846');
  for (const [x, z0, z1] of [[EDGE - 0.06, ROOM.js, ROOM.n], [ROOM.wc - 0.06, ROOM.wcN, ROOM.n]] as const) lay(c, [T(F.at(softBox(z1 - z0, 0.02, 0.12, 0.004, 1), 0, -0.004, 0), K.oak, 0.95)], planMatrix(x, GF, (z0 + z1) / 2, Math.PI / 2), CH);
  const BAY: Run[] = [SOUTH_E, EAST, NORTH[2]], NOOK: Run[] = [WC_N, WEST, NORTH[0]], WAY: Run[] = [SOUTH_W, WC_E, NORTH[1], POST, JOG];
  lime(c, [...NOOK, ...WAY], GF, U, K.chalk); heads(c, K.chalk); lime(c, BAY, GF, U, K.moss); panels(c, BAY, 0.96, K.oak, true, 0.62); panels(c, NOOK, 0.86, K.linen, false); for (const r of WAY) along2(r, GF, (l) => [PT(F.run([[0, 0, 1], [0.024, 0, 1], [0.024, 0.14, 1], [0.016, 0.16], [0, 0.165, 1]], l, e), K.linen)], c);
  sky(c, '#efe8d8', null); cornice(c, [['s', ROOM.n, ROOM.w, EDGE], SW, WC_E, WC_N, WEST, JOG], K.chalk); cornice(c, [SOUTH_E, EAST, ['s', ROOM.n, EDGE, ROOM.e]], K.oak, true);
  // over the table a coffer of oak with green fields, as large as the bay: the room says from the door where the game is
  { const x0 = EDGE - 0.06, x1 = ROOM.e, z0 = ROOM.js, z1 = ROOM.n, y = U, fld = V.plaster(F.at(new THREE.PlaneGeometry(x1 - x0, z1 - z0), 0, 0, 0, Math.PI / 2), F.shadeOf(K.sage, 0.92)); lay(c, [fld], planMatrix((x0 + x1) / 2, y - 0.006, (z0 + z1) / 2), CH, 'wool', false);
    for (let i = 0; i <= 3; i++) lay(c, [T(F.at(softBox(z1 - z0, i ? 0.12 : 0.2, i ? 0.1 : 0.16, 0.008, 1), 0, i ? -0.06 : -0.1, 0), K.oak, 1)], planMatrix(x0 + 0.06 + (x1 - x0 - 0.11) * i / 3, y, (z0 + z1) / 2, Math.PI / 2), CH); for (let i = 0; i <= 4; i++) lay(c, [T(F.at(softBox(x1 - x0, 0.11, 0.1, 0.008, 1), 0, -0.055, 0), K.oak, 0.96)], planMatrix((x0 + x1) / 2, y, z0 + 0.05 + (z1 - z0 - 0.1) * i / 4), CH); }
  setTable(c, PLACE.C, GF + 0.004, { level: 'B', wood: '#6b452c', cloth: K.laken }); rack(c, 'n', ROOM.js, 93.42, K.oak); corner(c, { rug: ['#8d8a72', '#7d6a4c'] });
  pad(c, 88.38, 105.6, 1.6, Math.PI / 2); herb(c, 'e', ROOM.wc, 105.6, 1.72, 1.0, 0.7, 1); for (const [i, x] of [85.95, 86.62, 87.29].entries()) herb(c, 'n', ROOM.wcN, x, 1.66, 0.42, 0.56, i);
  pots(c, 88.52, 109.18, 0.36, 0.22, '#6f7a5f', B.linden(1.15, 14)); pots(c, 90.42, 109.22, 0.3, 0.19, '#8d8a7c', B.aspidistra(0.85, 3));
  ground(c, w, [[92.875, 107.23, 0.95, 1.9, 0.46, 0.5], [85.86, 108.72, 0.66, 0.66, 0.45, 0.25], [86.6, 107.68, 0.66, 0.62, 0.45, 0.25], [88.38, 105.6, 0.36, 1.5, 0.4, 0.2], [88.52, 109.18, 0.28, 0.28, 0.5, 0.16], [90.42, 109.22, 0.24, 0.24, 0.5, 0.14]]); light(w, 88.6, 2.4, 107.6, 2.4, 6);
}

// ================================================================================================ P and Q: the garden room with another front (VIS-07B)
// Not a second conservatory: no trellis, no potting table, three plants. A room to sit in that looks out: linen, cane, pale stone, and the purple of the heath as its own colour.
const HEATH = '#7d6577', CANE = '#b3905c', LIME = '#f4f0e6';
/** An armchair of bent cane: a low woven tub, open stakes above it, a linen cushion. Its back is at local +z, as the sofa's. */
function cane(cushion: string): Piece[] {
  const P: Piece[] = [], N = 26, A0 = 1.98, bar = (g: THREE.BufferGeometry, k = 1) => P.push(T(g, CANE, k, 1)), at3 = (a: number, r: number, y: number) => new THREE.Vector3(Math.sin(a) * r * 1.06, y, Math.cos(a) * r), rim = (a: number) => 0.66 + 0.2 * (0.5 + 0.5 * Math.cos(a * 1.35)), line = (r: number, y: (a: number) => number, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const a = -A0 + 2 * A0 * i / n; return at3(a, r, y(a)); });
  bar(cord(line(0.375, rim), 0.017, false, 6, 26), 1.06); bar(cord(line(0.355, (a) => rim(a) - 0.13), 0.008, false, 5, 22), 0.94); bar(cord(Array.from({ length: 16 }, (_, i) => at3(i * Math.PI / 8, 0.315, 0.05)), 0.016, true, 6, 22), 0.9);
  P.push(F.cloth(patch((u, v, o) => { const a = (u - 0.5) * 2 * Math.PI, y = 0.06 + v * 0.31; o.copy(at3(a, 0.31 + 0.025 * v, y)); }, 22, 2, { closeU: true, dir: [0, 0, 1] }), F.shadeOf(CANE, 0.86)));
  for (let i = 0; i <= N; i++) { const a = -A0 + 2 * A0 * i / N, p = at3(a, 0.335, 0.36), q = at3(a, 0.372, rim(a)); const g = new THREE.CylinderGeometry(0.0055, 0.0065, p.distanceTo(q), 4, 1, true); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize())); const m = p.clone().add(q).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); bar(g, i % 2 ? 0.9 : 1); }
  P.push(F.cloth(stuffedCushion({ w: 0.56, h: 0.12, d: 0.54, n: 11, fill: 1.1, seat: true }).g.translate(0, 0.35, -0.02), '#d9cfb6'), F.cloth(stuffedCushion({ w: 0.4, h: 0.12, d: 0.36, n: 9, fill: 1.2 }).g.rotateX(-1.18).translate(0, 0.62, 0.2), cushion)); return P;
}
const chair = (c: Ctx, x: number, z: number, yaw: number, cushion: string) => { at(c, named('rotanstoel', cane(cushion)), x, GF + 0.014, z, yaw, 'linen'); box(c, x, z, 0.72, 0.72, 0.8); };
/** Linen on a brass rail: pushed aside, so that the daylight has the whole window. */
function drapes(c: Ctx, at_: number, wd: number, top: number, w: number, seed: number) { const len = wd + 2 * w + 0.1, y = top + 0.13; lay(c, named('gordijnroede', F.railParts(len, y - GF, -0.1, 3e-3, []).map((p) => F.timber(p.g, '#b59a6d', 0))), wallAt(at_, GF, ROOM.n, 's'), CH); for (const s of [-1, 1] as const) lay(c, named('gordijn', F.curtainParts({ w: w * 1.2, h: y - GF - 0.03, e: 2e-3, color: '#e3d8bf', side: s, seed: seed + s, folds: 5, loose: true })), wallAt(at_ + s * (wd / 2 + w * 0.62 + 0.03), GF, ROOM.n - 0.09, 's'), CH, 'linen'); }
function roomT(w: World, g: GameApi, c: Ctx, id: FrontId) {
  const S = FRONT[id], wide = id === 'Q', D = S.door, holes = [...S.windows.map((q) => ({ a: q.at - q.w / 2 - 0.09, b: q.at + q.w / 2 + 0.09, lo: q.sill as number, hi: q.sill + q.h + 0.09 })), { a: D.at - D.w / 2 - 0.09, b: D.at + D.w / 2 + 0.09, lo: 0, hi: D.h + 0.09 }].sort((p, q) => p.a - q.a);
  flags(c, FLOOR, '#fff3da'); const N = ROOM.n, piers: Run[] = []; let x = ROOM.w as number; for (const h of holes) { piers.push(['s', N, x, h.a]); x = h.b; } piers.push(['s', N, x, ROOM.e]);
  const REST: Run[] = [POST, JOG, SOUTH_E, EAST, SOUTH_W, WC_E, WC_N, WEST]; lime(c, [...REST, ...piers], GF, U, LIME); lime(c, [['n', ROOM.s, 88.5, 91.5]], 2.75, U, LIME); for (const h of holes) { lime(c, [['s', N, h.a, h.b]], h.hi, U, LIME); if (h.lo > GF + 0.05) lime(c, [['s', N, h.a, h.b]], GF, h.lo - 0.03, LIME); }
  panels(c, REST, 0.82, '#dcd8c8', false, 0.74); panels(c, wide ? piers : [...piers.slice(0, 1), ...piers], 0.82, '#dcd8c8', false, 0.74); if (!wide) for (const q of S.windows) along2(['s', N, q.at - q.w / 2 - 0.09, q.at + q.w / 2 + 0.09], GF, (l) => P_.dado(l, q.sill - GF - 0.05, (k) => (g) => PT(g, '#dcd8c8', k), { wide: 0.74, cap: false }), c); sky(c, '#f6f3ea', '#f0ebdd'); cornice(c, TOP, LIME);
  // the seat: everybody looks out, nobody sits in the way from the glass door to the garden (90 ± 0.95)
  const sx = 93.35, sz = 105.5; at(c, named('kleed', rugParts(2.35, 2.9, '#cfc3a6', HEATH)), 93.2, GF + 0.016, 107.05); at(c, named('bank', soft('sofa', '#d6cbb0', { ochre: HEATH, heather: '#a893a0', linen: '#e4dac2', throw: '#a99b88', throwBand: HEATH })), sx, GF + 0.016, sz, 0, 'linen'); box(c, sx, sz - 0.05, 2.7, 0.9, 0.8);
  chair(c, 94.2, 107.75, Math.PI * (wide ? 0.36 : 0.4), HEATH); chair(c, 91.95, 107.3, -Math.PI * 0.3, '#a893a0'); at(c, named('lage tafel', F.tableParts({ w: 1.0, d: 0.58, h: 0.4, e, wood: '#9a7a4e', shelf: true })), 93.15, GF + 0.016, 106.88); box(c, 93.15, 106.88, 1.0, 0.58, 0.43); at(c, named('boek', F.openBook(e, '#5d6550')), 93.35, GF + 0.418, 106.85, 0.3); at(c, named('heide', [...F.ceramic('gourd', '#b9ab95', e, 0.62), ...B.heather(9, 0.3, 4)]), 92.86, GF + 0.418, 106.93);
  // breakfast by the west window, big enough for two
  const tx = 86.95, tz = 108.35; at(c, named('ontbijttafel', F.pedestalParts({ r: 0.44, h: 0.74, e, wood: '#9a7a4e' })), tx, GF + 0.012, tz); box(c, tx, tz, 0.72, 0.72, 0.76); at(c, named('kop', F.ceramic('mug', '#c9bda6', e, 1)), tx - 0.2, GF + 0.752, tz - 0.1, 0.8); at(c, named('kop', F.ceramic('mug', '#a893a0', e, 1)), tx + 0.18, GF + 0.752, tz + 0.12, 2.1); at(c, named('kan', F.ceramic('jar', '#d8ccb2', e, 0.7)), tx, GF + 0.752, tz + 0.05); chair(c, 86.0, 107.95, -Math.PI * 0.42, '#d9cfb6'); chair(c, 87.75, 107.75, Math.PI * 0.2, HEATH);
  pots(c, 94.42, 109.05, 0.42, 0.25, '#cbbfa5', B.linden(1.5, 14)); pots(c, 88.56, 104.55, 0.36, 0.22, '#cbbfa5', B.aspidistra(1.05, 3)); pots(c, 85.5, 109.12, 0.36, 0.22, '#b9ab95', B.fern(0.95, 5));
  for (const [i, x] of [92.45, 93.35, 94.25].entries()) herb(c, 'n', ROOM.js, x, 1.72, 0.6, 0.8, i % 3, '#b59a6d'); herb(c, 'e', ROOM.wc, 105.6, 1.72, 0.9, 0.66, 1, '#b59a6d');
  for (const [i, q] of S.windows.entries()) drapes(c, q.at, q.w, q.sill + q.h, wide ? 0.27 : 0.32, 3 + i * 4);
  ground(c, w, [[sx, sz - 0.05, 2.5, 0.7, 0.36, 0.3], [94.2, 107.75, 0.5, 0.5, 0.36, 0.2], [91.95, 107.3, 0.5, 0.5, 0.36, 0.2], [93.15, 106.88, 0.85, 0.44, 0.28, 0.2], [tx, tz, 0.4, 0.4, 0.3, 0.3], [86.0, 107.95, 0.5, 0.5, 0.36, 0.2], [87.75, 107.75, 0.5, 0.5, 0.36, 0.2], [94.42, 109.05, 0.34, 0.34, 0.46, 0.18], [88.56, 104.55, 0.28, 0.28, 0.46, 0.16], [85.5, 109.12, 0.28, 0.28, 0.46, 0.16]]);
  // stand-in for the daylight of the larger openings until the real light is worked out: strength after the area of glass, pale as a sky in the north, gone in the evening
  { const k = glassArea(id) / glassArea('Q'); for (const [i, x] of [88.6, 92.6].entries()) w.lamps.push({ id: `fixed.v7b.${i}`, pos: v3(x, 1.75, 108.5), color: 0xe9eef2, intensity: 2.1 * k, distance: 7.5, on: () => ((g as unknown as { dusk?: number }).dusk ?? 0) < 0.6 }); 
    w.lamps.push({ id: 'fixed.v7b.lamp', pos: v3(88.4, 1.5, 107.6), color: 0xffc77a, intensity: 1.7, distance: 6.5, on: () => ((g as unknown as { dusk?: number }).dusk ?? 0) >= 0.6 && !!g.state.lit['lamp.billiard'] }); } // what the standing lamp gives back from walls and ceiling
}
/** The table upstairs, VIS-07B: a regular ten-foot table (bed 1.42 × 2.84 m) on the line of the window, everything that belongs to it on the west wall. */
export const TEN = { w: 1.72, L: 3.14, x: 90, z: 80.55, wall: 86.622 } as const;
const UPSTAIRS: NonNullable<BilliardStudy['upstairs']> = {
  panel: [TEN.wall + 0.04, UF + 1.05, 78.8, Math.PI / 2], sketches: [TEN.wall + 0.03, UF + 1.22, 79.82, Math.PI / 2],
  build(w: World, g: GameApi, c: Ctx) {
    setTable(c, { x: TEN.x, z: TEN.z, along: 'z', w: TEN.w, L: TEN.L }, UF, { level: 'B', wood: '#6b452c', cloth: K.laken }, 'mHall', true); rack(c, 'e', TEN.wall, 77.7, K.oak, UF, 'mHall');
    const L = barLamp(w, c, { x: TEN.x, z: TEN.z, along: 'z', L: TEN.L }, UF + 1.86, UCEIL - 0.02, 'mHall'); makeLamp(w, g, { id: 'lamp.billiardGallery', ...L, name: 'biljartlamp', defaultOn: true, intensity: 7, distance: 7.5, hit: [0.5, 0.45, 2.1], hitOffset: [0, 0.1, 0] });
    // the switch by the panel, for who does not want to reach over the table
    const s = new THREE.Group(); s.add(new THREE.Mesh(mergeGeometries([new THREE.CylinderGeometry(0.042, 0.046, 0.014, 18).rotateX(Math.PI / 2), new THREE.BoxGeometry(0.014, 0.042, 0.02).translate(0, 0, 0.012)])!, artMats().brass)); s.position.copy(v3(TEN.wall + 0.012, UF + 1.12, 78.29)); s.rotation.y = Math.PI / 2; w.scene.add(s);
    const on = () => g.state.lit['lamp.billiardGallery'] ?? true; makeAction(w, { id: 'switch.billiardGallery', obj: s, hit: [0.2, 0.22, 0.14], label: () => (on() ? 'Uitdoen: biljartlamp' : 'Aandoen: biljartlamp'), run: () => { g.state.lit['lamp.billiardGallery'] = !on(); g.sfx('switch'); g.changed(); } });
  },
};

export function salon(id: SalonId): BilliardStudy {
  const G = BILLIARD_GALLERY_R02;
  if (id === 'P' || id === 'Q') return { over: false, room: (w, g, c) => { noMetal = true; roomT(w, g, c, id); noMetal = false; }, lamp: (w, c) => standing(w, c, 94.7, 106.42, F.timber, '#8a6a42'), gallery() {}, facade: front(id), upstairs: UPSTAIRS };
  return {
    over: id !== 'A', room(w, _g, c) { ({ A: roomA, B: roomB, C: roomC })[id](w, c); },
    lamp: (w, c) => (id === 'A' ? standing(w, c, 94.66, 106.32) : barLamp(w, c, PLACE[id])),
    // A keeps the table upstairs where it is: the same size, the drawing of this study
    gallery(c) { if (id === 'A') setTable(c, { x: G.tableX, z: G.tableZ, along: 'z', w: G.width, L: G.length }, UF, { level: 'B', wood: '#6b452c', cloth: K.laken }, 'mHall'); else lookout(c); },
  };
}

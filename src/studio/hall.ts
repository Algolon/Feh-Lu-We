// VIS-05B…E: the definitive hall: stair D of VIS-05A2 worked out, built with the house instead of laid over it (STUDY.hall).
// Measurements come from world/hallPlan.ts. What carries (floor, stair, passage, gallery) goes to the batch of the house, so it is there from every
// room; panelling and furnishing go to the hall's own batch. Stone is one material, wood is the wood of the living room: one extra draw call.
import * as THREE from 'three';
import type { HallStudy } from '../core/study';
import type { World } from '../interactions/world';
import { PLACED } from './heerdPlus';
import { artMats, softBox } from '../world/artkit';
import { type Ctx, floor, wall } from '../world/arch';
import { artFootprint, registerArt } from '../world/openings';
import { HALL, offOldStair, step, slope } from '../world/hallPlan';
import { type Batcher, getKit, planMatrix, v3 } from '../world/kit';
import { CEIL, ENTRANCE_R02, GF, UCEIL, UF } from '../world/layout';
import { surface } from '../world/surfaces';
import { asFabric, type Fabric } from './fabric';
import * as F from './families';
import { flagTexture } from './flagstone';
import { FORGED } from './forged';
import * as P_ from './hallParts';
import { brace } from './heerdParts';
import { EIK, quarter } from './heerdPlusParts';
import { define } from './response';
import type { Piece } from './sculpt';
import * as V from './veluwe';
import { CHOICE, type Refine } from './variants';
import { crown, crownAt, furnish } from './hallRoom';
import { hallAir, hallField } from './hallLight';
import { backStudy, type BackId } from './back';
import { backFinal } from './backFinal';

const e = 1.4e-3, { wallAt } = P_, S = HALL, X = S.x0, E = S.e, L = S.landing, K = S.rise / S.going;
export type HallPick = { floor: P_.FloorId; mat: 1 | 2 | 3; fine?: readonly Refine[]; /** VIS-06A */ back?: BackId };
/** Three combinations on the same architecture (VIS-05C). 1: oak all round. 2: panelling in muted pine green, the stair stays oak. 3: panelling in lime grey, light and quiet. */
export const LOOKS = {
  1: { dado: '', stone: '#bdb09c', frame: '#735840', tread: '#8b6a49', door: '#6f5138', rug: '#5e6d74', rand: '#7a4a3c', runner: true },
  2: { dado: '#878d76', stone: '#c0b19a', frame: '#735840', tread: '#8b6a49', door: '#6f5138', rug: '#717370', rand: '#7a5846', runner: true },
  3: { dado: '#c3bca6', stone: '#b5ab9b', frame: '#735840', tread: '#8b6a49', door: '#6f5138', rug: '#4f5f69', rand: '#8a6a45', runner: true },
} as const;
export const pick = (): HallPick => CHOICE.hall ?? { floor: 'C', mat: 2 };
export const fine = (k: Refine) => pick().fine?.includes(k) ?? false;
export const look = () => LOOKS[pick().mat];

const mats = new Map<string, THREE.Material>();
/** Honed stone, worn by feet: matt from above, a little of the room in it at a low angle. */
export const flagMat = () => { let m = mats.get('flag'); if (!m) mats.set('flag', (m = define(surface(new THREE.MeshLambertMaterial({ vertexColors: true, map: flagTexture() }), 'stone'), { FLW_STONEH: '0.0035', FLW_WORN: 1 }))); return m; };
/** Two panes behind each other turned the old glass milky; this one is the same glass with less of itself. */
export const clearGlass = () => { const g = getKit().M.glass; let m = mats.get(g.uuid); if (!m) { m = g.clone(); m.onBeforeCompile = g.onBeforeCompile; m.customProgramCacheKey = g.customProgramCacheKey; m.opacity = g.opacity * 0.4; mats.set(g.uuid, m); } return m; };
/** Puts pieces in the batch; every piece keeps two thirds of its own hue, as in the living room. */
let furnishing = false;
export const lay = (c: Ctx, P: Piece[], m: THREE.Matrix4, chunk = c.chunk, cloth: Fabric = 'wool', _shadow = true) => { /* one batch per material: `shadow` would split each in two, and in here it hardly matters */ if (PLACED.on) PLACED.list.push({ name: (P as { called?: string }).called ?? (furnishing ? 'los' : 'huis'), P: P.map((p) => ({ ...p, g: p.g.clone() })), at: [0, 0, 0, 0], m: m.toArray() } as (typeof PLACED.list)[number]); for (const p of P) { const soft = p.mat === artMats().upholstery && !p.g.userData.fabric, g = soft ? asFabric(p.g, cloth) : p.g; g.userData.hue = 0.78; c.b.add(p.mat, g, m, p.color, chunk === 'mHall' && p.mat === clearGlass() ? 'mHallGlass' : chunk, true, 0.012); if (g !== p.g) g.dispose(); p.g.dispose(); } };
const oak = (col: string) => (k: number): P_.Make => (g, d) => F.timber(g, F.shadeOf(col, k), d), painted = (col: string) => (k: number): P_.Make => (g) => F.paint(g, F.shadeOf(col, k));
export const dadoOf = () => (look().dado ? painted(look().dado) : oak(EIK.board));
const HI = 0.86;

// ================================================================================================ floor and stone
const ROOMS = [[ENTRANCE_R02.x0, ENTRANCE_R02.x1, ENTRANCE_R02.faceZ, 80.4], [85, 95, 80.4, 98], [85, 92, 98, 104]] as const;
/** VIS-05F, the corners of the stone start: as approved, or (study 'vorm') hewn nearly square. The shape that carries was a box already. */
export const block = (i: number) => { const s = step(i); return fine('vorm') ? { ...s, r: 0.09 + 0.02 * (2 - i) } : s; };
/** Where feet go: straight on from the front door to the oak flight, and round from the living room. 1 = worn bright, 0 = never trodden, where the dirt stays. */
const trodden = (x: number, z: number) => { const g = (d: number, s: number) => Math.exp(-d * d / (2 * s * s)), mid = (X + E) / 2, south = (fine('loper') ? 0.7 : 1) * g(x - mid + 0.06, 0.3) * (z < L.z1 ? 1 : 0.4), west = 0.8 * g(z - (L.z0 + 0.5), 0.3) * (x < mid ? 1 : g(x - mid, 0.35)); return Math.min(1, Math.max(south, west)); };
const wear = (x: number, z: number) => 0.85 + 0.22 * trodden(x, z) + 0.03 * Math.sin(x * 9.1 + z * 4.3) * Math.sin(z * 7.7 - x * 3.1);
function stone(c: Ctx) {
  const M = flagMat(), A = new P_.Slabs(), id = pick().floor, tone = look().stone;
  const rooms = pick().back === 'D' ? ROOMS.slice(0, 2) : ROOMS; // the definitive back hall has a floor of its own
  for (const [x0, x1, z0, z1] of rooms) floor(c, x0, x1, z0, z1, GF - 0.007, M, '#857a68', 0.193, false, 1.6); // the bed: seen as the joint
  P_.flags(A, id, rooms, GF);
  if (id === 'C') { const w = 0.13, box = (x0: number, x1: number, z0: number, z1: number) => (o: number) => [{ x: x0 + o, z: z0 + o }, { x: x1 - o, z: z0 + o }, { x: x1 - o, z: z1 - o }, { x: x0 + o, z: z1 - o }];
    const foot = (o: number) => { const s = block(0), d = 0.3 - o, P = P_.lip(L.x0 - s.off - d, E, L.z0 - s.off - d, L.z1 + s.off + d, s.r + d, 10).filter((q) => q.x < E - 0.001).map(({ x, z }) => ({ x, z })), n = P.length / 2, top = Math.max(...P.map((q) => q.z)); /* from the wall round the south and west side to the stair's own side */ return [{ x: X - 0.002, z: top }, ...P.slice(n), ...P.slice(0, n), { x: 94.86, z: L.z0 - s.off - d }]; };
    P_.bands(A, GF + 0.002, [{ ring: box(85.5, 94.5, 81.0, 83.62), closed: true }, { ring: box(85.56, 91.72, 84.42, 97.55), closed: true }, { ring: foot, closed: false }], w); }
  c.b.add(M, A.geometry(), new THREE.Matrix4(), tone, c.chunk, true, 0);
  // ---- the start of the stair: two steps and a landing, cut from blocks, each lip on the block below it
  const T = new P_.Slabs();
  for (let i = 0; i < 3; i++) { const { off, y, r } = block(i), x0 = L.x0 - off - 0.02, z0 = L.z0 - off - 0.02, z1 = L.z1 + (i < 2 ? off + 0.02 : 0.03), P = P_.lip(x0, E, z0, z1, i < 2 ? r + 0.02 : r + 0.02), cutStone = fine('steen'), o = cutStone ? { edge: 0.046, spread: 0.34, seed: 3 + i, joint: 0.0036, shade: 1.04, worn: wear } : { edge: 0.058, spread: 0.11, seed: 3 + i, joint: 0.0015, shade: 1.03 };
    T.riser(P, y - S.rise, y - (cutStone ? 0.044 : 0.056), cutStone ? 0.034 : 0.024, 0.95, i < 2 ? { x: X + 0.04, z: L.z1 } : { x: X + 0.04, z: L.z1 - 0.1 }, cutStone ? 0.84 : 1, cutStone ? 0.2 : 0);
    if (cutStone) { const Q = P.map((q) => ({ ...q, out: false })); T.add(Q, y - 0.012, { shade: 0.16, spread: 0, joint: 0.03 }); } // what is seen between two blocks
    if (i < 2) { const d = S.going + 0.05, b = 0.62 + 0.08 * i, nx = X + 0.02 - (x0 + b) < 0.25 ? X + 0.02 : x0 + b, corner = (P1: P_.Poly) => T.add(P1, y, o); // a block on each corner, straight ones between, all as deep as they need to be
      corner(P_.within(P, x0 - 1, x0 + b, z0 - 1, z0 + b)); corner(P_.within(P, x0 - 1, nx, z1 - b, z1 + 1)); if (nx < X) corner(P_.within(P, nx, X + 0.02, z1 - d, z1 + 1));
      const n = 2, xs = Array.from({ length: n + 1 }, (_, k) => x0 + b + (E - x0 - b) * (k / n + (k === 1 ? 0.05 - 0.09 * i : 0))); for (let k = 0; k < n; k++) corner(P_.within(P, xs[k], xs[k + 1], z0 - 1, z0 + d));
      corner(P_.within(P, x0 - 1, x0 + d, z0 + b, z1 - b)); }
    else { const xs = [x0 - 1, x0 + 0.78, x0 + 1.5, E], zs = [z0 - 1, z0 + 0.69, z1 + 1]; for (let a = 0; a < 3; a++) for (let q = 0; q < 2; q++) T.add(P_.within(P, xs[a] + (q && a ? 0.18 * (a === 2 ? -1 : 1) * (a < 3 ? 1 : 0) : 0), a < 2 ? xs[a + 1] + (q ? 0.18 * (a === 1 ? -1 : 1) : 0) : xs[3], zs[q], zs[q + 1]), y, o); } }
  c.b.add(M, T.geometry(), new THREE.Matrix4(), tone, c.chunk, true, 0);
}
/** What is walked on: exactly the shapes of VIS-05A2, tested there. */
function walkable(c: Ctx) {
  const col = c.col, n = 3 * S.going, up = { ya: GF, yb: L.y };
  for (let i = 0; i < 3; i++) { const { off, y } = step(i), x = L.x0 - off, z0 = L.z0 - off, z1 = L.z1 + off; col.addBox(x + 0.08, E, z0 + 0.08, z1 - 0.08, GF, y - 0.01); col.addFloor(x + 0.05, E, z0 + 0.05, z1 - 0.05, y); }
  col.addRamp({ minX: L.x0, maxX: E, minZ: L.z0 - n, maxZ: L.z0, axis: 'z', a: L.z0 - n, b: L.z0, ...up }); col.addRamp({ minX: L.x0 - n, maxX: L.x0, minZ: L.z0, maxZ: L.z1, axis: 'x', a: L.x0 - n, b: L.x0, ...up }); col.addRamp({ minX: L.x0, maxX: X, minZ: L.z1, maxZ: L.z1 + n, axis: 'z', a: L.z1 + n, b: L.z1, ...up });
  for (let i = 0; i < S.oak - 1; i++) { const a = S.z0 + i * S.going; col.addBox(X, E, a, a + S.going, GF, L.y + S.rise * (i + 1)); }
  col.addRamp({ minX: X, maxX: E, minZ: S.z0 - S.going, maxZ: S.top, axis: 'z', a: S.z0 - S.going, ya: L.y, b: S.top, yb: UF });
  col.addBox(X - 0.12, X, S.z0 + 0.04, S.top, GF, UF + 1.1, { tag: 'railing.S01' });
}

// ================================================================================================ the oak flight
const DADO_AT = GF + HI, soffit = (z: number) => slope(z) - 0.27, zOf = (y: number) => S.z0 - S.going + (y + 0.27 - L.y) / K; // lower edge of the string
function oakStair(c: Ctx) {
  const k = look(), w = k.frame, len = S.top - S.z0, mid = (S.z0 + S.top) / 2, my = slope(mid), T = (g: THREE.BufferGeometry, tone: string, s: number, d: 0 | 1 | 2 = 0) => F.timber(g, F.shadeOf(tone, s), d);
  // ---- treads and risers: a rounded nose with a small cove under it; darker towards the riser behind
  const W = E - X - 0.05, cx = (E + X + 0.05) / 2;
  for (let i = 0; i < S.oak; i++) { const z = S.z0 + i * S.going, y = L.y + S.rise * (i + 1), last = i === S.oak - 1, back = last ? -0.05 : -S.going - 0.004, v = 0.95 + 0.1 * ((i * 7) % 5) / 4;
    const tr = F.run([[0.004, -0.058, 1], [0.012, -0.046], [0.016, -0.04, 1], [0.031, -0.04, 1], [0.038, -0.03], [0.039, -0.018], [0.034, -0.005], [0.024, 0, 1], [back, 0, 1]], W, 8e-4);
    lay(c, [quarterOf(T(V.shade(tr, (_x, yy, zz) => (yy < -0.03 ? 0.66 : zz > S.going * 0.8 ? 0.74 : 1)), k.tread, v))], wallAt(cx, y, z, 's'));
    lay(c, [T(V.shade(F.quad(-W / 2, 0, W / 2, S.rise - 0.05, 0), (_x, yy) => (yy > 0.1 ? 0.62 : 0.9)), w, 0.98 + 0.05 * ((i * 3) % 4) / 3)], wallAt(cx, y - S.rise, z, 's')); }
  // ---- the string: one plank with a moulded cap and a bead below, both sides
  const out: F.Pt[] = [[-0.02, -0.3, 1], [0.028, -0.3, 1], [0.036, -0.292], [0.036, -0.276], [0.026, -0.266, 1], [0.022, -0.262, 1], [0.022, 0.0, 1], [0.03, 0.006], [0.042, 0.022, 1], [0.044, 0.026, 1], [0.043, 0.042], [0.034, 0.05, 1], [-0.02, 0.05, 1]];
  lay(c, [T(F.run(out, len, e), w, 1)], wallAt(X, my + 0.03, mid, 'w', K)); lay(c, [T(F.run([[0.03, -0.26, 1], [0.03, 0.0, 1], [0.042, 0.022, 1], [0.043, 0.042], [0.034, 0.05, 1], [-0.02, 0.05, 1]], len, e), w, 0.94)], wallAt(X + 0.03, my + 0.03, mid, 'e', K));
  // ---- balusters, rail
  const base = (z: number) => slope(z) + 0.075, at = X + 0.012, RH = 0.86, n = Math.round(len / 0.145); for (let i = 1; i < n; i++) { const z = S.z0 + len * i / n; lay(c, P_.baluster(RH, w), planMatrix(at, base(z), z), c.chunk, 'wool', false); }
  lay(c, [T(F.run(P_.RAIL, len, 1.2e-3), k.tread, 0.98)], wallAt(at, base(mid) + RH - 0.004, mid, 'w', K));
  // ---- the first newel: the carved post of the house, a size larger, on a block of its own
  const f = FORGED.get('newel'), nz = S.z0 - 0.045, nx = X + 0.012; lay(c, [T(F.at(softBox(0.2, 0.15, 0.2, 0.008, 1), 0, 0.075, 0), w, 0.95, 1), T(F.at(softBox(0.18, 0.022, 0.18, 0.009, 1), 0, 0.158, 0), w, 1.04)], planMatrix(nx, L.y, nz));
  if (f) lay(c, f.map((p) => ({ ...p, color: p.mat === artMats().timber ? w : p.color, g: Object.assign(p.g.clone(), { userData: { ...p.g.userData } }) })), planMatrix(nx, L.y + 0.12, nz, 0, 1.3, 0.94, 1.3)); else lay(c, P_.post(1.24, 0.15, w), planMatrix(nx, L.y + 0.1, nz));
  c.col.addBox(X - 0.09, X + 0.11, S.z0 - 0.14, S.z0 + 0.04, L.y, L.y + 1.4, { tag: 'railing.S01' });
  // ---- under the flight: the hall's dado runs on, lime above it, a door for coats and boots where there is height for it
  const D = dadoOf(), zd = Math.max(L.z1 + 0.58, zOf(DADO_AT)), [c0, c1] = S.cupboard, spans: [number, number][] = [[zd, c0 - 0.05], [c1 + 0.05, S.top]];
  for (const [a, b] of spans) if (b - a > 0.05) lay(c, P_.dado(b - a, HI, D, { wide: 0.86 }), wallAt(X + 0.02, GF, (a + b) / 2, 'w'));
  { const za = fine('steen') ? L.z1 - 0.1 : zd - 0.45; // as far as the stone: a gap here showed the hollow under the stair
    lay(c, [tri([[za, GF], [zd + 0.02, GF], [zd + 0.02, DADO_AT], [za, soffit(za) + 0.02]], look().dado || w, !look().dado)], wallAt(X + 0.012, 0, 0, 'w')); }
  { const top = CEIL - 0.3, zt = zOf(top); lay(c, [tri([[zd, DADO_AT - 0.05], [S.top, DADO_AT - 0.05], [S.top, top], [zt, top], [zd, soffit(zd) + 0.03]], '#ece4d2', false)], wallAt(X + 0.016, 0, 0, 'w')); }
  { const h = 1.98, m = (c0 + c1) / 2, wd = c1 - c0, P: Piece[] = [T(F.at(softBox(wd, h, 0.02, 0.003, 1), 0, h / 2, 0.012), w, 0.7, 1)]; for (const [y0, y1] of [[0.02, HI - 0.03], [HI - 0.03, h - 0.02]]) for (const p of F.panel(wd - 0.012, y1 - y0, e, (g, d) => D(1)(g, d), { stile: 0.095, depth: 0.012, raise: 0.05 })) { F.at(p.g, 0, (y0 + y1) / 2, -0.006); P.push(p); }
    P.push(...V.architrave(wd, h, e, (g, d) => T(g, w, 1, d))); const kn = F.knob(e); kn.scale(1.5, 1.5, 1.5); P.push(F.brass(F.at(kn, -wd / 2 + 0.05, 1.02, -0.006), '#a98a4c')); lay(c, P, wallAt(X + 0.012, GF, m, 'w')); }
  // ---- its back, under the landing
  { const x0 = X, x1 = 94.9, P = [...P_.dado(x1 - x0, HI, D)]; lay(c, P, wallAt((x0 + x1) / 2, GF, S.top, 'n')); lay(c, [{ mat: getKit().M.plaster, color: '#ece4d2', g: F.quad(-(x1 - x0) / 2, HI - 0.05, (x1 - x0) / 2, CEIL - GF, 0) }], wallAt((x0 + x1) / 2, GF, S.top + 0.004, 'n')); c.col.addBox(X, E, S.top - 0.1, S.top, GF, CEIL - 0.03, { occludes: true }); }
  wallSide(c);
}
const quarterOf = (p: Piece) => quarter([p])[0];
/** An upright face in the plane of a wall, corners in [plan z, y], for wallAt(x, 0, 0, 'w'). */
function tri(pts: [number, number][], tone: string, wood: boolean): Piece { const s = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y))), g = new THREE.ShapeGeometry(s), N = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 0, -1); const ix = g.index!.array as Uint16Array, p = g.attributes.position, v = [0, 1, 2].map((i) => new THREE.Vector3().fromBufferAttribute(p, ix[i])); if (v[1].sub(v[0]).cross(v[2].sub(v[0])).z > 0) g.setIndex([...ix].reverse()); return wood ? F.timber(g, tone, 0) : tone === look().dado ? F.paint(g, tone) : V.plaster(g, tone); }
/** The panelling climbs with the stair on the wall side, on one line from the hall floor to the gallery; over the flight a second rail on brass. */
function wallSide(c: Ctx) {
  { // two storeys, one wall: the same lime from the panelling to the beam, one sheet without a seam (boxes side by side show their dark sides through it)
    const { g, mat } = tri([[86.26, GF + 0.8], [S.top + 0.8, GF + 0.8], [S.top + 0.8, UCEIL], [84, UCEIL], [84, GF + 2.66], [86.26, GF + 2.66]], '#f3e9d4', false), A = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < A.count; i++) U.setXY(i, A.getX(i) / 2.4, A.getY(i) / 2.4);
    c.b.add(mat, g, wallAt(E - 0.004, 0, 0, 'w'), '#f3e9d4', c.chunk, true, 0); g.dispose(); }
  const D = dadoOf(), w = look().frame, a = L.z0 - 3 * S.going, b = L.z0, d = S.z0 - S.going, t = S.top, runs: [number, number, number][] = [[S.free[0], a, GF], [a, b, GF], [b, d, L.y], [d, t, L.y]];
  runs.forEach(([z0, z1, y0], i) => { const k = i % 2 ? K : 0, m = (z0 + z1) / 2, y = y0 + k * (m - z0); lay(c, P_.dado(z1 - z0, HI, D, { low: i === 0 ? 0.13 : 0.02, base: i === 0 }), wallAt(E, y, m, 'w', k));
    if (i) lay(c, [D(0.88)(F.run([[0.022, -0.2, 1], [0.034, -0.2, 1], [0.034, 0.045, 1], [0.028, 0.055], [0.022, 0.06, 1]], z1 - z0, e), 0)], wallAt(E, y, m, 'w', k)); }); // the board the steps die into
  { const z0 = d + 0.12, z1 = t - 0.02, m = (z0 + z1) / 2, y = slope(m) + 0.92; lay(c, [F.timber(F.run(P_.RAIL, z1 - z0, 1.2e-3), F.shadeOf(look().tread, 0.98), 0)], wallAt(E - 0.088, y, m, 'w', K)); for (const z of [z0 + 0.25, m, z1 - 0.25]) lay(c, [P_.stud(0.085, 0.006)], wallAt(E, slope(z) + 0.905, z, 'w'));
    for (const z of [z0, z1]) lay(c, [F.timber(F.at(softBox(0.02, 0.066, 0.07, 0.008, 1), 0, 0.031, 0), F.shadeOf(w, 1), 1)], wallAt(E - 0.088, slope(z) + 0.92, z, 'w')); }
}

// ================================================================================================ gallery and what carries it
export const BRACES = [86.72, 90.34, 92.86] as const;
/** `lit`: joists and beams are oak, the boards between them limed. */
function gallery(c: Ctx) {
  const w = look().frame, T = (g: THREE.BufferGeometry, s = 1, d: 0 | 1 | 2 = 0) => F.timber(g, F.shadeOf(w, s), d), x1 = 86.8, ze = S.top, u = CEIL - 0.035;
  // ---- the edge: one moulded board over beam and floor, the same all round the opening
  const edge: F.Pt[] = [[-0.12, -0.3, 1], [0.006, -0.3, 1], [0.02, -0.286, 1], [0.02, -0.12, 1], [0.034, -0.108], [0.036, -0.094, 1], [0.03, -0.09, 1], [0.03, 0.1, 1], [0.05, 0.118], [0.062, 0.15, 1], [0.074, 0.152, 1], [0.078, 0.166], [0.072, 0.182, 1], [-0.1, 0.182, 1]], y = CEIL + 0.02 + 0.0;
  const run = (x: number, z: number, l: number, dir: P_.Dir) => lay(c, [T(F.run(edge, l, e))], wallAt(x, y + 0.02, z, dir), c.chunk);
  run(x1, (84.08 + ze) / 2, ze - 84.08, 'e'); run((x1 + X) / 2, ze, X - x1, 's'); run((85.08 + 94.92) / 2, 84.08, 9.84, 'n');
  { const z0 = ze + 0.0, l = E - X; lay(c, [T(F.at(softBox(l, 0.3, 0.12, 0.004, 1), 0, -0.15, 0.06), 0.95)], wallAt((X + E) / 2, CEIL + 0.02 - 0.02, z0 + 0.0, 'n')); }
  // ---- walkway: joists out of the west wall, carried half way by grown braces; the wide bay between them is the way to the living room
  const lime = (x0: number, xe: number, z0: number, z1: number) => lay(c, [V.plaster(F.at(new THREE.PlaneGeometry(xe - x0, z1 - z0), 0, 0, 0, Math.PI / 2), '#e9e0cd')], planMatrix((x0 + xe) / 2, u, (z0 + z1) / 2), c.chunk, 'wool', false);
  const joist = (x: number, z: number, l: number, yaw: number, wd = 0.1, h = 0.14) => lay(c, [T(F.at(softBox(l, h, wd, 0.006, 1), 0, -h / 2, 0), 0.94)], planMatrix(x, u, z, yaw));
  lime(85.08, x1, 84.08, ze); const zs = [...BRACES, 95.36], all = [84.3, 84.92, 85.52, 86.12, BRACES[0], 87.32, 87.92, 88.53, 89.13, 89.74, BRACES[1], 90.97, 91.6, 92.23, BRACES[2], 93.5, 94.12, 94.74, 95.36]; for (const z of all) joist((85.08 + x1) / 2, z, x1 - 85.08, 0, zs.includes(z as never) ? 0.15 : 0.09, zs.includes(z as never) ? 0.18 : 0.13);
  for (const z of BRACES) { lay(c, [T(brace([0.06, -0.98], [0.34, -0.42], [0.92, -0.12], 0.12, 0.13), 0.98), T(F.at(softBox(0.09, 1.02, 0.15, 0.006, 1), 0.045, -0.66, 0), 0.95, 1), T(F.at(softBox(0.12, 0.05, 0.18, 0.01, 1), 0.06, -1.18, 0), 1.02)], planMatrix(85.08, u, z)); }
  // ---- landing: joists to the wall of the lobby, an edge beam on two posts; the one beside the stair stands in its back
  lime(85.08, E, ze + 0.12, 97.92); for (let i = 0; i <= 15; i++) joist(85.4 + i * 0.62, (ze + 97.92) / 2, 97.92 - ze, Math.PI / 2, 0.09, 0.13);
  for (const [x, dirs] of [[x1 + 0.08, [1]], [X - 0.09, [-1]]] as const) { const h = CEIL - 0.28 - GF; lay(c, P_.post(h - 0.026, 0.17, w).slice(0, 2), planMatrix(x, GF, ze + 0.06)); lay(c, [T(F.at(softBox(0.225, 0.045, 0.2, 0.01, 1), 0, h - 0.022, 0), 1.03)], planMatrix(x, GF, ze + 0.06)); c.col.addBox(x - 0.085, x + 0.085, ze - 0.025, ze + 0.145, GF, CEIL);
    for (const s of dirs) lay(c, [T(brace([0.08, -0.82], [0.24, -0.22], [0.82, -0.02], 0.11, 0.12), 0.98)], planMatrix(x, CEIL - 0.28, ze + 0.06, 0, s, 1, 1)); }
  // ---- rails round the opening: the same rail and balusters as the stair, a post at every corner
  const rail = (axis: 'x' | 'z', f: number, a0: number, a1: number) => { const l = a1 - a0, n = Math.round(l / 0.152), at = (a: number): [number, number] => (axis === 'x' ? [a, f] : [f, a]), m = (a0 + a1) / 2, dir = axis === 'x' ? 's' : 'w', [mx, mz] = at(m);
    for (let i = 1; i < n; i++) { const [x, z] = at(a0 + l * i / n); lay(c, P_.baluster(0.86, w), planMatrix(x, UF + 0.075, z), c.chunk, 'wool', false); }
    lay(c, [F.timber(F.run(P_.RAIL, l, 1.2e-3), F.shadeOf(look().tread, 0.98), 0)], wallAt(mx, UF + 0.075 + 0.856, mz, dir)); lay(c, [T(F.run([[0, 0, 1], [0.03, 0, 1], [0.03, 0.03], [0.022, 0.04, 1], [-0.022, 0.04, 1], [-0.03, 0.03], [-0.03, 0, 1], [0, 0, 1]], l, e), 0.97)], wallAt(mx, UF + 0.042, mz, dir));
    if (axis === 'x') c.col.addBox(a0, a1, f - 0.08, f + 0.08, UF, UF + 1.6); else c.col.addBox(f - 0.08, f + 0.08, a0, a1, UF, UF + 1.6); };
  const gx = x1 + 0.0, gz = ze + 0.02, sz = 84.0; rail('z', gx, sz, gz); rail('x', gz, gx, X + 0.012); rail('x', sz, gx, 95);
  for (const [x, z] of [[gx, sz], [gx, gz], [X + 0.012, gz], [gx, 87.84], [gx, 91.68], [89.0, gz], [91.05, gz], [89.55, sz], [92.3, sz]]) lay(c, P_.post(0.975, 0.105, w), planMatrix(x, UF, z));
  lay(c, [F.timber(F.at(softBox(0.055, 0.98, 0.09, 0.005, 1), 0, 0.49, 0), w, 1)], planMatrix(94.89, UF, sz));
}
/** Five main beams across the hall, on wall plates, the chandelier under the middle one; joists between them, lime between those. */
function ceilings(c: Ctx) {
  const w = look().frame, chunk = 'mHall', top = UCEIL + 0.01, at = [85.6, 87.8, 90, 92.2, 94.4, 97.0];
  at.forEach((z, i) => { lay(c, V.beamParts(9.84, 0.24, 0.27, w, 40 + i, 0.012, 0.6), planMatrix(90, top, z), chunk); for (const s of [-1, 1]) lay(c, V.solePiece(0.62, 0.2, 0.17, e, w).map((q) => (q.color === '#b9ad97' || q.color === '#ab9f8a' ? { ...q, mat: flagMat() } : q)), planMatrix(90 + s * 4.92, top - 0.262, z, s > 0 ? Math.PI : 0), chunk); });
  const zs = [84.08, ...at, 99.6]; for (let i = 0; i < 6; i++) for (let k = 0; k < 15; k++) { const a = zs[i] + (i ? 0.12 : 0), b = zs[i + 1] - 0.12; lay(c, [V.plaster(F.at(softBox(b - a, 0.1, 0.085, 0.004, 1), 0, -0.05, 0), F.shadeOf('#d9ccb2', 0.95 + 0.03 * ((k * 3 + i) % 4)))], planMatrix(85.66 + k * 0.62, top, (a + b) / 2, Math.PI / 2), chunk, 'wool', false); }
  for (const s of [-1, 1]) lay(c, [F.timber(F.at(softBox(97 - 84.08, 0.15, 0.09, 0.006, 1), 0, -0.075, 0), F.shadeOf(w, 0.94), 0)], planMatrix(90 + s * 4.875, top, (84.08 + 97) / 2, Math.PI / 2), chunk);
  // vestibule: four beams that point at the glass doors and the stair behind them
  const u = CEIL - 0.034; for (const [x0, x1, z0, z1] of [[ENTRANCE_R02.x0 + 0.22, ENTRANCE_R02.x1 - 0.22, 77.02, 80.5], [85.08, 94.92, 80.42, 83.92]] as const) lay(c, [V.plaster(F.at(new THREE.PlaneGeometry(x1 - x0, z1 - z0), 0, 0, 0, Math.PI / 2), '#e9e0cd')], planMatrix((x0 + x1) / 2, u - (z0 > 80 ? 0 : 0.001), (z0 + z1) / 2), chunk, 'wool', false);
  for (const [i, x] of [86.9, 88.3, 91.7, 93.1].entries()) lay(c, V.beamParts(6.9, 0.16, 0.19, w, 60 + i, 0.006, 0.4), planMatrix(x, u + 0.005, 80.47, Math.PI / 2), chunk); for (const [i, x] of [85.6, 94.4].entries()) lay(c, V.beamParts(3.5, 0.16, 0.19, w, 66 + i, 0.004, 0.3), planMatrix(x, u + 0.005, 82.17, Math.PI / 2), chunk);
}

// ================================================================================================ the glazed passage
const G = S.passage, HEAD = GF + G.leafH, TOPG = GF + G.h, HALF = G.w / 2;
const muntin = (l: number, up: boolean, col: string, d = 0.034, w = 0.024) => F.timber(softBox(up ? w : l, up ? l : w, d, 0.004, 1), col, up ? 1 : 0);
const pane = (x0: number, x1: number, y0: number, y1: number): Piece => ({ mat: clearGlass(), color: '#f3ead9', g: new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.006).translate((x0 + x1) / 2, (y0 + y1) / 2, 0) });
/** A glazed panel with an oak foot, in its own frame, centred on z = 0: the leaves and the fixed lights beside them are the same piece of work. x from 0 to w. */
export function glazed(w: number, h: number, o: { stile: number; cols: number; rows: number; foot: number }): Piece[] {
  const c = look().door, P: Piece[] = [], t = 0.046, b = (x0: number, x1: number, y0: number, y1: number, d: 0 | 1, s = 1, th = t) => P.push(F.timber(F.at(softBox(x1 - x0, y1 - y0, th, 0.004, 1), (x0 + x1) / 2, (y0 + y1) / 2, 0), F.shadeOf(c, s), d)), s = o.stile;
  b(0, s, 0, h, 1); b(w - s, w, 0, h, 1, 0.97); b(s, w - s, 0, 0.14, 0, 0.94); b(s, w - s, o.foot - 0.06, o.foot + 0.04, 0, 0.99); b(s, w - s, h - 0.1, h, 0, 1.02);
  for (const q of [0, 1]) for (const p of F.panel(w - 2 * s + 0.01, o.foot - 0.2 + 0.01, e, (g, d) => F.timber(g, F.shadeOf(c, 0.95), d), { stile: 0.012, depth: 0.012, raise: 0.05 })) { if (q) F.at(p.g, 0, 0, 0, 0, Math.PI, 0); F.at(p.g, w / 2, (0.14 + o.foot - 0.06) / 2, (q ? 1 : -1) * 0.014); P.push(p); }
  const x0 = s, x1 = w - s, y0 = o.foot + 0.04, y1 = h - 0.1; P.push(pane(x0, x1, y0, y1)); for (let i = 1; i < o.cols; i++) P.push(({ ...muntin(y1 - y0, true, c), g: F.at(muntin(y1 - y0, true, c).g, x0 + (x1 - x0) * i / o.cols, (y0 + y1) / 2, 0) })); for (let i = 1; i < o.rows; i++) { const m = muntin(x1 - x0, false, c); F.at(m.g, w / 2, y0 + (y1 - y0) * i / o.rows, 0); P.push(m); }
  for (const q of [-1, 1]) for (const m of F.framed([[0, 0, 1], [0.012, 0, 1], [0.004, 0.012, 1]], x1 - x0, y1 - y0, e)) { if (q > 0) F.at(m, 0, 0, 0, 0, Math.PI, 0); F.at(m, w / 2, (y0 + y1) / 2, q * 0.005); P.push(F.timber(m, F.shadeOf(c, 0.92), 0)); } return P;
}
const FOOT = HI, ROWS = 3;
/** One leaf: hinge at x = 0, handle at the far side, brass where hands and feet touch it. */
export function leaf(b: Batcher, w: number = G.leaf, h: number = G.leafH) {
  const P = glazed(w - 0.006, h - 0.012, { stile: 0.115, cols: 2, rows: ROWS, foot: FOOT }), br = '#a98a4c';
  for (const q of [-1, 1]) { const R = q > 0 ? Math.PI : 0, x = w - 0.062, z = q * 0.023; P.push(F.brass(F.at(softBox(0.045, 0.24, 0.005, 0.002, 1), x, 1.04, z), br)); const arm = F.turned([[0, 0, 1], [0.011, 0, 1], [0.009, 0.01], [0.008, 0.034], [0.01, 0.042, 1], [0, 0.043, 1]], 8e-4).rotateX(-Math.PI / 2); P.push(F.brass(F.at(arm, q > 0 ? -x : x, 1.08, -Math.abs(z), 0, 0, 0), br)); if (R) F.at(P[P.length - 1].g, 0, 0, 0, 0, R, 0); P.push(F.brass(F.at(softBox(0.12, 0.018, 0.012, 0.005, 1), x - 0.05, 1.08, z + q * 0.04), br));
    P.push(F.brass(F.at(softBox(w - 0.16, 0.11, 0.002, 0.0008, 1), w / 2, 0.075, z + q * 0.001), F.shadeOf(br, 0.9))); }
  for (const y of [0.24, 1.14, 2.02]) P.push(F.brass(F.at(new THREE.CylinderGeometry(0.0085, 0.0085, 0.1, 8), 0.002, y, 0.03), br));
  for (const p of P) { p.g.userData.hue = 0.78; F.at(p.g, 0.003, 0.008, 0); b.add(p.mat, p.g, new THREE.Matrix4(), p.color, 'main', false, 0); p.g.dispose(); }
}
function passage(w: World, c: Ctx) {
  const k = look(), W = k.frame, Z = G.z, T = (g: THREE.BufferGeometry, s = 1, d: 0 | 1 | 2 = 0) => F.timber(g, F.shadeOf(W, s), d), M4 = (x: number, y = GF) => planMatrix(x, y, Z), col = c.col;
  wall(c, 'x', Z, 85, 95, GF, CEIL, { t: 0.16, mat: c.k.M.plaster, color: '#f3e9d4', uv: 2.4, frameOpenings: false, openings: [{ at: G.x, w: G.w, h: G.h }] });
  const bx = (x0: number, x1: number, y0: number, y1: number, d: number, s: number, dir: 0 | 1) => lay(c, [T(F.at(softBox(x1 - x0, y1 - y0, d, 0.006, 1), (x0 + x1) / 2, (y0 + y1) / 2, 0), s, dir)], planMatrix(0, 0, Z));
  for (const s of [-1, 1]) { const a = G.x + s * G.leaf, b = G.x + s * HALF, x0 = Math.min(a, b), x1 = Math.max(a, b); bx(b - (s > 0 ? 0.045 : 0), b + (s > 0 ? 0 : 0.045), GF, TOPG, 0.17, 0.95, 1); bx(s > 0 ? a : a - 0.085, s > 0 ? a + 0.085 : a, GF, TOPG - 0.02, 0.11, 1, 1);
    const l = s > 0 ? a + 0.085 : b + 0.045, wd = G.w / 2 - G.leaf - 0.13; lay(c, glazed(wd, G.leafH, { stile: 0.05, cols: 1, rows: ROWS, foot: FOOT }), M4(l));
    w.visualPassThrough.add(col.addBox(x0, x1, Z - 0.07, Z + 0.07, GF, TOPG, { occludes: true })); }
  bx(G.x - HALF, G.x + HALF, HEAD, HEAD + 0.085, 0.12, 1, 0); bx(G.x - HALF, G.x + HALF, TOPG - 0.045, TOPG, 0.17, 0.95, 0); w.visualPassThrough.add(col.addBox(G.x - HALF, G.x + HALF, Z - 0.07, Z + 0.07, HEAD, TOPG, { occludes: true }));
  { const y0 = HEAD + 0.085, y1 = TOPG - 0.045, xs = [-HALF + 0.045, -G.leaf - 0.0425, -G.leaf / 2, 0, G.leaf / 2, G.leaf + 0.0425, HALF - 0.045], P: Piece[] = [pane(-HALF + 0.045, HALF - 0.045, y0, y1)]; xs.slice(1, -1).forEach((x, i) => { const m = muntin(y1 - y0, true, k.door, 0.04, i === 0 || i === 4 ? 0.085 : 0.026); F.at(m.g, x, (y0 + y1) / 2, 0); P.push(m); }); lay(c, P, planMatrix(G.x, 0, Z)); }
  lay(c, [T(F.at(softBox(G.w, 0.012, 0.2, 0.004, 1), 0, 0.006, 0), 0.8)], M4(G.x)); // a flat sill: nothing to trip over
  for (const s of [-1, 1] as const) { lay(c, V.architrave(G.w, G.h, e, (g, d) => T(g, 1, d), true), wallAt(G.x, GF, Z + s * 0.08, s > 0 ? 'n' : 's')); lay(c, [T(F.run([[0, 0, 1], [0.034, 0, 1], [0.04, 0.012], [0.058, 0.03], [0.064, 0.044, 1], [0, 0.05, 1]], G.w + 0.29, e), 1.02)], wallAt(G.x, TOPG + 0.1, Z + s * 0.08, s > 0 ? 'n' : 's')); }
}

// ================================================================================================ panelling
type Run = { dir: P_.Dir; f: number; a: number; b: number };
const EDGE = HALF + 0.115;
export const RUNS: Run[] = [
  { dir: 'n', f: 77.042, a: 86.622, b: 89.05 }, { dir: 'n', f: 77.042, a: 90.95, b: 93.378 }, { dir: 'e', f: 86.622, a: 77.042, b: 80.54 }, { dir: 'w', f: 93.378, a: 77.042, b: 80.54 },
  { dir: 'n', f: 80.424, a: 85.08, b: 86.64 }, { dir: 'n', f: 80.424, a: 93.36, b: 94.92 }, { dir: 'e', f: 85.08, a: 80.424, b: 83.92 }, { dir: 'w', f: 94.92, a: 80.424, b: 83.92 },
  { dir: 's', f: 83.92, a: 85.08, b: 90 - EDGE }, { dir: 's', f: 83.92, a: 90 + EDGE, b: 94.92 }, { dir: 'n', f: 84.08, a: 85.08, b: 90 - EDGE }, { dir: 'n', f: 84.08, a: 90 + EDGE, b: 94.92 },
  { dir: 'e', f: 85.08, a: 84.08, b: 86.9 }, { dir: 'e', f: 85.08, a: 90.1, b: 97.92 }, { dir: 's', f: 97.92, a: 85.08, b: 86.3 }, { dir: 's', f: 97.92, a: 90.7, b: 94.92 },
];
function panelling(c: Ctx) { const D = dadoOf(); for (const r of RUNS) { const m = (r.a + r.b) / 2, ns = r.dir === 'n' || r.dir === 's'; lay(c, P_.dado(r.b - r.a, HI, D), wallAt(ns ? m : r.f, GF, ns ? r.f : m, r.dir), 'mHall'); } }

export const hallStudy: HallStudy = {
  get wood() { return EIK.piece; },
  get crate() { return fine('kratten') ? '#a5463a' : undefined; },
  get back() { const b = pick().back; return b === 'D' ? backFinal() : b ? backStudy(b) : null; },
  get fixed() { return fine('licht'); },
  // one set of batches with the furniture (chunk of the room): counted from the garden too, see docs VIS-05B
  structure(w, _g, c) { w.relocate = offOldStair; const was = c.chunk; c.chunk = 'mHall'; stone(c); walkable(c); oakStair(c); gallery(c); passage(w, c); ceilings(c); panelling(c); c.chunk = was; },
  room(w, g, c) { furnishing = true; furnish(w, g, c); furnishing = false; hallAir(w, g, fine('licht'), crownAt().heart); }, leaf: (b) => leaf(b), crown, field: (d, b) => hallField(d, b, pick().back === 'D'),
};
/** Lamps on the walls keep the places and names of the production hall. */
export function sconce(c: Ctx, w: World, x: number, y: number, z: number, yaw: number, intensity: number, distance: number) {
  registerArt(artFootprint(`sconce@${x.toFixed(2)},${z.toFixed(2)}`, x, y - 0.05, z, yaw, 0.2, 0.4)); const { body, cap } = P_.wallLamp(), m = wallAt(x, y, z, yaw > 0 ? 'e' : 'w'); lay(c, Object.assign(body, { called: 'wandlamp' }), m);
  c.b.add(getKit().M.glow, cap, m, '#c99a5c', c.chunk, false, 0); cap.dispose(); const f = Math.sin(yaw); w.lamps.push({ id: `fixed.${x.toFixed(2)}.${z.toFixed(2)}`, pos: v3(x + f * 0.4, y + 0.1, z), color: 0xffc77a, intensity, distance, on: () => true });
}

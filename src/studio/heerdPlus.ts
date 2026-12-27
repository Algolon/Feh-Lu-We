// VIS-03F, living room E+: "de heerd", refined. Everything that E did well stays (the way from the hall to the fire, the tiled
// hearth with its own animals, daylight that comes from the windows, lime, spruce and heather); what made it a farm or a museum
// goes. The posts now carry the main beams of a floor with bedrooms above it, the bed in the wall became a seat between books,
// the middle of the room is where people sit. Nothing here depends on one particular history of the house.
// No clue, id, switch or answer of the game changes; FLW-D2-026 keeps its id and moves over the fire.
import * as THREE from 'three';
import type { World, GameApi } from '../interactions/world';
import type { Ctx } from '../world/arch';
import type { ContactShadows } from '../world/artkit';
import { artMats, softBox } from '../world/artkit';
import { flwPainting } from '../world/furniture';
import { planMatrix, v3, getKit } from '../world/kit';
import { GF, CEIL } from '../world/layout';
import { bakeOcclusion, type Piece } from './sculpt';
import { put, glazeC, CHOICE, type Family } from './variants';
import { asFabric, type Fabric } from './fabric';
import { curtain, soft } from './soft';
import { PAIRS, RAIL, SHAPES, ringsOf } from './curtainShapes';
import * as B from './botany';
import * as D from './detail';
import { heavy, LAMPS } from './living';
import { made } from './pack';
import * as F from './families';
import * as V from './veluwe';
import * as H from './heerdParts';
import * as N_ from './heerdPlusParts';
import { spot } from './heerdArt';
import { picture } from './place';
import { hearthCore } from './heerd';
import { printQuad, type Print } from './prints';
import { dayLight } from './daymap';

const e = 1.4e-3, { EIK, NOOK } = N_;
/** Lime and brown oak carry the room, one grey-green for everything a joiner painted. Moss and ochre to sit on; wine red and heather in small amounts. */
export const PLUS = { lime: '#ece4d2', green: '#6a725c', dado: '#aba58c', moss: '#686c4c', ochre: '#8f7650', leather: '#604830', wine: '#663c36', heather: '#6b5a5e', slate: '#5f6668', linen: '#c6bb9f' };
const K = PLUS;
/** Main beams north-south on two posts each: the wall between the bedrooms upstairs (z 86.8) stands across both. */
export const BEAMS = { x: [77.0, 81.05] as const, z: [83.8, 89.65] as const, s: 0.2, w: 0.24, h: 0.28 };
const W = 72.425, S = 80.425, E = 84.915, N = 93.915, top = CEIL - GF;
const ao = (key: string, f: () => Piece[], cell = 0.02, reach = 0.24, strength = 0.75) => named(key, made(`${key} E+`, () => bakeOcclusion(f(), { cell, reach, strength })));
const print = (k: Print, w: number, h: number): Piece => ({ mat: picture('prints'), color: '#ffffff', g: printQuad(k, w, h) });
const frame = (k: Print, w: number, h: number, wood: string, slip = 0.03): Piece[] => [...F.framed([[0, 0, 1], [0.018, 0, 1], [0.022, 0.01], [0.012, 0.03], [0.02, 0.04, 1], [0, 0.044, 1]], w + 2 * slip, h + 2 * slip, e).map((g) => F.timber(g, wood, 0)), F.paint(F.quad(-w / 2 - slip, -h / 2 - slip, w / 2 + slip, h / 2 + slip, -0.008), '#ddd4bf'), ((p) => ({ ...p, g: F.at(p.g, 0, 0, -0.011) }))(print(k, w, h))];
const line = (x: number, z: number, ax: number, az: number, bx: number, bz: number, w: number) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.exp(-((Math.hypot(x - ax - t * dx, z - az - t * dz) / w) ** 2)); };
/** Where feet go: from the arch past the sofa to the fire, to the table, to the library. 0…1. */
const worn = (x: number, z: number) => Math.min(1, Math.max(line(x, z, 85, 88.6, 75.2, 88.6, 0.5), line(x, z, 81.6, 88.5, 79.0, 93.8, 0.42), line(x, z, 82.4, 88.2, 82.6, 84, 0.45) * 0.8, line(x, z, 78.6, 91.6, 74.4, 91.7, 0.45) * 0.7));
/** VIS-04A: is this family of parts renewed? E+ itself has none of them. */
const NEW = (f: Family) => !!CHOICE.assets?.includes(f);
/** VIS-04A: for scripts/believe.mjs: every object as it was put down, by name. Off in the game. */
export const PLACED: { on: boolean; list: { name: string; P: Piece[]; at: [number, number, number, number] }[] } = { on: false, list: [] };
/** VIS-04B: rail, a ring over every pleat with its hook, and two brackets with a plate against the wall. */
const rail = (rings: number[]): Piece[] => { const l = 2.56, br = '#a8843f', { y, z } = RAIL, P = F.railParts(l, y, z, e, rings).filter((_, i) => i !== 2 && i !== 4); // its own brackets were loose sticks
  for (const s of [-1, 1]) { const x = s * (l / 2 - 0.05); P.push(F.brass(F.at(F.turned([[0, 0, 1], [0.034, 0, 1], [0.036, 0.004], [0.03, 0.009, 1], [0.012, 0.014], [0.009, 0.03], [0.009, -z - 0.008, 1]], e).rotateX(-Math.PI / 2), x, y - 0.026, 0), br), F.brass(F.at(F.turned([[0, 0, 1], [0.013, 0, 1], [0.017, 0.006], [0.013, 0.014, 1], [0, 0.014, 1]], e), x, y - 0.03, z), br)); }
  for (const x of rings) P.push(F.brass(F.at(new THREE.BoxGeometry(0.004, 0.04, 0.0025), x, y - 0.045, z), br)); return P; };
const named = (name: string, P: Piece[]) => Object.assign(P, { called: name });
const lay = (c: Ctx, P: Piece[], x: number, y: number, z: number, yaw = 0, cloth: Fabric = 'wool') => { const P0 = P; if (NEW('fabric')) P = P.map((p) => (p.mat === artMats().upholstery && !p.g.userData.fabric ? { ...p, g: asFabric(p.g, cloth) } : p)); if (PLACED.on) PLACED.list.push({ name: (P0 as { called?: string }).called ?? 'los', P, at: [x, y, z, yaw] }); for (const p of P) p.g.userData.hue = 0.78; put(c.b, P, c.chunk, x, y, z, yaw); };
/** A strip of the woven sheet as a carpet: `l` along x, `d` across, optionally tinted; knotted ends. */
const fringe = (w: number, n: number, color: string) => (NEW('detail') ? D.tassels(w, n, color) : V.fringe(w, n, color));
const open = (...a: Parameters<typeof F.openBook>) => named('boek', F.openBook(...a));
const heavy2 = (k: string, l: 'B', col: string) => named(k, heavy(k, l, col));
const strip = (l: number, d: number, tint = '#ffffff', knots = '#c9bc9f'): Piece[] => { const T = new H.Tiles(); for (const s of [-1, 1]) T.add([0, 0.011, d / 2], [s * l / 2, 0, 0], [0, 0, -d], [0, 1, 0], 'runner', 1, 2); return [{ ...T.piece('weave'), color: tint }, ...[-1, 1].flatMap((s) => fringe(d, Math.round(d * 28), knots).map((p) => ({ ...p, g: F.at(p.g, s * l / 2, 0, 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2) })))]; };
const runner = (...a: Parameters<typeof strip>) => named('kleed', strip(...a));

export function hearthPlus(w: World, _g: GameApi, c: Ctx, sh: ContactShadows, o: { x: number; z: number; y: number; facing: number; ceil: number; chunk: string }): THREE.Object3D {
  const place = (P: Piece[]) => lay(c, (P as { called?: string }).called ? P : named('haard', P), o.x, o.y, o.z, o.facing), M = getKit().M;
  const fire = hearthCore(w, c, sh, o, place, () => place(ao('breast', () => V.breast(2.5, 2.42, 0.34, 1.33, o.ceil - o.y - 0.005).map((p) => (p.mat === M.plaster ? { ...p, color: K.lime } : p)), 0.03, 0.25, 0.5)));
  flwPainting(c, 'FLW-D2-026', o.x + 0.325, o.y + 2.24, o.z, o.facing);
  return fire;
}

/** VIS-04A: the two pots that already stood in the south corners, and the small one beside them: the same places, other plants. */
export function plantPlus(c: Ctx, x: number, z: number, y: number, family: string, scale: number): boolean {
  if (x < W || x > E || z < S || z > N || Math.abs(y - GF) > 0.3) return false; const west = x < 78, R = c.chunk; c.chunk = 'mLiv'; const at = (P: Piece[], h = 0, yaw = 0) => lay(c, P, x, y + h, z, yaw), big = scale > 0.8;
  if (!big) { at(named('pot', [...B.crock(0.2, 0.125, '#8f8a76'), B.soil(0.11, 0.165, 3)])); at(named('varen', B.fern(0.86, 21)), 0.175); }
  else if (west) { at(named('pot', [...B.crock(0.36, 0.215, K.slate), B.soil(0.19, 0.305, 5)])); at(named('linde', B.linden(1.08, 9)), 0.315, 0.7); }
  else { at(named('pot', [...B.crock(0.3, 0.2, '#6f7a5f'), B.soil(0.176, 0.25, 7)])); at(named('aspidistra', B.aspidistra(1.06, 4, (u, v) => 0.62 - 0.3 * Math.max(0, u, v))), 0.258); }
  void family; c.chunk = R; return true;
}

export function dressPlus(w: World, g: GameApi, c: Ctx, sh: ContactShadows) {
  LAMPS.length = 0; F.GLAZE.mat = glazeC;
  const at = (P: Piece[], x: number, z: number, yaw = 0, y = GF, cloth?: Fabric) => lay(c, P, x, y, z, yaw, cloth), solid = (x: number, z: number, sx: number, sz: number, h: number) => c.col.addBoxC(x, z, sx, sz, GF, GF + h), on = () => g.state.lit['lamp.livingFloor'] ?? true, shadow = (x: number, z: number, sx: number, sz: number, yaw = 0, k = 0.7, y = 0.013) => sh.add(x, GF + y, z, sx, sz, yaw, k);
  const LOW = NEW('detail') ? 0.012 : 0; // scripts/believe.mjs: what hung a finger above its place in E+ comes down
  const mx = (W + E) / 2, qz = N - NOOK.d;

  // ---- one floor of oak boards, from the hall to the fire
  at(named('boards', made('boards E+', () => N_.evened(N_.quarter(H.boards(W - mx, E - mx, -N, -S, 12, (x, z) => worn(x + mx, -z), EIK.board)), EIK.board))), mx, 0, 0, GF + 0.006);

  // ---- what carries the bedrooms: two main beams on four posts with oak-leaf consoles, joists across, limed with the ceiling
  for (const [i, x] of BEAMS.x.entries()) { const z1 = i ? N : qz + 0.02, L = z1 - S; at(ao(`beam${i}`, () => N_.quarter(V.beamParts(L, BEAMS.w, BEAMS.h, EIK.frame, 3 + i, 0.008, 0.3)), 0.05, 0.3, 0.45), x, (S + z1) / 2, Math.PI / 2, CEIL);
    for (const [j, z] of BEAMS.z.entries()) { at(ao('pillar', () => N_.pillar(top - BEAMS.h, BEAMS.s, EIK.frame), 0.03, 0.25, 0.5), x, z); solid(x, z, 0.26, 0.26, top); shadow(x, z, 0.7, 0.7, 0, 0.75); void j; for (const s of [-1, 1]) at(ao('leaf', () => N_.leafConsole(0.36, 0.47, 0.15, EIK.frame), 0.012, 0.1, 0.7), x, z + s * BEAMS.s / 2, s > 0 ? -Math.PI / 2 : Math.PI / 2, CEIL - BEAMS.h); }
    at(ao('leaf', () => N_.leafConsole(0.36, 0.47, 0.15, EIK.frame), 0.012, 0.1, 0.7), x, S, -Math.PI / 2, CEIL - BEAMS.h); if (i) at([F.timber(F.at(softBox(0.42, 0.1, 0.18, 0.02, 1), 0.21, -0.05, 0), EIK.frame, 0)], x, N, Math.PI / 2, CEIL - BEAMS.h); }
  at(named('plafond', [F.paint(F.at(new THREE.PlaneGeometry(E - W, N - S).rotateX(Math.PI / 2)), K.lime)]), mx, (S + N) / 2, 0, CEIL - 0.012);
  for (let i = 0; i < 14; i++) at(named('joist', ao('joist', () => [F.paint(F.at(softBox(E - W, 0.1, 0.12, 0.012, 1), 0, -0.05, 0), '#ffffff')], 0.05, 0.2, 0.4).map((p) => ({ ...p, color: F.shadeOf('#e2d3b2', 0.74) }))), mx, S + 0.62 + i * 0.942, 0, CEIL - 0.012);

  // ---- joinery: panelling at the height of the hall's, one profile for every window; dark red wool that can close the evening out
  let q = 0; const wall = (x0: number, z0: number, x1: number, z1: number, yaw: number) => { const len = Math.hypot(x1 - x0, z1 - z0), i = q++; at(ao(`dado${i}`, () => N_.dado(len, 0.86, K.dado), 0.04, 0.2, 0.6), (x0 + x1) / 2, (z0 + z1) / 2, yaw); shadow((x0 + x1) / 2 + Math.sin(yaw) * 0.1, (z0 + z1) / 2 + Math.cos(yaw) * 0.1, len + 0.1, 0.38, yaw, 0.5); };
  wall(W, S, W, 85.24, Math.PI / 2); wall(W, 88.16, W, qz, Math.PI / 2); wall(W, S, E, S, 0); wall(E, S, E, 86.9, -Math.PI / 2); wall(E, 90.1, E, N, -Math.PI / 2); wall(W + NOOK.w + 0.01, N, 78.09, N, Math.PI); wall(79.91, N, E, N, Math.PI);
  /** VIS-04B: real cloth of four different falls, and a rail that is fixed to something. */
  const hang = (i: number, x: number, z: number, yaw: number) => { const [a, b] = PAIRS[i], k = CHOICE.curtain, cloth: Fabric = k === 'C' ? 'pellen' : 'curtain', band: Fabric = k === 'B' ? 'rand' : cloth, cos = Math.cos(yaw), sin = Math.sin(yaw);
    for (const [n, s] of [[a, -1], [b, 1]] as const) { at(named('gordijn', curtain(n, s, K.wine, cloth, band)), x, z, yaw, GF + 0.007); const m = s * (SHAPES[n].x0 + SHAPES[n].wide / 2 + 0.02); shadow(x + m * cos + sin * 0.2, z - m * sin + cos * 0.2, 0.84, 0.44, yaw, 0.6); }
    at(named('roede', made(`rail${i} E+B`, () => rail([...ringsOf(a).map((v) => -v), ...ringsOf(b)]))), x, z, yaw, GF); };
  const WIN = [[W, 83, Math.PI / 2], [W, 90.5, Math.PI / 2], [75.5, S, 0], [79, S, 0], [82.5, S, 0]] as const, green = (k: number) => F.shadeOf(K.green, k);
  for (const [i, [x, z, yaw]] of WIN.entries()) {
    at(ao('window', () => { const P = V.architrave(1.12, 1.6, e, (gg, k) => F.paint(gg, k ? '#d2cab7' : '#d9d1be'));
      for (const s of [-1, 1]) for (const [k, off] of [[0, 0.024], [1, 0.05]] as const) P.push(...V.shutterLeaf(0.27, 1.56, (gg) => F.paint(gg, green(k ? 1.1 : 0.95))).map((p) => ({ ...p, g: F.at(F.at(p.g, 0, 0, 0, 0, s * Math.PI / 2, 0), s * (0.546 - off), 0.03, 0.14 + k * 0.012) })));
      P.push(F.paint(F.at(softBox(1.34, 0.05, 0.44, 0.009, 1), 0, -0.012, 0.09), '#cfc6b2'), ...[-1, 1].map((s) => F.paint(F.at(new THREE.BoxGeometry(0.012, 1.6, 0.3), s * 0.554, 0.8, 0.15), '#d9d1be'))); return P; }, 0.02, 0.16), x, z, yaw, 1.05);
    if (CHOICE.curtain) { hang(i, x, z, yaw); continue; }
    const h = 2.7, pw = 0.5, P: Piece[] = [], rings: number[] = []; for (const s of [-1, 1] as const) { const cx = s * (0.7 + pw / 2), wd = pw - 0.08 * V.rng(i * 7 + s + 3)(); for (const p of F.curtainParts({ w: wd, h, e, color: K.wine, side: s, seed: i * 2 + s + 4, loose: true, folds: 4 })) { F.at(p.g, cx, 0.012, -0.15); P.push(p); } for (let r = 0; r < 4; r++) rings.push(cx - wd / 2 + (r + 0.4) * wd / 4); shadow(x + cx * Math.cos(yaw) + Math.sin(yaw) * 0.18, z - cx * Math.sin(yaw) + Math.cos(yaw) * 0.18, 0.75, 0.42, yaw, 0.55); }
    P.push(...F.railParts(2 * (0.7 + pw) + 0.12, h + 0.03, -0.15, e, rings)); at(ao(`curtain${i}`, () => P, 0.025, 0.14, 0.6), x, z, yaw, GF, 'curtain');
  }

  const shades: THREE.BufferGeometry[] = [], lamp = (kind: 'gourd' | 'jar' | 'bottle', color: string, x: number, z: number, y: number, s = 1) => { const L = F.lampParts(kind, color, e, s); at(L.body, x, z, 0, y); if (NEW('detail')) L.shade = D.shade(L.shade); shades.push(L.shade.applyMatrix4(planMatrix(x, y, z, 0))); LAMPS.push({ x, y: y + L.bulbY, z, on }); return y + L.bulbY; };
  const light = (id: string, x: number, y: number, z: number, i: number) => w.lamps.push({ id, pos: v3(x, y, z), color: '#ffc77a', intensity: i, distance: 7, on });
  const flat = (k: Print, sx: number, sz: number, y = 0.006): Piece[] => [F.paint(F.at(softBox(sx + 0.012, y, sz + 0.012, 0.002, 1), 0, y / 2, 0), '#4a3a28'), { ...print(k, sx, sz), g: F.at(printQuad(k, sx, sz), 0, y + 0.0006, 0, Math.PI / 2, 0, 0) }];

  // ---- the ring at the fire: a long sofa with its back to the hall, two chairs of a pair, one that somebody turned to the window
  const rx = 76.05, rz = 86.6, rw = 4.2, rd = 3.4; { const T = new H.Tiles(), [a, b] = [rw / 2, rd / 2]; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) T.add([sx * a, 0.014, sz * b], [-sx * a, 0, 0], [0, 0, -sz * b], [0, 1, 0], 'rug', 1, 2); for (let i = 0; i < T.uv.length; i += 8) { const [u0, v0, u1, v1] = spot('rug', 2); T.uv.splice(i, 8, u0, v0, u1, v0, u1, v1, u0, v1); }
    at(named('kleed', [T.piece('weave'), ...[-1, 1].flatMap((s) => [F.cloth(F.at(F.run([[0, 0, 1], [0.01, 0.004], [0.008, 0.014], [-0.02, 0.015, 1]], rw, e), 0, 0, s * rd / 2, 0, s > 0 ? Math.PI : 0), '#3b3235'), ...fringe(rd, 84, '#c9bc9f').map((p) => ({ ...p, g: F.at(p.g, s * rw / 2, 0, 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2) }))])]), rx, rz, 0, GF + 0.009); }
  at(runner(4.4, 1.04), 82.1, 88.62, 0.02, GF + 0.009); at(runner(2.0, 1.52, '#a3b096', '#b9b598'), 83.24, 91.06, -0.07, GF + 0.009); at(runner(2.7, 1.2, '#b7a890', '#c4b99c'), 74.9, 92.0, 0.03, GF + 0.009); // in front of the seat in the wall
  const onRug = (x: number, z: number) => Math.abs(x - rx) < rw / 2 + 0.2 && Math.abs(z - rz) < rd / 2 + 0.2, seat = (k: string, col: string, x: number, z: number, yaw: number, sx: number, sz: number, box: [number, number], set?: Piece[]) => { at(named(k, set?.length ? set : heavy(k, 'B', col)), x, z, yaw, GF + 0.008, col === K.leather ? 'leather' : col === K.ochre ? 'velvet' : 'wool'); shadow(x, z, sx + 0.36, sz + 0.36, yaw, 0.95, onRug(x, z) ? 0.03 : 0.013); solid(x, z, box[0], box[1], 0.9); };
  const cushion = (x: number, z: number, yaw: number, col: string, y: number, tilt = 0.42) => at(named('kussen', heavy('pillow', 'B', col).map((p) => ({ ...p, g: F.at(p.g.clone(), 0, 0.235 * Math.cos(tilt) + 0.06 * Math.sin(tilt), 0, tilt, 0, 0) }))), x, z, yaw, y);
  const used = (k: string, col: string, tint: Record<string, string> = {}) => (NEW('soft') ? soft(k, col, tint) : undefined); // VIS-04A: sat on, with what lies on it (soft.bin)
  const sx = 78.35, sz = 86.45; seat('sofaL', K.moss, sx, sz, -Math.PI / 2, 2.8, 0.98, [0.98, 2.8], NEW('soft') ? soft('sofa', K.moss, { ochre: K.ochre, heather: K.heather, linen: K.linen, throw: K.linen, throwBand: K.wine }) : undefined);
  if (!NEW('soft')) { cushion(sx + 0.1, sz - 0.95, -Math.PI / 2 + 0.25, K.ochre, GF + 0.42); cushion(sx + 0.1, sz - 0.62, -Math.PI / 2 - 0.12, K.heather, GF + 0.42, 0.5); cushion(sx + 0.1, sz + 0.98, -Math.PI / 2 - 0.25, K.linen, GF + 0.42);
    at(ao('blanket', () => V.blanket({ w: 0.8, y: 0.9, t: 0.2, front: 0.46, behind: 0.4, color: K.linen, band: K.wine, e }), 0.02, 0.12, 0.6), sx + 0.36, sz + 0.42, -Math.PI / 2, GF + 0.008); }
  seat('chair', K.ochre, 75.0, 84.72, 0.3, 0.88, 0.86, [0.98, 0.95], used('chair1', K.ochre)); seat('chair', K.ochre, 76.55, 84.62, -0.16, 0.88, 0.86, [0.95, 0.92], used('chair2', K.ochre, { wine: K.wine })); seat('chair', K.leather, 74.15, 89.2, Math.PI - 0.5, 0.88, 0.86, [1.0, 0.98], used('leather', K.leather)); if (!NEW('soft')) cushion(76.54, 84.56, -0.05, K.wine, GF + 0.42, 0.45);
  at(ao('side', () => F.pedestalParts({ r: 0.24, h: 0.55, e, wood: EIK.piece }), 0.02, 0.2), 75.78, 84.4, 0, GF + 0.008 - LOW); solid(75.78, 84.4, 0.4, 0.4, 0.55); shadow(75.78, 84.4, 0.7, 0.7, 0, 0.7); at(F.ceramic('mug', K.slate, e, 1), 75.72, 84.42, 1.2, GF + 0.558 - LOW);
  at(heavy2('stool', 'B', K.leather), 74.62, 87.72, 1.35, GF + 0.024, 'leather'); solid(74.62, 87.72, 0.46, 0.5, 0.38); shadow(74.62, 87.72, 0.72, 0.86, 0, 0.8, 0.03);
  const tx = 76.45, tz = 86.5; at(ao('low', () => { const P = [F.timber(F.at(F.turned([[0, 0, 1], [0.5, 0, 1], [0.518, 0.012], [0.518, 0.03], [0.5, 0.044, 1], [0, 0.044, 1]], 2e-3), 0, 0.37, 0), EIK.piece, 0), F.timber(F.at(F.turned([[0, 0, 1], [0.31, 0, 1], [0.318, 0.012], [0.31, 0.024, 1], [0, 0.024, 1]], 2.4e-3), 0, 0.12, 0), EIK.piece, 0)]; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; P.push(F.timber(F.at(F.turned([[0.016, 0, 1], [0.024, 0.03], [0.02, 0.09], [0.028, 0.13], [0.02, 0.2], [0.026, 0.33], [0.03, 0.375, 1]], 2e-3), Math.cos(a) * 0.33, 0, Math.sin(a) * 0.33), EIK.piece, 1)); } return P; }), tx, tz, 0, GF + 0.022); solid(tx, tz, 0.9, 0.9, 0.42); shadow(tx, tz, 1.3, 1.3, 0, 0.7, 0.03);
  { const a = F.openBook(e, '#4b4238'); at([...a, { ...print('album', 0.29, 0.2), g: F.at(printQuad('album', 0.27, 0.19), 0, 0.0295, 0, Math.PI / 2, 0, 0) }], tx - 0.06, tz + 0.1, 1.45, GF + 0.437); } at(F.ceramic('mug', '#8f9a94', e, 1), tx + 0.26, tz - 0.2, 0.8, GF + 0.436);
  // behind the sofa a table with a lamp: the first light that you walk towards
  const kx = 79.08; at(ao('console', () => F.tableParts({ w: 1.9, d: 0.36, h: 0.76, e, wood: EIK.piece, drawers: 3 })), kx, sz, Math.PI / 2, GF + 0.008); solid(kx, sz, 0.36, 1.9, 0.76); shadow(kx, sz, 2.15, 0.62, Math.PI / 2, 0.75);
  { const y = GF + 0.768, b = lamp('gourd', K.slate, kx, sz - 0.62, y, 1.1); light('ve.livingConsole', kx + 0.2, b + 0.12, sz - 0.5, 5); at(ao('stack', () => F.bookPile([[0.21, 0.29, 0.034, K.leather, 0.08], [0.19, 0.25, 0.026, K.green, -0.14], [0.16, 0.22, 0.02, '#8d7350', 0.2]], e), 0.01, 0.1), kx, sz + 0.28, 1.4, y); at(F.ceramic('bowl', '#c9c6b8', e, 1.1), kx, sz + 0.7, 0, y); }

  // ---- at the windows: the long table, six chairs of the house, the game that was made for tonight
  const lx = 80.5, lz = 82.3; at(ao('table', () => V.bulbTable({ w: 2.7, d: 1.0, h: 0.76, e, wood: EIK.piece }), 0.025, 0.3), lx, lz, 0, GF + 0.008); solid(lx, lz, 2.7, 1.0, 0.76); shadow(lx, lz, 3.1, 1.55, 0, 0.75);
  for (const [i, [x, z, yaw]] of ([[lx - 0.86, lz + 0.72, Math.PI + 0.05], [lx + 0.02, lz + 0.7, Math.PI - 0.05], [lx + 0.9, lz + 0.86, Math.PI - 0.3], [lx - 0.88, lz - 0.7, 0.04], [lx, lz - 0.72, -0.04], [lx + 0.86, lz - 0.7, 0.05]] as const).entries()) { void i; at(heavy2('sideChair', 'B', K.leather), x, z, yaw, GF + 0.008, 'leather'); solid(x, z, 0.46, 0.46, 0.9); shadow(x, z, 0.72, 0.72, yaw, 0.7); }
  const ty = GF + 0.7685; at(flat('goose', 0.48, 0.48), lx + 0.42, lz + 0.02, 0.06, ty); for (const [i, col] of [K.wine, K.slate, K.ochre, K.moss, K.linen].entries()) at(V.pawn(col, 6e-4).map((p) => ({ ...p, g: p.g.scale(1.25, 1.25, 1.25) })), lx + 0.08 - 0.02 * (i % 2), lz - 0.1 + i * 0.045, 0, ty); for (const [dx, dz, r] of [[0.74, 0.08, 0.4], [LOW ? 0.72 : 0.78, 0.02, 1.1]]) at(V.die(), lx + dx, lz + dz, r, ty);
  at(named('kruik', H.jar(0.21, 0.085, '#a8a292')), lx - 0.46, lz + 0.02, 0, ty); at(NEW('plants') ? named('droogboeket', B.heather(7, 0.2, 5)) : H.sprig(9, 0.24, K.heather, 5), lx - 0.46, lz + 0.02, 0, ty + (NEW('plants') ? 0.2 : 0.17)); for (const [dx, dz, k] of [[-0.84, -0.22, '#8a9a90'], [-0.72, -0.3, '#7d8f7c'], [-0.62, -0.18, '#8a9a90']] as const) at(V.tumbler(k, 6e-4), lx + dx, lz + dz, 0, ty);
  { const y0 = CEIL - 0.115, drop = 1.16, P = V.pendant(drop, 0.31, K.green, e); at(P.body, lx, lz, 0, y0); shades.push(P.bowl.applyMatrix4(planMatrix(lx, y0, lz, 0))); LAMPS.push({ x: lx, y: y0 - drop + 0.08, z: lz, on }); light('ve.livingTable', lx, y0 - drop - 0.05, lz, 5); }

  // ---- halfway, on the line from the stairs to the fire: a round table, where whoever comes in puts something down
  at(ao('centre', () => F.pedestalParts({ r: 0.52, h: 0.74, e, wood: EIK.piece }), 0.025, 0.3), 81.3, 86.55, 0, GF + 0.008 - LOW); solid(81.3, 86.55, 0.9, 0.9, 0.74); shadow(81.3, 86.55, 1.3, 1.3, 0, 0.5); at(named('kruik', H.jar(0.3, 0.12, '#a8a292')), 81.24, 86.6, 0, GF + 0.748 - LOW); at(NEW('plants') ? named('droogboeket', B.heather(11, 0.34, 8, 0.045)) : H.sprig(16, 0.42, K.heather, 8), 81.24, 86.6, 0, GF + (NEW('plants') ? 1.04 : 1.0) - LOW);

  // ---- south wall: the grounds and what grows there, on paper; under it what came out of a coat pocket
  const FR = CHOICE.curtain ? [0.4, 0.533, 0.275] : [0.48, 0.64, 0.31]; /* VIS-04B: real curtains need the room beside the frames */ at(frame('heather', FR[0], FR[1], EIK.piece), 77.25 - FR[2], S + 0.002, 0, GF + 1.62); at(frame('oak', FR[0], FR[1], EIK.piece), 77.25 + FR[2], S + 0.002, 0, GF + 1.62); at(frame('map', 0.84, 1.12, EIK.piece, 0.02), E - 0.002, 85.6, -Math.PI / 2, GF + 1.68);
  const nx = 77.25, nz = S + (CHOICE.curtain ? 0.53 : NEW('detail') ? 0.437 : 0.32); /* clear of the curtains */ at(ao('find', () => F.tableParts({ w: 1.5, d: 0.46, h: 0.78, e, wood: EIK.piece, drawers: 2 })), nx, nz, 0, GF + 0.008); solid(nx, nz, 1.5, 0.5, 0.78); shadow(nx, nz, 1.8, 0.85, 0, 0.75);
  { const y = GF + 0.788; at(LOW ? V.antler(e, 0.7).map((p) => ({ ...p, g: F.at(p.g, 0, 0, 0, -0.049, 0, -0.0594) })) : V.antler(e, 0.7), nx - 0.45, nz + 0.02, 0.15, y + (LOW ? 0.0013 : 0)); /* at rest on its thick end and two points */ at(V.fieldGlasses(e), nx + 0.25, nz + 0.04, 0.4, y); at(flat('cover', 0.13, 0.175, 0.018), nx + 0.48, nz + 0.02, 0.3, y); }

  // ---- west window: a chest to sit on while the boots come off
  const cx = W + 0.36, cz = CHOICE.curtain ? 83 : 82.85, slim = (P: Piece[]) => (CHOICE.curtain ? Object.assign(P.map((p) => ({ ...p, g: p.g.clone().scale(0.87, 1, 1) })), { called: (P as { called?: string }).called }) : P); /* VIS-04B: the curtains fall on either side of it, not through it */ at(slim(ao('chest', () => { const P: Piece[] = [F.timber(F.at(softBox(1.18, 0.045, 0.48, 0.01, 1), 0, 0.405, 0), EIK.piece, 0), F.timber(F.at(softBox(1.1, 0.34, 0.42, 0.006, 1), 0, 0.21, 0), F.shadeOf(EIK.piece, 0.9), 0)]; for (const p of F.panel(1.1, 0.33, e, (gg, k) => F.timber(gg, EIK.piece, k), { stile: 0.075, depth: 0.012 })) { F.at(p.g, 0, 0.21, -0.222); P.push(p); } return P; }, 0.022, 0.2)), cx, cz, Math.PI / 2, GF + 0.008); if (LOW) at(slim(named('plint', [F.timber(F.at(softBox(1.04, 0.044, 0.36, 0.003, 1), 0, 0.022, 0), F.shadeOf(EIK.piece, 0.5), 0)])), cx, cz, Math.PI / 2, GF + 0.008); solid(cx, cz, 0.5, 1.2, 0.47); shadow(cx, cz, 1.45, 0.8, Math.PI / 2, 0.8);
  at(slim([F.cloth(F.at(softBox(1.12, 0.06, 0.42, 0.026, 2), 0, 0.455, 0), K.linen)]), cx, cz, Math.PI / 2, GF, 'linen'); for (const [s, x, z, yaw] of [[1, 73.46, 82.45, 1.45], [-1, 73.4, 82.24, 1.8]] as const) { at(V.boot(s, e, '#5d4634'), x, z, yaw, GF + 0.008); shadow(x, z, 0.3, 0.5, yaw, 0.6); }

  // ---- north: a seat between the books, with its own light
  const qx = W + NOOK.w / 2 + 0.01; at(named('nook', made('nook E+', () => bakeOcclusion(N_.nook(top - 0.002, K.green), { cell: 0.03, reach: 0.22, strength: 0.6 }))), qx, qz, Math.PI); solid(qx, (qz + N) / 2, NOOK.w, NOOK.d, top); shadow(qx, qz - 0.14, NOOK.w + 0.1, 0.5, 0, 0.7);
  { const X = (l: number) => qx - l, y = GF + NOOK.y0 + 0.1; if (NEW('soft')) at(named('niskussens', soft('nook', K.moss, { linen: K.linen, heather: K.heather, ochre: K.ochre, moss: K.moss })), qx, qz, Math.PI); else for (const [l, dz, yaw, col, t] of [[NOOK.a0 + 0.2, 0.5, Math.PI / 2 + 0.1, K.linen, 0.5], [NOOK.a0 + 0.4, 0.56, Math.PI / 2 + 0.3, K.heather, 0.62], [-0.18, 0.8, Math.PI - 0.1, K.ochre, 0.3], [0.32, 0.8, Math.PI + 0.12, K.moss, 0.3]] as const) cushion(X(l), qz + dz, yaw, col, y, t); at(open(e, K.slate), X(0.12), qz + 0.3, 0.5, y + 0.012 - LOW);
    const b = lamp('jar', '#b3ab98', X(NOOK.a1 - 0.14), qz + 0.62, GF + 1.262, 0.62); light('ve.livingNook', X(0.3), b - 0.1, qz - 0.55, 3); }

  // ---- the reading corner with the photograph
  at(ao('photoTable', () => F.tableParts({ w: 0.6, d: 0.6, h: 0.612, e, wood: EIK.piece, drawers: 1 })), 83.9, 92.4, -Math.PI / 2, GF + 0.008); shadow(83.9, 92.4, 0.86, 0.86, 0, 0.65);
  seat('chair', K.slate, 83.95, 91.12, -Math.PI / 2 - 0.12, 0.88, 0.86, [0.95, 0.95], used('reading', K.slate, { ochre: K.ochre })); at(heavy2('stool', 'B', K.slate), 82.85, 91.0, -Math.PI / 2 + 0.2, GF + 0.008); solid(82.85, 91.0, 0.46, 0.58, 0.38); shadow(82.85, 91.0, 0.8, 0.66, -Math.PI / 2 + 0.2, 0.8); at(open(e, K.moss), 82.85, 91.0, -Math.PI / 2 + 0.5, GF + 0.458 - 1.5 * LOW); if (!NEW('soft')) cushion(83.96, 91.24, -Math.PI / 2 - 0.1, K.ochre, GF + 0.41, 0.5);
  light('ve.livingReading', 83.86, lamp('bottle', K.wine, 84.07, 92.57, GF + 0.62, 0.92) + 0.1, 92.3, 3.6);
  // between the way in and that corner a low bookcase, books on the reader's side
  const bx = 82.3, bz = BEAMS.z[1] + 0.02; at(ao('cabinet', () => H.lowCabinet(1.9, 0.4, 0.86, EIK.piece, 6), 0.024, 0.24), bx, bz, Math.PI, GF + 0.008); solid(bx, bz, 1.95, 0.44, 0.86); shadow(bx, bz, 2.2, 0.8, 0, 0.85);
  { const y = GF + 0.869; at(F.ceramic('jar', '#b3ab98', e, 0.9), bx + 0.6, bz, 0, y); at(NEW('plants') ? named('droogboeket', B.moorGrass(20, 0.38, 12)) : H.sprig(11, 0.34, '#8d7a45', 12), bx + 0.6, bz, 0, y + (NEW('plants') ? 0.25 : 0.18)); }

  // ---- the shades glow with the switch
  const all: number[] = [], nn: number[] = []; for (const s of shades) { const t = s.index ? s.toNonIndexed() : s; all.push(...(t.attributes.position.array as Float32Array)); nn.push(...(t.attributes.normal.array as Float32Array)); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(all, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); if (NEW('detail')) sg.setAttribute('color', new THREE.Float32BufferAttribute(shades.flatMap((s) => { const t = s.index ? s.toNonIndexed() : s; return t.attributes.color ? [...t.attributes.color.array] : Array.from({ length: t.attributes.position.count * 3 }, () => 1); }), 3));
  const sm = w.material(NEW('detail') ? D.shadeMaterial() : new THREE.MeshLambertMaterial({ color: '#e8dcc0', side: THREE.DoubleSide })), mesh = new THREE.Mesh(sg, sm); mesh.userData.chunk = c.chunk; mesh.userData.static = true; mesh.userData.noCull = true; w.scene.add(mesh);
  const warm = new THREE.Color('#b0762f'); let k = 0; w.onUpdate((dt) => { const to = on() ? 1 - 0.55 * dayLight.k : 0; if (Math.abs(to - k) > 1e-3) { k += (to - k) * Math.min(1, dt * 7); sm.emissive.copy(warm).multiplyScalar(k); } });
  dayLight.install?.(w, g, c.chunk);
}

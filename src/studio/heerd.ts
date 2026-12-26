// VIS-03C, living room E: "de heerd". The same room, the same doors, windows and puzzle objects; the building inside it is
// new. An oak frame leads from the hall to the fire and leaves two lower aisles: a paved one at the south windows with the
// long table, a boarded one in the north with the bed in the wall and the reading corner. Told by things, never by text: who
// lives here goes outside a lot, comes home wet, reads, and expects company. No clue, id, switch or answer of the game changes.
import * as THREE from 'three';
import type { World, GameApi } from '../interactions/world';
import type { Ctx } from '../world/arch';
import type { ContactShadows } from '../world/artkit';
import { softBox } from '../world/artkit';
import { planMatrix, v3 } from '../world/kit';
import { regionOwned } from '../world/fire';
import { GF, CEIL } from '../world/layout';
import { bakeOcclusion, patch, type Piece } from './sculpt';
import { put, glazeC, CHOICE } from './variants';
import { heavy, LAMPS } from './living';
import { made } from './pack';
import * as F from './families';
import * as V from './veluwe';
import * as H from './heerdParts';
import { heerdMat, swayMat, spot } from './heerdArt';
import { picture } from './place';
import { printQuad, type Print } from './prints';
import { flames, glow } from './hearthfire';
import { dayLight } from './daymap';

const e = 1.4e-3, lerp = THREE.MathUtils.lerp, sst = THREE.MathUtils.smoothstep;
/** Lime and grey oak carry the room; spruce green for joinery; heather, sand and slate for cloth. Fire is the only orange. */
export const HEERD = { lime: '#e9e4d6', spruce: '#4c5c51', heather: '#6e5862', sand: '#aa9270', slate: '#5b666c', moss: '#6c7353', linen: '#c9bea6', leather: '#6d4a30' };
const K = HEERD;
/** The frame: rows along the way to the fire, posts in pairs; plan metres. */
export const FRAME = { rows: [83.8, 89.65] as const, posts: [77.0, 81.05] as const, s: 0.27, plate: 2.72, wall: 2.6 };
const W = 72.425, S = 80.425, E = 84.915, N = 93.915, top = CEIL - GF, [RS, RN] = FRAME.rows;
const ao = (key: string, f: () => Piece[], cell = 0.02, reach = 0.24, strength = 0.75) => made(`${key} E`, () => bakeOcclusion(f(), { cell, reach, strength }));
const turn = (P: Piece[], x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) => P.map((p) => ({ ...p, g: F.at(p.g, x, y, z, rx, ry, rz) }));
const print = (k: Print, w: number, h: number): Piece => ({ mat: picture('prints'), color: '#ffffff', g: printQuad(k, w, h) });
const frame = (k: Print, w: number, h: number, wood: string, slip = 0.03): Piece[] => [...F.framed([[0, 0, 1], [0.018, 0, 1], [0.022, 0.01], [0.012, 0.03], [0.02, 0.04, 1], [0, 0.044, 1]], w + 2 * slip, h + 2 * slip, e).map((g) => F.timber(g, wood, 0)), F.paint(F.quad(-w / 2 - slip, -h / 2 - slip, w / 2 + slip, h / 2 + slip, -0.008), '#d8d0bd'), ((p) => ({ ...p, g: F.at(p.g, 0, 0, -0.011) }))(print(k, w, h))];
/** Where feet go: from the arch to the fire, round the table, to the library and along the bed. 0…1. */
const line = (x: number, z: number, ax: number, az: number, bx: number, bz: number, w: number) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.exp(-((Math.hypot(x - ax - t * dx, z - az - t * dz) / w) ** 2)); };
const worn = (x: number, z: number) => Math.min(1, Math.max(line(x, z, 85, 88.5, 78.2, 87.2, 0.55), line(x, z, 81.6, 88.3, 79.0, 93.8, 0.42), line(x, z, 82.2, 88.0, 82.8, 84.2, 0.45) * 0.8, line(x, z, 78.6, 91.4, 74.0, 91.6, 0.45) * 0.8, line(x, z, 78.4, 83.4, 82.6, 83.4, 0.4)));
/** Every wooden piece of E keeps its own grey hue instead of taking the orange of the shared board texture. */
const lay = (c: Ctx, P: Piece[], x: number, y: number, z: number, yaw = 0) => { for (const p of P) p.g.userData.hue = 0.86; put(c.b, P, c.chunk, x, y, z, yaw); };

type HearthAt = { x: number; z: number; y: number; facing: number; ceil: number; chunk: string };
/** Tiled fire place, hearthstone, beam and fire; `above` puts what hangs over it (E: a hood; E+: a straight breast). */
export function hearthCore(w: World, c: Ctx, sh: ContactShadows, o: HearthAt, place: (P: Piece[]) => void, above: () => void): THREE.Object3D {
  F.GLAZE.mat = glazeC;
  place(ao('schouw', H.schouw, 0.025, 0.2, 0.7)); place(ao('hearthstone', () => V.hearthstone(3.1, 1.16, 0.06), 0.02, 0.15)); place(ao('beam', () => V.bressummer(3.44, 0.8, 1.33), 0.03, 0.25, 0.5)); above();
  const LOGS = [[0.86, 0.064, 1, 1, false, -0.02, 0.17, -0.24, 0.05, 0], [0.74, 0.058, 2, 0.95, true, 0.04, 0.165, -0.38, -0.12, 0.02], [0.66, 0.052, 3, 0.9, true, -0.1, 0.26, -0.31, 0.42, 0.13], [0.52, 0.044, 4, 0.8, false, 0.14, 0.275, -0.28, -0.55, -0.1]] as const;
  const cracks: THREE.BufferGeometry[] = [], logs = LOGS.flatMap(([l, r, s, b, sp, x, y, z, yaw, roll]) => { const q = V.burntLog(l, r, s, b, sp), M = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, yaw, roll, 'YZX'))); cracks.push(q.glow.applyMatrix4(M)); return q.log.map((p) => ({ ...p, g: p.g.applyMatrix4(M) })); }); place(ao('logs', () => logs, 0.014, 0.12, 0.8));
  const back = patch((u, v, p) => p.set((u - 0.5) * 1.5, 0.08 + v * 1.0, -0.135), 12, 9, { dir: [0, 0, -1] }), n = back.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const x = back.attributes.position.getX(i), y = back.attributes.position.getY(i), k = 0.2 * Math.exp(-((x / 0.42) ** 2) - (((y - 0.3) / 0.34) ** 2)); col[i * 3] = k; col[i * 3 + 1] = k * 0.32; col[i * 3 + 2] = k * 0.06; } back.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const fire = new THREE.Group(); const deep = 0.32; fire.applyMatrix4(planMatrix(o.x, o.y, o.z, o.facing)); fire.translateZ(-deep); /* the group stands where the flames are, as every other fire here */ const f = flames(w, 1.0, 0.66, [[-0.2, 0.85, 1, 1], [-0.31, 1, 0.84, 2.3], [-0.43, 0.8, 0.5, 4.1]]); f.position.y = 0.13; const lit = glow(w, cracks, back); lit.position.z += deep; f.position.z += deep; fire.add(lit, f); fire.userData.fire = true; w.scene.add(fire); regionOwned(w, fire, o.chunk);
  const fx = Math.sin(o.facing), fz = Math.cos(o.facing); sh.add(o.x + fx * 0.35, o.y + 0.066, o.z + fz * 0.35, 2.5, 0.7, o.facing, 0.55); sh.add(o.x + fx * 0.6, o.y + 0.012, o.z + fz * 0.6, 3.3, 1.35, o.facing, 0.5);
  return fire;
}
export function hearthHeerd(w: World, _g: GameApi, c: Ctx, sh: ContactShadows, o: HearthAt): THREE.Object3D {
  const place = (P: Piece[]) => lay(c, P, o.x, o.y, o.z, o.facing);
  const fire = hearthCore(w, c, sh, o, place, () => { place(made('hood E', () => H.hood(3.0, 1.72, 0.37, 0.3, 1.33, o.ceil - o.y - 0.005)));
    place(H.valance(2.86, 0.155, 24).map((p) => ({ ...p, mat: swayMat(), g: F.at(p.g, 0, 1.175, -0.725) }))); });
  place(frame('painting', 1.02, 0.612, H.OAK.dark, 0).map((p) => ({ ...p, g: F.at(p.g, 0, 2.28, -0.34, 0.035) })));
  return fire;
}

export function dressHeerd(w: World, g: GameApi, c: Ctx, sh: ContactShadows) {
  LAMPS.length = 0; F.GLAZE.mat = glazeC;
  const at = (P: Piece[], x: number, z: number, yaw = 0, y = GF) => lay(c, P, x, y, z, yaw), solid = (x: number, z: number, sx: number, sz: number, h: number) => c.col.addBoxC(x, z, sx, sz, GF, GF + h), on = () => g.state.lit['lamp.livingFloor'] ?? true, shadow = (x: number, z: number, sx: number, sz: number, yaw = 0, k = 0.7, y = 0.013) => sh.add(x, GF + y, z, sx, sz, yaw, k);
  const mx = (W + E) / 2, mz = (RS + RN) / 2, span = RN - RS;

  // ---- underfoot: boards from the hall to the fire and in the north, fired tiles at the windows, an oak sill between them
  at(made('boards E', () => H.boards(W - mx, E - mx, -N, -(RS + 0.09), 12, (x, z) => worn(x + mx, -z))), mx, 0, 0, GF + 0.006);
  at(made('pavers E', () => H.pavers(W - mx, E - mx, -(RS - 0.09), -S, 0.2, 5, (x, z) => worn(x + mx, -z))), mx, 0, 0, GF + 0.007);
  at([F.timber(F.at(softBox(E - W, 0.02, 0.18, 0.004, 1), 0, 0.002, 0), H.OAK.pale, 0)], mx, RS);

  // ---- the frame
  const post = (x: number, z: number, i: number) => { at(ao(`post${i}`, () => H.post(top - 0.27, FRAME.s, i + 3), 0.03, 0.25, 0.5), x, z); solid(x, z, FRAME.s + 0.06, FRAME.s + 0.06, top); shadow(x, z, 0.9, 0.9, 0, 0.75); };
  FRAME.posts.forEach((x, i) => { FRAME.rows.forEach((z, j) => post(x, z, i * 2 + j)); at(ao('anchor', () => H.anchorBeam(span, 2.31, 0.27, 0.2, FRAME.s), 0.035, 0.3, 0.55), x, mz); });
  for (const [j, z] of FRAME.rows.entries()) { at(ao(`plate${j}`, () => V.beamParts(E - W, 0.22, 0.28, H.OAK.frame, 5 + j, 0.012, 0.3), 0.05, 0.25, 0.45), mx, z, 0, CEIL);
    const P: Piece[] = []; for (const x of FRAME.posts) for (const s of [-1, 1]) P.push(F.timber(V.shade(F.at(H.brace([0, -0.62], [0.09, -0.14], [0.6, 0], 0.11, 0.13), x - mx + s * FRAME.s / 2, FRAME.plate + 0.02, 0, 0, s > 0 ? 0 : Math.PI, 0), (_x, y) => lerp(1, 0.8, sst(y, 2.4, 2.72))), H.OAK.frame, 1)); at(P, mx, z); }
  for (const [x, z, s] of [[W, RS, 1], [W, RN, 1], [E, RS, -1]] as const) at(ao(`wallpost${s}`, () => [F.timber(F.at(softBox(0.1, FRAME.plate, 0.22, 0.012, 1), s * 0.05, FRAME.plate / 2, 0), H.OAK.frame, 1), F.timber(F.at(H.brace([0, -0.5], [0.07, -0.1], [0.46, 0], 0.11, 0.12), s * 0.1, FRAME.plate + 0.02, 0, 0, s > 0 ? 0 : Math.PI, 0), H.OAK.frame, 1)], 0.03, 0.2, 0.5), x, z);
  // over the nave: joists and limed boards; over the aisles: plaster that comes down to the walls, a rafter at every post
  for (let i = 0; i < 12; i++) at(made(`joist${i % 3} E`, () => V.beamParts(span - 0.2, 0.12, 0.13, H.OAK.frame, 21 + (i % 3), 0.008, 0.25)), 73.05 + i * 1.03, mz, Math.PI / 2, CEIL - 0.012);
  at(made('loft E', () => { const P: Piece[] = [], r = V.rng(4), n = 26; for (let i = 0; i < n; i++) { const z0 = lerp(-span / 2 + 0.1, span / 2 - 0.1, i / n), z1 = lerp(-span / 2 + 0.1, span / 2 - 0.1, (i + 1) / n), k = 0.9 + 0.14 * r(); P.push(F.timber(V.shade(patch((u, v, o) => o.set(lerp(-(E - W) / 2, (E - W) / 2, u), 0.0008 * Math.sin(i * 9), lerp(z0, z1, v)), 0, 0, { us: [0, 1], vs: [0, 0.03, 0.97, 1], dir: [0, -1, 0] }), (_x, _y, z) => k * (Math.min(z - z0, z1 - z) < 0.004 ? 0.45 : 1)), '#c9bda5', 0)); } return P; }), mx, mz, 0, CEIL - 0.014);
  const slope = (z0: number, z1: number, key: string) => { const y0 = top - 0.1, y1 = FRAME.wall, zz = (z: number) => -(z - z0); at(made(`${key} E`, () => { const P = [V.plaster(V.shade(patch((u, v, o) => { const t = v; o.set(lerp(-(E - W) / 2, (E - W) / 2, u), lerp(y0, y1, t) + 0.006 * Math.sin(u * 23 + t * 5) * Math.sin(Math.PI * t), lerp(zz(z0), zz(z1), t)); }, 14, 5, { dir: [0, -1, 0] }), (_x, y) => lerp(0.93, 1, sst(y, y1, y1 + 0.12)) * lerp(1, 0.9, sst(y, y0 - 0.06, y0))), K.lime)];
    for (const x of [...FRAME.posts, W + 0.09, E - 0.09]) { const L = Math.hypot(z1 - z0, y1 - y0), a = Math.atan2(y1 - y0, zz(z1) - zz(z0)); P.push(F.timber(F.at(softBox(0.13, 0.12, L + 0.05, 0.012, 1), x - mx, (y0 + y1) / 2 - 0.05, (zz(z0) + zz(z1)) / 2, -a, 0, 0), H.OAK.frame, 2)); } return P; }), mx, z0); };
  slope(RS, S, 'aisleS'); slope(RN, N, 'aisleN');

  // ---- the walls: lime down to a row of tiles; a peg rail where the way in passes
  let q = 0; const skirt = (x0: number, z0: number, x1: number, z1: number, yaw: number) => { const len = Math.hypot(x1 - x0, z1 - z0), i = q++; at(made(`skirt${i} E`, () => H.skirtingTiles(len, 50 + i * 7)), (x0 + x1) / 2, (z0 + z1) / 2, yaw); shadow((x0 + x1) / 2 + Math.sin(yaw) * 0.1, (z0 + z1) / 2 + Math.cos(yaw) * 0.1, len + 0.1, 0.36, yaw, 0.45); };
  skirt(W, S, W, 85.2, Math.PI / 2); skirt(W, 88.2, W, 92.5, Math.PI / 2); skirt(W, S, E, S, 0); skirt(E, S, E, 86.88, -Math.PI / 2); skirt(E, 90.12, E, N, -Math.PI / 2); skirt(77.6, N, 78.07, N, Math.PI); skirt(79.93, N, E, N, Math.PI);
  const WIN = [[W, 83, Math.PI / 2], [W, 90.5, Math.PI / 2], [75.5, S, 0], [79, S, 0], [82.5, S, 0]] as const, green = (k: number) => F.shadeOf(K.spruce, k);
  for (const [i, [x, z, yaw]] of WIN.entries()) at(ao('window', () => { const P = V.architrave(1.12, 1.6, e, (gg, k) => F.paint(gg, k ? '#c6bfae' : '#cdc6b5')); // the frame light, so that daylight has something to land on; the shutters dark
    for (const s of [-1, 1]) for (const [k, off] of [[0, 0.024], [1, 0.05]] as const) P.push(...V.shutterLeaf(0.27, 1.56, (gg) => F.paint(gg, green(k ? 1.05 : 0.9))).map((p) => ({ ...p, g: F.at(F.at(p.g, 0, 0, 0, 0, s * Math.PI / 2, 0), s * (0.546 - off), 0.03, 0.14 + k * 0.012) })));
    P.push(F.glazed(F.at(softBox(1.34, 0.09, 0.5, 0.012, 1), 0, -0.012, 0.09), '#68675f'), ...[-1, 1].map((s) => F.paint(F.at(new THREE.BoxGeometry(0.012, 1.6, 0.3), s * 0.554, 0.8, 0.15), '#d6d0c0'))); return P; }, 0.02, 0.16), x, z, yaw, 1.05), void i;

  const shades: THREE.BufferGeometry[] = [], lamp = (kind: 'gourd' | 'jar' | 'bottle', color: string, x: number, z: number, y: number, s = 1) => { const L = F.lampParts(kind, color, e, s); at(L.body, x, z, 0, y); shades.push(L.shade.applyMatrix4(planMatrix(x, y, z, 0))); LAMPS.push({ x, y: y + L.bulbY, z, on }); return y + L.bulbY; };
  const light = (id: string, x: number, y: number, z: number, i: number) => w.lamps.push({ id, pos: v3(x, y, z), color: '#ffc77a', intensity: i, distance: 7, on });

  // ---- at the fire: a settle that keeps the draught out, two chairs, a stool that somebody pulled closer
  const rx = 75.95, rz = 86.85, rw = 3.3, rd = 3.0; { const T = new H.Tiles(), [a, b] = [rw / 2, rd / 2]; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) T.add([sx * a, 0.014, sz * b], [-sx * a, 0, 0], [0, 0, -sz * b], [0, 1, 0], 'rug', 1, 2); for (let i = 0; i < T.uv.length; i += 8) { const [u0, v0, u1, v1] = spot('rug', 2); T.uv.splice(i, 8, u0, v0, u1, v0, u1, v1, u0, v1); }
    at([T.piece('weave'), ...[-1, 1].flatMap((s) => [F.cloth(F.at(F.run([[0, 0, 1], [0.01, 0.004], [0.008, 0.014], [-0.02, 0.015, 1]], rw, e), 0, 0, s * rd / 2, 0, s > 0 ? Math.PI : 0), '#3b3235'), ...V.fringe(rd, 84, '#c9bc9f').map((p) => ({ ...p, g: F.at(p.g, s * rw / 2, 0, 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2) }))])], rx, rz, 0, GF + 0.009); }
  // a striped runner from the hall: worn, a little askew, it says which way the warmth is
  { const T = new H.Tiles(), l = 2.3; for (const s of [-1, 1]) T.add([0, 0.011, 0.52], [s * l, 0, 0], [0, 0, -1.04], [0, 1, 0], 'runner', 1, 2); at([T.piece('weave'), ...[-1, 1].flatMap((s) => V.fringe(1.04, 30, '#c9bc9f').map((p) => ({ ...p, g: F.at(p.g, s * l, 0, 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2) })))], 81.9, 88.1, 0.05, GF + 0.009); }
  { const T = new H.Tiles(), l = 0.98; for (const s of [-1, 1]) T.add([0, 0.011, 0.76], [s * l, 0, 0], [0, 0, -1.52], [0, 1, 0], 'runner', 1, 2); at([...[T.piece('weave')].map((p) => ({ ...p, color: '#a3b096' })), ...[-1, 1].flatMap((s) => V.fringe(1.52, 40, '#b9b598').map((p) => ({ ...p, g: F.at(p.g, s * l, 0, 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2) })))], 83.24, 91.06, -0.07, GF + 0.009); } // the same weave in moss makes the reading corner a place (as the green rug did in D)
  const onRug = (x: number, z: number) => Math.abs(x - rx) < rw / 2 + 0.2 && Math.abs(z - rz) < rd / 2 + 0.2, seat = (k: string, col: string, x: number, z: number, yaw: number, sx: number, sz: number, box: [number, number]) => { at(heavy(k, 'B', col), x, z, yaw, GF + 0.008); shadow(x, z, sx + 0.36, sz + 0.36, yaw, 0.95, onRug(x, z) ? 0.03 : 0.013); solid(x, z, box[0], box[1], 0.9); };
  const cushion = (x: number, z: number, yaw: number, col: string, y: number, tilt = 0.42) => at(heavy('pillow', 'B', col).map((p) => ({ ...p, g: F.at(p.g.clone(), 0, 0.235 * Math.cos(tilt) + 0.06 * Math.sin(tilt), 0, tilt, 0, 0) })), x, z, yaw, y);
  const bx = 75.75, bz = 84.62; at(ao('settle', () => H.settle(2.1, '#6d543c'), 0.022, 0.26), bx, bz, 0, GF + 0.008); solid(bx, bz, 2.14, 0.56, 1.22); shadow(bx, bz, 2.45, 0.95, 0, 0.9, 0.03); at([F.cloth(F.at(softBox(1.96, 0.06, 0.42, 0.028, 2), 0, 0.445, -0.02), K.moss)], bx, bz); at(ao('fleece', () => H.fleece(0.74, 0.74, 0.34, 3), 0.02, 0.08, 0.5), bx - 0.55, bz + 0.17, 0, GF + 0.475); cushion(bx + 0.72, bz - 0.09, -0.2, K.heather, GF + 0.46, 0.34); cushion(bx + 0.32, bz - 0.1, 0.12, K.sand, GF + 0.46, 0.3);
  seat('chair', K.leather, 74.12, 89.08, Math.PI - 0.45, 0.88, 0.86, [0.98, 0.95]); seat('chair', K.slate, 77.05, 88.15, Math.PI + 0.85, 0.88, 0.86, [1.0, 1.0]);
  at(ao('blanket', () => V.blanket({ w: 0.62, y: 0.88, t: 0.2, front: 0.42, behind: 0.36, color: '#cbbf9f', band: K.heather, e }), 0.02, 0.12, 0.6), 77.33, 88.42, Math.PI + 0.85, GF + 0.008);
  at(heavy('stool', 'B', K.sand), 74.35, 85.85, 0.5, GF + 0.024); solid(74.35, 85.85, 0.5, 0.5, 0.38); shadow(74.35, 85.85, 0.86, 0.72, 0.5, 0.8, 0.03);
  const tx = 76.05, tz = 86.55; at(ao('low', () => { const P = [F.timber(F.at(F.turned([[0, 0, 1], [0.4, 0, 1], [0.415, 0.012], [0.415, 0.034], [0.4, 0.046, 1], [0, 0.046, 1]], 2e-3), 0, 0.37, 0), '#7c6347', 0)]; for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; P.push(F.timber(F.at(F.turned([[0.022, 0, 1], [0.03, 0.2], [0.026, 0.375, 1]], 2e-3), Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26, Math.sin(a) * 0.14, 0, -Math.cos(a) * 0.14), '#6d543c', 1)); } return P; }), tx, tz, 0, GF + 0.022); solid(tx, tz, 0.74, 0.74, 0.42); shadow(tx, tz, 1.1, 1.1, 0, 0.7, 0.03);
  { const a = F.openBook(e, '#4b4238'); at([...a, { ...print('album', 0.29, 0.2), g: F.at(printQuad('album', 0.27, 0.19), 0, 0.0295, 0, Math.PI / 2, 0, 0) }], tx - 0.08, tz + 0.1, 2.6, GF + 0.439); } at(F.ceramic('mug', '#8f9a94', e, 1), tx + 0.22, tz - 0.12, 0.8, GF + 0.438); at(F.ceramic('mug', K.slate, e, 1), tx - 0.18, tz - 0.23, 2.2, GF + 0.438);

  // ---- at the windows: the long table, a bench along the light, the chairs of the house
  const lx = 80.75, lz = 82.15; at(ao('table', () => V.bulbTable({ w: 2.9, d: 0.95, h: 0.76, e, wood: '#75593f' }), 0.025, 0.3), lx, lz, 0, GF + 0.008); solid(lx, lz, 2.9, 0.95, 0.76); shadow(lx, lz, 3.3, 1.5, 0, 0.75);
  at(ao('bench', () => H.bench(2.7, 0.34, 0.46, '#7f684c'), 0.025, 0.2), lx, 81.05, 0, GF + 0.008); solid(lx, 81.05, 2.7, 0.34, 0.46); shadow(lx, 81.05, 3.0, 0.7, 0, 0.75);
  for (const [i, [x, z, yaw]] of ([[lx - 0.95, 83.02, Math.PI + 0.06], [lx - 0.08, 82.98, Math.PI - 0.05], [lx + 0.9, 83.14, Math.PI - 0.35], [lx - 1.86, 82.2, Math.PI / 2 + 0.05]] as const).entries()) { at(ao(`knop${i % 2}`, () => H.rushChair(i % 2 ? '#5b4836' : '#66503a', i % 2), 0.02, 0.2), x, z, yaw, GF + 0.008); solid(x, z, 0.46, 0.46, 0.9); shadow(x, z, 0.72, 0.72, yaw, 0.7); }
  const ty = GF + 0.7685, flat = (k: Print, sx: number, sz: number, y = 0.006): Piece[] => [F.paint(F.at(softBox(sx + 0.012, y, sz + 0.012, 0.002, 1), 0, y / 2, 0), '#4a3a28'), { ...print(k, sx, sz), g: F.at(printQuad(k, sx, sz), 0, y + 0.0006, 0, Math.PI / 2, 0, 0) }];
  at(flat('goose', 0.48, 0.48), lx + 0.5, lz + 0.02, 0.06, ty); for (const [i, col] of [K.heather, K.slate, K.sand, K.moss, K.linen].entries()) at(V.pawn(col, 6e-4).map((p) => ({ ...p, g: p.g.scale(1.25, 1.25, 1.25) })), lx + 0.16 - 0.02 * (i % 2), lz - 0.1 + i * 0.045, 0, ty); for (const [dx, dz, r] of [[0.82, 0.08, 0.4], [0.86, 0.02, 1.1]]) at(V.die(), lx + dx, lz + dz, r, ty);
  at(H.jar(0.21, 0.085, '#9a9486'), lx - 0.42, lz + 0.05, 0, ty); at(H.sprig(9, 0.24, K.heather, 5), lx - 0.42, lz + 0.05, 0, ty + 0.17); at(V.tumbler('#8a9a90', 6e-4), lx - 0.8, lz - 0.2, 0, ty); at(V.tumbler('#7d8f7c', 6e-4), lx - 0.68, lz - 0.28, 0, ty); at(F.ceramic('bowl', '#b9b5a4', e, 1.02), lx - 0.98, lz + 0.14, 0, ty);
  { const ch = GF + lerp(FRAME.wall, top - 0.1, (lz - S) / (RS - S)), drop = ch - GF - 1.66, P = V.pendant(drop, 0.29, '#3f4c45', e); at(P.body, lx, lz, 0, ch); shades.push(P.bowl.applyMatrix4(planMatrix(lx, ch, lz, 0))); LAMPS.push({ x: lx, y: ch - drop + 0.08, z: lz, on }); light('ve.livingTable', lx, ch - drop - 0.05, lz, 5); }

  // ---- south wall under the painting: what was brought home and not yet put away
  const nx = 76.95, nz = S + 0.3; at(ao('find', () => F.tableParts({ w: 1.5, d: 0.5, h: 0.78, e, wood: '#6f5a42', drawers: 2 })), nx, nz, 0, GF + 0.008); solid(nx, nz, 1.5, 0.5, 0.78); shadow(nx, nz, 1.8, 0.85, 0, 0.75);
  { const y = GF + 0.788; at(V.antler(e, 0.7), nx - 0.62, nz + 0.05, 0.15, y); at(V.fieldGlasses(e), nx + 0.12, nz + 0.1, 0.4, y); at(flat('cover', 0.13, 0.175, 0.018), nx + 0.34, nz + 0.06, 0.3, y); at(H.jar(0.16, 0.06, '#6d7b80'), nx + 0.56, nz - 0.06, 0, y); at(H.sprig(5, 0.26, '#8a7a45', 9), nx + 0.56, nz - 0.06, 0, y + 0.12); }

  // ---- west window: a chest to sit on while the boots come off
  const cx = W + 0.34, cz = 82.85; at(ao('chest', () => { const P: Piece[] = [F.timber(F.at(softBox(1.18, 0.05, 0.48, 0.01, 1), 0, 0.445, 0), '#7a6147', 0)]; for (const s of [0, 1]) for (const p of F.panel(1.1, 0.4, e, (gg, k) => F.timber(gg, '#6a543e', k), { stile: 0.075, depth: 0.012 })) { if (s) F.at(p.g, 0, 0, 0, 0, Math.PI, 0); F.at(p.g, 0, 0.22, s ? 0.21 : -0.21); P.push(p); } for (const s of [-1, 1]) P.push(F.timber(F.at(softBox(0.03, 0.42, 0.42, 0.006, 1), s * 0.55, 0.21, 0), '#6a543e', 1), F.paint(F.at(new THREE.BoxGeometry(0.045, 0.3, 0.008), s * 0.36, 0.31, -0.216), '#3a3633')); return P; }, 0.022, 0.2), cx, cz, Math.PI / 2, GF + 0.008); solid(cx, cz, 0.5, 1.2, 0.47); shadow(cx, cz, 1.45, 0.8, Math.PI / 2, 0.8);
  cushion(cx - 0.02, cz + 0.36, Math.PI / 2 + 0.2, K.slate, GF + 0.475, 1.42); for (const [s, x, z, yaw] of [[1, 73.42, 82.45, 1.45], [-1, 73.36, 82.24, 1.8]] as const) { at(V.boot(s, e, '#5d4634'), x, z, yaw, GF + 0.008); shadow(x, z, 0.3, 0.5, yaw, 0.6); }

  // ---- north: the bed in the wall, somebody's book still in it
  const qx = W + H.BEDSTEE.w / 2 + 0.01, qz = N - H.BEDSTEE.d, qh = lerp(FRAME.wall, top - 0.1, (N - qz) / (N - RN)) + 0.0; at(made('boxbed E', () => bakeOcclusion(H.boxBed(qh, K.spruce), { cell: 0.03, reach: 0.25, strength: 0.6 })), qx, qz, Math.PI); solid(qx, (qz + N) / 2, H.BEDSTEE.w, H.BEDSTEE.d, top); shadow(qx, qz - 0.14, H.BEDSTEE.w + 0.1, 0.5, 0, 0.7);
  { const bedY = GF + H.BEDSTEE.y0 + 0.16, X = (l: number) => qx - l; cushion(X(H.BEDSTEE.a0 + 0.2), qz + 0.62, Math.PI / 2 - 0.05, K.linen, bedY - 0.01, 1.22); cushion(X(H.BEDSTEE.a0 + 0.36), qz + 0.34, Math.PI / 2 + 0.25, K.heather, bedY + 0.06, 0.86); at(F.openBook(e, K.slate), X(0.02), qz + 0.34, 0.5, bedY + 0.035);
    at(F.bookPile([[0.17, 0.24, 0.03, K.heather, 0], [0.16, 0.23, 0.026, K.sand, 0.1], [0.15, 0.21, 0.022, K.slate, -0.08]], e), X(H.BEDSTEE.a1 - 0.13), qz + 0.95, 0.1, GF + 1.372); const y = lamp('jar', '#a9a392', X(H.BEDSTEE.a1 - 0.13), qz + 0.42, GF + 1.372, 0.62); light('ve.livingBed', X(H.BEDSTEE.a1 - 0.45), y + 0.05, qz + 0.2, 3.2);
    at(ao('step', () => H.bench(0.72, 0.26, 0.24, '#7f684c')), X(0.4), qz - 0.3, 0.04, GF + 0.008); solid(X(0.4), qz - 0.3, 0.72, 0.26, 0.24); shadow(X(0.4), qz - 0.3, 0.95, 0.5, 0, 0.7);
    at(H.platesOnRail([-2.2, -1.75, -1.32, -0.62, 0.05, 0.72, 1.4, 1.84, 2.26].map((x, i) => [x, i % 2 ? 'plateB' : 'plateA', i % 3 === 1 ? 0.138 : 0.12] as [number, 'plateA' | 'plateB', number])).map((p) => p), qx, qz - 0.0, Math.PI, GF + qh - 0.488); }

  // ---- the reading corner with the photograph; the map of the grounds on the way out
  at(ao('photoTable', () => F.tableParts({ w: 0.6, d: 0.6, h: 0.612, e, wood: '#6f5a42', drawers: 1 })), 83.9, 92.4, -Math.PI / 2, GF + 0.008); shadow(83.9, 92.4, 0.86, 0.86, 0, 0.65);
  seat('chair', K.moss, 83.95, 91.12, -Math.PI / 2 - 0.12, 0.88, 0.86, [0.95, 0.95]); at(heavy('stool', 'B', K.moss), 82.85, 91.0, -Math.PI / 2 + 0.2, GF + 0.008); solid(82.85, 91.0, 0.46, 0.58, 0.38); shadow(82.85, 91.0, 0.8, 0.66, -Math.PI / 2 + 0.2, 0.8); at(F.openBook(e, K.moss), 82.85, 91.0, -Math.PI / 2 + 0.5, GF + 0.458); cushion(83.96, 91.24, -Math.PI / 2 - 0.1, K.sand, GF + 0.41, 0.5);
  light('ve.livingReading', 83.86, lamp('bottle', K.heather, 84.07, 92.57, GF + 0.62, 0.92) + 0.1, 92.3, 3.6);
  at(frame('map', 0.84, 1.12, H.OAK.dark, 0.02), E - 0.002, 85.45, -Math.PI / 2, GF + 1.62); for (const [k, z] of [['heather', 91.0], ['oak', 91.75]] as const) at(frame(k, 0.42, 0.56, H.OAK.pale), E - 0.002, z, -Math.PI / 2, GF + 1.72);
  // between the way in and that corner: a low cabinet, books on the reader's side, on top what you take along when you go out
  const kx = 82.35, kz = RN + 0.02; at(ao('cabinet', () => H.lowCabinet(1.9, 0.42, 0.92, '#75603f', 6), 0.024, 0.24), kx, kz, Math.PI, GF + 0.008); solid(kx, kz, 1.95, 0.46, 0.92); shadow(kx, kz, 2.2, 0.8, 0, 0.85);
  { const y = GF + 0.929; at(H.lantern(), kx - 0.66, kz + 0.02, 0.3, y); at(F.ceramic('jar', '#b3ab98', e, 0.8), kx + 0.62, kz + 0.03, 0, y); at(H.sprig(11, 0.34, '#8d7a45', 12), kx + 0.62, kz + 0.03, 0, y + 0.16); at(ao('stack', () => F.bookPile([[0.21, 0.29, 0.034, '#5a3b2a', 0.08], [0.19, 0.25, 0.026, K.spruce, -0.14], [0.16, 0.22, 0.02, K.sand, 0.2]], e), 0.01, 0.1), kx + 0.1, kz, 1.4, y); }
  // on the post you pass first: a straw hat and a scarf. Somebody is home.
  { const x = FRAME.posts[1] + FRAME.s / 2; at([F.paint(F.at(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 6).rotateX(Math.PI / 2), 0, 0, -0.05), '#2f2c2a')], x, RN, Math.PI / 2, GF + 1.72); at(H.scarf(0.62, K.heather).map((p) => { const n = p.g.attributes.position.count, [u, v] = spot('plateA', 3); p.g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from({ length: n * 2 }, (_, i) => (i % 2 ? v : u)), 2)); return { ...p, mat: swayMat() }; }), x, RN, Math.PI / 2, GF + 1.7); at(turn(H.hatOnHook(), 0, 0.02, -0.02, 0, 0.12), x, RN, Math.PI / 2, GF + 1.72); }

  // ---- the shades glow with the switch
  const all: number[] = [], nn: number[] = []; for (const s of shades) { const t = s.index ? s.toNonIndexed() : s; all.push(...(t.attributes.position.array as Float32Array)); nn.push(...(t.attributes.normal.array as Float32Array)); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(all, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); const sm = w.material(new THREE.MeshLambertMaterial({ color: '#e6ddc6', side: THREE.DoubleSide })), mesh = new THREE.Mesh(sg, sm); mesh.userData.chunk = c.chunk; mesh.userData.static = true; mesh.userData.noCull = true; w.scene.add(mesh);
  const warm = new THREE.Color('#a8702c'); let k = 0; w.onUpdate((dt) => { const to = on() ? 1 - 0.55 * dayLight.k : 0; if (Math.abs(to - k) > 1e-3) { k += (to - k) * Math.min(1, dt * 7); sm.emissive.copy(warm).multiplyScalar(k); } }); // a filament needs a moment
  dayLight.install?.(w, g, c.chunk); void CHOICE; void heerdMat;
}

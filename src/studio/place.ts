// VIS-02H, living room D: "a place that remembers". Layout X4 of blockout.ts, furnished: a ring of seats round the fire, a long
// table under one lamp, a chest at the window where you look out for deer, the reading corner with the photograph.
// Left by the last visitors: boots, blanket, open guide, field glasses. Always there: map, painting, plants, antler.
// Put ready for tonight: the board game, glasses on a tray, wood in the basket. No clue, id, switch or light of the game changes.
import * as THREE from 'three';
import type { World, GameApi } from '../interactions/world';
import type { Ctx } from '../world/arch';
import type { ContactShadows } from '../world/artkit';
import { softBox } from '../world/artkit';
import { surface } from '../world/surfaces';
import { planMatrix, v3 } from '../world/kit';
import { regionOwned } from '../world/fire';
import { GF, CEIL } from '../world/layout';
import { bakeOcclusion, patch, type Piece } from './sculpt';
import { put, glazeC, CHOICE } from './variants';
import { lampLight } from './lampmap';
import { heavy, LAMPS } from './living';
import { made } from './pack';
import * as F from './families';
import * as V from './veluwe';
import { printQuad, printTexture, type Print } from './prints';
import { flames, glow } from './hearthfire';

const E0 = 1.2e-3;
/** Dominant: limewash and aged oak. Second: forest green and weathered sage. Accents: oxblood, ochre, deep blue, brass. */
export const PALETTE = { oak: '#5f4731', walnut: '#4a3222', sage: '#82856c', limewash: '#e6dcc4', forest: '#46553c', oat: '#9c8a68', oxblood: '#73342b', ochre: '#ab7c36', blue: '#38515f', china: '#dcdccf' };
const K = PALETTE;
const ao = (key: string, f: () => Piece[], cell = 0.016, reach = 0.24, strength = 0.75) => made(`${key} D`, () => bakeOcclusion(f(), { cell, reach, strength }));
const mats = new Map<string, THREE.Material>();
export const picture = (k: 'prints' | 'rug') => { let m = mats.get(k); if (!m) mats.set(k, (m = surface(new THREE.MeshLambertMaterial({ vertexColors: true, map: printTexture(k) }), k === 'rug' ? 'fabric' : 'paint'))); return m; };
const print = (k: Print, w: number, h: number): Piece => ({ mat: picture('prints'), color: '#ffffff', g: printQuad(k, w, h) });
/** A framed print: oak or gilt moulding, a linen slip, hung on the wall plane. */
const frame = (k: Print, w: number, h: number, wood: string, slip = 0.03, gilt = false): Piece[] => [...F.framed([[0, 0, 1], [0.022, 0, 1], [0.026, 0.008], [0.018, 0.022], [0.024, 0.036], [0.034, 0.044], [0.034, 0.052, 1], [0, 0.056, 1]], w + 2 * slip, h + 2 * slip, E0).map((g) => (gilt ? F.brass(g, '#a5854a') : F.timber(g, wood, 0))), F.paint(F.quad(-w / 2 - slip, -h / 2 - slip, w / 2 + slip, h / 2 + slip, -0.008), '#d8ccb0'), ((p) => ({ ...p, g: F.at(p.g, 0, 0, -0.011) }))(print(k, w, h))];

// ------------------------------------------------------------------------------------------------------ the hearth
const LOGS: [len: number, r: number, seed: number, burn: number, split: boolean, x: number, y: number, z: number, yaw: number, roll: number][] = [
  [0.82, 0.062, 1, 1, false, -0.02, 0.145, -0.2, 0.06, 0], [0.7, 0.055, 2, 0.95, true, 0.04, 0.15, -0.33, -0.12, 0.02], [0.62, 0.05, 3, 0.9, true, -0.1, 0.235, -0.27, 0.42, 0.13], [0.5, 0.042, 4, 0.8, false, 0.14, 0.25, -0.24, -0.55, -0.1]];
export function hearthPlace(w: World, _g: GameApi, c: Ctx, sh: ContactShadows, o: { x: number; z: number; y: number; facing: number; ceil: number; chunk: string }): THREE.Object3D {
  F.GLAZE.mat = glazeC; const place = (p: Piece[]) => put(c.b, p, c.chunk, o.x, o.y, o.z, o.facing);
  place(ao('hearth', () => V.hearthParts(E0), 0.02, 0.22, 0.85)); place(ao('hearthstone', () => V.hearthstone(3.1, 1.16, 0.06), 0.02, 0.15)); place(ao('mantel', () => [...V.bressummer(3.44, 0.8, 1.33), ...V.breast(2.56, 2.4, 0.3, 1.33, o.ceil - o.y - 0.01)], 0.03, 0.25, 0.6));
  const cracks: THREE.BufferGeometry[] = [], logs = LOGS.map(([l, r, s, b, sp, x, y, z, yaw, roll]) => { const q = V.burntLog(l, r, s, b, sp), M = new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, yaw, roll, 'YZX'))); cracks.push(q.glow.applyMatrix4(M)); return q.log.map((p) => ({ ...p, g: Object.assign(p.g.applyMatrix4(M), {}) })); }).flat();
  place(ao('logs', () => logs, 0.012, 0.12, 0.8));
  // firelight on the bricks: strongest low in the middle, falling off up and to the sides
  const back = patch((u, v, p) => p.set((u - 0.5) * 1.08, 0.08 + v * 0.86, -0.078), 12, 9, { dir: [0, 0, -1] }), n = back.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const x = back.attributes.position.getX(i), y = back.attributes.position.getY(i), k = 0.3 * Math.exp(-((x / 0.36) ** 2) - (((y - 0.24) / 0.3) ** 2)); col[i * 3] = k; col[i * 3 + 1] = k * 0.3; col[i * 3 + 2] = k * 0.05; } back.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const fire = new THREE.Group(); fire.applyMatrix4(planMatrix(o.x, o.y, o.z, o.facing)); const f = flames(w, 0.96, 0.6, [[-0.17, 0.85, 1, 1], [-0.27, 1, 0.84, 2.3], [-0.375, 0.8, 0.5, 4.1]]); f.position.y = 0.12; fire.add(glow(w, cracks, back), f); fire.userData.fire = true; w.scene.add(fire); regionOwned(w, fire, o.chunk);
  const fx = Math.sin(o.facing), fz = Math.cos(o.facing); sh.add(o.x + fx * 0.6, o.y + 0.066, o.z + fz * 0.6, 2.9, 0.26, o.facing, 0.5); sh.add(o.x + fx * 0.6, o.y + 0.004, o.z + fz * 0.6, 3.3, 1.35, o.facing, 0.5);
  // over the beam: the heath in August
  place(frame('painting', 1.3, 0.78, K.walnut, 0.025, true).map((p) => ({ ...p, g: F.at(p.g, 0, 2.425, -0.292) })));
  return fire;
}

// ------------------------------------------------------------------------------------------------------ the room
export function dressPlace(w: World, g: GameApi, c: Ctx, sh: ContactShadows) {
  LAMPS.length = 0; F.GLAZE.mat = glazeC; const e = E0, rnd = V.rng(5);
  const put1 = (P: Piece[], x: number, z: number, yaw = 0, y = GF) => put(c.b, P, c.chunk, x, y, z, yaw), solid = (x: number, z: number, sx: number, sz: number, h: number) => c.col.addBoxC(x, z, sx, sz, GF, GF + h), on = () => g.state.lit['lamp.livingFloor'] ?? true;
  const W = 72.425, S = 80.425, E = 84.915, N = 93.915, green = (k: number) => new THREE.Color(K.sage).multiplyScalar(k);

  // ---- the frame: two main beams on carved sole-pieces either side of the hearth, joists across them, a plate along the walls
  for (const z of [84.6, 88.8]) { put1(ao('beam', () => V.beamParts(12.47, 0.27, 0.27, K.oak, 3), 0.05, 0.3, 0.4), (W + E) / 2, z, 0, CEIL); for (const [x, yaw, k] of [[W, 0, 0], [E, Math.PI, z > 88 ? 1 : 0]] as const) put1(ao(`sole${k}`, () => (k ? V.solePiece(0.42, 0.25, 0.14, e, K.oak).slice(0, -2) : V.solePiece(0.72, 0.25, 0.17, e, K.oak)), 0.02, 0.2), x, z, yaw, CEIL - 0.27); }
  for (let i = 0; i < 14; i++) put1(made(`joist${i % 3} D`, () => V.beamParts(13.47, 0.115, 0.125, V.rng(i)() > 0.5 ? K.oak : '#66482d', 11 + (i % 3), 0.008, 0.3)), 73.0 + i * 0.88, (S + N) / 2, Math.PI / 2, CEIL);
  for (const [z, yaw] of [[S, 0], [N, Math.PI]] as const) put1([F.timber(F.at(softBox(E - W, 0.1, 0.075, 0.008, 1), 0, -0.175, -0.036), K.oak, 0)], (W + E) / 2, z, yaw, CEIL);

  // ---- joinery: one family of profiles for dado, skirting and every opening
  const hi = 0.86; let wi = 0; const wall = (x0: number, z0: number, x1: number, z1: number, yaw: number) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 0.62)), pw = len / n, P: Piece[] = [];
    for (let i = 0; i < n; i++) for (const p of F.panel(pw, hi - 0.17, e, (gg) => F.paint(gg, green(0.97 + 0.06 * rnd())), { stile: 0.06, depth: 0.014, raise: 0.045 })) { F.at(p.g, -len / 2 + pw * (i + 0.5), 0.15 + (hi - 0.17) / 2, -0.022); P.push(p); }
    P.push(F.paint(F.run([[0.022, 0, 1], [0.042, 0, 1], [0.042, 0.105, 1], [0.037, 0.115], [0.03, 0.13], [0.03, 0.136, 1], [0.022, 0.15, 1]], len, e), green(0.78)), F.timber(F.at(F.run([[0.022, -0.045, 1], [0.03, -0.043, 1], [0.034, -0.026], [0.052, -0.014, 1], [0.064, -0.012, 1], [0.068, 0], [0.062, 0.01], [0, 0.012, 1]], len, e), 0, hi + 0.02, 0), K.oak, 0)); // an oak rail on top: that is where hands go
    put1(ao(`wall${wi++}`, () => P, 0.03, 0.2, 0.7), (x0 + x1) / 2, (z0 + z1) / 2, yaw); sh.add((x0 + x1) / 2 + Math.sin(yaw) * 0.12, GF + 0.004, (z0 + z1) / 2 + Math.cos(yaw) * 0.12, len + 0.1, 0.42, yaw, 0.55); };
  wall(W, S, W, 85.22, Math.PI / 2); wall(W, 88.18, W, N, Math.PI / 2); wall(W, S, E, S, 0); wall(E, S, E, 86.9, -Math.PI / 2); wall(E, 90.1, E, N, -Math.PI / 2); wall(W, N, 78.09, N, Math.PI); wall(79.91, N, E, N, Math.PI);
  const WIN = [[W, 83, Math.PI / 2], [W, 90.5, Math.PI / 2], [75.5, S, 0], [79, S, 0], [82.5, S, 0]] as const;
  for (const [i, [x, z, yaw]] of WIN.entries()) {
    put1(ao('casing', () => { const P = V.architrave(1.12, 1.6, e, (gg, k) => F.paint(gg, green(k ? 1.02 : 1.06))); P.push(F.paint(F.at(F.run([[0, 0, 1], [0.018, 0, 1], [0.022, 0.02], [0.018, 0.09, 1], [0, 0.09, 1]], 1.3, e), 0, -0.105, 0), green(0.94))); // panelled shutters folded into the reveal, a pull on each
      for (const s of [-1, 1]) for (const [k, off] of [[0, 0.024], [1, 0.05]] as const) P.push(...V.shutterLeaf(0.27, 1.56, (gg) => F.paint(gg, green(k ? 1 : 0.86))).map((p) => ({ ...p, g: F.at(F.at(p.g, 0, 0, 0, 0, s * Math.PI / 2, 0), s * (0.546 - off), 0.03, 0.14 + k * 0.012) }))); P.push(F.timber(F.at(softBox(1.36, 0.056, 0.42, 0.009, 1), 0, -0.013, 0.095), K.oak, 0), ...[-1, 1].map((s) => F.paint(F.at(new THREE.BoxGeometry(0.012, 1.6, 0.3), s * 0.554, 0.8, 0.15), green(0.9)))); P.push(...[-1, 1].map((s) => F.brass(F.at(F.knob(e), s * 0.505, 0.72, 0.05, 0, s * Math.PI / 2, 0)))); return P; }, 0.02, 0.16), x, z, yaw, 1.05);
    const h = 2.7, pw = 0.6, P: Piece[] = [], rings: number[] = []; for (const s of [-1, 1] as const) { const pull = 0.05 + 0.12 * V.rng(i * 7 + s + 3)(), cx = s * (0.66 + pw / 2 + pull * 0.3), wd = pw - pull; for (const p of F.curtainParts({ w: wd, h, e, color: K.forest, side: s, seed: i * 2 + s + 4, loose: true, folds: 5 })) { F.at(p.g, cx, 0.012, -0.15); P.push(p); } for (let q = 0; q < 6; q++) rings.push(cx - wd / 2 + (q + 0.3) * wd / 6); sh.add(x + cx * Math.cos(yaw) + Math.sin(yaw) * 0.18, GF + 0.005, z - cx * Math.sin(yaw) + Math.cos(yaw) * 0.18, 0.9, 0.46, yaw, 0.6); }
    P.push(...F.railParts(2 * (0.66 + pw) + 0.14, h + 0.045, -0.15, e, rings)); put1(ao(`curtain${i}`, () => P, 0.025, 0.14, 0.6), x, z, yaw); }

  // ---- lamps: two on tables, one over the long table; all follow the switch of the standing lamp
  const shades: THREE.BufferGeometry[] = [], lamp = (kind: 'gourd' | 'jar' | 'bottle', color: string, x: number, z: number, y: number, s = 1) => { const L = F.lampParts(kind, color, e, s); put1(L.body, x, z, 0, y); shades.push(L.shade.applyMatrix4(planMatrix(x, y, z, 0))); LAMPS.push({ x, y: y + L.bulbY, z, on }); return y + L.bulbY; };
  const light = (id: string, x: number, y: number, z: number, i: number) => w.lamps.push({ id, pos: v3(x, y, z), color: '#ffc77a', intensity: i, distance: 7, on });

  // ---- the ring at the fire
  const [rx, rz, rw, rd] = [76.45, 86.3, 4.5, 4.9]; { const top = patch((u, v, o) => o.set((u - 0.5) * rw, 0.015, (v - 0.5) * rd), 1, 1, { dir: [0, 1, 0] }), P = top.attributes.position, uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { uv[i * 2] = (P.getX(i) / rw + 0.5) * 2; uv[i * 2 + 1] = (P.getZ(i) / rd + 0.5) * 2; } top.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const bind = [-1, 1].map((s) => F.cloth(F.at(F.run([[0, 0, 1], [0.012, 0.003], [0.013, 0.012], [0.004, 0.0175], [-0.02, 0.016, 1]], rd, e), s * rw / 2, 0, 0, 0, -s * Math.PI / 2), '#3c4030')), ends = [-1, 1].flatMap((s) => [F.cloth(F.at(F.run([[0, 0, 1], [0.006, 0.004], [0.006, 0.012], [0, 0.0165], [-0.02, 0.016, 1]], rw, e), 0, 0, s * rd / 2, 0, s > 0 ? Math.PI : 0), '#8f8062'), ...V.fringe(rw, 120, '#cdbd98').map((p) => ({ ...p, g: F.at(p.g, 0, 0, s * rd / 2, 0, s > 0 ? Math.PI : 0) }))]);
    put1([{ mat: picture('rug'), color: '#ffffff', g: top }, ...bind, ...ends], rx, rz, 0, GF + 0.002);
    // a runner in the same wool, two borders side by side: it takes you from the hall to the fire
    const strip = (s: number) => { const g = new THREE.BufferGeometry(), a = -2.25, b = 2.25, z = s * 0.526; g.setAttribute('position', new THREE.Float32BufferAttribute([a, 0.013, 0, b, 0.013, 0, b, 0.013, z, a, 0.013, z], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0.234, 2, 0.234, 2, 0, 0, 0], 2)); g.setIndex(s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]); return { mat: picture('rug'), color: '#ffffff', g } as Piece; };
    put1([strip(1), strip(-1), ...[-1, 1].flatMap((s) => [F.cloth(F.at(F.run([[0, 0, 1], [0.008, 0.004], [0.006, 0.012], [-0.02, 0.0125, 1]], 4.5, e), 0, 0, s * 0.526, 0, s > 0 ? Math.PI : 0), '#3c4030'), ...V.fringe(1.05, 30, '#cdbd98').map((p) => ({ ...p, g: F.at(p.g, s * 2.25, 0, 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2) }))])], 82.05, 88.5, 0, GF + 0.002); }
  const fy = GF + 0.028, seat = (k: string, col: string, x: number, z: number, yaw: number, sx: number, sz: number, box: [number, number], tag = 0.95) => { put1(heavy(k, 'B', col), x, z, yaw); sh.add(x, Math.abs(x - rx) < rw / 2 + 0.2 && Math.abs(z - rz) < rd / 2 + 0.2 ? fy : GF + 0.004, z, sx + 0.36, sz + 0.36, yaw, tag); solid(x, z, box[0], box[1], 0.9); };
  seat('sofaL', K.sage, 76.05, 84.05, 0, 2.8, 0.98, [2.8, 0.98]); seat('sofa', K.forest, 78.4, 86.15, -Math.PI / 2, 2.3, 0.9, [0.9, 2.3]);
  seat('chair', K.oxblood, 76.8, 88.0, Math.PI + 0.35, 0.88, 0.86, [1.0, 0.95]); seat('chair', K.oat, 74.5, 84.8, 0.95, 0.88, 0.86, [0.95, 0.95]);
  const cushion = (x: number, z: number, yaw: number, col: string, dz = 0.24, y = GF + 0.41, tilt = 0.42) => put1(heavy('pillow', 'B', col).map((p) => ({ ...p, g: F.at(p.g.clone(), 0, 0.24, 0, tilt, 0, 0) })), x + Math.sin(yaw + Math.PI) * dz * 0.2, z + Math.cos(yaw + Math.PI) * dz * 0.2, yaw, y);
  cushion(75.02, 84.02, 0.22, K.oxblood); cushion(77.02, 84.0, -0.3, K.ochre); cushion(76.7, 83.98, -0.1, K.blue); cushion(78.45, 85.35, -Math.PI / 2 + 0.3, K.ochre); cushion(78.43, 87.0, -Math.PI / 2 - 0.2, K.oat);
  put1(ao('blanket', () => V.blanket({ w: 1.0, y: 0.9, t: 0.2, front: 0.5, behind: 0.42, color: '#cdbf9d', band: K.oxblood, e }), 0.02, 0.12, 0.6), 78.74, 86.55, -Math.PI / 2);
  const tx = 76.4, tz = 86.25; put1(ao('coffee', () => F.tableParts({ w: 1.25, d: 0.85, h: 0.42, e, wood: K.oak, shelf: true, r: 0.045 })), tx, tz, Math.PI / 2); solid(tx, tz, 0.85, 1.25, 0.42); sh.add(tx, fy, tz, 1.15, 1.55, 0, 0.7);
  put1(ao('stack1', () => F.bookPile([[0.21, 0.29, 0.034, '#5a3b2a', 0.08], [0.19, 0.25, 0.026, K.forest, -0.14]], e), 0.008, 0.1), tx + 0.12, tz - 0.4, 0.4, GF + 0.42); { const a = F.openBook(e, '#4b4238'); put1([...a, ...(['album'] as const).map((k) => ({ ...print(k, 0.29, 0.2), g: F.at(printQuad(k, 0.27, 0.19), 0, 0.0295, 0, Math.PI / 2, 0, 0) }))], tx - 0.12, tz + 0.02, 1.35, GF + 0.422); }
  put1(F.ceramic('bowl', K.blue, e, 1.1), tx + 0.16, tz + 0.36, 0, GF + 0.42); for (const [px, pz, py, pc] of [[0.03, 0.02, 0.05, '#8f3a22'], [-0.05, 0.03, 0.048, '#9a7a2a'], [0.0, -0.055, 0.048, '#7f2f20'], [0, 0, 0.093, '#8a6a26']] as const) put1([F.paint(F.turned([[0, 0.006, 1], [0.014, 0.001], [0.036, 0.03], [0.026, 0.062], [0.007, 0.058], [0, 0.052, 1]], e), pc)], tx + 0.16 + px, tz + 0.36 + pz, px * 40, GF + 0.42 + py);
  const kx = 79.14; put1(ao('console', () => F.tableParts({ w: 1.9, d: 0.38, h: 0.76, e, wood: K.walnut, drawers: 3 })), kx, 86.15, Math.PI / 2); solid(kx, 86.15, 0.38, 1.9, 0.76); sh.add(kx, GF + 0.004, 86.15, 2.15, 0.66, Math.PI / 2, 0.75);
  const y1 = lamp('gourd', K.blue, kx, 85.5, GF + 0.76, 1.1); light('ve.livingConsole', kx + 0.2, y1 + 0.12, 85.7, 5); put1(ao('stack2', () => F.bookPile([[0.17, 0.24, 0.03, K.oxblood, 0], [0.16, 0.23, 0.026, '#7a5a34', 0.1], [0.15, 0.21, 0.022, K.blue, -0.08]], e), 0.008, 0.1), kx, 86.95, 0.1, GF + 0.76); put1(F.ceramic('jar', K.china, e, 0.66), kx + 0.02, 86.6, 0, GF + 0.76);
  put1(V.antler(e, 0.82), kx - 0.05, 86.38, Math.PI / 2 + 0.1, GF + 0.765);

  // ---- the long table, laid for the evening: everybody faces somebody
  const lx = 81.75, lz = 85.0; put1(ao('table', () => V.bulbTable({ w: 2.7, d: 1.05, h: 0.76, e, wood: K.oak }), 0.02, 0.3), lx, lz, Math.PI / 2); solid(lx, lz, 1.05, 2.7, 0.76); sh.add(lx, GF + 0.004, lz, 1.6, 3.2, 0, 0.75);
  for (const [i, [x, z, yaw]] of ([[lx + 0.74, lz - 0.88, -Math.PI / 2], [lx + 0.7, lz + 0.02, -Math.PI / 2 + 0.06], [lx + 0.78, lz + 0.9, -Math.PI / 2 - 0.16], [lx - 0.72, lz - 0.9, Math.PI / 2 + 0.05], [lx - 0.86, lz + 0.06, Math.PI / 2 - 0.3], [lx - 0.7, lz + 0.88, Math.PI / 2]] as const).entries()) { put1(heavy('sideChair', 'B', i % 2 ? K.oxblood : K.forest), x, z, yaw); solid(x, z, 0.46, 0.46, 0.9); sh.add(x, GF + 0.004, z, 0.7, 0.7, yaw, 0.7); }
  const ty = GF + 0.7605, flat = (k: Print, sx: number, sz: number, y = 0.006): Piece[] => [F.paint(F.at(softBox(sx + 0.012, y, sz + 0.012, 0.002, 1), 0, y / 2, 0), '#4a3a28'), { ...print(k, sx, sz), g: F.at(printQuad(k, sx, sz), 0, y + 0.0006, 0, Math.PI / 2, 0, 0) }];
  put1(flat('goose', 0.5, 0.5), lx - 0.02, lz + 0.3, Math.PI / 2 + 0.05, ty); for (const [i, col] of [K.oxblood, K.blue, K.ochre, K.forest, K.china].entries()) put1(V.pawn(col, 6e-4).map((p) => ({ ...p, g: p.g.scale(1.25, 1.25, 1.25) })), lx - 0.31 - 0.02 * (i % 2), lz + 0.12 + i * 0.042, 0, ty); for (const [dx, dz, r] of [[0.33, 0.2, 0.4], [0.3, 0.27, 1.1]]) put1(V.die(), lx + dx, lz + dz, r, ty);
  for (let i = 0; i < 3; i++) put1([F.paint(F.at(softBox(0.062, 0.001, 0.092, 0.0004, 1), 0, 0.0005, 0), '#efe6d0'), { ...print('card', 0.06, 0.09), g: F.at(printQuad('card', 0.06, 0.09), 0, 0.0014 + i * 0.0006, 0, Math.PI / 2, 0, 0) }], lx + 0.1 + i * 0.02, lz - 0.16 + i * 0.012, 0.3 + i * 0.5, ty + i * 0.001);
  put1([F.timber(F.at(softBox(0.5, 0.014, 0.32, 0.004, 1), 0, 0.008, 0), K.walnut, 0), ...[-1, 1].map((s) => F.brass(F.at(new THREE.TorusGeometry(0.045, 0.006, 5, 10, Math.PI), s * 0.25, 0.012, 0, 0, Math.PI / 2, 0)))], lx, lz - 0.72, Math.PI / 2 + 0.08, ty); for (const [i, [dx, dz]] of ([[-0.09, -0.86], [-0.02, -0.78], [0.07, -0.88], [0.09, -0.72], [-0.08, -0.66], [0.02, -0.62]] as const).entries()) put1(V.tumbler(i % 2 ? '#7d8f7c' : '#8a9a90', 6e-4), lx + dx, lz + dz, i, ty + 0.015);
  { const drop = 1.12, P = V.pendant(drop, 0.31, '#33493a', e); put1(P.body, lx, lz, 0, CEIL - 0.13); shades.push(P.bowl.applyMatrix4(planMatrix(lx, CEIL - 0.13, lz, 0))); LAMPS.push({ x: lx, y: CEIL - drop, z: lz, on }); light('ve.livingTable', lx, CEIL - 0.13 - drop - 0.05, lz, 5); }

  // ---- west window: a chest to sit on and look out; the last walk lies where it was put down
  const bx = W + 0.36, bz = 90.5; put1(ao('chest', () => { const P: Piece[] = [F.timber(F.at(softBox(1.3, 0.05, 0.5, 0.008, 1), 0, 0.425, 0), K.oak, 0), F.timber(F.at(softBox(1.2, 0.32, 0.42, 0.006, 1), 0, 0.24, 0), K.walnut, 0)]; for (const p of F.panel(1.2, 0.3, e, (gg, k) => F.timber(gg, K.oak, k), { stile: 0.07, depth: 0.012 })) { F.at(p.g, 0, 0.24, -0.222); P.push(p); } for (const s of [-1, 1]) P.push(F.timber(F.at(softBox(0.09, 0.08, 0.46, 0.008, 1), s * 0.55, 0.04, 0), K.oak, 2)); P.push(F.brass(F.at(softBox(0.07, 0.09, 0.006, 0.002, 1), 0, 0.36, -0.226))); return P; }, 0.02, 0.2), bx, bz, Math.PI / 2); solid(bx, bz, 0.52, 1.32, 0.45); sh.add(bx, GF + 0.004, bz, 1.6, 0.82, Math.PI / 2, 0.75);
  put1([F.cloth(F.at(softBox(1.22, 0.07, 0.44, 0.03, 2), 0, 0.485, 0), K.oat)], bx, bz, Math.PI / 2); cushion(bx, bz + 0.42, Math.PI / 2 + 0.2, K.blue, 0.1, GF + 0.51, 0.3);
  put1(V.fieldGlasses(e), bx + 0.06, bz - 0.36, 0.6, GF + 0.522); put1(flat('cover', 0.13, 0.175, 0.018), bx + 0.03, bz - 0.12, 1.9, GF + 0.521);
  for (const [s, x, z, yaw] of [[1, 73.5, 91.55, 1.45], [-1, 73.42, 91.75, 1.7]] as const) { put1(ao(`boot${s}`, () => V.boot(s, e, '#6d4a30'), 0.008, 0.08), x, z, yaw); sh.add(x, GF + 0.004, z, 0.3, 0.5, yaw, 0.6); }
  put1([F.timber(F.at(F.turned([[0.009, 0, 1], [0.011, 0.02], [0.013, 0.6], [0.015, 1.15], [0.02, 1.2], [0.012, 1.235], [0, 1.24, 1]], e), 0, 0, 0), '#7a5a3a')].map((p) => ({ ...p, g: F.at(p.g, 0, 0, 0, 0.12, 0, 0.05) })), W + 0.24, 91.98, Math.PI / 2);

  // ---- north wall: the sideboard with what the evening needs, plants from the heath above it
  const sx = 75.3, sz = N - 0.28; put1(ao('sideboard', () => F.sideboardParts({ w: 2.1, d: 0.46, h: 0.92, e, wood: K.walnut, bays: 3 }), 0.018, 0.2), sx, sz, Math.PI); solid(sx, sz, 2.1, 0.46, 0.92); sh.add(sx, GF + 0.004, sz, 2.35, 0.8, 0, 0.8);
  const y2 = lamp('jar', K.china, sx - 0.78, sz, GF + 0.92, 1.1); light('ve.livingSideboard', sx - 0.5, y2 + 0.05, sz - 0.62, 3.4); put1(F.ceramic('bottle', K.forest, e, 1.05), sx + 0.52, sz + 0.04, 0, GF + 0.92); put1(F.ceramic('bottle', K.oxblood, e, 0.8), sx + 0.72, sz - 0.03, 0, GF + 0.92); put1(F.ceramic('bowl', K.china, e, 1.35), sx + 0.02, sz - 0.02, 0, GF + 0.92);
  for (const [k, dx] of [['heather', -0.38], ['oak', 0.38]] as const) put1(frame(k, 0.54, 0.72, K.oak), sx + dx, N - 0.002, Math.PI, GF + 1.82);

  // ---- the estate as every guest gets to see it, beside the table
  put1(frame('map', 0.84, 1.12, K.walnut, 0.02), E - 0.002, 85.75, -Math.PI / 2, GF + 1.72);

  // ---- the reading corner, with the photograph on its table
  put1(ao('photoTable', () => F.tableParts({ w: 0.6, d: 0.6, h: 0.62, e, wood: K.oak, drawers: 1 })), 83.9, 92.4, -Math.PI / 2); sh.add(83.9, GF + 0.004, 92.4, 0.86, 0.86, 0, 0.65);
  seat('chair', K.blue, 83.95, 91.15, -Math.PI / 2 - 0.12, 0.88, 0.86, [0.95, 0.95]); put1(heavy('stool', 'B', K.blue), 82.85, 91.0, -Math.PI / 2 + 0.2); solid(82.85, 91.0, 0.46, 0.58, 0.38); sh.add(82.85, GF + 0.004, 91.0, 0.8, 0.66, -Math.PI / 2 + 0.2, 0.8); put1(F.openBook(e, K.forest), 82.85, 91.0, -Math.PI / 2 + 0.5, GF + 0.45); cushion(83.98, 91.24, -Math.PI / 2 - 0.1, K.ochre, 0.6, GF + 0.36, 0.5);
  light('ve.livingReading', 83.86, lamp('bottle', K.oxblood, 84.07, 92.57, GF + 0.62, 0.92) + 0.1, 92.3, 3.6);
  // one plain weave under the reading corner, quieter than the rug at the fire
  put1([F.cloth(F.at(softBox(2.9, 0.012, 2.1, 0.005, 1), 0, 0.007, 0), '#8b8468'), F.cloth(F.at(softBox(2.66, 0.004, 1.86, 0.002, 1), 0, 0.0135, 0), '#3f4a3c'), ...[-1, 1].flatMap((q) => V.fringe(2.1, 56, '#cdbd98').map((r) => ({ ...r, g: F.at(r.g, q * 1.45, 0, 0, 0, q * Math.PI / 2, 0) })))], 82.85, 91.2, 0, GF + 0.002);

  // ---- the shades glow with the switch
  const all: number[] = [], nn: number[] = []; for (const s of shades) { const t = s.index ? s.toNonIndexed() : s; all.push(...(t.attributes.position.array as Float32Array)); nn.push(...(t.attributes.normal.array as Float32Array)); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(all, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); const sm = w.material(new THREE.MeshLambertMaterial({ color: '#e6d8b8', side: THREE.DoubleSide })), mesh = new THREE.Mesh(sg, sm); mesh.userData.chunk = c.chunk; mesh.userData.static = true; mesh.userData.noCull = true; w.scene.add(mesh);
  w.onSync(() => { sm.emissive.set(on() ? '#a8702c' : '#000000'); });
  if (CHOICE.lamps) lampLight(w, g, c.chunk, 'D');
}

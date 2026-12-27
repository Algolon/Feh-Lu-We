// VIS-02E: the living room as a quality benchmark. One layout, two densities: B (runtime) and C (ceiling).
// Everything stands on the colliders of livingRoomV2, or brings its own where it adds a piece. No clue, id, painting or
// light of the game changes; the new lamps follow the switch of the existing floor lamp.
import * as THREE from 'three';
import type { World, GameApi } from '../interactions/world';
import type { Ctx } from '../world/arch';
import type { ContactShadows } from '../world/artkit';
import { artMats } from '../world/artkit';
import { planMatrix, v3 } from '../world/kit';
import { rug } from '../world/furniture';
import { GF, CEIL } from '../world/layout';
import { armchairParts, type Wear } from './assets';
import { bakeOcclusion, type Piece } from './sculpt';
import { put, glazeC, CHOICE } from './variants';
import { lampLight } from './lampmap';
import * as F from './families';
import { FORGED, TINT } from './forged';
import { made } from './pack';
import { LATER } from '../core/study';

const WOOD = '#5d3a22', WALNUT = '#4e3320', DADO = '#757865', CREAM = '#e4dac2', RED = '#7d2a26', MOSS = '#5d6b47', OCHRE = '#b3813f', INK = '#33505c', CHINA = '#dfe3dc';
export interface LivingStyle { level: 'B' | 'C' }
/** Lamps that C lights for real, with shadows (ambitious.ts). */
export const LAMPS: { x: number; y: number; z: number; on: () => boolean }[] = [];
type Box = [x0: number, z0: number, x1: number, z1: number];

/** What the forge takes from here: heavy, free-form pieces. The rest is light enough from its error bound alone. */
export const HEAVY: Record<string, (q: number, wood: string) => Piece[]> = {
  chair: (q, wood) => armchairParts({ w: 0.88, d: 0.86, color: '#ffffff', wood, level: 'C', q }),
  sofa: (q, wood) => armchairParts({ w: 2.3, d: 0.9, color: '#ffffff', wood, level: 'C', q, seats: 3 }),
  sofaL: (q, wood) => armchairParts({ w: 2.8, d: 0.98, color: '#ffffff', wood, level: 'C', q, seats: 3 }),
  pillow: (q) => F.pillowParts({ s: 0.44, t: 0.13, q, color: '#ffffff' }),
  stool: (q, wood) => bakeOcclusion(F.footstoolParts({ w: 0.56, d: 0.42, h: 0.38, e: q > 0.7 ? 2e-4 : 1.2e-3, q, color: '#ffffff', wood })),
  sideChair: (q, wood) => bakeOcclusion(F.sideChairParts({ e: q > 0.7 ? 2e-4 : 1.2e-3, wood, color: '#ffffff', q }), { cell: 0.012, reach: 0.2 }),
};
/** VIS-04A: the same frames, used. Input of scripts/assets/soft.mjs; the game reads the result from soft.bin. */
const seatW = (x: number, z: number, deep: number, pucker: number, seed: number, folds: Wear['folds'] = []): Wear => ({ x, z, deep, pucker, seed, folds }), arm1 = (worn: Wear[]) => (q: number, wood: string) => armchairParts({ w: 0.88, d: 0.86, color: '#ffffff', wood, level: 'C', q, worn });
export const USED: Record<string, (q: number, wood: string) => Piece[]> = {
  sofaU: (q, wood) => armchairParts({ w: 2.8, d: 0.98, color: '#ffffff', wood, level: 'C', q, seats: 3, worn: [seatW(0.15, 0.1, 0.012, 0.0016, 3), seatW(-0.1, 0.12, 0.02, 0.0018, 11, [[-0.2, -0.2, -0.85, -0.8, 0.0035, 0.02]]), seatW(-0.12, 0.05, 0.03, 0.0021, 23, [[0.25, -0.25, 0.88, -0.82, 0.005, 0.02], [-0.45, 0.35, -0.9, 0.75, 0.0035, 0.018]])] }),
  chairU1: arm1([seatW(0.02, 0.05, 0.022, 0.0017, 5, [[-0.35, -0.3, -0.88, -0.8, 0.0035, 0.018]])]),
  chairU2: arm1([seatW(-0.06, 0.12, 0.014, 0.0014, 17)]),
  chairL: arm1([seatW(0.05, 0.08, 0.03, 0.0024, 31, [[0.3, -0.3, 0.9, -0.75, 0.0042, 0.009], [-0.35, -0.25, -0.9, -0.85, 0.0045, 0.01], [-0.5, 0.05, -0.95, 0.12, 0.003, 0.008], [0.45, 0.2, 0.93, 0.45, 0.0035, 0.009], [-0.15, -0.5, -0.35, -0.95, 0.0035, 0.008], [0.2, -0.45, 0.28, -0.93, 0.003, 0.009]])]),
  chairR: arm1([seatW(0.1, 0.02, 0.026, 0.0018, 43, [[0.4, -0.2, 0.9, -0.7, 0.004, 0.018]])]),
};
const memo = new Map<string, Piece[]>();
export const heavy = (k: string, lv: 'B' | 'C', color: THREE.ColorRepresentation) => {
  if (LATER.idle) return [];
  const id = `${k}${lv}`; let p = (lv === 'B' && FORGED.get(k)) || memo.get(id); if (!p) memo.set(id, (p = made(`${k} ${lv}`, () => HEAVY[k](lv === 'C' ? 1 : 0.4, TINT[k]))));
  const M = artMats().upholstery; return p.map((x) => ({ ...x, color: x.mat === M ? new THREE.Color(color).multiply(new THREE.Color(x.color)) : x.color }));
};

export function dressLiving(st: LivingStyle) {
  return (w: World, g: GameApi, c: Ctx, sh: ContactShadows, fy: (x: number, z: number) => number) => {
    LAMPS.length = 0; F.GLAZE.mat = glazeC;
    const C = st.level === 'C', e = C ? 1.5e-4 : 1.2e-3;
    const place = (parts: Piece[], x: number, z: number, yaw = 0, y = GF) => put(c.b, parts, c.chunk, x, y, z, yaw);
    const ao = (key: string, parts: () => Piece[], cell = 0.016, reach = 0.24) => made(`${key} ${st.level}`, () => bakeOcclusion(parts(), { cell, reach, strength: 0.75 }));
    const solid = ([x0, z0, x1, z1]: Box, h: number) => c.col.addBoxC((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, GF, GF + h);
    const on = () => g.state.lit['lamp.livingFloor'] ?? true;
    const W = 72.425, S = 80.425, E = 84.915, N = 93.915;

    // ---- joinery: a painted dado all round, one profile family for skirting, cap and cornice
    const hi = 0.86, shade = (k: number) => new THREE.Color(DADO).multiplyScalar(k);
    const wall = (x0: number, z0: number, x1: number, z1: number, yaw: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 0.78)), pw = len / n, P: Piece[] = [];
      for (let i = 0; i < n; i++) for (const p of F.panel(pw, hi - 0.17, e, (gg) => F.paint(gg, shade(1)), { stile: 0.075, depth: 0.014, raise: 0.05 })) { F.at(p.g, -len / 2 + pw * (i + 0.5), 0.15 + (hi - 0.17) / 2, -0.022); P.push(p); }
      P.push(F.paint(F.run([[0.022, 0, 1], [0.04, 0, 1], [0.04, 0.1, 1], [0.036, 0.112], [0.03, 0.128], [0.03, 0.134, 1], [0.022, 0.15, 1]], len, e), shade(0.8)));
      P.push(F.paint(F.at(F.run([[0.022, -0.045, 1], [0.028, -0.043, 1], [0.03, -0.03], [0.042, -0.018, 1], [0.05, -0.016, 1], [0.053, -0.006], [0.046, 0.002, 1], [0, 0.002, 1]], len, e), 0, hi + 0.02, 0), shade(1.1)));
      place(P, (x0 + x1) / 2, (z0 + z1) / 2, yaw);
      sh.add((x0 + x1) / 2 + Math.sin(yaw) * 0.12, GF + 0.004, (z0 + z1) / 2 + Math.cos(yaw) * 0.12, len + 0.1, 0.42, yaw, 0.55);
    };
    const crown = (x0: number, z0: number, x1: number, z1: number, yaw: number) => place([F.paint(F.run([[0, -0.13, 1], [0.012, -0.128, 1], [0.014, -0.11], [0.05, -0.05], [0.074, -0.036, 1], [0.08, -0.034, 1], [0.082, -0.006, 1], [0.082, 0, 1]], Math.hypot(x1 - x0, z1 - z0), e), CREAM)], (x0 + x1) / 2, (z0 + z1) / 2, yaw, CEIL - 0.022);
    crown(W, S, W, 85.5, Math.PI / 2); crown(W, 87.9, W, N, Math.PI / 2); crown(W + 0.28, 85.42, W + 0.28, 87.98, Math.PI / 2); crown(W, S, E, S, 0); crown(E, S, E, N, -Math.PI / 2); crown(W, N, E, N, Math.PI);
    wall(W, S, W, 85.22, Math.PI / 2); wall(W, 88.18, W, N, Math.PI / 2); wall(W, S, E, S, 0); wall(E, S, E, 86.9, -Math.PI / 2); wall(E, 90.1, E, N, -Math.PI / 2); wall(W, N, 78.09, N, Math.PI); wall(79.91, N, E, N, Math.PI);

    // ---- curtains to the floor at all five windows
    const drape = (x: number, z: number, yaw: number, i: number) => { const H = 2.71, pw = 0.62, P: Piece[] = [], rings: number[] = [];
      for (const s of [-1, 1] as const) { const cx = s * (0.62 + pw / 2); for (const p of F.curtainParts({ w: pw, h: H, e, color: RED, side: s, seed: i * 2 + s })) { F.at(p.g, cx, 0.012, -0.15); P.push(p); } for (let k = 0; k < 5; k++) rings.push(cx - pw / 2 + (k + 0.25) * pw / 5); }
      P.push(...F.railParts(2 * (0.62 + pw) + 0.1, H + 0.045, -0.15, e, rings)); place(P, x, z, yaw); for (const s of [-1, 1]) { const cx = s * (0.62 + pw / 2), a = Math.cos(yaw), b = -Math.sin(yaw); sh.add(x + cx * a + Math.sin(yaw) * 0.16, GF + 0.005, z + cx * b + Math.cos(yaw) * 0.16, 0.85, 0.42, yaw, 0.5); } };
    for (const [i, z] of [83, 90.5].entries()) drape(W, z, Math.PI / 2, i); for (const [i, x] of [75.5, 79, 82.5].entries()) drape(x, S, 0, i + 2);

    // ---- lamps: one material and one mesh for all shades
    const shades: THREE.BufferGeometry[] = [], lamp = (kind: 'gourd' | 'jar' | 'bottle', color: string, x: number, z: number, y: number, s = 1, shadow = true) => { const L = F.lampParts(kind, color, e, s); place(L.body, x, z, 0, y); shades.push(L.shade.applyMatrix4(planMatrix(x, y, z, 0))); if (shadow) LAMPS.push({ x, y: y + L.bulbY, z, on }); return y + L.bulbY; };
    const light = (id: string, x: number, y: number, z: number, i: number, always = false) => (always || !C) && w.lamps.push({ id, pos: v3(x, y, z), color: '#ffc77a', intensity: i, distance: 7, on });

    // ---- by the fire: sofa, two chairs, coffee table; a table with lamps closes the back of the sofa
    place(heavy('sofa', st.level, MOSS), 79.0, 86.7, -Math.PI / 2); sh.add(79.0, fy(79, 86.7), 86.7, 2.66, 1.26, -Math.PI / 2, 0.95);
    for (const [x, z, yaw] of [[76.4, 83.0, -0.35], [76.4, 90.4, Math.PI + 0.35]] as const) { place(heavy('chair', st.level, OCHRE), x, z, yaw); sh.add(x, fy(x, z), z, 1.24, 1.22, yaw, 0.95); }
    for (const [z, col, r] of [[85.85, '#a85f50', 0.35], [87.62, '#c79e58', -0.3], [87.3, '#41606a', -0.12]] as const) { const P = heavy('pillow', st.level, col).map((p) => ({ ...p, g: F.at(p.g.clone(), 0, 0.24, 0, 0.42, 0, 0) })); place(P, 79.0 + (z === 87.3 ? -0.05 : 0.06), z, -Math.PI / 2 + r, GF + 0.41); }
    // a throw over the south arm, the way it was left
    const arm: [number, number][] = [[0.125, 0.2], [0.12, 0.34], [0.118, 0.46], [0.142, 0.52], [0.144, 0.56], [0.108, 0.602], [0.062, 0.614], [0.018, 0.584], [-0.008, 0.52], [-0.01, 0.46], [-0.04, 0.437], [-0.14, 0.436]], ac = new THREE.CatmullRomCurve3(arm.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal'); ac.arcLengthDivisions = 300; ac.getLengths();
    const thr = F.throwParts((t) => { const p = ac.getPointAt(t); return [p.x, p.y]; }, 0.46, e, '#d8c7a3', '#8d4a3c'); place(thr.map((p) => ({ ...p, g: F.at(p.g, 0.995, 0, 0.02) })), 79.0, 86.7, -Math.PI / 2);
    place(ao('table1', () => F.tableParts({ w: 1.5, d: 0.9, h: 0.45, e, wood: WOOD, shelf: true, r: 0.032 })), 77.3, 86.7, Math.PI / 2); sh.add(77.3, fy(77.3, 86.7), 86.7, 1.75, 1.15, Math.PI / 2, 0.7);
    place(ao('bookPile1', () => F.bookPile([[0.2, 0.28, 0.034, '#6b2f2a', 0.1], [0.18, 0.25, 0.028, INK, -0.12], [0.15, 0.22, 0.024, '#b08a4a', 0.25]], e), 0.008, 0.1), 77.2, 86.12, 0.3, GF + 0.45);
    place(F.ceramic('bowl', INK, e, 1.05), 77.32, 86.75, 0, GF + 0.45); place(F.ceramic('mug', CHINA, e), 77.5, 87.22, 2.2, GF + 0.45); place(F.ceramic('mug', CHINA, e), 77.02, 87.3, 0.4, GF + 0.45);
    for (const [px, pz, py, pc] of [[0.03, 0.02, 0.075, '#8f3a22'], [-0.05, 0.03, 0.073, '#9a7a2a'], [0.0, -0.055, 0.073, '#7f2f20'], [0.0, 0.0, 0.118, '#8a6a26']] as const) place([F.paint(F.turned([[0, 0.006, 1], [0.014, 0.001], [0.036, 0.03], [0.026, 0.062], [0.007, 0.058], [0, 0.052, 1]], e), pc)], 77.32 + px, 86.75 + pz, px * 40, GF + 0.45 + py - 0.03);
    place(F.openBook(e, '#5a2a26'), 77.05, 86.55, 1.3, GF + 0.45 + 0.002);
    const cx = 79.69; place(ao('table2', () => F.tableParts({ w: 1.7, d: 0.38, h: 0.76, e, wood: WALNUT, drawers: 3 })), cx, 86.7, Math.PI / 2); solid([cx - 0.19, 85.85, cx + 0.19, 87.55], 0.76); sh.add(cx, GF + 0.004, 86.7, 1.95, 0.66, Math.PI / 2, 0.75);
    const y1 = lamp('gourd', INK, cx, 86.12, GF + 0.76); lamp('gourd', INK, cx, 87.28, GF + 0.76); light('ve.livingConsole', cx + 0.25, y1 + 0.12, 86.7, 5);
    place(ao('bookPile2', () => F.bookPile([[0.17, 0.24, 0.03, '#3f5a43', 0], [0.16, 0.23, 0.026, '#7a5a34', 0.1]], e), 0.008, 0.1), cx, 86.62, 0.1, GF + 0.76); place(F.ceramic('jar', CHINA, e, 0.62), cx, 86.88, 0, GF + 0.76);

    // ---- west of the door: the sideboard, blue-and-white plates above it
    const bx = 75.3, bz = N - 0.05 - 0.23; place(ao('sideboard1', () => F.sideboardParts({ w: 2.1, d: 0.46, h: 0.92, e, wood: WOOD, bays: 3 }), 0.018, 0.2), bx, bz, Math.PI); solid([bx - 1.05, bz - 0.23, bx + 1.05, N], 0.92); sh.add(bx, GF + 0.004, bz, 2.35, 0.8, 0, 0.8);
    const y2 = lamp('jar', CHINA, bx - 0.78, bz, GF + 0.92, 1.1); lamp('jar', CHINA, bx + 0.78, bz, GF + 0.92, 1.1); light('ve.livingSideboard', bx, y2 + 0.05, bz - 0.62, 3.4);
    place(F.ceramic('bottle', INK, e, 1.05), bx - 0.34, bz + 0.02, 0, GF + 0.92); place(F.ceramic('bowl', CHINA, e, 1.2), bx + 0.06, bz - 0.02, 0, GF + 0.92); place(F.ceramic('jar', '#8a4a38', e, 0.7), bx + 0.4, bz + 0.04, 0, GF + 0.92);
    for (const [dx, y, r, k] of [[0, 2.17, 0.19, 0], [-0.44, 2.02, 0.15, 1], [0.44, 2.02, 0.15, 1], [-0.8, 2.2, 0.12, 0], [0.8, 2.2, 0.12, 0]] as const) place(F.plate(r, CHINA, k ? '#8a4a38' : INK, e), bx + dx, N - 0.004, Math.PI, y);

    // ---- the reading corner beside the bookcase, with the photograph on its table
    place(ao('table3', () => F.tableParts({ w: 0.6, d: 0.6, h: 0.62, e, wood: WOOD, drawers: 1 })), 83.9, 92.4, -Math.PI / 2); sh.add(83.9, GF + 0.004, 92.4, 0.86, 0.86, 0, 0.65);
    place(heavy('chair', st.level, '#8a4636'), 84.05, 91.2, -Math.PI / 2 + 0.18 * 0); solid([83.6, 90.76, 84.5, 91.64], 0.9); sh.add(84.05, GF + 0.004, 91.2, 1.24, 1.22, -Math.PI / 2, 0.9);
    place(heavy('stool', st.level, '#8a4636'), 82.95, 91.05, -Math.PI / 2 + 0.2); solid([82.72, 90.76, 83.18, 91.34], 0.38); sh.add(82.95, GF + 0.004, 91.05, 0.8, 0.66, -Math.PI / 2 + 0.2, 0.8);
    place(F.openBook(e, INK), 82.95, 91.05, -Math.PI / 2 + 0.5, GF + 0.385); place(F.ceramic('mug', '#8a4a38', e), 83.78, 92.18, 1, GF + 0.62);

    // a reading chair needs its own light; in C this one stays without a shadow map (a fifth does not fit in the texture units)
    light('ve.livingReading', 83.86, lamp('bottle', INK, 84.07, 92.57, GF + 0.62, 0.92, false) + 0.1, 92.3, 3.6, true);
    rug(c, 83.15, 91.2, GF + 0.004, 2.7, 1.9, 0, '#d8cfc0', 'medallion', true);
    // ---- the long east wall: pressed plants from the garden, lit by the floor lamp
    for (const [i, dz] of [-0.86, -0.43, 0, 0.43, 0.86].entries()) place(F.pressedParts(0.32, 0.42, [0, 1, 2, 1, 0][i], e, WALNUT), E - 0.002, 85.0 + dz, -Math.PI / 2, GF + 1.72);

    // ---- tea by the south window
    const tx = 82.5, tz = 82.0; place(ao('pedestal1', () => F.pedestalParts({ r: 0.43, h: 0.73, e, wood: WALNUT }), 0.014), tx, tz, 0.3); solid([tx - 0.34, tz - 0.34, tx + 0.34, tz + 0.34], 0.73); sh.add(tx, GF + 0.004, tz, 1.15, 1.15, 0, 0.6);
    for (const [x, z, yaw] of [[tx - 0.66, tz + 0.06, Math.PI / 2 + 0.05], [tx + 0.62, tz + 0.18, -Math.PI / 2 - 0.35]] as const) { place(heavy('sideChair', st.level, '#6d7a55'), x, z, yaw); solid([x - 0.23, z - 0.23, x + 0.23, z + 0.23], 0.9); sh.add(x, GF + 0.004, z, 0.68, 0.68, yaw, 0.7); }
    place([...F.ceramic('mug', CHINA, e)], tx - 0.18, tz + 0.12, 1.2, GF + 0.73); place(F.ceramic('mug', CHINA, e), tx + 0.2, tz + 0.1, 4, GF + 0.73); place(F.ceramic('jar', CHINA, e, 0.55), tx + 0.02, tz - 0.14, 0, GF + 0.73);

    // ---- the shades glow with the switch
    const all: number[] = [], nn: number[] = []; for (const s of shades) { const t = s.toNonIndexed(); all.push(...(t.attributes.position.array as Float32Array)); nn.push(...(t.attributes.normal.array as Float32Array)); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(all, 3)); sg.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); const col = new Float32Array(all.length); for (let i = 0; i < all.length; i += 3) { const p = Math.max(0, Math.min(1, (all[i + 1] - GF - 0.76) / 0.9)); col[i] = col[i + 1] = col[i + 2] = 0.8 + 0.2 * p; } sg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const sm = w.material(new THREE.MeshLambertMaterial({ color: '#e6d8b8', side: THREE.DoubleSide, vertexColors: true })), mesh = new THREE.Mesh(sg, sm); mesh.userData.chunk = c.chunk; mesh.userData.static = true; mesh.userData.noCull = true; w.scene.add(mesh);
    w.onSync(() => { sm.emissive.set(on() ? '#a8702c' : '#000000'); });
    if (CHOICE.lamps) lampLight(w, g, c.chunk, 'B');
  };
}

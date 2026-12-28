// VIS-05E: what stands and hangs in vestibule and hall. Every piece has a use here: boots off, coat up, stick in the crock, post on the table, light on.
// Two things may ask for attention, and they belong to the stair: the crown of candles, built as a stair of its own, and the wood in four seasons that climbs with you.
import * as THREE from 'three';
import { STUDY } from '../core/study';
import type { GameApi, World } from '../interactions/world';
import type { LampModel } from '../world/furniture';
import { artMats, softBox } from '../world/artkit';
import type { Ctx } from '../world/arch';
import { makeFire } from '../world/fire';
import { getKit, planMatrix, v3 } from '../world/kit';
import { HALL, slope } from '../world/hallPlan';
import { GF, UCEIL } from '../world/layout';
import { artFootprint, registerArt } from '../world/openings';
import { surface } from '../world/surfaces';
import * as B from './botany';
import { asFabric, type Fabric } from './fabric';
import * as F from './families';
import { block, fine, lay, look, sconce } from './hall';
import * as P_ from './hallParts';
import * as H from './heerdParts';
import { EIK } from './heerdPlusParts';
import { patch, type Piece } from './sculpt';
import * as V from './veluwe';

const e = 1.4e-3, { wallAt } = P_, E = HALL.e, BRASS = '#a08449';
const T = (g: THREE.BufferGeometry, tone: string, s = 1, d: 0 | 1 | 2 = 0) => F.timber(g, F.shadeOf(tone, s), d);
export const named = (called: string, P: Piece[]) => Object.assign(P, { called });

/** Where stone, posts and furniture meet the floor: one mesh of soft shade, thickest in the corner itself. Drawn over the flags, so nothing in their pattern changes. */
let shadeMat: THREE.MeshBasicMaterial | null = null;
function grounded(c: Ctx) {
  const pos: number[] = [], col: number[] = []; const q = (a: number[], b: number[], u: number[], v: number[]) => { for (const p of [a, b, v, a, v, u]) { pos.push(p[0], p[1], -p[2]); col.push(0.05, 0.045, 0.04, p[3]); } };
  /** a line of points with their way out; `rows`: distance, strength */
  const ring = (P: { x: number; z: number; nx: number; nz: number }[], y: number, rows: [number, number][], closed = false) => { for (let i = 0; i + (closed ? 0 : 1) < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; for (let k = 0; k + 1 < rows.length; k++) { const at = (p: typeof a, r: [number, number]) => [p.x + p.nx * r[0], y, p.z + p.nz * r[0], r[1]]; q(at(a, rows[k]), at(b, rows[k]), at(a, rows[k + 1]), at(b, rows[k + 1])); } } };
  const wrap: [number, number][] = [[-0.05, 0.62], [0.0, 0.5], [0.035, 0.3], [0.09, 0.13], [0.2, 0]];
  // the stone start: round the first step on the floor, and round every step on the one below it
  for (let i = 0; i < 3; i++) { const t = block(i), x0 = HALL.landing.x0 - t.off, z0 = HALL.landing.z0 - t.off, z1 = HALL.landing.z1 + (i < 2 ? t.off : 0), r = t.r, P: { x: number; z: number; nx: number; nz: number }[] = [{ x: E, z: z0, nx: 0, nz: -1 }];
    for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 - k / 10 * Math.PI / 2; P.push({ x: x0 + r + Math.cos(a) * r, z: z0 + r + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a) }); } if (i < 2) { for (let k = 0; k <= 10; k++) { const a = Math.PI - k / 10 * Math.PI / 2; P.push({ x: x0 + r + Math.cos(a) * r, z: z1 - r + Math.sin(a) * r, nx: Math.cos(a), nz: Math.sin(a) }); } P.push({ x: HALL.x0 + 0.02, z: z1, nx: 0, nz: 1 }); } else P.push({ x: x0, z: z1 - 0.12, nx: -1, nz: 0 });
    ring(P, (i ? block(i - 1).y : GF) + 0.0035, fine('steen') ? wrap.map(([d, k]) => [d * (i ? 1.05 : 1.25), Math.min(0.75, k * 1.2)]) : i ? wrap.map(([d, k]) => [d * 0.75, k * 0.75]) : wrap); }
  const box = (x: number, z: number, w: number, d: number, k: number, far = 0.12) => { const P: { x: number; z: number; nx: number; nz: number }[] = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let j = 0; j <= 3; j++) { const a = (a0 + j / 3) * Math.PI / 2; P.push({ x: x + sx * w / 2, z: z + sz * d / 2, nx: Math.cos(a), nz: Math.sin(a) }); } const y = GF + 0.0035; ring(P, y, [[0, k], [far * 0.35, k * 0.42], [far, 0]], true); const m = P.map((p) => [p.x, y, p.z, k]); for (let i = 1; i + 1 < m.length; i++) for (const p of [m[0], m[i], m[i + 1]]) { pos.push(p[0], p[1], -p[2]); col.push(0.05, 0.045, 0.04, p[3]); } };
  const disc = (x: number, z: number, r: number, k: number) => box(x, z, r * 1.1, r * 1.1, k, r * 0.9);
  for (const [x, z, w, d] of GROUNDED.posts) box(x, z, w, d, 0.5); for (const [x, z, r] of GROUNDED.pots) disc(x, z, r, 0.45); for (const [x, z, w, d] of GROUNDED.low) box(x, z, w, d, 0.24, 0.3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  shadeMat ??= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  return g;
}
/** plan places: oak posts, pots, furniture with room under it */
const GROUNDED = { posts: [[86.88, 95.56, 0.17, 0.17], [93.03, 95.56, 0.17, 0.17]], pots: [[91.75, 97.2, 0.17], [94.56, 83.25, 0.12], [94.32, 81.1, 0.19], [87.17, 79.86, 0.14]], low: [[E - 0.245, 88.2, 0.36, 1.28], [85.32, 82.0, 0.36, 1.5]] } as const;
export function furnish(w: World, _g: GameApi, c: Ctx) {
  sconce(c, w, 85.08, 2.2, 83.2, Math.PI / 2, 1.8, 5); sconce(c, w, E, 2.25, 88.2, -Math.PI / 2, 2.0, 6); sconce(c, w, 85.08, 2.2, 95.6, Math.PI / 2, 2.4, 6);
  porch(c); entry(c); carpets(c); wallTable(c); seasons(c);
  { const g = grounded(c), m = new THREE.Mesh(g, shadeMat!); m.renderOrder = 0.5; m.userData.region = c.chunk; m.userData.contactShadows = true; m.name = 'hallGround'; w.scene.add(m); }
  pot(c, 91.75, 97.2, 0.34, 0.2, '#6f7a5f', B.aspidistra(1.0, 4), 0.3);
}

// ------------------------------------------------------------------------------------------------ carpets
/** A flat strip of cloth, coordinates in metres of its own: x across, z along; the border pattern repeats along it. */
function flat(w: number, l: number, kind: Fabric, y = 0, along = 0): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]], pos: number[] = [], uv: number[] = [], nor: number[] = [], mid = kind === 'rand' ? 0.125 : 0;
  for (const [a, b] of q) { pos.push(a * w / 2, y, -b * l / 2); nor.push(0, 1, 0); uv.push(mid + a * w / 2 + (kind === 'rand' ? 0 : w / 2), along + (b + 1) * l / 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return asFabric(g, kind, true);
}
const wool = (g: THREE.BufferGeometry, color: THREE.ColorRepresentation): Piece => ({ mat: artMats().upholstery, color, g });
/** Hall rug: heavy wool, a woven border of fern and heather between two plain bands, bound at the edge. */
export function rugParts(w: number, l: number, field: string, band: string): Piece[] {
  const P: Piece[] = [], b = 0.15, o = 0.2, y = 0.011, ring = (d: number, k: (x: number, z: number, wd: number, ln: number, yaw: number) => void, t: number) => { for (const s of [-1, 1]) { k(s * (w / 2 - d - t / 2), 0, t, l - 2 * d - (0), s > 0 ? 0 : Math.PI); k(0, s * (l / 2 - d - t / 2), t, w - 2 * d - 2 * t, s > 0 ? -Math.PI / 2 : Math.PI / 2); } };
  P.push(wool(F.at(flat(w - 2 * (o + b), l - 2 * (o + b), 'wool', y)), field));
  ring(0, (x, z, wd, ln, yaw) => P.push(wool(F.at(flat(wd, ln, 'wool', y), x, 0, z, 0, yaw, 0), F.shadeOf(field, 0.72))), o);
  ring(o, (x, z, wd, ln, yaw) => P.push(wool(F.at(flat(wd, ln, 'rand', y), x, 0, z, 0, yaw, 0), band)), b);
  for (const [x, z, a, l2] of [[-w / 2, 0, 0, l], [w / 2, 0, 0, l], [0, -l / 2, 1, w], [0, l / 2, 1, w]] as const) P.push({ mat: artMats().upholstery, color: F.shadeOf(field, 0.6), g: F.at(softBox(a ? l2 : 0.02, 0.013, a ? 0.02 : l2, 0.005, 1), x, 0.0065, z) });
  return P;
}
function carpets(c: Ctx) {
  const k = look(), [x0, x1, z0, z1] = HALL.rug; lay(c, named('vloerkleed', rugParts(x1 - x0, z1 - z0, k.rug, k.rand)), planMatrix((x0 + x1) / 2, GF + 0.003, (z0 + z1) / 2), c.chunk, 'wool', false);
  // coir at the front door, in a brass rim let into the stone
  lay(c, [wool(flat(1.7, 1.0, 'wool', 0.008), '#8f7a52'), ...[-1, 1].flatMap((s) => [F.brass(F.at(softBox(1.72, 0.01, 0.012, 0.002, 1), 0, 0.005, s * 0.505), BRASS), F.brass(F.at(softBox(0.012, 0.01, 1.0, 0.002, 1), s * 0.855, 0.005, 0), BRASS)])], planMatrix(90, GF + 0.001, 77.95), c.chunk, 'wool', false);
  if (!k.runner) return;
  // the runner: over nose and riser of every oak tread, on brass rods
  const X = (HALL.x0 + E) / 2 + 0.02, W = 0.92, L = HALL.landing.y, R = HALL.rise, D = HALL.going;
  const from = fine('loper') ? -HALL.stone : 0; // VIS-05F, study: down over the stone as well, straight on from the front door
  for (let i = from; i < HALL.oak; i++) { const z = i < 0 ? HALL.landing.z0 - block(i + HALL.stone).off - 0.03 : HALL.z0 + i * D, y = L + R * (i + 1), last = i === HALL.oak - 1, back = last ? -0.12 : i === -1 ? -(HALL.z0 - z) - 0.002 : -D - 0.002, t = 0.007;
    const line: F.Pt[] = [[-0.004 + t, -R + 0.006, 1], [0.0 + t, -0.056, 1], [0.03, -0.047, 1], [0.043, -0.036], [0.0455, -0.018], [0.041, -0.002], [0.026, t, 1], [back, t, 1]];
    for (const [x, wd, col] of [[0, W - 0.15, F.shadeOf(k.rug, 0.98)], [-W / 2 + 0.05, 0.05, k.rand], [W / 2 - 0.05, 0.05, k.rand], [-W / 2 + 0.0125, 0.025, F.shadeOf(k.rug, 0.7)], [W / 2 - 0.0125, 0.025, F.shadeOf(k.rug, 0.7)]] as const) { const g = F.run(line, wd, 1.2e-3).toNonIndexed(); lay(c, named('loper', [wool(asFabric(V.shade(g, (_x, yy, zz) => (yy < -0.05 ? 0.78 : zz > D * 0.8 ? 0.78 : 1)), 'wool'), col)]), wallAt(X - x, y, z, 's'), c.chunk, 'wool', false); }
    if (i > from) lay(c, [F.brass(F.at(new THREE.CylinderGeometry(0.0055, 0.0055, W + 0.07, 6).rotateZ(Math.PI / 2), 0, -R + 0.017, -0.01), BRASS), ...[-1, 1].map((s) => F.brass(F.at(new THREE.SphereGeometry(0.011, 7, 5), s * (W / 2 + 0.04), -R + 0.017, -0.01), BRASS))], wallAt(X, y, z, 's'), c.chunk, 'wool', false); }
}

// ------------------------------------------------------------------------------------------------ vestibule
/** A coat on a peg: hangs from one point, shoulders fallen, folds that open downwards, one sleeve in front. */
export function coat(len: number, col: string, seed: number): Piece[] {
  const r = V.rng(seed), ph = r() * 6, ph2 = r() * 6, body = patch((u, v, o) => { const a = Math.PI * 2 * u, d = Math.min(1, v / 0.2), half = 0.06 + 0.15 * Math.pow(d, 0.7) + 0.045 * v, fold = 0.018 * v * (Math.sin(a * 5 + ph) + 0.6 * Math.sin(a * 8 + ph2)), deep = 0.045 + 0.05 * d + fold; o.set(Math.cos(a) * (half + fold * 0.5), -0.02 - v * len - 0.05 * d * Math.abs(Math.cos(a)) * (v < 0.3 ? 1 : 0.6), -0.09 - Math.sin(a) * deep); }, 40, 16, { closeU: true });
  const sleeve = (s: number) => patch((u, v, o) => { const a = Math.PI * 2 * u, d = Math.min(1, v / 0.22), R = (0.05 - 0.01 * v) * Math.sqrt(Math.min(1, v * 9 + 0.02)) + 0.004 * Math.sin(v * 14 + a * 2 + ph) * d; o.set(s * (0.1 + 0.095 * Math.pow(d, 0.6) + 0.02 * v) + Math.cos(a) * R, -0.075 - v * 0.62 + Math.cos(a) * s * -0.02 * (1 - d), -0.11 - 0.02 * v - Math.sin(a) * R * 1.1); }, 12, 16, { closeU: true });
  const cl = (g: THREE.BufferGeometry, k: number) => F.cloth(V.shade(g, (_x, y, z) => (0.8 + 0.2 * Math.min(1, (0.2 - z) * 3)) * (y < -len + 0.02 ? 0.85 : 1)), F.shadeOf(col, k)); return [cl(body, 1), cl(sleeve(-1), 0.94), cl(sleeve(1), 1.04), F.cloth(F.at(new THREE.TorusGeometry(0.06, 0.017, 6, 16).rotateX(Math.PI / 2.3), 0, -0.05, -0.085), F.shadeOf(col, 0.8))];
}
function pot(c: Ctx, x: number, z: number, h: number, r: number, col: string, plant: Piece[], at: number, yaw = 0) { lay(c, named('pot', [...B.crock(h, r, col), B.soil(r * 0.88, h - 0.055, 5)]), planMatrix(x, GF, z)); lay(c, named('plant', plant), planMatrix(x, GF + at, z, yaw)); c.col.addBox(x - r, x + r, z - r, z + r, GF, GF + 0.8); }
/** The pots that stood in hall and gallery already: the same places, plants of VIS-04A that live with little light. The entrance has its own (entry). */
export function hallPlant(c: Ctx, x: number, z: number, y: number): boolean {
  if (x < 85 || x > 95 || z < 77 || z > 104 || y < GF - 0.1) return false; if (z < 84 && y < 2) return true;
  const up = y > 2, f = up ? 3.35 : GF, k = Math.round(x * 3 + z) % 3, at = (P: Piece[], h: number) => lay(c, P, planMatrix(x, f + h, z, x + z));
  if (!up) { at(named('pot', [...B.crock(0.3, 0.19, '#6f7a5f'), B.soil(0.167, 0.245, 5)]), 0); at(named('plant', B.aspidistra(0.98, 6)), 0.253); }
  else if (k) { at(named('pot', [...B.crock(0.27, 0.17, '#8f8a76'), B.soil(0.15, 0.215, 7)]), 0); at(named('plant', B.fern(0.9, 20 + k)), 0.225); }
  else { at(named('pot', [...B.crock(0.34, 0.21, '#5f6d70'), B.soil(0.185, 0.285, 9)]), 0); at(named('plant', B.linden(0.98, 14)), 0.295); }
  return true;
}
/** The lantern over the way in: the same tin one that stands under the wall table, hung on a rod, above every head and every door that swings here. */
export function porch(c: Ctx, px = 90, pz = 81.2) {
  const y = 2.42, k = 1.4, m = planMatrix(px, y, pz), P = H.lantern().slice(1).map((q) => ({ ...q, g: q.g.scale(k, k, k) })); // without its solid foot: from below that was a black plate over your head
  for (const s of [-1, 1]) { P.push(F.brass(F.at(new THREE.BoxGeometry(0.2, 0.02, 0.022), 0, 0.012, s * 0.089), BRASS), F.brass(F.at(new THREE.BoxGeometry(0.022, 0.02, 0.156), s * 0.089, 0.012, 0), BRASS)); } P.push(F.brass(F.at(new THREE.BoxGeometry(0.156, 0.012, 0.016), 0, 0.012, 0), BRASS), F.brass(F.at(F.turned([[0, 0, 1], [0.03, 0.004], [0.044, 0.018], [0.04, 0.02, 1], [0, 0.02, 1]], e), 0, 0.014, 0), BRASS));
  P.push(F.brass(F.at(new THREE.CylinderGeometry(0.006, 0.006, 3.116 - y - 0.55, 6), 0, (3.116 - y + 0.55) / 2, 0), BRASS), F.brass(F.at(F.turned([[0, 0, 1], [0.012, 0, 1], [0.05, 0.02], [0.055, 0.03, 1], [0, 0.03, 1]], e), 0, 3.116 - y - 0.03, 0), BRASS)); lay(c, named('hanglantaarn', P), m);
  const g = new THREE.CylinderGeometry(0.03, 0.03, 0.13, 10); g.translate(0, 0.1, 0); c.b.add(getKit().M.glow, g, m, '#f2c884', c.chunk, false, 0); g.dispose();
}
/** VIS-05F: a wool blanket folded in three, for whoever waits here for the others; the layers show at the front. x along the bench. */
function plaid(): Piece[] {
  const n = 3, t = 0.03, d = 0.32, line: F.Pt[] = [[-d / 2, 0, 1]]; for (let k = 0; k < n; k++) { const y = k * t, out = d / 2 - 0.006 * k; line.push([out - 0.013, y + 0.0015, 1], [out - 0.003, y + 0.006], [out, y + t / 2], [out - 0.003, y + t - 0.006], [out - 0.013, y + t - 0.0015, 1]); } line.push([-d / 2, n * t - 0.004, 1]);
  const run = (w: number, x: number, col: string, up = 0) => { const g = F.run(line.map(([a, b, h]) => [a + up, b + (b > 0.02 ? up : 0), h] as F.Pt), w, 1e-3).toNonIndexed(); V.shade(g, (_x, y, z) => (z > d / 2 - 0.02 ? 0.72 + 0.28 * Math.abs(Math.sin(y / t * Math.PI)) : 1)); return wool(asFabric(F.at(g, x, 0, 0), 'blanket'), col); };
  return [run(0.52, 0, '#8d8a76'), run(0.03, -0.17, '#6b4a48', 0.0008), run(0.012, -0.135, '#6b4a48', 0.0008), run(0.03, 0.17, '#6b4a48', 0.0008), run(0.012, 0.135, '#6b4a48', 0.0008)];
}
/** VIS-05F: a rolled umbrella, point down; stands in the gap between the sticks and leans no further than the neck of the crock allows (68 mm). */
function umbrella(): Piece[] {
  const h = 0.88, cloth = patch((u, v, o) => { const a = u * Math.PI * 2, r = (0.007 + 0.021 * Math.pow(Math.sin(Math.min(1, v * 1.08) * Math.PI * 0.62), 0.8)) * (1 + 0.16 * Math.sin(a * 8 + v * 5)); o.set(Math.cos(a) * r, 0.09 + v * 0.55, Math.sin(a) * r); }, 40, 10);
  const hook = new THREE.CatmullRomCurve3([[0, h - 0.13], [0, h - 0.05], [0.012, h - 0.008], [0.045, h + 0.008], [0.076, h - 0.012], [0.082, h - 0.045]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  return [wool(asFabric(cloth, 'linen'), '#2f3b36'), F.brass(F.turned([[0, 0, 1], [0.003, 0, 1], [0.005, 0.03], [0.006, 0.1, 1], [0, 0.1, 1]], 2e-3), BRASS), F.brass(F.at(new THREE.CylinderGeometry(0.0045, 0.0045, 0.16, 6), 0, 0.7, 0), '#6d6f70'), F.brass(F.at(new THREE.CylinderGeometry(0.0115, 0.0115, 0.018, 10), 0, h - 0.13, 0), BRASS), T(new THREE.TubeGeometry(hook, 14, 0.0095, 8), '#7a5230', 1, 1)];
}
function entry(c: Ctx) {
  const x = 85.08, z = 82.0, wood = EIK.piece;
  lay(c, named('bank', H.bench(1.5, 0.36, 0.45, wood)), planMatrix(x + 0.24, GF, z, Math.PI / 2)); c.col.addBox(x, x + 0.44, z - 0.77, z + 0.77, GF, GF + 0.46);
  for (const [dz, yaw, col, dx] of [[-0.3, 0.12, '#5a4632', 0.27], [0.22, -0.18, '#3f4438', 0.3]] as const) for (const s of [-1, 1] as const) { const used = fine('gebruik') && dz > 0, m = planMatrix(x + dx, GF + 0.002, z + (used ? 0.08 : dz) + s * 0.062, -Math.PI / 2 + yaw); if (used && s > 0) m.copy(planMatrix(x + 0.31, GF + 0.052, z + 0.18, -Math.PI / 2 - 0.05)).multiply(new THREE.Matrix4().makeRotationZ(-1.5)); /* the one that fell over when it was pulled off */ lay(c, named('laars', V.boot(s, e, col)), m); }
  if (fine('gebruik')) { lay(c, named('plaid', plaid()), planMatrix(x + 0.235, GF + 0.452, z - 0.46, Math.PI / 2 + 0.09)); }
  // oak board with brass pegs, a hat, a scarf, two coats
  lay(c, named('kapstok', [T(F.run([[0, 0, 1], [0.02, 0, 1], [0.026, 0.008], [0.026, 0.1], [0.02, 0.108, 1], [0, 0.108, 1]], 1.56, e), wood)]), wallAt(x, GF + 1.66, z, 'e'));
  const peg = [-0.62, -0.28, 0.06, 0.38, 0.66]; for (const p of peg) lay(c, named('kapstok', [P_.stud(0.085, 0.0075)]), wallAt(x + 0.02, GF + 1.71, z + p, 'e'));
  const hang = (i: number, P: Piece[], out = 0.02) => lay(c, P, wallAt(x + out, GF + 1.715, z + peg[i], 'e')); hang(0, named('jas', coat(0.98, '#5d6250', 3)), 0.066); hang(2, named('jas', coat(0.86, '#59636b', 8)), 0.066); hang(3, named('sjaal', H.scarf(0.62, '#8a5a40')), 0.045); hang(4, named('hoed', H.hatOnHook()), 0.03);
  // sticks for the wood in a crock, and what stays green with little light
  const sx = 94.56, sz = 83.25; lay(c, named('kruik', H.jar(0.46, 0.135, '#8f8a7c')), planMatrix(sx, GF, sz)); for (const [a, t, h, col] of [[0.4, 0.13, 0.94, '#7a5c3c'], [2.3, 0.16, 0.9, '#5c4632'], [4.3, 0.12, 0.98, '#8b6a45']] as const) { const g = F.turned([[0, 0, 1], [0.009, 0, 1], [0.011, 0.02], [0.0115, h * 0.6], [0.013, h - 0.05], [0.021, h - 0.02], [0.019, h + 0.006], [0, h + 0.014, 1]], 2e-3); lay(c, named('stok', [T(F.at(g, Math.cos(a) * 0.02, 0.015, Math.sin(a) * 0.02, Math.sin(a) * t, 0, -Math.cos(a) * t), col, 1, 1)]), planMatrix(sx, GF, sz)); }
  if (fine('gebruik')) lay(c, named('paraplu', umbrella()), planMatrix(sx, GF + 0.015, sz).multiply(new THREE.Matrix4().makeRotationZ(-0.062)).multiply(new THREE.Matrix4().makeRotationX(-0.062)));
  c.col.addBox(sx - 0.15, sx + 0.15, sz - 0.15, sz + 0.15, GF, GF + 0.6);
  pot(c, 94.32, 81.1, 0.38, 0.23, '#5f6d70', B.linden(1.12, 9), 0.33, 2.2); pot(c, 87.17, 79.86, 0.27, 0.17, '#8f8a76', B.fern(0.92, 21), 0.235);
}

// ------------------------------------------------------------------------------------------------ the free wall before the stair
function wallTable(c: Ctx) {
  const z = 88.2, h = 0.79, d = 0.36, x = E - 0.065 - d / 2, top = GF + h, at = (P: Piece[], dz: number, dx = 0, yaw = 0, y = top) => lay(c, P, planMatrix(x + dx, y, z + dz, yaw));
  lay(c, named('wandtafel', F.tableParts({ w: 1.28, d, h, e, wood: EIK.piece, drawers: 2, shelf: true })), planMatrix(x, GF, z, -Math.PI / 2)); c.col.addBox(x - d / 2, E, z - 0.65, z + 0.65, GF, top);
  at(named('kruik', H.jar(0.27, 0.105, '#9aa09a')), 0.4, 0.02); at(named('takken', B.heather(12, 0.36, 8, 0.045)), 0.4, 0.02, 0, top + 0.25);
  at(named('schaal', [F.brass(F.turned([[0, 0.004, 1], [0.05, 0.004, 1], [0.052, 0, 1], [0.062, 0.002], [0.1, 0.018], [0.118, 0.034], [0.114, 0.036], [0.095, 0.022], [0.05, 0.009], [0, 0.008, 1]], 1.2e-3), BRASS)]), -0.05, -0.03);
  at(named('boeken', F.bookPile([[0.24, 0.17, 0.03, '#5b666c', 0.1], [0.21, 0.15, 0.024, '#7a4a3c', -0.14]], e)), -0.43, 0.02, Math.PI / 2);
  at(named('lantaarn', H.lantern()), -0.2, 0.0, 0.5, GF + 0.114);
}

// ------------------------------------------------------------------------------------------------ the wood in four seasons
let art: THREE.MeshLambertMaterial | null = null;
const artTex = () => { if (!art) { const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; art = surface(new THREE.MeshLambertMaterial({ map: t }), 'paint') as THREE.MeshLambertMaterial; } return art; };
/** FLW-D2-038, cut at its own dividers; fetched before the house is built. */
export async function loadSeasons() { const m = artTex(), t = m.map!; if (t.image) return; const r = await fetch(new URL('./hal-seizoenen.webp', import.meta.url).href); if (!r.ok) return; t.image = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', colorSpaceConversion: 'none' }); t.flipY = false; t.needsUpdate = true; }
/** One panel per season; spring hangs lowest, winter where the stair ends. Same distance to the hand rail each time. */
export const SEASONS = { h: 1.56, w: 1.56 * 320 / 976, up: 1.99, z: [91.63, 92.69, 93.75, 94.81] } as const;
function seasons(c: Ctx) {
  const { h, w, up, z } = SEASONS; z.forEach((at, i) => { const y = slope(at) + up, yaw = -Math.PI / 2; registerArt(artFootprint(`painting@${E.toFixed(2)},${at.toFixed(2)}`, E, y, at, yaw, w + 0.08, h + 0.08));
    const g = new THREE.PlaneGeometry(w, h).rotateY(Math.PI), U = g.attributes.uv; for (let k = 0; k < U.count; k++) U.setX(k, (i + 0.004 + U.getX(k) * 0.992) / 4); c.b.add(artTex(), F.at(g, 0, 0, -0.03), wallAt(E, y, at, 'w'), new THREE.Color(1.7, 1.7, 1.75), c.chunk, false, 0); g.dispose();
    lay(c, named('lijst', F.framed([[0.0, 0.026, 1], [-0.004, 0.04, 1], [-0.012, 0.045], [-0.022, 0.044, 1], [-0.026, 0.036], [-0.03, 0.034, 1], [-0.032, 0, 1]].map(([a, b, q]) => (q ? [b, a, 1] : [b, a]) as F.Pt).reverse(), w, h, 1e-3).map((q) => T(q, EIK.frame, 0.8))), wallAt(E, y, at, 'w')); });
}

// ------------------------------------------------------------------------------------------------ the crown
export const CROWN = { x: 90, z: 90, n: 12, /** degrees from one arm to the next */ step: 50, r: [1.02, 0.52] as const, y: [4.18, 5.16] as const, top: UCEIL - 0.255 } as const;
/** VIS-05F ('kroon'): hung 30 cm lower, so that its first turn shows through the glass over the passage, with candles as thick as a thumb. Still 3.4 m clear. */
export const crownAt = () => { const low = fine('kroon') ? 0.3 : 0; return { low, heart: 4.72 - low, wax: low ? 1.35 : 1, flame: low ? 1.3 : 1.05 }; };
const arm = (i: number) => { const t = i / (CROWN.n - 1), a = (200 + i * CROWN.step) * Math.PI / 180; return { a, r: CROWN.r[0] + (CROWN.r[1] - CROWN.r[0]) * t, y: CROWN.y[0] - crownAt().low + (CROWN.y[1] - CROWN.y[0]) * t }; };
/** Twelve candles on twelve arms that climb round a post, held by one band of bent oak: the stair once more, in the air. Stands in the hall's batch; only the flames are apart. */
export function crown(w: World, c: Ctx): LampModel {
  const m = planMatrix(CROWN.x, 0, CROWN.z), P: Piece[] = [], low = crownAt().low, wax = crownAt().wax, y0 = CROWN.y[0] - low - 0.5;
  P.push(F.brass(F.turned([[0, y0 - 0.1, 1], [0.012, y0 - 0.095], [0.03, y0 - 0.06], [0.02, y0 - 0.02, 1], [0.034, y0, 1], [0.045, y0 + 0.05], [0.026, y0 + 0.14], [0.017, y0 + 0.2, 1], [0.024, y0 + 0.21], [0.017, y0 + 0.22, 1], [0.015, 4.72 - low, 1], [0.025, 4.735 - low], [0.015, 4.75 - low, 1], [0.014, 5.2 - low, 1], [0.03, 5.22 - low], [0.02, 5.28 - low, 1], [0.009, 5.3 - low, 1], [0.009, CROWN.top - 0.05, 1], [0.05, CROWN.top - 0.03, 1], [0.06, CROWN.top, 1]], 1.6e-3), BRASS));
  for (let i = 0; i < CROWN.n; i++) { const q = arm(i), ca = Math.cos(q.a), sa = Math.sin(q.a), at = (r: number, y: number) => new THREE.Vector3(ca * r, y, -sa * r), y1 = y0 + 0.12 + (5.1 - low - y0 - 0.12) * (i / CROWN.n);
    P.push(F.brass(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at(0.012, y1), at(q.r * 0.3, y1 - 0.06), at(q.r * 0.7, q.y - 0.12), at(q.r * 0.95, q.y - 0.07), at(q.r, q.y)]), 12, 0.0075, 6), BRASS));
    const cup = (g: THREE.BufferGeometry, y: number) => F.at(g, ca * q.r, q.y + y, -sa * q.r);
    P.push(F.brass(cup(F.turned([[0, -0.012, 1], [0.014, -0.008], [0.016, 0, 1], [0.05, 0.006], [0.056, 0.016, 1], [0.052, 0.017, 1], [0.018, 0.009, 1], [0.016, 0.03], [0.019, 0.044, 1], [0, 0.044, 1]], 1.6e-3), 0), BRASS), F.paint(cup(F.turned([[0.0125 * wax, 0.03, 1], [0.012 * wax, 0.15], [0.009 * wax, 0.156], [0, 0.152, 1]], 2.5e-3), 0), '#eee4c8')); }
  lay(c, named('kroon', P), m); band(c, m);
  const wicks = Array.from({ length: CROWN.n }, (_, i) => { const q = arm(i); return [Math.cos(q.a) * q.r, q.y + 0.155 - 4.6 + low, Math.sin(q.a) * q.r] as [number, number, number]; });
  const obj = new THREE.Group(); obj.position.copy(v3(CROWN.x, 4.6 - low, CROWN.z)); w.scene.add(obj); // the flames go with distance, as those of the old chandelier did
  const flames = makeFire(w, { kind: 'candles', x: CROWN.x, y: 4.6 - low, z: CROWN.z, wicks, s: crownAt().flame, owner: { parent: obj } });
  return { obj, glow: [], light: v3(CROWN.x, 4.55 - low, CROWN.z), flames };
}
/** The band: one plank, sawn straight, bent in steam. Its grain is laid on while it is straight. */
function band(c: Ctx, m: THREE.Matrix4) {
  const from = -0.35, to = CROWN.n - 1 + 0.35, N = 88, L = 8.2, sec: [number, number][] = [[-0.011, -0.04], [0.011, -0.04], [0.014, -0.036], [0.014, 0.036], [0.011, 0.04], [-0.011, 0.04], [-0.014, 0.036], [-0.014, -0.036]], pos: number[] = [], ix: number[] = [];
  for (let i = 0; i <= N; i++) for (const [d, h] of sec) pos.push((i / N - 0.5) * L, h, d); for (let i = 0; i < N; i++) for (let k = 0; k < 8; k++) { const a = i * 8 + k, b = i * 8 + (k + 1) % 8; ix.push(a, a + 8, b, b, a + 8, b + 8); } for (let k = 1; k < 7; k++) { ix.push(0, k, k + 1); const o = N * 8; ix.push(o, o + k + 1, o + k); }
  const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g0.setIndex(ix); const g = g0.toNonIndexed(); g.computeVertexNormals(); const piece = F.timber(g, F.shadeOf(look().tread, fine('kroon') ? 1.12 : 1), 0); piece.g.userData.hue = 0.78;
  const q = STUDY.part?.(piece.mat, piece.g, new THREE.Matrix4(), piece.color) ?? { mat: piece.mat, geo: piece.g, color: new THREE.Color(piece.color) }, A = q.geo.attributes.position; // cut from its board here, then bent
  for (let i = 0; i < A.count; i++) { const t = from + (A.getX(i) / L + 0.5) * (to - from), s = arm(t), taper = 1 - 0.55 * Math.max(0, (t + 0.35 - 0) < 0.5 ? 1 - (t + 0.35) / 0.5 : t > to - 0.5 ? 1 - (to - t) / 0.5 : 0), r = s.r + 0.012 + A.getZ(i); A.setXYZ(i, Math.cos(s.a) * r, s.y - 0.07 + A.getY(i) * taper, -Math.sin(s.a) * r); }
  A.needsUpdate = true; q.geo.computeVertexNormals(); c.b.add(q.mat, q.geo, m, q.color, c.chunk, true, 0);
}


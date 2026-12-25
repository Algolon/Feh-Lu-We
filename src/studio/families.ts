// VIS-02D: asset families. One rule for density: `e` is the largest distance, in metres, that the mesh may lie from the
// true shape. Every round, profile and fold asks for exactly the segments that rule needs, so the same description gives
// the runtime piece (e ≈ 1.2 mm) and the quality ceiling (e ≈ 0.15 mm). Local space as assets.ts: front = −z, origin on the floor.
import * as THREE from 'three';
import { artMats, softBox, projectUV } from '../world/artkit';
import { getKit, type PartLod } from '../world/kit';
import { patch, stuffedCushion, faceOut, type Piece } from './sculpt';

const V = THREE.Vector3, sst = THREE.MathUtils.smoothstep;
export type Col = THREE.ColorRepresentation;
export const at = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(1, 1, 1)), l = g.userData.lod as PartLod | undefined;
  g.applyMatrix4(m); if (l) g.userData = { ...g.userData, lod: { from: l.from, levels: l.levels.map((k) => { const c = k.clone(); c.applyMatrix4(m); return c; }) } }; return g; };
/** Segments of a full circle of radius r within error e. */
export const round = (r: number, e: number, min = 6, max = 64) => Math.min(max, Math.max(min, Math.ceil(Math.PI / Math.acos(Math.max(0, 1 - e / Math.max(r, e * 1.01))))));
export const timber = (g: THREE.BufferGeometry, color: Col, grain: 0 | 1 | 2 = 1): Piece => { g.userData.grain = grain; return { mat: artMats().timber, color, g: projectUV(g, 1, grain === 1 ? 'y' : grain === 2 ? 'z' : 'x') }; };
export const brass = (g: THREE.BufferGeometry, color: Col = '#c9a14e'): Piece => ({ mat: artMats().brass, color, g });
export const paint = (g: THREE.BufferGeometry, color: Col): Piece => ({ mat: getKit().M.paint, color, g });
export const GLAZE: { mat: (() => THREE.Material) | null } = { mat: null };
export const glazed = (g: THREE.BufferGeometry, color: Col): Piece => ({ mat: GLAZE.mat?.() ?? getKit().M.paint, color, g });
export const cloth = (g: THREE.BufferGeometry, color: Col): Piece => ({ mat: artMats().upholstery, color, g: projectUV(g, 0.25) });

// ---------------------------------------------------------------------------------------------- profiles
/** [out, up] or [out, up, 1] where the profile has a sharp edge. Between edges the line is a smooth curve. */
export type Pt = [number, number] | [number, number, 1];
interface PV { p: [number, number]; n: [number, number] }
/** The fewest points that keep the curve within e; normals come from the dense curve, two per sharp edge. */
export function profile(pts: Pt[], e: number): PV[] {
  const out: PV[] = []; let i0 = 0;
  for (let i = 1; i < pts.length; i++) if (pts[i][2] || i === pts.length - 1) {
    const run = pts.slice(i0, i + 1), n = run.length === 2 ? 1 : (run.length - 1) * 14, c = new THREE.CatmullRomCurve3(run.map(([x, y]) => new V(x, y, 0)), false, 'centripetal');
    const d = Array.from({ length: n + 1 }, (_, k) => c.getPoint(k / n)), keep = new Set([0, n]);
    const split = (a: number, b: number) => { let m = 0, w = -1; const dx = d[b].x - d[a].x, dy = d[b].y - d[a].y, l = Math.hypot(dx, dy) || 1e-9; for (let k = a + 1; k < b; k++) { const h = Math.abs((d[k].x - d[a].x) * dy - (d[k].y - d[a].y) * dx) / l; if (h > m) { m = h; w = k; } } if (m > e && w > 0) { keep.add(w); split(a, w); split(w, b); } };
    split(0, n);
    for (const k of [...keep].sort((a, b) => a - b)) { const a = d[Math.max(0, k - 1)], b = d[Math.min(n, k + 1)], l = Math.hypot(b.x - a.x, b.y - a.y) || 1; out.push({ p: [d[k].x, d[k].y], n: [(b.y - a.y) / l, -(b.x - a.x) / l] }); }
    i0 = i;
  }
  return out;
}
export const mesh = (pos: number[], nor: number[], ix: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix); return g; };
/** Family TURNED: legs, balusters, lamp bases, vases, bowls, knobs, plates. Profile from the bottom up; `wave` pleats it (lamp shades, flutes). */
export function turned(pts: Pt[], e: number, wave?: { n: number; k: (y: number) => number }): THREE.BufferGeometry {
  const P = profile(pts, e), S = wave ? wave.n * 4 : round(Math.max(...pts.map((p) => p[0])), e), pos: number[] = [], nor: number[] = [], ix: number[] = [];
  for (const { p, n } of P) for (let j = 0; j <= S; j++) { const a = (j / S) * Math.PI * 2, r = p[0] * (wave ? 1 + wave.k(p[1]) * Math.cos(a * wave.n) : 1), t = wave ? wave.k(p[1]) * wave.n * Math.sin(a * wave.n) : 0, c = Math.cos(a), s = Math.sin(a); pos.push(r * c, p[1], r * s); const l = Math.hypot(1, t); nor.push((n[0] * (c - t * s)) / l, n[1], (n[0] * (s + t * c)) / l); }
  for (let i = 0; i + 1 < P.length; i++) { if (P[i].p[0] === P[i + 1].p[0] && P[i].p[1] === P[i + 1].p[1]) continue; for (let j = 0; j < S; j++) { const a = i * (S + 1) + j, b = a + S + 1; if (P[i + 1].p[0] > 1e-6) ix.push(a, b, b + 1); if (P[i].p[0] > 1e-6) ix.push(a, b + 1, a + 1); } }
  return mesh(pos, nor, ix);
}
/** Family PROFILE: skirting, dado cap, cornice, frame, table edge. Extruded along x, facing −z ([out, up]); mitre angles cut its ends. */
export function run(pts: Pt[], len: number, e: number, mitre = 0): THREE.BufferGeometry {
  const P = profile(pts, e), pos: number[] = [], nor: number[] = [], ix: number[] = [];
  for (const { p, n } of P) for (const s of [-1, 1]) { pos.push(s * (len / 2 + p[0] * mitre), p[1], -p[0]); nor.push(0, n[1], -n[0]); }
  for (let i = 0; i + 1 < P.length; i++) { if (P[i].p[0] === P[i + 1].p[0] && P[i].p[1] === P[i + 1].p[1]) continue; const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  return mesh(pos, nor, ix);
}
/** The same profile round a rectangle w × h in the xy plane (picture frames, panel mouldings). out = toward the viewer, up = inward. */
export function framed(pts: Pt[], w: number, h: number, e: number): THREE.BufferGeometry[] {
  return [[w, h, 0], [h, w, 1], [w, h, 2], [h, w, 3]].map(([l, o, k]) => { const P = profile(pts, e), pos: number[] = [], nor: number[] = [], ix: number[] = [];
    for (const { p, n } of P) for (const s of [-1, 1]) { pos.push(s * (l / 2 - p[1]), -o / 2 + p[1], -p[0]); nor.push(0, n[1], -n[0]); }
    for (let i = 0; i + 1 < P.length; i++) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    return at(mesh(pos, nor, ix), 0, 0, 0, 0, 0, k * Math.PI / 2); });
}
export const quad = (x0: number, y0: number, x1: number, y1: number, z: number) => mesh([x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z], [0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1], [0, 2, 1, 0, 3, 2]);
/** Several surfaces of one piece of wood (or one coat of paint), each with its own baked shade. */
export function joined(list: [THREE.BufferGeometry, number][]) {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], ix: number[] = [];
  for (const [g, k] of list) { const b = pos.length / 3, P = g.attributes.position; pos.push(...(P.array as Float32Array)); nor.push(...(g.attributes.normal.array as Float32Array)); for (let i = 0; i < P.count; i++) col.push(k, k, k); for (const i of g.index!.array) ix.push(b + i); }
  const g = mesh(pos, nor, ix); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.userData.keepColor = true; return g;
}
/** Family PANEL: a raised field in a frame, made as a joiner does: rails, stiles and one board for the field. Wall panelling, doors and drawer fronts. */
export function panel(w: number, h: number, e: number, make: (g: THREE.BufferGeometry, grain: 0 | 1) => Piece, o: { stile?: number; depth?: number; raise?: number; field?: 0 | 1 } = {}): Piece[] {
  const st = o.stile ?? 0.07, dp = o.depth ?? 0.014, fine = e < 5e-4, iw = w - 2 * st, ih = h - 2 * st, m = Math.min(0.022, st * 0.45), fr = o.raise ?? 0.045, u = 0.0015; // the frame runs on a little behind the moulding, so no pixel can fall between the two
  // the moulding steps down into the panel, the field rises again: both catch light, the bottom keeps a baked shadow
  const step: Pt[] = fine ? [[0, 0, 1], [0.004, 0.003], [0.004, 0.006], [0.001, 0.009, 1], [-dp * 0.3, 0.012], [-dp * 0.8, m * 0.8], [-dp, m, 1]] : [[0, 0, 1], [-dp, m, 1]], mo = framed(step, iw, ih, e);
  const a = iw - 2 * m, b = ih - 2 * m, gap = 0.012, rise: Pt[] = [[-dp, 0, 1], [-dp, gap, 1], [-dp * 0.35, gap + fr, 1], [-dp * 0.1, gap + fr + 0.001, 1]], f = gap + fr + 0.001;
  return [make(joined([[quad(-w / 2, -h / 2, w / 2, -ih / 2 + u, 0), 1], [quad(-w / 2, ih / 2 - u, w / 2, h / 2, 0), 1], [mo[0], 0.86], [mo[2], 0.86]]), 0),
    make(joined([[quad(-w / 2, -ih / 2, -iw / 2 + u, ih / 2, 0), 1], [quad(iw / 2 - u, -ih / 2, w / 2, ih / 2, 0), 1], [mo[1], 0.86], [mo[3], 0.86]]), 1),
    make(joined([...framed(rise, a, b, e).map((g): [THREE.BufferGeometry, number] => [g, 0.93]), [quad(-a / 2 + f, -b / 2 + f, a / 2 - f, b / 2 - f, dp * 0.1), 1.02]]), o.field ?? 1)];
}
export const shadeOf = (c: Col, k: number) => new THREE.Color(c).multiplyScalar(k);

// ---------------------------------------------------------------------------------------------- wood
const LEG = (h: number, r: number): Pt[] => { const s = h - 0.05; return [[0, 0, 1], [r * 0.55, 0, 1], [r * 0.8, 0.012], [r * 0.62, 0.03], [r * 0.5, 0.045], [r * 0.95, 0.06], [r * 0.95, 0.07, 1], [r * 0.7, 0.078, 1], [r * 0.78, s * 0.45], [r, s * 0.74], [r * 0.8, s * 0.86], [r * 0.55, s * 0.9, 1], [r * 1.08, s * 0.93], [r * 0.6, s * 0.965, 1], [r * 0.9, s], [r * 0.9, h, 1]]; };
export const TABLE_EDGE = (t: number): Pt[] => [[-0.03, 0, 1], [0.0, 0, 1], [0.004, t * 0.25], [0.014, t * 0.5], [0.016, t * 0.55, 1], [0.02, t * 0.58, 1], [0.021, t * 0.85], [0.016, t, 1]];
export interface TableOpts { w: number; d: number; h: number; e: number; wood: Col; shelf?: boolean; drawers?: number; r?: number }
/** Coffee table, sofa table, side table: turned legs, an apron, a moulded top. */
export function tableParts(o: TableOpts): Piece[] {
  const { w, d, h, e, wood } = o, P: Piece[] = [], r = o.r ?? 0.026, t = 0.03, ap = Math.min(0.11, h * 0.2), ix = w / 2 - r - 0.03, iz = d / 2 - r - 0.03, fine = e < 5e-4, bx = (x: number, y: number, z: number) => softBox(x, y, z, 0.004, 1);
  const lh = h - t, bh = ap + 0.02; // the leg is turned below the apron and square where the joints are
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { P.push(timber(at(turned(LEG(lh - bh, r), e), sx * ix, 0, sz * iz), wood)); P.push(timber(at(bx(r * 2, bh, r * 2), sx * ix, lh - bh / 2, sz * iz), wood)); }
  for (const s of [-1, 1]) { P.push(timber(at(bx(2 * ix - r, ap, 0.02), 0, lh - ap / 2, s * iz), shadeOf(wood, 0.95), 0)); P.push(timber(at(bx(0.02, ap, 2 * iz - r), s * ix, lh - ap / 2, 0), shadeOf(wood, 0.95), 2)); }
  if (o.drawers) { const dw = (2 * ix - r * 2 - 0.02) / o.drawers; for (let i = 0; i < o.drawers; i++) { const x = -ix + r + 0.01 + dw * (i + 0.5); for (const q of panel(dw - 0.02, ap - 0.02, e, (g, k) => timber(g, shadeOf(wood, 1.04), k), { stile: 0.014, depth: 0.006, raise: 0.01, field: 0 })) { at(q.g, x, lh - ap / 2, -iz - 0.0105); P.push(q); } P.push(brass(at(knob(e), x, lh - ap / 2, -iz - 0.0105))); } }
  const X = w / 2 - 0.021, Z = d / 2 - 0.021, prof = TABLE_EDGE(t); for (const [l, off, ry] of [[2 * X, Z, 0], [2 * Z, X, Math.PI / 2], [2 * X, Z, Math.PI], [2 * Z, X, -Math.PI / 2]] as const) { const g = run(prof, l, e, 1); at(g, 0, lh, 0); at(g, 0, 0, -off); at(g, 0, 0, 0, 0, ry); P.push(timber(g, wood, ry % Math.PI ? 2 : 0)); }
  const long = d > w ? 2 : 0; P.push(timber(at(new THREE.BoxGeometry(2 * X + 0.034, 0.002, 2 * Z + 0.034), 0, h - 0.001, 0), wood, long));
  if (o.shelf) { P.push(timber(at(softBox(2 * ix + r, 0.018, 2 * iz + r, fine ? 0.006 : 0.004, fine ? 3 : 1), 0, 0.105, 0), shadeOf(wood, 0.94), long)); }
  return P;
}
export const knob = (e: number) => turned([[0.006, 0, 1], [0.005, 0.008], [0.0125, 0.018], [0.011, 0.024], [0, 0.026, 1]], Math.min(e, 6e-4)).rotateX(-Math.PI / 2);
/** Round tea table on one turned column with three swept feet. */
export function pedestalParts(o: { r: number; h: number; e: number; wood: Col }): Piece[] {
  const { r, h, e, wood } = o, t = 0.028, P = [timber(at(turned([[r - 0.06, 0, 1], [r - 0.02, 0, 1], [r - 0.012, 0.007], [r - 0.004, 0.012, 1], [r, 0.014], [r, 0.022], [r - 0.004, t], [r - 0.012, t, 1], [0, t, 1]], e), 0, h - t, 0), wood, 0),
    timber(at(turned([[0, 0, 1], [0.03, 0, 1], [0.052, 0.04], [0.055, 0.1, 1], [0.04, 0.106, 1], [0.05, 0.125], [0.04, 0.145, 1], [0.062, 0.2], [0.052, 0.29], [0.026, 0.37], [0.025, 0.41, 1], [0.04, 0.42], [0.026, 0.435, 1], [0.032, 0.5], [0.09, h - 0.2, 1], [0, h - 0.2, 1]], e), 0, 0.17, 0), wood)];
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5, n = Math.max(6, round(0.35, e * 2, 6, 40) >> 1), S = round(0.026, e, 6, 14);
    P.push(timber(faceOut(patch((u, v, out) => { const s = u, x = 0.03 + 0.36 * s, y = 0.255 - 0.225 * Math.pow(s, 0.62) - 0.05 * Math.sin(Math.PI * s) + 0.025 * sst(s, 0.8, 1), q = v * Math.PI * 2, k = 0.03 * (1 - 0.42 * s) * (1 + 0.35 * sst(s, 0.88, 1)), c = Math.cos(q) * k * 0.8, d = Math.sin(q) * k; out.set((x + d * 0.35) * Math.cos(a) - c * Math.sin(a), Math.max(0, y + d), (x + d * 0.35) * Math.sin(a) + c * Math.cos(a)); }, n, S, { closeV: true })), wood, 0)); }
  return P;
}
/** A side chair: turned front legs, swept back posts, a shaped rail and splat, a stuffed seat. */
export function sideChairParts(o: { e: number; wood: Col; color: Col; q: number }): Piece[] {
  const { e, wood } = o, P: Piece[] = [], w = 0.46, d = 0.44, sh = 0.43, S = round(0.018, e, 6, 14);
  for (const s of [-1, 1]) { P.push(timber(at(turned(LEG(sh - 0.05, 0.021), e), s * (w / 2 - 0.026), 0, -d / 2 + 0.026), wood)); P.push(timber(at(softBox(0.042, 0.055, 0.042, 0.004, 1), s * (w / 2 - 0.026), sh - 0.025, -d / 2 + 0.026), wood));
    P.push(timber(patch((u, v, out) => { const y = u * 0.94, a = v * Math.PI * 2, lean = 0.07 * (1 - u) * (u < 0.45 ? 1 - u / 0.45 : 0) + 0.12 * Math.max(0, (u - 0.45) / 0.55) ** 1.4, k = 0.018 * (1 - 0.25 * Math.abs(u - 0.45)); out.set(s * (w / 2 - 0.024 - 0.012 * u) + Math.cos(a) * k * 0.85, y, d / 2 - 0.02 + lean + Math.sin(a) * k); }, Math.max(5, round(0.6, e, 8, 40) >> 1), S, { closeV: true }), wood)); }
  const zAt = (y: number) => d / 2 - 0.02 + 0.12 * Math.max(0, (y / 0.94 - 0.45) / 0.55) ** 1.4, nR = Math.max(6, round(0.5, e, 8, 40) >> 1);
  const slab = (x0: number, x1: number, top: (x: number) => number, bot: (x: number) => number, th: number) => { for (const f of [-1, 1]) P.push(timber(patch((u, v, out) => { const x = x0 + (x1 - x0) * u, y = bot(x) + (top(x) - bot(x)) * v; out.set(x, y, zAt(y) + 0.03 * (1 - (2 * x / w) ** 2) + f * th / 2); }, nR, 2, { dir: [0, 0, f] }), wood, 0)); P.push(timber(patch((u, v, out) => { const x = x0 + (x1 - x0) * u, y = top(x); out.set(x, y + 0.002 * Math.sin(Math.PI * v), zAt(y) + 0.03 * (1 - (2 * x / w) ** 2) + (v - 0.5) * th); }, nR, 1, { dir: [0, 1, 0] }), wood, 0)); };
  slab(-w / 2 + 0.01, w / 2 - 0.01, (x) => 0.93 + 0.03 * Math.cos((x / w) * Math.PI * 2), (x) => 0.85 + 0.012 * Math.cos((x / w) * Math.PI * 4), 0.024); slab(-w / 2 + 0.02, w / 2 - 0.02, () => 0.68, () => 0.63, 0.018);
  for (const s of [-1, 1]) P.push(timber(at(softBox(0.02, 0.055, d - 0.07, 0.004, 1), s * (w / 2 - 0.026), sh - 0.025, 0), wood, 2)); for (const s of [-1, 1]) P.push(timber(at(softBox(w - 0.07, 0.055, 0.02, 0.004, 1), 0, sh - 0.025, s * (d / 2 - 0.026)), wood, 0));
  const c = stuffedCushion({ w: w - 0.005, h: 0.055, d: d - 0.03, n: Math.max(8, Math.round(16 * o.q)), fill: 1.25, seat: true }); P.push(cloth(at(c.g, 0, sh - 0.002, -0.012), o.color));
  return P;
}
/** Sideboard: carcass, drawers over doors (all PANEL), moulded top and plinth (all PROFILE), turned feet. */
export function sideboardParts(o: { w: number; d: number; h: number; e: number; wood: Col; bays: number }): Piece[] {
  const { w, d, h, e, wood, bays } = o, P: Piece[] = [], fh = 0.1, t = 0.032, F = -d / 2, bw = (w - 0.06) / bays, H = h - t - fh, dh = 0.17, dk = shadeOf(wood, 0.86);
  P.push(timber(at(new THREE.BoxGeometry(w, H, d - 0.012), 0, fh + H / 2, 0.006), wood, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.push(timber(at(turned([[0, 0, 1], [0.022, 0, 1], [0.03, 0.02], [0.04, 0.05], [0.036, 0.07], [0.024, 0.078, 1], [0.04, 0.086], [0.04, fh, 1]], e), sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06)), wood));
  const face = (g: THREE.BufferGeometry, k: 0 | 1) => timber(g, wood, k), wide = (g: THREE.BufferGeometry, k: 0 | 1) => timber(g, shadeOf(wood, 1.05), k);
  const y1 = h - t - 0.035, front = (x: number, y: number, ww: number, hh: number, mk: typeof face, so: object) => { for (const p of panel(ww - 0.006, hh - 0.006, e, mk, so)) { at(p.g, x, y, F - 0.012); P.push(p); } for (const s of [-1, 1]) { P.push(timber(at(new THREE.BoxGeometry(0.0015, hh - 0.006, 0.012), x + s * (ww / 2 - 0.0035), y, F - 0.006), dk), timber(at(new THREE.BoxGeometry(ww - 0.006, 0.0015, 0.012), x, y + s * (hh / 2 - 0.0035), F - 0.006), dk, 0)); } };
  for (let i = 0; i < bays; i++) { const x = -w / 2 + 0.03 + bw * (i + 0.5), y0 = fh + 0.055, dy = y1 - dh / 2, doorH = y1 - dh - y0;
    front(x, dy, bw - 0.012, dh, wide, { stile: 0.028, depth: 0.008, raise: 0.016, field: 0 }); for (const s of [-1, 1]) P.push(brass(at(knob(e), x + s * bw * 0.24, dy, F - 0.0125)));
    for (const s of [-1, 1]) { front(x + s * (bw - 0.012) / 4, y0 + doorH / 2, (bw - 0.012) / 2, doorH, face, { stile: 0.055, depth: 0.012 }); P.push(brass(at(knob(e), x + s * 0.028, y0 + doorH * 0.56, F - 0.0125))); } }
  const box3 = (prof: Pt[], y: number, c: Col) => { for (const [l, off, ry] of [[w, d / 2, 0], [d, w / 2, Math.PI / 2], [d, w / 2, -Math.PI / 2]] as const) P.push(timber(at(at(run(prof, l, e, 1), 0, y, -off), 0, 0, 0, 0, ry), c, ry ? 2 : 0)); };
  box3([[0, 0.055, 1], [0.004, 0.05], [0.012, 0.036, 1], [0.014, 0.036, 1], [0.014, 0, 1], [0, 0, 1]].map((p) => [p[0], p[1], 1] as Pt).reverse(), fh, dk);
  box3(TABLE_EDGE(t), h - t, wood); P.push(timber(at(new THREE.BoxGeometry(w + 0.034, 0.002, d + 0.034), 0, h - 0.001, 0), wood, 0));
  return P;
}

// ---------------------------------------------------------------------------------------------- ceramics, lamps, small things
export const VASE: Record<'jar' | 'bottle' | 'bowl' | 'gourd' | 'mug', Pt[]> = {
  jar: [[0, 0.004, 1], [0.05, 0, 1], [0.056, 0.008], [0.09, 0.09], [0.108, 0.17], [0.086, 0.235], [0.05, 0.255, 1], [0.052, 0.275], [0.06, 0.285], [0.052, 0.285, 1], [0.044, 0.24, 1]],
  bottle: [[0, 0.004, 1], [0.045, 0, 1], [0.052, 0.01], [0.082, 0.08], [0.066, 0.16], [0.024, 0.22], [0.018, 0.29], [0.028, 0.32], [0.022, 0.32, 1], [0.014, 0.27, 1]],
  bowl: [[0, 0.012, 1], [0.04, 0, 1], [0.045, 0.012], [0.05, 0.016], [0.11, 0.045], [0.15, 0.09], [0.152, 0.093], [0.146, 0.092], [0.1, 0.048], [0, 0.026, 1]],
  gourd: [[0, 0, 1], [0.06, 0, 1], [0.064, 0.012, 1], [0.055, 0.02], [0.1, 0.09], [0.098, 0.14], [0.05, 0.22], [0.034, 0.27], [0.03, 0.31], [0.034, 0.318, 1], [0, 0.318, 1]],
  mug: [[0, 0.003, 1], [0.034, 0, 1], [0.038, 0.006], [0.04, 0.05], [0.041, 0.09], [0.0385, 0.092], [0.037, 0.088], [0.036, 0.074, 1], [0, 0.074, 1]],
};
/** A small baked roundness: the glaze is lighter where it faces up, darker inside and below. */
const glaze = (g: THREE.BufferGeometry, inside: number) => { const n = g.attributes.normal, p = g.attributes.position, c = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const inn = n.getX(i) * p.getX(i) + n.getZ(i) * p.getZ(i) < -1e-6 && p.getY(i) > 0.02, k = inn ? inside : 0.86 + 0.14 * n.getY(i) * 0.6 + 0.06; c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.userData.keepColor = true; return g; };
export const ceramic = (k: keyof typeof VASE, color: Col, e: number, s = 1): Piece[] => { const g = glaze(turned(VASE[k], e / s), 0.55); g.scale(s, s, s); const P = [glazed(g, color)]; if (k === 'mug') { P.push(glazed(at(new THREE.TorusGeometry(0.024, 0.005, round(0.005, e, 5, 10), round(0.024, e, 8, 24)), 0.048, 0.048, 0), color)); P.push(paint(at(new THREE.CircleGeometry(0.0365, round(0.036, e, 8, 24)).rotateX(-Math.PI / 2), 0, 0.075, 0), '#4a2a18')); } return P; };
/** A pressed plant behind a frame: PROFILE for the frame, a mount, and leaves as flat shapes. */
export function pressedParts(w: number, h: number, kind: number, e: number, wood: Col): Piece[] {
  const fine = e < 5e-4, prof: Pt[] = fine ? [[0, 0, 1], [0.016, 0, 1], [0.018, 0.004], [0.012, 0.014], [0.014, 0.02, 1], [0.008, 0.024, 1], [0.002, 0.026, 1]] : [[0, 0, 1], [0.016, 0, 1], [0.012, 0.016, 1], [0.002, 0.026, 1]];
  const P = framed(prof, w, h, e).map((g, i) => timber(g, wood, i % 2 ? 1 : 0)); P.push(paint(quad(-w / 2 + 0.02, -h / 2 + 0.02, w / 2 - 0.02, h / 2 - 0.02, -0.003), '#e9e0c8'));
  const n = Math.max(4, round(0.06, e, 8, 36) >> 1), pos: number[] = [], nor: number[] = [], ix: number[] = [], S = Math.min(w, h * 0.72);
  const leaf = (x: number, y: number, a: number, L: number, W: number) => { const b = pos.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, r = W * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.8) * (kind === 2 ? 1 + 0.22 * Math.sin(t * 25) : 1); for (const s of [-1, 1]) { pos.push(x + Math.sin(a) * t * L + Math.cos(a) * s * r, y + Math.cos(a) * t * L - Math.sin(a) * s * r, -0.0045); nor.push(0, 0, -1); } } for (let i = 0; i < n; i++) { const k = b + i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } };
  leaf(0, -S * 0.52, 0, S * 1.0, 0.0018); const N = kind === 2 ? 1 : kind === 1 ? 7 : 4; for (let i = 0; i < N; i++) { const y = S * (-0.3 + 0.62 * i / Math.max(1, N - 1)), k = 1 - 0.55 * i / N; if (kind === 2) leaf(0, -S * 0.3, 0, S * 0.78, S * 0.2); else for (const s of [-1, 1]) leaf(0, y, s * (kind === 1 ? 1.15 : 0.85), S * (kind === 1 ? 0.3 : 0.36) * k, S * (kind === 1 ? 0.03 : 0.075) * k); }
  const g = mesh(pos, nor, ix); P.push(paint(faceOut(g, [0, 0, -1]), ['#5c6b3c', '#6e6a38', '#7c5a34'][kind])); return P;
}
/** A plate hung on the wall: rim, well and two painted rings. */
export const plate = (r: number, color: Col, ring: Col, e: number): Piece[] => [[[r * 0.6, 0, 1], [r, 0.022, 1], [r, 0.026], [r * 0.95, 0.0255, 1]], [[r * 0.95, 0.0255, 1], [r * 0.76, 0.017, 1]], [[r * 0.76, 0.017, 1], [r * 0.7, 0.0135, 1], [r * 0.64, 0.007], [r * 0.4, 0.006], [0, 0.006, 1]]].map((p, i) => glazed(turned(p as Pt[], Math.max(e, 3e-4)).rotateX(-Math.PI / 2), i % 2 ? ring : color));
export interface LampParts { body: Piece[]; shade: THREE.BufferGeometry; bulbY: number }
/** Table lamp: any CERAMICS profile with a brass foot and neck, and a pleated TURNED shade. */
export function lampParts(kind: keyof typeof VASE, color: Col, e: number, s = 1): LampParts {
  const body = ceramic(kind, color, e, s), top = VASE[kind][VASE[kind].length - 1][1] * s, y = top + 0.03;
  for (const p of body) at(p.g, 0, 0.018, 0); body.push(brass(turned([[0, 0, 1], [0.075 * s, 0, 1], [0.078 * s, 0.006], [0.068 * s, 0.018], [0, 0.018, 1]], e)), brass(at(turned([[0.03 * s, 0, 1], [0.03 * s, 0.006, 1], [0.012, 0.014], [0.008, 0.03], [0.008, 0.11, 1], [0, 0.11, 1]], e), 0, top + 0.012, 0)));
  const fine = e < 5e-4, shade = turned([[0.175, 0, 1], [0.17, 0.02], [0.135, 0.12], [0.105, 0.21, 1]], e, { n: fine ? 48 : 14, k: () => (fine ? 0.012 : 0.02) }); return { body, shade: at(shade, 0, y + 0.02, 0), bulbY: y + 0.1 };
}
/** Books lying in a pile: covers with a rounded spine, a page block that is seen from three sides. */
export function bookPile(list: [w: number, d: number, h: number, color: Col, turn: number][], e: number): Piece[] {
  const P: Piece[] = []; let y = 0; for (const [w, d, h, c, r] of list) { const b = [paint(new THREE.BoxGeometry(w - 0.012, h - 0.006, d - 0.01).translate(0.003, h / 2, 0), '#e6d9bb'), paint(new THREE.BoxGeometry(w, 0.003, d).translate(0, 0.0015, 0), c), paint(new THREE.BoxGeometry(w, 0.003, d).translate(0, h - 0.0015, 0), c),
    paint(patch((u, v, o) => { const a = Math.PI * (0.5 + v); o.set(-w / 2 + Math.cos(a) * 0.007, h / 2 - Math.sin(a) * h / 2 * -1, (u - 0.5) * d); }, 1, Math.max(3, round(h / 2, e, 6, 16) >> 1), { dir: [-1, 0, 0] }), shadeOf(c, 0.92))]; for (const p of b) at(p.g, 0, y, 0, 0, r); P.push(...b); y += h; } return P; }
/** An open book, lying face up: two swelling page blocks. */
export function openBook(e: number, cover: Col): Piece[] { const n = Math.max(5, round(0.12, e * 0.6, 6, 28) >> 1), P = [paint(at(softBox(0.31, 0.005, 0.215, 0.002, 1), 0, 0.0025, 0), cover)]; for (const s of [-1, 1]) { const f = (u: number) => 0.007 + 0.02 * Math.sin(Math.pow(u, 0.55) * Math.PI) * (1 - 0.35 * u); P.push(paint(patch((u, v, o) => o.set(s * u * 0.148, f(u), (v - 0.5) * 0.205), n, 1, { dir: [0, 1, 0] }), '#efe5cb')); for (const z of [-1, 1]) P.push(paint(patch((u, v, o) => o.set(s * u * 0.148, 0.004 + (f(u) - 0.004) * v, z * 0.1025), n, 1, { dir: [0, 0, z] }), '#d9ccab')); } return P; }

// ---------------------------------------------------------------------------------------------- textiles
export interface CurtainOpts { w: number; h: number; e: number; color: Col; side: 1 | -1; seed: number; folds?: number; /** no cord: the cloth hangs as it was pushed aside, breaks on the floor, no two folds alike */ loose?: boolean }
/** One curtain panel from its rail (y = 0 at the floor, top = h): pinch pleats, folds that open out, held back by a cord. */
export function curtainParts(o: CurtainOpts): Piece[] {
  const { w, h, e, color, side } = o, F = o.folds ?? 5, tie = 0.98, amp = 0.05, fine = e < 5e-4, r = (k: number) => { const s = Math.sin(o.seed * 91.7 + k * 47.3) * 4375.5; return s - Math.floor(s); };
  const wide = (y: number) => { if (o.loose) return 0.86 + 0.14 * sst(y, h * 0.55, h) + 0.05 * Math.sin(y * 2.3 + o.seed); const a = sst(y, tie - 0.85, tie), b = 1 - sst(y, tie, h - 0.25); return 1 - 0.56 * Math.min(1, a) * (0.25 + 0.75 * b) * (y < tie ? 1 : 1); };
  const f = (u: number, v: number, out: THREE.Vector3) => { // u across, v up
    const y = v * h, k = wide(y), W = w * k, i = u * F, id = Math.floor(i), pin = sst(y, h - 0.16, h - 0.02), grow = 0.75 + 0.45 * r(id), wander = 0.35 * Math.sin(y * 1.9 + o.seed) * (1 - pin);
    const ph = (i + 0.12 * wander) * Math.PI * 2, sharp = Math.sin(ph) + 0.22 * Math.sin(2 * ph + 0.7), a = amp * (0.75 + 0.6 * (1 - k)) * THREE.MathUtils.lerp(grow, 0.55, pin) * (1 - 0.25 * sst(y, h * 0.5, h));
    if (o.loose) { // wool: a few deep folds of unequal width run the whole length, soft between, and swing out over the floor
      const q = (u + 0.045 * Math.sin(u * 9.4 + o.seed * 2.1) * (1 - pin)) * F, j = Math.floor(q), g2 = 0.55 + 0.85 * r(j + 20), p2 = (q + 0.1 * wander) * Math.PI * 2, lift = 1 - sst(y, 0, 0.45), z2 = -0.052 * g2 * (Math.sin(p2) + 0.18 * Math.sin(2 * p2 + r(j) * 5)) * THREE.MathUtils.lerp(1 + 0.35 * lift, 0.5, pin);
      out.set(side * ((u - 0.5) * W + (w - W) / 2) + Math.cos(p2) * 0.016 * (1 - pin) + side * 0.03 * lift * Math.sin(u * 5 + o.seed), Math.max(0.004, y), z2 - 0.075 * lift * lift * (0.4 + 0.6 * r(j + 7))); return; }
    const x = side * ((u - 0.5) * W + (w - W) / 2) + Math.cos(ph) * 0.012 * (1 - pin); out.set(x, y + (y < 0.05 ? 0.006 * Math.sin(ph * 0.5) : 0), -a * sharp - 0.02 * (1 - sst(y, 0, 0.35)) - 0.03 * (1 - k)); };
  const per = fine ? 14 : 4, us = Array.from({ length: F * per + 1 }, (_, i) => i / (F * per)), vs = fine ? Array.from({ length: 61 }, (_, i) => i / 60) : [0, 0.12, 0.24, 0.315, 0.345, 0.375, 0.47, 0.62, 0.78, 0.94, 1];
  const g = patch(f, 0, 0, { us, vs, dir: [0, 0, -1] }), P = g.attributes.position as THREE.BufferAttribute, c = new Float32Array(P.count * 3), b = new V(); // valleys see less light: known from the fold itself
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), z = P.getZ(i); f(us[Math.floor(i / vs.length)], vs[i % vs.length], b); const mid = -0.03 * (1 - wide(y)) - 0.02 * (1 - sst(y, 0, 0.35)), k = THREE.MathUtils.clamp(0.82 - (z - mid) * 7.5, 0.42, 1.08) * (0.82 + 0.18 * sst(y, 0, 0.4)); c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k; }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.userData.keepColor = true;
  const back = g.clone(); { const ix = back.index!; for (let t = 0; t < ix.count; t += 3) { const a = ix.getX(t + 1); ix.setX(t + 1, ix.getX(t + 2)); ix.setX(t + 2, a); } const N = back.attributes.normal; for (let i = 0; i < N.array.length; i++) N.array[i] *= -1; }
  if (o.loose) return [cloth(g, color), cloth(back, shadeOf(color, 0.7))];
  const L = [cloth(g, color), cloth(back, shadeOf(color, 0.7))], tx = side * (w - w * wide(tie)) / 2, tw = w * wide(tie) / 2 + 0.012, S = round(0.2, e, 12, 40);
  L.push(cloth(patch((u, v, out) => { const a = u * Math.PI * 2, y = tie + (v - 0.5) * 0.055 + 0.05 * Math.cos(a) * -side * -1; out.set(tx + Math.cos(a) * tw, y, -0.035 + Math.sin(a) * 0.062); }, S, fine ? 4 : 1, { closeU: true }), shadeOf(color, 1.25)));
  return L;
}
/** Rail, rings and finials for a curtain pair. */
export function railParts(len: number, y: number, z: number, e: number, rings: number[]): Piece[] {
  const g = turned([[0.0135, -len / 2, 1], [0.0135, len / 2, 1]], e).rotateZ(Math.PI / 2), P = [brass(at(g, 0, y, z), '#a8843f')];
  for (const s of [-1, 1]) P.push(brass(at(turned([[0.0135, 0, 1], [0.021, 0.004], [0.021, 0.012, 1], [0.013, 0.018, 1], [0.031, 0.045], [0.02, 0.072], [0, 0.084, 1]], e).rotateZ(-s * Math.PI / 2), s * len / 2, y, z), '#a8843f'), brass(at(new THREE.BoxGeometry(0.012, 0.012, Math.abs(z)), s * (len / 2 - 0.08), y - 0.014, z / 2), '#a8843f'));
  for (const x of rings) P.push(brass(at(new THREE.TorusGeometry(0.02, 0.0028, 4, round(0.02, e, 8, 20)).rotateY(Math.PI / 2), x, y - 0.006, z), '#a8843f')); return P;
}
/** A knitted throw laid over an arm or a back. `line` is the section it hangs over, in the plane across it. */
export function throwParts(line: (t: number) => [out: number, up: number], len: number, e: number, color: Col, stripe: Col): Piece[] {
  const fine = e < 5e-4, nt = fine ? 60 : 16, nw = fine ? 46 : 14, g0 = (u0: number, u1: number, n: number, c: Col) => cloth(patch((u, v, o) => { const w = u0 + (u1 - u0) * u, [x, y] = line(v), hang = Math.max(sst(0.32 - v, 0, 0.32), sst(v - 0.62, 0, 0.38)), f = Math.sin(w * 21 + v * 1.6) * 0.011 * hang + 0.004 * Math.sin(w * 37 + v * 9); const n0 = line(Math.min(1, v + 0.01)), n1 = line(Math.max(0, v - 0.01)), dx = n0[0] - n1[0], dy = n0[1] - n1[1], l = Math.hypot(dx, dy) || 1; o.set(x - dy / l * -(0.008 + f + 0.006 * hang), y + dx / l * -(0.008 + f + 0.006 * hang), (w - 0.5) * len * (1 - 0.06 * hang) + 0.02 * Math.sin(v * 4 + 1)); }, n, nt), c);
  return [g0(0, 0.12, Math.max(2, Math.round(nw * 0.12)), color), g0(0.12, 0.2, Math.max(1, Math.round(nw * 0.08)), stripe), g0(0.2, 0.8, Math.round(nw * 0.6), color), g0(0.8, 0.88, Math.max(1, Math.round(nw * 0.08)), stripe), g0(0.88, 1, Math.max(2, Math.round(nw * 0.12)), color)];
}
/** Footstool: the same stuffed cushion, border and turned foot as the seats. */
export function footstoolParts(o: { w: number; d: number; h: number; e: number; q: number; color: Col; wood: Col }): Piece[] {
  const { w, d, h, e, color, wood } = o, P: Piece[] = [], lh = 0.16; for (const sx of [-1, 1]) for (const sz of [-1, 1]) P.push(timber(at(turned(LEG(lh, 0.024), e), sx * (w / 2 - 0.05), 0, sz * (d / 2 - 0.05)), wood));
  P.push(cloth(at(softBox(w - 0.02, 0.11, d - 0.02, 0.018, e < 5e-4 ? 3 : 1), 0, lh + 0.05, 0), shadeOf(color, 0.9))); const c = stuffedCushion({ w, h: h - lh - 0.1, d, n: Math.max(9, Math.round(24 * o.q)), fill: 1.3 }); P.push(cloth(at(c.g, 0, lh + 0.1, 0), color)); return P;
}
export function pillowParts(o: { s: number; t: number; q: number; color: Col }): Piece[] { const c = stuffedCushion({ w: o.s, h: o.t, d: o.s, n: Math.max(9, Math.round(26 * o.q)), fill: 1.55 }); const g = c.g, P = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / o.s, z = P.getZ(i) / o.s, k = 1 + 0.16 * (Math.abs(x * z) * 4) ** 1.5, m = o.t / 2, pinch = 1 - 0.75 * Math.max(Math.abs(x), Math.abs(z)) ** 3 * 4 * 0.9; P.setXYZ(i, P.getX(i) * k, m + (P.getY(i) - m) * Math.max(0.12, pinch), P.getZ(i) * k); } g.computeVertexNormals(); return [cloth(g.rotateX(-Math.PI / 2), o.color)]; }

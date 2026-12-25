// VIS-02H "a place that remembers": the pieces that give this house its own hand. Boulders from the ice-pushed ridges and
// small IJssel bricks for the hearth, an adzed oak bressummer on curved braces, a ceiling of main beams on carved
// sole-pieces, a table on bulbous legs. Generators only, no layout (place.ts), so every other room can use them.
// Local space as families.ts: front = −z, origin on the floor, e = how far the mesh may lie from the true shape.
import * as THREE from 'three';
import { artMats, softBox, projectUV } from '../world/artkit';
import { getKit } from '../world/kit';
import { patch, type Piece } from './sculpt';
import { at, brass, cloth, glazed, joined, mesh, paint, profile, quad, round, run, shadeOf, timber, turned, type Col, type Pt } from './families';

const sst = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
export const rng = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const wob = (x: number, y: number, s: number) => (Math.sin(x * 5.1 + s) * Math.cos(y * 6.3 + s * 1.7) + 0.6 * Math.sin(x * 11.7 + y * 9.1 + s * 2.3)) / 1.6;
const stone = (g: THREE.BufferGeometry, color: Col): Piece => ({ mat: artMats().stone, color, g: projectUV(g, 0.9) });
export const plaster = (g: THREE.BufferGeometry, color: Col): Piece => ({ mat: getKit().M.plaster, color, g: projectUV(g, 2.4) });
/** Colour the vertices of a mesh with a function of place (and normal). */
export const shade = (g: THREE.BufferGeometry, f: (x: number, y: number, z: number, ny: number) => number) => { const P = g.attributes.position, N = g.attributes.normal, c = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = f(P.getX(i), P.getY(i), P.getZ(i), N ? N.getY(i) : 0); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.userData.keepColor = true; return g; };

// ---------------------------------------------------------------------------------------------- masonry
/** What the glaciers left on the Veluwe: pale and pink granite, ochre sandstone, dark gneiss, a little flint. */
export const BOULDERS = ['#a39d90', '#8d8a83', '#a98a78', '#b39a70', '#7a7670', '#94897a', '#6d6c6b', '#b7a88c', '#9b7a68'];
export const BRICKS = ['#a45a3e', '#b4694a', '#8d4a37', '#bb7f58', '#9a5a45', '#7c4438', '#b98f62'];
/** One face stone, w × h, its joint at z = 0, its belly toward −z. */
export function boulder(w: number, h: number, bulge: number, seed: number, n = 5): THREE.BufferGeometry {
  const r = rng(seed), cut = [r(), r(), r(), r()].map((v) => 0.16 + 0.26 * v), tilt = [(r() - 0.5) * 0.35, (r() - 0.5) * 0.35];
  const g = patch((u, v, o) => { const a = u * 2 - 1, b = v * 2 - 1, q = cut[(a > 0 ? 1 : 0) + (b > 0 ? 2 : 0)], m = 1 - q * Math.abs(a) ** 2.5 * Math.abs(b) ** 2.5; // each corner worn its own way
    const x = a * w / 2 * lerp(m, 1, 0.15) * (1 - 0.06 * (1 + wob(b, a, seed)) * Math.abs(b)), y = b * h / 2 * lerp(m, 1, 0.15) * (1 - 0.05 * (1 + wob(a, b, seed + 3)) * Math.abs(a));
    const d = Math.pow(Math.max(0, 1 - Math.abs(a) ** 3.2), 0.6) * Math.pow(Math.max(0, 1 - Math.abs(b) ** 3.2), 0.6); o.set(x, y, 0.004 - bulge * d * (0.82 + 0.3 * wob(a * 0.7, b * 0.7, seed) + tilt[0] * a + tilt[1] * b)); }, 0, 0, { us: ease(n), vs: ease(n), dir: [0, 0, -1] });
  return shade(g, (_x, _y, z) => lerp(0.5, 1.04, sst(-z, 0, bulge * 0.55)));
}
const ease = (n: number) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n * 2 - 1; return (Math.sign(t) * Math.pow(Math.abs(t), 0.72) + 1) / 2; }); // more points near the rim, where a stone turns
/** Fill a rectangle in the xy plane with irregular courses of boulders. */
export function rubble(x0: number, y0: number, x1: number, y1: number, seed: number, size = 0.2, n = 5): Piece[] {
  const r = rng(seed), P: Piece[] = [], J = 0.013; let y = y0, k = 0;
  while (y < y1 - 0.03) { let h = size * (0.62 + 0.75 * r()); if (y1 - y - h < size * 0.5) h = y1 - y; let x = x0;
    while (x < x1 - 0.03) { let w = h * (0.95 + 1.1 * r()); if (x1 - x - w < size * 0.45) w = x1 - x;
      const two = h > size * 1.05 && w < h * 1.15 && r() < 0.6, hs = two ? [h * (0.42 + 0.16 * r())] : [h]; if (two) hs.push(h - hs[0]); let yy = y;
      for (const hh of hs) { const c = new THREE.Color(BOULDERS[Math.floor(r() * BOULDERS.length)]).multiplyScalar(0.9 + 0.2 * r()); P.push(stone(at(boulder(w - J, hh - J, 0.03 + 0.035 * r(), seed * 31 + k++, n), x + w / 2, yy + hh / 2, 0), c)); yy += hh; }
      x += w; }
    y += h; }
  return P;
}
/** A brick with a worn front edge; centre at the origin, l along x. */
const brick = (l: number, h: number, d: number) => softBox(l, h, d, 0.004, 1);
export interface HearthSpec { half: number; top: number; depth: number; open: number; spring: number; rise: number }
export const HEARTH: HearthSpec = { half: 1.4, top: 1.17, depth: 0.5, open: 0.66, spring: 0.84, rise: 0.12 };
/** Two piers of boulders, a brick arch between them, a brick firebox behind it black with soot. Wall plane z = 0. */
export function hearthParts(e: number, H = HEARTH): Piece[] {
  const P: Piece[] = [], r = rng(77), { half, top, depth, open, spring, rise } = H, F = -depth, bw = 0.105; // bw: thickness of the arch ring
  const R = (open * open + rise * rise) / (2 * rise), cy = spring + rise - R, a1 = Math.asin(open / R);
  const mortar = '#a89c86', sootAt = (y: number) => lerp(1, 0.42, sst(y, 0.35, 1.0));
  // the mass behind the stones: mortar, darker in the joints
  for (const s of [-1, 1]) P.push(stone(at(new THREE.BoxGeometry(half - open - bw - 0.01, top, depth - 0.01), s * (open + bw + half) / 2, top / 2, -(depth - 0.01) / 2), shadeOf(mortar, 0.62)));
  for (const s of [-1, 1]) { P.push(...rubble(open + bw, 0.06, half, top, s > 0 ? 5 : 11, 0.215).map((p) => ({ ...p, g: at(p.g, s > 0 ? 0 : -(open + bw + half), 0, F) })));
    P.push(...rubble(0.02, 0.06, depth - 0.01, top, s > 0 ? 21 : 27, 0.23, 4).map((p) => ({ ...p, g: at(at(p.g, -depth / 2, 0, 0), s * half, 0, -depth / 2, 0, -s * Math.PI / 2) }))); }
  // the arch: bricks on edge, and jambs laid flat, returning into the opening
  const soldier = 21, rr = R + bw / 2; for (let i = 0; i < soldier; i++) { const a = lerp(-a1, a1, (i + 0.5) / soldier), g = brick((2 * a1 * rr) / soldier - 0.009, bw - 0.004, 0.2); shade(g, (_x, _y, z) => (z < -0.09 ? 1 : 0.7)); P.push(stone(at(g, Math.sin(a) * rr, cy + Math.cos(a) * rr, F + 0.09 - 0.004 * r(), 0, 0, -a + (r() - 0.5) * 0.02), new THREE.Color(BRICKS[Math.floor(r() * 7)]).multiplyScalar(0.92 + 0.2 * r()))); }
  const rows = 13, rh = (spring - 0.06) / rows; for (const s of [-1, 1]) for (let i = 0; i < rows; i++) { const g = brick(bw - 0.004, rh - 0.009, i % 2 ? 0.2 : 0.17); P.push(stone(at(g, s * (open + bw / 2), 0.06 + rh * (i + 0.5), F + 0.09 - 0.005 * r(), 0, (r() - 0.5) * 0.03), new THREE.Color(BRICKS[Math.floor(r() * 7)]).multiplyScalar(0.92 + 0.2 * r()))); }
  P.push(stone(at(new THREE.BoxGeometry(2 * (open + bw), top - spring, 0.03), 0, (top + spring) / 2, F + 0.055), shadeOf(mortar, 0.6))); // behind the spandrels
  { const g = P.pop()!; P.push({ ...g, g: archCut(open + bw, spring, top, cy, R + bw * 0.6, F + 0.045) }); }
  for (const [x0, x1] of [[-open - bw, -0.3], [-0.3, 0.3], [0.3, open + bw]] as const) { const yb = Math.abs(x0 + x1) < 0.1 ? spring + rise + bw + 0.004 : cy + Math.sqrt(Math.max(0.01, (R + bw) ** 2 - Math.min(Math.abs(x0), Math.abs(x1)) ** 2)) - 0.02, n = Math.max(2, Math.round((x1 - x0) / 0.17)); // a last thin course under the beam
    for (let i = 0; i < n; i++) { const w = (x1 - x0) / n; P.push(stone(at(boulder(w - 0.012, top - yb, 0.03, 300 + i * 7 + Math.round(x0 * 50), 4), x0 + w * (i + 0.5), (top + yb) / 2, F), new THREE.Color(BOULDERS[Math.floor(r() * 9)]).multiplyScalar(0.95 + 0.15 * r()))); } }
  // firebox: a back of small bricks in herringbone, splayed cheeks in courses, a throat that disappears into black
  const back: number[] = [], bn: number[] = [], bc: number[] = [], bi: number[] = [], tile = (pts: [number, number, number][], n: [number, number, number], c: THREE.Color, k: (y: number) => number) => { const b = back.length / 3; for (const p of pts) { back.push(...p); bn.push(...n); const v = k(p[1]); bc.push(c.r * v, c.g * v, c.b * v); } bi.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const L = 0.19, T = 0.058, w0 = 0.55, z0 = -0.07, black = new THREE.Color('#1b1512'); tile([[-w0, 0.05, z0 + 0.004], [-w0, 1.0, z0 + 0.004], [w0, 1.0, z0 + 0.004], [w0, 0.05, z0 + 0.004]], [0, 0, -1], black, () => 1);
  for (let i = -8; i < 9; i++) for (let j = -9; j < 14; j++) for (const k of [0, 1]) { // the classic 90° herringbone, turned to 45°
    const s = Math.SQRT1_2, bx = i * L * 2 * s + (j * T * 2 * 0) + (j % 2) * 0, by = j * T * 2 * s; void bx; const ox = (i * L + j * T), oy = (j * T - i * L), cx = (ox - oy) * s, cyy = (ox + oy) * s * 1 + 0.45; void by;
    const l = k ? [T * 0.88, L * 0.96] : [L * 0.96, T * 0.88], off = k ? [L * 0.5 + T * 0.5, L * 0.5 - T * 0.5] : [0, 0], q = ([[-1, -1], [-1, 1], [1, 1], [1, -1]] as const).map(([a, b]) => { const px = a * l[0] / 2 + off[0], py = b * l[1] / 2 + off[1]; return [cx + (px - py) * s, cyy + (px + py) * s, z0] as [number, number, number]; });
    if (q.some(([x, y]) => Math.abs(x) > w0 || y < 0.06 || y > 1.0)) continue; tile(q, [0, 0, -1], new THREE.Color(BRICKS[Math.floor(r() * 7)]).multiplyScalar(0.34 + 0.16 * r()), (y) => sootAt(y) * (1 - 0.35 * Math.exp(-((q[0][0] / 0.28) ** 2)) * sst(y, 0.15, 0.5))); }
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) { const y = 0.05 + i * 0.066, za = lerp(z0, F + 0.12, (j + (i % 2 ? 0 : 0.5) * (j ? 1 : 0)) / 2), zb = j ? F + 0.12 : lerp(z0, F + 0.12, (1 + (i % 2 ? 0 : 0.5)) / 2), xa = (z: number) => s * lerp(w0, open + 0.012, (z - z0) / (F + 0.12 - z0)); const pts: [number, number, number][] = [[xa(za), y, za], [xa(zb), y, zb], [xa(zb), y + 0.063, zb], [xa(za), y + 0.063, za]]; if (s < 0) pts.reverse(); tile(pts, [-s * 0.95, 0, -0.3], new THREE.Color(BRICKS[Math.floor(r() * 7)]).multiplyScalar(0.4 + 0.16 * r()), sootAt); }
  tile([[-open, 0.99, z0], [-open, 0.93, F + 0.06], [open, 0.93, F + 0.06], [open, 0.99, z0]], [0, -1, 0], black, () => 0.7);
  for (const s of [-1, 1]) { const p: [number, number, number][] = [[s * (w0 + 0.004), 0.05, z0], [s * (open + 0.016), 0.05, F + 0.12], [s * (open + 0.016), 1, F + 0.12], [s * (w0 + 0.004), 1, z0]]; if (s < 0) p.reverse(); tile(p, [-s, 0, 0], black, () => 1); }
  { const g = mesh(back, bn, bi); g.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3)); g.userData.keepColor = true; P.push({ mat: getKit().M.paint, color: '#ffffff', g: fixWinding(g) }); }
  // the ash of many fires, higher in the middle, grey over brown
  { const g = patch((u, v, o) => { const x = (u - 0.5) * 1.12, z = lerp(z0, F + 0.09, v), k = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 1.05 + 0.02)); o.set(x, 0.062 + 0.05 * Math.pow(Math.max(0, k), 0.7) * (0.8 + 0.3 * wob(x * 2, z * 4, 2)), z); }, 12, 6, { dir: [0, 1, 0] }); P.push(paint(shade(g, (x, y, z) => 0.55 + 6 * (y - 0.062) + 0.12 * wob(x * 7, z * 9, 5)), '#8d867c')); }
  // iron: two dogs and a low basket front
  const iron = '#2c2a29', bar = (r0: number, l: number, x: number, y: number, z: number, rx = 0, rz = 0) => P.push(paint(at(new THREE.CylinderGeometry(r0, r0, l, 6), x, y, z, rx, 0, rz), iron)); for (const y of [0.15, 0.21]) bar(0.008, 0.76, 0, y, F + 0.06, 0, Math.PI / 2); for (let i = 0; i < 7; i++) bar(0.006, 0.16, -0.33 + i * 0.11, 0.15, F + 0.06);
  for (const s of [-1, 1]) { P.push(paint(at(turned([[0.03, 0, 1], [0.034, 0.012], [0.016, 0.03], [0.013, 0.2], [0.018, 0.23], [0.012, 0.25], [0.012, 0.34, 1], [0.026, 0.352], [0.03, 0.375], [0.02, 0.398], [0, 0.402, 1]], Math.max(e, 1.5e-3)), s * 0.4, 0.06, F + 0.045), iron)); bar(0.011, 0.32, s * 0.3, 0.1, F + 0.21, Math.PI / 2); }
  return P;
}
/** The wall above the arch, cut to its curve (a strip from the curve up to `top`). */
function archCut(half: number, spring: number, top: number, cy: number, R: number, z: number) { const n = 16, pos: number[] = [], nor: number[] = [], ix: number[] = []; for (let i = 0; i <= n; i++) { const x = lerp(-half, half, i / n), y = Math.max(spring, cy + Math.sqrt(Math.max(0, R * R - x * x))); pos.push(x, Math.min(y, top), z, x, top, z); nor.push(0, 0, -1, 0, 0, -1); if (i) { const b = i * 2 - 2; ix.push(b, b + 1, b + 3, b, b + 3, b + 2); } } return projectUV(mesh(pos, nor, ix), 0.9); }
/** Make every triangle face the way its normals say. */
function fixWinding(g: THREE.BufferGeometry) { const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, ix = g.index!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(); for (let t = 0; t < ix.count; t += 3) { a.fromBufferAttribute(P, ix.getX(t)); b.fromBufferAttribute(P, ix.getX(t + 1)).sub(a); c.fromBufferAttribute(P, ix.getX(t + 2)).sub(a); if (b.cross(c).dot(n.fromBufferAttribute(N, ix.getX(t))) < 0) { const q = ix.getX(t + 1); ix.setX(t + 1, ix.getX(t + 2)); ix.setX(t + 2, q); } } return g; }
/** Hearthstone: three slabs of blue stone, worn hollow where people stand, a brick edge to the boards. */
export function hearthstone(w: number, d: number, h: number): Piece[] {
  const P: Piece[] = [], cut = [-w / 2 + 0.07, -w * 0.19, w * 0.17, w / 2 - 0.07], Z = -d + 0.07;
  for (let i = 0; i < 3; i++) { const a = cut[i] + 0.004, b = cut[i + 1] - 0.004, g = patch((u, v, o) => { const x = lerp(a, b, u), z = lerp(0, Z, v), k = Math.exp(-((x / 0.55) ** 2) - (((z + 0.86) / 0.16) ** 2)), rim = Math.min(u, 1 - u) * (b - a); o.set(x, h - 0.007 * k - 0.004 * (1 - sst(rim, 0, 0.012)), z); }, 8, 6, { dir: [0, 1, 0], us: [0, 0.02, 0.2, 0.35, 0.5, 0.65, 0.8, 0.98, 1] }); P.push(stone(shade(g, (x, _y, z) => lerp(0.62, 1, sst(-z, 0.42, 0.62)) * (0.97 + 0.05 * wob(x * 2, z * 3, i))), ['#6f777b', '#777d7e', '#6a7276'][i])); }
  P.push(stone(at(new THREE.BoxGeometry(w - 0.02, h - 0.006, d - 0.02), 0, (h - 0.006) / 2, -d / 2), '#262422'));
  const r = rng(9), row = (n: number, len: number, put: (t: number, g: THREE.BufferGeometry) => THREE.BufferGeometry) => { for (let i = 0; i < n; i++) P.push(stone(put((i + 0.5) / n, brick(len / n - 0.007, h + 0.002 * r(), 0.064)), new THREE.Color(BRICKS[Math.floor(r() * 7)]).multiplyScalar(0.86 + 0.2 * r()))); };
  row(17, w, (t, g) => at(g, lerp(-w / 2, w / 2, t), h / 2, -d + 0.034)); for (const s of [-1, 1]) row(6, d - 0.07, (t, g) => at(g, s * (w / 2 - 0.034), h / 2, -t * (d - 0.07), 0, Math.PI / 2));
  return P;
}
/** The bressummer: one oak log squared with an adze, bark edge below, resting on curved braces. Shelf top at y. */
export function bressummer(w: number, d: number, y: number): Piece[] {
  const P: Piece[] = [], th = 0.165, wood = '#6b4a2f', nx = 34, low = (x: number) => 0.014 * Math.sin(x * 2.1 + 0.6) + 0.007 * Math.sin(x * 6.7), adze = (x: number, v: number) => { const q = x / 0.13 + 0.35 * Math.sin(v * 9), f = q - Math.floor(q); return 0.006 * (4 * (f - 0.5) ** 2 - 1) + 0.0025 * wob(x * 3, v, 4); };
  // front: scalloped by the adze, rolls over into the bark edge
  const front = patch((u, v, o) => { const x = (u - 0.5) * w, b = low(x), t = v; const yy = lerp(y - th + b, y, t), roll = 1 - sst(t, 0, 0.22), lip = sst(t, 0.93, 1); o.set(x, yy, -d + 0.035 * roll * roll + 0.008 * lip - adze(x, t) * (1 - roll) * (1 - lip)); }, nx, 0, { vs: [0, 0.06, 0.16, 0.3, 0.55, 0.8, 0.94, 1], dir: [0, 0, -1] });
  P.push(timber(shade(front, (x, yy) => lerp(0.78, 1.04, sst(yy, y - th, y - th * 0.55)) * (1 + adze(x, 0.5) * 14)), wood, 0));
  P.push(timber(patch((u, v, o) => { const x = (u - 0.5) * w; o.set(x, y - 0.0005 - 0.0015 * (1 + wob(x * 2, v * 3, 8)), lerp(0, -d + 0.008, v)); }, 12, 2, { dir: [0, 1, 0] }), shadeOf(wood, 1.06), 0));
  P.push(timber(shade(patch((u, v, o) => { const x = (u - 0.5) * w; o.set(x, y - th + low(x), lerp(0, -d + 0.035, v)); }, nx, 1, { dir: [0, -1, 0] }), () => 0.6), shadeOf(wood, 0.8), 0));
  for (const s of [-1, 1]) P.push(timber(at(new THREE.PlaneGeometry(d - 0.012, th - 0.012).rotateY(s * Math.PI / 2), s * w / 2, y - th / 2 + 0.004, -d / 2 + 0.002), shadeOf(wood, 0.8), 0)); // end grain
  // braces: grown crooked, not bent
  for (const s of [-1, 1]) { const g = patch((u, v, o) => { const a = u * Math.PI / 2, k = v * 4, side = Math.floor(k) % 4, f = k - Math.floor(k), wd = 0.058, t = 0.05 + 0.018 * Math.sin(u * Math.PI); const c: [number, number][] = [[-wd, -t], [wd, -t], [wd, t], [-wd, t]], p = c[side], q = c[(side + 1) % 4], a0 = lerp(p[0], q[0], f), b0 = lerp(p[1], q[1], f); const Rz = 0.5, Ry = 0.44, z = -0.03 - Rz * (1 - Math.cos(a)), yy = y - th - Ry * (1 - Math.sin(a)) + 0.01, nz = Math.cos(a) * -1, ny = -Math.sin(a) * 0 - 0.0; void nz; void ny; o.set(s * (w / 2 - 0.17) + a0, yy + b0 * Math.sin(a) * -1, z + b0 * Math.cos(a)); }, 9, 0, { vs: [0, 0.2499, 0.2501, 0.4999, 0.5001, 0.7499, 0.7501, 0.9999], e: 1e-5 }); P.push(timber(shade(g, (_x, yy) => lerp(1, 0.7, sst(yy, y - th - 0.12, y - th))), wood, 1));
    P.push(timber(at(softBox(0.15, 0.62, 0.05, 0.008, 1), s * (w / 2 - 0.17), y - th - 0.3, -0.024), wood, 1)); }
  return P;
}
/** The breast above: plaster on a slight batter, smoked above the beam, with a small coved head. */
export function breast(w0: number, w1: number, d: number, y0: number, y1: number): Piece[] {
  const smoke = (x: number, y: number) => 1 - 0.26 * Math.exp(-((x / 0.62) ** 2)) * (1 - sst(y, y0, y0 + 0.95)) - 0.1 * (1 - sst(y, y0, y0 + 0.14)), W = (y: number) => lerp(w0, w1, sst(y, y0, y1)) / 2, D = (y: number) => lerp(d, d * 0.82, (y - y0) / (y1 - y0));
  const P = [plaster(shade(patch((u, v, o) => { const y = lerp(y0, y1, v); o.set((u * 2 - 1) * (W(y) - 0.02), y, -D(y) - 0.002 * wob(u * 5, v * 4, 3)); }, 10, 7, { dir: [0, 0, -1] }), smoke), '#e7dabd')];
  for (const s of [-1, 1]) { P.push(plaster(patch((u, v, o) => { const y = lerp(y0, y1, v), a = u * Math.PI / 2; o.set(s * (W(y) - 0.02 + 0.02 * Math.sin(a)), y, -D(y) + 0.02 - 0.02 * Math.cos(a)); }, 3, 5, { dir: [s * 0.7, 0, -0.7] }), '#e3d5b7')); P.push(plaster(patch((u, v, o) => { const y = lerp(y0, y1, v); o.set(s * W(y), y, lerp(-D(y) + 0.02, 0, u)); }, 1, 5, { dir: [s, 0, 0] }), '#dccdad')); }
  return P;
}
/** A split or round log, partly burnt: bark ridges, rings at the ends, black and cracked in the middle. Along x. */
export function burntLog(len: number, r0: number, seed: number, burn: number, split = false): { log: Piece[]; glow: THREE.BufferGeometry } {
  const f = (u: number, v: number, o: THREE.Vector3, k = 1) => { const x = (u - 0.5) * len, a = v * Math.PI * 2, eat = burn * Math.exp(-((x / (len * 0.24)) ** 2)), flat = split && Math.sin(a) > 0.35 ? 0.35 / Math.sin(a) : 1, R = r0 * flat * (1 - 0.3 * eat) * (1 + 0.07 * Math.sin(a * 7 + seed + x * 4) * (1 - eat) + 0.09 * wob(x * 9, a, seed) * (0.4 + eat)); o.set(x, Math.sin(a) * R * k + r0 * 0.25 * Math.sin(x * 3 + seed) * 0.4, Math.cos(a) * R * k); };
  const g = patch((u, v, o) => f(u, v, o), 12, 10, { closeV: true }), black = (x: number) => sst(burn * Math.exp(-((x / (len * 0.27)) ** 2)) + 0.12 * wob(x * 12, seed, 2), 0.18, 0.5); const P = [paint(shade(g, (x, y, z) => lerp(1, 0.17, black(x)) * (0.86 + 0.22 * wob(x * 6, Math.atan2(y, z) * 3, seed))), split ? '#a57c50' : '#77604a')];
  for (const s of [-1, 1]) { const c = patch((u, v, o) => { f(s > 0 ? 1 : 0, v, o, Math.max(0.001, u)); }, 3, 10, { closeV: true, dir: [s, 0, 0] }); P.push(paint(shade(c, (_x, y, z) => { const q = Math.hypot(y, z) / r0; return 0.86 + 0.14 * Math.sin(q * 26) - 0.2 * sst(q, 0.8, 1); }), '#c49a66')); }
  // embers show through the cracks on the underside
  const gl = patch((u, v, o) => f(0.24 + u * 0.52, 0.5 + v * 0.5, o, 1.03), 9, 5), N = gl.attributes.position.count, c = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const x = gl.attributes.position.getX(i), y = gl.attributes.position.getY(i), h = Math.max(0, wob(x * 14, y * 30, seed) * 0.8 + 0.25) * burn * Math.exp(-((x / (len * 0.2)) ** 2)) * sst(-y, -0.01, r0); c[i * 3] = h * 1.0; c[i * 3 + 1] = h * h * 0.42; c[i * 3 + 2] = h * h * h * 0.1; } gl.setAttribute('color', new THREE.BufferAttribute(c, 3)); return { log: P, glow: gl };
}

// ---------------------------------------------------------------------------------------------- the frame of the house
/** A squared beam along x with chamfers that stop short of its ends, a little sag and the marks of the adze. Top at y = 0. */
export function beamParts(len: number, w: number, h: number, wood: Col, seed: number, sag = 0.02, stop = 0.45): Piece[] {
  const ch = 0.028, r = rng(seed), ph = r() * 9, dip = (x: number) => -sag * (1 - (2 * x / len) ** 2), n = Math.max(6, Math.round(len / 0.9)), xs = [0, stop / len, (stop + 0.09) / len, ...Array.from({ length: n - 1 }, (_, i) => lerp((stop + 0.09) / len, 1 - (stop + 0.09) / len, (i + 1) / n)), 1 - (stop + 0.09) / len, 1 - stop / len, 1];
  const c = (u: number) => ch * sst(Math.min(u, 1 - u) * len, stop, stop + 0.09) + 0.004, wv = (u: number, k: number) => 0.004 * Math.sin(u * len * 3.1 + ph + k), P: Piece[] = [];
  const face = (a: (u: number, v: number, o: THREE.Vector3) => void, dir: [number, number, number], k: number) => P.push(timber(shade(patch(a, 0, 1, { us: xs, dir }), (x) => k * (0.96 + 0.06 * Math.sin(x * 5 + ph))), wood, 0));
  for (const s of [-1, 1]) { face((u, v, o) => { const x = (u - 0.5) * len; o.set(x, lerp(0, -h + c(u), v) + dip(x), s * (w / 2 + wv(u, s))); }, [0, 0, s], 0.92); face((u, v, o) => { const x = (u - 0.5) * len; o.set(x, lerp(-h + c(u), -h, v) + dip(x), s * (w / 2 + wv(u, s) - v * c(u))); }, [0, -0.7, s * 0.7], 0.96); }
  face((u, v, o) => { const x = (u - 0.5) * len; o.set(x, -h + dip(x), lerp(-(w / 2 + wv(u, -1) - c(u)), w / 2 + wv(u, 1) - c(u), v)); }, [0, -1, 0], 0.86); return P;
}
/** "Sleutelstuk": the sole-piece under a main beam, carved with an ogee and a pearl, on a stone corbel. Wall at x = 0, runs to +x, top at y = 0. */
export function solePiece(len: number, w: number, h: number, e: number, wood: Col): Piece[] {
  const cut: Pt[] = [[0, -h - 0.02, 1], [len * 0.42, -h - 0.02, 1], [len * 0.45, -h + 0.01, 1], [len * 0.5, -h + 0.012, 1], [len * 0.58, -h * 0.62], [len * 0.74, -h * 0.5], [len * 0.86, -h * 0.42], [len * 0.95, -h * 0.2], [len, -0.03, 1], [len, 0, 1]], Q = profile(cut, Math.max(e, 1.5e-3)), P: Piece[] = [], pos: number[] = [], nor: number[] = [], ix: number[] = [];
  for (const { p, n } of Q) for (const s of [-1, 1]) { pos.push(p[0], p[1], s * w / 2); nor.push(n[0], n[1], 0); } for (let i = 0; i + 1 < Q.length; i++) { const a = i * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); } const under = fixWinding(mesh(pos, nor.map((v) => v), ix)); { const N = under.attributes.normal; if (N.getY(2) > 0) for (let i = 0; i < N.array.length; i++) N.array[i] *= -1; fixWinding(under); } P.push(timber(under, shadeOf(wood, 0.92), 0));
  for (const s of [-1, 1]) { const q: number[] = [], m: number[] = [], t: number[] = []; Q.forEach(({ p }) => { q.push(p[0], p[1], s * w / 2, p[0], 0, s * w / 2); m.push(0, 0, s, 0, 0, s); }); for (let i = 0; i + 1 < Q.length; i++) { const a = i * 2; t.push(a, a + 1, a + 3, a, a + 3, a + 2); } P.push(timber(fixWinding(mesh(q, m, t)), wood, 0)); for (const x of [len * 0.22, len * 0.62]) P.push(timber(at(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 7).rotateX(Math.PI / 2), x, -h * 0.28, s * (w / 2 + 0.004)), shadeOf(wood, 0.6), 2)); }
  P.push(stone(at(softBox(0.24, 0.17, w + 0.08, 0.025, 2), 0.1, -h - 0.105, 0), '#b9ad97'), stone(at(softBox(0.15, 0.1, w - 0.02, 0.03, 2), 0.06, -h - 0.23, 0), '#ab9f8a')); return P;
}
/** Architrave round an opening in a wall, with a plain backband and small plinth blocks; its sill or floor is at y = 0. */
export function architrave(w: number, h: number, e: number, make: (g: THREE.BufferGeometry, k: 0 | 1) => Piece, plinth = false): Piece[] {
  const prof: Pt[] = [[0, 0, 1], [0.012, 0, 1], [0.014, 0.012], [0.02, 0.022, 1], [0.02, 0.07, 1], [0.03, 0.074, 1], [0.034, 0.09], [0.026, 0.1, 1], [0, 0.1, 1]], top = at(run(prof, w, e, 0), 0, h, 0), P = [make(mitreEnds(run(prof, w, e), w, 1, h), 0)]; void top;
  for (const s of [-1, 1]) P.push(make(at(mitreUp(run(prof, h, e), h, s), s * w / 2, h / 2, 0, 0, 0, 0), 1)); if (plinth) for (const s of [-1, 1]) P.push(make(at(softBox(0.115, 0.17, 0.04, 0.004, 1), s * (w / 2 + 0.053), 0.085, -0.018), 1)); return P;
}
function mitreEnds(g: THREE.BufferGeometry, w: number, _s: number, h: number) { const P = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const o = P.getY(i), x = P.getX(i); P.setXY(i, Math.sign(x) * (w / 2 + o), h + o); } return g; }
function mitreUp(g: THREE.BufferGeometry, h: number, s: number) { const P = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const o = P.getY(i), x = P.getX(i); P.setXY(i, s * o, x > 0 ? h / 2 + o : -h / 2); N.setXYZ(i, s * N.getY(i), 0, N.getZ(i)); } return s > 0 ? flip(g) : g; }
function flip(g: THREE.BufferGeometry) { return fixWinding(g); }
/** Inside shutters ("binnenluiken"), folded open against the reveal: two narrow panelled leaves on each side. Opening w × h, reveal depth d, room at −z. */
export function shutterLeaf(w: number, h: number, make: (g: THREE.BufferGeometry) => Piece): Piece[] {
  const st = 0.045, P: Piece[] = []; for (const [y0, y1] of [[st, h * 0.42], [h * 0.42 + st, h - st]] as const) { const a = w - 2 * st, b = y1 - y0; P.push(make(joined([[at(quad(-a / 2, 0, a / 2, b, 0.007), 0, y0, 0), 0.92], [at(quad(-a / 2, 0, a / 2, 0.012, 0.0065), 0, y1 - 0.012, 0), 0.6]]))); }
  P.push(make(joined([[quad(-w / 2, 0, -w / 2 + st, h, 0), 1], [quad(w / 2 - st, 0, w / 2, h, 0), 1], [quad(-w / 2 + st, 0, w / 2 - st, st, 0), 1], [quad(-w / 2 + st, h * 0.42, w / 2 - st, h * 0.42 + st, 0), 1], [quad(-w / 2 + st, h - st, w / 2 - st, h, 0), 1]])));
  P.push(make(at(new THREE.PlaneGeometry(0.024, h).rotateY(-Math.PI / 2), -w / 2, h / 2, 0.012)), make(at(new THREE.PlaneGeometry(0.024, h).rotateY(Math.PI / 2), w / 2, h / 2, 0.012))); return P;
}

// ---------------------------------------------------------------------------------------------- furniture and what people leave
/** "Bolpoottafel": four bulbous legs, a low stretcher all round for the feet, a thick top of three boards between cleats. */
export function bulbTable(o: { w: number; d: number; h: number; e: number; wood: Col }): Piece[] {
  const { w, d, h, e, wood } = o, P: Piece[] = [], ix = w / 2 - 0.2, iz = d / 2 - 0.12, t = 0.045, leg: Pt[] = [[0.05, 0, 1], [0.05, 0.05, 1], [0.034, 0.056, 1], [0.045, 0.075], [0.034, 0.095, 1], [0.05, 0.13], [0.078, 0.2], [0.082, 0.25], [0.06, 0.32], [0.036, 0.35, 1], [0.046, 0.362], [0.036, 0.376, 1], [0.05, 0.385], [0.05, 0.39, 1]];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { P.push(timber(at(softBox(0.1, 0.08, 0.1, 0.006, 1), sx * ix, 0.04, sz * iz), wood), timber(at(softBox(0.095, 0.1, 0.095, 0.004, 1), sx * ix, 0.15, sz * iz), wood), timber(at(turned(leg, e), sx * ix, 0.19, sz * iz), wood), timber(at(softBox(0.1, h - t - 0.57, 0.1, 0.004, 1), sx * ix, (h - t + 0.57) / 2, sz * iz), wood), timber(at(turned([[0.03, 0, 1], [0.036, 0.01], [0.03, 0.025, 1]], e), sx * ix, 0.078, sz * iz), wood)); }
  for (const s of [-1, 1]) { P.push(timber(at(softBox(2 * ix - 0.09, 0.055, 0.075, 0.006, 1), 0, 0.15, s * iz), shadeOf(wood, 0.95), 0), timber(at(softBox(0.075, 0.055, 2 * iz - 0.09, 0.006, 1), s * ix, 0.15, 0), shadeOf(wood, 0.95), 2), timber(at(softBox(2 * ix - 0.09, 0.11, 0.028, 0.004, 1), 0, h - t - 0.06, s * (iz + 0.02)), shadeOf(wood, 0.94), 0), timber(at(softBox(0.028, 0.11, 2 * iz - 0.09, 0.004, 1), s * (ix + 0.02), h - t - 0.06, 0), shadeOf(wood, 0.94), 2)); }
  const r = rng(3); for (let i = 0; i < 3; i++) P.push(timber(at(softBox(w - 0.2, t, d / 3 - 0.003, 0.005, 1), 0, h - t / 2 - 0.001 * r(), (i - 1) * d / 3), shadeOf(wood, 0.96 + 0.1 * r()), 0)); for (const s of [-1, 1]) P.push(timber(at(softBox(0.1, t + 0.001, d + 0.006, 0.006, 1), s * (w / 2 - 0.05), h - t / 2, 0), shadeOf(wood, 0.92), 2)); return P;
}
/** Enamelled lamp over the table: green outside, white inside, on a brass rod. Hangs from y = 0 down. */
export function pendant(drop: number, r: number, color: Col, e: number): { body: Piece[]; bowl: THREE.BufferGeometry } {
  const out: Pt[] = [[r, 0, 1], [r * 1.005, 0.006], [r * 0.98, 0.014, 1], [r * 0.93, 0.07], [r * 0.7, 0.15], [r * 0.36, 0.205], [r * 0.17, 0.235, 1], [0.03, 0.25, 1], [0.03, 0.3, 1]], inn: Pt[] = [[0.02, 0.212, 1], [r * 0.34, 0.196], [r * 0.68, 0.142], [r * 0.915, 0.066], [r * 0.985, 0.002, 1]];
  return { body: [glazed(at(turned(out, e), 0, -drop, 0), color), brass(at(turned([[0.007, 0, 1], [0.007, drop - 0.3, 1]], e), 0, -drop + 0.3, 0)), brass(at(turned([[0.0, -0.05, 1], [0.05, -0.045], [0.055, -0.01], [0.055, 0, 1]], e), 0, 0, 0)), brass(at(turned([[0.032, 0, 1], [0.036, 0.012], [0.032, 0.024, 1], [0.02, 0.06, 1]], e), 0, -drop + 0.29, 0))], bowl: at(turned(inn, e), 0, -drop, 0) };
}
/** Walking boot, left foot toward −z (mirror for the right); worn, laces undone, the shaft fallen a little open. */
export function boot(side: 1 | -1, e: number, leather: Col): Piece[] {
  const S = round(0.05, e * 2, 10, 18), P: Piece[] = []; // sections along the foot, then up the leg: centre z,y; half width; half height; lean
  const K = [[-0.165, 0.045, 0.012, 0.02, 0], [-0.155, 0.05, 0.034, 0.034, 0], [-0.12, 0.054, 0.047, 0.04, 0], [-0.07, 0.06, 0.049, 0.048, 0.15], [-0.02, 0.074, 0.044, 0.062, 0.45], [0.03, 0.105, 0.042, 0.068, 0.95], [0.055, 0.15, 0.042, 0.06, 1.35], [0.065, 0.2, 0.046, 0.057, 1.52], [0.07, 0.235, 0.052, 0.06, 1.6]], at5 = (u: number, k: number) => { const x = u * (K.length - 1), i = Math.min(K.length - 2, Math.floor(x)), f = x - i; return lerp(K[i][k], K[i + 1][k], f * f * (3 - 2 * f)); };
  const g = patch((u, v, o) => { const a = v * Math.PI * 2, z = at5(u, 0), y = at5(u, 1), hw = at5(u, 2), hh = at5(u, 3), ln = at5(u, 4), c = Math.cos(a), s = Math.sin(a); let py = s * hh; if (ln < 0.5 && py < 0) py = Math.max(py, -(y - 0.022)); o.set(c * hw + side * 0.006 * Math.sin(u * 3) * (1 - u), Math.max(0.022, y + py * Math.cos(ln)), z + py * Math.sin(ln) * (s > 0 ? -1 : -1)); }, 18, S, { closeV: true });
  P.push(paint(shade(g, (_x, y, z) => 0.72 + 0.3 * sst(y, 0.02, 0.1) - 0.12 * sst(-z, 0.1, 0.16)), leather)); P.push(paint(at(patch((u, v, o) => { const a = u * Math.PI * 2, z = Math.cos(a), x = Math.sin(a), n = 0.042 + 0.012 * (z > 0 ? 0.2 : 1) * Math.abs(z); o.set(x * n * (v ? 1.06 : 1.06) + 0, v * 0.024, -0.045 + z * -0.125 * 1.02); }, 16, 1, { closeU: true }), 0, 0, 0), '#2b2521')); P.push(paint(at(turned([[0.043, 0, 1], [0.05, 0.004], [0.052, 0.014], [0.045, 0.02], [0.038, 0.012, 1]], e).scale(1, 1, 1.12), 0, 0.226, 0.07), '#4b3a2c')); for (let i = 0; i < 5; i++) P.push(paint(at(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 4).rotateZ(Math.PI / 2 + (i % 2 ? 0.25 : -0.25)), 0, 0.118 + i * 0.024, -0.026 + i * 0.012 - (i < 1 ? 0.012 : 0)), '#c0a878')); return P;
}
/** A shed antler, as found: one beam, five tines. Lies in the xz plane. */
export function antler(e: number, s = 1): Piece[] {
  const V = THREE.Vector3, tine = (pts: [number, number, number][], r0: number, r1: number) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new V(...p).multiplyScalar(s))), fr = c.computeFrenetFrames(12), n = 12; const g = patch((u, v, o) => { const i = Math.min(n, Math.round(u * n)), p = c.getPoint(u), a = v * Math.PI * 2, r = lerp(r0, r1, u ** 1.3) * s * (1 + 0.08 * Math.sin(a * 4 + u * 9)); o.copy(p).addScaledVector(fr.normals[i], Math.cos(a) * r).addScaledVector(fr.binormals[i], Math.sin(a) * r); }, n, 7, { closeV: true, e: 1e-4 }); return paint(shade(g, (x, y, z) => 0.78 + 0.35 * sst(Math.hypot(x, z) / s, 0.2, 0.75) + 0.06 * wob(x * 20, z * 20, y)), '#8a6d4b'); }; void e;
  return [tine([[0, 0.03, 0], [0.14, 0.05, 0.06], [0.32, 0.07, 0.07], [0.5, 0.06, -0.02], [0.62, 0.05, -0.16]], 0.022, 0.007), tine([[0.03, 0.035, 0.01], [0.06, 0.07, -0.08], [0.04, 0.12, -0.17]], 0.013, 0.003), tine([[0.1, 0.045, 0.045], [0.16, 0.08, -0.03], [0.17, 0.13, -0.12]], 0.011, 0.003), tine([[0.3, 0.068, 0.07], [0.36, 0.09, -0.02], [0.37, 0.13, -0.1]], 0.012, 0.003), tine([[0.5, 0.06, -0.02], [0.58, 0.08, 0.02], [0.68, 0.11, 0.02]], 0.01, 0.003), paint(at(turned([[0, 0, 1], [0.02 * s, 0.002], [0.032 * s, 0.01], [0.022 * s, 0.018, 1]], 1.5e-3).rotateZ(-Math.PI / 2), -0.012 * s, 0.03 * s, 0), '#6f563c')];
}
/** Field glasses standing on their eyepieces. */
export const fieldGlasses = (e: number): Piece[] => { const P: Piece[] = []; for (const s of [-1, 1]) { P.push(paint(at(turned([[0, 0, 1], [0.017, 0, 1], [0.019, 0.006], [0.015, 0.02, 1], [0.021, 0.024], [0.026, 0.05], [0.027, 0.09, 1], [0.03, 0.094, 1], [0.031, 0.128], [0.029, 0.132, 1], [0.024, 0.126, 1], [0, 0.12, 1]], e), s * 0.034, 0, 0), '#2e2c28'), brass(at(turned([[0.0275, 0, 1], [0.0285, 0.003], [0.0275, 0.006, 1]], e), s * 0.034, 0.088, 0))); } P.push(paint(at(softBox(0.05, 0.045, 0.014, 0.004, 1), 0, 0.062, 0), '#2e2c28'), brass(at(turned([[0, 0, 1], [0.008, 0, 1], [0.008, 0.03, 1], [0, 0.03, 1]], e), 0, 0.05, 0))); return P; };
/** A turned playing piece and a die. */
export const pawn = (c: Col, e: number): Piece[] => [glazed(turned([[0, 0, 1], [0.011, 0, 1], [0.012, 0.004], [0.007, 0.011], [0.0045, 0.02], [0.006, 0.024], [0.0085, 0.031], [0.006, 0.038], [0, 0.04, 1]], e), c)];
export const die = (): Piece[] => [paint(at(softBox(0.013, 0.013, 0.013, 0.002, 1), 0, 0.0065, 0), '#efe6cf')];
/** A tumbler, and a stoppered decanter: thick old glass, painted rather than transparent (nothing here is worth a transparent pass). */
export const tumbler = (c: Col, e: number): Piece[] => [glazed(turned([[0, 0, 1], [0.027, 0, 1], [0.029, 0.004], [0.034, 0.085], [0.0335, 0.0865], [0.0315, 0.085, 1], [0.027, 0.014, 1], [0, 0.012, 1]], e), c)];
/** A wool blanket thrown over a sofa back: hangs unevenly, one corner lower, edges with a stitched border. Back runs along x at height y, thickness t. */
export function blanket(o: { w: number; y: number; t: number; front: number; behind: number; color: Col; band: Col; e: number }): Piece[] {
  const { w, y, t, front, behind } = o, L = front + t + behind, f = (u: number, v: number, out: THREE.Vector3) => { const x0 = (u - 0.5) * w, s = v * (L + 0.1 * (u - 0.5)) - 0.05 * Math.sin(u * 7), hang = (d: number) => 1 - Math.exp(-d * 5), fold = Math.sin(u * 17 + 1.3 * Math.sin(v * 4)) * 0.016 + Math.sin(u * 31 + 2) * 0.005; let z: number, yy: number;
    if (s < front) { const d = front - s; z = -t / 2 - 0.016 - fold * hang(d) * 1.1 - 0.1 * sst(d, 0.12, front); yy = y - d; } else if (s < front + t) { const q = (s - front) / t; z = lerp(-t / 2 - 0.016, t / 2 + 0.016, q); yy = y + 0.02 * Math.sin(Math.PI * q) + 0.004 * fold; } else { const d = s - front - t; z = t / 2 + 0.016 + fold * hang(d); yy = y - d; } out.set(x0 + 0.05 * Math.sin(v * 5) * (u - 0.3) + 0.012 * Math.cos(u * 17) * Math.min(1, Math.abs(yy - y) * 5), yy, z); };
  const at1 = [0, 0.05, 0.1, 0.9, 0.95, 1], P: Piece[] = [], vs = Array.from({ length: 19 }, (_, i) => i / 18); for (let i = 0; i < 5; i++) for (const back of [0, 1]) { const n = i === 2 ? 20 : 2, g = patch(f, 0, 0, { us: Array.from({ length: n + 1 }, (_, k) => lerp(at1[i], at1[i + 1], k / n)), vs }), N = g.attributes.normal; let up = 0; for (let k = 0; k < N.count; k++) up += N.getY(k); if ((up < 0) !== !!back) { const ix = g.index!; for (let q = 0; q < ix.count; q += 3) { const a = ix.getX(q + 1); ix.setX(q + 1, ix.getX(q + 2)); ix.setX(q + 2, a); } for (let k = 0; k < N.array.length; k++) N.array[k] *= -1; } P.push(cloth(shade(g, (x, _y, z) => (back ? 0.6 : 1) * (0.9 + 0.12 * Math.sin((x / w + 0.5) * 17) * (Math.abs(z) > t / 2 ? 1 : 0))), i === 1 || i === 3 ? o.band : o.color)); } return P;
}
/** The loose fringe at the end of a rug, along x. */
export function fringe(w: number, n: number, color: Col): Piece[] { const pos: number[] = [], nor: number[] = [], ix: number[] = [], r = rng(4); for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * w - w / 2, l = 0.05 + 0.025 * r(), q = (r() - 0.5) * 0.016, b = pos.length / 3, h = w / n * 0.3; pos.push(x - h, 0.009, 0, x + h, 0.009, 0, x + q, 0.003, -l); for (let k = 0; k < 3; k++) nor.push(0, 1, 0); ix.push(b, b + 1, b + 2); } return [paint(fixWinding(mesh(pos, nor, ix)), color)]; }

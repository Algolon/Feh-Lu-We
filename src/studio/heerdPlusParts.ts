// VIS-03F, parts of living room E+: the same oak skeleton as E, but as the main beams of a floor with rooms above it instead
// of the frame of a barn. Squared, planed and finished by a joiner; the carving is the oak leaf of FLW-S3-001 (beam console).
import * as THREE from 'three';
import { softBox } from '../world/artkit';
import { patch, type Piece } from './sculpt';
import * as F from './families';
import * as V from './veluwe';

type Col = THREE.ColorRepresentation;
const lerp = THREE.MathUtils.lerp, sst = THREE.MathUtils.smoothstep;
/** Oak from the same tree as the hall's joinery, a shade lighter and not red. */
export const EIK = { frame: '#6b4d35', board: '#7a5f46', piece: '#6f4f35', pale: '#8a6846' };
/** Straight, quiet boards: beams and posts in sight are sawn on the quarter. */
export const quarter = (P: Piece[]) => { for (const p of P) p.g.userData.quarter = true; return P; };

/** Boards that were laid in one go and waxed ever since: much less difference from one to the next than in E. */
export const evened = (P: Piece[], col: Col, keep = 0.45) => { for (const p of P) { p.color = new THREE.Color(col).lerp(new THREE.Color(p.color), keep); const a = p.g.attributes.color?.array as Float32Array | undefined; if (a) for (let i = 0; i < a.length; i++) if (a[i] > 0.7) a[i] = 0.98 + (a[i] - 0.98) * keep; } return P; };

/** A post of the main beams: squared, chamfers that stop above the plinth and under the cap. */
export function pillar(h: number, s: number, wood: Col): Piece[] {
  const P: Piece[] = [], a = s / 2, ch = 0.018, ys = [0.17, 0.235, 0.255, h - 0.7, h - 0.68, h - 0.05], c = (y: number) => 0.002 + ch * sst(y, 0.235, 0.255) * (1 - sst(y, h - 0.7, h - 0.68));
  for (let k = 0; k < 4; k++) { const rot = (g: THREE.BufferGeometry) => g.rotateY(k * Math.PI / 2), vs = ys.map((y) => (y - ys[0]) / (ys[5] - ys[0])), at = (v: number) => lerp(ys[0], ys[5], v);
    P.push(F.timber(V.shade(rot(patch((u, v, o) => { const y = at(v), q = c(y); o.set(lerp(-a + q, a - q, u), y, a); }, 1, 0, { vs, dir: [0, 0, 1] })), (_x, y) => lerp(0.86, 1, sst(y, 0.15, 0.6))), wood, 1));
    P.push(F.timber(V.shade(rot(patch((u, v, o) => { const y = at(v), q = c(y); o.set(a - q * (1 - u), y, a - q * u); }, 1, 0, { vs, dir: [1, 0, 1] })), () => 1.12), wood, 1)); }
  const box = (w: number, hh: number, y: number, r = 0.006, k = 1) => P.push(F.timber(F.at(softBox(w, hh, w, r, 1), 0, y + hh / 2, 0), F.shadeOf(wood, k), 0));
  box(s + 0.05, 0.15, 0, 0.006, 0.92); box(s + 0.026, 0.028, 0.148, 0.01, 1.04); box(s + 0.034, 0.055, h - 0.055, 0.012, 1.02);
  return quarter(P);
}

/** After FLW-S3-001: a console of oak leaves, two and two along a rib, rolled up at the foot. Post at x = 0, runs to +x, top at y = 0. */
export function leafConsole(out: number, h: number, w: number, wood: Col): Piece[] {
  const P: Piece[] = [], x1 = out - 0.035, x0 = 0.042, y1 = -0.052, y0 = -h + 0.06, X = (f: number) => x1 - (x1 - x0) * Math.sin(f), Y = (f: number) => y0 + (y1 - y0) * Math.cos(f), T = (t: number) => t * Math.PI / 2;
  // side cheeks, a finger narrower than the leaf
  const n = 7; for (const s of [-1, 1]) P.push(F.timber(patch((u, v, o) => { const f = T(v); o.set(lerp(0, X(f), u), Y(f), s * w * 0.36); }, 1, n, { dir: [0, 0, s] }), F.shadeOf(wood, 0.8), 1));
  // the leaf: a rib, four pairs of lobes that bend towards the light, a groove between each pair
  const lobe = (u: number, t: number) => { const a = Math.abs(u), q = (t - 0.2 * a) * 4.4 + 0.35, f = q - Math.floor(q), bump = Math.sqrt(Math.max(0, 1 - ((f - 0.5) / 0.5) ** 2)); return bump * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, a * 0.95 + 0.12))) * (1 - 0.35 * a ** 6); };
  const edge = (t: number) => { const q = (t - 0.2) * 4.4 + 0.35, f = q - Math.floor(q); return (0.8 + 0.2 * Math.sin(Math.PI * f)) * (1 - 0.3 * t); };
  const g = patch((u, v, o) => { const s = u * 2 - 1, f = T(v), d = 0.006 + 0.026 * lobe(s, v) + 0.012 * Math.exp(-((s / 0.1) ** 2)) - 0.016 * s ** 4; o.set(X(f) + Math.sin(f) * d, Y(f) - Math.cos(f) * d, s * w / 2 * edge(v)); }, 8, 22, { dir: [0.7, -0.7, 0] });
  const N = g.attributes.position.count, k = new Float32Array(N * 3), nv = 23; for (let i = 0; i < N; i++) { const s = Math.floor(i / nv) / 8 * 2 - 1, v = (i % nv) / 22, q = 0.62 + 0.5 * lobe(s, v) + 0.18 * Math.exp(-((s / 0.12) ** 2)); k[i * 3] = k[i * 3 + 1] = k[i * 3 + 2] = Math.min(1.14, q); } g.setAttribute('color', new THREE.BufferAttribute(k, 3)); g.userData.keepColor = true; P.push(F.timber(g, wood, 1));
  P.push(F.timber(F.at(new THREE.CylinderGeometry(0.04, 0.04, w * 0.74, 12).rotateX(Math.PI / 2), x0 + 0.012, y0 - 0.018, 0), wood, 2), F.timber(F.at(new THREE.CylinderGeometry(0.018, 0.018, w * 0.8, 8).rotateX(Math.PI / 2), x0 + 0.012, y0 - 0.018, 0), F.shadeOf(wood, 0.8), 2));
  P.push(F.timber(F.at(softBox(out, 0.03, w + 0.02, 0.008, 1), out / 2, -0.015, 0), wood, 0), F.timber(F.at(softBox(out - 0.022, 0.024, w - 0.006, 0.008, 1), (out - 0.022) / 2, -0.041, 0), F.shadeOf(wood, 0.94), 0), F.timber(F.at(softBox(0.022, h, w * 0.86, 0.005, 1), 0.011, -h / 2, 0), F.shadeOf(wood, 0.88), 1));
  return P;
}

/** Low panelling with the hall's rail height: wide quiet panels, painted. Wall at z = 0, room at −z. */
export function dado(len: number, hi: number, col: Col): Piece[] {
  const e = 1.4e-3, n = Math.max(1, Math.round(len / 0.98)), pw = len / n, P: Piece[] = [], G = (k: number) => F.shadeOf(col, k);
  for (let i = 0; i < n; i++) for (const p of F.panel(pw, hi - 0.16, e, (g) => F.paint(g, G(1)), { stile: 0.075, depth: 0.01 })) { F.at(p.g, -len / 2 + pw * (i + 0.5), 0.14 + (hi - 0.16) / 2, -0.02); P.push(p); }
  P.push(F.paint(F.run([[0.02, 0, 1], [0.038, 0, 1], [0.038, 0.11, 1], [0.03, 0.128], [0.027, 0.14, 1], [0.02, 0.145, 1]], len, e), G(0.86)), F.paint(F.at(F.run([[0.02, -0.04, 1], [0.028, -0.038, 1], [0.032, -0.022], [0.046, -0.012, 1], [0.054, -0.01, 1], [0.056, 0.002], [0.05, 0.01], [0, 0.012, 1]], len, e), 0, hi, 0), G(1.05)));
  return P;
}

export const NOOK = { w: 4.7, d: 1.0, a0: -1.08, a1: 1.08, y0: 0.44, y1: 2.16 };
const SP = ['#6b3a33', '#43505a', '#5f6748', '#94703f', '#51372a', '#a59372', '#3f4c45', '#7d5138', '#5a4656'];
/** One wall of joinery next to the library door: books left and right, between them a deep seat with its own light. Front plane z = 0, back at +d. */
export function nook(h: number, green: Col): Piece[] {
  const { w, d, a0, a1, y0, y1 } = NOOK, P: Piece[] = [], e = 1.4e-3, L = -w / 2, R = w / 2, st = 0.11, G = (g: THREE.BufferGeometry, k = 1) => F.paint(g, F.shadeOf(green, k)), bx = (xa: number, xb: number, ya: number, yb: number, za: number, zb: number, k = 1) => P.push(G(F.at(softBox(xb - xa, yb - ya, zb - za, 0.005, 1), (xa + xb) / 2, (ya + yb) / 2, (za + zb) / 2), k));
  const top = h - 0.34, low = 0.78, sh = 0.31; // underside of the frieze, top of the cupboards, depth of the shelves
  bx(L, R, 0, 0.12, -0.012, 0.03, 0.72); bx(L, R, top, h, 0, 0.04); for (const x of [L, a0 - st, a1, R - st]) { bx(x, x + st, 0.12, top, -0.006, 0.04, 1.03); bx(x - 0.008, x + st + 0.008, top - 0.045, top, -0.018, 0.03, 1.07); }
  P.push(G(F.at(F.run([[0, 0, 1], [0.012, 0, 1], [0.016, 0.012], [0.04, 0.04], [0.062, 0.07], [0.066, 0.09, 1], [0, 0.09, 1]], w + 0.02, e), 0, h - 0.092, 0), 1.08), G(F.at(F.run([[0, 0, 1], [0.012, 0.004], [0.016, 0.014], [0.012, 0.026], [0, 0.03, 1]], w, e), 0, top + 0.02, 0), 1.06));
  for (const g of F.panel(w - 0.02, 0.2, e, (g) => G(g, 0.98), { stile: 0.05, depth: 0.008 })) { F.at(g.g, 0, top + 0.15, -0.002); P.push(g); }
  P.push(G(patch((u, v, o) => o.set(L + 0.002, lerp(0, h, v), lerp(0.02, d, u)), 1, 1, { dir: [-1, 0, 0] }), 0.8)); // the side that shows beside the window
  P.push(G(patch((u, v, o) => o.set(R - 0.002, lerp(0, h, v), lerp(0.02, d, u)), 1, 1, { dir: [1, 0, 0] }), 0.9));
  // cupboards under, open shelves above
  let n = 0; const r = V.rng(41); for (const [xa, xb] of [[L + st, a0 - st], [a1 + st, R - st]] as const) { const m = (xa + xb) / 2; bx(xa, xb, low - 0.03, low, -0.02, sh, 1.05);
    for (const [p, q] of [[xa, m], [m, xb]] as const) { for (const g of F.panel(q - p - 0.006, low - 0.165, e, (g) => G(g, 0.99), { stile: 0.065, depth: 0.01 })) { F.at(g.g, (p + q) / 2, 0.128 + (low - 0.165) / 2, 0.004); P.push(g); } P.push(F.brass(F.at(F.knob(e), p === xa ? q - 0.04 : p + 0.04, 0.6, 0.003), '#8f7440')); }
    P.push(F.paint(V.shade(patch((u, v, o) => o.set(lerp(xa, xb, u), lerp(low, top, v), sh), 1, 4, { dir: [0, 0, -1] }), (_x, y) => 0.7 - 0.1 * sst(y, 2, top)), F.shadeOf(green, 0.72))); for (const [x, s] of [[xa, 1], [xb, -1]] as const) P.push(F.paint(V.shade(patch((u, v, o) => o.set(x, lerp(low, top, v), lerp(0.03, sh, u)), 2, 1, { dir: [s, 0, 0] }), (_x, _y, z) => lerp(1, 0.6, z / sh)), F.shadeOf(green, 0.86)));
    bx(xa, xb, top - 0.03, top, 0.012, sh, 0.8);
    const ys = [low, 1.17, 1.55, 1.92, 2.28], hs = [0.36, 0.35, 0.34, 0.33, top - 2.3]; for (let i = 0; i < 5; i++) { if (i) bx(xa, xb, ys[i] - 0.024, ys[i], 0.012, sh, 1); let x = xa + 0.02; const stop = xb - 0.03; // books by the hand's breadth, here and there a gap that somebody left
      while (x < stop) { if (r() < 0.085) { x += 0.05 + 0.12 * r(); continue; } if (r() < 0.05 && x < stop - 0.3) { let y = ys[i]; for (let q = 0; q < 3; q++) { const t = 0.025 + 0.015 * r(); P.push(F.paint(F.at(new THREE.BoxGeometry(0.24 - q * 0.02, t - 0.002, 0.17), x + 0.13, y + t / 2, 0.15, 0, 0.1 * (r() - 0.5), 0), F.shadeOf(SP[Math.floor(r() * 9)], 0.75))); y += t; } x += 0.28; n++; continue; }
        const t = 0.02 + 0.03 * r(), hh = Math.min(hs[i] - 0.03, 0.18 + 0.13 * r()), dd = 0.14 + 0.05 * r(), c = new THREE.Color(SP[Math.floor(r() * 9)]).lerp(new THREE.Color('#6a5540'), 0.35).multiplyScalar(0.62 + 0.3 * r()); if (x + t > stop) break; P.push(F.paint(F.at(new THREE.BoxGeometry(t - 0.002, hh, dd), x + t / 2, ys[i] + hh / 2, 0.07 + dd / 2 + 0.02 * r(), 0, 0, r() < 0.07 ? -0.1 : 0), c)); if (t > 0.036 && r() < 0.5) P.push(F.brass(F.at(new THREE.BoxGeometry(t - 0.001, 0.006, 0.002), x + t / 2, ys[i] + hh * 0.8, 0.07), '#8f7440')); x += t; } } } void n;
  // the seat: a box with two drawers, a mattress cushion, a panelled back; the opening ends in a flat arch
  bx(a0, a1, y0 - 0.05, y0 - 0.02, -0.025, 0.05, 1.06); for (const s of [-1, 1]) { const m = s * a1 / 2; for (const g of F.panel(a1 - 0.01, y0 - 0.185, e, (g) => G(g, 0.98), { stile: 0.055, depth: 0.01 })) { F.at(g.g, m, 0.125 + (y0 - 0.185) / 2, 0.006); P.push(g); } P.push(F.brass(F.at(F.knob(e), m, 0.27, 0.004), '#8f7440')); }
  { const q = 20, pos: number[] = [], nor: number[] = [], ix: number[] = [], yb = (t: number) => y1 - 0.13 * (t * 2 - 1) ** 2 - 0.02; for (let i = 0; i <= q; i++) { const x = lerp(a0, a1, i / q), y = yb(i / q); pos.push(x, y, 0.004, x, top, 0.004, x, y, 0.09); nor.push(0, 0, -1, 0, 0, -1, 0, -1, 0); pos.push(x, y, 0.004); nor.push(0, -1, 0); if (i) { const b = i * 4 - 4; ix.push(b, b + 1, b + 5, b, b + 5, b + 4, b + 3, b + 7, b + 6, b + 3, b + 6, b + 2); } } P.push(G(F.mesh(pos, nor, ix), 1.01)); }
  const inn = (g: THREE.BufferGeometry, k: (x: number, y: number, z: number) => number) => P.push(F.paint(V.shade(g, k), F.shadeOf(green, 1.12))), dim = (_x: number, y: number, z: number) => lerp(1, 0.68, sst(z, 0.05, d * 0.9)) * lerp(0.85, 1, sst(y, y0, y0 + 0.4)) * lerp(1, 0.8, sst(y, y1 - 0.25, y1 + 0.1));
  for (let i = 0; i < 3; i++) for (const g of F.panel((a1 - a0) / 3, y1 + 0.12 - y0, e, (g) => F.paint(g, F.shadeOf(green, 0.84)), { stile: 0.07, depth: 0.01 })) { F.at(g.g, lerp(a0, a1, (i + 0.5) / 3), (y1 + 0.12 + y0) / 2, d - 0.04); P.push(g); }
  for (const s of [-1, 1]) inn(patch((u, v, o) => o.set(s > 0 ? a1 : a0, lerp(y0 - 0.02, y1 + 0.12, v), lerp(0.03, d - 0.03, u)), 4, 3, { dir: [-s, 0, 0] }), dim); inn(patch((u, v, o) => o.set(lerp(a0, a1, u), y1 + 0.1, lerp(0.03, d - 0.03, v)), 2, 3, { dir: [0, -1, 0] }), (_x, _y, z) => lerp(0.66, 0.46, z / d));
  bx(a1 - 0.26, a1, 1.24, 1.262, 0.36, d - 0.05, 1.02); // a shelf for the lamp and the book
  P.push(F.cloth(F.at(softBox(a1 - a0 - 0.03, 0.12, d - 0.09, 0.045, 3), 0, y0 + 0.045, d / 2 - 0.005), '#7d6f52'));
  return P;
}

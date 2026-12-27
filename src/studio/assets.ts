// VIS-02B: three pieces, each as B (targeted refinement) and C (ambitious), from one parametric description.
// Local space: x right, y up, front = −z, origin on the floor in the middle. `q` is the sampling density (1 = quality ceiling).
import * as THREE from 'three';
import { artMats, softBox, lathe, projectUV } from '../world/artkit';
import { patch, curve2, cord, mitred, stuffedCushion, smoother, bakeOcclusion, faceOut, type Piece } from './sculpt';

const V = THREE.Vector3, sst = THREE.MathUtils.smoothstep;
const sgn = Math.sign, abs = Math.abs;
const N = (q: number, full: number, min: number) => Math.max(min, Math.round(full * q));
const moved = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(new V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V(1, 1, 1)));
const mirrorX = (g0: THREE.BufferGeometry) => { const g = g0.index ? g0.toNonIndexed() : g0.clone(); g.applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1)); for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) { const t = a.getComponent(i + 1, k); a.setComponent(i + 1, k, a.getComponent(i + 2, k)); a.setComponent(i + 2, k, t); } return g; };

export interface ChairOpts { w: number; d: number; color: THREE.ColorRepresentation; q: number; level: 'B' | 'C'; wood?: string; seats?: number; /** VIS-04A: how each seat cushion was sat on, left to right */ worn?: Wear[] }
/** Where somebody sits (−1…1 across and front to back), how deep the filling stays pressed (m), and the folds that run from there to the seams. */
export interface Wear { x: number; z: number; deep: number; folds: [x0: number, z0: number, x1: number, z1: number, depth: number, width: number][]; pucker: number; seed: number }
/** VIS-04A: foam is no cloth: a used seat is the stuffed cushion plus a hollow, gathers along the piping and a few folds, each with a cause. */
function wear(o: Wear, w: number, h: number, d: number) {
  const r = (k: number) => { const s = Math.sin(o.seed * 12.99 + k * 78.23) * 43758.5; return s - Math.floor(s); }, soft = (t: number, sd: number) => { const i = Math.floor(t), f = t - i, a = r(i + sd), b = r(i + 1 + sd); return a + (b - a) * f * f * (3 - 2 * f); };
  return (p: THREE.Vector3) => {
    const u = p.x / (w / 2), v = p.z / (d / 2), top = sst(p.y, h * 0.55, h * 0.92), eu = Math.max(0, (1 - abs(u)) * w / 2), ev = Math.max(0, (1 - abs(v)) * d / 2), ed = Math.min(eu, ev), s = (eu < ev ? p.z * sgn(u) + 3 : p.x * sgn(v) + 7) / 0.036;
    const hollow = -o.deep * Math.exp(-(((u - o.x) / 0.5) ** 2) - (((v - o.z) / 0.52) ** 2)) + o.deep * 0.16 * Math.exp(-(((Math.hypot((u - o.x) / 0.95, (v - o.z) / 0.95) - 1) / 0.25) ** 2));
    const gather = o.pucker * (0.25 + 0.75 * soft(s * 0.31, 40)) * Math.sin((s + 0.55 * soft(s * 0.7, 9)) * 2 * Math.PI) * Math.exp(-ed / 0.034) * (1 - Math.exp(-ed / 0.005));
    let fold = 0; for (const [x0, z0, x1, z1, dp, wd] of o.folds) { const ax = x0 * w / 2, az = z0 * d / 2, bx = x1 * w / 2, bz = z1 * d / 2, L2 = (bx - ax) ** 2 + (bz - az) ** 2, t = Math.min(1, Math.max(0, ((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / L2)), wig = 0.006 * Math.sin(t * 5 + o.seed + x0 * 9), q = Math.hypot(p.x - ax - t * (bx - ax), p.z - az - t * (bz - az) + wig) / wd, fade = Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) ** 0.7; fold += dp * fade * (-Math.exp(-q * q) + 0.45 * Math.exp(-((q - 1.9) ** 2) / 0.7)); }
    p.y += top * (hollow + gather + fold); const side = 1 - top; if (side > 0.01) { const k = 1 + side * o.pucker * 1.2 * Math.sin(s * 2.4 + 6 * soft(s * 0.2, 3)) * (0.3 + 0.7 * soft(s * 0.23, 71)) / 0.3 * (0.4 + 0.6 * abs(p.y / h - 0.5) * 2); if (eu < ev) p.x *= k; else p.z *= k; }
    return p; };
}
/**
 * A reading chair after the English country-house pattern: low deep seat, scroll arms that sweep outward and drop toward
 * the front, a buttoned back that leans and wraps. C has the buttoning, pleated scrolls, nailing, castors.
 */
export function armchairParts(o: ChairOpts): Piece[] {
  const M = artMats(), P: Piece[] = [], { w: W, d: D, q } = o, full = o.level === 'C';
  const c0 = new THREE.Color(o.color), dark = c0.clone().multiplyScalar(0.72), wood = o.wood ?? '#4e3320';
  const cloth = (g: THREE.BufferGeometry, c: THREE.Color = c0) => P.push({ mat: M.upholstery, color: c, g: projectUV(g, 0.25) });
  const footH = 0.115, railY = 0.17, hx = W / 2, front = -D / 2 + 0.045, back = D / 2 - 0.05, seatIn = hx - 0.155;
  // ---- arms: one closed section swept from the front scroll to the back, changing as it goes
  const sec = curve2([[0, 0.135], [-0.004, 0.3], [-0.006, 0.42], [0.0, 0.52], [0.022, 0.578], [0.062, 0.604], [0.106, 0.592], [0.133, 0.556], [0.13, 0.515], [0.108, 0.49], [0.099, 0.45], [0.104, 0.32], [0.112, 0.2], [0.112, 0.135], [0.056, 0.13]], true);
  const armZ = (v: number) => front + (back - 0.022 - front) * v;
  const arm = (t: number, v: number, out: THREE.Vector3, inset = 0) => {
    const [x, y] = sec(t), up = sst(y, 0.42, 0.6), flare = 0.018 * (1 - v) ** 2 * up, drop = -0.03 * (1 - v) ** 2 * up + 0.02 * v * up;
    const cx = 0.055, cy = 0.36, k = 1 - inset; // inset: the section drawn in, for the rounded front edge
    out.set(seatIn + cx + (x - cx) * k + flare + up * 0.004 * Math.sin(v * 9), cy + (y - cy) * (1 - inset * 0.35) + drop, armZ(v));
  };
  const nA = N(q, 72, 20), nL = N(q, 30, 5), r = 0.02;
  const armBody = patch((v, t, out) => { // the first 8 % rolls the edge over to the front
    const e = Math.min(1, v / 0.08), roll = 1 - e; arm(t, Math.max(0, (v - 0.08) / 0.92), out, 0.16 * (1 - Math.sqrt(Math.max(0, 1 - roll * roll)))); out.z -= r * Math.sin((roll * Math.PI) / 2);
  }, 0, 0, { closeV: true, us: [0, 0.027, 0.054, 0.08, ...Array.from({ length: nL }, (_, i) => 0.08 + (0.92 * (i + 1)) / nL)], vs: Array.from({ length: nA + 1 }, (_, i) => i / nA) });
  // the scroll front: cloth gathered in pleats round a button in the heart of the roll
  const hub = new V(); { const a = new V(); let n = 0; for (let t = 0.24; t < 0.62; t += 0.02) { arm(t, 0, a); hub.add(a); n++; } hub.divideScalar(n); }
  const face = patch((s, t, out) => {
    arm(t, 0, out, 0.16); const y0 = out.y, x0 = out.x, k = s; out.x = hub.x + (x0 - hub.x) * k; out.y = hub.y + (y0 - hub.y) * k;
    const ang = Math.atan2(y0 - hub.y, x0 - hub.x), inRoll = sst(y0, 0.44, 0.52), pleat = full ? Math.sin(ang * 13) * 0.0028 * Math.sin(Math.PI * Math.min(1, k * 1.05)) * inRoll : 0;
    out.z = front - r - 0.012 * Math.sqrt(Math.max(0, 1 - k * k)) * (1 - 0.7 * Math.exp(-((k / 0.16) ** 2))) - pleat;
  }, 0, full ? N(q, 104, 52) : nA, { closeV: true, dir: [0, 0, -1], us: q > 0.7 ? [0, 0.08, 0.16, 0.26, 0.38, 0.5, 0.62, 0.74, 0.84, 0.92, 0.97, 1] : [0, 0.17, 0.45, 0.75, 0.93, 1] });
  const cap = patch((s, t, out) => { arm(t, 1, out); const sp = seatIn + 0.05 + 0.02 * sst(out.y, 0.45, 0.58); out.x = sp + (out.x - sp) * s; }, 2, nA, { closeV: true, dir: [0, 0, 1] });
  const edge = Array.from({ length: N(q, 48, 16) }, (_, i, ) => { const a = new V(); arm(i / N(q, 48, 16), 0, a, 0.15); a.z = front - r - 0.004; return a; });
  const pipe = cord(edge, 0.0055, true, full ? 7 : 5, N(q, 90, 18));
  for (const s of [1, -1]) { const m = (g: THREE.BufferGeometry) => (s > 0 ? g.clone() : mirrorX(g)); cloth(m(armBody)); cloth(m(cap)); cloth(m(face), c0.clone().multiplyScalar(0.96)); cloth(m(pipe), dark); }
  // ---- back: a leaning, wrapping shell; its section rolls over at the top
  const bsec = curve2([[0.0, 0.3], [-0.022, 0.42], [-0.03, 0.52], [-0.018, 0.64], [0.0, 0.76], [0.016, 0.832], [0.052, 0.872], [0.1, 0.868], [0.128, 0.835], [0.118, 0.79], [0.106, 0.72], [0.103, 0.5], [0.125, 0.3], [0.157, 0.145], [0.08, 0.135], [0.0, 0.2]], true);
  const bw = hx - 0.035, bz = D / 2 - 0.2;
  const cols = 4.5 + 2 * Math.round((bw * 2 / 0.18 - 4.5) / 2), rowH = 0.125; // buttons stay 18 cm apart, whatever the width
  const tuft = (x: number, y: number) => { // diamonds: creases run between the buttons, the stuffing bulges in between
    if (!full) return 0.012 * Math.cos((x / bw) * 1.5) * sst(y, 0.4, 0.5);
    const a = (x / (2 * bw)) * cols, b = (y - 0.475) / (rowH * 2), p = abs(Math.sin(Math.PI * (a + b + 0.25))) * abs(Math.sin(Math.PI * (a - b + 0.25)));
    const m = sst(y, 0.44, 0.5) * (1 - sst(y, 0.79, 0.86)) * (1 - sst(abs(x), bw * 0.8, bw * 0.96)); return (Math.pow(p + 1e-4, 0.42) * 0.036 - 0.014) * m + 0.012 * (1 - m);
  };
  const backAt = (s: number, t: number, out: THREE.Vector3) => { // s across, t round the section
    const e = Math.min(1, Math.min(s, 1 - s) / 0.07), k = Math.sqrt(Math.max(0, 1 - (1 - e) ** 2)), x = (s * 2 - 1) * bw; let [z, y] = bsec(t); z = 0.045 + (z - 0.045) * (0.01 + 0.99 * k);
    const crown = 0.034 * (1 - (x / bw) ** 2) * sst(y, 0.55, 0.86) - 0.02 * (1 - k) * sst(y, 0.7, 0.86), facing = t < 0.42 ? 1 - sst(t, 0.3, 0.42) : 0;
    const zz = bz + z + (y - 0.3) * 0.2 - 0.035 * (x / bw) ** 2 * sst(y, 0.3, 0.7), slim = 1 - (1 - (seatIn + 0.075) / bw) * (1 - sst(y, 0.5, 0.62)); /* below the arm roll the back stands between the arms */
    out.set(x * slim, y + crown, zz - (facing ? tuft(x, y) * facing * k : 0));
  };
  const ends = q > 0.5 ? [0, 0.0012, 0.005, 0.011, 0.02, 0.033, 0.05] : [0, 0.004, 0.02, 0.045];
  if (!full) { const nb = N(q, 50, 10); cloth(patch(backAt, 0, N(q, 60, 22), { closeV: true, e: 1e-3, us: [...ends, ...Array.from({ length: nb + 1 }, (_, i) => 0.07 + (0.86 * i) / nb), ...ends.map((e) => 1 - e).reverse()] })); }
  else {
    // the mesh follows the upholstery: its lines run through the buttons and its diagonals along the pleats
    const m = N(q, 9, 4), us = [...ends], vs: number[] = [0], i0 = Math.ceil((0.055 - 0.5) * cols * 2 * m + m / 2), i1 = Math.floor((0.945 - 0.5) * cols * 2 * m + m / 2);
    for (let i = i0; i <= i1; i++) us.push((i / (2 * m) - 0.25) / cols + 0.5); us.push(...ends.map((e) => 1 - e).reverse());
    const at = (y: number) => { let lo = 0, hi = 0.36; for (let k = 0; k < 30; k++) { const c = (lo + hi) / 2; if (bsec(c)[1] < y) lo = c; else hi = c; } return lo; };
    const j0 = -Math.floor(0.4 * m), j1 = Math.floor(((0.86 - 0.475) / rowH) * m), base = vs.length + 1; vs.push(at(0.38)); for (let j = j0; j <= j1; j++) vs.push(at(0.475 + (rowH * j) / m));
    const t1 = vs[vs.length - 1], nr = N(q, 46, 16); for (let k = 1; k <= nr; k++) vs.push(t1 + ((1 - t1) * k) / nr);
    const mod = (a: number) => ((a % (2 * m)) + 2 * m) % (2 * m);
    cloth(patch(backAt, 0, 0, { closeV: true, e: 1e-3, us, vs, diag: (i, j) => mod(i - ends.length + i0 - (j - base + j0)) === 0 }));
  }
  if (full) { // the buttons sit in the creases' crossings
    const a = new V(), n = new V();
    for (let row = 0; row < 3; row++) for (let i = -Math.ceil(cols / 2); i <= Math.ceil(cols / 2); i++) {
      const y = 0.475 + rowH * (row + (0)), b = row / 2, x = ((i + (row % 2 ? 0.5 : 0) - 0.25 + 0 * b) / cols) * 2 * bw; if (abs(x) > bw * 0.78) continue;
      let best = 0.1, d = 9; for (let t = 0; t < 0.4; t += 0.004) { const e = abs(bsec(t)[1] - y); if (e < d) { d = e; best = t; } } backAt((x / bw + 1) / 2, best, a); n.set(0, 0.2, -1).normalize();
      cloth(moved(new THREE.SphereGeometry(0.0105, N(q, 12, 6), N(q, 8, 4)).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 0.55)), a.x, a.y, a.z - 0.003), dark);
    }
  }
  // ---- seat: border, deck, stuffed cushion with piping
  const bh = 0.15, border = patch((v, t, out) => { // bowed front border
    const x = (t * 2 - 1) * (seatIn + 0.012), y = railY - 0.035 + bh * v; out.set(x, y, front - 0.004 - 0.02 * (1 - (x / seatIn) ** 2) - 0.006 * Math.sin(Math.PI * v) - (v > 0.9 ? -0.02 * ((v - 0.9) / 0.1) ** 2 : 0));
  }, N(q, 14, 4), N(q, 30, 6), { dir: [0, 0, -1] }); cloth(border);
  { const z0 = front + 0.012, z1 = bz + 0.09; cloth(moved(softBox(2 * seatIn + 0.01, 0.13, z1 - z0, 0.012, 1), 0, 0.225, (z0 + z1) / 2), dark); } 
  const seats = o.seats ?? 1, cw = (2 * seatIn - 0.006) / seats, cd = bz + 0.02 - front, st = stuffedCushion({ w: cw - (seats > 1 ? 0.004 : 0), h: 0.135, d: cd, n: N(q, 26, 10), fill: 1.2, seat: true }), cy = 0.288, cz = front + cd / 2 - 0.012;
  const fine = o.worn ? smoother(smoother(st.g)) : null;
  for (let i = 0; i < seats; i++) { const sx = (i - (seats - 1) / 2) * cw, use = o.worn ? wear(o.worn[i], cw, 0.135, cd) : null;
    if (use && fine) { const g = fine.clone(), A = g.attributes.position as THREE.BufferAttribute, p = new V(); for (let k = 0; k < A.count; k++) { use(p.fromBufferAttribute(A, k)); A.setXYZ(k, p.x, p.y, p.z); } g.computeVertexNormals(); cloth(moved(g, sx, cy, cz)); } else cloth(moved(st.g.clone(), sx, cy, cz));
    for (const loop of [st.top, st.bottom]) cloth(moved(cord(loop.map((p) => { const a = p.clone(); if (use) use(a); return a.multiply(new V(1.006, 1, 1.006)); }), 0.0062, true, full ? 7 : 5, N(q, loop.length * 1.3, 24)), sx, cy, cz), dark); }
  // ---- frame: moulded show rail, turned front legs on castors, sabre back legs
  const T = (g: THREE.BufferGeometry) => P.push({ mat: M.timber, color: wood, g: projectUV(g) }), Br = (g: THREE.BufferGeometry) => P.push({ mat: M.brass, color: '#c9a14e', g });
  T(moved(softBox(W - 0.085, 0.034, D - 0.1, 0.01, full ? 3 : 1), 0, footH + 0.005, 0.0));
  const seg = N(q, 28, 10), leg = lathe([[0.001, 0.03], [0.015, 0.03], [0.0155, 0.043], [0.0205, 0.048], [0.0205, 0.053], [0.018, 0.057], [0.028, 0.092], [0.0315, 0.098], [0.0325, 0.105], [0.029, 0.111], [0.036, 0.116], [0.036, 0.13], [0.001, 0.13]], seg);
  for (const s of [-1, 1]) {
    const lx = s * (hx - 0.075), lz = front + 0.035;
    if (full) { T(moved(leg.clone(), lx, 0, lz)); Br(moved(lathe([[0.0165, 0.03], [0.02, 0.032], [0.02, 0.048], [0.0165, 0.05]], seg), lx, 0, lz)); Br(moved(new THREE.TorusGeometry(0.0115, 0.0085, N(q, 10, 5), N(q, 22, 10)).applyMatrix4(new THREE.Matrix4().makeRotationY(0.5 * s)), lx + 0.004 * s, 0.02, lz + 0.006)); Br(moved(softBox(0.004, 0.026, 0.01, 0.0015, 1), lx - 0.007, 0.024, lz + 0.003)); }
    else T(moved(lathe([[0.001, 0], [0.014, 0], [0.016, 0.008], [0.0145, 0.02], [0.0225, 0.094], [0.0265, 0.106], [0.03, 0.116], [0.03, 0.13], [0.001, 0.13]], seg), lx, 0, lz));
    // back leg: square, curving away
    T(patch((v, t, out) => { const h = 0.13 * v, k = 0.016 + 0.009 * v, a = t * 2 * Math.PI, m = Math.max(abs(Math.cos(a)), abs(Math.sin(a))), rr = k * Math.min(1.33, 1 / Math.pow(m, 0.86)); out.set(lx + Math.cos(a) * rr, h, D / 2 - 0.11 + Math.sin(a) * rr + 0.05 * (1 - v) ** 2); }, full ? N(q, 10, 3) : 2, full ? N(q, 24, 8) : 8, { closeV: true }));
  }
  if (full) { // close nailing along the bottom of the cover
    const nail = new THREE.SphereGeometry(0.0046, N(q, 8, 5), N(q, 4, 2), 0, Math.PI * 2, 0, Math.PI / 2).rotateX(-Math.PI / 2), step = q > 0.7 ? 0.0125 : 0.02;
    for (let x = -seatIn; x <= seatIn + 1e-4; x += step) Br(moved(nail.clone(), x, railY - 0.024, front - 0.0075 - 0.02 * (1 - (x / seatIn) ** 2)));
    const side = nail.clone().rotateY(Math.PI / 2); for (const s of [-1, 1]) for (let z = front + 0.02; z < back - 0.06; z += step) Br(moved(side.clone().applyMatrix4(new THREE.Matrix4().makeRotationY(s < 0 ? 0 : Math.PI)), s * (seatIn + 0.114), railY - 0.022, z));
  }
  return bakeOcclusion(P, { cell: 0.0115, reach: 0.2, strength: 0.85 });
}

// ------------------------------------------------------------------------------------------------ bookcase
export interface CaseOpts { w: number; h: number; d: number; q: number; level: 'B' | 'C'; wood?: string }
/** Shelf heights are those of the production bookcase, so its books fit unchanged. */
export function bookcaseParts(o: CaseOpts): Piece[] {
  const M = artMats(), P: Piece[] = [], { w, h, d, q } = o, full = o.level === 'C', wood = o.wood ?? '#5a3a22', dk = new THREE.Color(wood).multiplyScalar(0.86);
  const T = (g: THREE.BufferGeometry, x = 0, y = 0, z = 0, c: THREE.ColorRepresentation = wood, grain?: number) => { const m = moved(g, x, y, z); if (grain != null) m.userData.grain = grain; P.push({ mat: M.timber, color: c, g: projectUV(m, 1, grain === 1 ? 'y' : grain === 2 ? 'z' : 'x') }); };
  const bs = (x: number, y: number, z: number, r = 0.003) => softBox(x, y, z, Math.min(r, x / 3, y / 3, z / 3), full && q > 0.7 ? 2 : 1), F = -d / 2; // F = front plane
  const n = Math.floor(h / 0.42), yy = (i: number) => 0.09 + i * ((h - 0.14) / n) - (i === n ? 0.04 : 0);
  // back: tongued boards of unequal width instead of one sheet
  const bn = full ? Math.max(4, Math.round(w / 0.19)) : Math.round(w / 0.4); let x0 = -w / 2 + 0.03;
  for (let i = 0; i < bn; i++) { const ww = (w - 0.06) / bn; const jw = i === bn - 1 ? w / 2 - 0.03 - x0 : ww * (1 + 0.22 * Math.sin(i * 2.4 + 1)); T(bs(jw - 0.0025, h - 0.12, 0.014, 0.0025), x0 + jw / 2, h / 2, d / 2 - 0.012 - (full ? 0.001 * (i % 2) : 0), dk, 1); x0 += jw; }
  T(new THREE.BoxGeometry(w - 0.05, h - 0.1, 0.004), 0, h / 2, d / 2 - 0.002, dk, 1); // closed behind the joints
  // sides; stiles and rails of the face frame, set flush in front of the carcass
  for (const s of [-1, 1]) {
    T(bs(0.028, h - 0.02, d - 0.02), s * (w / 2 - 0.016), h / 2, 0.008, wood, 1);
    if (!full) T(bs(0.046, h - 0.13, 0.022), s * (w / 2 - 0.023), h / 2 + 0.03, F + 0.006, wood, 1);
    else { // fluted pilaster on a block, with a small capital
      const pw = 0.062, y0 = 0.125, y1 = h - 0.1, cx = s * (w / 2 - pw / 2 + 0.004), nf = 5, us = [0, 0.03, 0.06, 0.94, 0.97, 1];
      T(patch((v, t, out) => { const x = (t - 0.5) * pw, a = abs(t - 0.5) * 2, inn = sst(v, 0.045, 0.06) * (1 - sst(v, 0.94, 0.955)), fl = a < 0.82 ? Math.max(0, Math.sin((t - 0.09) / 0.82 * nf * Math.PI) ** 2 - 0.12) : 0, ed = a > 0.94 ? ((a - 0.94) / 0.06) ** 2 * 0.004 : 0; out.set(cx + x, y0 + (y1 - y0) * v, F - 0.012 + fl * 0.0065 * inn + ed); }, 0, 0, { us: [...us.slice(0, 2), 0.045, 0.06, ...(q > 0.7 ? [0.3, 0.6] : []), 0.94, 0.955, 1], vs: Array.from({ length: N(q, 60, 32) + 1 }, (_, i) => i / N(q, 60, 32)), e: 4e-4, dir: [0, 0, -1] }), 0, 0, 0, wood, 1);
      T(bs(pw, y1 - y0, 0.02), cx, (y0 + y1) / 2, F + 0.004, wood, 1);
      T(bs(pw + 0.01, 0.05, 0.034), cx, 0.1, F + 0.002); T(bs(pw + 0.012, 0.012, 0.036), cx, h - 0.105, F + 0.002); T(bs(pw + 0.006, 0.01, 0.034), cx, h - 0.13, F + 0.002);
    }
  }
  // shelves with a moulded nosing; brass pins under them
  const inner = full ? w - 0.12 : w - 0.08;
  for (let i = 0; i <= n; i++) {
    T(bs(w - 0.06, 0.024, d - 0.04), 0, yy(i) + 0.018, 0.004);
    const R = full ? N(q, 8, 3) : 2, prof: [number, number][] = [[0, 0.03], [0.004, 0.03], ...Array.from({ length: R + 1 }, (_, k): [number, number] => { const a = Math.PI / 2 - (k / R) * Math.PI * 0.5; return [0.004 + Math.cos(a) * 0.008, 0.021 + Math.sin(a) * 0.008]; }), [0.009, 0.019], [0.009, 0.004], [0.006, 0.001], [0, 0.001]];
    const pos: number[] = []; for (let k = 0; k + 1 < prof.length; k++) { const [a, b] = [prof[k], prof[k + 1]], z = F + 0.012, X = inner / 2; pos.push(-X, yy(i) + a[1], z - a[0], X, yy(i) + a[1], z - a[0], X, yy(i) + b[1], z - b[0], -X, yy(i) + a[1], z - a[0], X, yy(i) + b[1], z - b[0], -X, yy(i) + b[1], z - b[0]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); faceOut(g, [0, 0.2, -1]); g.computeVertexNormals(); T(g, 0, 0, 0, wood, 0);
    if (full && i && i < n) for (const s of [-1, 1]) for (const z of [F + 0.05, d / 2 - 0.06]) P.push({ mat: M.brass, color: '#c9a14e', g: moved(new THREE.CylinderGeometry(0.0035, 0.0035, 0.014, N(q, 10, 5)).rotateZ(Math.PI / 2), s * (w / 2 - 0.037), yy(i) - 0.0 + 0.0015, z) });
  }
  // plinth and cornice: real profiles, mitred round the corners and stopped at the wall
  const S = full ? N(q, 10, 4) : 2, ogee = (x0_: number, y0_: number, x1: number, y1: number): [number, number][] => Array.from({ length: S + 1 }, (_, k) => { const t = k / S; return [x0_ + (x1 - x0_) * (t - Math.sin(2 * Math.PI * t) * 0.13), y0_ + (y1 - y0_) * t]; });
  T(mitred([[0, 0.112], ...ogee(0.003, 0.108, 0.014, 0.084).map(([a, b]): [number, number] => [a, b]), [0.017, 0.082], [0.017, 0.004], [0.013, 0], [0, 0]], w / 2, d / 2, true), 0, 0, 0, dk, 0);
  const cor: [number, number][] = full ? [[0, h - 0.1], [0.006, h - 0.098], [0.006, h - 0.088], [0.01, h - 0.086], ...ogee(0.01, h - 0.084, 0.026, h - 0.056), [0.03, h - 0.054], [0.044, h - 0.052], [0.044, h - 0.03], [0.048, h - 0.028], ...ogee(0.048, h - 0.026, 0.074, h + 0.014), [0.077, h + 0.015], [0.077, h + 0.026], [0.07, h + 0.03], [-0.05, h + 0.03]] : [[0, h - 0.07], [0.01, h - 0.068], ...ogee(0.012, h - 0.056, 0.05, h + 0.006), [0.056, h + 0.008], [0.056, h + 0.026], [-0.05, h + 0.03]];
  T(mitred(cor.slice().reverse(), w / 2, d / 2, true), 0, 0, 0, wood, 0);
  T(bs(w - 0.01, 0.03, d - 0.01), 0, h + 0.012, 0.0); T(bs(w - 0.02, 0.07, 0.02), 0, h - 0.06, F + 0.014);
  const den = (x: number, y: number, z: number) => (q > 0.7 ? bs(x, y, z, 0.0015) : new THREE.BoxGeometry(x, y, z));
  if (full) { const dn = Math.round(w / 0.036); for (let i = 0; i < dn; i++) T(den(0.018, 0.017, 0.013), -w / 2 + 0.018 + (i * (w - 0.036)) / (dn - 1), h - 0.0405 - 0.001, F - 0.05 + 0.0025, wood, 0);
    for (const s of [-1, 1]) for (let i = 0; i < Math.round(d / 0.036); i++) T(den(0.013, 0.017, 0.018), s * (w / 2 + 0.0475), h - 0.0415, F + 0.02 + i * 0.036, wood, 2); }
  return bakeOcclusion(P, { cell: 0.016, reach: 0.3, strength: 0.8 });
}

// ------------------------------------------------------------------------------------------------ newel
export interface NewelOpts { h: number; q: number; level: 'B' | 'C'; wood?: THREE.ColorRepresentation }
/** The stair's newel post. One surface from floor to tip: square, chamfered, turned, fluted and carved in turn. */
export function newelParts(o: NewelOpts): Piece[] {
  const M = artMats(), P: Piece[] = [], { h, q } = o, full = o.level === 'C', wood = o.wood ?? '#4a2f1a';
  const T = (g: THREE.BufferGeometry) => { g.userData.grain = 1; P.push({ mat: M.timber, color: wood, g: projectUV(g, 1, 'y') }); };
  const sq = (a: number, k: number) => { const m = Math.max(abs(Math.cos(a)), abs(Math.sin(a))); return 1 + (Math.min(1.36, 1 / m) - 1) * k; }; // k 0 round … 1 square (edges eased)
  const top = h - 0.26; // the handrail lands on the upper block: h − 0.26 … h − 0.02
  const ring = (y: number, c: number, r: number) => r * Math.sqrt(Math.max(0, 1 - ((y - c) / r) ** 2));
  const R = (a: number, y: number): number => {
    const c = Math.cos(a), s = Math.sin(a), bl = 0.062;
    if (y < 0.3 || (y > top && y < h - 0.015)) { // blocks, with a sunk and moulded panel on each face
      const low = y < 0.3, [p0, p1] = low ? [0.085, 0.255] : [top + 0.04, h - 0.055]; let r = bl * sq(a, 1);
      if (low && y < 0.05) r += 0.007 * (1 - sst(y, 0.034, 0.05));
      const u = abs(c) > abs(s) ? s / c : c / s, half = 0.68, dy = Math.min(y - p0, p1 - y), dx = (half - abs(u)) * bl, e = Math.min(dx, dy); if (full && e > 0) r -= 0.0062 * sst(e, 0, 0.0035) - 0.0034 * sst(e, 0.0035, 0.012);
      const ends = Math.min(low ? 1 : (y - top) / 0.012, (low ? 0.3 - y : h - 0.015 - y) / 0.012); return r * (1 - 0.07 * (1 - Math.sqrt(Math.min(1, Math.max(0, ends))))); // eased ends
    }
    if (y <= top) { // shaft: lamb's tongues lead from square to a fluted, swelling vase between turned rings
      const t = (y - 0.3) / (top - 0.3), a0 = sst(t, 0, 0.09), a1 = 1 - sst(t, 0.9, 1), k = 1 - Math.min(a0, a1), H = top - 0.3;
      let r = 0.0315 + 0.0155 * Math.sin(Math.PI * Math.min(1, t * 1.15) ** 0.7) * (1 - 0.35 * t);
      for (const [cc, rr, base] of [[0.105, 0.0095, 0.046], [0.135, 0.005, 0.042], [0.87, 0.0085, 0.041], [0.845, 0.0045, 0.037]] as const) { const d = ring(t * H, cc * H, rr); if (d > 0) r = Math.max(r, base + d * 0.9); }
      const fl = full ? sst(t, 0.18, 0.23) * (1 - sst(t, 0.77, 0.82)) : 0; if (fl) r -= 0.0042 * fl * Math.sqrt(abs(Math.sin(a * 6)));
      return r * (1 - k) + (0.058 * sq(a, 1)) * k * (1 - 0.18 * Math.sin(Math.PI * Math.min(a0, a1)) * (full ? abs(Math.cos(2 * a)) : 0));
    }
    const y1 = y - (h - 0.015), fh = 0.2, t = y1 / fh; // cap and finial
    if (t < 0.13) return 0.074 * sq(a, 1) * (t < 0.03 ? 0.93 + 0.07 * (t / 0.03) : t > 0.1 ? 1 - 0.3 * ((t - 0.1) / 0.03) : 1);
    if (t < 0.3) { const k = (t - 0.13) / 0.17; let r = 0.0275 + 0.009 * (1 - k) ** 2; const d = ring(k, 0.45, 0.16); if (d > 0) r = Math.max(r, 0.031 + d * 0.05); r += 0.012 * sst(k, 0.72, 1); return r; }
    const k = Math.min(1, (t - 0.3) / 0.7), env = 0.047 * Math.pow(Math.sin(Math.PI * Math.pow(0.12 + k * 0.88, 0.82)), 0.72);
    if (!full) return env;
    const g = 1 - sst(k, 0.9, 1), n = 9, p = (a / (2 * Math.PI)) * n, w = k * 4.6, d = Math.pow(abs(Math.sin(Math.PI * (p + w))) * abs(Math.sin(Math.PI * (p - w))), 0.5); // carved scales on two crossing spirals
    const leaf = k < 0.2 ? 0.006 * (1 - sst(k, 0.06, 0.2 * (0.55 + 0.45 * abs(Math.cos(a * 4))))) : 0; return Math.max(env * (1 + 0.17 * g * (d - 0.45)) + leaf, 0);
  };
  const H = h + 0.185, fine = q > 0.7, na = full ? (fine ? 144 : 48) : 16, ys: number[] = [];
  const H0 = top - 0.3, y0 = h - 0.015, rings = [0.105, 0.135, 0.845, 0.87];
  if (fine) { // spend the rows where the outline moves
    const cand = 900; let last = -1;
    for (let i = 0; i <= cand; i++) { const y = (i / cand) * H; if (last < 0 || i === cand) { ys.push(y); last = y; continue; } let dev = 0; for (const a of [0.02, 0.4, 0.785]) dev = Math.max(dev, abs(R(a, y) - R(a, last))); if (dev > 0.0011 || y - last > (y > h + 0.05 ? 0.0032 : 0.05)) { ys.push(y); last = y; } }
    for (const y of [0.05, 0.3, top, y0, y0 + 0.026, h + 0.011, 0.085, 0.255, top + 0.04, h - 0.055]) ys.push(y - 0.0045, y - 0.0008, y + 0.0008, y + 0.0045);
    for (const c of rings) for (const k of [-1, -0.7, 0, 0.7, 1]) ys.push(0.3 + c * H0 + k * 0.0085);
  } else { // few rows: exactly on the breaks of the profile, as it would be marked out on the timber
    ys.push(0, 0.034, 0.05, 0.299, top + 0.001, y0 - 0.001, y0 + 0.0005, y0 + 0.006, y0 + 0.02, y0 + 0.0265, y0 + 0.036, y0 + 0.0413, y0 + 0.0467, H);
    if (full) ys.push(0.288, 0.301, top - 0.001, top + 0.012, y0 - 0.012, y0 + 0.0255, y0 + 0.0505);
    for (const t of full ? [0.03, 0.06, 0.09, 0.91, 0.94, 0.97, 0.3, 0.45, 0.6, 0.72] : [0.045, 0.09, 0.91, 0.955, 0.32, 0.6]) ys.push(0.3 + t * H0);
    for (const c of full ? rings : [0.105, 0.87]) for (const k of full ? [-1, 0, 1] : [-1.1, 0, 1.1, c < 0.5 ? 3 : -3]) ys.push(0.3 + c * H0 + k * 0.0085);
    if (full) { for (const [a, b] of [[0.085, 0.255], [top + 0.04, h - 0.055]]) ys.push(a - 0.0005, a + 0.0035, a + 0.012, b - 0.012, b - 0.0035, b + 0.0005); for (const t of [0.18, 0.23, 0.77, 0.82]) ys.push(0.3 + t * H0); }
    const nf = full ? 22 : 7; for (let i = 0; i < nf; i++) ys.push(y0 + 0.06 + (0.14 * i) / nf);
  }
  ys.sort((a, b) => a - b); for (let i = ys.length - 2; i > 0; i--) if (ys[i] - ys[i - 1] < 0.0007) ys.splice(i, 1);
  T(patch((v, t, out) => { const y = v * H, a = t * 2 * Math.PI, r = R(a, y); out.set(Math.cos(a) * r, y, Math.sin(a) * r); }, 0, 0, { closeV: true, us: ys.map((y) => y / H), vs: Array.from({ length: na + 1 }, (_, i) => i / na), e: 5e-4 }));
  void sgn;
  return bakeOcclusion(P, { cell: 0.008, reach: 0.12, strength: 0.75, floor: true });
}

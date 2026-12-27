// VIS-02B: shared modelling tools. Shapes are functions; a mesh is only a sampling of one. The normals come from the
// function, not from the triangles, so a light mesh keeps the shading of the heavy one.
import * as THREE from 'three';

export type Surf = (u: number, v: number, out: THREE.Vector3) => void;
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();
export interface PatchOpts { closeU?: boolean; closeV?: boolean; dir?: [number, number, number]; us?: number[]; vs?: number[]; e?: number; diag?: (i: number, j: number) => boolean }
/** Sample a surface on nu × nv cells; exact normals by central differences. UV in metres is added later (boxUV / cut wood). */
export function patch(f: Surf, nu: number, nv: number, o: PatchOpts = {}): THREE.BufferGeometry {
  const us = o.us ?? Array.from({ length: nu + 1 }, (_, i) => i / nu), vs = o.vs ?? Array.from({ length: nv + 1 }, (_, i) => i / nv), e = o.e ?? 1e-3;
  const pos: number[] = [], nor: number[] = [], idx: number[] = [], w = vs.length, wrap = (t: number, c?: boolean) => (c ? ((t % 1) + 1) % 1 : Math.min(1, Math.max(0, t)));
  for (const u of us) for (const v of vs) {
    f(wrap(u, o.closeU), wrap(v, o.closeV), C);
    f(wrap(u + e, o.closeU), wrap(v, o.closeV), A); f(wrap(u - e, o.closeU), wrap(v, o.closeV), B); A.sub(B);
    f(wrap(u, o.closeU), wrap(v + e, o.closeV), B); f(wrap(u, o.closeU), wrap(v - e, o.closeV), D); B.sub(D);
    D.crossVectors(A, B); const l = D.length(); if (l > 1e-14) D.divideScalar(l); else D.set(0, 0, 0);
    pos.push(C.x, C.y, C.z); nor.push(D.x, D.y, D.z);
  }
  for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < w; j++) {
    const a = i * w + j, b = a + w; if (o.diag?.(i, j)) idx.push(a, b, b + 1, a, b + 1, a + 1); else idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  // poles: take the triangle normal where the function has none
  const N = g.attributes.normal as THREE.BufferAttribute, P = g.attributes.position as THREE.BufferAttribute;
  for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) { const i = idx[t + k]; if (N.getX(i) === 0 && N.getY(i) === 0 && N.getZ(i) === 0) { A.fromBufferAttribute(P, idx[t]); B.fromBufferAttribute(P, idx[t + 1]).sub(A); C.fromBufferAttribute(P, idx[t + 2]).sub(A); B.cross(C); if (B.lengthSq() > 1e-16) { B.normalize(); N.setXYZ(i, B.x, B.y, B.z); } } }
  return faceOut(g, o.dir);
}
/** Turn a shell so that it faces away from its own middle (or along `dir`). */
export function faceOut(g: THREE.BufferGeometry, dir?: [number, number, number]) {
  const P = g.attributes.position as THREE.BufferAttribute, ix = g.index, n = ix ? ix.count : P.count, c = new THREE.Vector3(), id = (t: number) => (ix ? ix.getX(t) : t);
  for (let i = 0; i < P.count; i++) c.add(A.fromBufferAttribute(P, i)); c.divideScalar(P.count); let s = 0;
  for (let t = 0; t < n; t += 3) { A.fromBufferAttribute(P, id(t)); B.fromBufferAttribute(P, id(t + 1)).sub(A); C.fromBufferAttribute(P, id(t + 2)).sub(A); B.cross(C); s += dir ? B.x * dir[0] + B.y * dir[1] + B.z * dir[2] : B.dot(A.sub(c)); }
  const N = g.attributes.normal as THREE.BufferAttribute | undefined;
  if (s < 0) { if (ix) for (let t = 0; t < n; t += 3) { const a = ix.getX(t + 1); ix.setX(t + 1, ix.getX(t + 2)); ix.setX(t + 2, a); } else for (let t = 0; t < n; t += 3) for (let k = 0; k < 3; k++) { const a = P.getComponent(t + 1, k); P.setComponent(t + 1, k, P.getComponent(t + 2, k)); P.setComponent(t + 2, k, a); } }
  // the analytic normals must agree with the triangles
  if (N && ix) { let d = 0; for (let t = 0; t < n; t += 3) { A.fromBufferAttribute(P, ix.getX(t)); B.fromBufferAttribute(P, ix.getX(t + 1)).sub(A); C.fromBufferAttribute(P, ix.getX(t + 2)).sub(A); d += B.cross(C).dot(A.fromBufferAttribute(N, ix.getX(t))); } if (d < 0) for (let i = 0; i < N.array.length; i++) N.array[i] *= -1; }
  return g;
}

/** Closed or open Catmull-Rom through 2-D points, evenly spaced by length. */
export function curve2(pts: [number, number][], closed = false, tension = 0.5) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), closed, 'catmullrom', tension); c.arcLengthDivisions = 400;
  const L = c.getLengths(400), n = 256, tab: [number, number][] = [];
  void L; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); tab.push([p.x, p.y]); }
  return (t: number): [number, number] => { const x = Math.min(1, Math.max(0, t)) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i; return [tab[i][0] + (tab[i + 1][0] - tab[i][0]) * f, tab[i][1] + (tab[i + 1][1] - tab[i][1]) * f]; };
}
/** A round cord along points (piping, rails). */
export function cord(pts: THREE.Vector3[], r: number, closed: boolean, seg = 6, per = pts.length): THREE.BufferGeometry {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), per, r, seg, closed);
}
/** A flat moulding profile [out, up] run round a rectangle and mitred at its corners. half sizes hx, hz; `open` leaves the back (+z) off. */
export function mitred(profile: [number, number][], hx: number, hz: number, open: boolean): THREE.BufferGeometry {
  const pos: number[] = [], C4 = open ? [[-1, 1], [-1, -1], [1, -1], [1, 1]] : [[-1, 1], [-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let s = 0; s + 1 < C4.length; s++) for (let i = 0; i + 1 < profile.length; i++) {
    const at = (k: number, [o, y]: [number, number]) => { const [sx, sz] = C4[k]; return [sx * (hx + o), y, sz > 0 && open ? hz : sz * (hz + o)]; };
    const a = at(s, profile[i]), b = at(s + 1, profile[i]), c = at(s + 1, profile[i + 1]), d = at(s, profile[i + 1]);
    pos.push(...a, ...c, ...b, ...a, ...d, ...c);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); faceOut(g); g.computeVertexNormals(); return g;
}

// ------------------------------------------------------------------------------------------------ cushion
export interface CushionSpec { w: number; h: number; d: number; n: number; fill: number; seat?: boolean; steps?: number }
/**
 * A stuffed cushion: two panels and a border strip of cloth, inflated by its filling, resting on a deck, sat on and only
 * partly recovered. Position-based cloth, deterministic, run once while building (n = 20 takes a few milliseconds).
 * Returns the mesh (origin: middle of the underside) and the two seam loops for the piping.
 */
export function stuffedCushion(s: CushionSpec) {
  const n = s.n, side = Math.max(2, Math.round(n * 0.22)), id = new Map<string, number>(), P: THREE.Vector3[] = [], quads: number[][] = [];
  const cloth = 1.035, rnd = 0.12; // the cover is cut a little too large: it wrinkles and rounds
  const at = (i: number, j: number, k: number) => { // lattice on the box surface
    const key = `${i},${j},${k}`; let q = id.get(key); if (q != null) return q;
    let x = i / n - 0.5, z = j / n - 0.5; const y = k / side;
    const cr = Math.max(0, Math.abs(x) - (0.5 - rnd)), cz = Math.max(0, Math.abs(z) - (0.5 - rnd)); // round the plan corners
    if (cr > 0 && cz > 0) { const l = Math.hypot(cr, cz), m = Math.max(cr, cz) / l; x = Math.sign(x) * (0.5 - rnd + cr * m); z = Math.sign(z) * (0.5 - rnd + cz * m); }
    q = P.length; P.push(new THREE.Vector3(x * s.w, y * s.h, z * s.d)); id.set(key, q); return q;
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { quads.push([at(i, j, side), at(i, j + 1, side), at(i + 1, j + 1, side), at(i + 1, j, side)]); quads.push([at(i, j, 0), at(i + 1, j, 0), at(i + 1, j + 1, 0), at(i, j + 1, 0)]); }
  for (let k = 0; k < side; k++) for (let i = 0; i < n; i++) {
    quads.push([at(i, 0, k), at(i, 0, k + 1), at(i + 1, 0, k + 1), at(i + 1, 0, k)], [at(i, n, k), at(i + 1, n, k), at(i + 1, n, k + 1), at(i, n, k + 1)]);
    quads.push([at(0, i, k), at(0, i + 1, k), at(0, i + 1, k + 1), at(0, i, k + 1)], [at(n, i, k), at(n, i, k + 1), at(n, i + 1, k + 1), at(n, i + 1, k)]);
  }
  const ring = (k: number) => { const r: number[] = []; for (let i = 0; i < n; i++) r.push(at(i, 0, k)); for (let i = 0; i < n; i++) r.push(at(n, i, k)); for (let i = n; i > 0; i--) r.push(at(i, n, k)); for (let i = n; i > 0; i--) r.push(at(0, i, k)); return r; };
  const top = ring(side), bot = ring(0), seam = new Set([...top, ...bot]);
  const E = new Map<string, [number, number, number, number]>(), link = (a: number, b: number, st: number) => { const k = a < b ? `${a}_${b}` : `${b}_${a}`; if (!E.has(k)) E.set(k, [a, b, P[a].distanceTo(P[b]) * (seam.has(a) && seam.has(b) ? 1 : cloth), st]); };
  for (const q of quads) { for (let k = 0; k < 4; k++) link(q[k], q[(k + 1) % 4], 1); link(q[0], q[2], 0.35); link(q[1], q[3], 0.35); }
  const ed = [...E.values()], old = P.map((p) => p.clone()), steps = s.steps ?? 70, f = P.map(() => new THREE.Vector3());
  const a = new THREE.Vector3(), b = new THREE.Vector3(), nn = new THREE.Vector3(), cell = (s.w * s.d) / (n * n);
  const vol0 = s.w * s.h * s.d * s.fill;
  for (let it = 0; it < steps; it++) {
    let vol = 0; for (const v of f) v.set(0, 0, 0);
    for (const q of quads) { a.subVectors(P[q[2]], P[q[0]]); b.subVectors(P[q[3]], P[q[1]]); nn.crossVectors(a, b).multiplyScalar(0.5); vol += nn.dot(P[q[0]]) / 3; for (const i of q) f[i].addScaledVector(nn, 0.25); }
    const press = Math.max(-0.5, Math.min(1.6, (vol0 / Math.max(1e-6, vol) - 1) * 14));
    const sat = s.seat ? Math.sin(Math.min(1, it / (steps * 0.55)) * Math.PI) : 0; // someone sits down and gets up
    P.forEach((p, i) => {
      const o = old[i], vx = (p.x - o.x) * 0.9, vy = (p.y - o.y) * 0.9, vz = (p.z - o.z) * 0.9; o.copy(p);
      p.x += vx + (f[i].x / cell) * press * 0.0016; p.y += vy + (f[i].y / cell) * press * 0.0016 - 0.00012; p.z += vz + (f[i].z / cell) * press * 0.0016;
      if (sat > 0) { const dx = p.x / (s.w * 0.34), dz = (p.z - s.d * 0.04) / (s.d * 0.36), lim = s.h * (1 - 0.5 * sat) + s.h * 0.55 * (dx * dx + dz * dz); if (p.y > lim) p.y = lim; }
    });
    for (let k = 0; k < 5; k++) for (const [i, j, l, st] of ed) { a.subVectors(P[j], P[i]); const d = a.length() || 1e-9; a.multiplyScalar(((d - l) / d) * 0.5 * (d > l ? st : st * 0.45)); P[i].add(a); P[j].sub(a); }
    for (const p of P) { if (p.y < 0) p.y = 0; const lx = s.w * 0.5 + 0.012, lz = s.d * 0.5 + 0.016; p.x = Math.max(-lx, Math.min(lx, p.x)); p.z = Math.max(-lz, Math.min(lz, p.z)); }
  }
  // the filling remembers: the middle stays a little lower than the edge
  if (s.seat) for (const p of P) if (p.y > s.h * 0.5) p.y -= 0.013 * Math.exp(-(((p.x + 0.02) / (s.w * 0.27)) ** 2) - ((p.z / (s.d * 0.27)) ** 2));
  const g = new THREE.BufferGeometry(), idx: number[] = []; for (const q of quads) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap((p) => [p.x, p.y, p.z]), 3)); g.setIndex(idx); g.computeVertexNormals();
  return { g, top: top.map((i) => P[i].clone()), bottom: bot.map((i) => P[i].clone()) };
}

/** VIS-04A: Loop subdivision of a closed mesh: the same shape, four times the triangles, room for finer folds. */
export function smoother(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const P = g.attributes.position as THREE.BufferAttribute, ix = g.index!, n = P.count, nb: number[][] = Array.from({ length: n }, () => []), mid = new Map<number, [number, number, number[]]>(), out: number[] = [], id: number[] = [], key = (a: number, b: number) => (a < b ? a * n + b : b * n + a);
  for (let t = 0; t < ix.count; t += 3) for (let k = 0; k < 3; k++) { const a = ix.getX(t + k), b = ix.getX(t + (k + 1) % 3), c = ix.getX(t + (k + 2) % 3), q = key(a, b), m = mid.get(q); if (m) m[2].push(c); else { mid.set(q, [a, b, [c]]); nb[a].push(b); nb[b].push(a); } }
  const at = (i: number, k: number) => P.getComponent(i, k);
  for (let i = 0; i < n; i++) { const m = nb[i].length, w = m === 3 ? 3 / 16 : 3 / (8 * m); for (let k = 0; k < 3; k++) { let q = at(i, k) * (1 - m * w); for (const j of nb[i]) q += at(j, k) * w; out.push(q); } }
  const no = new Map<number, number>(); for (const [q, [a, b, o]] of mid) { no.set(q, out.length / 3); for (let k = 0; k < 3; k++) out.push(o.length === 2 ? (at(a, k) + at(b, k)) * 0.375 + (at(o[0], k) + at(o[1], k)) * 0.125 : (at(a, k) + at(b, k)) / 2); }
  for (let t = 0; t < ix.count; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => ix.getX(t + k)), x = no.get(key(a, b))!, y = no.get(key(b, c))!, z = no.get(key(c, a))!; id.push(a, x, z, x, b, y, z, y, c, x, y, z); }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); r.setIndex(id); r.computeVertexNormals(); return r;
}

// ------------------------------------------------------------------------------------------------ occlusion
export interface Piece { mat: THREE.Material; color: THREE.ColorRepresentation; g: THREE.BufferGeometry }
/**
 * Shared technique: how much of its surroundings does each vertex see? The finished piece is filled into a small grid of
 * cells and every vertex looks along 26 directions. Stored in the vertex colour, so it costs nothing while drawing. The
 * floor counts too. Works for any piece; replaces the hand-written "darker near the bottom" ramps.
 */
export function bakeOcclusion(parts: Piece[], o: { cell?: number; reach?: number; floor?: boolean; strength?: number } = {}) {
  const box = new THREE.Box3(), p = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3(), nrm = new THREE.Vector3(); 
  for (const { g } of parts) { g.computeBoundingBox(); box.union(g.boundingBox!); }
  const size = box.getSize(new THREE.Vector3()), cell = o.cell ?? Math.max(0.008, Math.max(size.x, size.y, size.z) / 96), reach = o.reach ?? 0.22;
  box.expandByScalar(cell * 2); box.getSize(size);
  const nx = Math.ceil(size.x / cell), ny = Math.ceil(size.y / cell), nz = Math.ceil(size.z / cell), grid = new Uint8Array(nx * ny * nz);
  const id = (x: number, y: number, z: number) => { const i = Math.floor((x - box.min.x) / cell), j = Math.floor((y - box.min.y) / cell), k = Math.floor((z - box.min.z) / cell); return i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : (i * ny + j) * nz + k; };
  for (const { g } of parts) {
    const P = g.attributes.position as THREE.BufferAttribute, ix = g.index, n = ix ? ix.count : P.count, v = (t: number, out: THREE.Vector3) => out.fromBufferAttribute(P, ix ? ix.getX(t) : t);
    for (let t = 0; t < n; t += 3) {
      v(t, p); v(t + 1, q); v(t + 2, r); const L = Math.max(p.distanceTo(q), q.distanceTo(r), r.distanceTo(p)), m = Math.max(1, Math.ceil(L / (cell * 0.7)));
      for (let a = 0; a <= m; a++) for (let b = 0; b <= m - a; b++) { const s = a / m, u = b / m, w = 1 - s - u, c = id(p.x * w + q.x * s + r.x * u, p.y * w + q.y * s + r.y * u, p.z * w + q.z * s + r.z * u); if (c >= 0) grid[c] = 1; }
    }
  }
  const dirs: THREE.Vector3[] = []; for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) dirs.push(new THREE.Vector3(x, y, z).normalize());
  const floorY = parts.reduce((m, { g }) => Math.min(m, g.boundingBox!.min.y), Infinity);
  for (const pc of parts) {
    const P = pc.g.attributes.position as THREE.BufferAttribute; if (!pc.g.attributes.normal) pc.g.computeVertexNormals();
    const N = pc.g.attributes.normal as THREE.BufferAttribute, col = new Float32Array(P.count * 3), had = pc.g.attributes.color as THREE.BufferAttribute | undefined;
    for (let i = 0; i < P.count; i++) {
      p.fromBufferAttribute(P, i); nrm.fromBufferAttribute(N, i); let see = 0, all = 0;
      for (const d of dirs) {
        const w = nrm.dot(d); if (w <= 0.12) continue; all += w; let open = 1;
        for (let t = cell * 2.4; t < reach; t += cell) { q.copy(p).addScaledVector(nrm, cell * 0.6).addScaledVector(d, t); if (o.floor !== false && q.y < floorY) { open = t / reach; break; } const c = id(q.x, q.y, q.z); if (c >= 0 && grid[c]) { open = t / reach; break; } }
        see += w * open;
      }
      const ao = all ? see / all : 1, k = 1 - (o.strength ?? 0.8) * (1 - ao); const h = had && pc.g.userData.keepColor ? had.getX(i) : 1; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k * h;
    }
    pc.g.setAttribute('color', new THREE.BufferAttribute(col, 3)); pc.g.userData.keepColor = true;
  }
  return parts;
}
export const triangles = (parts: Piece[]) => parts.reduce((n, { g }) => n + (g.index ? g.index.count : g.attributes.position.count) / 3, 0);

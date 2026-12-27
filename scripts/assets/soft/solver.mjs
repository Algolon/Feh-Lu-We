// VIS-04A: a small cloth solver (XPBD with many small steps), run once per asset on the desk, never in the game.
// Knows: stretch, shear and bend of a cover, a loose filling that sags (its weight presses outward, most at the bottom),
// solid things as a distance field, friction, and soft things resting against each other. Deterministic; plain JavaScript.
export const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/** Signed distance on a grid, from triangle soup whose triangles face outward. */
export class Field {
  constructor(lo, hi, h = 0.008) { this.lo = lo; this.h = h; this.n = lo.map((v, k) => Math.ceil((hi[k] - v) / h) + 1); this.d = new Float32Array(this.n[0] * this.n[1] * this.n[2]).fill(1); this.floor = -1e9; }
  id(i, j, k) { return (i * this.n[1] + j) * this.n[2] + k; }
  /** pos/ix; band: cells around a triangle that get a true distance; sheet: thickness for open cloth (no inside). */
  add(P, ix, { band = 4, sheet = 0 } = {}) {
    const { lo, h, n, d } = this, near = new Float32Array(d.length).fill(1e3), sgn = new Int8Array(d.length), B = band * h, A = [0, 0, 0], E = [0, 0, 0], F = [0, 0, 0], a = (v, o) => { o[0] = P[v * 3]; o[1] = P[v * 3 + 1]; o[2] = P[v * 3 + 2]; };
    for (let t = 0; t < ix.length; t += 3) {
      a(ix[t], A); a(ix[t + 1], E); a(ix[t + 2], F); const e1 = [E[0] - A[0], E[1] - A[1], E[2] - A[2]], e2 = [F[0] - A[0], F[1] - A[1], F[2] - A[2]], N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], L = Math.hypot(...N); if (L < 1e-12) continue;
      const c0 = [0, 1, 2].map((k) => Math.max(0, Math.floor((Math.min(A[k], E[k], F[k]) - B - lo[k]) / h))), c1 = [0, 1, 2].map((k) => Math.min(n[k] - 1, Math.ceil((Math.max(A[k], E[k], F[k]) + B - lo[k]) / h)));
      const d00 = e1[0] ** 2 + e1[1] ** 2 + e1[2] ** 2, d01 = e1[0] * e2[0] + e1[1] * e2[1] + e1[2] * e2[2], d11 = e2[0] ** 2 + e2[1] ** 2 + e2[2] ** 2, den = d00 * d11 - d01 * d01;
      for (let i = c0[0]; i <= c1[0]; i++) for (let j = c0[1]; j <= c1[1]; j++) for (let k = c0[2]; k <= c1[2]; k++) {
        const x = lo[0] + i * h - A[0], y = lo[1] + j * h - A[1], z = lo[2] + k * h - A[2], pl = (x * N[0] + y * N[1] + z * N[2]) / L; if (Math.abs(pl) > B) continue;
        const d20 = x * e1[0] + y * e1[1] + z * e1[2], d21 = x * e2[0] + y * e2[1] + z * e2[2]; let u = (d11 * d20 - d01 * d21) / den, v = (d00 * d21 - d01 * d20) / den;
        if (u < 0 || v < 0 || u + v > 1) { // nearest point on the rim
          let best = 1e9, bu = 0, bv = 0; const try_ = (uu, vv) => { const q = (x - uu * e1[0] - vv * e2[0]) ** 2 + (y - uu * e1[1] - vv * e2[1]) ** 2 + (z - uu * e1[2] - vv * e2[2]) ** 2; if (q < best) { best = q; bu = uu; bv = vv; } }, cl = (q) => Math.min(1, Math.max(0, q));
          try_(cl(d20 / d00), 0); try_(0, cl(d21 / d11)); { const w = cl(((x - e1[0]) * (e2[0] - e1[0]) + (y - e1[1]) * (e2[1] - e1[1]) + (z - e1[2]) * (e2[2] - e1[2])) / (d00 + d11 - 2 * d01)); try_(1 - w, w); } u = bu; v = bv; }
        const dist = Math.hypot(x - u * e1[0] - v * e2[0], y - u * e1[1] - v * e2[1], z - u * e1[2] - v * e2[2]), q = this.id(i, j, k);
        if (dist < near[q] - 1e-6 || (dist < near[q] + 1e-6 && pl > 0)) { near[q] = Math.min(dist, near[q]); sgn[q] = pl >= 0 ? 1 : -1; } } }
    if (sheet) { for (let q = 0; q < d.length; q++) if (near[q] < 1e2) d[q] = Math.min(d[q], near[q] - sheet); return this; }
    // outside = reachable from the border without passing the band's inner side
    const out = new Uint8Array(d.length), st = []; const push = (i, j, k) => { if (i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2]) return; const q = this.id(i, j, k); if (out[q] || (near[q] < 1e2 && sgn[q] < 0)) return; out[q] = 1; st.push(i, j, k); };
    for (let i = 0; i < n[0]; i++) for (let k = 0; k < n[2]; k++) { push(i, n[1] - 1, k); } for (let j = 0; j < n[1]; j++) { for (let i = 0; i < n[0]; i++) { push(i, j, 0); push(i, j, n[2] - 1); } for (let k = 0; k < n[2]; k++) { push(0, j, k); push(n[0] - 1, j, k); } }
    while (st.length) { const k = st.pop(), j = st.pop(), i = st.pop(); push(i + 1, j, k); push(i - 1, j, k); push(i, j + 1, k); push(i, j - 1, k); push(i, j, k + 1); push(i, j, k - 1); }
    for (let q = 0; q < d.length; q++) d[q] = Math.min(d[q], near[q] < 1e2 ? near[q] * sgn[q] : out[q] ? B : -B); return this;
  }
  /** Distance and outward direction at a point. */
  at(x, y, z, g) {
    const { lo, h, n, d } = this, X = (x - lo[0]) / h, Y = (y - lo[1]) / h, Z = (z - lo[2]) / h, i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z); let r = 1;
    g[0] = g[2] = 0; g[1] = 1; if (i >= 0 && j >= 0 && k >= 0 && i < n[0] - 1 && j < n[1] - 1 && k < n[2] - 1) {
      const a = X - i, b = Y - j, c = Z - k, s1 = n[2], s0 = n[1] * n[2], q = i * s0 + j * s1 + k, v000 = d[q], v001 = d[q + 1], v010 = d[q + s1], v011 = d[q + s1 + 1], v100 = d[q + s0], v101 = d[q + s0 + 1], v110 = d[q + s0 + s1], v111 = d[q + s0 + s1 + 1];
      const x00 = v000 + (v100 - v000) * a, x01 = v001 + (v101 - v001) * a, x10 = v010 + (v110 - v010) * a, x11 = v011 + (v111 - v011) * a, y0 = x00 + (x10 - x00) * b, y1 = x01 + (x11 - x01) * b; r = y0 + (y1 - y0) * c;
      if (r < 0.05) { const gz = y1 - y0, gy = (x10 - x00) * (1 - c) + (x11 - x01) * c, gx = ((v100 - v000) * (1 - b) + (v110 - v010) * b) * (1 - c) + ((v101 - v001) * (1 - b) + (v111 - v011) * b) * c, l = Math.hypot(gx, gy, gz); if (l > 1e-9) { g[0] = gx / l; g[1] = gy / l; g[2] = gz / l; } } }
    if (y - this.floor < r) { r = y - this.floor; g[0] = g[2] = 0; g[1] = 1; } return r;
  }
}

/**
 * bodies: { P: Float64Array, ix, edges?, quads, wind: outward triangles when closed, bend, stretch, fill?: { vol, soft, rho }, mass (kg/m²), from: second it appears, gap, pins }
 * Everything moves together; soft against soft by a minimum distance between points.
 */
export function relax(bodies, field, o = {}) {
  const T = o.time ?? 3, rate = o.rate ?? 60, sub = o.sub ?? 14, dt = 1 / (rate * sub), mu = o.friction ?? 0.55, g = [0, 0, 0], N = bodies.reduce((n, b) => n + b.P.length / 3, 0);
  const X = new Float64Array(N * 3), V = new Float64Array(N * 3), Q = new Float64Array(N * 3), W = new Float64Array(N), of = new Int16Array(N), on = new Uint8Array(N), G = new Float64Array(N * 3); let at = 0;
  const C = []; for (const [bi, b] of bodies.entries()) { b.at = at; const n = b.P.length / 3; X.set(b.P, at * 3); of.fill(bi, at, at + n);
    const area = new Float64Array(n), P = b.P; for (let t = 0; t < b.ix.length; t += 3) { const [i, j, k] = [b.ix[t], b.ix[t + 1], b.ix[t + 2]], u = [0, 1, 2].map((q) => P[j * 3 + q] - P[i * 3 + q]), v = [0, 1, 2].map((q) => P[k * 3 + q] - P[i * 3 + q]), a = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 6; area[i] += a; area[j] += a; area[k] += a; }
    for (let i = 0; i < n; i++) W[at + i] = 1 / ((b.mass ?? 0.4) * Math.max(area[i], 1e-7)); for (const i of b.pins ?? []) W[at + i] = 0;
    for (const [i, j, l, s] of b.springs) C.push(at + i, at + j, l, s); at += n; }
  const nc = C.length / 4, ci = new Int32Array(nc), cj = new Int32Array(nc), cl = new Float64Array(nc), cs = new Float64Array(nc); for (let i = 0; i < nc; i++) { ci[i] = C[i * 4]; cj[i] = C[i * 4 + 1]; cl[i] = C[i * 4 + 2]; cs[i] = C[i * 4 + 3] / (dt * dt); }
  const gap = o.gap ?? 0.011, cell = gap * 1.05, near = [], steps = Math.round(T * rate);
  const pairs = () => { near.length = 0; const H = new Map(), key = (a, b, c) => (a + 512) * 1048576 + (b + 512) * 1024 + (c + 512), r2 = (gap * 1.6) ** 2, c = gap * 1.6; for (let i = 0; i < N; i++) { if (!on[i]) continue; const a = Math.floor(X[i * 3] / c), b = Math.floor(X[i * 3 + 1] / c), d = Math.floor(X[i * 3 + 2] / c);
    for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (let w = -1; w <= 1; w++) { const L = H.get(key(a + u, b + v, d + w)); if (L) for (const j of L) { if (of[i] === of[j] && !bodies[of[i]].self) continue; const q = (X[i * 3] - X[j * 3]) ** 2 + (X[i * 3 + 1] - X[j * 3 + 1]) ** 2 + (X[i * 3 + 2] - X[j * 3 + 2]) ** 2; if (q > r2) continue; if (of[i] === of[j]) { const R = bodies[of[i]].rest, s = bodies[of[i]].at, m = (R[(i - s) * 2] - R[(j - s) * 2]) ** 2 + (R[(i - s) * 2 + 1] - R[(j - s) * 2 + 1]) ** 2; if (m < (gap * 2.2) ** 2) continue; } near.push(i, j); } }
    const k = key(a, b, d), L = H.get(k); if (L) L.push(i); else H.set(k, [i]); } };
  for (let f = 0; f < steps; f++) {
    const now = f / rate, end = Math.max(0, now - (T - 0.8)) / 0.8; for (const b of bodies) if (now >= (b.from ?? 0)) on.fill(1, b.at, b.at + b.P.length / 3); if (o.solid) o.solid(now); if (bodies.length > 1 || bodies[0].self) pairs();
    for (let s = 0; s < sub; s++) {
      const drag = 1 - dt * (1.5 + 14 * end);
      for (const b of bodies) if (on[b.at] && b.fill) { // the filling: its own weight, most at the bottom, plus air that hardly escapes
        const a = b.at, ix = b.ix; let vol = 0, top = -1e9; G.fill(0, a * 3, (a + b.P.length / 3) * 3); for (let i = a; i < a + b.P.length / 3; i++) top = Math.max(top, X[i * 3 + 1]);
        for (let t = 0; t < ix.length; t += 3) { const i = (a + ix[t]) * 3, j = (a + ix[t + 1]) * 3, k = (a + ix[t + 2]) * 3, ux = X[j] - X[i], uy = X[j + 1] - X[i + 1], uz = X[j + 2] - X[i + 2], vx = X[k] - X[i], vy = X[k + 1] - X[i + 1], vz = X[k + 2] - X[i + 2], nx = (uy * vz - uz * vy) / 6, ny = (uz * vx - ux * vz) / 6, nz = (ux * vy - uy * vx) / 6; vol += nx * X[i] + ny * X[i + 1] + nz * X[i + 2];
          for (const q of [i, j, k]) { G[q] += nx; G[q + 1] += ny; G[q + 2] += nz; } }
        const p = Math.max(0, b.fill.soft * (b.fill.vol / Math.max(1e-6, vol) - 1)); b.vol = vol; for (let i = a; i < a + b.P.length / 3; i++) { const h = b.fill.rho * 9.81 * (top - X[i * 3 + 1]), k = (p + h) * W[i] * dt; V[i * 3] += G[i * 3] * k; V[i * 3 + 1] += G[i * 3 + 1] * k; V[i * 3 + 2] += G[i * 3 + 2] * k; }
        const load = b.fill.rho * vol * 9.81 / (b.P.length / 3); for (let i = a; i < a + b.P.length / 3; i++) V[i * 3 + 1] -= 0 * load; }
      for (let i = 0; i < N; i++) { if (!on[i] || !W[i]) { for (let k = 0; k < 3; k++) Q[i * 3 + k] = X[i * 3 + k]; continue; } V[i * 3 + 1] -= 9.81 * dt; for (let k = 0; k < 3; k++) { const q = i * 3 + k; V[q] = Math.max(-3, Math.min(3, V[q] * drag)); Q[q] = X[q]; X[q] += V[q] * dt; } }
      for (let c = 0; c < nc; c++) { const i = ci[c], j = cj[c]; if (!on[i]) continue; const a = i * 3, b = j * 3, dx = X[b] - X[a], dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, w = W[i] + W[j]; if (!w) continue; const k = (l - cl[c]) / (w + cs[c]) / l; X[a] += dx * k * W[i]; X[a + 1] += dy * k * W[i]; X[a + 2] += dz * k * W[i]; X[b] -= dx * k * W[j]; X[b + 1] -= dy * k * W[j]; X[b + 2] -= dz * k * W[j]; }
      for (let c = 0; c < near.length; c += 2) { const i = near[c], j = near[c + 1], a = i * 3, b = j * 3, dx = X[b] - X[a], dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9; if (l >= gap) continue; const w = W[i] + W[j]; if (!w) continue; const k = (l - gap) / w / l * 0.6; X[a] += dx * k * W[i]; X[a + 1] += dy * k * W[i]; X[a + 2] += dz * k * W[i]; X[b] -= dx * k * W[j]; X[b + 1] -= dy * k * W[j]; X[b + 2] -= dz * k * W[j];
        const rx = (X[a] - Q[a]) - (X[b] - Q[b]), ry = (X[a + 1] - Q[a + 1]) - (X[b + 1] - Q[b + 1]), rz = (X[a + 2] - Q[a + 2]) - (X[b + 2] - Q[b + 2]), f2 = 0.35 / w; X[a] -= rx * f2 * W[i]; X[a + 1] -= ry * f2 * W[i]; X[a + 2] -= rz * f2 * W[i]; X[b] += rx * f2 * W[j]; X[b + 1] += ry * f2 * W[j]; X[b + 2] += rz * f2 * W[j]; }
      for (const e of o.press ?? []) { const q = (now + s * dt - e.t0) / (e.t1 - e.t0); if (q <= 0 || q >= 1) continue; const cy = e.y - e.depth * Math.min(1, 1.6 * Math.sin(Math.PI * q)), [rx, ry, rz] = e.r; // somebody sits down and gets up
        for (let i = 0; i < N; i++) { if (!on[i]) continue; const a = i * 3, u = (X[a] - e.x) / rx, v = (X[a + 1] - cy) / ry, w = (X[a + 2] - e.z) / rz, l = Math.sqrt(u * u + v * v + w * w); if (l >= 1 || l < 1e-6) continue; X[a] = e.x + u / l * rx; X[a + 1] = cy + v / l * ry; X[a + 2] = e.z + w / l * rz; } }
      for (let i = 0; i < N; i++) { if (!on[i] || !W[i]) continue; const a = i * 3, th = bodies[of[i]].skin ?? 0.003, d = field.at(X[a], X[a + 1], X[a + 2], g); if (d >= th) continue; const push = Math.min(th - d, 0.01); X[a] += g[0] * push; X[a + 1] += g[1] * push; X[a + 2] += g[2] * push;
        const tx = X[a] - Q[a], ty = X[a + 1] - Q[a + 1], tz = X[a + 2] - Q[a + 2], n = tx * g[0] + ty * g[1] + tz * g[2], sx = tx - n * g[0], sy = ty - n * g[1], sz = tz - n * g[2], sl = Math.sqrt(sx * sx + sy * sy + sz * sz), m = bodies[of[i]].grip ?? mu, k = sl < 1e-12 ? 0 : Math.min(1, (m * (push + 4e-6)) / sl); X[a] -= sx * k; X[a + 1] -= sy * k; X[a + 2] -= sz * k; if (n > 0) { Q[a] += n * g[0]; Q[a + 1] += n * g[1]; Q[a + 2] += n * g[2]; } } // being pushed out is no reason to fly off
      for (let i = 0; i < N * 3; i++) V[i] = (X[i] - Q[i]) / dt;
    }
    if (o.press?.some((e) => now > e.t0 && now < e.t1)) for (let c = 0; c < nc; c++) { const k = bodies[of[ci[c]]].memory; if (!k) continue; const a = ci[c] * 3, b = cj[c] * 3, l = Math.hypot(X[b] - X[a], X[b + 1] - X[a + 1], X[b + 2] - X[a + 2]), r = cl[c]; if (Math.abs(l - r) > r * 0.004) cl[c] += (l - r) * k; } // cloth and foam remember a little
    o.each?.(f, X);
  }
  let e = 0; for (let i = 0; i < N * 3; i++) e = Math.max(e, Math.abs(V[i])); for (const b of bodies) b.out = X.slice(b.at * 3, b.at * 3 + b.P.length); return { speed: e };
}
/** Springs of a mesh given as grid links: list of [i, j, compliance] → rest length from `rest` positions times `slack`. */
export const springs = (P, links, slack = 1) => links.map(([i, j, c, s]) => [i, j, Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]) * (s ?? slack), c]);

// Small flat BVH over a triangle soup (offline bake only). Float32Array of 9 floats per triangle in, typed arrays out.
export function buildBVH(tris) {
  const n = tris.length / 9, ids = new Uint32Array(n), c = new Float32Array(n * 3), lo = new Float32Array(n * 3), hi = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { ids[i] = i; for (let k = 0; k < 3; k++) { const a = tris[i * 9 + k], b = tris[i * 9 + 3 + k], d = tris[i * 9 + 6 + k]; lo[i * 3 + k] = Math.min(a, b, d); hi[i * 3 + k] = Math.max(a, b, d); c[i * 3 + k] = (a + b + d) / 3; } }
  const box = new Float32Array(Math.max(1, n) * 2 * 6), node = new Int32Array(Math.max(1, n) * 2 * 2); // node: [leaf ? -(start+1) : left, leaf ? count : right]
  let used = 1;
  const B = 12, stack = [[0, 0, n]];
  while (stack.length) {
    const [at, s, e] = stack.pop();
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], cb = [...b];
    for (let i = s; i < e; i++) { const t = ids[i] * 3; for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], lo[t + k]); b[k + 3] = Math.max(b[k + 3], hi[t + k]); cb[k] = Math.min(cb[k], c[t + k]); cb[k + 3] = Math.max(cb[k + 3], c[t + k]); } }
    box.set(b, at * 6);
    let best = Infinity, ax = -1, cut = 0;
    if (e - s > 4) for (let k = 0; k < 3; k++) {
      const w = cb[k + 3] - cb[k]; if (w < 1e-6) continue;
      const bins = Array.from({ length: B }, () => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity, 0]);
      for (let i = s; i < e; i++) { const t = ids[i] * 3, q = bins[Math.min(B - 1, Math.floor((c[t + k] - cb[k]) / w * B))]; for (let m = 0; m < 3; m++) { q[m] = Math.min(q[m], lo[t + m]); q[m + 3] = Math.max(q[m + 3], hi[t + m]); } q[6]++; }
      const area = (q) => { const x = q[3] - q[0], y = q[4] - q[1], z = q[5] - q[2]; return q[6] ? x * y + y * z + z * x : 0; };
      const grow = (a, q) => { for (let m = 0; m < 3; m++) { a[m] = Math.min(a[m], q[m]); a[m + 3] = Math.max(a[m + 3], q[m + 3]); } a[6] += q[6]; };
      const R = []; let acc = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity, 0];
      for (let i = B - 1; i > 0; i--) { grow(acc, bins[i]); R[i] = area(acc) * acc[6]; }
      acc = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity, 0];
      for (let i = 0; i < B - 1; i++) { grow(acc, bins[i]); const cost = area(acc) * acc[6] + R[i + 1]; if (acc[6] && acc[6] < e - s && cost < best) { best = cost; ax = k; cut = cb[k] + w * (i + 1) / B; } }
    }
    let m = s;
    if (ax >= 0) { for (let i = s, j = e - 1; ;) { while (i <= j && c[ids[i] * 3 + ax] < cut) i++; while (i <= j && c[ids[j] * 3 + ax] >= cut) j--; if (i >= j) { m = i; break; } const t = ids[i]; ids[i] = ids[j]; ids[j] = t; } if (m === s || m === e) m = (s + e) >> 1; }
    if (ax < 0) { node[at * 2] = -(s + 1); node[at * 2 + 1] = e - s; continue; }
    const L = used, Rr = used + 1; used += 2;
    node[at * 2] = L; node[at * 2 + 1] = Rr;
    stack.push([L, s, m], [Rr, m, e]);
  }
  const T = new Float32Array(n * 9); // reordered: v0, e1, e2
  for (let i = 0; i < n; i++) { const s = ids[i] * 9; for (let k = 0; k < 3; k++) { T[i * 9 + k] = tris[s + k]; T[i * 9 + 3 + k] = tris[s + 3 + k] - tris[s + k]; T[i * 9 + 6 + k] = tris[s + 6 + k] - tris[s + k]; } }
  return { box: box.slice(0, used * 6), node: node.slice(0, used * 2), tri: T };
}
const st = new Int32Array(128);
/** count = 0: nearest hit (out.t, out.back). count = 1: number of hits (≤ 6) and the nearest distance. Misses give t = far. */
export function trace(bvh, ox, oy, oz, dx, dy, dz, far, count, out) {
  const { box, node, tri } = bvh; out.t = far; out.back = false; out.n = 0;
  if (!tri.length) return;
  const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
  let sp = 0, lim = far; st[sp++] = 0;
  while (sp) {
    const at = st[--sp], b = at * 6;
    let a = (box[b] - ox) * ix, c = (box[b + 3] - ox) * ix, t0 = a < c ? a : c, t1 = a < c ? c : a;
    a = (box[b + 1] - oy) * iy; c = (box[b + 4] - oy) * iy; let l = a < c ? a : c, h = a < c ? c : a; if (l > t0) t0 = l; if (h < t1) t1 = h;
    a = (box[b + 2] - oz) * iz; c = (box[b + 5] - oz) * iz; l = a < c ? a : c; h = a < c ? c : a; if (l > t0) t0 = l; if (h < t1) t1 = h;
    if (t1 < 0 || t0 > t1 || t0 > lim) continue;
    const L = node[at * 2];
    if (L > 0) {
      const R = node[at * 2 + 1];
      const cl = (box[L * 6] + box[L * 6 + 3] - box[R * 6] - box[R * 6 + 3]) * dx + (box[L * 6 + 1] + box[L * 6 + 4] - box[R * 6 + 1] - box[R * 6 + 4]) * dy + (box[L * 6 + 2] + box[L * 6 + 5] - box[R * 6 + 2] - box[R * 6 + 5]) * dz;
      if (cl < 0) { st[sp++] = R; st[sp++] = L; } else { st[sp++] = L; st[sp++] = R; }
      continue;
    }
    for (let i = -L - 1, e = i + node[at * 2 + 1]; i < e; i++) {
      const k = i * 9, e1x = tri[k + 3], e1y = tri[k + 4], e1z = tri[k + 5], e2x = tri[k + 6], e2y = tri[k + 7], e2z = tri[k + 8];
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
      if (det > -1e-10 && det < 1e-10) continue;
      const f = 1 / det, sx = ox - tri[k], sy = oy - tri[k + 1], sz = oz - tri[k + 2], u = f * (sx * px + sy * py + sz * pz);
      if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (dx * qx + dy * qy + dz * qz);
      if (v < 0 || u + v > 1) continue;
      const t = f * (e2x * qx + e2y * qy + e2z * qz);
      if (t < 1e-4 || t > lim) continue;
      out.n++;
      if (t < out.t) { out.t = t; out.back = det < 0; if (!count) lim = t; }
      if (count && out.n >= 6) return;
    }
  }
}

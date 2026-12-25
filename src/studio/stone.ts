// VIS-02A direction C: dressed limestone. Same course heights and scale (1.2 m) as today's ashlar map, so nothing has to be
// remapped. RGB = value with a trace of bed colour, A = height: drafted margins, tooled faces, soft arrises, recessed joints.
import * as THREE from 'three';
const h2 = (x: number, y: number, s: number) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vn(x: number, y: number, p: number, s: number) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), m = (k: number) => ((k % p) + p) % p; const a = h2(m(ix), m(iy), s), b = h2(m(ix + 1), m(iy), s), c = h2(m(ix), m(iy + 1), s), d = h2(m(ix + 1), m(iy + 1), s); return ((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v) * 2 - 1; }
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let t0: THREE.DataTexture | null = null;
export function stoneTexture(N = 512) {
  if (t0) return t0;
  const d = new Uint8Array(N * N * 4), rows = [52, 44, 60, 48, 52].map((h) => (h / 256) * 1.2), m = 1.2 / N; let y0 = 0;
  const blocks = rows.map((h, i) => { const w: number[] = []; let x = 0; while (x < 1.2 - 0.2) { const k = Math.min(1.2 - x, 0.3 + h2(i, w.length, 3) * 0.28); w.push(k); x += k; } w[w.length - 1] += 1.2 - w.reduce((a, b) => a + b, 0); const r = { y: y0, h, w, off: h2(i, 9, 5) * 1.2 }; y0 += h; return r; });
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const X = (i + 0.5) * m, Y = (j + 0.5) * m, ri = blocks.findIndex((b) => Y < b.y + b.h), r = blocks[ri < 0 ? 4 : ri]; let x = (X + r.off) % 1.2, k = 0; while (k < r.w.length - 1 && x > r.w[k]) { x -= r.w[k]; k++; }
    const w = r.w[k], y = Y - r.y, id = ri * 10 + k, wob = 0.0016 * vn(X / 0.03, Y / 0.03, 40, 8), e = Math.min(x, w - x, y, r.h - y) + wob;
    const joint = 1 - sst(0.0025, 0.0055, e), arris = sst(0.004, 0.012, e), margin = 1 - sst(0.02, 0.026, e); // a chiselled border round a tooled field
    const ang = 0.9 + (h2(id, 1, 7) - 0.5) * 0.5, s = X * Math.cos(ang) + Y * Math.sin(ang), tool = Math.sin((s / 0.011 + vn(X / 0.05, Y / 0.05, 24, 11) * 1.3) * 6.283) * (1 - margin) * (0.45 + 0.55 * h2(id, 2, 7));
    const grain = vn(X / 0.0047, Y / 0.0047, 256, 12), cloud = vn(X / 0.1, Y / 0.05, 24, 13), pit = sst(0.72, 0.85, vn(X / 0.0094, Y / 0.0094, 128, 14)) * sst(0, 0.5, vn(X / 0.12, Y / 0.12, 10, 15));
    const bed = h2(id, 3, 7) - 0.5, warm = (h2(id, 4, 7) - 0.5) * 0.045 + cloud * 0.01;
    const v = (0.88 + bed * 0.13 + cloud * 0.035 + grain * 0.022 + tool * 0.014 - pit * 0.16) * (1 - joint * 0.3) * (0.95 + 0.05 * arris), o = (j * N + i) * 4;
    const h = 0.62 * arris * (1 - joint) + 0.2 * (1 - joint) + tool * 0.032 - pit * 0.2 + grain * 0.03 + (1 - margin) * 0.05;
    for (const [c, g] of [[0, 1 + warm], [1, 1], [2, 1 - warm]]) d[o + c] = Math.max(0, Math.min(255, 255 * Math.pow(Math.max(0, v * g), 1 / 1.15))); d[o + 3] = Math.max(0, Math.min(255, h * 255));
  }
  t0 = new THREE.DataTexture(d, N, N); t0.colorSpace = THREE.SRGBColorSpace; t0.wrapS = t0.wrapT = THREE.RepeatWrapping; t0.magFilter = THREE.LinearFilter; t0.minFilter = THREE.LinearMipmapLinearFilter; t0.generateMipmaps = true; t0.anisotropy = 4; t0.needsUpdate = true; return t0;
}

// VIS-05B: natural stone for floor and steps, one tile of 1.6 m, made while the house is built (about 40 ms) so nothing has to be downloaded.
// RGB = value with a trace of warmth, A = height: slow swell, faint beds, small pits, a few old scratches. No joints: those are geometry.
import * as THREE from 'three';
const h2 = (x: number, y: number, s: number) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x: number, y: number, p: number, q: number, s: number) => { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), m = (k: number, n: number) => ((k % n) + n) % n; const a = h2(m(ix, p), m(iy, q), s), b = h2(m(ix + 1, p), m(iy, q), s), c = h2(m(ix, p), m(iy + 1, q), s), d = h2(m(ix + 1, p), m(iy + 1, q), s); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; };
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let t0: THREE.DataTexture | null = null;
export function flagTexture(N = 512) {
  if (t0) return t0; const d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N, w = vn(u * 6, v * 6, 6, 6, 21) - 0.5;
    const big = vn(u * 5, v * 5, 5, 5, 1) - 0.5, mid = vn(u * 17 + w * 2, v * 17, 17, 17, 2) - 0.5, bed = vn(u * 5 + w * 1.4, v * 46 + w * 5, 5, 46, 3) - 0.5, fine = vn(u * 128, v * 128, 128, 128, 4) - 0.5, dust = h2(i, j, 5) - 0.5, shell = sst(0.8, 0.9, vn(u * 60, v * 84, 60, 84, 6)), pit = sst(0.8, 0.9, vn(u * 90, v * 90, 90, 90, 7)) * sst(0.45, 0.75, vn(u * 9, v * 9, 9, 9, 8));
    const val = 0.8 + big * 0.1 + mid * 0.075 + bed * 0.07 + fine * 0.035 + dust * 0.025 + shell * 0.045 - pit * 0.1, warm = big * 0.05 + mid * 0.04, o = (j * N + i) * 4;
    d[o] = 255 * Math.min(1, val * (1 + warm)); d[o + 1] = 255 * Math.min(1, val); d[o + 2] = 255 * Math.min(1, val * (1 - warm)); d[o + 3] = 255 * Math.min(1, Math.max(0, 0.5 + big * 0.5 + mid * 0.2 + bed * 0.12 + fine * 0.08 - pit * 0.3)); }
  t0 = new THREE.DataTexture(d, N, N); t0.colorSpace = THREE.SRGBColorSpace; t0.wrapS = t0.wrapT = THREE.RepeatWrapping; t0.magFilter = THREE.LinearFilter; t0.minFilter = THREE.LinearMipmapLinearFilter; t0.generateMipmaps = true; t0.anisotropy = 8; t0.needsUpdate = true; return t0;
}

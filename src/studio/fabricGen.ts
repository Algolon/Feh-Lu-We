// VIS-04A: the sheet of soft materials, computed. Pure arithmetic without three.js, so scripts/assets/fabric.mjs can run it
// in Node; the game loads the picture that script makes. Every layer repeats without a seam. Four values per point:
//   0 tone     how light the thread or skin is (204 = the colour as it is)
//   1 drift    which way the colour leans here, and the lie of the pile; read a second time at a larger scale by the shader
//   2 height   for relief
//   3 polish   where it catches the light
export const FABRICS = ['weave', 'wool', 'leather', 'velvet', 'linen', 'blanket', 'curtain', 'leaf'] as const;
/** VIS-04B, the curtain studies: one more layer behind the eight, a different one per study. The sheet of E+ Assets itself does not change. */
export const EXTRA = ['rand', 'pellen'] as const;
export type Fabric = (typeof FABRICS)[number] | (typeof EXTRA)[number];
export const layerOf = (k: Fabric) => { const i = (FABRICS as readonly string[]).indexOf(k); return i < 0 ? FABRICS.length : i; };
/** Metres per repeat (leaf: one leaf). */
export const TILE: Record<Fabric, number> = { weave: 0.25, wool: 0.22, leather: 0.36, velvet: 0.4, linen: 0.2, blanket: 0.192, curtain: 0.3, leaf: 1, rand: 0.3, pellen: 0.3 };

const TAU = Math.PI * 2, mix = (a: number, b: number, t: number) => a + (b - a) * t, cl = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sst = (v: number, a: number, b: number) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const h2 = (x: number, y: number, s: number) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647 ^ 0x5bd1e995)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const wrap = (i: number, n: number) => ((i % n) + n) % n;
/** Value noise, nx × ny cells per repeat. */
const noise = (u: number, v: number, nx: number, ny: number, s: number) => { const x = u * nx, y = v * ny, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), q = (p: number, r: number) => h2(wrap(p, nx), wrap(r, ny), s); return mix(mix(q(i, j), q(i + 1, j), a), mix(q(i, j + 1), q(i + 1, j + 1), a), b); };
const fbm = (u: number, v: number, n: number, s: number, o = 3) => { let t = 0, a = 0.5, w = 0; for (let k = 0; k < o; k++) { t += a * noise(u, v, n << k, n << k, s + k * 17); w += a; a *= 0.55; } return t / w; };
/** Cells of a skin: distance to the nearest edge between two of n × n scattered points, and that cell's own number. */
const cells = (u: number, v: number, n: number, s: number): [number, number] => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0; for (let p = i - 1; p <= i + 1; p++) for (let q = j - 1; q <= j + 1; q++) { const wx = wrap(p, n), wy = wrap(q, n), d = Math.hypot(p + 0.15 + 0.7 * h2(wx, wy, s) - x, q + 0.15 + 0.7 * h2(wx, wy, s + 1) - y); if (d < a) { b = a; a = d; id = h2(wx, wy, s + 2); } else if (d < b) b = d; } return [b - a, id]; };
/** Over and under: height of warp and weft at a crossing; yarns per repeat nx × ny, `over` says which lies on top. */
const woven = (u: number, v: number, nx: number, ny: number, over: (i: number, j: number) => boolean) => { const x = u * nx, y = v * ny, i = Math.floor(x), j = Math.floor(y), a = Math.sin((x - i) * Math.PI), b = Math.sin((y - j) * Math.PI), warp = over(i, j); return { h: warp ? 0.45 * a + 0.55 * a * b : 0.45 * b + 0.55 * a * b, warp, i: wrap(i, nx), j: wrap(j, ny) }; };

/** Centimetres from the middle of the border and along it, 30 to a repeat. */
const fern = (x: number, y: number) => {
  const xs = 2.3 * Math.sin(y / 30 * TAU), side = x > xs ? 1 : -1, d = Math.abs(x - xs), bend = Math.sin(y / 30 * TAU) * side; if (d < 0.2) return true;
  const L = 3.7 - 1.7 * bend, f0 = (y - 0.95 * d + 0.07 * d * d) / 2.5 + (side > 0 ? 0.5 : 0), f = Math.abs(f0 - Math.round(f0)) * 2.5, t = d / L; if (t < 1 && (f < 0.13 || f < 0.98 * Math.pow(1 - t, 0.75) * (0.28 + 0.72 * Math.abs(Math.sin(d * Math.PI / 0.72))))) return true; // a leaf of the fern: lobed, thinner towards its tip
  for (const [cx, cy, s] of [[-4.3, 7.5, -1], [4.3, 22.5, 1]]) { const q = y - cy + 3.2, r = (x - cx) * s; if (q < 0 || q > 6.6 || Math.abs(r) > 1.8) continue; const st = 0.35 * Math.sin(q * 0.5); if (Math.abs(r - st) < 0.12 && q < 6) return true; const k = Math.round(q / 0.8), sd = k % 2 ? 1 : -1, w = 1 - 0.09 * k; if (k > 1 && Math.hypot((r - st - sd * 0.62 * w) / (0.42 * w + 0.1), (q - k * 0.8) / 0.4) < 1) return true; }
  return false; };
/** Sixty steps of five millimetres: two repeats of 15 cm. */
const HALF = [0, 0, 0, 1, 2, 2, 2, 2, 1, 3, 3, 1, 0, 1, 3], DRAFT = [...HALF, ...[...HALF].reverse()], TIE = [[1, 0, 0, 1], [0, 0, 1, 0], [0, 1, 1, 0], [1, 0, 0, 0]];

type Px = [tone: number, drift: number, height: number, polish: number];
const LAYER: Record<Exclude<Fabric, 'weave'>, (u: number, v: number) => Px> = {
  /** Tweed: a twill of thick yarn, each yarn its own shade, now and then a fleck. */
  wool: (u, v) => { const n = 56, w = woven(u + 0.0016 * Math.sin(v * TAU * 3), v, n, n, (i, j) => wrap(i + j, 4) < 2), yarn = h2(w.warp ? w.i : w.j, +w.warp, 5), fuzz = noise(u, v, 128, 128, 6), slow = fbm(u, v, 5, 7), fleck = h2(w.i >> 1, w.j >> 1, 8) > 0.982 ? 1 : 0;
    return [0.68 + 0.17 * w.h + 0.15 * (yarn - 0.5) + 0.1 * (fuzz - 0.5) + 0.12 * (slow - 0.5) + 0.12 * fleck, 0.5 + 0.5 * (yarn - 0.5) + 0.35 * (slow - 0.5) + 0.3 * fleck, 0.25 + 0.5 * w.h + 0.2 * fuzz, 0.1]; },
  /** Hide: small pebbles in patches, finer over the stretched parts, a few lines where it folds, wax worn off here and there. */
  leather: (u, v) => { const wx = u + 0.012 * (noise(u, v, 9, 9, 3) - 0.5), wy = v + 0.012 * (noise(u, v, 9, 9, 4) - 0.5), [e, id] = cells(wx, wy, 62, 11), [E] = cells(wx + 0.02 * (noise(u, v, 6, 6, 12) - 0.5), wy, 7, 13), slow = fbm(u, v, 4, 14), pebble = sst(e, 0.02, 0.32), line = 1 - sst(E, 0.0, 0.05), worn = sst(slow, 0.5, 0.72);
    return [0.79 + 0.055 * pebble + 0.04 * (id - 0.5) - 0.05 * line * (0.4 + 0.6 * noise(u, v, 11, 11, 15)) + 0.05 * (slow - 0.5), 0.5 + 0.5 * (slow - 0.5) + 0.16 * (id - 0.5), 0.2 + 0.6 * pebble - 0.3 * line, cl(0.5 + 0.32 * pebble + 0.2 * (worn - 0.4) - 0.15 * line)]; },
  /** Velvet: no threads to see; the pile lies this way and that where a hand went over it. */
  velvet: (u, v) => { const a = noise(u + 0.06 * noise(u, v, 4, 4, 21), v, 5, 3, 22), b = noise(u, v + 0.05 * noise(u, v, 5, 5, 23), 3, 9, 24), lie = sst(0.6 * a + 0.4 * b, 0.32, 0.68), row = 0.5 + 0.5 * Math.sin(u * 110 * TAU), fine = noise(u, v, 128, 128, 25); return [0.77 + 0.03 * row + 0.05 * (fine - 0.5) + 0.05 * (lie - 0.5), lie, 0.5, 0.2]; },
  /** Linen: plain weave of uneven yarn; the thick places run along the thread. */
  linen: (u, v) => { const n = 72, w = woven(u, v, n, n, (i, j) => wrap(i + j, 2) === 0), slubA = Math.pow(noise(u, v, n, 5, 31), 3), slubB = Math.pow(noise(u, v, 5, n, 32), 3), s = w.warp ? slubA : slubB, slow = fbm(u, v, 3, 33), yarn = h2(w.warp ? w.i : w.j, +w.warp, 34); return [0.7 + 0.13 * w.h + 0.17 * s + 0.09 * (yarn - 0.5) + 0.07 * (slow - 0.5), 0.5 + 0.5 * (yarn - 0.5) + 0.3 * (slow - 0.5) + 0.2 * s, 0.25 + 0.4 * w.h + 0.35 * s, 0.16]; },
  /** Blanket: thick yarn in a herringbone three centimetres wide, brushed. */
  blanket: (u, v) => { const n = 48, col = Math.floor(u * 6), x = u * 6 - col, slope = (col % 2 ? x : 1 - x) * 8, t = v * n / 2 + slope, k = Math.floor(t), rib = Math.sin((t - k) * Math.PI), edge = sst(Math.min(x, 1 - x), 0, 0.07), yarn = h2(wrap(k, n / 2), col, 41), fuzz = noise(u, v, 96, 96, 42), slow = fbm(u, v, 4, 43); return [0.62 + 0.21 * rib * (0.6 + 0.4 * edge) + 0.1 * (yarn - 0.5) + 0.13 * (fuzz - 0.5) + 0.06 * (slow - 0.5), 0.5 + 0.4 * (yarn - 0.5) + 0.4 * (slow - 0.5), 0.15 + 0.6 * rib * edge + 0.25 * fuzz, 0.1]; },
  /** Curtain: heavy felted wool; a faint rib runs down, softer and darker than the tweed. */
  curtain: (u, v) => { const n = 66, rib = Math.sin((u * n % 1) * Math.PI), yarn = h2(Math.floor(u * n), 0, 51), fuzz = noise(u, v, 128, 80, 52), run = noise(u, v, 40, 4, 53), slow = fbm(u, v, 4, 54); return [0.7 + 0.1 * rib + 0.08 * (yarn - 0.5) + 0.1 * (fuzz - 0.5) + 0.1 * (run - 0.5), 0.5 + 0.35 * (yarn - 0.5) + 0.5 * (slow - 0.5), 0.3 + 0.4 * rib + 0.2 * fuzz, 0.1]; },
  /** A leaf: u across (0…1), v from stem to tip. Midrib, side veins that leave it at an angle, paler edge. */
  leaf: (u, v) => { const x = Math.abs(u - 0.5) * 2, mid = Math.exp(-((x / 0.055) ** 2)), n = 9, t = v * n - x * 2.1 + (u > 0.5 ? 0.45 : 0), f = Math.abs(t - Math.round(t)), vein = Math.exp(-((f / 0.055) ** 2)) * (1 - 0.75 * x), swell = Math.sin(Math.PI * (t - Math.floor(t))), net = cells(u, v, 26, 61)[0], slow = fbm(u, v, 4, 62); return [0.72 + 0.2 * mid + 0.11 * vein + 0.05 * swell + 0.12 * (slow - 0.5) - 0.02 * (1 - sst(net, 0, 0.15)), 0.5 + 0.8 * (slow - 0.5) + 0.12 * mid, 0.35 + 0.4 * swell * (1 - x) - 0.3 * vein + 0.25 * mid, cl(0.62 + 0.2 * swell - 0.3 * vein - 0.25 * mid)]; },
  /** The curtain cloth with a border woven in, 15 cm wide (u 1/6…2/3): a fern that climbs, and in each bend a sprig of heather. Tone in tone. */
  rand: (u, v) => { const [t, d, h, p] = LAYER.curtain(u, v), n = 264, x = (Math.floor(u * n) + 0.5) / n * 30 - 12.5, y = (Math.floor(v * n) + 0.5) / n * 30, e = 7.5 - Math.abs(x); if (e < 0) return [t, d, h, p]; // the pattern goes thread by thread, as on a loom
    const on = (e > 0.35 && e < 0.62) || (e > 0.95 && e < 1.1) || (e > 1.25 && fern(x, y)); // in the border the cross thread carries the figure and lies on top
    const rib = Math.sin(((v * 132) % 1) * Math.PI), yarn = h2(Math.floor(v * 132), 1, 55), fuzz = noise(u, v, 128, 128, 56); return on ? [0.8 + 0.1 * rib + 0.07 * (yarn - 0.5) + 0.07 * (fuzz - 0.5), 0.86 + 0.12 * (yarn - 0.5), 0.62 + 0.3 * rib, 0.12] : [t * 0.94, d * 0.8, h * 0.8, p]; },
  /** Block damask: the same two threads everywhere, only which one lies on top changes. The blocks come from a weaver's draft: one row of numbers, read across and down. */
  pellen: (u, v) => { const n = 264, i = Math.floor(u * n), j = Math.floor(v * n), a = DRAFT[wrap(Math.floor(i / 4.4), DRAFT.length)], b = DRAFT[wrap(Math.floor(j / 4.4), DRAFT.length)], on = TIE[a][b] === 1, slow = fbm(u, v, 4, 57), fuzz = noise(u, v, 128, 100, 58);
    const rib = Math.sin((((on ? v : u) * 88) % 1) * Math.PI), yarn = h2(Math.floor((on ? v : u) * 88), +on, 59); return [(on ? 0.78 : 0.66) + 0.09 * rib + 0.07 * (yarn - 0.5) + 0.08 * (fuzz - 0.5), (on ? 0.72 : 0.42) + 0.2 * (yarn - 0.5) + 0.3 * (slow - 0.5), (on ? 0.5 : 0.3) + 0.35 * rib + 0.1 * fuzz, 0.1]; },
};
/** One layer, W × W, four bytes a point. Sampled 2 × 2, so thin threads do not sparkle. */
export function paint(k: Exclude<Fabric, 'weave'>, W: number): Uint8Array {
  const d = new Uint8Array(W * W * 4), f = LAYER[k]; for (let j = 0, o = 0; j < W; j++) for (let i = 0; i < W; i++, o += 4) { let a = 0, b = 0, c = 0, e = 0; for (const [p, q] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) { const r = f((i + p) / W, (j + q) / W); a += r[0]; b += r[1]; c += r[2]; e += r[3]; } d[o] = cl(a / 4) * 255; d[o + 1] = cl(b / 4) * 255; d[o + 2] = cl(c / 4) * 255; d[o + 3] = cl(e / 4) * 255; } return d;
}

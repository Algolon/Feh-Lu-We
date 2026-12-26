// VIS-02A direction C: wood as cut timber instead of a tinted stripe.
//   generator  every layer is computed from a log: growth rings round a wandering pith, pores along the fibre, rays, and
//              boards that are glued side by side. Plain-sawn, quarter-sawn and end grain are different cuts of that log.
//   mapping    for each part: which way the grain runs (its longest side), which faces are end grain, which species and
//              finish suit its size and place. Every part takes its own stretch of its own board.
//   runtime    one array texture, one fetch (as today). The layer number travels in the UV, the polish in the alpha.
import * as THREE from 'three';
import { getKit } from '../world/kit';
import { artMats } from '../world/artkit';
import type { Part } from '../core/study';

export const LAYERS = ['oakPlain', 'oakQuarter', 'oakEnd', 'walnutPlain', 'walnutEnd', 'structPlain', 'structEnd', 'floor'] as const;
type Layer = (typeof LAYERS)[number];
export const LAYER_STEP = 64;
/** metres covered by one layer: along the grain, across it */
const SPAN: Record<Layer, [number, number]> = {
  oakPlain: [1.6, 0.6], oakQuarter: [1.6, 0.6], oakEnd: [0.6, 0.6], walnutPlain: [1.6, 0.6], walnutEnd: [0.6, 0.6], structPlain: [2.4, 0.8], structEnd: [0.8, 0.8], floor: [3.6, 1.2],
};
const BOARDS: Record<Layer, number> = { oakPlain: 4, oakQuarter: 4, oakEnd: 4, walnutPlain: 3, walnutEnd: 3, structPlain: 2, structEnd: 2, floor: 6 };

// ---------------------------------------------------------------------------------------------- noise
const h2 = (x: number, y: number, s: number) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Value noise −1…1, periodic in x with period px (cells). */
function vn(x: number, y: number, px: number, s: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % px) + px) % px, x1 = (x0 + 1) % px;
  const a = h2(x0, iy, s), b = h2(x1, iy, s), c = h2(x0, iy + 1, s), d = h2(x1, iy + 1, s);
  return ((a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v) * 2 - 1;
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const sst = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

interface Species { early: number[]; late: number[]; pore: number[]; ring: number; poreAmt: number; gloss: number; ray: number; streak: number }
// sRGB 0…255
const SP: Record<'oak' | 'walnut' | 'struct' | 'floor', Species> = {
  oak: { early: [148, 108, 68], late: [104, 69, 39], pore: [66, 43, 25], ring: 0.0085, poreAmt: 0.5, gloss: 0.5, ray: 1, streak: 0.35 },
  walnut: { early: [112, 74, 49], late: [66, 42, 29], pore: [38, 24, 18], ring: 0.011, poreAmt: 0.17, gloss: 0.85, ray: 0, streak: 1 },
  struct: { early: [104, 78, 54], late: [72, 52, 37], pore: [38, 28, 21], ring: 0.009, poreAmt: 0.45, gloss: 0.14, ray: 0.2, streak: 0.5 },
  floor: { early: [146, 108, 70], late: [114, 79, 48], pore: [82, 55, 34], ring: 0.0095, poreAmt: 0.4, gloss: 0.6, ray: 0.7, streak: 0.4 },
};

/** One layer, W along the grain × H across. RGB = colour, A = polish. */
function paintLayer(out: Uint8Array, at: number, W: number, H: number, layer: Layer) {
  const sp = SP[layer.startsWith('oak') ? 'oak' : layer.startsWith('walnut') ? 'walnut' : layer === 'floor' ? 'floor' : 'struct'];
  const end = layer.endsWith('End'), [SU, SV] = SPAN[layer], nB = BOARDS[layer], bw = SV / nB, seed0 = LAYERS.indexOf(layer) * 1000;
  const px = SU / W, py = SV / H;
  for (let j = 0; j < H; j++) {
    const v = (j + 0.5) * py, b = Math.floor(v / bw), vb = v - b * bw - bw / 2; // position in this board, 0 = its centre
    for (let i = 0; i < W; i++) {
      const u = (i + 0.5) * px;
      // floorboards end somewhere: a butt joint per board; past it another piece of the tree begins
      const joint = layer === 'floor' ? h2(b, 5, 77) * SU : -1, len = SU * (0.38 + 0.24 * h2(b, 6, 77)), du = (((u - joint) % SU) + SU) % SU, piece = layer === 'floor' && du > len ? 50 : 0;
      const s = seed0 + b * 17 + piece, r0 = h2(b, piece, seed0 + 1), r1 = h2(b, piece, seed0 + 2), r2 = h2(b, piece, seed0 + 3);
      let r: number, ang = 0; // distance to the pith
      if (end) {
        // the pith lies below the board (plain-sawn stock): rings cross the end as arcs
        const cx = (r0 - 0.5) * bw * 0.6, cu = -(0.03 + r1 * 0.05);
        const x = vb - cx, y = (u % 0.15) - cu; r = Math.hypot(x, y) + vn(x * 60, y * 60, 1 << 20, s) * 0.0012; ang = Math.atan2(x, y);
      } else if (layer === 'oakQuarter' || (layer === 'floor' && r2 < 0.35)) {
        r = 0.2 + vb + vn(u / 0.4, vb / 0.08, Math.round(SU / 0.4), s) * 0.0045 + vn(u / 0.1, vb / 0.02, Math.round(SU / 0.1), s + 3) * 0.0007;
      } else {
        // the pith wanders under the face: where it comes near, the rings close into cathedrals
        const nU = Math.max(2, Math.round(SU / 0.8));
        const cx = (r0 - 0.5) * bw * 0.5 + vn((u / SU) * nU, 1.5, nU, s) * bw * 0.16, d = 0.03 + r1 * 0.02 + vn((u / SU) * nU, 7.5, nU, s + 1) * 0.024;
        r = Math.hypot(vb - cx, d) + vn(u / 0.1, vb / 0.03, Math.round(SU / 0.1), s + 2) * 0.0012;
      }
      // rings: wide years and narrow years; earlywood fades into dense latewood, then stops abruptly
      const w = sp.ring * mix(0.75, 1.5, r1), t = r / w + vn(r / (w * 6), 3.5, 1 << 20, s + 5) * 1.6, ring = Math.floor(t), f = t - ring, strength = 0.45 + 0.55 * h2(ring, 9, s);
      const late = sst(0.25, 0.9, f) * (1 - sst(0.93, 1, f)) * strength;
      // broad colour figure along the fibre
      const nF = Math.round(SU / 0.4), fig = end ? 0 : vn(u / 0.4, vb / 0.03, nF, s + 6) * 0.6 + vn(u / 0.2, vb / 0.008, nF * 2, s + 7) * 0.4;
      const fibre = end ? vn(u * 900, v * 900, 1 << 20, s + 8) : vn(u / 0.05, v / 0.0012, Math.round(SU / 0.05), s + 8);
      // pores: open vessels in the earlywood; dashes along the grain, dots on the end
      const cell = end ? h2(i, j, s + 9) : h2(Math.floor(u / 0.012 + h2(j, 1, s) * 9), j, s + 9);
      const early = 1 - sst(0.1, 0.55, f), pore = cell > 1 - (sp.ray ? 0.05 + 0.5 * early : 0.13) * sp.poreAmt ? 0.45 + 0.55 * h2(i >> 3, j, s) : 0;
      let k = late * 0.95 + fig * 0.13 * (1 + sp.streak) + fibre * 0.05; k = Math.min(1.15, Math.max(-0.15, k + 0.1));
      let R = mix(sp.early[0], sp.late[0], k), G = mix(sp.early[1], sp.late[1], k), B = mix(sp.early[2], sp.late[2], k);
      // medullary rays: pale flakes on quarter-sawn oak, spokes on the end
      if (sp.ray && layer.endsWith('Quarter')) {
        const fl = sst(0.5, 0.8, vn(u / 0.018, v / 0.0045 + vn(u / 0.1, 2.5, Math.round(SU / 0.1), s) * 1.4, Math.round(SU / 0.018), s + 11)) * sp.ray * 0.32;
        R = mix(R, 178, fl); G = mix(G, 140, fl); B = mix(B, 95, fl);
      } else if (end && sp.ray) { const fl = sst(0.55, 0.9, vn(ang * 60, r * 30, 1 << 20, s + 12)) * 0.4; R = mix(R, 160, fl); G = mix(G, 120, fl); B = mix(B, 78, fl); }
      R = mix(R, sp.pore[0], pore * 0.38); G = mix(G, sp.pore[1], pore * 0.38); B = mix(B, sp.pore[2], pore * 0.38);
      // board to board: no two take the finish alike
      const bt = 1 + (r2 - 0.5) * (layer === 'floor' ? 0.2 : 0.14), warm = (h2(b, piece, seed0 + 4) - 0.5) * 0.08;
      let gl = sp.gloss * (1 - pore * 0.7) * (0.85 + 0.15 * fibre) * (0.8 + 0.2 * late), m = bt;
      if (end) { m *= 0.74; gl *= 0.35; } // the end drinks the finish: darker, dull
      if (layer === 'structPlain') {
        // hewn: shallow facets from the adze, and drying checks along the grain
        const fa = vn(u / 0.16 + vn(v * 14, 3, 1 << 20, 4) * 0.5, v / 0.09, 15, 91); m *= 1 + 0.16 * fa;
        const ck = Math.abs(vb - vn(u / 0.6, b + 0.5, 4, 93) * bw * 0.3), on = sst(0.05, 0.35, vn(u / 0.6, b + 7.5, 4, 95)); m *= 1 - 0.72 * on * (1 - sst(0.001, 0.0032, ck));
      }
      if (layer === 'structEnd') { const ck = Math.abs(Math.sin(ang * 3 + r0 * 6)) * r; m *= 1 - 0.6 * (1 - sst(0.0005, 0.003, ck)); }
      const edge = bw / 2 - Math.abs(vb);
      if (layer === 'floor') { // open seams, edges worn pale by feet, butt joints
        const e = Math.min(edge, du, SU - du, Math.abs(du - len)); m *= 1 - 0.5 * (1 - sst(0.0006, 0.0026, e)); m *= 1 + 0.06 * (1 - sst(0.004, 0.012, e));
      } else m *= 1 - 0.16 * (1 - sst(0, 0.0016, edge)); // a glue line, barely
      const o = at + (j * W + i) * 4;
      out[o] = Math.max(0, Math.min(255, R * m * (1 + warm))); out[o + 1] = Math.max(0, Math.min(255, G * m)); out[o + 2] = Math.max(0, Math.min(255, B * m * (1 - warm))); out[o + 3] = Math.max(0, Math.min(255, gl * 255));
    }
  }
}

/** All layers as raw RGBA, computed from scratch. */
export function makeWood(low: boolean) { const W = low ? 512 : 1024, H = W / 2, d = new Uint8Array(W * H * 4 * LAYERS.length); LAYERS.forEach((l, i) => paintLayer(d, i * W * H * 4, W, H, l)); return { d, W, H }; }
/** VIS-02G: the same layers from a picture made beforehand (scripts/assets/pack.mjs): colour left, polish right, layers from top to bottom. */
const shipped: { low?: Uint8Array; high?: Uint8Array } = {};
export async function loadWood(low: boolean) {
  const id = low ? 'low' : 'high'; if (shipped[id] || (low ? texLow : texHigh)) return;
  const r = await fetch(low ? new URL('./wood-low.webp', import.meta.url).href : new URL('./wood-high.webp', import.meta.url).href); if (!r.ok) return; // then it is computed, as before
  const im = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), W = low ? 512 : 1024, H = W / 2, cv = document.createElement('canvas'); cv.width = 2 * W; cv.height = H; const x = cv.getContext('2d', { willReadFrequently: true })!, d = new Uint8Array(W * H * 4 * LAYERS.length);
  for (let l = 0; l < LAYERS.length; l++) { x.drawImage(im, 0, -l * H); const p = x.getImageData(0, 0, 2 * W, H).data; for (let j = 0, o = l * W * H * 4; j < H; j++) for (let i = 0, a = j * 2 * W * 4, b = a + W * 4; i < W; i++, a += 4, b += 4, o += 4) { d[o] = p[a]; d[o + 1] = p[a + 1]; d[o + 2] = p[a + 2]; d[o + 3] = p[b + 1]; } }
  im.close(); shipped[id] = d;
}
let texLow: THREE.DataArrayTexture | null = null, texHigh: THREE.DataArrayTexture | null = null;
export function woodTexture(low = false) {
  const had = low ? texLow : texHigh; if (had) return had;
  const W = low ? 512 : 1024, H = W / 2, d = shipped[low ? 'low' : 'high'] ?? makeWood(low).d;
  const t = new THREE.DataArrayTexture(d as Uint8Array<ArrayBuffer>, W, H, LAYERS.length);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  if (low) texLow = t; else texHigh = t;
  return t;
}

// ---------------------------------------------------------------------------------------------- mapping
const col = new THREE.Color(), size = new THREE.Vector3(), sc = new THREE.Vector3(), hsl = { h: 0, s: 0, l: 0 };
const MEAN: Record<'oak' | 'walnut' | 'struct' | 'floor', number> = { oak: 0.12, walnut: 0.055, struct: 0.045, floor: 0.17 };
/** each species' mean linear colour divided by its luminance */
const HUE: Record<keyof typeof MEAN, [number, number, number]> = { oak: [1.75, 0.84, 0.35], walnut: [1.85, 0.8, 0.42], struct: [1.62, 0.87, 0.45], floor: [1.7, 0.86, 0.36] };
export type Wood = keyof typeof MEAN;
let serial = 1;
/** The part's own species: from its section and place first, from the colour its author gave it second. */
export function speciesFor(dims: number[], up: boolean, c: THREE.Color): Wood {
  const [a, b, l] = [...dims].sort((p, q) => p - q);
  if (up && a < 0.35 && b * l > 5) return 'floor';
  if (a >= 0.1 && l >= 1.8 && l / b > 6) return 'struct';
  return c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722 < 0.062 ? 'walnut' : 'oak';
}
/** Rewrite the UVs of one part (local space) so it is cut from a board. `s` = the scale it will be placed with. */
export function cutFromBoard(geo: THREE.BufferGeometry, s: THREE.Vector3, wood: Wood, seed: number, quarter = false): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone(), P = g.attributes.position as THREE.BufferAttribute, n = P.count;
  if (geo.userData.keepColor) g.userData.keepColor = true;
  g.computeBoundingBox(); g.boundingBox!.getSize(size);
  const d = [size.x * Math.abs(s.x), size.y * Math.abs(s.y), size.z * Math.abs(s.z)], ss = [s.x, s.y, s.z];
  const G = (geo.userData.grain as number | undefined) ?? (d[0] >= d[1] && d[0] >= d[2] ? 0 : d[1] >= d[2] ? 1 : 2), A = (G + 1) % 3, B = (G + 2) % 3;
  const ctr = [0, 0, 0].map((_, k) => (g.boundingBox!.min.getComponent(k) + g.boundingBox!.max.getComponent(k)) / 2);
  const uv = new Float32Array(n * 2), p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  const lp: Layer = wood === 'floor' ? 'floor' : wood === 'struct' ? 'structPlain' : wood === 'walnut' ? 'walnutPlain' : quarter ? 'oakQuarter' : 'oakPlain';
  const le: Layer = wood === 'floor' ? 'floor' : wood === 'struct' ? 'structEnd' : wood === 'walnut' ? 'walnutEnd' : 'oakEnd';
  // turned or carved? then the figure wraps round the axis instead of jumping between faces
  let round = 0, tot = 0;
  const nor: THREE.Vector3[] = [];
  for (let i = 0; i < n; i += 3) {
    for (let k = 0; k < 3; k++) { p[k].fromBufferAttribute(P, i + k).multiply(s); }
    const N = new THREE.Vector3().crossVectors(e1.subVectors(p[1], p[0]), e2.subVectors(p[2], p[0])), a = N.length(); if (a > 0) N.divideScalar(a); nor.push(N); tot += a;
    if (Math.max(Math.abs(N.x), Math.abs(N.y), Math.abs(N.z)) < 0.96) round += a;
  }
  const isRound = round > tot * 0.45, R = Math.max(d[A], d[B]) / 2;
  const rnd = (k: number) => h2(seed, k, 4242), bw = SPAN[lp][1] / BOARDS[lp];
  const place = (layer: Layer, across: number, k: number): [number, number] => {
    const w = SPAN[layer][1] / BOARDS[layer], b = Math.floor(rnd(k) * BOARDS[layer]); // stay inside one board when it fits
    return [rnd(k + 1) * SPAN[layer][0], b * w + (across < w ? across / 2 + rnd(k + 2) * (w - across) : w * 0.5)];
  };
  const oA = place(lp, d[A], 1), oB = place(lp, d[B], 4), oE = place(le, d[A], 7), LP = LAYERS.indexOf(lp) * LAYER_STEP + 8, LE = LAYERS.indexOf(le) * LAYER_STEP + 8;
  const V = (i: number, k: number) => (P.getComponent(i, k) - ctr[k]) * Math.abs(ss[k]);
  for (let t = 0; t < n / 3; t++) {
    const N = nor[t], ng = Math.abs(N.getComponent(G)), na = Math.abs(N.getComponent(A)), nb = Math.abs(N.getComponent(B));
    let a0 = 0;
    for (let k = 0; k < 3; k++) {
      const i = t * 3 + k; let u: number, v: number, L: number, l: Layer;
      if (wood === 'floor') { l = lp; L = LP; u = V(i, G); v = na > nb && na > ng ? V(i, B) : V(i, A); }
      else if (ng > 0.8 && !(isRound && ng < 0.93)) { l = le; L = LE; u = V(i, B) + oE[0]; v = V(i, A) + oE[1]; }
      else if (isRound) {
        let an = Math.atan2(V(i, B), V(i, A)); if (k === 0) a0 = an; else an += Math.round((a0 - an) / (2 * Math.PI)) * 2 * Math.PI;
        l = lp; L = LP; u = V(i, G) + oA[0]; v = an * R * (bw / Math.max(bw, 2 * Math.PI * R)) + oA[1];
      } else if (na >= nb) { l = lp; L = LP; u = V(i, G) + oB[0]; v = V(i, B) + oB[1]; }
      else { l = lp; L = LP; u = V(i, G) + oA[0]; v = V(i, A) + oA[1]; }
      uv[i * 2] = u / SPAN[l][0]; uv[i * 2 + 1] = v / SPAN[l][1] + L;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** The hook: any part made of the kit's wood or timber becomes cut wood. Returns null for everything else. */
export function woodPart(woodMat: () => THREE.Material) {
  serial = 1;
  return (mat: THREE.Material, geo: THREE.BufferGeometry, m: THREE.Matrix4, color: THREE.ColorRepresentation): Part | null => {
    if (mat !== getKit().M.wood && mat !== artMats().timber) return null;
    col.set(color); col.getHSL(hsl, THREE.SRGBColorSpace);
    if (hsl.s > 0.72 || hsl.l > 0.72 || (hsl.h > 0.17 && hsl.h < 0.92 && hsl.s > 0.12)) return null; // painted, not wood
    sc.setFromMatrixScale(m);
    if (!geo.boundingBox) geo.computeBoundingBox();
    geo.boundingBox!.getSize(size);
    const e = m.elements, d = [size.x * sc.x, size.y * sc.y, size.z * sc.z], thin = d.indexOf(Math.min(...d)), up = Math.abs(e[thin * 4 + 1]) / Math.max(1e-6, sc.getComponent(thin)) > 0.9;
    const wood = speciesFor(d, up, col), lum = col.r * 0.2126 + col.g * 0.7152 + col.b * 0.0722;
    const tint = Math.min(1.5, Math.max(0.55, Math.sqrt(lum / MEAN[wood]))); // the author's lighter/darker choice survives, the hue comes from the species
    const w2 = Math.min(d[(thin + 1) % 3], d[(thin + 2) % 3]);
    // a third of the author's own hue comes along too: rooms keep their character instead of all turning the same brown
    const h = HUE[wood], k = lum || 1, mixH = (c: number, r: number) => tint * Math.pow(Math.max(0.05, c / k) / r, (geo.userData.hue as number | undefined) ?? 0.4);
    return { mat: woodMat(), geo: cutFromBoard(geo, sc, wood, serial++, wood === 'oak' && (!!geo.userData.quarter || (w2 > 0.22 && serial % 2 === 0))), color: new THREE.Color(mixH(col.r, h[0]), mixH(col.g, h[1]), mixH(col.b, h[2])) };
  };
}

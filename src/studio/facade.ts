// VIS-07B: the garden front of the garden room, in two directions. The outline of the house, the string course and the windows upstairs stay as they are.
// Front door, glass door of the back hall and lantern path all lie on x = 90; only the garden door stood 1.5 m beside it. In both directions it moves onto that line,
// with one opening on either side right under the windows upstairs (87.5 and 92.5).
//   P  classic: wide double doors with a light over them, two higher windows with a low sill. The plinth runs on under them.
//   Q  light garden salon: three openings of one width and one height, French windows on both sides, piers of dressed stone, one entablature under the string course.
import * as THREE from 'three';
import type { FacadeStudy } from '../core/study';
import type { World } from '../interactions/world';
import { makeDoor } from '../interactions/props';
import type { Ctx } from '../world/arch';
import { dressedBlock } from '../world/exteriorStudy';
import { boxGeo, boxMM, getKit, planMatrix } from '../world/kit';
import { GF } from '../world/layout';
import { afar } from './afar';
import { softBox } from '../world/artkit';
import * as V from './veluwe';

/** Outer face of the wall, face of the plaster inside, and where the joinery stands. */
const OUT = 110.0, IN = 109.572, JZ0 = 109.915, JZ1 = 109.965, GLASS = 109.94, GREEN = '#687568', STONE = '#dcd5be';
export const FRONT = {
  P: { door: { at: 90, w: 1.7, h: 2.8 }, leaf: 2.18, windows: [87.5, 92.5].map((at) => ({ at, w: 1.25, sill: 0.72, h: 2.08 })), low: false },
  Q: { door: { at: 90, w: 1.9, h: 2.9 }, leaf: 2.24, windows: [87.5, 92.5].map((at) => ({ at, w: 1.9, sill: 0.3, h: 2.6 })), low: true },
} as const;
export type FrontId = keyof typeof FRONT;
/** Square metres of opening, frame included. */
export const glassArea = (id: FrontId) => { const f = FRONT[id]; return f.door.w * (f.door.h - GF) + f.windows.reduce((a, q) => a + q.w * q.h, 0); };

const bars = (c: Ctx) => (x0: number, x1: number, y0: number, y1: number, thin = 0) => boxMM(c.b, c.k.M.windowSash, GREEN, x0, x1, y0, y1, JZ0 + thin, JZ1 - thin, { chunk: c.chunk, shadow: false, jitter: 0 });
/** Two casements and a light over them. `rows` counts the panes of a casement from the sill to the rail. */
function joinery(c: Ctx, x0: number, x1: number, y0: number, y1: number, rail: number, o: { cols: number; rows: number; foot?: number }) {
  const b = bars(c), f = 0.055, m = (x0 + x1) / 2, L = x0 + f, R = x1 - f, B = y0 + f, T = y1 - f;
  b(x0, L, y0, y1); b(R, x1, y0, y1); b(L, R, y0, B); b(L, R, T, y1); b(L, R, rail - 0.035, rail + 0.035); b(m - 0.04, m + 0.04, B, rail - 0.035);
  const low = o.foot ? B + o.foot : B; if (o.foot) for (const [p, q] of [[L, m - 0.04], [m + 0.04, R]]) { b(p, q, low - 0.05, low); boxMM(c.b, c.k.M.windowSash, '#7c8877', p, q, B, low - 0.05, JZ0 + 0.012, JZ1 - 0.012, { chunk: c.chunk, shadow: false, jitter: 0 }); }
  for (const [p, q] of [[L, m - 0.04], [m + 0.04, R]]) { const n = o.cols; for (let i = 1; i < n; i++) b(p + (q - p) * i / n - 0.011, p + (q - p) * i / n + 0.011, low, rail - 0.035, 0.008); for (let i = 1; i < o.rows; i++) { const y = low + (rail - 0.035 - low) * i / o.rows; for (let k = 0; k < n; k++) b(p + (q - p) * k / n + (k ? 0.011 : 0), p + (q - p) * (k + 1) / n - (k < n - 1 ? 0.011 : 0), y - 0.011, y + 0.011, 0.008); } }
  const n = o.cols * 2; for (let i = 1; i < n; i++) { const x = L + (R - L) * i / n; b(x - 0.012, x + 0.012, rail + 0.035, T, i === o.cols ? 0 : 0.008); }
}
const glass = (c: Ctx, x0: number, x1: number, y0: number, y1: number) => boxMM(c.b, c.k.M.windowGlass, '#ffffff', x0, x1, y0, y1, GLASS - 0.004, GLASS + 0.004, { chunk: c.chunk, shadow: false, jitter: 0 });
/** The thickness of the wall seen from inside: plaster at the sides and overhead, up to the frame. */
function reveal(c: Ctx, x0: number, x1: number, y0: number, y1: number) { const t = 0.014, p = (a: number, b: number, lo: number, hi: number) => boxMM(c.b, c.k.M.plaster, '#ece3d0', a, b, lo, hi, IN - 0.004, JZ0, { chunk: c.chunk, shadow: false, jitter: 0 }); p(x0, x0 + t, y0, y1 - t); p(x1 - t, x1, y0, y1 - t); p(x0, x1, y1 - t, y1); }
/** Moulded casing inside, as wide as every other in the house. */
function casing(c: Ctx, x0: number, x1: number, y0: number, y1: number, foot: boolean) {
  const w = 0.095, col = '#efe6d2', z0 = IN - 0.022, z1 = IN + 0.002, p = (a: number, b: number, lo: number, hi: number, d = 0) => boxMM(c.b, c.k.M.paint, col, a, b, lo, hi, z0 - d, z1, { chunk: 'mBil', jitter: 0 });
  p(x0 - w, x0 - 0.002, y0, y1 + w); p(x1 + 0.002, x1 + w, y0, y1 + w); p(x0 - 0.002, x1 + 0.002, y1 + 0.002, y1 + w); if (foot) for (const x of [x0 - w - 0.004, x1 - 0.002]) p(x, x + w + 0.006, y0, y0 + 0.2, 0.006);
}
const block = (c: Ctx, a: number, b: number, lo: number, hi: number, d0: number, d1: number, col: string = STONE) => dressedBlock(c, (a + b) / 2, (lo + hi) / 2, OUT + (d0 + d1) / 2, b - a, hi - lo, d1 - d0, col, 0.012);
/** The stone round an opening, to the measures every other window of the house has. */
function surround(c: Ctx, x0: number, x1: number, y0: number, y1: number, sill: boolean, head: boolean) {
  for (const [a, b] of [[x0 - 0.23, x0 - 0.0], [x1 + 0.0, x1 + 0.23]]) { block(c, a, b, y0 - 0.02, y1 + 0.075, 0.005, 0.18, '#b2b09e'); block(c, a - 0.018, b + 0.018 * (a > x0 ? 1 : 0), y0 - 0.02, y1 + 0.075, 0.14, 0.235, '#d9d3bd'); }
  if (head) { const m = (x0 + x1) / 2; block(c, x0 - 0.24, x1 + 0.24, y1, y1 + 0.21, 0.012, 0.245); block(c, x0 - 0.29, x1 + 0.29, y1 + 0.21, y1 + 0.28, 0.06, 0.28, '#e4dcc6'); block(c, m - 0.105, m + 0.105, y1 + 0.05, y1 + 0.31, 0.18, 0.285, '#e6dfcb'); }
  if (sill) { block(c, x0 - 0.3, x1 + 0.3, y0 - 0.14, y0 - 0.03, 0.01, 0.3, '#aaa99b'); block(c, x0 - 0.32, x1 + 0.32, y0 - 0.05, y0, 0.015, 0.335, '#ded8c3'); }
}
/** Large pale slabs carry on out of the door: one walks from the room onto the terrace on the same floor. */
function apron(c: Ctx, x0: number, x1: number, deep: number) {
  const r = V.rng(9), rows = Math.round(deep / 0.58), d = deep / rows; for (let i = 0; i < rows; i++) { let x = x0; while (x < x1 - 0.01) { let l = 0.75 + 0.5 * r(); if (x1 - x - l < 0.4) l = x1 - x; const t = 0.95 + 0.08 * r(); dressedBlock(c, x + l / 2, GF - 0.006, 110.1 + (i + 0.5) * d, l - 0.007, 0.048, d - 0.007, '#' + new THREE.Color('#cdbd94').multiplyScalar(t).getHexString(), 0.006); x += l; } }
}
/** One leaf: hinge at x = 0. Paint and glass, nothing else: two draw calls. */
function leaf(b: Ctx['b'], w: number, h: number, cols: number, rows: number, foot: number) {
  const M = getKit().M, s = 0.085, p = (x0: number, x1: number, y0: number, y1: number, t = 0.05, col = GREEN) => { const g = softBox(x1 - x0, y1 - y0, t, 0.004, 1).translate((x0 + x1) / 2, (y0 + y1) / 2, 0); b.add(M.windowSash, g, new THREE.Matrix4(), col, 'main', false, 0); g.dispose(); };
  const g0 = 0.004, W = w - 0.004; p(g0, s, 0.012, h); p(W - s, W, 0.012, h); p(s, W - s, 0.012, 0.13); p(s, W - s, h - 0.085, h); p(s, W - s, foot - 0.05, foot + 0.03); p(s, W - s, 0.13, foot - 0.05, 0.022, '#7c8877'); for (const q of [-1, 1]) { const g = softBox(W - 2 * s - 0.09, foot - 0.27, 0.01, 0.003, 1).translate(w / 2, (0.08 + foot) / 2, q * 0.014); b.add(M.windowSash, g, new THREE.Matrix4(), '#728070', 'main', false, 0); g.dispose(); }
  const y0 = foot + 0.03, y1 = h - 0.085; for (let i = 1; i < cols; i++) { const x = s + (W - 2 * s) * i / cols; p(x - 0.011, x + 0.011, y0, y1, 0.034); } for (let i = 1; i < rows; i++) { const y = y0 + (y1 - y0) * i / rows; for (let k = 0; k < cols; k++) p(s + (W - 2 * s) * k / cols + (k ? 0.011 : 0), s + (W - 2 * s) * (k + 1) / cols - (k < cols - 1 ? 0.011 : 0), y - 0.011, y + 0.011, 0.034); }
  for (const q of [-1, 1]) { p(W - 0.062, W - 0.022, 0.92, 1.14, 0.004 + 0.056, '#a98a4c'); const g = boxGeo(0.13, 0.02, 0.018, 1).translate(W - 0.1, 1.05, q * 0.062); b.add(M.windowSash, g, new THREE.Matrix4(), '#a98a4c', 'main', false, 0); g.dispose(); }
  const g = boxGeo(W - 2 * s, y1 - y0, 0.008, 1).translate(w / 2, (y0 + y1) / 2, 0); b.add(M.windowGlass, g, new THREE.Matrix4(), '#ffffff', 'main', false, 0); g.dispose();
}
export function front(id: FrontId): FacadeStudy {
  const S = FRONT[id], wide = id === 'Q', D = S.door, dx0 = D.at - D.w / 2, dx1 = D.at + D.w / 2, up = GF + S.leaf;
  return {
    door: { ...D }, windows: S.windows.map((q) => ({ ...q })), low: S.low, afar,
    build(w: World, g, c, inner) {
      for (const [i, q] of S.windows.entries()) {
        const x0 = q.at - q.w / 2, x1 = q.at + q.w / 2, y0 = q.sill, y1 = y0 + q.h; joinery(c, x0, x1, y0, y1, up + 0.035, { cols: wide ? 2 : 2, rows: wide ? 4 : 3, foot: wide ? 0.36 : 0 }); glass(c, x0 + 0.03, x1 - 0.03, y0 + 0.03, y1 - 0.03); reveal(c, x0, x1, y0, y1); casing(inner, x0, x1, y0, y1, false); surround(c, x0, x1, y0, y1, true, !wide);
        { const g2 = boxGeo(q.w + 0.21, 0.04, JZ0 - IN + 0.1, 1.45); c.b.add(c.k.M.windowSash, g2, planMatrix(q.at, y0 - 0.008, (JZ0 + IN - 0.1) / 2), '#e6dfcd', c.chunk, false, 0); g2.dispose(); }
        w.visualPassThrough.add(w.col.addBox(x0, x1, GLASS - 0.025, GLASS + 0.025, y0, y1, { occludes: true, tag: `window.north-g-3${'ab'[i]}` }));
      }
      // the door: a light over it that stays, two leaves under it that open onto the terrace
      const b = bars(c), f = 0.055; b(dx0, dx0 + f, GF, D.h); b(dx1 - f, dx1, GF, D.h); b(dx0 + f, dx1 - f, D.h - f, D.h); b(dx0 + f, dx1 - f, up + 0.006, up + 0.076); for (let i = 1; i < 4; i++) { const x = dx0 + f + (D.w - 2 * f) * i / 4; b(x - 0.012, x + 0.012, up + 0.076, D.h - f, i === 2 ? 0 : 0.008); }
      glass(c, dx0 + 0.03, dx1 - 0.03, up + 0.04, D.h - 0.03); reveal(c, dx0, dx1, GF, D.h); casing(inner, dx0, dx1, GF, D.h, true); surround(c, dx0, dx1, GF, D.h, false, !wide); w.visualPassThrough.add(w.col.addBox(dx0, dx1, GLASS - 0.025, GLASS + 0.025, up, D.h, { occludes: true, tag: 'window.north-g-3light' }));
      const lw = D.w / 2 - f; makeDoor(w, g, { id: 'door.billiardOut', x: dx0 + f, z: GLASS, dir: 'x+', width: lw, height: S.leaf, y0: GF, swing: 1, style: 'glass', thickness: 0.05, open: 1.72, leaf: (q) => leaf(q, lw, S.leaf, 2, wide ? 4 : 3, wide ? 0.46 : 0.62), pair: { x: dx1 - f, z: GLASS, dir: 'x-', swing: -1 } });
      if (wide) { // piers of dressed stone, one beam over the three, straight under the string course
        const a = S.windows[0].at - S.windows[0].w / 2, z = S.windows[1].at + S.windows[1].w / 2; for (const x of [a, dx0, dx1, z]) void x;
        for (const [p, q] of [[S.windows[0].at + S.windows[0].w / 2 + 0.2, dx0 - 0.2], [dx1 + 0.2, S.windows[1].at - S.windows[1].w / 2 - 0.2]]) block(c, p, q, 0.62, D.h + 0.075, 0.002, 0.12, '#cfc9b4');
        block(c, a - 0.26, z + 0.26, D.h, D.h + 0.23, 0.012, 0.25); block(c, a - 0.31, z + 0.31, D.h + 0.23, D.h + 0.325, 0.03, 0.31, '#e6dfcb'); for (const m of [87.5, 90, 92.5]) block(c, m - 0.115, m + 0.115, D.h + 0.03, D.h + 0.24, 0.2, 0.29, '#e6dfcb');
      }
      apron(c, wide ? 86.4 : 88.75, wide ? 93.6 : 91.25, wide ? 2.4 : 1.75);
    },
  };
}

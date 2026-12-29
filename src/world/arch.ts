// Architecture helpers: walls with real door openings (geometry + colliders), decorative windows,
// floors/ceilings, stairs with a hidden smooth collision ramp, and roofs.
import { VE } from '../core/artflags';
import * as THREE from 'three';
import { STUDY } from '../core/study';
import { Batcher, box, boxMM, boxGeo, cyl, geo, getKit, gableGeo, hipRoofGeo, planMatrix, type Kit } from './kit';
import { lathe, softBox } from './artkit';
import type { CollisionWorld } from '../player/collision';
import { registerOpening, registerSlab, registerWall } from './openings';
import { studyWindowSite, studyWindow } from './exteriorStudy';
import { addUnifiedManorSash } from './manorSash';
import { opaqueWallRects } from './windowOpenings';
import { slateCourseUV, gableTrimGeo } from './roofDetail';
import { seamlessWallFaceUV } from './seamlessWallFinish';
import { rainwater, ridgeFinish } from './exteriorFinish';

export interface Ctx {
  b: Batcher;
  col: CollisionWorld;
  k: Kit;
  chunk: string;
}

export function makeCtx(col: CollisionWorld, chunk: string, b = new Batcher()): Ctx {
  return { b, col, k: getKit(), chunk };
}

export interface Opening { at: number; w: number; h?: number; /** cut, but framed by somebody else */ bare?: boolean }
export interface Win { at: number; w?: number; h?: number; sill?: number; side?: 1 | -1 | 0; inside?: boolean; transparent?: boolean; /** cut, but framed by somebody else */ bare?: boolean }

export interface WallOpts {
  mat?: THREE.Material;
  color?: THREE.ColorRepresentation;
  openings?: Opening[];
  /** Optional joinery colour for this wall's door frames (default: oak). */
  frameColor?: THREE.ColorRepresentation;
  /** Opt-in narrow metal casing only for the estate's exterior front door. */
  frameStyle?: 'traditional' | 'slim-metal';
  /** A floor-to-ceiling structural opening is not a framed doorway.
   * Suppress only its decorative jamb/lintel, keeping the physical opening. */
  frameOpenings?: boolean;
  windows?: Win[];
  t?: number;
  collide?: boolean;
  /** Which face is the exterior (+1 = +z/+x face). Windows glow amber outside, daylight inside. */
  exterior?: 1 | -1 | 0;
  uv?: number;
  skin?: { mat: THREE.Material; color: THREE.ColorRepresentation }; // interior finish on the non-exterior face
  /** DEV-03 window grammar on the exterior face: 'manor' dressed-stone surround, lintel with keystone, sash bars;
   * 'cottage' plain whitewashed reveal with a painted frame; default 'plain' (painted frame + projecting sill). */
  winStyle?: WinStyle;
  /** DEV-03: interior trim (skirting at the floor, a small cornice at the ceiling) on the interior face(s). Default on
   * for partitions (no exterior) and skinned walls; `false` for sheds, screens and other rough walls. */
  trim?: boolean | { skirting?: THREE.ColorRepresentation; cornice?: boolean; /** VIS-05B: this side brings its own joinery */ omit?: 1 | -1 | 0 };
  /** DEV-04A: a sloped top (e.g. a partition under a roof): the wall's top at position `a` along it, piecewise linear
   * between `kinks` (the profile's break points). Pieces that reach the wall top follow it; y1 is ignored for them. */
  top?: (a: number) => number;
  kinks?: number[];
}
export type WinStyle = 'plain' | 'manor' | 'cottage';
/** Joinery (painted surrounds, skirting) and oak trim colours: ART_TOKENS world.joinery / world.oak family. */
export const TRIM = { joinery: '#e2d6bc', oak: '#6e4a2c', dressed: '#efe4cb', frame: '#ece4d2', bar: '#e6dcc6' };

/**
 * A split wall panel needs the same pigment and texture coordinates as its neighbours.
 * Used only when a transparent window requires physically slicing a wall into rectangles.
 * Ordinary authored walls retain the existing, softly varied painterly box behaviour.
 */
function seamlessWallPanel(
  c: Ctx, axis: 'x' | 'z', f: number, a0: number, a1: number,
  y0: number, y1: number, t: number, mat: THREE.Material, color: THREE.ColorRepresentation,
  uvScale: number, shadow: boolean,
) {
  const cx = axis === 'x' ? (a0 + a1) / 2 : f;
  const cz = axis === 'x' ? f : (a0 + a1) / 2;
  const cy = (y0 + y1) / 2;
  const g = boxGeo(axis === 'x' ? a1 - a0 : t, y1 - y0, axis === 'x' ? t : a1 - a0, uvScale);
  seamlessWallFaceUV(g, axis, cx, cy, cz, uvScale);
  // Disable per-part stochastic brightness. Identical finish faces must remain identical even
  // though the wall has multiple boxes after carving out the window aperture.
  c.b.add(mat, g, planMatrix(cx, cy, cz), color, c.chunk, shadow, 0);
  g.dispose();
}

/** Axis-aligned wall. axis 'x': runs along x from a0..a1 at fixed z = f. axis 'z': along z at fixed x = f. */
export function wall(c: Ctx, axis: 'x' | 'z', f: number, a0: number, a1: number, y0: number, y1: number, o: WallOpts = {}) {
  const t = o.t ?? 0.18;
  const mat = o.mat ?? c.k.M.plaster;
  const color = o.color ?? '#f1e8d6';
  const ops = [...(o.openings ?? [])].sort((p, q) => p.at - q.at);
  const seamless = (o.windows ?? []).some(w => w.transparent);
  const lo = Math.min(a0, a1), hi = Math.max(a0, a1);
  const solidPiece = (s0: number, s1: number, ya: number, yb: number) => {
    if (s1 - s0 < 0.005 || yb - ya < 0.005) return;
    if (o.top && yb >= y1 - 1e-6) { // runs up to a sloped top: one slanted slab per straight stretch of the profile
      const cuts = [s0, ...(o.kinks ?? []).filter((q) => q > s0 + 0.01 && q < s1 - 0.01).sort((p, q) => p - q), s1];
      for (let i = 0; i < cuts.length - 1; i++) {
        const p = cuts[i], q = cuts[i + 1], tp = o.top(p), tq = o.top(q);
        slantedSlab(c, axis, f, t, p, q, ya, tp, tq, mat, color, o.uv ?? 2);
        if (o.collide !== false) {
          if (axis === 'x') c.col.addBox(p, q, f - t / 2, f + t / 2, ya, Math.min(tp, tq), { occludes: true });
          else c.col.addBox(f - t / 2, f + t / 2, p, q, ya, Math.min(tp, tq), { occludes: true });
        }
      }
      return;
    }
    if (seamless) {
      seamlessWallPanel(c, axis, f, s0, s1, ya, yb, t, mat, color, o.uv ?? 2, true);
    } else if (axis === 'x') {
      boxMM(c.b, mat, color, s0, s1, ya, yb, f - t / 2, f + t / 2, { uv: o.uv ?? 2, chunk: c.chunk });
    } else {
      boxMM(c.b, mat, color, f - t / 2, f + t / 2, ya, yb, s0, s1, { uv: o.uv ?? 2, chunk: c.chunk });
    }
    if (o.collide !== false) {
      if (axis === 'x') c.col.addBox(s0, s1, f - t / 2, f + t / 2, ya, yb, { occludes: true });
      else c.col.addBox(f - t / 2, f + t / 2, s0, s1, ya, yb, { occludes: true });
    }
  };
  // Only explicitly clear glazing creates real apertures; all legacy windows remain sealed.
  const cuts = (o.windows ?? []).filter(w => w.transparent).map(w => ({
    at: w.at, w: w.w ?? 1.1, y0: y0 + (w.sill ?? 0.9), y1: y0 + (w.sill ?? 0.9) + (w.h ?? 1.5),
  }));
  if (!o.top && !mat.transparent) registerWall({ axis, f, t, a0: lo, a1: hi, y0, y1, holes: [
    ...ops.map((op) => ({ a0: op.at - op.w / 2, a1: op.at + op.w / 2, y0, y1: y0 + (op.h ?? 2.3), door: true })),
    ...cuts.map((q) => ({ a0: q.at - q.w / 2, a1: q.at + q.w / 2, y0: q.y0, y1: q.y1, door: false }))] });
  const piece = (s0: number, s1: number, ya: number, yb: number) => {
    for (const [a, b, lo, hi] of opaqueWallRects(s0, s1, ya, yb, cuts)) solidPiece(a, b, lo, hi);
  };
  let cur = lo;
  for (const op of ops) {
    const s = op.at - op.w / 2, e = op.at + op.w / 2;
    // DEV-04A opening contract: every wall opening is a floor-level door/passage, clear from y0 up to its head
    registerOpening({ kind: 'door', axis, f, t, a0: s, a1: e, y0, y1: y0 + (op.h ?? 2.3) });
    piece(cur, s, y0, y1);
    piece(s, e, y0 + (op.h ?? 2.3), y1); // lintel
    // Full-height unframed openings between former exterior and new rooms need
    // PLASTER END CAPS on the original masonry wall's cut faces. Without them
    // the stone end grain remains visibly sandwiched between two finished walls.
    // Thin raised finish in the opening, never a structural collider.
    if (o.frameOpenings === false && (op.h ?? 2.3) >= y1 - y0 - .015) {
      const mat = o.skin?.mat ?? c.k.M.plaster, col = o.skin?.color ?? '#f1e6cf';
      for (const [v0,v1] of [[s-.006,s+.032],[e-.032,e+.006]] as const) {
        if (axis === 'x') boxMM(c.b, mat,col,v0,v1,y0,y1,f-t/2-.024,f+t/2+.024,
          { chunk:c.chunk, uv:2.4,jitter:0,shadow:false });
        else boxMM(c.b, mat,col,f-t/2-.024,f+t/2+.024,y0,y1,v0,v1,
          { chunk:c.chunk, uv:2.4,jitter:0,shadow:false });
      }
    }
    // Normal doors keep their joinery. The old full-height south-wall opening does not.
    if(o.frameOpenings!==false&&!op.bare) frame(c, axis, f, s, e, y0, y0 + (op.h ?? 2.3), t, o.frameColor, o.frameStyle);
    cur = e;
  }
  piece(cur, hi, y0, y1);
  // interior trim: skirting along the floor between openings, a small cornice under the ceiling (visual only)
  const trimOn = o.trim !== false && (!o.exterior || !!o.skin) && y1 - y0 > 2.2;
  if (trimOn) {
    const tc = typeof o.trim === 'object' ? o.trim : {};
    const ext = o.exterior ?? 0;
    const faces: (1 | -1)[] = ext ? [(-ext) as 1 | -1] : [1, -1];
    for (const sd of faces) {
      if (tc.omit === sd || tc.omit === 0) continue;
      const ff = f + sd * (t / 2 + (o.skin ? 0.022 : 0));
      let c0 = lo;
      const runs: [number, number][] = [];
      for (const op of ops) { runs.push([c0, op.at - op.w / 2 - 0.09]); c0 = op.at + op.w / 2 + 0.09; }
      runs.push([c0, hi]);
      for (const [s0, s1] of runs) if (s1 - s0 > 0.05) trimRun(c, axis, ff, sd, s0, s1, y0, 0.14, 0.022, tc.skirting ?? TRIM.joinery);
      if (tc.cornice !== false && !o.top) {
        // A 100%-height structural arch has no wall ABOVE it. The original
        // cornice ran ACROSS this opening and looked like a white line through
        // the new entrance's wooden ceiling. Split trim around those gaps.
        const fullHeight = ops.filter(op => (op.h ?? 2.3) >= y1 - y0 - .015);
        let t0 = lo;
        for(const op of fullHeight) {
          const cut0 = op.at-op.w/2, cut1 = op.at+op.w/2;
          if(cut0-t0>.05) trimRun(c,axis,ff,sd,t0,cut0,y1-.09,.09,.035,TRIM.joinery,true);
          t0=Math.max(t0,cut1);
        }
        if(hi-t0>.05) trimRun(c,axis,ff,sd,t0,hi,y1-.09,.09,.035,TRIM.joinery,true);
      }
    }
  }
  if (o.skin) {
    // thin interior finish layer on the inner face (no collider)
    const side = -(o.exterior ?? 1);
    const ff = f + side * (t / 2 + 0.012);
    const sk = { ...o, mat: o.skin.mat, color: o.skin.color, t: 0.02, collide: false, skin: undefined, windows: o.windows, exterior: 0 as const };
    wallNoFrames(c, axis, ff, a0, a1, y0, y1, sk);
  }
  for (const wdef of o.windows ?? []) {
    const ext = o.exterior ?? 0;
    const wy = y0 + (wdef.sill ?? 0.9), ww = wdef.w ?? 1.1;
    registerOpening({ kind: 'window', axis, f, t, a0: wdef.at - ww / 2, a1: wdef.at + ww / 2, y0: wy, y1: wy + (wdef.h ?? 1.5) });
    if (wdef.bare) continue;
    const sides: (1 | -1)[] = wdef.side ? [wdef.side] : ext ? [ext as 1 | -1, (-ext) as 1 | -1] : [1, -1];
    for (const s of sides) {
      const outside = ext !== 0 && s === ext;
      // WINDOW-R01-R02: a genuine clear pane has ONE exterior sash. Its interior side
      // is finished with plaster reveals and a sill at the actual wall depth (manor.ts),
      // never a second decorative windowAt frame with duplicate mullions and bars.
      if (wdef.transparent && !outside) continue;
      windowAt(c, axis, f + s * (t / 2 + (o.skin && !outside ? 0.03 : 0)), s, wdef.at, y0 + (wdef.sill ?? 0.9), wdef.w ?? 1.1, wdef.h ?? 1.5, outside, { kind: outside ? o.winStyle ?? 'plain' : 'plain', transparent: wdef.transparent });
    }
  }
}

/** A wall slab from a0 to a1 (thickness t at f) whose bottom is ya and whose top runs straight from ytA to ytB. */
function slantedSlab(c: Ctx, axis: 'x' | 'z', f: number, t: number, a0: number, a1: number, ya: number, ytA: number, ytB: number, mat: THREE.Material, color: THREE.ColorRepresentation, uv: number) {
  const L = a1 - a0, hMax = Math.max(ytA, ytB) - ya;
  const g = axis === 'x' ? boxGeo(L, hMax, t, uv) : boxGeo(t, hMax, L, uv);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    // local along-wall coordinate in 0..1 from a0 to a1 (plan z runs against three z)
    const u = axis === 'x' ? pos.getX(i) / L + 0.5 : -pos.getZ(i) / L + 0.5;
    pos.setY(i, pos.getY(i) > 0 ? ytA + (ytB - ytA) * u : ya);
  }
  g.computeVertexNormals();
  const m = axis === 'x' ? planMatrix((a0 + a1) / 2, 0, f) : planMatrix(f, 0, (a0 + a1) / 2);
  c.b.add(mat, g, m, color, c.chunk, true);
  g.dispose();
}

function wallNoFrames(c: Ctx, axis: 'x' | 'z', f: number, a0: number, a1: number, y0: number, y1: number, o: WallOpts) {
  const ops = [...(o.openings ?? [])].sort((p, q) => p.at - q.at);
  const seamless = (o.windows ?? []).some(w => w.transparent);
  let cur = Math.min(a0, a1);
  const hi = Math.max(a0, a1);
  const t = o.t ?? 0.02;
  const solidPiece = (s0: number, s1: number, ya: number, yb: number) => {
    if (s1 - s0 < 0.005 || yb - ya < 0.005) return;
    if (seamless) seamlessWallPanel(c, axis, f, s0, s1, ya, yb, t, o.mat!, o.color!, 2, false);
    else if (axis === 'x') boxMM(c.b, o.mat!, o.color!, s0, s1, ya, yb, f - t / 2, f + t / 2, { uv: 2, chunk: c.chunk, shadow: false });
    else boxMM(c.b, o.mat!, o.color!, f - t / 2, f + t / 2, ya, yb, s0, s1, { uv: 2, chunk: c.chunk, shadow: false });
  };
  const cuts = (o.windows ?? []).filter(w => w.transparent).map(w => ({
    at: w.at, w: w.w ?? 1.1, y0: y0 + (w.sill ?? 0.9), y1: y0 + (w.sill ?? 0.9) + (w.h ?? 1.5),
  }));
  const piece = (s0: number, s1: number, ya: number, yb: number) => {
    for (const [a, b, lo, hi] of opaqueWallRects(s0, s1, ya, yb, cuts)) solidPiece(a, b, lo, hi);
  };
  for (const op of ops) {
    piece(cur, op.at - op.w / 2, y0, y1);
    piece(op.at - op.w / 2, op.at + op.w / 2, y0 + (op.h ?? 2.3), y1);
    cur = op.at + op.w / 2;
  }
  piece(cur, hi, y0, y1);
}

/** A trim board along a wall face: `sd` the face side (+1 = +z/+x), from s0 to s1 at height y (h tall, d proud). */
function trimRun(c: Ctx, axis: 'x' | 'z', ff: number, sd: 1 | -1, s0: number, s1: number, y: number, h: number, d: number, col: THREE.ColorRepresentation, cove = false) {
  const m = c.k.M.paint;
  if (VE.joinery) return trimProfile(c, axis, ff, sd, s0, s1, y, h, d, col, cove);
  if (axis === 'x') boxMM(c.b, m, col, s0, s1, y, y + h, Math.min(ff, ff + sd * d), Math.max(ff, ff + sd * d), { chunk: c.chunk, shadow: false, jitter: 0 });
  else boxMM(c.b, m, col, Math.min(ff, ff + sd * d), Math.max(ff, ff + sd * d), y, y + h, s0, s1, { chunk: c.chunk, shadow: false, jitter: 0 });
  if (cove) { // a second, shallower step under the cornice: reads as a moulding, not a strip
    if (axis === 'x') boxMM(c.b, m, col, s0, s1, y - 0.035, y, Math.min(ff, ff + sd * d * 0.5), Math.max(ff, ff + sd * d * 0.5), { chunk: c.chunk, shadow: false, jitter: 0 });
    else boxMM(c.b, m, col, Math.min(ff, ff + sd * d * 0.5), Math.max(ff, ff + sd * d * 0.5), y - 0.035, y, s0, s1, { chunk: c.chunk, shadow: false, jitter: 0 });
  }
}

/**
 * The same trim as ONE splayed moulding instead of stacked boards. The boards' 2–3 cm ledges are thinner than a pixel from
 * a few metres away and, without anti-aliasing (Low), broke up into dotted lines along every wall of the house. A splayed
 * face has no such ledge. Also 3 quads instead of 6–12.
 */
function trimProfile(c: Ctx, axis: 'x' | 'z', ff: number, sd: 1 | -1, s0: number, s1: number, y: number, h: number, d: number, col: THREE.ColorRepresentation, cove: boolean) {
  // [distance from the wall, height] from the foot to the head
  const P: [number, number][] = cove ? [[0, y - 0.05], [d * 1.7, y + h - 0.02], [d * 1.7, y + h]] : [[d, y], [d, y + h - 0.025], [0, y + h]];
  const pos: number[] = [], nor: number[] = [];
  const at = (s: number, [o, yy]: [number, number]) => axis === 'x' ? [s, yy, -(ff + sd * o)] : [ff + sd * o, yy, -s];
  // outward winding depends on the axis and the side the face looks at
  const flip = (axis === 'x') === (sd > 0);
  for (let i = 0; i < P.length - 1; i++) {
    const [o0, y0] = P[i], [o1, y1] = P[i + 1], l = Math.hypot(o1 - o0, y1 - y0), no = (y1 - y0) / l, ny = (o0 - o1) / l;
    const n = axis === 'x' ? [0, ny, -sd * no] : [sd * no, ny, 0];
    const a = at(s0, P[i]), b = at(s1, P[i]), e = at(s1, P[i + 1]), f = at(s0, P[i + 1]);
    for (const v of flip ? [a, e, b, a, f, e] : [a, b, e, a, e, f]) { pos.push(...v); nor.push(...n); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  c.b.add(c.k.M.paint, g, new THREE.Matrix4(), col, c.chunk, false, 0);
  g.dispose();
}

/**
 * Door frame (visual only): a lining across the full wall depth plus, on both faces, an architrave, plinth blocks at the foot and a capped head — the joinery of a real opening instead of three sticks.
 */
function frame(c: Ctx, axis: 'x' | 'z', f: number, s: number, e: number, y0: number, y1: number, t: number, frameColor:THREE.ColorRepresentation=TRIM.oak, frameStyle: 'traditional' | 'slim-metal'='traditional') {
  const col = frameColor, m = c.k.M.paint;
  const B = (a0: number, a1: number, ya: number, yb: number, d0: number, d1: number, cc: THREE.ColorRepresentation = col) => {
    if (axis === 'x') boxMM(c.b, m, cc, a0, a1, ya, yb, f + d0, f + d1, { chunk: c.chunk, jitter: 0 });
    else boxMM(c.b, m, cc, f + d0, f + d1, ya, yb, a0, a1, { chunk: c.chunk, jitter: 0 });
  };
  if(frameStyle==='slim-metal') {
    // FRONT-R04: deliberately slim steel casing. Outer 30 mm → 18 mm (-40%);
    // inner lip / liner / projection / head all follow the same visual reduction.
    const L=t/2+.005, lip=.0024, casing=.018;
    const lo=(a:number,b:number)=>[Math.min(a,b),Math.max(a,b)] as [number,number];
    // FRONT-R04-R01: match the inner jamb and soffit to the black steel casing.
    // Only these three narrow through-wall liner strips change colour; the stone
    // surround outside the 18 mm face trim remains untouched.
    const innerLiner=col;
    B(s-.0162,s+lip,y0,y1,-L,L,innerLiner);
    B(e-lip,e+.0162,y0,y1,-L,L,innerLiner);
    B(s-.0162,e+.0162,y1-lip,y1+.0162,-L,L,innerLiner);
    for(const side of [-1,1]) {
      const depth=lo(side*L,side*(L+.012));
      B(s-casing,s-.001,y0,y1+.018,...depth);
      B(e+.001,e+casing,y0,y1+.018,...depth);
      B(s-casing,e+casing,y1,y1+.018,...depth);
    }
    return;
  }
  const L = t / 2 + 0.005, w = 0.11, p = 0.004;
  // lining (the reveal) across the wall thickness. DEV-04A: 4 mm proud of the wall's reveal faces (it used to lie IN
  // the plane of the wall's end faces and lintel soffit: the two surfaces z-fought in every doorway)
  B(s - 0.03, s + p, y0, y1, -L, L);
  B(e - p, e + 0.03, y0, y1, -L, L);
  B(s - 0.03, e + 0.03, y1 - p, y1 + 0.03, -L, L);
  for (const sd of [-1, 1]) {
    const d0 = sd * L, d1 = sd * (L + 0.03);
    const lo = (a: number, b: number) => [Math.min(a, b), Math.max(a, b)] as [number, number];
    // architrave legs + head, then the bead on the inner edge, then plinth blocks and a head cap. DEV-04A: the legs
    // stand 5 mm back from the reveal (a quirk, as in real joinery): their inner edge lay in the plane where wainscot
    // and skirting runs end at the opening, and z-fought with those end faces
    B(s - w, s - 0.005, y0 + 0.16, y1 + w, ...lo(d0, d1));
    B(e + 0.005, e + w, y0 + 0.16, y1 + w, ...lo(d0, d1));
    B(s - w, e + w, y1, y1 + w, ...lo(d0, d1));
    // plinth blocks 1 cm proud of the architrave and of the skirting that dies into them (same depth before: z-fighting)
    B(s - w - 0.012, s + 0.005, y0, y0 + 0.18, ...lo(d0, sd * (L + 0.05)));
    B(e - 0.005, e + w + 0.012, y0, y0 + 0.18, ...lo(d0, sd * (L + 0.05)));
    B(s - w - 0.03, e + w + 0.03, y1 + w, y1 + w + 0.04, ...lo(d0, sd * (L + 0.05)));
  }
}

const hash = (a: number, b: number, k: number) => { const v = Math.sin(a * 12.9898 + b * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); };
/** Exterior glass: cool daylight glass (sky and the dark room behind it); about a quarter of the rooms have a lamp on. */
const GLASS = { day: '#5f6f78', dayLow: '#4b5860', lit: '#e8b86c', litLow: '#c98f4c', inside: '#bcd2dc' };

/**
 * Window on a wall face. DEV-03 grammar: the glass sits behind a painted frame with glazing bars, the frame behind a
 * surround that stands proud of the wall (a reveal you can read from the path), a projecting sill with a drip edge;
 * `manor` adds a dressed-stone architrave, a lintel and a keystone. Inside: a painted lining and a deep window board.
 * The glass is unlit (glow) but no longer every pane is a lit lamp: most read as cool daylight glass.
 */
export function windowAt(c: Ctx, axis: 'x' | 'z', faceF: number, side: 1 | -1, at: number, y: number, w: number, h: number, outside: boolean, style: { frame?: string; glass?: string; arch?: boolean; kind?: WinStyle; transparent?: boolean } = {}) {
  if (outside && style.kind === 'manor' && studyWindowSite(axis, faceF, at, side)) { studyWindow(c, axis, faceF, side, at, y, w, h, !!style.transparent); return; }
  const kind = style.kind ?? 'plain';
  const lit = hash(at, faceF + y, axis === 'x' ? 1 : 2) < 0.26;
  const fr = style.frame ?? (outside ? (kind === 'cottage' ? '#f4efe4' : TRIM.frame) : TRIM.joinery);
  const P = c.k.M.paint;
  const B = (a0: number, a1: number, y0: number, y1: number, d0: number, d1: number, mat: THREE.Material, col: THREE.ColorRepresentation, shadow = false) => {
    const fa = faceF + side * d0, fb = faceF + side * d1;
    if (axis === 'x') boxMM(c.b, mat, col, a0, a1, y0, y1, Math.min(fa, fb), Math.max(fa, fb), { chunk: c.chunk, shadow, jitter: 0 });
    else boxMM(c.b, mat, col, Math.min(fa, fb), Math.max(fa, fb), y0, y1, a0, a1, { chunk: c.chunk, shadow, jitter: 0 });
  };
  const x0 = at - w / 2, x1 = at + w / 2, top = y + h;
  // glass: two tones, lighter at the top (sky reflection), darker low (the room behind); warm when a lamp is on
  if (style.transparent) { /* A single real pane is placed within the wall instead of painted face cards. */ }
  else if (outside) {
    const [hi, lo] = style.glass ? [style.glass, style.glass] : lit ? [GLASS.lit, GLASS.litLow] : [GLASS.day, GLASS.dayLow];
    B(x0, x1, y + h * 0.45, top, 0.004, 0.012, c.k.M.glow, hi);
    B(x0, x1, y, y + h * 0.45, 0.004, 0.012, c.k.M.glow, lo);
  } else B(x0, x1, y, top, 0.004, 0.012, c.k.M.glow, style.glass ?? GLASS.inside);
  const fw = 0.065;
  // In ?exterior=base the regular clear manor windows must use exactly the same
  // connected sash as the finished facade, not resurrect overlapping legacy bars.
  if (style.transparent && outside && kind === 'manor') {
    addUnifiedManorSash(c, axis, faceF, side, at, y, w, h);
  } else {
    // sash frame + glazing bars (2 × 3 panes; the meeting rail heavier)
    const fd0 = 0.006, fd1 = 0.05;
    B(x0 - fw, x0, y - fw, top + fw, fd0, fd1, P, fr);
    B(x1, x1 + fw, y - fw, top + fw, fd0, fd1, P, fr);
    B(x0, x1, top, top + fw, fd0, fd1, P, fr);
    const bar = kind === 'manor' ? TRIM.bar : fr;
    B(at - 0.018, at + 0.018, y, top, fd0, fd1 - 0.012, P, bar);
    B(x0, x1, y + h * 0.5 - 0.025, y + h * 0.5 + 0.025, fd0, fd1, P, bar);
    if (h > 1.1) for (const q of [0.25, 0.75]) B(x0, x1, y + h * q - 0.014, y + h * q + 0.014, fd0, fd1 - 0.012, P, bar);
  }
  if (!outside) {
    // interior: painted lining round the opening and a deep window board
    B(x0 - fw - 0.06, x0 - fw, y - fw, top + fw + 0.06, 0, 0.03, P, TRIM.joinery);
    B(x1 + fw, x1 + fw + 0.06, y - fw, top + fw + 0.06, 0, 0.03, P, TRIM.joinery);
    B(x0 - fw - 0.06, x1 + fw + 0.06, top + fw, top + fw + 0.06, 0, 0.03, P, TRIM.joinery);
    B(x0 - fw - 0.1, x1 + fw + 0.1, y - fw - 0.045, y - fw, 0, 0.17, P, TRIM.joinery, true);
    return;
  }
  if (kind === 'cottage') {
    // whitewashed reveal: a raised plaster band round the opening, a simple tiled sill
    const rw = 0.12;
    B(x0 - fw - rw, x0 - fw, y - fw, top + fw + rw, 0, 0.05, P, '#f6f1e6');
    B(x1 + fw, x1 + fw + rw, y - fw, top + fw + rw, 0, 0.05, P, '#f6f1e6');
    B(x0 - fw - rw, x1 + fw + rw, top + fw, top + fw + rw, 0, 0.05, P, '#f6f1e6');
    B(x0 - fw - 0.16, x1 + fw + 0.16, y - fw - 0.07, y - fw, 0, 0.13, c.k.M.terracotta, '#c08a6a', true);
    return;
  }
  const dressed = kind === 'manor';
  const sw = dressed ? 0.15 : 0.06, sd = dressed ? 0.075 : 0.045, scol = dressed ? TRIM.dressed : fr;
  const smat = dressed ? c.k.M.stone : P;
  // surround (architrave), proud of the wall: the glass now sits in a visible reveal
  B(x0 - fw - sw, x0 - fw, y - fw, top + fw, 0, sd, smat, scol, true);
  B(x1 + fw, x1 + fw + sw, y - fw, top + fw, 0, sd, smat, scol, true);
  B(x0 - fw - sw, x1 + fw + sw, top + fw, top + fw + sw * 0.8, 0, sd, smat, scol, true);
  // sill: projects beyond the surround on both sides
  B(x0 - fw - sw - 0.07, x1 + fw + sw + 0.07, y - fw - 0.085, y - fw, 0, sd + 0.075, smat, scol, true);
  if (dressed) {
    // lintel band and keystone over the head
    const lt = top + fw + sw * 0.8;
    B(x0 - fw - sw - 0.05, x1 + fw + sw + 0.05, lt, lt + 0.16, 0, sd + 0.02, smat, '#eadcc0', true);
    B(at - 0.11, at + 0.11, lt - 0.06, lt + 0.24, 0, sd + 0.05, smat, '#f2e8d2', true);
  }
}

/** Floor slab: visible box (top at yTop) + walkable region. */
export function floor(c: Ctx, x0: number, x1: number, z0: number, z1: number, yTop: number, mat: THREE.Material, color: THREE.ColorRepresentation, thick = 0.2, walk = true, uv = 2) {
  boxMM(c.b, mat, color, x0, x1, yTop - thick, yTop, z0, z1, { uv, chunk: c.chunk });
  if (!mat.transparent) registerSlab({ x0, x1, z0, z1, y0: yTop - thick, y1: yTop });
  if (walk) c.col.addFloor(x0, x1, z0, z1, yTop);
}

/**
 * DEV-04A door threshold: a dressed stone sill through the full depth of a wall opening, its top 12 mm over the floor
 * level y (a readable threshold, never a knee-high piece of wall), walkable.
 */
export function threshold(c: Ctx, x0: number, x1: number, z0: number, z1: number, y: number, color: THREE.ColorRepresentation = '#d6c8a8', mat: THREE.Material = c.k.M.stone) {
  boxMM(c.b, mat, color, x0, x1, y - 0.14, y + 0.012, z0, z1, { uv: 0.8, chunk: c.chunk, jitter: 0 });
  c.col.addFloor(x0, x1, z0, z1, y);
}

/** Ceiling (visual only), underside at y. */
export function ceiling(c: Ctx, x0: number, x1: number, z0: number, z1: number, y: number, color: THREE.ColorRepresentation = '#efe4cc', thick = 0.2) {
  boxMM(c.b, c.k.M.plaster, color, x0, x1, y, y + thick, z0, z1, { uv: 3, chunk: c.chunk, shadow: false });
  registerSlab({ x0, x1, z0, z1, y0: y, y1: y + thick });
}

export interface StairLook { /** stepped mass under the treads (the closed side of the flight) */ mass?: THREE.ColorRepresentation; runner?: THREE.ColorRepresentation | false; riser?: THREE.ColorRepresentation }
/**
 * Straight stairs rising along +z (dir 1) or -z (dir -1) between z0 and z1 (z0 = bottom when dir 1). DEV-03: oak treads
 * with a nosing over painted risers, closed strings (side boards) following the pitch, a painted stepped mass below
 * (the spandrel), and an optional runner. Collision is unchanged: per-step solids + one smooth hidden ramp.
 */
export function stairsZ(c: Ctx, x0: number, x1: number, zBottom: number, zTop: number, yBottom: number, yTop: number, color: THREE.ColorRepresentation = '#7a4f2c', risers?: number, look: StairLook = {}) {
  const n = risers ?? Math.max(4, Math.round((yTop - yBottom) / 0.18));
  const run = (zTop - zBottom) / n, rise = (yTop - yBottom) / n, dir = Math.sign(run);
  const mass = look.mass ?? '#d8cbb0', runner = look.runner === undefined ? '#7a2e2a' : look.runner, riserCol = look.riser ?? TRIM.joinery;
  const W = c.k.M.wood, P = c.k.M.paint, sw = 0.05;
  for (let i = 0; i < n; i++) {
    const za = zBottom + run * i, zb = za + run, yt = yBottom + rise * (i + 1);
    const lo = Math.min(za, zb), hi = Math.max(za, zb);
    boxMM(c.b, P, mass, x0, x1, yBottom, yt - 0.045, lo, hi, { chunk: c.chunk });
    boxMM(c.b, W, color, x0 + sw, x1 - sw, yt - 0.045, yt, Math.min(za - dir * 0.03, zb), Math.max(za - dir * 0.03, zb), { uv: 1.2, chunk: c.chunk, jitter: 0.03 }); // tread + nosing
    // riser: DEV-04A 4 mm proud of the step mass (its face lay in the mass's front face: z-fighting on every stair)
    boxMM(c.b, P, riserCol, x0 + sw, x1 - sw, yt - rise, yt - 0.045, Math.min(za - dir * 0.004, za + dir * 0.02), Math.max(za - dir * 0.004, za + dir * 0.02), { chunk: c.chunk, shadow: false }); // riser
    if (runner) boxMM(c.b, P, runner, x0 + 0.28, x1 - 0.28, yt, yt + 0.01, Math.min(za - dir * 0.03, zb), Math.max(za - dir * 0.03, zb), { chunk: c.chunk, shadow: false, jitter: 0 });
    // per-step solid: blocks walking into the stair mass from the side, never from the ramp itself
    c.col.addBox(x0, x1, lo, hi, yBottom, yt);
  }
  // closed strings along both sides, following the pitch (top edge ~9 cm over the nosing line)
  const L = Math.hypot(zTop - zBottom, yTop - yBottom), ang = Math.atan2(yTop - yBottom, zTop - zBottom);
  // the nosing line runs through the tread fronts: one rise above the line from the bottom to the top landing
  for (const x of [x0 + sw / 2 - 0.02, x1 - sw / 2 - 0.004]) box(c.b, W, color, x, (yBottom + yTop) / 2 + rise + 0.09 - 0.34, (zBottom + zTop) / 2 - run / 2, sw, 0.34, L, { rx: ang, chunk: c.chunk, uv: 1.2 });
  // smooth hidden ramp (from the nose of the first step to the top) for collision
  c.col.addRamp({ minX: x0, maxX: x1, minZ: Math.min(zBottom, zTop), maxZ: Math.max(zBottom, zTop), axis: 'z', a: zBottom, ya: yBottom, b: zTop, yb: yTop });
}

// ------------------------------------------------------------------------------------------------ joinery parts
let balGeo: THREE.BufferGeometry | null = null;
/** Turned baluster, 1 m tall (scaled per use): square foot, a vase, a neck, a collar (lathe, 4 sides: reads as a
 * turned square baluster at room distance; ~300 of them stay under 15 k triangles). */
export function balusterGeo() {
  if (balGeo) return balGeo;
  balGeo = lathe([[0.027, 0], [0.027, 0.12], [0.03, 0.3], [0.015, 0.64], [0.022, 0.7], [0.016, 0.76], [0.024, 1]], 4); // open-ended, 4 sides: 48 triangles
  balGeo.userData.shared = true;
  return balGeo;
}
let railGeo: THREE.BufferGeometry | null = null;
/** Handrail section (1 m long along local z, rounded top): scaled along z per use. */
function handrailGeo() {
  if (railGeo) return railGeo;
  railGeo = softBox(0.075, 0.06, 1, 0.022, 2, 1);
  railGeo.userData.shared = true;
  return railGeo;
}
/** A box between two plan points (x, y, z), w wide and h tall (e.g. hips, verges, sloped rails). */
export function segBox(c: Ctx, mat: THREE.Material, col: THREE.ColorRepresentation, a: [number, number, number], b: [number, number, number], w: number, h: number, o: { shadow?: boolean; g?: THREE.BufferGeometry } = {}) {
  const A = new THREE.Vector3(a[0], a[1], -a[2]), Bv = new THREE.Vector3(b[0], b[1], -b[2]);
  const len = A.distanceTo(Bv);
  const m = new THREE.Matrix4().lookAt(A, Bv, Math.abs(Bv.y - A.y) > len * 0.999 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0));
  m.scale(new THREE.Vector3(w, h, len)).setPosition(A.clone().add(Bv).multiplyScalar(0.5));
  const g = o.g ?? c.k.unitBox;
  c.b.add(mat, g, m, col, c.chunk, o.shadow ?? true, 0);
}
/** Turned balusters + rounded handrail + bottom rail along a straight line, from (a, ya) to (b, yb) at x/z = f. */
export function balustrade(c: Ctx, axis: 'x' | 'z', f: number, a0: number, a1: number, y0: number, y1: number, color: THREE.ColorRepresentation, h = 0.95, spacing = 0.19, omitEndNewel = false) {
  const P = (a: number, y: number): [number, number, number] => (axis === 'x' ? [a, y, f] : [f, y, a]);
  segBox(c, c.k.M.wood, color, P(a0, y0 + h), P(a1, y1 + h), 1, 1, { g: handrailGeo() });
  segBox(c, c.k.M.wood, color, P(a0, y0 + 0.06), P(a1, y1 + 0.06), 0.05, 0.05);
  const n = Math.max(1, Math.round(Math.abs(a1 - a0) / spacing));
  for (let i = 1; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n, y = y0 + ((y1 - y0) * i) / n;
    const [x, yy, z] = P(a, y + 0.08);
    c.b.add(c.k.M.wood, balusterGeo(), planMatrix(x, yy, z, 0, 1, h - 0.11, 1), color, c.chunk, false, 0);
  }
  newel(c, ...P(a0, y0), color, h + 0.12);
  if(!omitEndNewel) newel(c, ...P(a1, y1), color, h + 0.12);
}
/** Square newel post with a cap and a ball finial. */
export function newel(c: Ctx, x: number, y: number, z: number, color: THREE.ColorRepresentation, h = 1.1) {
  if (STUDY.newel?.(c, x, y, z, color, h)) return;
  box(c.b, c.k.M.wood, color, x, y, z, 0.11, h, 0.11, { chunk: c.chunk });
  box(c.b, c.k.M.wood, color, x, y + h, z, 0.15, 0.04, 0.15, { chunk: c.chunk });
  cyl(c.b, c.k.M.wood, color, x, y + h + 0.04, z, 0.035, 0.045, 0.06, 8, { chunk: c.chunk });
}

/** Railing (visual + collider at the given floor height). axis like wall(). */
export function railing(c: Ctx, axis: 'x' | 'z', f: number, a0: number, a1: number, y0: number, color = '#5e3b1f', options:{omitEndNewel?:boolean}={}) {
  balustrade(c, axis, f, a0, a1, y0, y0, color, 1.0, .19, options.omitEndNewel??false);
  if (axis === 'x') c.col.addBox(a0, a1, f - 0.08, f + 0.08, y0, y0 + 1.6);
  else c.col.addBox(f - 0.08, f + 0.08, a0, a1, y0, y0 + 1.6);
}

/**
 * Railing along the side of a stair flight (axis 'z': at x = f, the flight rising from (a0, y0) to (a1, y1) along z).
 * Visual: sloped handrail + balusters. Collision: one box from the lower floor to above the upper handrail, entirely
 * OUTSIDE the flight (on the side `side`: −1 = towards −x, +1 = towards +x), so walking on the flight is never touched
 * and stepping off its side is impossible at every height.
 */
export function stairRail(c: Ctx, f: number, a0: number, a1: number, y0: number, y1: number, side: 1 | -1, color = '#5e3b1f', yFloor = Math.min(y0, y1)) {
  balustrade(c, 'z', f, a0, a1, y0, y1, color, 0.95, 0.24);
  const t = 0.14;
  c.col.addBox(side < 0 ? f - t : f, side < 0 ? f : f + t, Math.min(a0, a1), Math.max(a0, a1), yFloor, Math.max(y0, y1) + 1.1, { tag: 'railing' });
}

export interface EaveLook { finished?: boolean; courses?: boolean; fascia?: THREE.ColorRepresentation; soffit?: THREE.ColorRepresentation; gutter?: THREE.ColorRepresentation | false; cap?: THREE.ColorRepresentation; downpipes?: [number, number][]; /** Omit former exterior south fascia/soffit/gutter where an extension connects. Plan world X coordinates. */ omitSouthSpan?: readonly [number,number] }
/**
 * Hip roof with a real eave: fascia boards round the edge, a soffit closing the overhang underneath, a half-round
 * gutter, ridge and hip caps, optional downpipes (plan points at the wall). DEV-03 fix: the old "fascia" was a solid
 * slab under the WHOLE roof footprint at eave height — inside the house it z-fought with the upstairs ceilings and
 * turned them black.
 */
export function hipRoof(c: Ctx, cx: number, cz: number, sx: number, sz: number, y: number, h: number, mat: THREE.Material, color: THREE.ColorRepresentation, overhang = 0.6, look: EaveLook = {}) {
  const g = hipRoofGeo(sx, sz, h, overhang);
  if (look.courses) slateCourseUV(g);
  geo(c.b, mat, color, g, cx, y, cz, { chunk: c.chunk });
  g.dispose();
  const P = c.k.M.paint, fas = look.fascia ?? '#5a4636', sof = look.soffit ?? '#d9ccb0', cap = look.cap ?? '#5d5a58';
  const ax = sx / 2 + overhang, az = sz / 2 + overhang, wx = sx / 2, wz = sz / 2;
  // ENT-R02-R5C: the original south eave is now INSIDE the extended gallery.
  // The old full-width fascia, soffit and gutter hung below the new ceiling,
  // reading as the diagonal black/white beams in the owner screenshots.
  // Only clip the central connection span; all other eaves remain untouched.
  const southSpan = look.omitSouthSpan;
  const southIntervals: [number,number][] = southSpan
    ? [[-ax, Math.min(ax, southSpan[0] - cx)],
       [Math.max(-ax, southSpan[1] - cx), ax]]
    : [[-ax, ax]];
  for (const [u,v] of southIntervals) {
    if (v-u <= 0.005) continue;
    boxMM(c.b, P, fas, cx+u, cx+v, y-0.24, y+0.03, cz-az, cz-az+0.05,
      { chunk:c.chunk, jitter:0 });
    boxMM(c.b, P, sof, cx+u, cx+v, y-0.22, y-0.18, cz-az, cz-wz,
      { chunk:c.chunk, shadow:false, jitter:0 });
  }
  for (const [x0, x1, z0, z1] of [[-ax, ax, az - 0.05, az], [-ax, -ax + 0.05, -az, az], [ax - 0.05, ax, -az, az]] as const)
    boxMM(c.b, P, fas, cx + x0, cx + x1, y - 0.24, y + 0.03, cz + z0, cz + z1, { chunk: c.chunk, jitter: 0 });
  for (const [x0, x1, z0, z1] of [[-ax, ax, wz, az], [-ax, -wx, -wz, wz], [wx, ax, -wz, wz]] as const)
    boxMM(c.b, P, sof, cx + x0, cx + x1, y - 0.22, y - 0.18, cz + z0, cz + z1, { chunk: c.chunk, shadow: false, jitter: 0 });
  if (look.finished && look.gutter !== false) rainwater(c,cx,cz,ax,az,y,look.downpipes??[],undefined,overhang,look.omitSouthSpan);
  else if (look.gutter !== false) {
    const gc = look.gutter ?? '#6e6f6a', go = 0.07;
    for (const [u,v] of southIntervals) {
      if (v-u <= 0.005) continue;
      boxMM(c.b, P, gc, cx+u, cx+v, y-0.16, y-0.04,
        cz-az-go-0.06, cz-az-go+0.04, { chunk:c.chunk, jitter:0 });
    }
    for (const [x0, x1, z0, z1] of [[-ax - go, ax + go, az + go - 0.04, az + go + 0.06], [-ax - go - 0.06, -ax - go + 0.04, -az - go, az + go], [ax + go - 0.04, ax + go + 0.06, -az - go, az + go]] as const)
      boxMM(c.b, P, gc, cx + x0, cx + x1, y - 0.16, y - 0.04, cz + z0, cz + z1, { chunk: c.chunk, jitter: 0 });
    for (const [px, pz] of look.downpipes ?? []) {
      cyl(c.b, P, gc, px, 0.1, pz, 0.045, 0.045, y - 0.25, 6, { chunk: c.chunk, jitter: 0 });
      cyl(c.b, P, gc, px, 0, pz, 0.075, 0.06, 0.12, 6, { chunk: c.chunk, jitter: 0 }); // shoe over the drain
      boxMM(c.b, P, gc, Math.min(px, cx + Math.sign(px - cx) * (ax + go)), Math.max(px, cx + Math.sign(px - cx) * (ax + go)), y - 0.2, y - 0.12, pz - 0.04, pz + 0.04, { chunk: c.chunk, jitter: 0 });
    }
  }
  // ridge and hip caps
  const ridge = Math.abs(ax - az), alongX = ax > az, rx = alongX ? ridge : 0, rz = alongX ? 0 : ridge;
  const capRun=(a:[number,number,number],b:[number,number,number],w:number,hh:number)=>look.finished?ridgeFinish(c,a,b,w):segBox(c,P,cap,a,b,w,hh);
  if (ridge > 0.01) capRun([cx-rx,y+h+.02,cz-rz],[cx+rx,y+h+.02,cz+rz],.20,.09);
  for (const [sx2, sz2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    const ex = alongX ? sx2 * rx : 0, ez = alongX ? 0 : sz2 * rz;
    capRun([cx+sx2*ax,y+.06,cz+sz2*az],[cx+ex,y+h+.03,cz+ez],.18,.07);
  }
}

export function gableRoof(c: Ctx, cx: number, cz: number, len: number, width: number, y: number, h: number, alongX: boolean, mat: THREE.Material, color: THREE.ColorRepresentation, barge: THREE.ColorRepresentation | false = '#5a4636', courses = false) {
  const g = gableGeo(len, width, h, alongX);
  if (courses) slateCourseUV(g);
  geo(c.b, mat, color, g, cx, y, cz, { chunk: c.chunk });
  g.dispose();
  if (!barge) return;
  // bargeboards on both gable ends + a ridge cap: the roof gets an edge thickness instead of a paper prism
  for (const e of [-1, 1]) {
    const ex = alongX ? cx + e * (len / 2 + 0.02) : cx, ez = alongX ? cz : cz + e * (len / 2 + 0.02);
    const trim = gableTrimGeo(width + 0.04, h + 0.07, 0.2, 0.06);
    if (alongX) trim.rotateY(Math.PI / 2);
    geo(c.b, c.k.M.paint, barge, trim, ex, y - 0.05, ez, { chunk: c.chunk, jitter: 0 });
    trim.dispose();
  }
  const r0: [number, number, number] = alongX ? [cx - len / 2, y + h + 0.02, cz] : [cx, y + h + 0.02, cz - len / 2];
  const r1: [number, number, number] = alongX ? [cx + len / 2, y + h + 0.02, cz] : [cx, y + h + 0.02, cz + len / 2];
  segBox(c, c.k.M.paint, '#5d5a58', r0, r1, 0.14, 0.08);
}

/** Simple box helper bound to ctx. */
export function B(c: Ctx, mat: THREE.Material, color: THREE.ColorRepresentation, x: number, y0: number, z: number, sx: number, sy: number, sz: number, yaw = 0, uv = 0) {
  box(c.b, mat, color, x, y0, z, sx, sy, sz, { yaw, uv, chunk: c.chunk });
}

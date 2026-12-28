// VIS-03G: what stands wholly behind a wall, a floor or a closed door is not drawn.
//
// The room graph (interactions/world.ts) decides per ROOM: with the library door open the whole library is drawn, and everything the
// living room, the hall and the garden can show through any opening. Of what was drawn that way from inside the house 35 to 55% of the
// triangles and over half of the draw calls gave no pixel at all (docs/visual-evolution/VIS-03G). This adds the test per MESH.
//
// Every frame, for the camera of that frame (so nothing has to be guessed about turning or walking before the next look):
//  1. the walls and floors the house was built with (openings.ts: `walls`, `slabs`) are drawn into a small depth picture on the CPU.
//     Openings stay open, one point wider than they are; a door that is shut and not of glass closes its opening;
//  2. a mesh is left out when every point its box covers, one point wider all round, has a wall in front of its nearest corner. Large
//     meshes that hold a whole room or facade are tested place by place, and only the run of places in view is drawn.
// It only ever leaves out what cannot be seen; `visible` is put back right after the picture. With sun shadows (High) a mesh that is
// left out still casts its shadow. Only inside the house: outdoors has its own measures (VIS-02C).
import * as THREE from 'three';
import { World } from '../interactions/world';
import type { Registry, WallPlane } from './openings';
import { onFrame } from './vegbatch';
import { TIGHT, buried, emptyBatches, fuse, onePass } from './tight';

/** `house`: use it in the worlds built from now on (the review build says so; the game itself does not yet). `on`: off for comparison. */
export const OCCLUSION = { house: false, on: true, /** from the garden and the conservatory too */ outside: true, /** points along the long side */ size: 224, /** large shapes taken apart per picture (once each) */ split: 1, /** for the check: draw these whatever the test says */ keep: new Set<object>() };
const NEAR = 0.05;

const TILE = 8, /** a shut leaf leaves a finger's width along its sides and its top */ SEAM = 0.03;
type Flat = Float64Array; // four corners (three.js world), in order round the edge
interface Face { rect: Flat; holes: { q: WallPlane['holes'][number]; near: Flat; leaf: Flat; far: Flat }[]; at: number }
const flat = (c: number[][]): Flat => Float64Array.from(c.flat());
/** The small depth picture: per point 1 / distance of the nearest wall (0 = none). */
export class WallPicture {
  w = 0; h = 0; depth = new Float32Array(0); private tw = 0; private th = 0; private least = new Float32Array(0);
  private m = new Float64Array(16); private eye = new THREE.Vector3(); private pv = new THREE.Matrix4(); private q = new Float64Array(12); private z = new Float64Array(9);
  private px = new Float64Array(10); private py = new Float64Array(10); private from = new Int16Array(1024); private to = new Int16Array(1024); private L: Int16Array[] = []; private R: Int16Array[] = []; private faces = new WeakMap<WallPlane, [Face, Face]>();
  /** Start a new picture for this camera; false when nothing moved since the last one (then the last one still holds). */
  begin(cam: THREE.PerspectiveCamera, size = OCCLUSION.size): boolean {
    const a = cam.aspect, w = a >= 1 ? size : Math.max(32, Math.round(size * a)), h = a >= 1 ? Math.max(32, Math.round(size / a)) : size, e = this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).elements;
    if (w === this.w && h === this.h && e.every((v, i) => v === this.m[i])) return false;
    if (w !== this.w || h !== this.h) { this.w = w; this.h = h; this.depth = new Float32Array(w * h); this.tw = Math.ceil(w / TILE); this.th = Math.ceil(h / TILE); this.least = new Float32Array(this.tw * this.th); }
    this.m.set(e); this.eye.setFromMatrixPosition(cam.matrixWorld); return true;
  }
  clear() { this.depth.fill(0); }
  /** All walls are in: the least per block of 8 × 8 points, so that most questions need no single points. */
  finish() {
    const { w, h, tw, depth: d, least } = this; least.fill(Infinity);
    for (let r = 0; r < h; r++) { const row = (r / TILE | 0) * tw; for (let x = 0, i = r * w; x < w; x++, i++) { const t = row + (x / TILE | 0); if (d[i] < least[t]) least[t] = d[i]; } }
  }
  /** The four corners on the picture, cut off at the near side; returns how many points (0 when wholly outside). */
  private shape(c: Flat) {
    const { m, q, px, py, w, h } = this; let n = 0, out = 31;
    for (let i = 0; i < 12; i += 3) { const x = c[i], y = c[i + 1], z = c[i + 2], a = (q[i] = m[0] * x + m[4] * y + m[8] * z + m[12]), b = (q[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]), k = (q[i + 2] = m[3] * x + m[7] * y + m[11] * z + m[15]); out &= (a < -k ? 1 : 0) | (a > k ? 2 : 0) | (b < -k ? 4 : 0) | (b > k ? 8 : 0) | (k < NEAR ? 16 : 0); }
    if (out) return 0;
    for (let i = 0; i < 12; i += 3) {
      const j = (i + 3) % 12, a = q[i + 2], b = q[j + 2]; if (a >= NEAR) { px[n] = (q[i] / a * 0.5 + 0.5) * w; py[n++] = (q[i + 1] / a * 0.5 + 0.5) * h; }
      if ((a >= NEAR) !== (b >= NEAR)) { const t = (NEAR - a) / (b - a); px[n] = ((q[i] + (q[j] - q[i]) * t) / NEAR * 0.5 + 0.5) * w; py[n++] = ((q[i + 1] + (q[j + 1] - q[i + 1]) * t) / NEAR * 0.5 + 0.5) * h; }
    }
    return n;
  }
  /** A flat rectangle with `open` holes in the same plane (their rows are in L and R already); `depth`: as far away as this plane instead. */
  private fill(c: Flat, holes: Flat[], depth = c, whole = true) {
    const { w, h, px, py, q, z: s, from, to } = this; let n = this.shape(c); if (n < 3) return;
    let y0 = Infinity, y1 = -Infinity; for (let i = 0; i < n; i++) { if (py[i] < y0) y0 = py[i]; if (py[i] > y1) y1 = py[i]; }
    const r0 = Math.max(0, Math.ceil(y0 - 0.5)), r1 = Math.min(h - 1, Math.floor(y1 - 0.5)); if (r0 > r1) return;
    for (let r = r0; r <= r1; r++) {
      // the middle of the row; for a wall also its lower and upper rim, so that a point half covered at the side of a wall stays open:
      // through the slit between two walls one point is wide enough to be seen
      let left = -Infinity, right = Infinity; for (let e = whole ? 0 : 1; e < (whole ? 3 : 2); e++) {
        const y = Math.max(y0 + 1e-6, Math.min(y1 - 1e-6, r + e / 2)); let lo = Infinity, hi = -Infinity; for (let i = 0, j = n - 1; i < n; j = i++) if ((py[i] <= y) !== (py[j] <= y)) { const x = px[i] + (px[j] - px[i]) * (y - py[i]) / (py[j] - py[i]); if (x < lo) lo = x; if (x > hi) hi = x; }
        if (lo > left) left = lo; if (hi < right) right = hi;
      }
      const rim = whole ? 0 : 0.5; from[r] = left > 30000 ? 1 : Math.max(0, Math.ceil(left - rim)); to[r] = left > 30000 ? 0 : Math.min(w - 1, Math.floor(right + rim) - 1);
    }
    if (depth !== c) this.shape(depth); // only for its corners in q
    // 1/distance is linear over the picture (u·x + v·y + k): solved from three corners of the plane, in clip space
    for (let i = 0; i < 3; i++) { const a = i * 3, b = ((i + 1) % 3) * 3; s[a] = q[a + 1] * q[b + 2] - q[a + 2] * q[b + 1]; s[a + 1] = q[a + 2] * q[b] - q[a] * q[b + 2]; s[a + 2] = q[a] * q[b + 1] - q[a + 1] * q[b]; }
    const det = s[0] * q[6] + s[1] * q[7] + s[2] * q[8]; if (Math.abs(det) < 1e-9) return; // seen exactly from the side
    const u = (s[0] + s[3] + s[6]) / det, v = (s[1] + s[4] + s[7]) / det, k = (s[2] + s[5] + s[8]) / det;
    // the farthest the wall can be within one point: half a step back in both directions
    const du = 2 * u / w, dv = 2 * v / h, base = k - u - v + (du + dv) * 0.5 - (Math.abs(du) + Math.abs(dv)) * 0.5; let open = 0;
    for (const o of holes) {
      n = this.shape(o); if (n < 3) continue; const l = (this.L[open] ??= new Int16Array(1024)), g = (this.R[open] ??= new Int16Array(1024)); open++;
      for (let r = r0; r <= r1; r++) { // everything the opening touches in this row of points
        let lo = Infinity, hi = -Infinity; const a = r - 0.02, b = r + 1.02;
        for (let i = 0, j = n - 1; i < n; j = i++) {
          const y = py[i], e = py[j], x = px[i]; if (y >= a && y <= b) { if (x < lo) lo = x; if (x > hi) hi = x; }
          if ((y < a) !== (e < a)) { const t = x + (px[j] - x) * (a - y) / (e - y); if (t < lo) lo = t; if (t > hi) hi = t; }
          if ((y < b) !== (e < b)) { const t = x + (px[j] - x) * (b - y) / (e - y); if (t < lo) lo = t; if (t > hi) hi = t; }
        }
        l[r] = lo === Infinity ? 32000 : Math.max(-1, Math.min(32000, Math.floor(lo - 0.02))); g[r] = hi === -Infinity ? -32000 : Math.max(-1, Math.min(32000, Math.floor(hi + 0.02)));
      }
    }
    const d = this.depth, { L, R } = this;
    for (let r = r0; r <= r1; r++) {
      const row = r * w, last = to[r], b = base + dv * r; let x = from[r];
      while (x <= last) { // up to the next opening
        let stop = last + 1, on = x; for (let i = 0; i < open; i++) { const l = L[i][r], g = R[i][r]; if (g < x) continue; if (l <= x) on = Math.max(on, g + 1); else if (l < stop) stop = l; }
        if (on > x) { x = on; continue; }
        for (let z = b + du * x; x < stop; x++, z += du) if (z > d[row + x]) d[row + x] = z;
      }
    }
  }
  /** One wall, seen from this eye: its near face, with its openings. */
  wall(o: WallPlane, open: (hole: WallPlane['holes'][number]) => boolean) {
    const e = (o.axis === 'x' ? -this.eye.z : this.eye.x) - o.f; if (Math.abs(e) < o.t / 2 + 0.02) return;
    let two = this.faces.get(o); if (!two) {
      const face = (side: number) => { const at = o.f + side * o.t / 2; return (q: { a0: number; a1: number; y0: number; y1: number }) => flat(o.axis === 'x' ? [[q.a0, q.y0, -at], [q.a1, q.y0, -at], [q.a1, q.y1, -at], [q.a0, q.y1, -at]] : [[at, q.y0, -q.a0], [at, q.y0, -q.a1], [at, q.y1, -q.a1], [at, q.y1, -q.a0]]); };
      const make = (side: number): Face => { const near = face(side), far = face(-side); return { at: side, rect: near(o), holes: o.holes.map((q) => ({ q, near: near(q), leaf: near({ a0: q.a0 + SEAM, a1: q.a1 - SEAM, y0: q.y0, y1: q.y1 - SEAM }), far: far(q) })) }; }; this.faces.set(o, (two = [make(-1), make(1)]));
    }
    const f = two[e > 0 ? 1 : 0]; this.fill(f.rect, f.holes.map((q) => q.near));
    // a shut door: its leaf, jambs and lintel stand within the thickness of the wall, so there the wall counts from its far side
    for (const q of f.holes) if (!open(q.q)) this.fill(q.leaf, [], q.far);
  }
  slab(o: { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number }) {
    const y = this.eye.y < o.y0 ? o.y0 : this.eye.y > o.y1 ? o.y1 : NaN; if (Number.isNaN(y) || Math.abs(this.eye.y - y) < 0.02) return;
    this.fill(flat([[o.x0, y, -o.z0], [o.x1, y, -o.z0], [o.x1, y, -o.z1], [o.x0, y, -o.z1]]), [], undefined, false);
  }
  /** Is this box (three.js world) wholly outside the picture or wholly behind walls? */
  hides(b: THREE.Box3, grow = 0) {
    const m = this.m, w = this.w, h = this.h, x = b.min.x - grow, y = b.min.y - grow, z = b.min.z - grow, X = b.max.x + grow - x, Y = b.max.y + grow - y, Z = b.max.z + grow - z;
    const u0 = m[0] * x + m[4] * y + m[8] * z + m[12], v0 = m[1] * x + m[5] * y + m[9] * z + m[13], q0 = m[3] * x + m[7] * y + m[11] * z + m[15], ux = m[0] * X, vx = m[1] * X, qx = m[3] * X, uy = m[4] * Y, vy = m[5] * Y, qy = m[7] * Y, uz = m[8] * Z, vz = m[9] * Z, qz = m[11] * Z;
    let out = 31, near = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, cut = false;
    for (let i = 0; i < 8; i++) {
      let u = u0, v = v0, q = q0; if (i & 1) { u += ux; v += vx; q += qx; } if (i & 2) { u += uy; v += vy; q += qy; } if (i & 4) { u += uz; v += vz; q += qz; }
      out &= (u < -q ? 1 : 0) | (u > q ? 2 : 0) | (v < -q ? 4 : 0) | (v > q ? 8 : 0) | (q < 0.02 ? 16 : 0);
      if (q < NEAR) { cut = true; continue; }
      const k = 1 / q, sx = u * k, sy = v * k; if (k > near) near = k; if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy;
    }
    if (out) return true; if (cut) return false;
    const a = Math.max(0, Math.floor((x0 * 0.5 + 0.5) * w - 1)), c = Math.min(w - 1, Math.floor((x1 * 0.5 + 0.5) * w + 1)), r0 = Math.max(0, Math.floor((y0 * 0.5 + 0.5) * h - 1)), r1 = Math.min(h - 1, Math.floor((y1 * 0.5 + 0.5) * h + 1)), { depth: d, least, tw } = this, ta = Math.floor(a / TILE), tc = Math.floor(c / TILE), te = Math.floor(r1 / TILE); near *= 1.002;
    for (let ty = Math.floor(r0 / TILE); ty <= te; ty++) for (let tx = ta; tx <= tc; tx++) {
      if (least[ty * tw + tx] >= near) continue;
      const e = Math.min(c, tx * TILE + TILE - 1), f = Math.min(r1, ty * TILE + TILE - 1); for (let r = Math.max(r0, ty * TILE); r <= f; r++) for (let i = r * w + Math.max(a, tx * TILE), j = r * w + e; i <= j; i++) if (d[i] < near) return false;
    }
    return true;
  }
}

/** A run of triangles of one shape that lie together: their box, and where they end up in the order of drawing. */
export interface Part { box: THREE.Box3; from: number; to: number }
/**
 * Takes a large shape apart in places of `cell` metres (at most `most`), and puts its triangles in the order of those places, so that a
 * run of places can be drawn by itself: round the house for what goes round it, along the longest side for the rest. Same triangles, in
 * another order; the order within one place stays as it was. Only the index changes (or is added): 12 bytes a triangle.
 */
export function takeApart(g: THREE.BufferGeometry, cell = 2, most = 64): Part[] | null {
  const p = g.attributes.position as THREE.BufferAttribute, x = g.index, count = x?.count ?? p?.count ?? 0; if (!p?.array || (x && !x.array) || count < 9000) return null;
  if (!g.boundingBox) g.computeBoundingBox(); const { min, max } = g.boundingBox!, wide = max.x - min.x, deep = max.z - min.z, mx = (min.x + max.x) / 2, mz = (min.z + max.z) / 2, n = count / 3 | 0, round = Math.min(wide, deep) > 20;
  const xs = new Float32Array(p.count), ys = new Float32Array(p.count), zs = new Float32Array(p.count); for (let i = 0; i < p.count; i++) { xs[i] = p.getX(i); ys[i] = p.getY(i); zs[i] = p.getZ(i); }
  const home = new Uint32Array(n), order3 = new Uint32Array(n * 3); for (let i = 0; i < n * 3; i++) order3[i] = x ? x.getX(i) : i;
  for (let s = cell; ; s *= 1.5) {
    const at = new Map<number, number>(), B: number[][] = [], key: number[] = []; let i = 0;
    for (; i < n; i++) {
      const a = order3[i * 3], b = order3[i * 3 + 1], c = order3[i * 3 + 2], cx = Math.floor((xs[a] + xs[b] + xs[c]) / 3 / s), cy = Math.floor((ys[a] + ys[b] + ys[c]) / 3 / s), cz = Math.floor((zs[a] + zs[b] + zs[c]) / 3 / s), id = (cx + 512) * 1048576 + (cy + 512) * 1024 + cz + 512;
      let q = at.get(id); if (q === undefined) { if (B.length >= most) break; q = B.length; at.set(id, q); B.push([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity, 0]); const u = (cx + 0.5) * s, w = (cz + 0.5) * s; key.push(round ? Math.atan2(w - mz, u - mx) : wide > deep ? u * 100 + w : w * 100 + u); }
      const o = B[q]; for (const v of [a, b, c]) { const X = xs[v], Y = ys[v], Z = zs[v]; if (X < o[0]) o[0] = X; if (Y < o[1]) o[1] = Y; if (Z < o[2]) o[2] = Z; if (X > o[3]) o[3] = X; if (Y > o[4]) o[4] = Y; if (Z > o[5]) o[5] = Z; } o[6]++; home[i] = q;
    }
    if (i < n) continue; // too many places: larger ones
    const parts: Part[] = [], next = new Uint32Array(B.length); let from = 0; for (const q of B.map((_, j) => j).sort((a, b) => key[a] - key[b])) { const o = B[q]; next[q] = from; parts.push({ box: new THREE.Box3(new THREE.Vector3(o[0], o[1], o[2]), new THREE.Vector3(o[3], o[4], o[5])), from, to: (from += o[6] * 3) }); }
    const was = x?.onUploadCallback, index = p.count > 65535 ? new Uint32Array(n * 3) : new Uint16Array(n * 3); for (let j = 0; j < n; j++) { const t = next[home[j]]; next[home[j]] += 3; index[t] = order3[j * 3]; index[t + 1] = order3[j * 3 + 1]; index[t + 2] = order3[j * 3 + 2]; }
    const to = new THREE.BufferAttribute(index, 1); if (was) to.onUpload(was); g.setIndex(to); return parts;
  }
}

const apart = new WeakMap<THREE.BufferGeometry, Part[] | null>(); let latest: OcclusionState | null = null;
/** A shape has just come from a room file and has not gone to the GPU yet (roomFiles.ts, one a picture). */
export function arrange(g: THREE.BufferGeometry) { if (!OCCLUSION.house || !latest) return; const t = performance.now(); apart.set(g, takeApart(g)); latest.last = Math.max(latest.last, performance.now() - t); }

interface Known { g: THREE.BufferGeometry; world: THREE.Box3; parts: Part[] | null | undefined; at: THREE.Matrix4; still: boolean; v: number; /** the answer, and for which picture */ turn: number; hide: boolean; i: number; j: number }
export interface OcclusionState { /** in the last picture: looked at, left out */ tested: number; hidden: number; trees: number; ms: number; picture: WallPicture; gone: object[]; /** of the large ones among them that were drawn in part: which corners */ runs: Map<THREE.Mesh, [number, number]>; /** large shapes taken apart at the start, their index, and how long it took; the longest from a file */ shapes: number; indexMB: number; prepared: number; last: number; /** look round for new shapes at the next picture (otherwise every 7) */ look(): void }
const roomy = (m: THREE.Mesh) => !(m as unknown as THREE.SkinnedMesh).isSkinnedMesh && !(m as THREE.BatchedMesh).isBatchedMesh && !m.morphTargetInfluences?.length && !!m.geometry?.attributes.position && !m.children.length && m.userData.opaqueAggregate !== true;
/** One tree of a batch: its box and how to leave it out. */
export interface Crowd { items: { box: THREE.Box3; vis: boolean; id: number }[]; show(id: number, on: boolean): void }

export function occlusion(w: World, reg: Registry): OcclusionState {
  let age = 0; const pic = new WallPicture(), known = new WeakMap<THREE.Mesh, Known>(), out: THREE.Mesh[] = [], cut: THREE.BufferGeometry[] = [], part: THREE.Mesh[] = [], /** what was left out last time, wholly or in part (also after it was put back) */ gone: object[] = [], state: OcclusionState = { tested: 0, hidden: 0, trees: 0, ms: 0, picture: pic, gone, runs: new Map(), shapes: 0, indexMB: 0, prepared: 0, last: 0, look: () => { age = 0; } };
  World.closedRooms = false; // VIS-02F did this for one room, with an order of its own for the triangles; this replaces it
  // a door opening belongs to the leaf that sweeps it; glass leaves never close it
  const glass = new Set((w.rooms?.portals ?? []).filter((p) => p.seeThrough && p.door).map((p) => p.door!)), leaf = new Map<object, string>();
  for (const o of reg.walls) for (const h of o.holes) { const s = reg.sweeps.find((q) => { const a = (h.a0 + h.a1) / 2, x = o.axis === 'x' ? a : o.f, z = o.axis === 'x' ? o.f : a; return x > q.x0 - 0.25 && x < q.x1 + 0.25 && z > q.z0 - 0.25 && z < q.z1 + 0.25 && q.y0 < h.y1 - 0.5 && q.y1 > h.y0 + 0.5; }); if (h.door && s && !glass.has(s.id) && w.rooms?.portals.some((p) => p.door === s.id)) leaf.set(h, s.id); }
  const open = (h: object) => { const d = leaf.get(h); return !d || w.doorShows(d); };
  // all large shapes are taken apart here, behind the loading screen; those from a room file when they arrive, one a picture (roomFiles.ts)
  if (TIGHT.house) fuse(w);
  const t0 = performance.now(), fit = (m: THREE.Mesh) => !!m.userData.static && roomy(m) && !(m as THREE.InstancedMesh).isInstancedMesh && ![m.material].flat()[0].transparent;
  w.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !fit(m) || m.userData.levels) return; for (const g of new Set([m.geometry, ...((m.userData.detail as { levels?: THREE.BufferGeometry[] } | undefined)?.levels ?? [])])) if (!apart.has(g)) { const q = takeApart(g); apart.set(g, q); if (q) { state.shapes++; state.indexMB += g.index!.array.byteLength / 1e6; } } });
  latest = state; state.prepared = performance.now() - t0;
  const eye = new THREE.Vector3(), once = TIGHT.house ? onePass(w) : null, empty = TIGHT.house ? emptyBatches(w) : null; let kids = 0; let list: THREE.Mesh[] = [], split = 0, turn = 0, shut = '', dim = false; const doors = [...new Set(leaf.values())]; const crowds = () => (w.scene.userData.crowds ?? []) as Crowd[], hiddenTrees = new Set<object>();
  const show = () => { for (const m of out) m.visible = true; for (const g of cut) g.setDrawRange(0, Infinity); }, back = () => { show(); out.length = cut.length = 0; };
  const trees = (on: boolean) => { for (const c of crowds()) for (const t of c.items) { const hide = on && t.vis && !OCCLUSION.keep.has(t) && pic.hides(t.box, 0.35); if (hide !== hiddenTrees.has(t)) { c.show(t.id, t.vis && !hide); if (hide) hiddenTrees.add(t); else hiddenTrees.delete(t); } else if (hide) c.show(t.id, false); } state.trees = hiddenTrees.size; };
  // the room graph has just looked: a room that came into view is tested from its first picture on
  const look = w.updateCulling; w.updateCulling = function (...a) { look.apply(this, a); age = 0; };
  onFrame(w, (cam, renderer) => {
    back(); const camera = cam as THREE.PerspectiveCamera, shadows = renderer.shadowMap.enabled, inside = OCCLUSION.on && camera.isPerspectiveCamera && (OCCLUSION.outside || (w.hereRoom !== 'out' && w.hereRoom !== 'cons'));
    if (!inside) { if (hiddenTrees.size) trees(false); shut = '-'; state.hidden = state.tested = 0; return; }
    const t0 = performance.now(); let d = ''; for (const id of doors) d += w.doorShows(id) ? 1 : 0; const still = !pic.begin(camera) && d === shut && !OCCLUSION.keep.size; shut = d;
    if (!still) { turn++; pic.clear(); for (const o of reg.walls) pic.wall(o, open); for (const s of reg.slabs) pic.slab(s); pic.finish(); }
    if (--age <= 0) { age = 7; if (once && w.scene.children.length !== kids) { kids = w.scene.children.length; once(); } list = []; w.scene.traverseVisible((o) => { const m = o as THREE.Mesh; if (m.isMesh && roomy(m)) list.push(m); }); }
    split = OCCLUSION.split; state.tested = 0; state.runs.clear(); eye.setFromMatrixPosition(camera.matrixWorld); const high = TIGHT.house && eye.y > 0.8;
    for (const m of list) {
      if (!m.visible) continue; const inst = m as THREE.InstancedMesh; if (inst.isInstancedMesh && inst.instanceMatrix.usage === THREE.DynamicDrawUsage) continue;
      let k = known.get(m); /* a door leaf is `static` too, and moves */ const v = inst.isInstancedMesh ? inst.instanceMatrix.version * 1e5 + inst.count : 0;
      if (!k || k.g !== m.geometry || k.v !== v || (k.still && !k.at.equals(m.matrixWorld))) { known.set(m, (k = { g: m.geometry, world: new THREE.Box3(), parts: undefined, at: m.matrixWorld.clone(), still: !!m.userData.static, v, turn: -1, hide: false, i: 0, j: 0 })); if (inst.isInstancedMesh) inst.computeBoundingBox(); else if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); k.world.copy(inst.isInstancedMesh ? inst.boundingBox! : m.geometry.boundingBox!).applyMatrix4(m.matrixWorld); }
      else if (!k.still) k.world.copy(inst.isInstancedMesh ? inst.boundingBox! : m.geometry.boundingBox!).applyMatrix4(m.matrixWorld);
      if (k.still && k.parts === undefined && fit(m)) { // once per shape; a mesh with simpler shapes for a distance has several
        let q = apart.get(m.geometry); if (q === undefined && split > 0 && !m.userData.levels) { split--; apart.set(m.geometry, (q = takeApart(m.geometry))); }
        if (q !== undefined) { k.parts = q && q.map((o) => ({ ...o, box: o.box.clone().applyMatrix4(m.matrixWorld) })); k.turn = -1; }
      }
      if (!k.still || k.turn !== turn) { // (nothing moved: the last answer holds)
        k.turn = turn; state.tested++; k.hide = pic.hides(k.world, 0.04); const q = k.parts; k.i = 0; k.j = q ? q.length - 1 : 0;
        if (!k.hide && q && q.length > 1) { while (k.i <= k.j && pic.hides(q[k.i].box, 0.04)) k.i++; if (k.i > k.j) k.hide = true; else while (k.j > k.i && pic.hides(q[k.j].box, 0.04)) k.j--; } // a large merged mesh: only the run of places in view
      }
      const hide = k.hide || (high && buried(k.world) && k.world.distanceToPoint(eye) > TIGHT.buried), q = k.parts, r = m.geometry.drawRange;
      if (!hide && q && (k.i || k.j < q.length - 1) && r.start === 0 && r.count === Infinity && !OCCLUSION.keep.has(m)) { m.geometry.setDrawRange(q[k.i].from, q[k.j].to - q[k.i].from); cut.push(m.geometry); part.push(m); state.runs.set(m, [q[k.i].from, q[k.j].to]); }
      if (hide && !OCCLUSION.keep.has(m)) { m.visible = false; out.push(m); }
    }
    empty?.(out as THREE.Object3D[]);
    gone.length = 0; gone.push(...out, ...part); part.length = 0; if (!still || shadows !== dim) trees(!shadows); dim = shadows; state.hidden = out.length; state.ms = performance.now() - t0;
    // High: the sun draws its own picture after this one was sorted out; there the hidden ones count again. The lists stay until the picture is done:
    // what was prepared in this picture (firstDraws.ts) is put back to hidden after it, and has to be shown once more
    if (shadows) w.scene.traverseVisible((o) => { const l = o as THREE.DirectionalLight; if (!l.isLight || !l.castShadow || l.userData.occlusion) return; l.userData.occlusion = true; const f = l.shadow.updateMatrices.bind(l.shadow); l.shadow.updateMatrices = (q: THREE.Light) => { show(); f(q); }; });
  });
  const prev = w.scene.onAfterRender; w.scene.onAfterRender = function (...a) { back(); prev.apply(this, a); };
  w.scene.userData.occlusion = state; return state;
}

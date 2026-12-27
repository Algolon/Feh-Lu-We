// VIS-02J: rooms that come from a file while somebody is on the way there. Limited pilot: living room and library; off unless
// asked for (?rooms=later in the game, "Kamers later laden" in the review build).
//
// The house itself (walls, floors, doors, windows) and everything play depends on (colliders, puzzles, lamps, switches, clues)
// is built at the start as always. Only the merged shapes of a room's furniture wait in a file: positions, normals, colours and
// texture coordinates exactly as Batcher would have merged them, welded and compact (scripts/assets/rooms.mjs). The empty
// meshes stand in the scene from the start, with their own materials and bounds, so the visibility system needs to know nothing.
//   far away → nothing;  within NEAR → fetched, unpacked, handed to the GPU one mesh a frame;  beyond FAR → freed again.
// While a room can be seen but is not there yet (slow line, failed request) a sketch of it stands in: the same furniture in a few
// thousand triangles, one mesh, one draw call (VIS-03D). All sketches come first, right after the start; blocks in the right colour
// and size are what is left when even the sketch has not arrived.
import * as THREE from 'three';
import { LATER } from '../core/study';
import { artMats } from './artkit';
import { getKit } from './kit';
import { firstDraws } from './firstDraws';
import { OCCLUSION, arrange, occlusion } from './occlusion';
import { onFrame } from './vegbatch';
import type { Registry } from './openings';
import type { GameApi, World } from '../interactions/world';

export interface MeshInfo { m: string; cast: boolean; box: number[]; from?: number[]; bins?: { x0: number; x1: number; from: number }[]; /** World's other orders: above the sill first (aboveSill), the room's own part first (closedRoom). */ high?: number; own?: number; levels: { v: number; i: number; /** Corner and step of the texture coordinates. */ uv: [number, number, number]; /** Vertices that are in the level before this one as well and are not stored again: [from here, from there, how many]. */ same?: [number, number, number][]; /** So many different colours: they come first, a vertex stores which. */ pal?: number }[] }
export interface RoomInfo { chunk: string; bytes: number; seeds: number[]; meshes: MeshInfo[]; blocks: string; lite?: { v: number; i: number; box: number[] } }
export interface RoomSource { info: RoomInfo; url: string; /** The sketch. */ lite?: string; /** Pictures only this room uses. */ also?: () => Promise<void>; }

/** Metres from where the player will be in a second: load, and let go (after `linger` seconds, so that running up and down reloads nothing). */
export const ROOMS = { near: 26, far: 42, linger: 20, budgetMB: 96, ahead: 1.2, /** ms without a single byte */ timeout: 15000 };
/** Materials of the studies by name; the kit and the art kit are found by themselves. */
export const NAMED = new Map<string, () => THREE.Material>();
const named = (id: string, own: THREE.Material[]) => { const k = id.slice(2), m = id[0] === 'o' ? own[+k] : id[0] === 'k' ? getKit().M[k as never] : id[0] === 'a' ? artMats()[k as never] : NAMED.get(k)?.(); if (!m) throw new Error(`room file: unknown material ${id}`); return m as THREE.Material; };
/** `own`: the other materials the generators of this room brought along, in the order they came by. */
export function materialId(m: THREE.Material, own: THREE.Material[] = []) {
  for (const [p, set] of [['k', getKit().M], ['a', artMats()]] as const) for (const [k, v] of Object.entries(set)) if (v === m) return `${p}:${k}`;
  for (const [k, f] of NAMED) if (f() === m) return `s:${k}`;
  if (own.includes(m)) return `o:${own.indexOf(m)}`;
  throw new Error(`room file: a material without a name (${m.type} ${m.name})`);
}

const known = new WeakSet<THREE.Material>();
/** Remember a material that has no name of its own. */
export function note(own: Map<string, THREE.Material[]>, chunk: string, m: THREE.Material) { if (known.has(m)) return; let l = own.get(chunk); if (l?.includes(m)) return; try { materialId(m); known.add(m); } catch { if (!l) own.set(chunk, (l = [])); l.push(m); } }

type State = 'away' | 'coming' | 'filling' | 'here';
class Room {
  meshes: THREE.Mesh[] = []; blocks!: THREE.InstancedMesh; sketch: THREE.Mesh | null = null; sketched: 'no' | 'coming' | 'yes' = 'no'; again = 0; box = new THREE.Box3();
  state: State = 'away'; tries = 0; next = 0; bytes = 0; d = Infinity; used = 0; stop: AbortController | null = null; todo: (() => void)[] = [];
  constructor(readonly src: RoomSource) {}
  /** Drawn, or would be if it were there (World sets this from the room graph). */
  get seen() { return this.meshes.some((m) => m.visible); }
  /** What stands in while the room itself is not there. */
  get standIn() { return this.state === 'here' ? 'none' : this.sketched === 'yes' ? 'sketch' : 'blocks'; }
  show() { const s = this.standIn; this.blocks.count = s === 'blocks' ? this.blocks.instanceMatrix.count : 0; this.sketch?.layers.set(s === 'sketch' ? 0 : 9); }
}
const empty = (n: number) => new THREE.BufferAttribute(new Float32Array(0), n);
const drop = function (this: { array: unknown }) { this.array = null; }; // the GPU has it; the file is the copy to go back to

/** Which rooms come from a file in the next world that is built. An empty list: everything is made at the start, as in production. */
export function roomsLater(list: RoomSource[]) {
  if (!list.length) { LATER.skip = LATER.place = LATER.start = null; LATER.dry = () => false; return; }
  let rooms = new Map<string, Room>(), last = ''; const own = new Map<string, THREE.Material[]>(); const at = new Map<string, number>();
  LATER.dry = (c) => list.some((s) => s.info.chunk === c);
  LATER.skip = (chunk, mat) => {
    if (chunk !== last) { last = chunk; at.set(chunk, (at.get(chunk) ?? -1) + 1); }
    const s = list.find((x) => x.info.chunk === chunk); if (!s) return undefined;
    note(own, chunk, mat); return s.info.seeds[Math.min(at.get(chunk)!, s.info.seeds.length - 1)];
  };
  LATER.place = (parent, chunks) => { for (const s of list) if (chunks.has(s.info.chunk)) { const r = new Room(s); rooms.set(s.info.chunk, r); stand(r, parent, own.get(s.info.chunk) ?? []); } };
  LATER.start = (w, g) => { new RoomFiles(w, g, [...rooms.values()]); if (OCCLUSION.house) occlusion(w, w.scene.userData.openings as Registry); firstDraws(w, g, true); rooms = new Map(); at.clear(); own.clear(); last = ''; };
}

function stand(r: Room, parent: THREE.Object3D, own: THREE.Material[]) {
  for (const e of r.src.info.meshes) {
    const box = new THREE.Box3(new THREE.Vector3(...e.box.slice(0, 3)), new THREE.Vector3(...e.box.slice(3))), sphere = box.getBoundingSphere(new THREE.Sphere()); r.box.union(box);
    const levels = e.levels.map(() => { const g = new THREE.BufferGeometry(); hollow(g); g.boundingBox = box; g.boundingSphere = sphere; return g; });
    const mat = named(e.m, own), m = new THREE.Mesh(levels[0], mat);
    Object.assign(m.userData, { chunk: r.src.info.chunk, static: true, bins: e.bins, high: e.high, own: e.own, ...(e.from ? { detail: { levels, from: e.from } } : {}) });
    if (mat.userData.vegetationDepth) m.customDepthMaterial = mat.userData.vegetationDepth;
    m.castShadow = e.cast; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); m.userData.levels = levels; parent.add(m); r.meshes.push(m);
  }
  const b = Uint8Array.from(atob(r.src.info.blocks), (c) => c.charCodeAt(0)), q = new Int16Array(b.buffer), n = q.length / 15, mx = new THREE.Matrix4(), c = new THREE.Color();
  r.blocks = new THREE.InstancedMesh(getKit().unitBox, new THREE.MeshLambertMaterial(), n);
  for (let i = 0; i < n; i++) { const v = Array.from(q.subarray(i * 15, i * 15 + 15), (x) => x / 1000); mx.set(v[0], v[1], v[2], v[9], v[3], v[4], v[5], v[10], v[6], v[7], v[8], v[11], 0, 0, 0, 1); // 3 × 3 part by rows, then the place (from the room's corner)
    mx.elements[12] += r.box.min.x; mx.elements[13] += r.box.min.y; mx.elements[14] += r.box.min.z; r.blocks.setMatrixAt(i, mx); r.blocks.setColorAt(i, c.setRGB(v[12], v[13], v[14])); }
  r.blocks.computeBoundingSphere(); Object.assign(r.blocks.userData, { chunk: r.src.info.chunk, static: true, noCull: true }); r.blocks.name = 'blocks'; parent.add(r.blocks);
  if (r.src.lite && r.src.info.lite) { r.sketch = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide })); r.sketch.geometry.setAttribute('position', empty(3)); r.sketch.geometry.boundingSphere = r.box.getBoundingSphere(new THREE.Sphere()); r.sketch.geometry.boundingBox = r.box.clone(); Object.assign(r.sketch.userData, { chunk: r.src.info.chunk, static: true, noCull: true }); r.sketch.name = 'sketch'; r.sketch.layers.set(9); parent.add(r.sketch); }
}
function hollow(g: THREE.BufferGeometry) { g.dispose(); g.setIndex(null); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] as const) g.setAttribute(k, empty(n)); }

/** Bytes of one level in the file: per vertex 16-bit position, 8-bit normal, half-float colour, 24-bit uv; 24-bit indices. */
export const levelBytes = (l: { v: number; i: number; same?: [number, number, number][]; pal?: number }) => stored(l) * (l.pal ? 17 : 21) + (l.pal ?? 0) * 6 + l.i * 3;
const stored = (l: { v: number; same?: [number, number, number][] }) => l.v - (l.same?.reduce((n, r) => n + r[2], 0) ?? 0);
interface Raw { pos: Float32Array<ArrayBuffer>; nor: Int8Array<ArrayBuffer>; col: Uint16Array<ArrayBuffer>; uv: Float32Array<ArrayBuffer> }
/** The sketch: 12-bit places in 16, colours as square roots in 8, 16-bit indices. */
export const liteBytes = (l: { v: number; i: number }) => l.v * 9 + l.i * 2;
export function fillSketch(g: THREE.BufferGeometry, l: NonNullable<RoomInfo['lite']>, b: Uint8Array) {
  const n = l.v, pos = new Float32Array(n * 3), c8 = new Uint8Array(n * 3), col = new Uint16Array(n * 3), ix = new Uint16Array(l.i); let p = decode(b, 0, n, 3, 2, pos); p = decode(b, p, n, 3, 1, c8);
  for (let i = 0; i < n * 3; i++) { const k = i % 3; pos[i] = l.box[k] + (pos[i] / 4095) * (l.box[k + 3] - l.box[k]); col[i] = THREE.DataUtils.toHalfFloat((c8[i] / 255) ** 2 * 2); }
  let next = 0; for (let i = 0; i < l.i; i++) { const j = next - (b[p + i] | b[p + l.i + i] << 8); ix[i] = j; if (j === next) next++; }
  g.dispose(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float16BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
}
/** Every number is stored as the difference with the one before it, low bytes apart from high ones: a third of the download. */
export function encode(src: ArrayLike<number>, comps: number, bytes: 1 | 2 | 3, out: Uint8Array, p: number) {
  const n = src.length / comps; for (let c = 0; c < comps; c++) { let was = 0; for (let i = 0; i < n; i++) { const v = src[i * comps + c], d = v - was; was = v; for (let b = 0; b < bytes; b++) out[p + (c + b * comps) * n + i] = (d >> (8 * b)) & 255; } } return p + n * comps * bytes;
}
function decode(b: Uint8Array, p: number, n: number, comps: number, bytes: 1 | 2 | 3, out: { [i: number]: number }, stride = comps, from = 0, step = 1) {
  const mask = bytes === 1 ? 255 : bytes === 2 ? 65535 : 16777215; for (let c = 0; c < comps; c++) { let v = 0; const lo = p + c * n, mid = lo + comps * n, hi = mid + comps * n, at = c; for (let i = 0; i < n; i++) { v = (v + b[lo + i] + (bytes > 1 ? b[mid + i] << 8 : 0) + (bytes > 2 ? b[hi + i] << 16 : 0)) & mask; out[i * stride + at] = from + v * step; } } return p + n * comps * bytes;
}
/** One mesh, one level of detail: from the file to what the GPU gets. */
export function fill(g: THREE.BufferGeometry, e: Pick<MeshInfo, 'box'>, l: MeshInfo['levels'][number], b: Uint8Array, p: number, before?: Raw, keep?: (r: Raw) => void) {
  const n = l.v, m = stored(l), ix = n > 65535 ? new Uint32Array(l.i) : new Uint16Array(l.i); let pos = new Float32Array(m * 3), nor = new Int8Array(m * 4), col = new Uint16Array(m * 4), uv = new Float32Array(m * 2);
  p = decode(b, p, m, 3, 2, pos); for (let k = 0; k < 3; k++) { const s = (e.box[k + 3] - e.box[k]) / 65535; for (let i = k; i < m * 3; i += 3) pos[i] = e.box[k] + pos[i] * s; }
  p = decode(b, p, m, 3, 1, nor, 4);
  if (l.pal) { const c = new Uint16Array(l.pal * 3), w = new Uint16Array(m); p = decode(b, p, l.pal, 3, 2, c); p = decode(b, p, m, 1, 2, w); for (let i = 0; i < m; i++) for (let k = 0; k < 3; k++) col[i * 4 + k] = c[w[i] * 3 + k]; } else p = decode(b, p, m, 3, 2, col, 4);
  p = decode(b, p, m, 2, 3, uv); for (let i = 0; i < m * 2; i += 2) { uv[i] = l.uv[0] + uv[i] * l.uv[2]; uv[i + 1] = l.uv[1] + uv[i + 1] * l.uv[2]; }
  if (l.same) { // put its own vertices and those of the level before it in order
    if (!before) throw new Error('room file: the level before this one is missing'); const whole = <T extends Float32Array | Int8Array | Uint16Array>(own: T, old: T, out: T, k: number): T => { let at = 0, o = 0; for (const [to, from, c] of [...l.same!, [n, 0, 0]]) { out.set(own.subarray(o * k, (o + to - at) * k), at * k); o += to - at; out.set(old.subarray(from * k, (from + c) * k), to * k); at = to + c; } return out; };
    pos = whole(pos, before.pos, new Float32Array(n * 3), 3); nor = whole(nor, before.nor, new Int8Array(n * 4), 4); col = whole(col, before.col, new Uint16Array(n * 4), 4); uv = whole(uv, before.uv, new Float32Array(n * 2), 2);
  }
  keep?.({ pos, nor, col, uv });
  // vertices are numbered in the order they are first used: an index is stored as its distance to the next new one
  let next = 0; const q = l.i; for (let i = 0; i < q; i++) { const j = next - (b[p + i] | b[p + q + i] << 8 | b[p + 2 * q + i] << 16); ix[i] = j; if (j === next) next++; }
  const packed = (a: Int8Array | Uint16Array, half: boolean) => { const x = Object.assign(new THREE.InterleavedBuffer(a as never, 4), half ? { isFloat16BufferAttribute: true } : {}); x.onUpload(drop as never); return new THREE.InterleavedBufferAttribute(x, 3, 0, !half); };
  const plain = (a: Float32Array | Uint16Array | Uint32Array, k: number) => { const x = new THREE.BufferAttribute(a, k); x.onUpload(drop); return x; };
  // the empty mesh only knew its box; the real outline is tighter, so the camera skips it as often as it does in the ordinary game
  if (g.boundingSphere) { const c = g.boundingSphere.center; let r = 0; for (let i = 0; i < n * 3; i += 3) r = Math.max(r, (pos[i] - c.x) ** 2 + (pos[i + 1] - c.y) ** 2 + (pos[i + 2] - c.z) ** 2); g.boundingSphere = new THREE.Sphere(c.clone(), Math.sqrt(r) + 0.001); }
  g.dispose(); g.setAttribute('position', plain(pos, 3)); g.setAttribute('uv', plain(uv, 2)); g.setAttribute('normal', packed(nor, false)); g.setAttribute('color', packed(col, true)); g.setIndex(plain(ix, 1)); arrange(g);
  return n * (12 + 8 + 4 + 8) + ix.byteLength;
}

export class RoomFiles {
  private now = 0; private from: { x: number; z: number } | null = null; private v = { x: 0, z: 0 };
  private upload: { m: THREE.Mesh; g: THREE.BufferGeometry; r: Room }[] = []; private warm: { m: THREE.Mesh; g: THREE.BufferGeometry; on: boolean; at: [number, number] } | null = null;
  readonly limits = ROOMS;
  /** What happened, for the measurements and the tests. */
  readonly log: { t: number; room: string; what: string; ms?: number }[] = [];
  constructor(private w: World, private g: GameApi, readonly rooms: Room[]) {
    w.scene.userData.roomFiles = this; w.onUpdate((dt) => this.update(dt)); w.ready = () => this.ready();
    onFrame(w, () => this.hand(), true); const prev = w.scene.onAfterRender; const self = this;
    w.scene.onAfterRender = function (...a) { self.put(); prev.apply(this, a); };
    const gone = w.dispose.bind(w), canvas = (g as unknown as { renderer?: THREE.WebGLRenderer }).renderer?.domElement, again = () => { for (const r of rooms) if (r.state !== 'away') this.free(r, 'context'); }; // the arrays are gone: read the files again
    canvas?.addEventListener('webglcontextrestored', again); w.dispose = () => { canvas?.removeEventListener('webglcontextrestored', again); for (const r of rooms) { r.stop = null; r.state = 'away'; r.todo = []; } gone(); /* what is still on its way comes in for nothing: the browser keeps it */ };
  }
  get bytes() { return this.rooms.reduce((n, r) => n + r.bytes, 0); }
  private note(r: Room, what: string, ms?: number) { this.log.push({ t: performance.now(), room: r.src.info.chunk, what, ms }); if (this.log.length > 400) this.log.shift(); }
  /** Distance from a point in the plan to the room; another floor counts three times, because stairs take time. */
  private away(r: Room, x: number, z: number, y: number) { const b = r.box, dy = Math.max(b.min.y - y - 2, 0, y - b.max.y) * 3, dx = Math.max(b.min.x - x, 0, x - b.max.x), dz = Math.max(-b.max.z - z, 0, z + b.min.z); return Math.hypot(dx, dz) + dy; }
  private look(dt: number) {
    const p = this.g.playerXZ() as { x: number; z: number; y?: number }, y = p.y ?? 0; if (this.from && dt > 0) { const k = Math.min(1, dt * 4), vx = (p.x - this.from.x) / dt, vz = (p.z - this.from.z) / dt, jump = Math.hypot(vx, vz) > 12; this.v.x += ((jump ? 0 : vx) - this.v.x) * k; this.v.z += ((jump ? 0 : vz) - this.v.z) * k; }
    this.from = { x: p.x, z: p.z };
    for (const r of this.rooms) r.d = Math.min(this.away(r, p.x, p.z, y), this.away(r, p.x + this.v.x * ROOMS.ahead, p.z + this.v.z * ROOMS.ahead, y));
  }
  private update(dt: number) {
    this.now += dt; this.look(dt); const t = performance.now();
    // the sketches first: a few tens of KB each, one at a time, the nearest room first; kept for good
    if (!this.rooms.some((r) => r.sketched === 'coming')) { const s = this.rooms.filter((r) => r.sketch && r.sketched === 'no' && t >= r.again).sort((a, b) => +b.seen - +a.seen || a.d - b.d)[0]; if (s) void this.draft(s); }
    const want = this.rooms.filter((r) => r.state === 'away' && (r.d < ROOMS.near || r.seen) && t >= r.next).sort((a, b) => +b.seen - +a.seen || a.d - b.d);
    if (want.length && this.rooms.filter((r) => r.state === 'coming').length < 2) void this.fetch(want[0]);
    // unpack one mesh a frame, the room in view first
    const busy = this.rooms.filter((r) => r.state === 'filling').sort((a, b) => +b.seen - +a.seen || a.d - b.d)[0]; if (busy) this.step(busy);
    for (const r of this.rooms) {
      if (r.seen || r.d < ROOMS.far) r.used = this.now;
      r.show();
      if (r.state === 'here' && r.d > ROOMS.far && this.now - r.used > ROOMS.linger) this.free(r, 'far');
    }
    if (this.bytes > ROOMS.budgetMB * 1e6) { const r = this.rooms.filter((q) => q.state === 'here' && !q.seen).sort((a, b) => a.used - b.used || b.d - a.d)[0]; if (r) this.free(r, 'budget'); }
  }
  private async fetch(r: Room) {
    r.state = 'coming'; const stop = (r.stop = new AbortController()), t = performance.now(), alive = () => { quiet = 0; }; let quiet = 0;
    // Counted in seconds that the page really ran: a page that stood still (phone in the pocket) has not waited in vain.
    const clock = setInterval(() => { if ((quiet += 1000) >= ROOMS.timeout) stop.abort(); }, 1000); this.note(r, 'fetch');
    try {
      const [res] = await Promise.all([fetch(r.src.url, { signal: stop.signal }), r.src.also?.()]); if (!res.ok) throw new Error(String(res.status));
      const b = new Uint8Array(await new Response(res.body!.pipeThrough(new TransformStream({ transform(c, to) { alive(); to.enqueue(c); } })).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); if (b.byteLength !== r.src.info.bytes) throw new Error('length');
      if (r.stop !== stop || (r.state as State) !== 'coming') return;
      this.note(r, 'fetched', performance.now() - t); r.tries = 0; r.state = 'filling'; let p = 0;
      r.src.info.meshes.forEach((e, i) => { let was: Raw | undefined; e.levels.forEach((l, k) => { const at = p, next = !!e.levels[k + 1]?.same; p += levelBytes(l); r.todo.push(() => { const m = r.meshes[i], g = (m.userData.levels as THREE.BufferGeometry[])[k]; r.bytes += fill(g, e, l, b, at, was, (x) => { was = next ? x : undefined; }); this.upload.push({ m, g, r }); }); }); });
    } catch (e) {
      if (r.stop !== stop || r.state !== 'coming') return;
      // the room stays as blocks; try again after 1, 2, 4 … 30 seconds while somebody is near
      r.state = 'away'; r.next = performance.now() + Math.min(30, 2 ** r.tries++) * 1000; this.note(r, `failed ${e instanceof Error ? e.message : e}`, performance.now() - t);
    } finally { clearInterval(clock); }
  }
  private async draft(r: Room) {
    r.sketched = 'coming'; const t = performance.now();
    try {
      const res = await fetch(r.src.lite!, { signal: AbortSignal.timeout(ROOMS.timeout) }); if (!res.ok) throw new Error(String(res.status)); const b = new Uint8Array(await new Response(res.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), l = r.src.info.lite!; if (b.length !== liteBytes(l)) throw new Error('length');
      fillSketch(r.sketch!.geometry, l, b); r.sketched = 'yes'; r.show(); this.note(r, 'sketch', performance.now() - t);
    } catch { r.sketched = 'no'; r.again = performance.now() + 5000; }
  }
  private step(r: Room) { const t = performance.now(), f = r.todo.shift(); f?.(); if (f) this.note(r, 'mesh', performance.now() - t); if (!r.todo.length) { r.state = 'here'; this.note(r, 'here'); } }
  private free(r: Room, why: string) {
    r.stop = null; r.todo = []; r.bytes = 0; r.state = 'away'; r.next = 0; this.upload = this.upload.filter((u) => u.r !== r);
    for (const m of r.meshes) for (const g of m.userData.levels as THREE.BufferGeometry[]) hollow(g); this.note(r, `free ${why}`);
  }
  /** Just before a frame: one finished mesh goes to the GPU without being drawn, so that no doorway has to wait for all of them. */
  private hand() {
    const u = this.upload.shift(); if (!u) return; const { m, g } = u; if (m.visible && m.geometry === g) return; // drawn in this frame anyway
    const at: [number, number] = [g.drawRange.start, g.drawRange.count]; this.warm = { m, g: m.geometry, on: m.visible, at }; if (m.visible) { this.warm = null; return; }
    m.geometry = g; g.setDrawRange(0, 0); m.visible = true; m.frustumCulled = false;
  }
  private put() { const w = this.warm; if (!w) return; this.warm = null; w.m.geometry.setDrawRange(...w.at); w.m.geometry = w.g; w.m.visible = w.on; w.m.frustumCulled = true; }
  /** A game that starts in or in sight of such a room waits for it behind the loading screen, but never longer than 6 seconds. */
  async ready() {
    const p = this.g.playerXZ(), eye = new THREE.Vector3(p.x, (p as { y?: number }).y ?? 0, -p.z); eye.y += 1.65; this.w.updateCulling(eye); this.look(0);
    const need = this.rooms.filter((r) => r.d < 0.5 || r.seen), end = performance.now() + 6000; if (!need.length) return;
    while (need.some((r) => r.state !== 'here') && performance.now() < end) {
      await Promise.race([Promise.all(need.filter((r) => r.state === 'away' && performance.now() >= r.next).map((r) => this.fetch(r))), new Promise((f) => setTimeout(f, Math.max(0, end - performance.now())))]);
      for (const r of need) while (r.state === 'filling') this.step(r);
      if (need.some((r) => r.state !== 'here')) await new Promise((f) => setTimeout(f, 100));
    }
    for (const r of need) r.show();
  }
}

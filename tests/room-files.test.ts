// VIS-02J: rooms from a file (world/roomFiles.ts). Off in the ordinary game; what play depends on never waits for a file.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as THREE from 'three';
import { LATER } from '../src/core/study';
import { Batcher, getKit } from '../src/world/kit';
import { encode, fill, fillSketch, levelBytes, liteBytes, roomsLater, ROOMS, RoomFiles, type MeshInfo, type RoomInfo, type RoomSource } from '../src/world/roomFiles';
import { record, sketch } from '../src/studio/roomBake';
// @ts-expect-error plain script
import { sourceHash } from '../scripts/assets/room-sources.mjs';

const x = new Proxy({}, { get: (_t, k) => k === 'createImageData' || k === 'getImageData' ? (w: number, h: number) => ({ data: new Uint8ClampedArray((w || 1) * (h || 1) * 4), width: w, height: h }) : k === 'measureText' ? () => ({ width: 1 }) : /Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : () => undefined, set: () => true });
vi.stubGlobal('document', { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => x }) });
vi.stubGlobal('OffscreenCanvas', class { getContext() { return x; } });
vi.stubGlobal('Path2D', class { moveTo() {} lineTo() {} rect() {} arc() {} closePath() {} });

const index = JSON.parse(readFileSync(new URL('../src/studio/rooms/index.json', import.meta.url).pathname, 'utf8')) as { src: string; sets: Record<string, Record<string, string>>; rooms: Record<string, RoomInfo> };
describe('VIS-02J: the shipped room files', () => {
  it('are made from the generators as they are now', () => { expect(index.src, 'run scripts/assets/rooms.mjs').toBe(sourceHash()); });
  it('are complete, have the promised length and stay within the budget of a room', () => {
    for (const [set, rooms] of Object.entries(index.sets)) for (const id of Object.values(rooms)) {
      const f = new URL(`../src/studio/rooms/${id}.room`, import.meta.url), info = index.rooms[id], gz = readFileSync(f.pathname); expect(gz.length, `${set} ${id}`).toBeLessThan(1.5e6);
      expect(gunzipSync(gz).length).toBe(info.bytes); expect(info.meshes.reduce((n, m) => n + m.levels.reduce((k, l) => k + levelBytes(l), 0), 0)).toBe(info.bytes);
    }
  });
});

const web = globalThis.fetch;
const M = () => getKit().M, at = (px: number, z = -5) => new THREE.Matrix4().makeRotationY(px).setPosition(px, 1, z);
/** A house of two chunks; the room is built in two visits, with parts of the shell in between. */
function house() {
  const b = new Batcher(), s = new THREE.Scene(), geo = new THREE.CylinderGeometry(0.4, 0.3, 1.1, 9), box = new THREE.BoxGeometry(1, 0.7, 0.5);
  for (let i = 0; i < 3; i++) b.add(M().wood, geo, at(i), '#8a5a34', 'room'); b.add(M().paint, box, at(9), '#ffffff', 'shell'); b.add(M().paint, geo, at(4), '#3355aa', 'room'); b.add(M().paint, box, at(12), '#dddddd', 'shell');
  b.build(s); return s;
}
const mesh = (s: THREE.Scene, chunk: string, m: THREE.Material) => s.children.find((o) => o.userData.chunk === chunk && (o as THREE.Mesh).material === m) as THREE.Mesh;
async function baked() { const r = record(['room']), s = house(); return { s, room: r.finish({ closed: [], sills: [] } as never)[0] }; }
const world = (s: THREE.Scene) => { const up: ((dt: number) => void)[] = []; return { scene: s, up, ready: null as null | (() => Promise<void>), onUpdate: (f: (dt: number) => void) => { up.push(f); }, dispose() {}, updateCulling() {} }; };

describe('VIS-03D: the sketch of a room', () => {
  it('ships with every room file, small enough to come first', () => {
    for (const id of Object.values(index.sets).flatMap((r) => Object.values(r))) { const f = readFileSync(new URL(`../src/studio/rooms/${id}.lite`, import.meta.url).pathname), l = index.rooms[id].lite!; expect(f.length, id).toBeLessThan(90e3); expect(l.i / 3).toBeLessThanOrEqual(9000); expect(gunzipSync(f).length).toBe(liteBytes(l)); }
  });
  it('keeps the shape and colour of what it stands for', () => {
    const g = new THREE.SphereGeometry(1, 60, 40).toNonIndexed(), P = g.attributes.position.array, C = new Float32Array(P.length).fill(0.5), box = new THREE.Box3().setFromArray(P as never), s = sketch([{ P, C, U: g.attributes.uv.array, pic: () => [1, 0.5, 0.2] }], box, 600), o = new THREE.BufferGeometry(); fillSketch(o, s.info, s.body);
    expect(o.index!.count / 3).toBeLessThanOrEqual(600); expect(o.index!.count / 3).toBeGreaterThan(100); const a = o.attributes;
    for (let i = 0; i < a.position.count; i++) { expect(Math.hypot(a.position.getX(i), a.position.getY(i), a.position.getZ(i))).toBeCloseTo(1, 0); expect(a.color.getX(i)).toBeCloseTo(0.5, 1); expect(a.color.getZ(i)).toBeCloseTo(0.1, 1); }
  });
  it('covers the floor without gaps, in the colour that lies on top', () => {
    const P: number[] = [], C: number[] = [], U: number[] = [], strip = (x0: number, x1: number, y: number, c: number) => { for (const [x, z] of [[x0, 0], [x0, 2], [x1, 2], [x0, 0], [x1, 2], [x1, 0]]) { P.push(x, y, z); C.push(c, c, c); U.push(0, 0); } };
    for (let i = 0; i < 20; i++) strip(i * 0.1, i * 0.1 + 0.095, 0, 0.2); strip(0, 2, 0.012, 0.8); const s = sketch([{ P, C, U, pic: () => [1, 1, 1] }], new THREE.Box3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(2, 1, 2))), o = new THREE.BufferGeometry(); fillSketch(o, s.info, s.body);
    expect(o.index!.count / 3).toBe(50); for (let i = 0; i < o.attributes.color.count; i++) expect(o.attributes.color.getX(i)).toBeCloseTo(0.8, 1);
  });
  it('replaces the blocks as soon as it is there, and makes way for the room', async () => {
    const { room } = await baked(); roomsLater([{ info: room.info, url: 'x', lite: 'y' }]); const start = LATER.start!, t = house(), w = world(t); let open = false;
    vi.stubGlobal('fetch', async (u: string) => { if (u === 'x' && !open) throw new Error('offline'); return new Response(new Blob([(u === 'y' ? room.lite : room.body) as BlobPart]).stream().pipeThrough(new CompressionStream('gzip'))); });
    start(w as never, { playerXZ: () => ({ x: 2, z: 5 }) } as never); const r = (t.userData.roomFiles as RoomFiles).rooms[0], run = async (n: number) => { for (let i = 0; i < n; i++) { w.up.forEach((f) => f(0.03)); await new Promise((f) => setTimeout(f, 5)); } };
    expect(r.standIn).toBe('blocks'); await run(30); expect(r.standIn).toBe('sketch'); expect(r.blocks.count).toBe(0); expect(r.sketch!.layers.isEnabled(0)).toBe(true); expect(r.sketch!.geometry.index!.count).toBeGreaterThan(0);
    open = true; r.next = 0; await run(40); expect(r.state).toBe('here'); expect(r.standIn).toBe('none'); expect(r.sketch!.layers.isEnabled(0)).toBe(false);
  });
});

describe('VIS-02J: a room from a file', () => {
  beforeEach(() => { roomsLater([]); });
  afterEach(() => { roomsLater([]); globalThis.fetch = web; });
  it('is off by default: the batcher makes everything itself', () => { expect(LATER).toMatchObject({ skip: null, place: null, start: null, part: null, built: null, idle: false }); expect(LATER.dry('mLiv')).toBe(false); });

  it('numbers survive the packing', () => {
    const v = [5, 65535, 0, 70, 3, 40000], u = new Uint8Array(12); encode(v, 2, 2, u, 0); expect(u.length).toBe(12);
    const e: Pick<MeshInfo, 'box'> = { box: [0, 0, 0, 65535, 65535, 65535] }, l = { v: 3, i: 3, uv: [0, 0, 1] as [number, number, number] }, b = new Uint8Array(levelBytes(l)); encode([1, 2, 3, 65535, 0, 9, 4, 5, 6], 3, 2, b, 0); const g = new THREE.BufferGeometry(); fill(g, e, l, b, 0);
    expect(Array.from(g.attributes.position.array)).toEqual([1, 2, 3, 65535, 0, 9, 4, 5, 6]); expect(Array.from(g.index!.array)).toEqual([0, 1, 2]);
  });

  it('a coarser level that borrows from the finer one, and colours by number, come back the same', () => {
    const near = new THREE.TorusKnotGeometry(1, 0.3, 90, 12).toNonIndexed(), n = near.attributes.position.count, tint = new Float32Array(n * 3).map((_, i) => 0.1 + 0.05 * (Math.floor(i / 3 / 40) % 9)); near.setAttribute('color', new THREE.BufferAttribute(tint, 3));
    const other = new THREE.BoxGeometry(0.4, 0.4, 0.4).toNonIndexed(); other.setAttribute('color', new THREE.BufferAttribute(new Float32Array(other.attributes.position.count * 3).fill(0.7), 3)); const part = (g: THREE.BufferGeometry, a: number, b: number) => { const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'uv']) { const q = g.attributes[k]; o.setAttribute(k, new THREE.BufferAttribute((q.array as Float32Array).slice(a * q.itemSize, b * q.itemSize), q.itemSize)); } return o; };
    const join = (l: THREE.BufferGeometry[]) => { const o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'uv']) { const q = l.map((g) => Array.from(g.attributes[k].array)).flat(); o.setAttribute(k, new THREE.BufferAttribute(new Float32Array(q), l[0].attributes[k].itemSize)); } return o; }, a = Math.floor(n / 9) * 3, far = join([part(near, 0, a), other, part(near, a * 2, n)]);
    const read = (share: boolean) => { const r = record(['room'], share), m = new THREE.Mesh(near, M().wood); Object.assign(m.userData, { chunk: 'room', detail: { levels: [near, far], from: [3] } }); LATER.built!(m as never); const { info, body } = r.finish({ closed: [], sills: [] } as never)[0], e = info.meshes[0]; let p = 0, was: never | undefined; expect(body.length).toBe(e.levels.reduce((k, l) => k + levelBytes(l), 0));
      return { e, size: body.length, g: e.levels.map((l) => { const g = new THREE.BufferGeometry(); fill(g, e, l, body, p, was, (x) => { was = x as never; }); p += levelBytes(l); return g; }) }; };
    const A = read(false), B = read(true); expect(A.e.levels[1].same).toBeUndefined(); expect(B.e.levels[1].same!.length).toBeGreaterThan(1); expect(B.e.levels[0].pal).toBeGreaterThan(8); expect(B.size).toBeLessThan(A.size * 0.75);
    for (const k of [0, 1]) for (const c of ['position', 'normal', 'color', 'uv']) { const x = A.g[k].attributes[c], y = B.g[k].attributes[c]; expect(y.count).toBe(x.count); for (let i = 0; i < x.count; i++) for (const f of ['getX', 'getY'] as const) if (Math.abs(x[f](i) - y[f](i)) > 1.1e-4) throw new Error(`level ${k} ${c} ${i}`); expect(Array.from(B.g[k].index!.array)).toEqual(Array.from(A.g[k].index!.array)); }
  });

  it('brings back the very triangles the batcher would have made, and leaves the rest of the house as it was', async () => {
    const { s, room } = await baked(), src: RoomSource = { info: room.info, url: 'x' }; roomsLater([src]); let files!: RoomFiles; const start = LATER.start!, t = house(), w = world(t);
    start(w as never, { playerXZ: () => ({ x: 2, z: 5 }) } as never); files = t.userData.roomFiles as RoomFiles; expect(files.rooms).toHaveLength(1);
    // the shell keeps its own brightness steps: the batcher's seed is what it would have been
    expect(Array.from(mesh(t, 'shell', M().paint).geometry.attributes.color.array)).toEqual(Array.from(mesh(s, 'shell', M().paint).geometry.attributes.color.array));
    expect(mesh(t, 'room', M().wood).geometry.attributes.position.count).toBe(0);
    vi.stubGlobal('fetch', async () => new Response(new Blob([room.body as BlobPart]).stream().pipeThrough(new CompressionStream('gzip'))));
    for (let i = 0; i < 60 && files.rooms[0].state !== 'here'; i++) { w.up.forEach((f) => f(0.03)); await new Promise((f) => setTimeout(f, 5)); } expect(files.rooms[0].state).toBe('here');
    for (const m of [M().wood, M().paint]) { const a = mesh(s, 'room', m).geometry.attributes, g = mesh(t, 'room', m).geometry; expect(g.index!.count).toBe(a.position.count);
      for (let i = 0; i < a.position.count; i++) { const j = g.index!.getX(i); for (const [k, e] of [['position', 2e-4], ['normal', 0.005], ['uv', 1e-4]] as const) { expect(Math.abs(g.attributes[k].getX(j) - a[k].getX(i))).toBeLessThan(e); expect(Math.abs(g.attributes[k].getY(j) - a[k].getY(i))).toBeLessThan(e); } } }
    expect(files.rooms[0].blocks.count).toBe(0);
  });

  it('tries again after a failed request, shows blocks meanwhile and frees the room far away', async () => {
    const { room } = await baked(); roomsLater([{ info: room.info, url: 'x' }]); const start = LATER.start!, t = house(), w = world(t), p = { x: 2, z: 5 }; start(w as never, { playerXZ: () => p } as never); const files = t.userData.roomFiles as RoomFiles, r = files.rooms[0];
    let asked = 0; vi.stubGlobal('fetch', async () => { if (++asked === 1) throw new Error('offline'); return new Response(new Blob([room.body as BlobPart]).stream().pipeThrough(new CompressionStream('gzip'))); });
    const run = async (n: number) => { for (let i = 0; i < n; i++) { w.up.forEach((f) => f(0.03)); await new Promise((f) => setTimeout(f, 4)); } };
    await run(10); expect(r.state).toBe('away'); expect(r.blocks.count).toBeGreaterThan(0); expect(asked).toBe(1); // no hammering
    r.next = 0; await run(40); expect(r.state).toBe('here'); expect(files.bytes).toBeGreaterThan(0);
    r.meshes.forEach((m) => { m.visible = false; }); ROOMS.linger = 0.5; p.z = 5 + ROOMS.far - 10; await run(5); expect(r.state).toBe('here'); // between near and far: kept
    p.z = 5 + ROOMS.far + 20; await run(60); expect(r.state).toBe('away'); expect(files.bytes).toBe(0); expect(r.meshes[0].geometry.attributes.position.count).toBe(0);
  });
});

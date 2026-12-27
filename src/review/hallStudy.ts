// VIS-05, preliminary study: three spatial directions for the hall, drawn over the finished world of the review build only.
// Nothing here is a design to ship: simple shapes in the house's own materials, no colliders, no file, not part of the game's bundle.
// What is in the way is cut out of the merged meshes; `hallStudy(world scene, null)` cannot undo that: apply a version again for that.
import * as THREE from 'three';
import { balustrade, type Ctx, segBox } from '../world/arch';
import { artMats } from '../world/artkit';
import { wainscot } from '../world/d3a';
import { plant } from '../world/furniture';
import { HALL_DADO, OAK, STAIR, nosing } from '../world/hallJoinery';
import { Batcher, boxMM, getKit, planMatrix } from '../world/kit';
import { CEIL, GF, UCEIL, UF } from '../world/layout';
import { lampParts, sideboardParts } from '../studio/families';

export type Direction = 'I' | 'II' | 'III' | 'V'; // V: what VIS-05 proposes, II with the floor and the posts of I
type Box = [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];
const M = () => artMats(), K = () => getKit().M;
const PINE = '#5f7265'; // the guide's dennengroen (#4c5c51), a shade lighter: the hall's light is dimmer than the living room's
const inside = (b: Box, x: number, y: number, z: number) => x > b[0] && x < b[1] && y > b[2] && y < b[3] && z > b[4] && z < b[5];
export const each = (scene: THREE.Object3D, box: Box, f: (m: THREE.Mesh, tri: number, at: [number, number, number]) => boolean) => {
  scene.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh || (o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.BatchedMesh).isBatchedMesh || !m.visible && !m.userData.chunk) return;
    const P = m.geometry.attributes.position as THREE.BufferAttribute | undefined; if (!P?.array) return; m.updateWorldMatrix(true, false);
    const bb = new THREE.Box3().setFromBufferAttribute(P).applyMatrix4(m.matrixWorld), B = new THREE.Box3(new THREE.Vector3(box[0], box[2], -box[5]), new THREE.Vector3(box[1], box[3], -box[4])); if (!bb.intersectsBox(B)) return;
    const ix = m.geometry.index, n = (ix ? ix.count : P.count) / 3, keep: number[] = [], v = new THREE.Vector3(), c = new THREE.Vector3(); let cut = 0;
    for (let t = 0; t < n; t++) { c.set(0, 0, 0); const q = [0, 1, 2].map((k) => (ix ? ix.getX(t * 3 + k) : t * 3 + k)); for (const i of q) c.add(v.fromBufferAttribute(P, i)); c.divideScalar(3).applyMatrix4(m.matrixWorld);
      if (inside(box, c.x, c.y, -c.z) && f(m, t, [c.x, c.y, -c.z])) cut++; else keep.push(...q); }
    if (cut) { m.geometry = m.geometry.clone(); m.geometry.setIndex(keep); m.geometry.setDrawRange(0, Infinity); if (!keep.length) m.visible = false; (m.userData.detail as { levels: THREE.BufferGeometry[] } | undefined)?.levels.fill(m.geometry); /* or the simpler shape for a distance brings the old one back */ }
  });
};
/** Oak and stained wood by its colour: the study materials put other instances in place of the house's own. */
const brown = (m: THREE.Mesh, t: number) => { const c = m.geometry.attributes.color as THREE.BufferAttribute | undefined, ix = m.geometry.index; if (!c) return false; const i = ix ? ix.getX(t * 3) : t * 3; return c.getX(i) > c.getZ(i) * 1.7 && c.getX(i) < 0.4; };
export const same = (a: THREE.Material | THREE.Material[], ...b: THREE.Material[]) => b.includes([a].flat()[0]);
/** Other colour for the brown wood in this box. */
const tint = (scene: THREE.Object3D, box: Box, color: string, only: (x: number, y: number, z: number) => boolean = () => true) => {
  const c = new THREE.Color(color), todo: [THREE.Mesh, number[]][] = [];
  each(scene, box, (m, t, p) => { if (brown(m, t) && only(...p)) { let e = todo.find((x) => x[0] === m); if (!e) todo.push((e = [m, []])); e[1].push(t); } return false; });
  for (const [m, list] of todo) { const g = m.geometry = m.geometry.clone(), ix = g.index, C = new THREE.BufferAttribute(Float32Array.from({ length: g.attributes.position.count * 3 }, (_, i) => (g.attributes.color as THREE.BufferAttribute).getComponent(Math.floor(i / 3), i % 3)), 3); for (const t of list) for (let k = 0; k < 3; k++) C.setXYZ(ix ? ix.getX(t * 3 + k) : t * 3 + k, c.r, c.g, c.b); g.setAttribute('color', C); }
};

const cutStairOf = (scene: THREE.Object3D, notPlaster: (m: THREE.Mesh) => boolean) => { each(scene, [92.85, 94.8, GF + 0.002, UF + 1.5, 86.2, 95.45], (m, _t, [x, y, z]) => notPlaster(m) && !(x > 94.4 && y > 1.85 && z < 88.6) /* the wall lamp beside it stays whole */); each(scene, [94.8, 94.95, GF, UF + 0.6, 86.3, 95.5], (m, _t, [, y, z]) => notPlaster(m) && Math.abs(y - nosing(z)) < 0.42 && !(y > CEIL - 0.18 && y < UF + 0.08 && z < 94.4)); };
/** VIS-05A: the old stair and the balustrade along the edge of the upper landing, for a study that makes both anew. */
export const cutOldStair = (scene: THREE.Object3D) => { const own = (m: THREE.Mesh) => !same(m.material, K().plaster); cutStairOf(scene, own); each(scene, [86.7, 93.2, UF + 0.005, UF + 1.4, 95.3, 95.7], own); each(scene, [92.9, 93.2, GF + 0.004, GF + 0.86, 95.4, 95.56], own); };

export function hallStudy(scene: THREE.Object3D, dir: Direction) {
  const b = new Batcher(), c = { b, k: getKit(), chunk: 'study', col: { addBox() {}, addRamp() {}, addFloor() {}, addCircle() {} } } as unknown as Ctx, group = new THREE.Group(); group.name = 'hallStudy';
  const o = { chunk: 'study', shadow: false, jitter: 0.03, uv: 1.1 }, B = (mat: THREE.Material, col: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => boxMM(b, mat, col, Math.min(x0, x1), Math.max(x0, x1), y0, y1, Math.min(z0, z1), Math.max(z0, z1), o);
  const dark = (h: string, k: number) => `#${new THREE.Color(h).multiplyScalar(k).getHexString()}`, wood = M().timber, notPlaster = (m: THREE.Mesh) => !same(m.material, K().plaster);
  const pieces = (P: { mat: THREE.Material; color: THREE.ColorRepresentation; g: THREE.BufferGeometry }[], x: number, y: number, z: number, yaw: number) => { for (const p of P) b.add(p.mat, p.g, planMatrix(x, y, z, yaw), p.color, 'study', false, 0); };
  /** Framed panelling on a wall x = f, room towards dir, from y0 to y1; `lim(z)` cuts it off under a slope. */
  const panels = (mat: THREE.Material, col: string, f: number, side: 1 | -1, z0: number, z1: number, y0: number, y1: number, step: number, lim: (z: number) => number = () => y1, rails: number[] = []) => {
    const X = (d: number): [number, number] => [f, f + side * d], n = Math.max(1, Math.round((z1 - z0) / step)), w = (z1 - z0) / n;
    const sh = new THREE.Shape([new THREE.Vector2(z0, y0), new THREE.Vector2(z1, y0), ...Array.from({ length: 13 }, (_, i) => { const z = z1 + (z0 - z1) * i / 12; return new THREE.Vector2(z, Math.max(y0, Math.min(y1, lim(z)))); })]), g = new THREE.ShapeGeometry(sh), P = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < P.count; i++) P.setXYZ(i, f + side * 0.008, P.getY(i), -P.getX(i)); if (side < 0) g.setIndex([...g.index!.array].reverse()); g.computeVertexNormals(); { const N = g.attributes.normal as THREE.BufferAttribute; for (let i = 0; i < N.count; i++) N.setXYZ(i, side, 0, 0); g.setIndex([...g.index!.array, ...[...g.index!.array].reverse()]); }
    b.add(mat, g, new THREE.Matrix4(), dark(col, 0.84), 'study', false, 0);
    B(mat, dark(col, 0.7), ...X(0.03), y0, y0 + 0.16, z0, z1);
    for (let i = 0; i <= n; i++) { const z = z0 + i * w, a = Math.max(z0, z - 0.045), e = Math.min(z1, z + 0.045), top = Math.min(y1, lim(a), lim(e)); if (top > y0 + 0.2) B(mat, col, ...X(0.026), y0 + 0.16, top, a, e); }
    for (const y of [y0 + 0.2, ...rails, y1 - 0.05]) { const from = Array.from({ length: 41 }, (_, i) => z0 + (z1 - z0) * i / 40).filter((z) => lim(z) > y + 0.05); if (from.length > 1) B(mat, col, ...X(0.026), y - 0.045, y + 0.045, from[0], from.at(-1)!); }
  };
  /** Stone slabs of different length in rows, or a chequer turned against the walls. */
  const floor = (kind: 'rows' | 'chequer', A: string[], line: string) => {
    B(M().paint, line, 85.02, 95, GF - 0.03, GF + 0.002, 84.02, 98);
    let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647, slab = (x0: number, x1: number, z0: number, z1: number, col: string) => b.add(M().paint, new THREE.BoxGeometry(x1 - x0 - 0.008, 0.02, z1 - z0 - 0.008), planMatrix((x0 + x1) / 2, GF - 0.005, (z0 + z1) / 2), col, 'study', false, 0.06);
    if (kind === 'rows') for (let z = 84, r = 0; z < 97.95; r++) { const h = [0.62, 0.5, 0.7][r % 3]; for (let x = 85; x < 94.98;) { const w = Math.min(95 - x, 0.55 + R() * 0.65); slab(x, 95 - x - w < 0.3 ? 95 : x + w, z, Math.min(98, z + h), A[Math.floor(R() * A.length)]); x = 95 - x - w < 0.3 ? 95 : x + w; } z += h; }
    else { const s = 0.56, d = s * Math.SQRT2, x0 = 85.62, x1 = 94.38, z0 = 84.62, z1 = 97.38; for (const [a, e, f, g] of [[85, 95, 84, 84.6], [85, 95, 97.4, 98], [85, 85.6, 84.6, 97.4], [94.4, 95, 84.6, 97.4]]) for (let x = a; x < e - 0.01; x += (e - a) / Math.max(1, Math.round((e - a) / 0.9))) for (let z = f; z < g - 0.01; z += (g - f) / Math.max(1, Math.round((g - f) / 0.9))) slab(x, x + (e - a) / Math.max(1, Math.round((e - a) / 0.9)), z, z + (g - f) / Math.max(1, Math.round((g - f) / 0.9)), A[2]);
      for (let i = -20; i < 40; i++) for (let j = -20; j < 40; j++) { const cx = 90 + (i - j) * d / 2, cz = 91 + (i + j - 20) * d / 2; if (cx < x0 - d || cx > x1 + d || cz < z0 - d || cz > z1 + d) continue; const q = [[0, -d / 2], [d / 2, 0], [0, d / 2], [-d / 2, 0]].map(([x, z]) => new THREE.Vector2(Math.min(x1, Math.max(x0, cx + x * 0.985)), Math.min(z1, Math.max(z0, cz + z * 0.985)))); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap((p) => [p.x, GF + 0.005, -p.y]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.flatMap((p) => [p.x * 0.6, p.y * 0.6]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); b.add(M().paint, g, new THREE.Matrix4(), A[(i + j + 80) % 2], 'study', false, 0.05); } }
  };
  const cutStair = () => cutStairOf(scene, notPlaster);
  /** The stair with treads of a real house: 18 risers of 17.8 cm, treads of 29 cm, the foot towards the front door. */
  const stair = (col: string, runner: [string, string, string] | null, going: number, x0: number, start: number) => {
    const n = 18, rise = (UF - GF) / n, z1 = STAIR.z1, z0 = z1 - (n - 1) * going, X1 = 94.92, line = (z: number) => GF + rise + (z - z0) / going * rise;
    for (let i = 0; i < n - 1; i++) { const y = GF + rise * (i + 1), a = z0 + i * going, wide = i < start ? (start - i) * 0.26 : 0;
      B(M().paint, '#d8cbb0', x0 - wide + 0.02, X1, GF, y - 0.045, a, i < start ? a + going * 1.4 : a + going); B(K().wood, col, x0 - wide - 0.02, X1, y - 0.045, y, a - 0.035, a + going);
      if (wide) for (const [r, y0, h, k, mat] of [[going * 0.72, GF, y - 0.045 - GF, '#d8cbb0', M().paint], [going * 0.72 + 0.03, y - 0.045, 0.045, col, K().wood]] as const) { const g = new THREE.CylinderGeometry(r, r, h, 20); b.add(mat, g, planMatrix(x0 - wide, y0 + h / 2, a + going * 0.68), k, 'study', false, 0); }
      if (runner) { const w0 = x0 + 0.3, w1 = X1 - 0.3; for (const [e0, e1, k] of [[w0, w1, runner[0]], [w0, w0 + 0.12, runner[1]], [w1 - 0.12, w1, runner[1]], [w0 + 0.14, w0 + 0.17, runner[2]], [w1 - 0.17, w1 - 0.14, runner[2]]] as const) { const p = k === runner[0] ? 0 : k === runner[1] ? 0.002 : 0.0025; B(M().upholstery, k, e0, e1, y, y + 0.012 + p, a - 0.045 - p, a + going); B(M().upholstery, k, e0, e1, y - rise, y, a - 0.012 - p, a); } } }
    B(K().wood, col, x0, X1, UF - 0.045, UF, z1 - 0.04, z1 + 0.04);
    // string, closed side under it, rail
    const lo = z0 + (start - 0.4) * going; segBox(c, K().wood, col, [x0 + 0.01, line(lo) - 0.13, lo], [x0 + 0.01, UF - 0.13, z1], 0.05, 0.36);
    balustrade(c, 'z', x0 + 0.02, lo, z1, line(lo) - 0.02, UF - 0.02, col, 0.95, 0.145);
    return { z0, line, lo };
  };
  const console_ = (x: number, z: number, yaw: number, w: number, col: string) => { pieces(sideboardParts({ w, d: 0.42, h: 0.86, e: 0.004, wood: col, bays: 2 }), x, GF, z, yaw); const L = lampParts('jar', '#3d5a72', 0.003, 1.1); pieces(L.body, x, GF + 0.86, z + 0.42, yaw); b.add(K().glow, L.shade, planMatrix(x, GF + 0.86, z + 0.42, yaw), '#ffdf9e', 'study', false, 0); };

  const noDado = () => {
    each(scene, [84.95, 95.05, GF - 0.01, GF + 0.84, 84.0, 98.0], (m, _t, [x, , z]) => !same(m.material, K().plaster, K().tile) && HALL_DADO.some((r) => (r.axis === 'z' ? Math.abs(x - r.f - r.dir * 0.022) < 0.028 && z > r.a0 && z < r.a1 : r.f > 84 && Math.abs(z - r.f - r.dir * 0.022) < 0.028 && x > r.a0 && x < r.a1)));
  };
  /** Painted joinery of dado height along the hall's walls. */
  const lowPanels = (col: string, which: (r: (typeof HALL_DADO)[number]) => boolean) => {
    const P = M().paint; for (const r of HALL_DADO) { if ((r.axis === 'z' ? r.a0 : r.f) < 84 || !which(r)) continue; const n = Math.max(1, Math.round((r.a1 - r.a0) / 0.74)), T = (a: number, e: number, d: number, y0: number, y1: number, k: string) => (r.axis === 'x' ? B(P, k, a, e, y0, y1, r.f, r.f + r.dir * d) : B(P, k, r.f, r.f + r.dir * d, y0, y1, a, e));
      T(r.a0, r.a1, 0.01, GF, GF + 0.8, dark(col, 0.86)); T(r.a0, r.a1, 0.03, GF, GF + 0.16, dark(col, 0.8)); T(r.a0, r.a1, 0.024, GF + 0.16, GF + 0.24, col); T(r.a0, r.a1, 0.024, GF + 0.7, GF + 0.78, col); T(r.a0, r.a1, 0.05, GF + 0.78, GF + 0.82, dark(col, 0.94)); for (let i = 0; i <= n; i++) { const c0 = r.a0 + (r.a1 - r.a0) * i / n; T(Math.max(r.a0, c0 - 0.045), Math.min(r.a1, c0 + 0.045), 0.024, GF + 0.24, GF + 0.7, col); } }
  };
  const oldDado = () => each(scene, [92.94, 93.0495, GF, GF + 0.84, 86.5, 95.5], (m) => !same(m.material, K().tile));
  const stone = () => floor('rows', ['#8f897c', '#857f73', '#9a9385', '#8b877d'], '#5b564b');
  const carried = () => { // the gallery stands on posts
    const ox = '#6f4c30', px = 86.72;
    for (const z of [86.55, 90.45, 94.35]) { B(wood, ox, px - 0.13, px + 0.13, GF, CEIL - 0.3, z - 0.13, z + 0.13); B(wood, dark(ox, 0.8), px - 0.17, px + 0.17, GF, GF + 0.2, z - 0.17, z + 0.17); for (const s of [-1, 1]) segBox(c, wood, ox, [px, CEIL - 1.0, z + s * 0.08], [px, CEIL - 0.34, z + s * 0.72], 0.12, 0.14); segBox(c, wood, ox, [px - 0.08, CEIL - 0.95, z], [px - 0.72, CEIL - 0.3, z], 0.12, 0.14); }
    B(wood, ox, px - 0.13, px + 0.13, CEIL - 0.3, CEIL - 0.02, 84.05, 95.6); for (let z = 85.25; z < 95.6; z += 1.3) B(wood, dark(ox, 0.92), 85.05, px, CEIL - 0.2, CEIL - 0.03, z - 0.08, z + 0.08);
    B(wood, ox, 86.8, 93, CEIL - 0.3, CEIL - 0.02, 95.42, 95.68);
  };
  if (dir === 'I') { // Het voorhuis: the gallery is carried, the floor is stone, the space under the stair is used
    stone();
    carried(); oldDado();
    const under = (z: number) => nosing(z) + 0.06; panels(wood, '#8a6240', STAIR.x - 0.012, -1, 87.05, 95.45, GF, CEIL - 0.1, 0.88, under, [GF + 1.05]);
    // a cupboard door and a seat in the high end
    B(wood, dark('#7a5434', 0.62), STAIR.x - 0.05, STAIR.x - 0.02, GF + 0.18, GF + 2.02, 94.3, 95.2); B(M().brass, '#c9a14e', STAIR.x - 0.09, STAIR.x - 0.05, GF + 1.02, GF + 1.06, 94.38, 94.42);
    B(wood, '#8a6240', STAIR.x - 0.5, STAIR.x, GF + 0.42, GF + 0.47, 91.7, 93.9); for (const z of [91.8, 92.8, 93.8]) B(wood, '#7a5434', STAIR.x - 0.46, STAIR.x - 0.02, GF, GF + 0.42, z - 0.03, z + 0.03); B(M().upholstery, '#46553c', STAIR.x - 0.48, STAIR.x - 0.03, GF + 0.47, GF + 0.55, 91.75, 93.85);
  }
  if (dir === 'V') { stone(); carried(); noDado(); lowPanels(PINE, () => true); }
  if (dir === 'II' || dir === 'V') { // De trap als gastheer: the stair turns its face to the front door
    cutStair(); const s = stair('#8a6240', ['#7d2f2b', '#26374a', '#b98a3c'], 0.29, 92.85, 2);
    const V = dir === 'V', under = (z: number) => s.line(z) - 0.33; panels(V ? M().paint : wood, V ? PINE : '#8a6240', 92.86, -1, s.lo + 0.35, 95.48, GF, CEIL - 0.1, 0.74, under, [GF + 1.05]);
    B(V ? M().paint : wood, V ? dark(PINE, 0.75) : dark(OAK, 0.62), 92.8, 92.84, GF + 0.18, GF + 2.0, 94.45, 95.2); B(M().brass, '#c9a14e', 92.76, 92.8, GF + 1.02, GF + 1.06, 94.52, 94.56);
    if (V) panels(M().paint, PINE, 94.92, -1, 86.2, s.z0 - 0.02, GF, GF + 0.82, 0.74); else wainscot(c, GF, [{ axis: 'z', f: 94.92, dir: -1, a0: 86.2, a1: s.z0 - 0.02 }], OAK);
    // the dado climbs along with the stair
    { const low = (z: number) => s.line(z) - 0.12, g = new THREE.BufferGeometry(), Z = [s.z0, 95.46], q = [[Z[0], low(Z[0])], [Z[1], low(Z[1])], [Z[1], low(Z[1]) + 0.92], [Z[0], low(Z[0]) + 0.92]];
      g.setAttribute('position', new THREE.Float32BufferAttribute(q.flatMap(([z, y]) => [94.908, y, -z]), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.flatMap(() => [-1, 0, 0]), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(q.flatMap(([z, y]) => [z, y]), 2)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]); b.add(V ? M().paint : wood, g, new THREE.Matrix4(), dark(V ? PINE : OAK, 0.84), 'study', false, 0);
      for (let z = s.z0 + 0.04; z < 95.45; z += 0.6) B(V ? M().paint : wood, V ? PINE : OAK, 94.89, 94.92, low(z), low(z) + 0.88, z - 0.035, z + 0.035); segBox(c, V ? M().paint : wood, dark(V ? PINE : OAK, 0.92), [94.89, low(Z[0]) + 0.92, Z[0]], [94.89, low(Z[1]) + 0.92, Z[1]], 0.06, 0.06); }
    // the freed wall: a place to put things down, lit; the woven hanging beside the climb is a place holder
    console_(94.64, 88.35, -Math.PI / 2, 1.5, '#5a3a22'); plant(c, 92.2, 95.0, GF, 1.5, '#d5dde6');
    B(M().upholstery, '#9a4038', 94.86, 94.9, 3.75, 5.75, 92.0, 93.1); for (const [z0, z1] of [[92.0, 92.08], [93.02, 93.1]]) B(M().upholstery, '#b98a3c', 94.85, 94.9, 3.75, 5.75, z0, z1); B(wood, '#4a3222', 94.82, 94.88, 5.75, 5.79, 91.92, 93.18);
  }
  if (dir === 'III') { // De lichte hal: painted panelling up to the gallery, two stones, light oak
    const paintM = M().paint, sage = '#8f9a84', cream = '#d9d2bd'; floor('chequer', ['#c9bfa6', '#77756c', '#aea48e'], '#6b665a');
    noDado();
    
    for (const r of HALL_DADO) { if (r.a1 > 98 || (r.axis === 'z' ? r.a0 : r.f) < 84) continue; if (r.axis === 'z') panels(paintM, sage, r.f, r.dir, r.a0, r.a1, GF, 2.62, 0.92, () => 9, [GF + 0.86]); }
    lowPanels(sage, (r) => r.axis === 'x');
    tint(scene, [84.9, 95.1, UCEIL - 0.4, UCEIL + 0.1, 84, 98], cream, (x, _y, z) => Math.hypot(x - 89.9, z - 90) > 1.2 || Math.abs(z - 90) > 0.05); tint(scene, [94.7, 95, CEIL - 0.2, UF + 0.1, 84, 95.6], cream);
    tint(scene, [84.9, 95, GF, UF + 0.9, 84, 95.7], '#e2dac6', (x, y, z) => (Math.abs(x - 93.12) < 0.05 && y > nosing(z) + 0.1 && y < nosing(z) + 0.9) || (Math.abs(x - 86.8) < 0.05 && y > UF + 0.1 && y < UF + 0.93) || (Math.abs(z - 95.5) < 0.05 && y > UF + 0.1));
    oldDado(); const under = (z: number) => nosing(z) + 0.06; panels(paintM, sage, STAIR.x - 0.012, -1, 87.05, 95.45, GF, CEIL - 0.1, 0.92, under, [GF + 0.86]);
  }
  b.build(group, false); for (const m of group.children) { m.userData.chunk = undefined; m.frustumCulled = false; } scene.add(group);
  return { triangles: Math.round(group.children.reduce((n, m) => n + (m as THREE.Mesh).geometry.attributes.position.count / 3, 0)), draws: group.children.length };
}

// Isolated asset studio (never part of the game or its production build). Driven by window.studio, see scripts/studio.mjs.
import * as THREE from 'three';
import { Batcher, blob, box, getKit } from '../world/kit';
import { artMats, softBox, lathe, projectUV, ContactShadows, Asm } from '../world/artkit';
import { upholstered } from '../world/livingSample';
import { bookshelf, armchair } from '../world/furniture';
import { newel, type Ctx } from '../world/arch';
import { billiardTable } from '../world/dressing';
import { HOUSE_SIZE } from './billiard';
import { setTable } from './salon';
import { installSurfaces } from '../world/surfaces';
import { applyChoice, CHOICE, type Dir } from './variants';
import { STUDY } from '../core/study';
import { newelParts } from './assets';
import { HEAVY, USED } from './living';
import type { Piece } from './sculpt';

installSurfaces();
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.append(r.domElement);
const nullCol = new Proxy({}, { get: () => () => {} }) as never;
type Asset = /** VIS-07: A as the game has it, B for the house, C without regard to cost */ 'billiard' | 'chair' | 'chairLite' | 'bookcase' | 'newel' | 'wood' | 'surfaces';
interface Shot { asset: Asset; dir?: Dir; mat?: Dir; q?: number; low?: boolean; light?: 'neutral' | 'warm'; clay?: boolean; from?: [number, number, number]; at?: [number, number, number]; fov?: number; w?: number; h?: number; dpr?: number; grazing?: boolean; forged?: Forged[] }

/** The wood test set: a beam, a board, a glued panel, a turned leg, a block with its end showing, a stretch of floor. */
function woodSet(b: Batcher) {
  const M = artMats(), k = getKit().M, a = new Asm(b, 'main', 0, 0, 0, 0);
  a.add(k.wood, '#9c7552', projectUV(new THREE.BoxGeometry(3.2, 0.02, 2.2), 2.2, 'x'), 0, -0.01, 0);
  a.add(M.timber, '#4a3121', projectUV(softBox(2.1, 0.17, 0.17, 0.008, 1), 1, 'x'), 0.05, 0.085, -0.62);
  a.add(M.timber, '#6e4a2c', projectUV(softBox(0.62, 0.74, 0.024, 0.004, 1), 1, 'y'), -0.62, 0.55, -0.6, { rx: 0.05 });
  a.add(M.timber, '#5a3a22', projectUV(softBox(0.62, 0.74, 0.024, 0.004, 1), 1, 'y'), 0.08, 0.55, -0.6, { rx: 0.05 });
  a.add(M.timber, '#7e5636', projectUV(softBox(0.9, 0.035, 0.42, 0.012), 1, 'x'), -0.35, 0.3, 0.16);
  for (const x of [-0.74, 0.04]) for (const z of [0.02, 0.3]) a.add(M.timber, '#7e5636', projectUV(softBox(0.045, 0.285, 0.045, 0.004, 1), 1, 'y'), x, 0.142, z);
  a.add(M.timber, '#5a3a22', projectUV(lathe([[0, 0], [0.05, 0], [0.054, 0.02], [0.03, 0.06], [0.045, 0.16], [0.052, 0.25], [0.03, 0.36], [0.04, 0.4], [0.04, 0.44], [0, 0.44]], 28), 1, 'y'), 0.56, 0, 0.16);
  a.add(M.timber, '#6e4a2c', projectUV(softBox(0.34, 0.13, 0.13, 0.004, 1), 1, 'x'), 0.72, 0.065, 0.48, { ry: 0.95 });
}
/** The same table three times: outside 1.9 × 3.5 m, six pockets, four balls in the same places. */
function oldOrNew(c: Ctx, d: 'A' | 'B' | 'C') {
  if (d !== 'A') { setTable(c, { x: 0, z: 0, along: 'x', ...HOUSE_SIZE }, 0, { level: d, wood: '#6d4c34', cloth: '#3c6847' }, 'main'); return; }
  const { w, L } = HOUSE_SIZE, k = c.k; billiardTable(c, 0, 0, 0, Math.PI / 2, w, L); const bx = (L - 0.3) / 3, bz = (w - 0.3) / 3;
  for (const [i, j, col] of [[0, 0, '#d33'], [1, 2, '#e8c547'], [2, 2, '#36c'], [2, 1, '#ffffff']] as const) blob(c.b, k.M.paint, col, (j - 1) * bx, 0.88, (1 - i) * bz, 0.045, 0.045, 0.045, { chunk: 'main', jitter: 0 });
  box(c.b, k.M.wood, '#c9a46a', 0.35, 0.85, 0.3, 1.4, 0.03, 0.03, { chunk: 'main', yaw: 0.2 });
}
/** Cloth, metal, stone and paint side by side. */
function surfaceSet(b: Batcher) {
  const M = artMats(), a = new Asm(b, 'main', 0, 0, 0, 0);
  box(b, getKit().M.wood, '#9c7552', 0, -0.02, 0, 3.2, 0.02, 2.2, { uv: 2.2 });
  for (const [i, c] of ['#b3813f', '#62704a', '#7a2e2a'].entries()) a.add(M.upholstery, c, projectUV(new THREE.SphereGeometry(0.15, 40, 28), 0.25), -0.75 + i * 0.34, 0.15, 0.1);
  a.add(M.brass, '#c9a14e', new THREE.SphereGeometry(0.11, 40, 28), 0.27, 0.11, 0.14);
  a.add(M.brass, '#c9a14e', lathe([[0, 0], [0.075, 0], [0.08, 0.012], [0.03, 0.03], [0.018, 0.06], [0.03, 0.1], [0.016, 0.14], [0.02, 0.22], [0.05, 0.235], [0.05, 0.245], [0.026, 0.25], [0.026, 0.3], [0, 0.3]], 32), 0.55, 0, 0.14);
  a.add(M.stone, '#d2c3a2', projectUV(softBox(1.9, 0.8, 0.12, 0.012), 1.2, 'x'), 0, 0.4, -0.45);
}
/** A mesh made outside the generators (scripts/assets/forge.mjs): plain arrays, optionally with a baked normal map. */
export interface Forged { kind: string; pos: number[]; nor: number[]; col: number[]; ix: number[]; uv?: number[]; normalMap?: string; aoMap?: string }
const KIND = { cloth: () => artMats().upholstery, wood: () => artMats().timber, brass: () => artMats().brass } as Record<string, () => THREE.Material>;
const kindOf = (m: THREE.Material) => Object.keys(KIND).find((k) => KIND[k]() === m) ?? 'other';
const SOURCES: Record<string, (q: number) => Piece[]> = { ...Object.fromEntries(Object.entries({ ...HEAVY, ...USED }).map(([k, f]) => [k, (q: number) => f(q, '#ffffff')])), newel: (q) => newelParts({ h: 1.3, wood: '#ffffff', level: 'C', q }) };
const texture = (url: string) => new Promise<THREE.Texture>((ok) => new THREE.TextureLoader().load(url, ok));
async function forgedMeshes(list: Forged[], tint: Record<string, string>) {
  return Promise.all(list.map(async (f) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(f.nor, 3)); g.setIndex(f.ix);
    g.setAttribute('color', new THREE.Float32BufferAttribute(f.col, 3)); g.userData.keepColor = true; if (f.kind.startsWith('wood')) g.userData.grain = 1;
    const flat = projectUV(g.toNonIndexed(), f.kind === 'cloth' ? 0.25 : 1, f.kind.startsWith('wood') ? 'y' : undefined); flat.userData = { ...g.userData };
    const hook = STUDY.part?.(KIND[f.kind.slice(0, 5).replace(/\d/, '')](), flat, new THREE.Matrix4(), tint[f.kind.replace(/\d/, '')]); let mat = hook?.mat ?? KIND[f.kind.slice(0, 5).replace(/\d/, '')](); const geo = hook?.geo ?? flat, k = new THREE.Color(hook?.color ?? tint[f.kind.replace(/\d/, '')]), a = geo.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) * k.r, a.getY(i) * k.g, a.getZ(i) * k.b);
    if (f.normalMap) { const n = f.ix.length, u = new Float32Array(n * 2); f.ix.forEach((v, i) => { u[i * 2] = f.uv![v * 2]; u[i * 2 + 1] = f.uv![v * 2 + 1]; }); geo.setAttribute('uv1', new THREE.BufferAttribute(u, 2)); const t = await texture(f.normalMap); t.channel = 1; t.flipY = true; t.generateMipmaps = true; const m2 = (mat as THREE.MeshLambertMaterial).clone(); m2.normalMap = t; if (f.aoMap) { const a = await texture(f.aoMap); a.channel = 1; m2.aoMap = a; } mat = m2; }
    const m = new THREE.Mesh(geo, mat), depth = (hook?.mat ?? mat).userData.vegetationDepth as THREE.Material | undefined; if (depth) m.customDepthMaterial = depth; m.castShadow = m.receiveShadow = true; return m;
  }));
}
let scene: THREE.Scene | null = null;
const studio = {
  async show(o: Shot) {
    const W = o.w ?? 640, H = o.h ?? 480; r.setPixelRatio(o.dpr ?? 1); r.setSize(W, H);
    scene?.traverse((m) => (m as THREE.Mesh).geometry?.dispose());
    Object.assign(CHOICE, { material: o.mat ?? 'A', armchair: 'A', bookcase: 'A', newel: 'A', low: !!o.low, q: o.q ?? 1 }); const d = o.dir ?? 'A';
    if (o.asset === 'chair') CHOICE.armchair = d; if (o.asset === 'bookcase') CHOICE.bookcase = d; if (o.asset === 'newel') CHOICE.newel = d;
    if (o.asset === 'billiard') { const { CONFIGS, prepare, select } = await import('../review/bench'); await prepare(CONFIGS.S7C); select(CONFIGS.S7C); } else
    applyChoice();
    const s = (scene = new THREE.Scene()), b = new Batcher(), c = { b, col: nullCol, k: getKit(), chunk: 'main' }; s.background = new THREE.Color(o.light === 'warm' ? '#2a211a' : '#8d8c89');
    const t0 = performance.now();
    if (o.asset === 'chair' && !o.forged) upholstered(c, new ContactShadows(), 0, 0, 0, Math.PI, { width: 0.88, depth: 0.86, seats: 1, color: '#b3813f' });
    if (o.asset === 'chairLite') armchair(c, 0, 0, 0, Math.PI, '#b3813f');
    if (o.asset === 'bookcase') bookshelf(c, 0, 0, 0, Math.PI, 1.6, 2.2, 'leather', 0.35, 'living');
    if (o.asset === 'newel' && !o.forged) newel(c, 0, 0, 0, '#4a2f1a', 1.3);
    if (o.asset === 'billiard') oldOrNew(c as never, d as 'A' | 'B' | 'C');
    if (o.asset === 'wood') woodSet(b); if (o.asset === 'surfaces') surfaceSet(b);
    if (o.forged) { const list = await forgedMeshes(o.forged, { cloth: '#b3813f', wood: o.asset === 'newel' ? '#4a2f1a' : '#4e3320', brass: '#a98242' }); for (const m of list) m.rotation.y = o.asset === 'chair' ? Math.PI : 0; s.add(...list); }
    const ms = performance.now() - t0, meshes = o.forged ? s.children.filter((m) => (m as THREE.Mesh).isMesh) as THREE.Mesh[] : b.build(s), tris = meshes.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0), prev = STUDY.part; STUDY.part = null; STUDY.part = prev;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(8, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: o.light === 'warm' ? '#5a4632' : '#8d8c89' })); floor.position.y = -0.021 * +(o.asset === 'wood' || o.asset === 'surfaces'); floor.receiveShadow = true; s.add(floor);
    if (o.clay) { const clay = new THREE.MeshLambertMaterial({ color: '#c9c5be' }); for (const m of meshes) m.material = clay; }
    const warm = o.light === 'warm';
    s.add(new THREE.HemisphereLight(warm ? '#ffdcae' : '#ffffff', warm ? '#4a3220' : '#8b867e', warm ? 0.75 : 1.15));
    const key = new THREE.DirectionalLight(warm ? '#ffcf94' : '#fff6ea', warm ? 0.5 : 1.9); key.position.set(o.grazing ? -3.4 : -2.2, o.grazing ? 1.1 : 3.4, 2.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { ...(o.asset === 'billiard' ? { left: -3, right: 3, top: 3, bottom: -3 } : { left: -2, right: 2, top: 2.6, bottom: -1 }) }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.012; s.add(key);
    for (const [x, y, z, i, col] of (warm ? [[-1.5, 1.7, 1.2, 9, '#ffb467'], [1.4, 0.5, 1.5, 4, '#ff8f45']] : [[1.8, 1.9, 1.4, 5, '#fff2e0'], [-1.6, 1.4, 1.6, 3, '#eaf2ff']]) as [number, number, number, number, string][]) { const l = new THREE.PointLight(col, i, 8, 2); l.position.set(x, y, z); s.add(l); }
    const cam = new THREE.PerspectiveCamera(o.fov ?? 30, W / H, 0.05, 40); cam.position.set(...(o.from ?? [1.5, 1.2, 2.2])); cam.lookAt(...(o.at ?? [0, 0.42, 0]));
    r.render(s, cam); r.getContext().getError(); r.render(s, cam); return { tris, ms: Math.round(ms), meshes: meshes.length, error: r.getContext().getError() };
  },
  /** The parametric source as plain arrays, one entry per material: what the forge works on. White, so only the baked shading is in the colours. */
  source(name: string, q = 1) {
    const by = new Map<string, { pos: number[]; nor: number[]; col: number[] }>();
    for (const p of SOURCES[name](q)) {
      const g = p.g.index ? p.g.toNonIndexed() : p.g, kd = kindOf(p.mat), k = kd === 'wood' ? `wood${p.g.userData.grain ?? 1}` : kd, e = by.get(k) ?? { pos: [], nor: [], col: [] }; by.set(k, e); const c = new THREE.Color(p.color), a = g.attributes.color;
      for (let i = 0; i < g.attributes.position.count; i++) { e.pos.push(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)); e.nor.push(g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i)); e.col.push(c.r * (a ? a.getX(i) : 1), c.g * (a ? a.getY(i) : 1), c.b * (a ? a.getZ(i) : 1)); }
    }
    const b64 = (a: number[]) => { const u = new Uint8Array(new Float32Array(a).buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
    return [...by].map(([kind, e]) => ({ kind, pos: b64(e.pos), nor: b64(e.nor), col: b64(e.col) }));
  },
  THREE,
};
(window as unknown as { studio: typeof studio }).studio = studio;

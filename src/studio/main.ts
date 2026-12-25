// Isolated asset studio (never part of the game or its production build). Driven by window.studio, see scripts/studio.mjs.
import * as THREE from 'three';
import { Batcher, box, getKit } from '../world/kit';
import { artMats, softBox, lathe, projectUV, ContactShadows, Asm } from '../world/artkit';
import { upholstered } from '../world/livingSample';
import { bookshelf, armchair } from '../world/furniture';
import { newel } from '../world/arch';
import { installSurfaces } from '../world/surfaces';
import { applyChoice, CHOICE, type Dir } from './variants';
import { STUDY } from '../core/study';

installSurfaces();
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.append(r.domElement);
const nullCol = new Proxy({}, { get: () => () => {} }) as never;
type Asset = 'chair' | 'chairLite' | 'bookcase' | 'newel' | 'wood' | 'surfaces';
interface Shot { asset: Asset; dir?: Dir; mat?: Dir; q?: number; low?: boolean; light?: 'neutral' | 'warm'; clay?: boolean; from?: [number, number, number]; at?: [number, number, number]; fov?: number; w?: number; h?: number; dpr?: number; grazing?: boolean }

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
/** Cloth, metal, stone and paint side by side. */
function surfaceSet(b: Batcher) {
  const M = artMats(), a = new Asm(b, 'main', 0, 0, 0, 0);
  box(b, getKit().M.wood, '#9c7552', 0, -0.02, 0, 3.2, 0.02, 2.2, { uv: 2.2 });
  for (const [i, c] of ['#b3813f', '#62704a', '#7a2e2a'].entries()) a.add(M.upholstery, c, projectUV(new THREE.SphereGeometry(0.15, 40, 28), 0.25), -0.75 + i * 0.34, 0.15, 0.1);
  a.add(M.brass, '#c9a14e', new THREE.SphereGeometry(0.11, 40, 28), 0.27, 0.11, 0.14);
  a.add(M.brass, '#c9a14e', lathe([[0, 0], [0.075, 0], [0.08, 0.012], [0.03, 0.03], [0.018, 0.06], [0.03, 0.1], [0.016, 0.14], [0.02, 0.22], [0.05, 0.235], [0.05, 0.245], [0.026, 0.25], [0.026, 0.3], [0, 0.3]], 32), 0.55, 0, 0.14);
  a.add(M.stone, '#d2c3a2', projectUV(softBox(1.9, 0.8, 0.12, 0.012), 1.2, 'x'), 0, 0.4, -0.45);
}
let scene: THREE.Scene | null = null;
const studio = {
  async show(o: Shot) {
    const W = o.w ?? 640, H = o.h ?? 480; r.setPixelRatio(o.dpr ?? 1); r.setSize(W, H);
    scene?.traverse((m) => (m as THREE.Mesh).geometry?.dispose());
    Object.assign(CHOICE, { material: o.mat ?? 'A', armchair: 'A', bookcase: 'A', newel: 'A', low: !!o.low, q: o.q ?? 1 }); const d = o.dir ?? 'A';
    if (o.asset === 'chair') CHOICE.armchair = d; if (o.asset === 'bookcase') CHOICE.bookcase = d; if (o.asset === 'newel') CHOICE.newel = d;
    applyChoice();
    const s = (scene = new THREE.Scene()), b = new Batcher(), c = { b, col: nullCol, k: getKit(), chunk: 'main' }; s.background = new THREE.Color(o.light === 'warm' ? '#2a211a' : '#8d8c89');
    const t0 = performance.now();
    if (o.asset === 'chair') upholstered(c, new ContactShadows(), 0, 0, 0, Math.PI, { width: 0.88, depth: 0.86, seats: 1, color: '#b3813f' });
    if (o.asset === 'chairLite') armchair(c, 0, 0, 0, Math.PI, '#b3813f');
    if (o.asset === 'bookcase') bookshelf(c, 0, 0, 0, Math.PI, 1.6, 2.2, 'leather', 0.35, 'living');
    if (o.asset === 'newel') newel(c, 0, 0, 0, '#4a2f1a', 1.3);
    if (o.asset === 'wood') woodSet(b); if (o.asset === 'surfaces') surfaceSet(b);
    const ms = performance.now() - t0, meshes = b.build(s), tris = meshes.reduce((n, m) => n + m.geometry.attributes.position.count / 3, 0), prev = STUDY.part; STUDY.part = null; STUDY.part = prev;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(8, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: o.light === 'warm' ? '#5a4632' : '#8d8c89' })); floor.position.y = -0.021 * +(o.asset === 'wood' || o.asset === 'surfaces'); floor.receiveShadow = true; s.add(floor);
    if (o.clay) { const clay = new THREE.MeshLambertMaterial({ color: '#c9c5be' }); for (const m of meshes) m.material = clay; }
    const warm = o.light === 'warm';
    s.add(new THREE.HemisphereLight(warm ? '#ffdcae' : '#ffffff', warm ? '#4a3220' : '#8b867e', warm ? 0.75 : 1.15));
    const key = new THREE.DirectionalLight(warm ? '#ffcf94' : '#fff6ea', warm ? 0.5 : 1.9); key.position.set(o.grazing ? -3.4 : -2.2, o.grazing ? 1.1 : 3.4, 2.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2.6, bottom: -1 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.012; s.add(key);
    for (const [x, y, z, i, col] of (warm ? [[-1.5, 1.7, 1.2, 9, '#ffb467'], [1.4, 0.5, 1.5, 4, '#ff8f45']] : [[1.8, 1.9, 1.4, 5, '#fff2e0'], [-1.6, 1.4, 1.6, 3, '#eaf2ff']]) as [number, number, number, number, string][]) { const l = new THREE.PointLight(col, i, 8, 2); l.position.set(x, y, z); s.add(l); }
    const cam = new THREE.PerspectiveCamera(o.fov ?? 30, W / H, 0.05, 40); cam.position.set(...(o.from ?? [1.5, 1.2, 2.2])); cam.lookAt(...(o.at ?? [0, 0.42, 0]));
    r.render(s, cam); r.getContext().getError(); r.render(s, cam); return { tris, ms: Math.round(ms), meshes: meshes.length, error: r.getContext().getError() };
  },
  THREE,
};
(window as unknown as { studio: typeof studio }).studio = studio;

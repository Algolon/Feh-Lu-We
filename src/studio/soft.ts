// VIS-04A: reads what scripts/assets/soft.mjs wrote: seats that were sat on, with the cushions and the blanket that lie on them.
import * as THREE from 'three';
import { artMats, projectUV } from '../world/artkit';
import type { Piece } from './sculpt';
import { TINT } from './forged';
import { SPAN, asFabric, type Fabric } from './fabric';
import { layerOf } from './fabricGen';
import { MID } from './curtainShapes';

interface Entry { asset: string; level: number; key: string; n: number; t: number; fabric?: Fabric; uv?: 1 }
type Sets = Map<string, { key: string; fabric?: Fabric; g: THREE.BufferGeometry }[]>;
const LIGHT: Sets = new Map(), FULL: Sets = new Map(), HUNG: Sets = new Map(), FAR = 3; let SETS = LIGHT;
/** full: the sets as they came out of the solver, for the comparison with the quality ceiling; that file is not part of the build. */
export async function loadSoft(full = false) { SETS = full ? FULL : LIGHT; if (!SETS.size) await read(full ? 'soft-full.bin' : new URL('./soft.bin', import.meta.url).href, SETS); }
/** VIS-04B: what scripts/assets/curtains.mjs let fall. */
export async function loadCurtains() { if (!HUNG.size) await read(new URL('./curtain.bin', import.meta.url).href, HUNG); }
/** One of the four curtains; side −1 hangs left of the window, its mirror image. band: the woven border, if it is another cloth than the rest. */
export function curtain(k: number, side: 1 | -1, color: THREE.ColorRepresentation, cloth: Fabric, band: Fabric): Piece[] {
  const M = artMats(), turn = (g0: THREE.BufferGeometry, f: Fabric): THREE.BufferGeometry => { const g = g0.clone(), U = g.attributes.uv as THREE.BufferAttribute, from = layerOf('curtain') * SPAN, to = layerOf(f) * SPAN; g.userData = { ...g0.userData, fabric: f }; g.translate(0, MID, 0);
    if (from !== to) for (let i = 0; i < U.count; i++) U.setY(i, U.getY(i) - from + to); // all three have the same repeat
    if (side < 0) for (const n of ['position', 'normal', 'uv', 'color'] as const) { const a = g.attributes[n] as THREE.BufferAttribute; if (n === 'position' || n === 'normal') for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); for (let i = 0; i < a.count; i += 3) for (let c = 0; c < a.itemSize; c++) { const t = a.getComponent(i + 1, c); a.setComponent(i + 1, c, a.getComponent(i + 2, c)); a.setComponent(i + 2, c, t); } }
    const lod = g0.userData.lod as { levels: THREE.BufferGeometry[]; from: number[] } | undefined; if (lod) g.userData.lod = { ...lod, levels: lod.levels.map((l) => turn(l, f)) }; return g; };
  return (HUNG.get(`curtain${k}`) ?? []).map(({ key, g }) => ({ mat: M.upholstery, color, g: turn(g, key === 'band' ? band : cloth), fabric: key === 'band' ? band : cloth }));
}
async function read(url: string, SETS: Sets) {
  const r = await fetch(url); if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const b = await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), hl = new Uint32Array(b, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))) as Entry[]; let p = Math.ceil((4 + hl) / 4) * 4; const take = (n: number) => { const o = p; p += Math.ceil(n / 4) * 4; return o; }, seen = new Map<string, number>();
  for (const e of head) {
    const q = new Int16Array(b, take(e.n * 6), e.n * 3), nr = new Int8Array(b, take(e.n * 3), e.n * 3), sh = new Uint8Array(b, take(e.n), e.n), uv = e.uv ? new Int16Array(b, take(e.n * 4), e.n * 2) : null, ix = new Uint16Array(b, take(e.t * 6), e.t * 3), m = e.t * 3, P = new Float32Array(m * 3), N = new Float32Array(m * 3), C = new Float32Array(m * 3), U = new Float32Array(m * 2);
    for (let i = 0; i < m; i++) { const v = ix[i]; for (let k = 0; k < 3; k++) { P[i * 3 + k] = q[v * 3 + k] / 2e4; N[i * 3 + k] = nr[v * 3 + k] / 127; C[i * 3 + k] = Math.round(sh[v] / 5) / 51; /* 51 steps of shade between dark and light, for the size of the room file */ } if (uv) { U[i * 2] = uv[v * 2] / 1e4; U[i * 2 + 1] = uv[v * 2 + 1] / 1e4; } }
    let g = new THREE.BufferGeometry(); const part = /^(cloth|band|wood\d|brass)$/.test(e.key) ? '' : e.key.replace(/(Edge|Band)$/, ''); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.userData.keepColor = true;
    if (e.key.startsWith('wood')) { const k = +e.key.slice(4) as 0 | 1 | 2; projectUV(g, 1, (['x', 'y', 'z'] as const)[k]); g.userData.grain = k; } else if (e.fabric) g = asFabric(g, e.fabric, !!uv); else projectUV(g, 0.25);
    g.userData.part = part; const id = `${e.asset} ${e.key} ${e.level}`, nth = seen.get(id) ?? 0; seen.set(id, nth + 1); const list = SETS.get(e.asset) ?? []; SETS.set(e.asset, list); if (!e.level) list.push({ key: e.key, fabric: e.fabric, g }); else { const near = list.filter((x) => x.key === e.key)[nth]; if (near) near.g.userData.lod = { levels: [g], from: [FAR] }; }
  }
}
/** A set in its colours: `cover` for the furniture, the rest by name; an edge or a band is `<name>Edge`, `<name>Band`. */
export function soft(asset: string, cover: THREE.ColorRepresentation, tint: Record<string, THREE.ColorRepresentation> = {}): Piece[] {
  const M = artMats(), of = (k: string) => { if (tint[k] !== undefined) return tint[k]; const s = k.replace(/(Edge|Band)$/, ''); return new THREE.Color(tint[s] ?? '#c6bb9f').multiplyScalar(s === k ? 1 : 0.8); };
  return (SETS.get(asset) ?? []).map(({ key, fabric, g }) => (key.startsWith('wood') ? { mat: M.timber, color: TINT.chair, g } : key === 'brass' ? { mat: M.brass, color: '#a98242', g } : { mat: M.upholstery, color: key === 'cloth' ? cover : of(key), g, fabric }));
}

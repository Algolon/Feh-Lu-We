// VIS-02D: reads what scripts/assets/forge-room.mjs wrote: per asset and level, per material, positions (1/20 mm… 16 bit),
// normals and baked shade (8 bit) and indices. The far level hangs on the near one as `userData.lod` (Batcher swaps it).
import * as THREE from 'three';
import { artMats, projectUV } from '../world/artkit';
import type { Piece } from './sculpt';

interface Entry { asset: string; level: number; kind: string; n: number; t: number }
export const TINT: Record<string, string> = { chair: '#4e3320', sofa: '#4e3320', sofaL: '#4e3320', stool: '#4e3320', sideChair: '#5d3a22', newel: '#4a2f1a' };
export const FORGED = new Map<string, Piece[]>();
const FAR = 3; // metres from the batch
export async function loadForged() {
  if (FORGED.size) return;
  const r = await fetch(new URL('./forged.bin', import.meta.url).href); if (!r.ok) throw new Error(`forged.bin: ${r.status}`);
  const b = await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), hl = new Uint32Array(b, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))) as Entry[]; let p = Math.ceil((4 + hl) / 4) * 4;
  const far = new Map<string, THREE.BufferGeometry>(), near: [Entry, THREE.BufferGeometry][] = [];
  for (const e of head) {
    const q = new Int16Array(b, p, e.n * 3); p += Math.ceil(e.n * 6 / 4) * 4; const nr = new Int8Array(b, p, e.n * 3); p += Math.ceil(e.n * 3 / 4) * 4; const sh = new Uint8Array(b, p, e.n); p += Math.ceil(e.n / 4) * 4; const ix = new Uint16Array(b, p, e.t * 3); p += Math.ceil(e.t * 6 / 4) * 4;
    const g = new THREE.BufferGeometry(), c = new Float32Array(e.n * 3); for (let i = 0; i < e.n; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = sh[i] / 255;
    g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(q, (v) => v / 2e4), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(nr, (v) => v / 127), 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(new THREE.BufferAttribute(Uint16Array.from(ix), 1));
    const wood = e.kind.startsWith('wood'), grain = +e.kind.slice(4) as 0 | 1 | 2, f = projectUV(g.toNonIndexed(), wood ? 1 : 0.25, wood ? (['x', 'y', 'z'] as const)[grain] : undefined); f.userData = { keepColor: true, ...(wood ? { grain } : {}) };
    if (e.level) far.set(`${e.asset} ${e.kind}`, f); else near.push([e, f]);
  }
  const M = artMats(); for (const [e, g] of near) { const l = far.get(`${e.asset} ${e.kind}`); if (l) g.userData.lod = { levels: [l], from: [FAR] };
    const list = FORGED.get(e.asset) ?? []; FORGED.set(e.asset, list); list.push(e.kind === 'cloth' ? { mat: M.upholstery, color: '#ffffff', g } : e.kind === 'brass' ? { mat: M.brass, color: '#a98242', g } : { mat: M.timber, color: TINT[e.asset], g }); }
}

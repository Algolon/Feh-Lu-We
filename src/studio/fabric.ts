// VIS-04A: one material for everything soft (and for leaves): cloth, hide, velvet, blanket. The layer sits in the texture
// coordinate, so a sofa of wool, a leather chair and a linen cushion are one draw call and one shader program; it takes the
// place of the weave material, which lives on as layer 0 for the rest of the house. What a material does with light: response.ts.
import * as THREE from 'three';
import { artMats } from '../world/artkit';
import { EXTRA, FABRICS, TILE, layerOf, paint, type Fabric } from './fabricGen';
export type { Fabric };

/** Coordinates of a layer: v = FROM + layer · SPAN + repeats; below FROM it is the old weave with whatever coordinates it had. */
export const FROM = 512, SPAN = 32;
const shipped: Record<number, Uint8Array> = {}, more: Record<number, Uint8Array> = {}, tex: Record<string, THREE.DataArrayTexture> = {}, W0 = (low: boolean) => FABRIC.size || (low ? 256 : 512), N = FABRICS.length;
/** size: other resolutions, for the comparison only. */
export const FABRIC = { size: 0 };
export async function loadFabric(low: boolean, extra: (typeof EXTRA)[number] | null = null) {
  const w = W0(low); if (extra === 'rand' && !more[w] && (w === 256 || w === 512)) { const r = await fetch(w === 256 ? new URL('./fabric-rand-256.webp', import.meta.url).href : new URL('./fabric-rand-512.webp', import.meta.url).href); if (r.ok) more[w] = await unpack(r, w, 1, 0); }
  const W = W0(low); if (shipped[W] || (W !== 256 && W !== 512)) return; const r = await fetch(W === 256 ? new URL('./fabric-256.webp', import.meta.url).href : new URL('./fabric-512.webp', import.meta.url).href); if (!r.ok) return; // then it is computed
  shipped[W] = await unpack(r, W, N, 1);
}
/** Four grey pictures side by side per layer → four values per point. */
async function unpack(r: Response, W: number, layers: number, from: number) {
  const im = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }), x = new OffscreenCanvas(W * 4, W).getContext('2d', { willReadFrequently: true })!, d = new Uint8Array(W * W * 4 * layers);
  for (let l = from; l < layers; l++) { x.drawImage(im, 0, -(l - from) * W); const p = x.getImageData(0, 0, W * 4, W).data; for (let j = 0, o = l * W * W * 4; j < W; j++) for (let i = 0; i < W; i++, o += 4) for (let c = 0; c < 4; c++) d[o + c] = p[(j * W * 4 + c * W + i) * 4]; }
  im.close(); return d;
}
/** extra: VIS-04B, the cloth of one curtain study as a ninth layer. */
export function fabricTexture(low: boolean, extra: (typeof EXTRA)[number] | null = null) {
  const W = W0(low), id = `${W}${extra ?? ''}`; if (tex[id]) return tex[id]; let d = shipped[W]; if (!d) { d = new Uint8Array(W * W * 4 * N); FABRICS.slice(1).forEach((k, i) => d.set(paint(k as Exclude<Fabric, 'weave'>, W), (i + 1) * W * W * 4)); }
  { // layer 0: the weave the whole house has, value for value (its picture is sRGB, this sheet is not)
    const c = (artMats().upholstery.map as THREE.Texture).image as HTMLCanvasElement, w = c.width, p = c.getContext('2d')!.getImageData(0, 0, w, w).data, k = new THREE.Color(); for (let j = 0, o = 0; j < W; j++) for (let i = 0; i < W; i++, o += 4) { const q = (Math.floor((W - 1 - j) * w / W) * w + Math.floor(i * w / W)) * 4; k.setRGB(p[q] / 255, 0, 0, THREE.SRGBColorSpace); d[o] = Math.round(k.r * 204); d[o + 1] = 128; d[o + 2] = 128; d[o + 3] = 0; } }
  if (extra) { const w = new Uint8Array(W * W * 4 * (N + 1)); w.set(d); w.set((extra === 'rand' && more[W]) || paint(extra, W), W * W * 4 * N); d = w; }
  const t = new THREE.DataArrayTexture(d as Uint8Array<ArrayBuffer>, W, W, N + (extra ? 1 : 0)); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (tex[id] = t);
}
const n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
/** Metres along the cloth, per triangle: one triangle never gets two directions, so nothing smears where a form turns. */
export function clothUV(g: THREE.BufferGeometry) {
  const P = g.attributes.position as THREE.BufferAttribute, uv = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); c.fromBufferAttribute(P, i + 2).sub(a); n.crossVectors(b, c); const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z); for (let k = 0; k < 3; k++) { const p = i + k; uv[p * 2] = x >= y && x >= z ? P.getZ(p) : P.getX(p); uv[p * 2 + 1] = y > x && y > z ? P.getZ(p) : P.getY(p); } } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
/** Say what a piece is made of. `own`: it brings coordinates in metres (leaf: 0…1 across and along). Returns a mesh without shared corners. */
export function asFabric(g0: THREE.BufferGeometry, k: Fabric, own = false): THREE.BufferGeometry {
  let g = g0; if (g0.index) g = g0.toNonIndexed(); else if (!own) { g = new THREE.BufferGeometry(); for (const [k2, v] of Object.entries(g0.attributes)) if (k2 !== 'uv') g.setAttribute(k2, v); } // the original keeps its own coordinates: other versions of the room use it too
  g.userData = { ...g0.userData, fabric: k }; if (!own) clothUV(g); const lod = g0.userData.lod as { levels: THREE.BufferGeometry[]; from: number[] } | undefined; if (lod) g.userData.lod = { ...lod, levels: lod.levels.map((l) => asFabric(l, k, own)) };
  const U = g.attributes.uv as THREE.BufferAttribute, s = 1 / TILE[k]; let mu = 1e9, mv = 1e9, hi = -1e9; for (let i = 0; i < U.count; i++) { mu = Math.min(mu, U.getX(i) * s); mv = Math.min(mv, U.getY(i) * s); hi = Math.max(hi, U.getY(i) * s); } mu = Math.floor(mu); mv = Math.floor(mv); if (hi - mv >= SPAN) throw new Error(`fabric: a piece of ${k} is too long`);
  const at = FROM + layerOf(k) * SPAN; const near = (v: number) => Math.round(v * 1250) / 1250; // a fifth of a thread: nobody sees it, and a room file packs far better
  for (let i = 0; i < U.count; i++) U.setXY(i, near(U.getX(i) * s - mu), at + near(U.getY(i) * s - mv)); return g;
}

// VIS-02E: what a finished room can add. The probe is a picture of the living room taken once from its middle, 128² per
// side; polish, brass and glaze look it up (one texture read). C also lights its table lamps for real: four point lights
// whose shadows are drawn once, because nothing in the room moves.
import * as THREE from 'three';
import { v3 } from '../world/kit';
import { define, ENV } from './response';
import { LAMPS } from './living';
import type { Room } from './variants';

const target = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
export const PROBE = { on: true };
const woodDistance = define(new THREE.MeshDistanceMaterial(), { FLW_WOOD: 1 }); // the boards are a texture array: the shadow pass has to know
type Lit = THREE.Material & { defines?: Record<string, unknown> };
export function finishLiving(r: THREE.WebGLRenderer, scene: THREE.Scene, dir: Room, wait = false) {
  const use = dir !== 'A' && PROBE.on, lamps = scene.userData.livingLamps as THREE.PointLight[] | undefined;
  if (dir === 'C' && !lamps) scene.userData.livingLamps = LAMPS.map((l) => { const p = new THREE.PointLight('#ffc27a', 2.6, 6.5, 2); p.position.copy(v3(l.x, l.y, l.z)); p.castShadow = r.shadowMap.enabled; p.shadow.mapSize.set(512, 512); p.shadow.camera.near = 0.06; p.shadow.camera.far = 7; p.shadow.bias = -0.004; p.shadow.radius = 3; p.shadow.autoUpdate = false; p.shadow.needsUpdate = true; scene.add(p); return p; });
  for (const [i, p] of ((scene.userData.livingLamps as THREE.PointLight[] | undefined) ?? []).entries()) p.intensity = LAMPS[i].on() ? 2.6 : 0;
  if (dir === 'C') scene.traverse((o) => { const m = o as THREE.Mesh, d = (m.material as Lit | undefined)?.defines; if (m.isMesh && d && 'FLW_WOOD' in d) m.customDistanceMaterial = woodDistance; });
  scene.traverse((o) => { for (const m of [(o as THREE.Mesh).material].flat() as Lit[]) if (m?.defines && ('FLW_WOOD' in m.defines || 'FLW_METAL' in m.defines || 'FLW_GLAZE' in m.defines || 'FLW_FABRIC' in m.defines) && !(m as THREE.MeshDepthMaterial).isMeshDepthMaterial && !!m.defines.FLW_ENV !== use) { if (use) define(m, { FLW_ENV: 1 }); else { delete m.defines.FLW_ENV; m.needsUpdate = true; } } });
  if (!use) { ENV.map.value = ENV.none; return; }
  ENV.at.value.copy(v3(79.9, 1.45, 88.4)); ENV.lo.value.set(72.0, -0.1, -94.1); ENV.hi.value.set(85.2, 3.3, -80.0);
  if (wait) return;
  ENV.map.value = ENV.none;
  const cam = new THREE.CubeCamera(0.1, 40, target); cam.position.copy(ENV.at.value); const hook = scene.onBeforeRender, tone = r.toneMapping; scene.onBeforeRender = () => {}; r.toneMapping = THREE.NoToneMapping; cam.update(r, scene); r.toneMapping = tone; scene.onBeforeRender = hook; ENV.map.value = target.texture;
}

/** VIS-02J: that picture as a file, for a room that arrives while the player is on the way: square roots, 8 bits, six sides below each other. */
const TOP = 16;
export async function probeFile(r: THREE.WebGLRenderer): Promise<Blob> {
  const n = target.width, c = new OffscreenCanvas(n, 6 * n), x = c.getContext('2d')!, px = new Uint16Array(n * n * 4), v = THREE.DataUtils.fromHalfFloat;
  for (let f = 0; f < 6; f++) { r.readRenderTargetPixels(target, 0, 0, n, n, px, f); const im = x.createImageData(n, n); for (let i = 0; i < px.length; i++) im.data[i] = i % 4 === 3 ? 255 : Math.round(255 * Math.sqrt(Math.min(1, v(px[i]) / TOP))); x.putImageData(im, 0, f * n); }
  return c.convertToBlob({ type: 'image/png' });
}
const probes = new Map<string, Promise<THREE.CubeTexture>>();
export async function useProbe(url: string) {
  let p = probes.get(url); if (!p) probes.set(url, (p = fetch(url).then(async (q) => {
    if (!q.ok) throw new Error(`probe ${q.status}`); const b = await createImageBitmap(await q.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), n = b.width, x = new OffscreenCanvas(n, 6 * n).getContext('2d', { willReadFrequently: true })!; x.drawImage(b, 0, 0);
    const half = Uint16Array.from({ length: 256 }, (_, i) => THREE.DataUtils.toHalfFloat(TOP * (i / 255) ** 2)), t = new THREE.CubeTexture(Array.from({ length: 6 }, (_, f) => { const d = new THREE.DataTexture(Uint16Array.from(x.getImageData(0, f * n, n, n).data, (v) => half[v]), n, n, THREE.RGBAFormat, THREE.HalfFloatType); d.needsUpdate = true; return d; }) as never);
    t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.flipY = false; t.needsUpdate = true; return t; }))); p.catch(() => probes.delete(url));
  return p;
}
export const showProbe = (t: THREE.Texture | null) => { ENV.map.value = (t ?? ENV.none) as never; };

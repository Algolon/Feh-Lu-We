// VIS-05A2: the hall's part of the baked light field (world/lightField.ts), computed again with a study's stair and passage standing there by the
// same baker (scripts/lightfield/bake.mjs, FIELD_STUDY). Without it the studies keep the shade of the old stair on their walls. A temporary light to
// judge form and space by, not the hall's final light.
import * as THREE from 'three';
import { LIGHTFIELDS } from '../world/lightField';
import type { StairId } from './stairPlans';

/** Voxels [x0, x1), [z0, z1) and every height: the hall between the middles of its walls. */
export const PART = { x0: Math.round((85 - LIGHTFIELDS.manor.x0) / 0.25), x1: Math.round((95 - LIGHTFIELDS.manor.x0) / 0.25), z0: Math.round((84 - LIGHTFIELDS.manor.z0) / 0.25), z1: Math.round((98 - LIGHTFIELDS.manor.z0) / 0.25), ny: 22 };
const FILES = import.meta.glob<string>('./light/*.bin', { query: '?url', import: 'default', eager: true });
let done = '';
export async function studyLight(scene: THREE.Object3D, id: StairId): Promise<boolean> {
  const url = FILES[`./light/${id}.bin`]; if (!url) return false;
  const tex = fieldOf(scene), b = LIGHTFIELDS.manor, d = tex?.image.data as unknown as Uint8Array | undefined; if (!tex || !d) return false;
  const raw = new Uint8Array(await new Response((await (await fetch(url)).blob()).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), W = PART.x1 - PART.x0, H = PART.z1 - PART.z0; if (raw.length !== W * H * PART.ny * 4) throw new Error('study light: size');
  for (let c = 0, o = 0; c < 4; c++) for (let y = 0; y < PART.ny; y++) for (let z = 0; z < H; z++) for (let x = 0, v = 0; x < W; x++, o++) { v = x ? (v + raw[o]) & 255 : raw[o]; d[((y * b.nz + z + PART.z0) * b.nx + x + PART.x0) * 4 + c] = v; }
  tex.needsUpdate = true; done = id; return true;
}
export const lit = () => done;
/** The field's texture, as the materials of the scene know it. */
export function fieldOf(scene: THREE.Object3D): THREE.Data3DTexture | null {
  let t: THREE.Data3DTexture | null = null;
  scene.traverse((o) => { if (t) return; const m = [(o as THREE.Mesh).material].flat()[0] as THREE.Material & { defines?: Record<string, unknown> } | undefined; if (!m?.defines?.FLW_FIELD) return;
    const sh = { uniforms: {} as Record<string, { value: unknown }>, vertexShader: '', fragmentShader: '' }; try { m.onBeforeCompile(sh as never, null as never); } catch { return; } const v = sh.uniforms.flwFieldMap?.value as THREE.Data3DTexture | undefined; if (v && v.image.width > 1) t = v; });
  return t;
}

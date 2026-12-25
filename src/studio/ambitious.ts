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
export function finishLiving(r: THREE.WebGLRenderer, scene: THREE.Scene, dir: Room) {
  const use = dir !== 'A' && PROBE.on, lamps = scene.userData.livingLamps as THREE.PointLight[] | undefined;
  if (dir === 'C' && !lamps) scene.userData.livingLamps = LAMPS.map((l) => { const p = new THREE.PointLight('#ffc27a', 2.6, 6.5, 2); p.position.copy(v3(l.x, l.y, l.z)); p.castShadow = r.shadowMap.enabled; p.shadow.mapSize.set(512, 512); p.shadow.camera.near = 0.06; p.shadow.camera.far = 7; p.shadow.bias = -0.004; p.shadow.radius = 3; p.shadow.autoUpdate = false; p.shadow.needsUpdate = true; scene.add(p); return p; });
  for (const [i, p] of ((scene.userData.livingLamps as THREE.PointLight[] | undefined) ?? []).entries()) p.intensity = LAMPS[i].on() ? 2.6 : 0;
  if (dir === 'C') scene.traverse((o) => { const m = o as THREE.Mesh, d = (m.material as Lit | undefined)?.defines; if (m.isMesh && d && 'FLW_WOOD' in d) m.customDistanceMaterial = woodDistance; });
  scene.traverse((o) => { for (const m of [(o as THREE.Mesh).material].flat() as Lit[]) if (m?.defines && ('FLW_WOOD' in m.defines || 'FLW_METAL' in m.defines || 'FLW_GLAZE' in m.defines) && !(m as THREE.MeshDepthMaterial).isMeshDepthMaterial && !!m.defines.FLW_ENV !== use) { if (use) define(m, { FLW_ENV: 1 }); else { delete m.defines.FLW_ENV; m.needsUpdate = true; } } });
  if (!use) { ENV.map.value = ENV.none; return; }
  ENV.at.value.copy(v3(79.9, 1.45, 88.4)); ENV.lo.value.set(72.0, -0.1, -94.1); ENV.hi.value.set(85.2, 3.3, -80.0); ENV.map.value = ENV.none;
  const cam = new THREE.CubeCamera(0.1, 40, target); cam.position.copy(ENV.at.value); const hook = scene.onBeforeRender, tone = r.toneMapping; scene.onBeforeRender = () => {}; r.toneMapping = THREE.NoToneMapping; cam.update(r, scene); r.toneMapping = tone; scene.onBeforeRender = hook; ENV.map.value = target.texture;
}

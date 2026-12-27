// VIS-05A2: the glazed passage between vestibule and hall in other widths, over the finished world of the review build. The facade, the walls' places
// and the room behind them stay; the wall at z = 84 is made anew with another opening, and the two leaves of the existing door get another size.
import * as THREE from 'three';
import type { World } from '../interactions/world';
import { type Ctx, wall } from '../world/arch';
import { artMats } from '../world/artkit';
import { wainscot } from '../world/d3a';
import { OAK } from '../world/hallJoinery';
import { Batcher, boxMM, getKit } from '../world/kit';
import { CEIL, GF } from '../world/layout';
import { each } from './hallStudy';
import { type PassageId, PASSAGES } from './stairPlans';

const Z = 84, METAL = '#302b29', WIDE = 1.72; // leaves open to 158 degrees, back against the wall, instead of standing square in the vestibule at 92
/** The door system turns the pivot as it always did; the study only makes the same turn larger. */
const wide = (g: THREE.Object3D, k: number, shut: number) => { const e = g.rotation as THREE.Euler & { _y: number; _onChangeCallback: () => void }, y = e.y; Object.defineProperty(e, 'y', { configurable: true, get: () => shut + (e._y - shut) / k, set: (v: number) => { e._y = shut + (v - shut) * k; e._onChangeCallback(); } }); e.y = y; };
/** `into`: the leaves open into the hall instead of towards the front door; tried and dropped, see PASSAGES (stairPlans.ts). */
export function arrival(w: World, id: PassageId, into = false) {
  const p = PASSAGES[id]; if (id === 'G24') return null; // the passage as it is
  const clear = new Map<THREE.Material, THREE.Material>(), thin = (m: THREE.Material) => { let c = clear.get(m); if (!c) { c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.opacity = m.opacity * 0.4; clear.set(m, c); } return c; }; // clearer glass: two panes behind each other turned milky
  const b = new Batcher(), k = getKit(), K = k.M, M = artMats(), group = new THREE.Group(), scene = w.scene, col = w.col; group.name = 'arrivalStudy';
  const c = { b, k, chunk: 'study', col } as unknown as Ctx, o = { chunk: 'study', jitter: 0.02, uv: 1.1, shadow: false }, half = p.w / 2, oak = p.frame === 'eiken', bar = oak ? '#6a4527' : METAL, mat = oak ? M.timber : K.paint;
  const B = (m: THREE.Material, tone: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => boxMM(b, m, tone, x0, x1, y0, y1, z0, z1, o);
  // ---- the old wall with its frame, skirting and dado
  for (const q of col.colliders) if (q.kind === 'box' && q.minZ > 83.9 && q.maxZ < 84.1 && q.minX > 84.9 && q.maxX < 95.1 && q.minY >= GF - 0.01 && q.maxY <= CEIL + 0.01 && q.tag !== 'door.entranceHall') q.enabled = false;
  const doors = new Set<THREE.Object3D>(), leaves = scene.children.filter((g) => Math.abs(g.position.z + Z) < 0.001 && (Math.abs(g.position.x - 88.8) < 0.001 || Math.abs(g.position.x - 91.2) < 0.001) && Math.abs(g.position.y - GF) < 0.001); if (leaves.length !== 2) throw new Error(`foyer doors: ${leaves.length}`);
  for (const g of leaves) g.traverse((m) => doors.add(m)); const sw = w.byId.get('lamp.hallChandelier')!.obj; sw.traverse((m) => doors.add(m));
  /* hinges first: the wall's shapes are cut by place, and the leaves stand in it */ each(scene, [85.081, 94.919, GF + 0.004, CEIL - 0.004, 83.85, 84.15], (m) => !doors.has(m));
  // ---- the new one
  wall(c, 'x', Z, 85, 95, GF, CEIL, { t: 0.16, mat: K.plaster, color: '#f3e9d4', uv: 2.4, frameColor: bar, frameStyle: 'slim-metal', openings: [{ at: 90, w: p.w, h: 2.7 }] });
  const edge = half + (oak ? 0.16 : 0.1); wainscot(c, GF, [{ axis: 'x', f: 83.92, dir: -1, a0: 85.08, a1: 90 - edge }, { axis: 'x', f: 83.92, dir: -1, a0: 90 + edge, a1: 94.92 }, { axis: 'x', f: 84.08, dir: 1, a0: 85.08, a1: 90 - edge }, { axis: 'x', f: 84.08, dir: 1, a0: 90 + edge, a1: 94.92 }], OAK);
  // ---- fixed glass beside the doors and, if there is one, above them
  const top = GF + 2.7, head = GF + p.h, t = 0.032, side = half - p.leaf, pane = (x0: number, x1: number, y0: number, y1: number) => B(K.glass, '#f1dfc8', x0, x1, y0, y1, Z - 0.007, Z + 0.007);
  for (const s of [-1, 1]) { const a = 90 + s * p.leaf, e = 90 + s * half, [x0, x1] = [Math.min(a, e), Math.max(a, e)], jamb = 0.075;
    B(mat, bar, s < 0 ? a - jamb : a, s < 0 ? a : a + jamb, GF, top, Z - 0.05, Z + 0.05); // the post the leaf hangs on
    if (side < 0.2) continue; const plinth = oak ? 0.8 : 0.055, [g0, g1] = s < 0 ? [x0, x1 - jamb] : [x0 + jamb, x1];
    B(mat, bar, g0, g1, GF, GF + plinth, Z - t, Z + t); B(mat, bar, g0, g1, head - 0.05, head, Z - t, Z + t); pane(g0, g1, GF + plinth, head - 0.05);
    if (oak) { for (const q of [-1, 1]) B(M.timber, '#5a3a20', g0 + 0.09, g1 - 0.09, GF + 0.2, GF + plinth - 0.12, Z + q * t - 0.004, Z + q * t + 0.004); for (const y of [0.5, 1]) B(mat, bar, g0, g1, GF + plinth + (p.h - plinth - 0.05) * y / 1.5 - 0.012, GF + plinth + (p.h - plinth - 0.05) * y / 1.5 + 0.012, Z - 0.02, Z + 0.02); }
    w.visualPassThrough.add(col.addBox(x0, x1, Z - 0.07, Z + 0.07, GF, top, { occludes: true })); }
  if (p.h < 2.65) { B(mat, bar, 90 - half, 90 + half, head, head + 0.09, Z - 0.055, Z + 0.055); pane(90 - half, 90 + half, head + 0.09, top); for (const x of [90 - p.leaf / 2, 90, 90 + p.leaf / 2]) { B(mat, bar, x - 0.013, x + 0.013, head + 0.09, top, Z - 0.022, Z + 0.022); } w.visualPassThrough.add(col.addBox(90 - half, 90 + half, Z - 0.07, Z + 0.07, head, top, { occludes: true })); }
  if (oak) for (const q of [-1, 1]) { const f = Z + q * 0.08, [z0, z1] = q < 0 ? [f - 0.035, f] : [f, f + 0.035]; for (const s of [-1, 1]) { const x = 90 + s * (half + 0.075); B(M.timber, '#74482a', x - 0.075, x + 0.075, GF, top, z0, z1); } B(M.timber, '#74482a', 90 - half - 0.15, 90 + half + 0.15, top, top + 0.17, z0, z1); B(M.timber, '#5f3b22', 90 - half - 0.2, 90 + half + 0.2, top + 0.17, top + 0.215, q < 0 ? z0 - 0.035 : z0, q < 0 ? z1 : z1 + 0.035); }
  // ---- the doors themselves: same object, id, swing and saved state; other hinges and another size
  for (const [g, s] of leaves.map((g) => [g, g.position.x < 90 ? -1 : 1] as const)) { g.position.x = 90 + (into ? -s : s) * p.leaf; /* into the hall: each pivot turns the other way, so the two change places */ for (const leaf of g.children) { leaf.scale.set(p.leaf / 1.2, p.h / 2.7, 1); if (into) leaf.rotation.y = Math.PI; } if (oak) g.traverse((q) => { const m = q as THREE.Mesh, C = m.isMesh ? m.geometry.attributes.color as THREE.BufferAttribute | undefined : undefined; if (!C || [m.material].flat()[0].transparent) return; m.geometry = m.geometry.clone(); const T = new THREE.Color(bar), D = new THREE.BufferAttribute(new Float32Array(C.count * 3), 3); for (let i = 0; i < C.count; i++) D.setXYZ(i, T.r, T.g, T.b); m.geometry.setAttribute('color', D); }); g.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh && !Array.isArray(m.material) && m.material.transparent) m.material = thin(m.material); }); if (!into) wide(g, WIDE, s < 0 ? 0 : Math.PI); g.updateMatrixWorld(true); }
  for (const q of col.colliders) if (q.kind === 'box' && q.tag === 'door.entranceHall') { if (q.minX < 89) { q.minX = 90 - p.leaf; } else { q.maxX = 90 + p.leaf; } q.maxY = head; }
  if (half > 1.3) { sw.position.x = 90 + half + 0.42; sw.updateMatrixWorld(true); } // the light switch hung where glass comes
  b.build(group, false); for (const m of group.children as THREE.Mesh[]) { if (m.material === K.glass) m.material = thin(K.glass); m.userData.chunk = undefined; m.frustumCulled = false; } scene.add(group);
  return { switchX: +sw.position.x.toFixed(2), triangles: Math.round(group.children.reduce((n, m) => n + ((m as THREE.Mesh).geometry.index?.count ?? (m as THREE.Mesh).geometry.attributes.position.count) / 3, 0)), draws: group.children.length };
}

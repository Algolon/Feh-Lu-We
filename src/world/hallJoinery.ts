// FLW-VISUAL-EVOLUTION-01 — oak joinery of the vestibule and the entrance hall (concept art 01-entrance-hall).
// One datum line ties the arrival rooms together: the house's own dado (d3a wainscot, as in the dining room), carried on
// along the closed side of the stair; an oak frieze where the first floor meets the double-height east wall; beams and
// wall plates that give the hall ceiling a structure to hang the chandelier from.
// Visual only: no colliders (everything is ≤ 5 cm proud of a wall that already has one, or above head height), nothing
// in front of a door, plaque, painting, sconce or clue. All parts share the timber batch of the hall: 0 extra draw calls.
import * as THREE from 'three';
import type { Ctx } from './arch';
import { artMats } from './artkit';
import { joinery } from './furniture';
import { boxMM, v3 } from './kit';
import { wainscot, type WallRun } from './d3a';
import { CEIL, ENTRANCE_R02, GF, UCEIL, UF } from './layout';

export const OAK = '#7a5434';
const DADO = 0.8;
export const STAIR = { x: 93.05, z0: 86.5, z1: 95.5 };
/** Nosing line of the main stair at plan z. */
export const nosing = (z: number) => GF + (z - STAIR.z0) / (STAIR.z1 - STAIR.z0) * (UF - GF);

/** Wall runs (plan): between the frames of the existing openings. */
export const HALL_DADO: WallRun[] = [
  // entrance bay (ENT-R02): beside the front door, along its side walls and round the return into the vestibule
  { axis: 'x', f: 77.042, dir: 1, a0: 86.622, a1: 89.05 }, { axis: 'x', f: 77.042, dir: 1, a0: 90.95, a1: 93.378 },
  { axis: 'z', f: 86.622, dir: 1, a0: 77.042, a1: 80.54 }, { axis: 'z', f: 93.378, dir: -1, a0: 77.042, a1: 80.54 },
  { axis: 'x', f: 80.54, dir: 1, a0: 86.2, a1: 86.64 }, { axis: 'x', f: 80.54, dir: 1, a0: 93.36, a1: 93.8 },
  { axis: 'x', f: 80.424, dir: 1, a0: 85.08, a1: 86.2 }, { axis: 'x', f: 80.424, dir: 1, a0: 93.8, a1: 94.92 },
  // vestibule
  { axis: 'z', f: 85.08, dir: 1, a0: 80.5, a1: 83.92 }, { axis: 'z', f: 94.92, dir: -1, a0: 80.5, a1: 83.92 },
  { axis: 'x', f: 83.92, dir: -1, a0: 85.08, a1: 88.7 }, { axis: 'x', f: 83.92, dir: -1, a0: 91.3, a1: 94.92 },
  // hall
  { axis: 'z', f: 85.08, dir: 1, a0: 84.08, a1: 86.9 }, { axis: 'z', f: 85.08, dir: 1, a0: 90.1, a1: 97.92 },
  { axis: 'x', f: 84.08, dir: 1, a0: 85.08, a1: 88.7 }, { axis: 'x', f: 84.08, dir: 1, a0: 91.3, a1: 94.92 },
  { axis: 'x', f: 97.92, dir: -1, a0: 85.08, a1: 86.3 }, { axis: 'x', f: 97.92, dir: -1, a0: 90.7, a1: 94.92 },
];
export const HALL_BEAMS = [85.6, 87.8, 90, 92.2, 94.4]; // plan z; the chandelier (z 90) hangs from the middle one

export function buildHallJoinery(c: Ctx) {
  const M = artMats(), o = { chunk: c.chunk, uv: 1.1, jitter: 0.03, shadow: false };
  const B = (col: THREE.ColorRepresentation, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => boxMM(c.b, M.timber, col, x0, x1, y0, y1, z0, z1, o);
  wainscot(c, GF, HALL_DADO, OAK);

  // ---- closed side of the stair: the same dado, cut off by the pitch of the string
  const under = (z: number) => nosing(z) + 0.03; // lower edge of the stair string
  const dk = joinery.darker(OAK, 0.82), x = STAIR.x;
  const zD = STAIR.z0 + (DADO - 0.03) / (UF - GF) * (STAIR.z1 - STAIR.z0); // where the string clears the dado
  quadWall(c, M.timber, dk, x - 0.008, [[STAIR.z0 + 0.1, GF], [STAIR.z1, GF], [STAIR.z1, GF + DADO], [zD - 0.2, GF + DADO]]);
  B(joinery.darker(OAK, 0.7), x - 0.03, x, GF, GF + 0.15, STAIR.z0 + 0.34, STAIR.z1);
  B(OAK, x - 0.022, x, GF + 0.15, GF + 0.21, STAIR.z0 + 0.52, STAIR.z1);
  B(OAK, x - 0.022, x, GF + DADO - 0.14, GF + DADO - 0.04, zD, STAIR.z1);
  B(joinery.darker(OAK, 0.9), x - 0.045, x, GF + DADO - 0.04, GF + DADO, zD, STAIR.z1);
  for (let z = STAIR.z1 - 0.07; z > STAIR.z0 + 0.8; z -= 0.62) B(OAK, x - 0.022, x, GF + 0.21, Math.min(GF + DADO - 0.14, under(z) - 0.02), z, z + 0.07);

  // ---- frieze: the first floor's edge, carried round the double-height wall above the stair
  const fr = (z0: number, z1: number) => {
    B(joinery.darker(OAK, 0.86), 94.85, 94.92, CEIL - 0.13, UF + 0.02, z0, z1);
    B(OAK, 94.82, 94.92, UF + 0.02, UF + 0.07, z0, z1);
    B(OAK, 94.83, 94.92, CEIL - 0.17, CEIL - 0.13, z0, z1);
  };
  fr(84.08, STAIR.z1 - 0.55);

  // ---- ceiling: beams on wall plates, chamfered by a darker soffit board
  const top = UCEIL + 0.01, X0 = 85.08, X1 = 94.92;
  for (const z of HALL_BEAMS) {
    B(OAK, X0, X1, UCEIL - 0.22, top, z - 0.1, z + 0.1);
    B(joinery.darker(OAK, 0.85), X0, X1, UCEIL - 0.04, top, z - 0.15, z + 0.15); // seat moulding against the plaster
  }
  for (const [a, b] of [[X0, X0 + 0.12], [X1 - 0.12, X1]]) B(joinery.darker(OAK, 0.92), a, b, UCEIL - 0.2, top, ENTRANCE_R02.joinZ, 97);
}

/** A vertical polygon in the plane x = const, facing west. pts: [plan z, y], counter-clockwise seen from the west. */
function quadWall(c: Ctx, mat: THREE.Material, col: THREE.ColorRepresentation, x: number, pts: [number, number][]) {
  const g = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [], nor: number[] = [];
  for (let i = 1; i < pts.length - 1; i++) for (const [z, y] of [pts[0], pts[i], pts[i + 1]]) {
    const p = v3(x, y, z); pos.push(p.x, p.y, p.z); uv.push(z / 1.1, y / 1.1); nor.push(-1, 0, 0);
  }
  // seen from the west (−x), plan north is to the left: pts run counter-clockwise when wound north-first
  for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; }
  for (let i = 0; i < uv.length; i += 6) for (let k = 0; k < 2; k++) { const t = uv[i + 2 + k]; uv[i + 2 + k] = uv[i + 4 + k]; uv[i + 4 + k] = t; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  c.b.add(mat, g, new THREE.Matrix4(), col, c.chunk, false, 0);
  g.dispose();
}

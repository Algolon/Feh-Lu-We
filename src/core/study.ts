// VIS-02 studies: empty hooks in the shared generators. Production never fills them; only the review build does
// (src/studio/). An empty hook costs one comparison while the world is built and nothing per frame.
import type * as THREE from 'three';
import type { Ctx } from '../world/arch';

export interface Part { mat: THREE.Material; geo: THREE.BufferGeometry; color: THREE.ColorRepresentation }
export const STUDY: {
  /** Every part of every asset passes here on its way into a merged batch. */
  part: ((mat: THREE.Material, geo: THREE.BufferGeometry, m: THREE.Matrix4, color: THREE.ColorRepresentation) => Part | null) | null;
  /** Return true when the study built the piece itself. */
  armchair: ((c: Ctx, x: number, z: number, y0: number, yaw: number, width: number, depth: number, color: string) => boolean) | null;
  bookcase: ((c: Ctx, x: number, z: number, y0: number, yaw: number, w: number, h: number, depth: number, palette: string, mix: 'library' | 'living') => boolean) | null;
  newel: ((c: Ctx, x: number, y: number, z: number, color: THREE.ColorRepresentation, h: number) => boolean) | null;
} = { part: null, armchair: null, bookcase: null, newel: null };

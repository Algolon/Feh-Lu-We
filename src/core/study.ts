// VIS-02 studies: empty hooks in the shared generators. Production never fills them; only the review build does
// (src/studio/). An empty hook costs one comparison while the world is built and nothing per frame.
import type * as THREE from 'three';
import type { Ctx } from '../world/arch';
import type { World, GameApi } from '../interactions/world';
import type { ContactShadows } from '../world/artkit';

export interface Part { mat: THREE.Material; geo: THREE.BufferGeometry; color: THREE.ColorRepresentation }
export const STUDY: {
  /** Every part of every asset passes here on its way into a merged batch. */
  part: ((mat: THREE.Material, geo: THREE.BufferGeometry, m: THREE.Matrix4, color: THREE.ColorRepresentation) => Part | null) | null;
  /** Return true when the study built the piece itself. */
  armchair: ((c: Ctx, x: number, z: number, y0: number, yaw: number, width: number, depth: number, color: string) => boolean) | null;
  bookcase: ((c: Ctx, x: number, z: number, y0: number, yaw: number, w: number, h: number, depth: number, palette: string, mix: 'library' | 'living') => boolean) | null;
  newel: ((c: Ctx, x: number, y: number, z: number, color: THREE.ColorRepresentation, h: number) => boolean) | null;
  /** VIS-02E: the living room's furniture, curtains and joinery. Colliders, clues, lamp and painting stay in livingRoomV2. */
  living: ((w: World, g: GameApi, c: Ctx, sh: ContactShadows, onFloor: (x: number, z: number) => number) => void) | null;
  /** VIS-02H: `living` brings its own layout too: rug, seats, tables, beams and their colliders. */
  livingOwn: boolean;
  /** VIS-02H: return true when the study built the living room's surround, firebox and hearth (same footprint, shelf and mantel slots); gets back the flames to show and hide. */
  hearth: ((w: World, g: GameApi, c: Ctx, sh: ContactShadows, o: { x: number; z: number; y: number; facing: number; ceil: number; chunk: string }) => THREE.Object3D) | null;
} = { part: null, armchair: null, bookcase: null, newel: null, living: null, livingOwn: false, hearth: null };

// VIS-02 studies: empty hooks in the shared generators. Production never fills them; only the review build does
// (src/studio/). An empty hook costs one comparison while the world is built and nothing per frame.
import type * as THREE from 'three';
import type { Ctx } from '../world/arch';
import type { World, GameApi } from '../interactions/world';
import type { ContactShadows } from '../world/artkit';
import type { Batcher } from '../world/kit';
import type { LampModel } from '../world/furniture';

export interface Part { mat: THREE.Material; geo: THREE.BufferGeometry; color: THREE.ColorRepresentation; /** in another batch than the generator asked for */ shadow?: boolean }
export interface BackStudy {
  /** Opening between landing and rear nook, and where the painting beside it hangs. */ nook: { at: number; w: number; h: number }; art: number;
  /** Opening to the billiard room; the door in it keeps its id, place and width. */ billiard: { at: number; w: number; h: number; leaf?: (b: Batcher) => void; /** the garden is drawn behind the closed glass too */ clear?: boolean };
  /** Bench, wall lamp, rug and the landing's lamp are placed by `room`; gets the landing's lamp back, same switch and name. */
  room: (w: World, g: GameApi, c: Ctx) => void; landing: (w: World, g: GameApi, c: Ctx) => { x: number; z: number; /** a lamp less bright than the game's */ dim?: number };
  /** VIS-06B/C: the chair by the window behind the landing, in place of the game's. */ rear?: (w: World, g: GameApi, c: Ctx) => void;
  /** Colour of the casings of both openings, and of the two pale doors. */ frame?: string; doors?: { wc: string; bath: string; leaf?: (b: Batcher, color: string) => void }; /** its own floor and its own light field */ tiled?: boolean; /** boards of the landing */ boards?: string;
}
export interface HallStudy {
  /** Floor, passage, stair, gallery, joinery. */ structure: (w: World, g: GameApi, c: Ctx) => void;
  /** What stands and hangs there, in place of what the production hall has at the same places. */ room: (w: World, g: GameApi, c: Ctx) => void;
  /** One leaf of the foyer door, hinge at x = 0. */ leaf: (b: Batcher) => void;
  /** VIS-05F: the red of the shopping crates in the hall. */ crate?: string;
  /** VIS-05F: its lamps are drawn by the hall itself, each with its own switch. */ fixed?: boolean;
  /** Its part of the light field, computed with this hall standing there. */ field: (data: Uint8Array, box: { x0: number; z0: number; nx: number; nz: number }) => Promise<void>;
  /** The hall's chandelier; same switch, same name. */ crown: (w: World, c: Ctx) => LampModel;
  /** Commode and other pieces that stay: their wood. */ wood: string;
  /** VIS-06A, studies only: back hall and landing in one of three directions. null = both rooms as they are. */ back?: BackStudy | null;
}
/** VIS-07, studies only: what stands in the billiard room and on the gallery over the front door. Panel, sketches, doors and the lamp's name and switch stay the game's. */
export interface BilliardStudy {
  room: (w: World, g: GameApi, c: Ctx) => void; /** in place of the standing lamp; same switch */ lamp: (w: World, c: Ctx) => LampModel; /** it hangs over the table: no pool of light on the floor, and less of it */ over: boolean;
  /** in place of the table upstairs */ gallery: (c: Ctx) => void;
  /** VIS-07B: another garden front for that room: its door on the axis of the house, larger windows. Null = the front as it is. */ facade?: FacadeStudy | null;
  /** VIS-07B: everything that belongs to the table hangs beside the table: panel, sketches, lamp and switch. */ upstairs?: { panel: [x: number, y: number, z: number, yaw: number]; sketches: [x: number, y: number, z: number, yaw: number]; build: (w: World, g: GameApi, c: Ctx) => void } | null;
}
export interface FacadeStudy {
  /** The garden door keeps its id and its saved state. `h`: top of the opening, with the light over it. */ door: { at: number; w: number; h: number };
  /** In place of the one window. Heights from the foot of the wall. */ windows: { at: number; w: number; sill: number; h: number }[];
  /** Light versions of the rooms that show through it, once the house stands. */ afar?: (w: World) => void;
  /** Does the opening cut the plinth? */ low: boolean;
  /** Joinery, glass, reveals and stone round the openings, and the door; `inner`: the batches of the rooms. */ build: (w: World, g: GameApi, c: Ctx, inner: Ctx) => void;
}
export const STUDY: {
  /** VIS-07 */ billiard: BilliardStudy | null;
  /** Every part of every asset passes here on its way into a merged batch. */
  part: ((mat: THREE.Material, geo: THREE.BufferGeometry, m: THREE.Matrix4, color: THREE.ColorRepresentation, chunk?: string) => Part | null) | null;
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
  /** VIS-04A: a pot plant about to be placed; return true when the study put its own there. Colliders are not its business. */
  plant: ((c: Ctx, x: number, z: number, y: number, family: string, scale: number) => boolean) | null;
  /** VIS-03C: this version knows the living room's daylight (world/lightField.ts ROOM_DAY). */
  day: boolean;
  /** VIS-03F: this version hangs FLW-D2-026 in another place in the same room itself. */
  artOwn: boolean;
  /** VIS-05B: the definitive hall (world/hallPlan.ts). When filled, the house is built with it from the start: the old stair, passage, floor and railings are never made. */
  hall: HallStudy | null;
} = { billiard: null, hall: null, plant: null, artOwn: false, day: false, part: null, armchair: null, bookcase: null, newel: null, living: null, livingOwn: false, hearth: null };

/**
 * VIS-02J: rooms whose merged shapes come from a file when somebody is on the way there (world/roomFiles.ts). Empty in the
 * ordinary game. The generators of such a room still run at the start, for everything play depends on: colliders, puzzles,
 * lamps, switches. Only what they hand to the batcher is left out.
 */
export const LATER: {
  /** For every part: undefined = make it now; a number = leave it out, and this is the batcher's jitter seed after the room. */
  skip: ((chunk: string, mat: THREE.Material) => number | undefined) | null;
  /** The generators may skip the work on the shapes too. */
  dry: (chunk: string) => boolean;
  idle: boolean;
  /** The batcher is done: put the empty meshes of the rooms it left out in the scene. */
  place: ((parent: THREE.Object3D, chunks: Set<string>) => void) | null;
  /** The estate is finished. */
  start: ((w: World, g: GameApi) => void) | null;
  /** While the files are being made (studio/roomBake.ts). */
  part: ((chunk: string, raw: THREE.Material, geo: THREE.BufferGeometry, m: THREE.Matrix4, color: THREE.Color, seed: number, mat: THREE.Material) => void) | null;
  built: ((mesh: THREE.Mesh) => void) | null;
} = { skip: null, dry: () => false, idle: false, place: null, start: null, part: null, built: null };

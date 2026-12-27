// VIS-05B: the definitive hall in plain measurements, plan metres. One source for what is drawn (studio/hall.ts), what is walked on, where a saved
// game that stood on the old stair continues, the tests and the drawings. No three.js in here. Stair D of VIS-05A2, passage G34b.
import { GF, UF } from './layout';

/** face of the east wall, edge of the upper landing, floor to floor */
const E = 94.92, TOP = 95.5, N = 19, RISE = (UF - GF) / N, GOING = 0.29;
export const HALL = {
  e: E, top: TOP, risers: N, rise: RISE, going: GOING,
  /** open side of the oak flight */ x0: 93.12, /** its first riser */ z0: TOP - 15 * GOING, /** risers of stone, risers of oak */ stone: 3, oak: 16,
  /** the low landing; the two steps below it go round it */ landing: { x0: 92.72, z0: TOP - 15 * GOING - 1.35, z1: TOP - 15 * GOING, y: GF + 3 * RISE }, /** radius of its corners */ r: 0.32,
  /** free wall between the dining room's door and the first step */ free: [86.2, TOP - 15 * GOING - 1.35 - 2 * GOING] as const,
  passage: { x: 90, z: 84, /** opening */ w: 3.4, h: 2.7, /** one leaf */ leaf: 1.2, leafH: 2.28, /** open: back against the glass and the wall beside it */ open: 2.75 },
  rug: [88.6, 91.4, 86.3, 92.0] as const, /** the light switch, clear of the new glass */ switchX: 92.12,
  cupboard: [94.44, 95.2] as const,
} as const;
/** Nosing line of the oak flight. */
export const nosing = (z: number) => HALL.landing.y + RISE + (z - HALL.z0) / GOING * RISE;
/** Height somebody stands at on the oak flight (the slope that is walked on). */
export const slope = (z: number) => HALL.landing.y + (z - (HALL.z0 - GOING)) / GOING * RISE;
/** Outline of a stone step: how far it lies outside the landing, and its height. 0 = first step … 2 = landing. */
export const step = (i: number) => ({ off: (2 - i) * GOING, y: GF + RISE * (i + 1), r: HALL.r + (2 - i) * GOING });

/** The stair of the production version. */
export const OLD_STAIR = { x0: 93.05, x1: E, z0: 86.5, z1: TOP };
export interface Spot { x: number; y: number; z: number }
/** Somebody saved the game on the old stair: the same height on the new one, or the floor in front of it. null: did not stand there. */
export function offOldStair(p: Spot): Spot | null {
  const o = OLD_STAIR; if (p.x < o.x0 - 0.35 || p.x > o.x1 + 0.1 || p.z < o.z0 - 0.3 || p.z > o.z1 + 0.05 || p.y > UF + 0.15 || p.y < GF - 0.1) return null;
  const mid = (HALL.x0 + E) / 2;
  if (p.y > UF - 0.1) return { x: mid, y: UF, z: 96.3 };
  if (p.y < GF + 0.25) return { x: 91.6, y: GF, z: 88.6 };
  if (p.y < HALL.landing.y + 0.05) return { x: mid, y: HALL.landing.y, z: (HALL.landing.z0 + HALL.landing.z1) / 2 };
  const z = HALL.z0 - GOING + (p.y - HALL.landing.y) / RISE * GOING; return { x: mid, y: slope(z), z };
}

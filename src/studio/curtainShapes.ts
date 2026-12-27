// VIS-04B: the four ways a curtain hangs, for scripts/assets/curtains.mjs (which lets them fall) and for the room (rings, places). Pure numbers.
// Metres in the window's own space: x from the middle of the window outwards, y above the floor, wall at z = 0, room towards −z.
export const RAIL = { y: 2.73, z: -0.15 }, TOP = 2.695, /** the file counts height from here: its numbers reach 1.6 m either way */ MID = 1.35;
/** x0, wide: where on the rail and how far it was drawn together; cloth: its real width; extra: how much of it lies on the floor; seed: how a hand left it. */
export const SHAPES = [
  { id: 0, x0: 0.70, wide: 0.40, cloth: 1.02, pleats: 5, extra: 0.012, seed: 3 },
  { id: 1, x0: 0.72, wide: 0.36, cloth: 1.00, pleats: 5, extra: 0.02, seed: 11 },
  { id: 2, x0: 0.69, wide: 0.43, cloth: 1.06, pleats: 5, extra: 0.006, seed: 23 },
  { id: 3, x0: 0.71, wide: 0.38, cloth: 1.04, pleats: 5, extra: 0.016, seed: 37 },
] as const;
/** The five windows of the living room: which one hangs left and which right. Never twice the same pair, and no window with twins. */
export const PAIRS = [[2, 1], [0, 3], [1, 3], [0, 2], [3, 1]] as const;
export const ringsOf = (k: number) => { const s = SHAPES[k]; return Array.from({ length: s.pleats }, (_, i) => s.x0 + (i + 0.5) * s.wide / s.pleats); };

// VIS-04B: where every budget is measured, from now on the same for each version and each room. Plan metres [x, z, height of the floor].
// Used by scripts/bench.mjs (counts) and scripts/occlusion-check.mjs (compares pictures), so both speak about the same places.
// Changing anything here makes new numbers impossible to compare with older ones: raise PROTOCOL and say so in the report.
export const PROTOCOL = 1;
export const GROUND = 0.15, UPPER = 3.35, ATTIC = 6.55;
const H = GROUND;
/** Eight looks that were the heaviest in E+. [name]: [where, what is looked at] */
export const FIXED = { overzicht: [[84.2, 81.2, H], [76, 1.2, 93]], zuidwest: [[73.3, 81.4, H], [80, 1.25, 94]], haard: [[78.2, 88.9, H], [79, 1.3, 95]], boog: [[84.0, 88.5, H], [77, 1.3, 94]], bibliotheek: [[79.0, 97.5, H], [79, 1.3, 86]], bibliotheekdiep: [[82, 101, H], [78.6, 1.3, 90]], hal: [[88.5, 88.6, H], [78, 1.2, 88]], halnoord: [[89.5, 91, H], [83, 1.2, 87.5]] };
/** Rooms on both floors; chance places in the part where one can stand. A new room: add a line at the END, never in between (the places come from one row of chance numbers). */
export const ROOMS = [['living', 72.9, 84.5, 80.9, 93.5, H], ['library', 72.9, 84.5, 94.5, 109, H], ['hall', 85.5, 94.5, 84.5, 97.5, H], ['foyer', 87, 93, 77.5, 83.5, H], ['lobby', 85.5, 91.5, 98.5, 103.5, H], ['billiard', 85.5, 94.5, 105.2, 109, H], ['dining', 95.6, 107, 81, 91.5, H], ['kitchen', 95.6, 107, 92.6, 109, H], ['corridor', 108.5, 115, 101.5, 103.5, H], ['workshop', 108.5, 115, 93, 100.5, H], ['gallery', 85.5, 94.5, 77.5, 83.5, UPPER], ['walkway', 85.4, 86.4, 84.5, 95, UPPER], ['landing', 85.5, 94.5, 96, 103.5, UPPER], ['reis', 73, 84.5, 81, 86, UPPER], ['sterren', 73, 84.5, 87.4, 93.4, UPPER], ['libGallery', 83.6, 84.6, 95, 107, UPPER], ['ucorr', 95.6, 107, 96.4, 98.2, UPPER], ['study', 95.6, 100.8, 81, 95.4, UPPER], ['attic', 81, 94, 93, 103, ATTIC]];
/** Thirteen places round the house, eight directions each. */
export const OUTDOORS = [['voorplein', 90, 62], ['oprit', 90, 30], ['west', 60, 88], ['zuidwest', 64, 72], ['noordwest', 62, 112], ['noord', 90, 125], ['noordoost', 118, 120], ['oost', 130, 95], ['zuidoost', 118, 70], ['tuin', 50, 60], ['serre', 122, 88], ['achterdeur', 84, 113], ['gevel', 80, 78]];
/** Which doors stand open: none, the one between living room and library, all. */
export const DOORS = { dicht: [], bieb: ['door.livLib'], alle: null };
/** A minute through hall, living room, library and back. Doors by name, `spin` = once round on the spot. */
export const WALK = [[90, 82.6], [90, 85.4], [87.6, 88.4], [82.6, 88], [79, 91], ['door.livLib', 1], [79, 96.5], [82, 101], ['door.library', 1], [87, 101], ['door.livLib', 0], [88.5, 96], [90, 90], ['spin'], [87, 88.4], [82, 88.2], ['spin'], [79.2, 91], ['door.livLib', 1], ['spin'], [79, 98]];
/** From the forecourt to the door, in and out again, along the west front and round the back. */
export const WALK_OUT = [[90, 62], [90, 74], ['spin'], [90, 82.6], [90, 85.4], [87.6, 88.4], ['spin'], [90, 85.4], ['door.entranceHall', 0], ['door.entranceHall', 1], [90, 74], [80, 74], [66, 74], [63, 92], ['spin'], [63, 114], [84, 114], ['spin'], [100, 118]];

export const fixed = () => Object.entries(FIXED).map(([n, [at, look]]) => [n, at, look]);
/** n places per room, always the same ones. */
export function chance(n) {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, V = [];
  for (const [k, x0, x1, z0, z1, y] of ROOMS) for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), a = rnd() * Math.PI * 2, e = (rnd() - 0.6) * 1.6; V.push([k + i, [+x.toFixed(2), +z.toFixed(2), y], [x + Math.sin(a) * 6, y + 1.65 + e * 2, z + Math.cos(a) * 6]]); }
  return V;
}

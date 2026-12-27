// VIS-05A: the main stair, three spatial studies (C in two forms) as plain measurements in plan metres. One source for what is drawn, what is
// walked on (stairStudy.ts), the tests and the plan and section drawings. No three.js in here.
import { GF, UF } from '../world/layout';

export type StairId = 'A' | 'B' | 'C' | 'C2';
/** `from`: the first riser; every riser but the last has a tread behind it, the last one meets the next landing or floor. side: the two edges across. */
export interface Flight { axis: 'x' | 'z'; dir: 1 | -1; from: number; risers: number; going: number; side: [number, number]; y0: number; rise: number; /** open edges, across */ open: ('lo' | 'hi')[]; /** treads that run on past the open side at the foot */ flare: number }
export interface Deck { x0: number; x1: number; z0: number; z1: number; y: number }
export interface Guard { axis: 'x' | 'z'; at: number; a0: number; a1: number; y: number }
export interface StairPlan {
  id: StairId; name: string; flights: Flight[]; landings: Deck[]; /** new floor at gallery height */ deck: Deck | null; /** level balustrades: landings and gallery edge */ guards: Guard[];
  /** solid wall under the gallery edge */ wall: { x0: number; x1: number; z: number } | null; /** post under the gallery edge */ post: number;
  /** free length of the east wall between the dining room and the stair */ freeWall: [number, number]; /** walked by the tests, up; the first point is in front of the foot */ way: [number, number][]; /** half way up, for the camera */ half: [number, number, number];
}
const E = 94.92, TOP = 95.5, H = UF - GF; // face of the east wall, edge of the upper landing, floor to floor
export const OLD = { x0: 93.05, x1: E, z0: 86.5, z1: TOP, risers: 18 };
export const run = (f: Flight) => (f.risers - 1) * f.going;
export const end = (f: Flight) => f.from + f.dir * run(f);
export const topOf = (f: Flight) => f.y0 + f.risers * f.rise;
/** Nosing line of a flight at a point along it. */
export const nose = (f: Flight, a: number) => f.y0 + f.rise + (a - f.from) * f.dir / f.going * f.rise;
const cut = (...open: [number, number][]) => { let at = 86.8; const g: Guard[] = []; for (const [a, b] of open) { if (a > at + 0.05) g.push({ axis: 'x', at: TOP, a0: at, a1: a, y: UF }); at = b; } if (at < E - 0.05) g.push({ axis: 'x', at: TOP, a0: at, a1: E, y: UF }); return g; };

const A = (): StairPlan => { // the old place, the old width; two short flights with a landing between them instead of one long slope
  const n = 20, rise = H / n, going = 0.3, x: [number, number] = [OLD.x0, E], L = 1.4, z1 = TOP - 9 * going, z0 = z1 - L - 9 * going;
  return { id: 'A', name: 'A. Behoudend', landings: [{ x0: x[0], x1: E, z0: z1 - L, z1, y: GF + 10 * rise }], deck: null, wall: null, post: x[0],
    flights: [{ axis: 'z', dir: 1, from: z0, risers: 10, going, side: x, y0: GF, rise, open: ['lo'], flare: 0 }, { axis: 'z', dir: 1, from: z1, risers: 10, going, side: x, y0: GF + 10 * rise, rise, open: ['lo'], flare: 0 }],
    guards: [{ axis: 'z', at: x[0], a0: z1 - L, a1: z1, y: GF + 10 * rise }, ...cut([x[0], E])], freeWall: [86.2, z0], way: [[90, 86.6], [94, z0 - 0.8], [94, 96.3]], half: [94, z1 - L / 2, GF + 10 * rise] };
};
const B = (): StairPlan => { // one straight flight of a real slope, wider, its first treads turned out into the hall
  const n = 19, rise = H / n, going = 0.29, x: [number, number] = [E - 2.2, E], z0 = TOP - 18 * going;
  return { id: 'B', name: 'B. Representatief', landings: [], deck: null, wall: null, post: x[0], flights: [{ axis: 'z', dir: 1, from: z0, risers: n, going, side: x, y0: GF, rise, open: ['lo'], flare: 2 }],
    guards: cut([x[0], E]), freeWall: [86.2, z0], way: [[90, 88], [93.7, z0 - 0.8], [93.8, 96.3]], half: [93.8, z0 + 9 * going, GF + 9.5 * rise] };
};
const C = (): StairPlan => { // as in the concept art: up along the wall to a landing, then a quarter turn left to the gallery
  const n = 19, rise = H / n, going = 0.29, w = 1.5, d = 1.4, x0 = E - w, z1 = TOP - d, y = GF + 11 * rise, xe = x0 - 7 * going, deck: Deck = { x0: xe - 1.4, x1: xe, z0: z1, z1: TOP, y: UF };
  return { id: 'C', name: 'C. Landhuis', landings: [{ x0, x1: E, z0: z1, z1: TOP, y }], deck, wall: { x0: xe, x1: E, z: TOP }, post: xe,
    flights: [{ axis: 'z', dir: 1, from: z1 - 10 * going, risers: 11, going, side: [x0, E], y0: GF, rise, open: ['lo'], flare: 2 }, { axis: 'x', dir: -1, from: x0, risers: 8, going, side: [z1, TOP], y0: y, rise, open: ['lo'], flare: 0 }],
    guards: [{ axis: 'z', at: deck.x0, a0: z1, a1: TOP, y: UF }, { axis: 'x', at: z1, a0: deck.x0, a1: xe, y: UF }, ...cut([deck.x0, xe])],
    freeWall: [86.2, z1 - 10 * going], way: [[90, 88.4], [94.1, z1 - 10 * going - 0.8], [94.17, 94.8], [deck.x0 + 0.7, 94.8], [deck.x0 + 0.7, 96.6]], half: [94.17, 94.8, y] };
};
const C2 = (): StairPlan => { // the turn at the foot: a few steps towards the wall, a landing, then up along it
  const n = 19, rise = H / n, going = 0.29, w = 1.5, x0 = E - 1.6, z2 = TOP - 12 * going, z1 = z2 - w, y = GF + 6 * rise, xs = x0 - 5 * going;
  return { id: 'C2', name: 'C2. Kwart onderaan', landings: [{ x0, x1: E, z0: z1, z1: z2, y }], deck: null, wall: null, post: x0,
    flights: [{ axis: 'x', dir: 1, from: xs, risers: 6, going, side: [z1, z2], y0: GF, rise, open: ['lo', 'hi'], flare: 0 }, { axis: 'z', dir: 1, from: z2, risers: 13, going, side: [x0, E], y0: y, rise, open: ['lo'], flare: 0 }],
    guards: [{ axis: 'x', at: z1, a0: x0, a1: E, y }, ...cut([x0, E])], freeWall: [86.2, z1], way: [[90, 88.4], [xs - 0.8, z1 + w / 2], [94.12, z1 + w / 2], [94.12, 96.3]], half: [94.12, z1 + w / 2, y] };
};
export const stairPlan = (id: StairId): StairPlan => ({ A, B, C, C2 })[id]();
export const STAIR_IDS: StairId[] = ['A', 'B', 'C', 'C2'];
/** The figures a stair is judged by. */
export const figures = (p: StairPlan) => { const f = p.flights[0], g = Math.atan2(f.rise, f.going) * 180 / Math.PI, all = [...p.flights.flatMap((q) => (q.axis === 'z' ? [q.from, end(q)] : q.side)), ...p.landings.flatMap((l) => [l.z0, l.z1])];
  return { risers: p.flights.reduce((n, q) => n + q.risers, 0), rise: f.rise * 100, going: f.going * 100, step: 200 * f.rise + 100 * f.going, slope: g, width: f.side[1] - f.side[0], z0: Math.min(...all), free: p.freeWall[1] - p.freeWall[0] }; };
/** Where somebody who was on the old slope belongs on another stair: the same height, or the floor in front of it. Proposal for the save migration. */
export function moved(p: StairPlan, pose: { x: number; y: number; z: number }): { x: number; y: number; z: number } | null {
  if (pose.x < OLD.x0 - 0.35 || pose.x > OLD.x1 || pose.z < OLD.z0 - 0.3 || pose.z > OLD.z1 || pose.y > UF + 0.1 || pose.y < GF - 0.1) return null; // was not on it
  if (pose.y > UF - 0.1) { const [x, z] = p.way.at(-1)!; return { x, y: UF, z }; } // as good as upstairs
  if (pose.y < GF + 0.25) return { x: p.way[1][0], y: GF, z: p.way[1][1] };
  const at = p.flights.find((f) => pose.y < topOf(f)) ?? p.flights.at(-1)!, a = at.from + at.dir * Math.max(0, Math.min(run(at), (pose.y - at.y0 - at.rise) / at.rise * at.going)), mid = (at.side[0] + at.side[1]) / 2, y = at.y0 + ((a - at.from) * at.dir + at.going) / (run(at) + at.going) * (topOf(at) - at.y0);
  return at.axis === 'z' ? { x: mid, y, z: a } : { x: a, y, z: mid };
}

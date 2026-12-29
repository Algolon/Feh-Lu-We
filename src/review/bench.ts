// VIS-01B — measuring, without the display's refresh rate in the way.
//   cost   the frame loop is stopped and the same frame is drawn again and again; a one-pixel read-back after each frame
//          makes the GPU finish it. Gives milliseconds per frame even on a phone that shows every version at 60 FPS.
//   route  a fixed camera flight in the normal frame loop: what the player notices (FPS, hitches).
import * as THREE from 'three';
import type { Game } from '../core/game';
import { LEAN, VE } from '../core/artflags';
import { getKit } from '../world/kit';
import { applyChoice, CHOICE, FAMILIES, REFINED, type Curtain, type Dir, type Family, type Room } from '../studio/variants';
import { finishLiving, showProbe, useProbe } from '../studio/ambitious';
import { loadForged } from '../studio/forged';
import { loadFabric, FABRIC } from '../studio/fabric';
import { loadCurtains, loadSoft } from '../studio/soft';
import { loadPack } from '../studio/pack';
import { loadWood } from '../studio/wood';
import { loadLamps } from '../studio/lampmap';
import { loadHeerd, heerdLater } from '../studio/heerdArt';
import { loadDay } from '../studio/daymap';
import { loadPrints, printsLater } from '../studio/prints';
import { NAMED, roomsLater } from '../world/roomFiles';
import { firstDraws } from '../world/firstDraws';
import { COMPACT } from '../world/compact';
import { OCCLUSION, occlusion } from '../world/occlusion';
import { TIGHT } from '../world/tight';
import { NearFirst } from '../core/nearFirst';
import { probeOf, roomsOf } from '../studio/roomPilot';
import { studyMaterials } from '../studio/variants';
import { picture } from '../studio/place';
import type { HallPick } from '../studio/hall';
import type { SalonId } from '../studio/salon';
import { loadSeasons } from '../studio/hallRoom';
import { loadBirches } from '../studio/back';

export type Cfg = { name: string; field: boolean; relief: boolean; sheen: boolean; joinery: boolean; lean: boolean; study?: Study; /** VIS-05F: the measures of world/tight.ts */ tight?: boolean; /** VIS-05G: opaque parts from near to far (core/nearFirst.ts); goes along with `tight` unless said */ near?: boolean };
/** VIS-02 directions on top of the pilot; what is left out stays as in production. */
export type Study = Partial<{ material: Dir; armchair: Dir; bookcase: Dir; newel: Dir; living: Room; lamps: boolean; q: number; /** VIS-04A, only with living 'E+' */ assets: readonly Family[] | null; /** VIS-04B, with assets */ curtain: Curtain | null; ceiling: boolean; sheet: number; /** VIS-05B…E: the definitive hall */ hall: HallPick | null; /** VIS-07: a direction for the billiard room */ salon: SalonId | null }>;
const HOUSE: Study = { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'E+', assets: FAMILIES, curtain: 'B', q: 0.4 };
const PILOT = { field: true, relief: true, sheen: true, joinery: true, lean: true };
export const CONFIGS = {
  A: { name: 'Huidige versie', field: false, relief: false, sheen: false, joinery: false, lean: true },
  B: { name: 'Pilot', field: true, relief: true, sheen: true, joinery: true, lean: true },
  B0: { name: 'Pilot, eerste shaders', field: true, relief: true, sheen: true, joinery: true, lean: false },
  F: { name: 'Alleen lichtveld', field: true, relief: false, sheen: false, joinery: false, lean: true },
  R: { name: 'Alleen reliëf', field: false, relief: true, sheen: false, joinery: false, lean: true },
  S: { name: 'Alleen glans', field: false, relief: false, sheen: true, joinery: false, lean: true },
  J: { name: 'Alleen timmerwerk', field: false, relief: false, sheen: false, joinery: true, lean: true },
  MB: { ...PILOT, name: 'Pilot + hout B', study: { material: 'B' } },
  MC: { ...PILOT, name: 'Pilot + materialen C', study: { material: 'C' } },
  GB: { ...PILOT, name: 'Pilot + vormen B', study: { armchair: 'B', bookcase: 'B', newel: 'B' } },
  GC: { ...PILOT, name: 'Pilot + vormen C (bespaard)', study: { armchair: 'C', bookcase: 'C', newel: 'C', q: 0.4 } },
  N: { ...PILOT, name: 'Voorstel', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', q: 0.4 } },
  LB: { ...PILOT, name: 'Woonkamer B (efficiënt)', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'B', q: 0.4 } },
  LP: { ...PILOT, name: 'Woonkamer B+ (lamplicht met schaduw)', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'B', lamps: true, q: 0.4 } },
  LC: { ...PILOT, name: 'Woonkamer C (kwaliteitsgrens)', study: { material: 'C', armchair: 'C', bookcase: 'C', newel: 'C', living: 'C', q: 1 } },
  LD: { ...PILOT, name: 'Woonkamer D (een plek die herinnert)', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'D', lamps: true, q: 0.4 } },
  LE: { ...PILOT, name: 'Woonkamer E (de heerd)', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'E', q: 0.4 } },
  LEP: { ...PILOT, name: 'Woonkamer E+ (de heerd, verfijnd)', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'E+', q: 0.4 } },
  LEA: { ...PILOT, name: 'Woonkamer E+ Assets', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'E+', assets: FAMILIES, q: 0.4 } },
  LEC: { ...PILOT, name: 'E+ Assets, kwaliteitsgrens (studie)', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'E+', assets: FAMILIES, ceiling: true, q: 0.4 } },
  LGA: { ...PILOT, name: 'E+ Assets, gordijn Klassiek', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'E+', assets: FAMILIES, curtain: 'A', q: 0.4 } },
  LGB: { ...PILOT, name: 'E+ Assets, gordijn Veluws', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'E+', assets: FAMILIES, curtain: 'B', q: 0.4 } },
  LGC: { ...PILOT, name: 'E+ Assets, gordijn Landhuis', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'E+', assets: FAMILIES, curtain: 'C', q: 0.4 } },
  X1: { ...PILOT, name: 'Indeling 1: haardkring', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'X1', q: 0.4 } },
  X2: { ...PILOT, name: 'Indeling 2: tegenover elkaar', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'X2', q: 0.4 } },
  X4: { ...PILOT, name: 'Indeling 4: haardkring en lange tafel', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'X4', q: 0.4 } },
  X5: { ...PILOT, name: 'Studie E1: gebint langs de as', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'X5', q: 0.4 } },
  X6: { ...PILOT, name: 'Studie E2: gebint dwars', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'X6', q: 0.4 } },
  X7: { ...PILOT, name: 'Studie E3: wand met opening', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'X7', q: 0.4 } },
  X3: { ...PILOT, name: 'Indeling 3: grote tafel', study: { material: 'C', armchair: 'C', bookcase: 'B', newel: 'C', living: 'X3', q: 0.4 } },
  // VIS-05B…E: the house of LGB with the definitive hall; the others are the studies it was chosen from (three floors, three combinations of materials)
  HD: { ...PILOT, name: 'Definitieve hal (VIS-05)', study: { ...HOUSE, hall: { floor: 'C', mat: 2 } } },
  // VIS-05F: the same hall refined, beside the approved one, which stays as it is. HDT: the approved hall with only the technical savings, to compare picture and count
  HV: { ...PILOT, tight: true, name: 'Verfijnde hal (VIS-05F)', study: { ...HOUSE, hall: { floor: 'C', mat: 2, fine: REFINED } } },
  // VIS-06A: studies for the back hall and the landing on the hall of VIS-05F: three directions and the advised mix. Representative, not final
  V6A: { ...PILOT, tight: true, name: 'Achterhal en overloop A: continuïteit', study: { ...HOUSE, hall: { floor: 'C', mat: 2, fine: REFINED, back: 'A' } } },
  V6B: { ...PILOT, tight: true, name: 'Achterhal en overloop B: bewoond', study: { ...HOUSE, hall: { floor: 'C', mat: 2, fine: REFINED, back: 'B' } } },
  V6C: { ...PILOT, tight: true, name: 'Achterhal en overloop C: doorkijk', study: { ...HOUSE, hall: { floor: 'C', mat: 2, fine: REFINED, back: 'C' } } },
  V6M: { ...PILOT, tight: true, name: 'Achterhal en overloop, voorkeur', study: { ...HOUSE, hall: { floor: 'C', mat: 2, fine: REFINED, back: 'M' } } },
  // VIS-06B…D: the definitive back hall and landing
  V6D: { ...PILOT, tight: true, name: 'Achterhal en overloop, definitief', study: { ...HOUSE, hall: { floor: 'C', mat: 2, fine: REFINED, back: 'D' } } },
  // VIS-07: three directions for the billiard room on the house of V6D. Studies: no light of their own yet
  S7A: { ...PILOT, tight: true, name: 'Tuinkamer A: bestaande gevel', study: { ...HOUSE, hall: { floor: 'C', mat: 2, fine: REFINED, back: 'D' }, salon: 'A' } },
  S7B: { ...PILOT, tight: true, name: 'Tuinkamer B: met biljart, klassiek', study: { ...HOUSE, hall: { floor: 'C', mat: 2, fine: REFINED, back: 'D' }, salon: 'B' } },
  S7C: { ...PILOT, tight: true, name: 'Tuinkamer C: tuinsalon met biljart', study: { ...HOUSE, hall: { floor: 'C', mat: 2, fine: REFINED, back: 'D' }, salon: 'C' } },
  // VIS-07B: the garden room with another garden front, the table upstairs turned right and with everything that belongs to it
  S7P: { ...PILOT, tight: true, name: 'Tuinkamer A+: klassiek', study: { ...HOUSE, hall: { floor: 'C', mat: 2, fine: REFINED, back: 'D' }, salon: 'P' } },
  S7Q: { ...PILOT, tight: true, name: 'Tuinkamer A++: lichte tuinsalon', study: { ...HOUSE, hall: { floor: 'C', mat: 2, fine: REFINED, back: 'D' }, salon: 'Q' } },
  HK: { ...PILOT, tight: true, name: 'Verfijnde hal, woonkamer als in het spel', study: { hall: { floor: 'C', mat: 2, fine: REFINED }, q: 0.4 } }, // what the hall costs by itself
  HDT: { ...PILOT, tight: true, name: 'Definitieve hal, alleen techniek', study: { ...HOUSE, hall: { floor: 'C', mat: 2 } } },
  // studies for the start of the stair, each with only that change
  HS1: { ...PILOT, tight: true, name: 'Trapaanzet 1: materiaal en schaduw', study: { ...HOUSE, hall: { floor: 'C', mat: 2, fine: ['steen'] } } },
  HS2: { ...PILOT, tight: true, name: 'Trapaanzet 2: plus strakke hoeken', study: { ...HOUSE, hall: { floor: 'C', mat: 2, fine: ['steen', 'vorm'] } } },
  HS3: { ...PILOT, tight: true, name: 'Trapaanzet 3: plus loper over de steen', study: { ...HOUSE, hall: { floor: 'C', mat: 2, fine: ['steen', 'loper'] } } },
  HFA: { ...PILOT, name: 'Hal, vloer A: rustige platen', study: { ...HOUSE, hall: { floor: 'A', mat: 2 } } },
  HFB: { ...PILOT, name: 'Hal, vloer B: achthoeken', study: { ...HOUSE, hall: { floor: 'B', mat: 2 } } },
  HM1: { ...PILOT, name: 'Hal, materialen 1: eiken', study: { ...HOUSE, hall: { floor: 'C', mat: 1 } } },
  HM3: { ...PILOT, name: 'Hal, materialen 3: kalkgrijs', study: { ...HOUSE, hall: { floor: 'C', mat: 3 } } },
} satisfies Record<string, Cfg>;
export type CfgId = keyof typeof CONFIGS;

/** at: plan x, plan z, feet height; look: x, y, z (as scripts/ve-poses.mjs). */
export const SPOTS: { name: string; at: [number, number, number]; look: [number, number, number] }[] = [
  { name: 'Voorplein', at: [79, 66, 0], look: [92, 3.6, 78] },
  { name: 'Portiek', at: [90, 71.6, 0], look: [90, 2.3, 78] },
  { name: 'Hal', at: [90, 85.4, 0.15], look: [89, 2.4, 97] },
  { name: 'Woonkamer', at: [80.6, 84.4, 0.15], look: [72.6, 1.2, 86.9] },
  { name: 'Bibliotheek', at: [82.4, 97.5, 0.15], look: [76, 1.6, 103] },
];
/** Places in the living room itself, for looking and for the quality test; not part of the older measurements. */
/** VIS-06: the back hall and the landing. */
export const BACK_SPOTS: typeof SPOTS = [
  { name: 'Achterhal', at: [89.4, 97.4, 0.15], look: [88.9, 1.6, 104] }, { name: 'Achterhal, naar de bibliotheek', at: [91.3, 101.4, 0.15], look: [78, 1.5, 100.6] },
  { name: 'Overloop, bovenaan de trap', at: [94, 95.9, 3.35], look: [89, 4.7, 103.4] }, { name: 'Leesplek bij het raam', at: [92.2, 104.6, 3.35], look: [93.6, 4.0, 108.1] },
];
export const ROOM_SPOTS: { name: string; at: [number, number, number]; look: [number, number, number] }[] = [
  { name: 'Bij het vuur', at: [78.0, 88.9, 0.15], look: [72.6, 1.35, 86.3] }, { name: 'Vanuit de hal', at: [87.6, 88.5, 0.15], look: [76, 1.45, 87.2] }, { name: 'Bedstede', at: [75.6, 89.4, 0.15], look: [75, 1.2, 93.2] },
  { name: 'Lange tafel', at: [79.9, 87.6, 0.15], look: [82.5, 1, 83.8] }, { name: 'Leeshoek', at: [81.4, 89.6, 0.15], look: [84.3, 1, 92.6] },
];
const ROUTE: [number, number, number, number, number, number][] = [ // x, z, feet, look x, y, z
  [80, 60, 0, 92, 4, 80], [85.5, 65, 0, 90, 3, 79], [89.6, 72.6, 0, 90, 2, 80], [90, 78.6, 0.15, 90, 1.9, 92],
  [90, 85.4, 0.15, 90, 2.2, 95], [87.6, 88.4, 0.15, 80, 1.4, 88], [82.6, 88, 0.15, 73, 1.2, 86.5], [79, 85.5, 0.15, 71, 1.1, 87],
];
export const ROUTE_S = 16;

export const priv = (g: Game) => g as unknown as {
  running: boolean; last: number; frame: (t: number) => void; tick(dt: number): void; indoor: number; time: number;
  mushroomVision: { render(...a: unknown[]): void }; camera: THREE.PerspectiveCamera; dusk: number;
  player: { x: number; y: number; z: number; yaw: number; pitch: number; setPose(p: object): void; pose(): { x: number; y: number; z: number; yaw: number; pitch: number } };
};
export const nap = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
export const quantile = (a: number[], q: number) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))] ?? 0;

let wanted = 0;
export function pause(g: Game) { wanted++; priv(g).running = false; }
/** Starts at the next turn of the browser. The turn asked for before the pause may still be waiting: starting at once would leave two loops running, and the game would draw twice a turn (found by the control of PERF-01). */
export function resume(g: Game) {
  const p = priv(g), me = ++wanted;
  if (p.running) return;
  requestAnimationFrame(() => { if (me !== wanted || p.running) return; p.running = true; p.last = performance.now(); requestAnimationFrame(p.frame); });
}
export function draw(g: Game) {
  const p = priv(g);
  p.mushroomVision.render(g.renderer, g.world!.scene, p.camera, p.time, true, false, g.settings.quality === 'high');
}

export const quality = { low: true };
/** VIS-03G: leave out what stands behind a wall; keep the ivy and the hedges compact. Not in the game itself until the owner says so. */
export const SAVE = { walls: true, memory: true };
/** VIS-02J: living room and library from a file, when somebody is on the way there. Works for the versions that have files. */
export const LATE = { on: false, /** take the reflections here instead of from the file (scripts/assets/rooms.mjs makes the file that way) */ live: false };
for (const [k, f] of Object.entries(studyMaterials)) NAMED.set(k, f);
for (const k of ['prints', 'rug'] as const) NAMED.set(k, () => picture(k));
const reflect = async (url: string, prints: boolean, own: boolean) => { showProbe((await Promise.all([useProbe(url), prints && printsLater(), own && heerdLater()]))[0]); };
/** The rooms that come from a file are the same with another hall. */
const setOf = (c: Cfg) => c.study?.hall ? 'LGB' : (Object.keys(CONFIGS) as CfgId[]).find((k) => CONFIGS[k].name === c.name) ?? '';
const late = (c: Cfg) => LATE.on && roomsOf(setOf(c)).length > 0;
export const CURRENT: { cfg: Cfg } = { cfg: CONFIGS.A };
export function select(c: Cfg) {
  CURRENT.cfg = c;
  VE.field = c.field; VE.relief = c.relief; VE.sheen = c.sheen; VE.joinery = c.joinery;
  LEAN.pos = LEAN.foyer = LEAN.relief = c.lean;
  Object.assign(CHOICE, { salon: null, hall: null, material: 'A', armchair: 'A', bookcase: 'A', newel: 'A', living: 'A', assets: null, curtain: null, ceiling: false, sheet: 0, lamps: false, q: 1, low: quality.low }, c.study); FABRIC.size = c.study?.sheet ?? (c.study?.ceiling ? 1024 : 0);
  if (late(c)) showProbe(null);
  roomsLater(late(c) ? roomsOf(setOf(c)).map((r) => (r.info.chunk === 'mLiv' && CHOICE.living !== 'A' ? { ...r, also: () => reflect(probeOf(setOf(c))!, /^[DE]/.test(CHOICE.living), CHOICE.living[0] === 'E') } : r)) : []);
  applyChoice();
}
/** Everything a version needs that was made beforehand (scripts/assets/): fetched together, before the world is built. */
export const prepare = async (c: Cfg) => { const s = c.study; if (s && Object.values(s).some((v) => v === 'B' || v === 'C' || v === 'D' || v === 'E' || v === 'E+')) await Promise.all([loadForged(), loadPack(late(c)), s.material === 'C' && loadWood(quality.low), /^[DE]/.test(s.living ?? '') && !late(c) && loadPrints(), s.living?.[0] === 'E' && !late(c) && loadHeerd(), s.living?.[0] === 'E' && loadDay(s.living), s.assets?.includes('fabric') && !s.ceiling && loadFabric(quality.low, s.curtain === 'B' ? 'rand' : null), s.assets?.includes('soft') && !late(c) && loadSoft(s.ceiling), s.curtain && !late(c) && loadCurtains(), s.hall && loadSeasons(), s.hall?.back && loadBirches(), s.lamps && loadLamps(s.living === 'D' ? 'D' : 'B')]); };
let order: NearFirst | null = null;
export const near = (g: Game, on: boolean) => (order ??= new NearFirst(g.renderer, () => priv(g).camera)).set(on);
/** Rebuild the world with exactly these visual systems and wait until everything it streams in has arrived. */
export async function apply(g: Game, c: Cfg, part: (name: string) => void = () => {}) {
  part('bestanden'); await prepare(c); part('wereld bouwen');
  // A material that outlives the world keeps its old programs; coming back to one, three.js leaves out the light field's data and the card then skips the whole part.
  if (g.world && VE.field !== c.field) { const seen = new Set<THREE.Material>(); g.world.scene.traverse((o) => { for (const m of [(o as THREE.Mesh).material ?? []].flat()) seen.add(m); }); for (const m of seen) m.dispose(); }
  select(c);
  pause(g);
  g.state.player.estate = priv(g).player.pose();
  near(g, !!(c.near ?? c.tight)); TIGHT.house = !!c.tight; OCCLUSION.house = SAVE.walls && !LATE.live; COMPACT.house = SAVE.memory && !LATE.live;
  const make = g.renderer.compile.bind(g.renderer); g.renderer.compile = ((...a: Parameters<typeof make>) => { part('materialen vertalen'); return make(...a); }) as typeof make;
  try { await g.loadScene('estate'); } finally { g.renderer.compile = make; } part('lichtveld');
  if (OCCLUSION.house && !late(c)) occlusion(g.world!, g.world!.scene.userData.openings); // with rooms from a file roomFiles.ts does this
  if (!late(c) && CHOICE.living !== 'A') firstDraws(g.world!, g, true); // with rooms from a file roomFiles.ts does this
  const t0 = performance.now();
  while (g.world!.scene.userData.lightField === 'loading' && performance.now() - t0 < 20000) await nap(50);
  if (c.field && g.world!.scene.userData.lightField !== 'ready') throw new Error('het lichtveld kon niet worden geladen');
  part('inspelen'); await nap(800); // texture atlases
  for (let i = 0; i < 40; i++) priv(g).tick(1 / 30); // light field fades in, doors and lamps settle
  const file = quality.low && !late(c) && !LATE.live && probeOf(setOf(c));
  // the file was made in Low; High keeps its own, live picture
  if (file) try { const t = await useProbe(file); finishLiving(g.renderer, g.world!.scene, CHOICE.living, true); showProbe(t); return; } catch { /* no file: look around in the room itself */ }
  room(g);
}

/** Living room extras that need a finished world: the probe (B and C) and the shadow-casting lamps (C). Call again when the light changes. */
export function room(g: Game) {
  const p = priv(g), was = p.player.pose(), inside = CHOICE.living !== 'A';
  if (late(CURRENT.cfg)) { finishLiving(g.renderer, g.world!.scene, CHOICE.living, true); return; } // the picture is taken when the room is there
  if (inside) { p.player.setPose({ x: 80, y: 0.15, z: 88.4, yaw: 0, pitch: 0 }); for (let i = 0; i < 20; i++) p.tick(1 / 30); } // what stands in the picture must be switched on
  finishLiving(g.renderer, g.world!.scene, CHOICE.living);
  if (inside) { p.player.setPose(was); p.tick(1 / 1000); }
}

function aim(g: Game, at: number[], look: number[]) {
  const p = priv(g).player;
  p.setPose({ x: at[0], y: at[2], z: at[1], yaw: 0, pitch: 0 });
  const dx = look[0] - p.x, dz = look[2] - p.z;
  p.yaw = Math.atan2(dx, dz); p.pitch = Math.atan2(look[1] - (p.y + 1.65), Math.hypot(dx, dz));
}
export function goTo(g: Game, s: (typeof SPOTS)[number]) {
  const p = priv(g);
  aim(g, s.at, s.look);
  for (let i = 0; i < 90; i++) p.tick(1 / 30);
  aim(g, s.at, s.look);
  p.time = 41.7; p.tick(1 / 1000);
}

export interface Cost { spot: string; ms: number; min: number; submit: number; calls: number; tris: number }
export async function cost(g: Game, s: (typeof SPOTS)[number], batchMs = 220, batches = 7): Promise<Cost> {
  const gl = g.renderer.getContext(), px = new Uint8Array(4);
  const one = () => { draw(g); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
  goTo(g, s);
  const w = performance.now(); let warm = 0;
  while (warm < 3 || (performance.now() - w < 400 && warm < 60)) { one(); warm++; } // programs compile, textures upload, clocks rise
  await nap(60);
  let t = performance.now(); one(); one(); one();
  const n = Math.max(2, Math.min(60, Math.round(batchMs / Math.max(0.5, (performance.now() - t) / 3)))); // long enough for a 1 ms clock
  const all: number[] = [], sub: number[] = [];
  for (let b = 0; b < batches; b++) {
    let submit = 0;
    t = performance.now();
    for (let i = 0; i < n; i++) { const u = performance.now(); draw(g); submit += performance.now() - u; gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    all.push((performance.now() - t) / n); sub.push(submit / n);
    await nap(16); // let the page breathe
  }
  const i = g.renderer.info.render;
  return { spot: s.name, ms: median(all), min: Math.min(...all), submit: median(sub), calls: i.calls, tris: i.triangles };
}

/** Frame times of the normal loop. One subscription, no allocation per frame. */
export class FrameLog {
  private buf = new Float32Array(4096); private n = 0; private last = 0;
  constructor() { const f = (t: number) => { if (this.last && t - this.last < 1000) this.buf[this.n++ % 4096] = t - this.last; this.last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); }
  reset() { this.n = 0; }
  get(k = 4096) { const m = Math.min(this.n, 4096, k); return Array.from({ length: m }, (_, i) => this.buf[(this.n - 1 - i) % 4096]); }
}
export interface Frames { fps: number; median: number; p95: number; slow: number; frames: number; /** VIS-05F */ p99?: number; worst?: number; hitches?: number }
export const summary = (a: number[]): Frames => {
  if (!a.length) return { fps: 0, median: 0, p95: 0, slow: 0, frames: 0 };
  const mean = a.reduce((x, y) => x + y, 0) / a.length;
  return { fps: 1000 / mean, median: median(a), p95: quantile(a, 0.95), slow: a.filter((x) => x > 34).length / a.length, frames: a.length, p99: quantile(a, 0.99), worst: Math.max(...a), hitches: a.filter((x) => x > 50).length };
};

export async function route(g: Game, log: FrameLog): Promise<Frames> {
  const p = priv(g), n = ROUTE.length;
  const at = new THREE.CatmullRomCurve3(ROUTE.map((r) => new THREE.Vector3(r[0], r[2], r[1]))), to = new THREE.CatmullRomCurve3(ROUTE.map((r) => new THREE.Vector3(r[3], r[4], r[5])));
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const place = (u: number) => { at.getPoint(u, a); to.getPoint(u, b); aim(g, [a.x, a.z, a.y], [b.x, b.y, b.z]); };
  // first a silent pass: every program on the way is compiled before the clock starts
  pause(g);
  for (let i = 0; i <= n * 3; i++) { place(i / (n * 3)); p.tick(0.1); p.tick(0.1); draw(g); if (i % 4 === 0) await nap(0); }
  place(0); resume(g); await nap(500); log.reset();
  const t0 = performance.now();
  await new Promise<void>((done) => {
    const step = () => { const u = (performance.now() - t0) / 1000 / ROUTE_S; if (u >= 1) return done(); place(u); requestAnimationFrame(step); };
    step();
  });
  const r = summary(log.get()); pause(g);
  return r;
}

export function device(g: Game) {
  const r = g.renderer, gl = r.getContext(), size = r.getDrawingBufferSize(new THREE.Vector2());
  const x = gl.getExtension('WEBGL_debug_renderer_info');
  return {
    gpu: x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : 'onbekend', browser: navigator.userAgent, resolution: `${size.x}×${size.y}`,
    screenDpr: devicePixelRatio, gameDpr: r.getPixelRatio(), quality: g.settings.quality, antialias: !!gl.getContextAttributes()?.antialias, shadows: r.shadowMap.enabled, /** VIS-04B: what really stands there, not what the button said */ stand: { wonen: CHOICE.living, assets: CHOICE.assets?.length ?? 0, gordijn: CHOICE.curtain ?? '' }, beeld: [innerWidth, innerHeight],
    textures: r.info.memory.textures, /** VIS-03G: what else decides the numbers */ muurtest: !!g.world?.scene.userData.occlusion && OCCLUSION.on, compact: !!g.world?.scene.userData.compact, kamersLater: !!g.world?.scene.userData.roomFiles, tile: !!getKit().M.tile.defines?.FLW_FIELD,
  };
}

/** VIS-02J: from the lane to the library in one go, right after the world was built: what loading on the way costs in frames. */
export interface WalkIn { build: number; median: number; p95: number; worst: number; frames: number; missing: number }
const WAY = [[90, 20], [90, 72], [90, 88], [84, 88.5], [79, 88.5], [79, 92], [79, 99]];
export async function walkIn(g: Game, c: Cfg, later: boolean): Promise<WalkIn> {
  const p = priv(g), was = LATE.on; LATE.on = later; p.player.setPose({ x: 90, y: 0, z: 20, yaw: 0, pitch: 0 }); const t0 = performance.now();
  try { await apply(g, c); } finally { LATE.on = was; }
  g.state.open['door.livLib'] = true; g.world!.syncAll();
  // The graphics card is still busy with what was just built: finish a picture first, that wait belongs to building and not to the walk.
  const gl = g.renderer.getContext(), px = new Uint8Array(4); for (let i = 0; i < 3; i++) { draw(g); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
  const build = performance.now() - t0, ms: number[] = [], w = g.world!, files = w.scene.userData.roomFiles as { rooms: { seen: boolean; state: string }[] } | undefined; let missing = 0, last = 0, k = 0, d = 0; resume(g);
  for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); // the first time stamp after long work is an old one
  await new Promise<void>((done) => {
    const step = (t: number) => {
      const dt = last ? t - last : 16; if (last) { ms.push(dt); if (files?.rooms.some((r) => r.seen && r.state !== 'here')) missing++; } last = t; d += 5 * Math.min(0.1, dt / 1000);
      let a = WAY[k], b = WAY[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (d > L) { d -= L; if (++k > WAY.length - 2) return done(); a = WAY[k]; b = WAY[k + 1]; L = Math.hypot(b[0] - a[0], b[1] - a[1]); }
      const x = a[0] + (b[0] - a[0]) * d / L, z = a[1] + (b[1] - a[1]) * d / L; p.player.setPose({ x, y: w.col.supportHeight(x, z, p.player.y, 0.42), z, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), pitch: 0 }); requestAnimationFrame(step);
    }; requestAnimationFrame(step);
  });
  pause(g); return { build: Math.round(build), median: median(ms), p95: quantile(ms, 0.95), worst: Math.max(...ms), frames: ms.length, missing };
}

/** Submitted work at fixed views; ms is the median of five frames forced to finish. */
export function count(g: Game, views: Record<string, [[number, number, number], [number, number, number]]>) {
  const gl = g.renderer.getContext(), px = new Uint8Array(4), one = () => { const t = performance.now(); draw(g); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
  return Object.fromEntries(Object.entries(views).map(([k, [at, look]]) => { goTo(g, { name: k, at, look }); one(); const ms = median([one(), one(), one()]), i = g.renderer.info.render; return [k, { tris: i.triangles, calls: i.calls, ms }]; }));
}
/** What stays in memory: geometry and textures of the scene (mipmaps included), shader programs. */
export function memory(g: Game) {
  const geo = new Set<THREE.BufferGeometry>(), mats = new Set<THREE.Material>(), tex = new Set<THREE.Texture>(); let gb = 0, tb = 0;
  g.world!.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.geometry) return; geo.add(m.geometry); for (const l of (m.userData.detail as { levels: THREE.BufferGeometry[] } | undefined)?.levels ?? []) geo.add(l); for (const x of [m.material].flat()) if (x) mats.add(x); });
  for (const x of geo) for (const a of [...Object.values(x.attributes), x.index]) if (a) gb += (a as THREE.BufferAttribute).array?.byteLength ?? 0;
  for (const m of mats) for (const v of Object.values(m)) if ((v as THREE.Texture)?.isTexture) tex.add(v as THREE.Texture);
  for (const t of tex) { const i = t.image as { width?: number; height?: number; depth?: number }; tb += (i?.width ?? 0) * (i?.height ?? 0) * (i?.depth ?? 1) * 4 * (t.generateMipmaps ? 4 / 3 : 1); }
  return { geometryMB: +(gb / 1e6).toFixed(1), textureMB: +(tb / 1e6).toFixed(1), textures: tex.size, materials: mats.size, transparent: [...mats].filter((m) => m.transparent).length, programs: g.renderer.info.programs?.length ?? 0 };
}
/** Hold a lighting phase (0 = daylight … 1 = late dusk) and take the room's picture again in that light. */
export function dusk(g: Game, v: number) {
  const p = priv(g) as unknown as { dusk: number; tick(dt: number): void; extras: { env?: { preview: number | null } } };
  Object.defineProperty(p, 'dusk', { configurable: true, get: () => v, set: () => {} });
  for (let i = 0; i < 60; i++) p.tick(1 / 30);
  room(g);
}

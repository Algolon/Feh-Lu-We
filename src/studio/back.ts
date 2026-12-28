// VIS-06A: spatial studies for the back hall ("achterhal") and the landing ("overloop"). Three directions and the advised mix, on the hall of VIS-05F.
//   A  the hall goes on: its panelling, its joists, its rug, one picture on the axis
//   B  the house that is used: boards and pegs, boots, a settle; upstairs a place to read
//   C  the house itself: posts and braces, a glass door on the axis to the garden, a wide opening to the window at the head of the stair
//   M  A's joinery with C's two openings and a little of B
// Every part comes from the hall or the living room; what is new here is only where it goes. No clue, no door, no switch and no collider of the game changes.
import * as THREE from 'three';
import type { BackStudy } from '../core/study';
import type { GameApi, World } from '../interactions/world';
import type { Ctx } from '../world/arch';
import { softBox } from '../world/artkit';
import { armchair } from '../world/furniture';
import { getKit, planMatrix, v3 } from '../world/kit';
import { CEIL, GF, UCEIL, UF } from '../world/layout';
import { artFootprint, registerArt } from '../world/openings';
import { surface } from '../world/surfaces';
import * as B from './botany';
import * as F from './families';
import { dadoOf, glazed, lay, leaf, look } from './hall';
import * as P_ from './hallParts';
import { coat, named, porch, rugParts } from './hallRoom';
import * as H from './heerdParts';
import { EIK } from './heerdPlusParts';
import type { Piece } from './sculpt';
import * as V from './veluwe';

export type BackId = 'A' | 'B' | 'C' | 'M' | /** VIS-06B/C, the definitive rooms: backFinal.ts */ 'D';
const e = 1.4e-3, { wallAt } = P_, HI = 0.86, U = CEIL - 0.035, W0 = 85.08, E0 = 91.92, S0 = 98.08, N0 = 103.92, E1 = 94.92, CH = 'mHall';
const T = (g: THREE.BufferGeometry, tone: string, s = 1, d: 0 | 1 | 2 = 0) => F.timber(g, F.shadeOf(tone, s), d);
export type Run = [dir: P_.Dir, face: number, a: number, b: number];
/** Free wall of the back hall between its doors, and of the landing. The cellar door with its three seals keeps its wall to itself. */
const DOWN: Run[] = [['n', S0, W0, 86.3], ['n', S0, 90.7, E0], ['e', W0, S0, 100.36], ['e', W0, 101.64, N0], ['s', N0, W0, 85.92], ['w', E0, 99.5, N0]];
const UP: Run[] = [['e', W0, 90.8, 99.36], ['e', W0, 100.64, N0], ['s', N0, W0, 86.92], ['w', E1, 98.42, N0]];
/** wall between two doors on the north side, down: 87.08 … the frame of the billiard door */
export const along = (r: Run, y: number, f: (len: number) => Piece[], c: Ctx) => { const [dir, face, a, b] = r, m = (a + b) / 2, ns = dir === 'n' || dir === 's'; if (b - a > 0.06) lay(c, f(b - a), wallAt(ns ? m : face, y, ns ? face : m, dir), CH); };
/** Something with its back to the wall: `at` along the wall, `out` from it to the middle of the thing. */
const stand = (c: Ctx, dir: P_.Dir, face: number, at: number, y: number, out: number, P: Piece[], yaw = 0) => { const ns = dir === 'n' || dir === 's', m = wallAt(ns ? at : face, y, ns ? face : at, dir).multiply(new THREE.Matrix4().makeTranslation(0, 0, -out)); if (yaw) m.multiply(new THREE.Matrix4().makeRotationY(yaw)); lay(c, P, m, CH); };

// ------------------------------------------------------------------------------------------------ lamps
let count = 0; /** a new world: lamps are numbered from 0 again */ export const restart = () => { count = 0; };
/** The wall lamp of the hall, on any wall. */
export function lampOn(c: Ctx, w: World, dir: P_.Dir, face: number, at: number, y: number, intensity: number, distance: number) {
  const ns = dir === 'n' || dir === 's', x = ns ? at : face, z = ns ? face : at, m = wallAt(x, y, z, dir), { body, cap } = P_.wallLamp(), o = { n: [0, 0.4], s: [0, -0.4], e: [0.4, 0], w: [-0.4, 0] }[dir];
  registerArt(artFootprint(`sconce@${x.toFixed(2)},${z.toFixed(2)}`, x, y - 0.05, z, { n: 0, s: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[dir], 0.2, 0.4)); lay(c, named('wandlamp', body), m, CH);
  c.b.add(getKit().M.glow, cap, m, '#c99a5c', CH, false, 0); cap.dispose(); light(w, x + o[0], y + 0.1, z + o[1], intensity, distance);
}
export const light = (w: World, x: number, y: number, z: number, intensity: number, distance: number) => { w.lamps.push({ id: `fixed.v6.${count++}`, pos: v3(x, y, z), color: 0xffc77a, intensity, distance, on: () => true }); };

// ------------------------------------------------------------------------------------------------ what the house is made of
/** Ceiling of the back hall: the hall's joists run on into it over one heavy beam, limed boards between. */
function joistsDown(c: Ctx, beams: number[]) {
  const w = look().frame; lay(c, [V.plaster(F.at(new THREE.PlaneGeometry(E0 - W0, N0 - S0), 0, 0, 0, Math.PI / 2), '#e9e0cd')], planMatrix((W0 + E0) / 2, U, (S0 + N0) / 2), CH, 'wool', false);
  for (let i = 0; i <= 10; i++) lay(c, [T(F.at(softBox(N0 - S0, 0.13, 0.09, 0.006, 1), 0, -0.065, 0), w, 0.94)], planMatrix(85.4 + i * 0.62, U, (S0 + N0) / 2, Math.PI / 2), CH);
  for (const [i, z] of beams.entries()) lay(c, V.beamParts(E0 - W0, 0.22, 0.24, w, 70 + i, 0.008, 0.5), planMatrix((W0 + E0) / 2, U + 0.005, z), CH);
}
/** Ceiling of the landing: two more of the hall's main beams, joists between them. */
function joistsUp(c: Ctx) {
  const w = look().frame, top = UCEIL + 0.01, at = [97.0, 99.0, 101.5, N0 + 0.12];
  for (const [i, z] of [99.0, 101.5].entries()) { lay(c, V.beamParts(9.84, 0.24, 0.27, w, 80 + i, 0.012, 0.6), planMatrix(90, top, z), CH); for (const s of [-1, 1]) lay(c, [T(F.at(softBox(0.5, 0.17, 0.2, 0.02, 1), 0.25, -0.085, 0), w, 0.98)], planMatrix(90 + s * 4.92, top - 0.262, z, s > 0 ? Math.PI : 0), CH); }
  for (let i = 0; i + 1 < at.length; i++) for (let k = 0; k < 15; k++) { const a = at[i] + 0.12, b = at[i + 1] - 0.12; lay(c, [V.plaster(F.at(softBox(b - a, 0.1, 0.085, 0.004, 1), 0, -0.05, 0), F.shadeOf('#d9ccb2', 0.95 + 0.03 * ((k * 3 + i) % 4)))], planMatrix(85.66 + k * 0.62, top, (a + b) / 2, Math.PI / 2), CH, 'wool', false); }
  for (const s of [-1, 1]) lay(c, [T(F.at(softBox(N0 - 97, 0.15, 0.09, 0.006, 1), 0, -0.075, 0), w, 0.94)], planMatrix(90 + s * 4.875, top, (97 + N0) / 2, Math.PI / 2), CH);
}
/** Where the walls keep their lime: an oak skirting and a rail under the ceiling instead of the painted ones. */
function edges(c: Ctx, runs: Run[], y0: number) {
  const w = look().frame; for (const r of runs) { along(r, y0, (l) => [T(F.run([[0, 0, 1], [0.032, 0, 1], [0.032, 0.13, 1], [0.026, 0.15], [0.022, 0.155, 1], [0, 0.155, 1]], l, e), w, 0.96)], c); }
}
const cornice = (c: Ctx, runs: Run[], y1: number, d = 0) => { for (const r of runs) along(r, y1 - 0.13, (l) => [T(F.run([[0, 0, 1], [0.03 + d, 0, 1], [0.05 + d, 0.03], [0.05 + d, 0.13, 1], [0, 0.13, 1]], l, e), look().frame, 0.94)], c); };
const ALL = { down: [['n', S0, W0, 86.4], ['n', S0, 90.6, E0], ['e', W0, S0, N0], ['s', N0, W0, E0], ['w', E0, S0, N0]] as Run[], up: [['s', N0, W0, E1]] as Run[] };
/** A post against the wall with a grown brace to the beam above it. */
function frame(c: Ctx, z: number, y0: number, top: number, x0: number, x1: number) {
  const w = look().frame, h = top - y0; for (const [x, s] of [[x0 + 0.1, 1], [x1 - 0.1, -1]] as const) { lay(c, P_.post(h - 0.026, 0.19, w).slice(0, 2), planMatrix(x, y0, z), CH); lay(c, [T(H.brace([0.09, -0.9], [0.3, -0.26], [0.95, -0.02], 0.13, 0.14), w, 0.86)], planMatrix(x, top, z, 0, s, 1, 1), CH); c.col.addBox(x - 0.1, x + 0.1, z - 0.1, z + 0.1, y0, top); }
}

// ------------------------------------------------------------------------------------------------ C: the two openings
const DOOR = { at: 90, w: 2.5, h: 2.6, leaf: (b: Parameters<typeof leaf>[0]) => leaf(b, 1.0, 2.25) }, NOOK = { at: 92.7, w: 3.0, h: 2.5 };
/** Glass beside and over the billiard door, in the frame of the passage at the other end of the hall. The lights beside the door stay shut. */
function gardenDoor(c: Ctx, w: World) {
  const Z = 104, k = look().frame, x0 = DOOR.at - DOOR.w / 2, x1 = DOOR.at + DOOR.w / 2, top = GF + DOOR.h, head = GF + 2.27, bx = (a: number, b: number, y0: number, y1: number, d: number, s: number, dir: 0 | 1) => lay(c, [T(F.at(softBox(b - a, y1 - y0, d, 0.006, 1), (a + b) / 2, (y0 + y1) / 2, 0), k, s, dir)], planMatrix(0, 0, Z), CH);
  for (const s of [-1, 1]) { const a = 90 + s * 0.5, p = s > 0 ? [a, a + 0.08] : [a - 0.08, a], o = s > 0 ? [x1 - 0.045, x1] : [x0, x0 + 0.045]; bx(p[0], p[1], GF, top, 0.12, 1, 1); bx(o[0], o[1], GF, top, 0.17, 0.95, 1); const l = s > 0 ? p[1] : o[1], r = s > 0 ? o[0] : p[0]; lay(c, glazed(r - l, 2.25, { stile: 0.05, cols: 1, rows: 3, foot: HI }), planMatrix(l, GF, Z), CH); w.visualPassThrough.add(c.col.addBox(Math.min(l, a), Math.max(r, a), Z - 0.07, Z + 0.07, GF, top, { occludes: true })); }
  bx(x0, x1, head, head + 0.08, 0.12, 1, 0); bx(x0, x1, top - 0.045, top, 0.17, 0.95, 0); w.visualPassThrough.add(c.col.addBox(x0, x1, Z - 0.07, Z + 0.07, head, top, { occludes: true }));
  lay(c, [T(F.at(softBox(DOOR.w, 0.012, 0.2, 0.004, 1), 0, 0.006, 0), k, 0.8)], planMatrix(90, GF, Z), CH);
}
/** The wide opening at the head of the stair: two posts, braces, a beam. Through it the window of the rear nook lights the landing. */
function nookFrame(c: Ctx) {
  const k = look().frame, x0 = NOOK.at - NOOK.w / 2, x1 = NOOK.at + NOOK.w / 2, h = NOOK.h, Z = 104; for (const [x, s] of [[x0 + 0.09, 1], [x1 - 0.09, -1]] as const) { lay(c, P_.post(h - 0.026, 0.2, k).slice(0, 2), planMatrix(x, UF, Z), CH); lay(c, [T(H.brace([0.09, -0.78], [0.24, -0.2], [0.8, -0.02], 0.12, 0.13), k, 0.98)], planMatrix(x, UF + h, Z, 0, s, 1, 1), CH); c.col.addBox(x - 0.1, x + 0.1, Z - 0.1, Z + 0.1, UF, UF + h); }
  lay(c, [T(F.at(softBox(NOOK.w + 0.3, 0.24, 0.24, 0.012, 1), 0, 0.1, 0), k, 0.97)], planMatrix(NOOK.at, UF + h, Z), CH);
}

// ------------------------------------------------------------------------------------------------ furnishing
let birch: THREE.MeshLambertMaterial | null = null;
const birchMat = () => { if (!birch) { const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; birch = surface(new THREE.MeshLambertMaterial({ map: t }), 'paint') as THREE.MeshLambertMaterial; } return birch; };
/** FLW-D2-021, Berkenstudie. Approved by the owner as art (28 Dec 2026); provenance and rights are recorded apart from that in docs/reference/flw/MANIFEST.md. Review build only. */
export async function loadBirches() { const t = birchMat().map!; if (t.image) return; const r = await fetch(new URL('./achterhal-berken.webp', import.meta.url).href); if (!r.ok) return; t.image = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', colorSpaceConversion: 'none' }); t.flipY = false; t.needsUpdate = true; }
export function birches(c: Ctx, x: number, y: number, h: number) {
  const w = h / 2, m = wallAt(x, y, N0, 's'), g = new THREE.PlaneGeometry(w, h).rotateY(Math.PI); registerArt(artFootprint(`painting@${x.toFixed(2)},${N0.toFixed(2)}`, x, y, N0, Math.PI, w + 0.08, h + 0.08));
  c.b.add(birchMat(), F.at(g, 0, 0, -0.03), m, new THREE.Color(1.5, 1.5, 1.52), CH, false, 0); g.dispose();
  lay(c, named('lijst', F.framed([[0.0, 0.026, 1], [-0.004, 0.04, 1], [-0.012, 0.045], [-0.022, 0.044, 1], [-0.026, 0.036], [-0.03, 0.034, 1], [-0.032, 0, 1]].map(([a, b, q]) => (q ? [b, a, 1] : [b, a]) as F.Pt).reverse(), w, h, 1e-3).map((q) => T(q, EIK.frame, 0.8))), m, CH);
}
const dim = (c: string) => '#' + F.shadeOf(c, 0.8).getHexString();
const rugUp = (c: Ctx, x: number, z: number, w: number, l: number, field: string, band: string, yaw = Math.PI / 2) => lay(c, named('vloerkleed', rugParts(w, l, dim(field), dim(band))), planMatrix(x, UF + 0.012, z, yaw), CH, 'wool', false);
/** Boards as high as a coat rail, the rail on top; what hangs and stands there is in use. */
const OAT = '#a99c80', boards = (k: number): P_.Make => (g) => F.paint(g, F.shadeOf(OAT, k));
function pegWall(c: Ctx, run: Run, hi: number) {
  along(run, GF, (l) => P_.dado(l, hi, boards, { wide: 0.46 }), c); along(run, GF + hi - 0.17, (l) => [T(F.at(F.run([[0, 0, 1], [0.02, 0, 1], [0.026, 0.008], [0.026, 0.1], [0.02, 0.108, 1], [0, 0.108, 1]], l - 0.1, e), 0, 0, -0.024), EIK.piece)], c);
}
function boots(c: Ctx, x: number, z: number, yaw: number, col: string) { for (const s of [-1, 1] as const) { const m = planMatrix(x, GF + 0.002, z, -Math.PI / 2 + yaw).multiply(new THREE.Matrix4().makeTranslation(s * 0.062, 0, 0)); lay(c, named('laars', V.boot(s, e, col)), m, CH); } }
function used(c: Ctx, full: boolean) {
  const hi = 1.76, y = GF + hi - 0.115, peg = (z: number, P: Piece[] | null, out = 0.066) => { lay(c, [P_.stud(0.085, 0.0075)], wallAt(E0 - 0.045, y, z, 'w'), CH); if (P) lay(c, P, wallAt(E0 - 0.045 - out, y + 0.005, z, 'w'), CH); };
  if (full) { pegWall(c, ['w', E0, 99.86, N0], hi); peg(100.35, null); peg(100.85, named('jas', coat(1.0, '#7a6238', 3)), 0.066); peg(101.32, named('sjaal', H.scarf(0.62, '#5f4a4c')), 0.045); peg(101.8, named('jas', coat(0.9, '#4d4f40', 8)), 0.066); peg(102.3, null); peg(102.75, named('hoed', H.hatOnHook()), 0.03); peg(103.2, named('jas', coat(0.8, '#5d5a52', 12)), 0.066); peg(103.6, null); }
  const bz = 101.5; stand(c, 'w', E0, bz, GF, 0.27, named('bank', H.bench(1.7, 0.36, 0.45, EIK.piece))); c.col.addBox(E0 - 0.46, E0, bz - 0.87, bz + 0.87, GF, GF + 0.46);
  boots(c, E0 - 0.3, bz - 0.42, Math.PI + 0.14, '#5a4632'); if (full) { boots(c, E0 - 0.27, bz + 0.1, Math.PI - 0.1, '#3f4438'); boots(c, E0 - 0.33, bz + 0.52, Math.PI + 0.05, '#6b5440'); }
  lay(c, named('lantaarn', H.lantern()), planMatrix(E0 - 0.24, GF + 0.451, bz + 0.6, 0.5), CH);
}
/** Oak bench on the axis, under a picture. */
function benchOnAxis(c: Ctx, x: number, w: number) { stand(c, 's', N0, x, GF, 0.27, named('bank', H.bench(w, 0.34, 0.45, EIK.piece))); c.col.addBox(x - w / 2, x + w / 2, N0 - 0.46, N0, GF, GF + 0.46); }
/** A place to read, beside the plant that stands in the corner already. */
function reading(c: Ctx, w: World, g: GameApi, full: boolean) {
  void g; const x = 94.12, z = 101.15, tx = 94.5, tz = 102.02, was = c.chunk; c.chunk = CH; armchair(c, x, z, UF, Math.PI * 1.36, '#7d6a4a'); c.chunk = was;
  lay(c, named('tafeltje', F.pedestalParts({ r: 0.25, h: 0.58, e, wood: EIK.piece })), planMatrix(tx, UF, tz), CH); c.col.addBox(tx - 0.2, tx + 0.2, tz - 0.2, tz + 0.2, UF, UF + 0.6);
  const L = F.lampParts('jar', '#6f7a5f', e, 0.82), m = planMatrix(tx + 0.05, UF + 0.58, tz + 0.03); lay(c, named('lamp', L.body), m, CH); c.b.add(getKit().M.glow, L.shade, m, '#c99a5c', CH, false, 0); L.shade.dispose(); light(w, tx, UF + 1.0, tz, 3.2, 5.5);
  lay(c, named('boeken', F.bookPile([[0.2, 0.14, 0.026, '#5b666c', 0.2], [0.18, 0.13, 0.022, '#7a4a3c', -0.2]], e)), planMatrix(tx - 0.13, UF + 0.58, tz - 0.1, 0.4), CH);
  if (!full) return;
  lay(c, named('voetenbank', F.footstoolParts({ w: 0.5, d: 0.38, h: 0.36, e, q: 0.5, color: '#7d6a4a', wood: EIK.piece })), planMatrix(93.2, UF, 100.72, Math.PI * 1.36), CH); c.col.addBox(92.98, 93.42, 100.5, 100.94, UF, UF + 0.36);
}
/** A low cabinet with books towards the room, under the painting. */
function books(c: Ctx, x: number) {
  stand(c, 's', N0, x, UF, 0.19, named('boekenkast', H.lowCabinet(1.9, 0.34, 0.8, EIK.piece, 5)), Math.PI); c.col.addBox(x - 0.97, x + 0.97, N0 - 0.38, N0, UF, UF + 0.8);
  const y = UF + 0.8, z = N0 - 0.19; lay(c, named('kruik', H.jar(0.24, 0.095, '#9aa09a')), planMatrix(x - 0.7, y, z), CH); lay(c, named('takken', B.heather(12, 0.34, 8, 0.04)), planMatrix(x - 0.7, y + 0.22, z), CH); lay(c, named('schaal', B.crock(0.09, 0.12, '#8f8a76')), planMatrix(x + 0.62, y, z), CH);
}

// ------------------------------------------------------------------------------------------------ the directions
export function backStudy(id: BackId): BackStudy {
  const open = id === 'C' || id === 'M', north: Run = ['s', N0, 87.08, open ? 88.66 : 89.38], green = (c: Ctx, runs: Run[], y: number) => { for (const r of runs) along(r, y, (l) => P_.dado(l, HI, dadoOf()), c); };
  const eastN: Run = open ? ['s', N0, 91.34, E0] : ['s', N0, 90.62, E0], upN: Run[] = open ? [['s', N0, 88.08, 91.1], ['s', N0, 94.3, E1]] : [['s', N0, 88.08, 91.28], ['s', N0, 92.72, E1]];
  return {
    nook: open ? NOOK : { at: 92, w: 1.2, h: 2.4 }, art: open ? 89.55 : 89.65, billiard: open ? DOOR : { at: 90, w: 1.0, h: 2.3 },
    room(w, _g, c) {
      count = 0; if (id === 'A') { joistsDown(c, [101]); green(c, [...DOWN, north, eastN], GF); benchOnAxis(c, 88.23, 1.5); birches(c, 88.23, GF + 1.88, 1.3); lampOn(c, w, 'w', E0, 101.6, 2.25, 3, 6); lampOn(c, w, 'e', W0, 99.2, 2.25, 2.4, 5); }
      if (id === 'B') { joistsDown(c, [101]); used(c, true); pegWall(c, ['s', N0, W0, 85.92], 1.76); pegWall(c, north, 1.76); edges(c, [DOWN[0], DOWN[1], DOWN[2], DOWN[3], eastN, ['w', E0, 99.5, 99.86]], GF);
        stand(c, 's', N0, 88.23, GF, 0.33, named('haardbank', H.settle(1.5, EIK.piece))); c.col.addBox(87.46, 89.0, N0 - 0.58, N0, GF, GF + 1.2); stand(c, 's', N0, 88.55, GF + 0.42, 0.34, named('kussen', F.pillowParts({ s: 0.42, t: 0.13, q: 0.5, color: '#7a4a3c' }))); stand(c, 's', N0, 87.95, GF + 0.418, 0.36, named('vacht', H.fleece(0.62, 0.5, 0.12, 4)));
        lampOn(c, w, 's', N0, 89.18, 2.28, 2.2, 5); lampOn(c, w, 'e', W0, 102.9, 2.28, 2.4, 5); }
      if (id === 'C') { for (const r of DOWN.concat([north, eastN])) along(r, GF, (l) => H.skirtingTiles(l, Math.round(r[2] * 7), 0.15).map((p) => ({ ...p, g: F.at(p.g, 0, 0, -0.026) })), c); joistsDown(c, [99.98, 102.6]); frame(c, 99.98, GF, U - 0.235, W0, E0); frame(c, 102.6, GF, U - 0.235, W0, E0); gardenDoor(c, w); benchLow(c); porch(c, 88.5, 101.3); light(w, 88.5, 2.5, 101.3, 3.4, 6.5); }
      if (id === 'M') { joistsDown(c, [101]); green(c, [...DOWN, north, eastN], GF); gardenDoor(c, w); used(c, false); lampOn(c, w, 'w', E0, 103.0, 2.25, 3, 6); lampOn(c, w, 'e', W0, 99.2, 2.25, 2.4, 5); birches(c, 87.87, GF + 1.88, 1.2); }
      cornice(c, ALL.down, U + 0.02);
    },
    landing(w, g, c) {
      joistsUp(c); cornice(c, ALL.up, UCEIL, 0.05); const k = look();
      if (id === 'A') { green(c, [...UP, ...upN], UF); rugUp(c, 90, 99.8, 2.5, 4.2, k.rug, k.rand); benchUp(c, 89.65); lampOn(c, w, 'e', W0, 102.2, UF + 1.9, 2.4, 5); return { x: 93.75, z: 103.9 }; }
      if (id === 'B') { edges(c, [...UP, ...upN], UF); books(c, 89.65); reading(c, w, g, true); rugUp(c, 92.3, 100.6, 2.1, 3.0, '#7a5240', '#b7a176', 0.0); rugUp(c, 88.0, 99.6, 1.3, 3.4, '#6b6a56', '#a08a5c'); return { x: 90.98, z: 103.9 }; }
      if (id === 'C') { edges(c, [...UP, ...upN], UF); nookFrame(c); rugUp(c, 93.3, 99.75, 1.25, 7.0, k.rug, k.rand, 0); frame(c, 99.0, UF, UCEIL - 0.255, W0, E1); return { x: 88.42, z: 103.9 }; }
      green(c, [...UP, ...upN], UF); nookFrame(c); rugUp(c, 90, 99.8, 2.5, 4.2, k.rug, k.rand); reading(c, w, g, false); lampOn(c, w, 'e', W0, 102.2, UF + 1.9, 2.4, 5); return { x: 88.42, z: 103.9 };
    },
  };
}
const benchLow = (c: Ctx) => { stand(c, 'w', E0, 101.3, GF, 0.27, named('bank', H.bench(1.7, 0.36, 0.45, EIK.piece))); c.col.addBox(E0 - 0.46, E0, 100.43, 102.17, GF, GF + 0.46); };
const benchUp = (c: Ctx, x: number) => { stand(c, 's', N0, x, UF, 0.27, named('bank', H.bench(1.5, 0.34, 0.45, EIK.piece))); c.col.addBox(x - 0.77, x + 0.77, N0 - 0.46, N0, UF, UF + 0.46); };

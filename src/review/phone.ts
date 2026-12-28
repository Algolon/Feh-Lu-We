// VIS-05F: one measurement for a phone that answers "which version, how sharp, at how many pictures a second".
// Per round: building the world, the first use of every material (a silent pass), a walk of about 100 metres in the ordinary clock, two places drawn as fast as the
// device can, memory. They are kept apart: a mean over all of them hides the one thing a player feels.
// The walk is capped by the screen (60, 90 or 120 a second); the two places are not, so they show what room is left.
import type { Game } from '../core/game';
import { complete, flow, Proof, sunPass, type Evidence, type Flow } from './proof';
import { apply, cost, device, draw, memory, nap, pause, priv, quantile, resume, SPOTS, type Cfg, type CfgId, type Cost } from './bench';

/** Anti-aliasing belongs to the drawing surface: another value needs a new page. */
export const STEPS = [{ aa: false, dpr: 1 }, { aa: true, dpr: 1.5 }, { aa: true, dpr: 2 }] as const;
/** The first version comes back at the end of every step: a phone that grows warm shows there. */
export const ORDER: CfgId[] = ['HV', 'A', 'HD', 'HK', 'HV'];
/** From the forecourt through both doors, up the stair, along the gallery, back down and into the living room. x, z */
export const WALK: [number, number][] = [[90, 58], [90, 74], [90, 86.4], [92.4, 89.4], [94, 90.4], [94, 96.4], [90, 97.2], [86, 96.6], [86, 88], [86, 96.6], [90, 97.2], [94, 96.4], [94, 90.4], [92.4, 89.4], [89.6, 88.4], [84.6, 88.4], [77.6, 87]];
export const PACE = { speed: 4.2 };
export interface Walk { fps: number; median: number; p95: number; p99: number; worst: number; /** pictures that took over 50 ms: seen as a jolt */ hitches: number; /** share of pictures later than 60 a second allows */ late: number; frames: number; seconds: number; /** middle value per fifth of the walk */ parts: number[] }
export interface PhoneRound { cfg: CfgId; aa: boolean; dpr: number; resolution: string; quality: string; shadows: boolean; stand: object; minute: number; build: number; first: { ms: number; worst: number; programs: number; /** pictures over 50 ms the first time round: what a player feels on entering */ hitches?: number }; walk: Walk; spots: Cost[]; memory: object; /** VIS-05G: turning around on the spot, in the hall and in the living room */ turn?: Walk; /** PERF-01: what the walk really was: asked, drawn, finished (review/proof.ts) */ proof?: Evidence; /** the same places without making processor and card wait for each other */ flow?: (Flow & { spot: string })[]; /** the walk against a slow pass over the same way: was the house there */ whole?: ReturnType<typeof complete> }

const SPOT = [{ name: 'Hal naar de trap', at: [90, 85.2, 0.15], look: [91.2, 1.95, 94] } as (typeof SPOTS)[number], SPOTS[3]];
export function walked(ms: number[]): Walk {
  const mean = ms.reduce((a, b) => a + b, 0) / Math.max(1, ms.length), n = Math.ceil(ms.length / 5), r = (x: number) => +x.toFixed(2);
  return { fps: ms.length ? r(1000 / mean) : 0, median: r(quantile(ms, 0.5)), p95: r(quantile(ms, 0.95)), p99: r(quantile(ms, 0.99)), worst: r(ms.length ? Math.max(...ms) : 0), hitches: ms.filter((x) => x > 50).length, late: ms.length ? +(ms.filter((x) => x > 18).length / ms.length).toFixed(4) : 0, frames: ms.length, seconds: r(ms.reduce((a, b) => a + b, 0) / 1000), parts: ms.length ? Array.from({ length: 5 }, (_, i) => r(quantile(ms.slice(i * n, (i + 1) * n), 0.5))) : [] };
}
const lengths = WALK.slice(1).map((b, i) => Math.hypot(b[0] - WALK[i][0], b[1] - WALK[i][1])), TOTAL = lengths.reduce((a, b) => a + b, 0);
function place(g: Game, d: number, turn: { yaw: number } | null, face?: number, from?: number) {
  let k = 0; while (k < lengths.length - 1 && d > lengths[k]) d -= lengths[k++]; const a = WALK[k], b = WALK[k + 1], u = Math.min(1, d / lengths[k]), p = priv(g).player, x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, to = Math.atan2(b[0] - a[0], b[1] - a[1]);
  if (turn) { const q = Math.atan2(Math.sin(to - turn.yaw), Math.cos(to - turn.yaw)); turn.yaw += q * 0.14; } // a player turns, and quickly, but does not jump
  p.setPose({ x, y: g.world!.col.supportHeight(x, z, from ?? p.y, 0.42), z, yaw: turn ? turn.yaw : face ?? to, pitch: 0 });
}
/** Afterwards, and without haste: the same places at the same height (in steps of two metres nobody climbs a stair), seen in the same direction, forty of them. What the walk drew there should be as much. */
function again(g: Game, way: [number, number, number][]) {
  const p = priv(g), sun = sunPass(g.renderer), out: { at: number; tris: number }[] = []; for (let i = 0; i < 40 && way.length; i++) { const [at, yaw, y] = way[Math.floor(i * way.length / 40)]; for (let k = 0; k < 3; k++) { place(g, at, null, yaw, y); p.tick(0.1); } for (let k = 0; k < 4; k++) { sun.tris = 0; draw(g); if (sun.tris) continue; out.push({ at, tris: g.renderer.info.render.triangles }); break; } } sun.undo(); return out;
}
/** The doors open while you come nearer, as they would. */
const doors = (g: Game, open: boolean) => { g.state.open['door.front'] = open; g.state.open['door.entranceHall'] = open; g.world!.syncAll(); };
const start = (g: Game) => priv(g).player.setPose({ x: WALK[0][0], y: 0, z: WALK[0][1], yaw: 0, pitch: 0 });

export async function phoneRound(g: Game, c: Cfg, cfg: CfgId, t0: number, step: (t: string) => void, spoiled: () => string, o: { /** after the world is built, before anything is measured */ after?: () => void; turn?: boolean; proof?: boolean } = {}): Promise<PhoneRound | null> {
  const p = priv(g), gl = g.renderer.getContext(), px = new Uint8Array(4), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  step('Wereld opbouwen'); await nap(40); let t = performance.now(); await apply(g, c); o.after?.(); draw(g); done(); const build = Math.round(performance.now() - t); if (spoiled()) return null;
  step('Eerste gebruik van alle materialen'); await nap(20); pause(g); start(g); const programs = g.renderer.info.programs?.length ?? 0; let worst = 0, hitches = 0; t = performance.now();
  for (const open of [false, true]) { doors(g, open); for (let i = 0; i <= 60; i++) { const u = performance.now(); place(g, TOTAL * i / 60, null); p.tick(0.1); p.tick(0.1); draw(g); done(); const q = performance.now() - u; worst = Math.max(worst, q); if (q > 50) hitches++; if (i % 4 === 0) await nap(0); if (!open && i > 30) break; } }
  const first = { ms: Math.round(performance.now() - t), worst: +worst.toFixed(1), programs: (g.renderer.info.programs?.length ?? 0) - programs, hitches }; if (spoiled()) return null;
  step('Wandeling: buiten, hal, trap op, trap af, woonkamer'); doors(g, false); start(g); for (let i = 0; i < 45; i++) p.tick(1 / 30); resume(g); await nap(600);
  const ms: number[] = [], turn = { yaw: 0 }; let last = 0, d = 0, opened = 0; for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); const eye = o.proof ? new Proof(g) : null, way: [number, number, number][] = []; eye?.start();
  await new Promise<void>((end) => { const f = (now: number) => { const dt = last ? now - last : 0; if (last) ms.push(dt); last = now; d += PACE.speed * Math.min(0.1, dt / 1000); if (d >= TOTAL || spoiled()) return end(); if (opened < 1 && d > 12) { opened = 1; g.state.open['door.front'] = true; g.world!.syncAll(); } if (opened < 2 && d > 19) { opened = 2; g.state.open['door.entranceHall'] = true; g.world!.syncAll(); } place(g, d, turn); if (eye) { eye.mark = d; way.push([d, turn.yaw, p.player.y]); } requestAnimationFrame(f); }; requestAnimationFrame(f); }); const proof = await eye?.stop(); let whole: ReturnType<typeof complete> | undefined; if (eye && !spoiled()) { pause(g); const plain = eye.seen.filter((s) => !s.sun), there = new Set(plain.map((s) => s.at)); whole = complete(again(g, way.filter(([at]) => at > 24 && there.has(at))), plain, 24); resume(g); }
  const around = o.turn ? await turns(g, step, spoiled) : undefined; pause(g); if (spoiled()) return null;
  const spots: Cost[] = [], flows: (Flow & { spot: string })[] = []; for (const s of SPOT) { step(`Rekentijd per beeld: ${s.name}`); await nap(20); spots.push(await cost(g, s, 160, 5)); if (eye) flows.push({ spot: s.name, ...await flow(g, 1000) }); }
  const v = device(g), heap = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize; if (spoiled()) return null;
  return { cfg, aa: v.antialias, dpr: v.gameDpr, resolution: v.resolution, quality: v.quality, shadows: v.shadows, stand: v.stand, minute: +((Date.now() - t0) / 60000).toFixed(1), build, first, walk: walked(ms), ...(around ? { turn: around } : {}), ...(proof ? { proof, whole, flow: flows } : {}), spots, memory: { ...memory(g), ...(heap ? { heapMB: +(heap / 1e6).toFixed(0) } : {}) } };
}
/** Twice around on the spot, in the hall and in the living room, a full turn in three seconds: what comes into view all at once. */
export async function turns(g: Game, step: (t: string) => void, spoiled: () => string): Promise<Walk> {
  step('Rondkijken in hal en woonkamer'); const p = priv(g).player, ms: number[] = [];
  for (const [x, z] of [[90, 88.4], [79, 88.4]]) { p.setPose({ x, y: g.world!.col.supportHeight(x, z, 0.5, 0.42), z, yaw: 0, pitch: 0 }); await nap(400); let last = 0, a = 0; await new Promise<void>((end) => { const f = (now: number) => { const dt = last ? now - last : 0; if (last) ms.push(dt); last = now; a += Math.min(100, dt) / 3000 * Math.PI * 2; if (a > Math.PI * 4 || spoiled()) return end(); p.yaw = a; requestAnimationFrame(f); }; requestAnimationFrame(f); }); }
  return walked(ms);
}
/** The walk again and again: heat, and whether memory keeps growing. */
export async function laps(g: Game, seconds: number, step: (t: string) => void, spoiled: () => string): Promise<Walk[]> {
  const out: Walk[] = [], t0 = performance.now(); let k = 0; doors(g, true); start(g); resume(g); await nap(400);
  while (performance.now() - t0 < seconds * 1000 && !spoiled()) { step(`Doorlopen, ronde ${++k}, nog ${Math.max(0, Math.round(seconds - (performance.now() - t0) / 1000))} seconden`); const ms: number[] = [], turn = { yaw: 0 }; let last = 0, d = 0; await new Promise<void>((end) => { const f = (now: number) => { const dt = last ? now - last : 0; if (last) ms.push(dt); last = now; d += PACE.speed * Math.min(0.1, dt / 1000); if (d >= TOTAL || spoiled()) return end(); place(g, d, turn); requestAnimationFrame(f); }; requestAnimationFrame(f); }); out.push(walked(ms)); }
  pause(g); return out;
}
/** What the numbers mean for this device, in words that do not promise more than was measured. */
export function advice(rows: PhoneRound[]): string {
  const fine = STEPS.filter((s) => { const v = rows.filter((r) => r.cfg === 'HV' && r.dpr === s.dpr); return v.length > 0 && v.every((r) => r.walk.p95 <= 18 && r.spots.every((q) => q.ms <= 13.5)); }).at(-1), n = (x: number) => x.toLocaleString('nl');
  return fine ? `De verfijnde hal haalt op dit toestel 60 beelden per seconde tot en met scherpte ${n(fine.dpr)}${fine.aa ? ' met zachte randen' : ''}, met een vijfde van de tijd over. Dit zegt niets over andere telefoons.` : 'De verfijnde hal houdt op dit toestel in geen enkele stand 60 beelden per seconde met ruimte over.';
}

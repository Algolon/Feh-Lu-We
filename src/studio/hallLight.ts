// VIS-05D: the light of the definitive hall. Two halves:
//  - where light can come: hall and entrance of the baked field (world/lightField.ts), computed again with this stair, this passage and this
//    furniture standing there (scripts/lightfield/bake.mjs, FIELD_STUDY=cfg:HD). Nothing of the old stair's shade is left in it.
//    Its four channels in the hall: near shade, daylight with the front door open, daylight with it shut, and how much of the candles is in sight.
//  - what it looks like at an hour of the day: level, fall towards the back of the house, colour, and how much of the lamps is left. Daylight comes in
//    at the south only (front door, window over it, the glass passage), so every hour reads as a way from light into shade, or the other way round.
import type { GameApi, World } from '../interactions/world';
import { BACK_LAMPS, READ_LAMP, FIELD_SUN, HALL_CROWN, HALL_FIXED, HALL_DAY, HALL_TINT } from '../world/lightField';

/** Plan metres of the part, and layers. */
const PART = { x0: 85, x1: 95, z0: 76, z1: 104, ny: 22 };
const parts = new Map<string, Uint8Array>();
export async function hallField(data: Uint8Array, b: { x0: number; z0: number; nx: number; nz: number }, own = false) {
  const W = (PART.x1 - PART.x0) * 4, H = (PART.z1 - PART.z0) * 4, i0 = Math.round((PART.x0 - b.x0) * 4), k0 = Math.round((PART.z0 - b.z0) * 4);
  let part = parts.get(`${own}`) ?? null; if (!part) { const r = await fetch(own ? new URL('./achter-licht.bin', import.meta.url).href : new URL('./hal-licht.bin', import.meta.url).href); if (!r.ok) return; const f = await r.blob(); if (f.size < 9) return; part = new Uint8Array(await new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); if (part.length !== W * H * PART.ny * 4) { console.warn('hall light: baked for another plan'); return; } parts.set(`${own}`, part); }
  for (let c = 0, o = 0; c < 4; c++) for (let y = 0; y < PART.ny; y++) for (let z = 0; z < H; z++) for (let x = 0, v = 0; x < W; x++, o++) { v = x ? (v + part[o]) & 255 : part[o]; data[((y * b.nz + z + k0) * b.nx + x + i0) * 4 + c] = v; }
}

/** level of the indoor light at night and by day; share of it far from the light; extra near it; what the lamps lose by day */
export const HALL_LOOK = { night: 0.42, ambient: 1.17, floor: 0.6, window: 1.4, lampsAway: 0.74, cool: [0.95, 1.0, 1.06], gold: [1.08, 0.99, 0.88], blue: [0.6, 0.86, 1.5], lamp: [0.94, 0.97, 1.08], /** the candles: colour × strength, by day and in the evening */ crown: [1.0, 0.75, 0.46], candle: [7, 44], /** the lantern in the vestibule */ porch: [1.2, 9], /** VIS-06D: light left in the air of back hall and landing by their lamps */ back: [2.6, 8], /** by day, in the last hour of sun, and at dusk: the garden through the glass door */ garden: [22, 24, 9] };
const ss = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** VIS-05F: the same day, but the evening is made of places instead of one level: less from the crown on walls far away, deeper corners, the lamps on their own. */
export const FINE_LOOK: typeof HALL_LOOK = { ...HALL_LOOK, night: 0.36, crown: [1.0, 0.78, 0.52], candle: [7, 34], porch: [1.2, 8] };
/** Which lamps the hall draws itself, with what is left of each by day. The lamp on the console keeps its switch. */
const OWN: Record<string, number> = { 'fixed.85.08.83.20': 2.3, 'fixed.94.92.88.20': 1.7, 'fixed.85.08.95.60': 1.7, 'lamp.hallConsole': 1.9 };
export function hallAir(w: World, g: GameApi, own = false, heart = 4.72) {
  if (own) { // when all lamps of the house are there
    const at = HALL_FIXED.value, S: { l: World['lamps'][number]; k: number; now: number }[] = []; let ready = false; at[4].set(heart, 0, 0, 0);
    w.onUpdate((dt = 1) => { if (!ready) { ready = true; for (const l of w.lamps) { if (l.id === 'lamp.hallChandelier') l.own = true; const k = OWN[l.id]; if (!k || S.length === 4) continue; l.own = true; S.push({ l, k, now: l.on() ? 1 : 0 }); [l.pos.x + (l.id.startsWith('fixed') ? (l.pos.x > 90 ? 0.2 : -0.2) : 0), l.pos.y, l.pos.z].forEach((v, axis) => at[axis].setComponent(S.length - 1, v)); } }
      S.forEach((s, i) => { s.now += ((s.l.on() ? 1 : 0) - s.now) * Math.min(1, dt * 5); at[3].setComponent(i, s.k * s.now); }); });
    const undo = w.dispose.bind(w); w.dispose = () => { for (const v of at) v.set(0, 0, 0, 0); undo(); };
  }
  const up = () => g.state.lit['lamp.landing'] ?? true; let lu = up() ? 1 : 0;
  const on = () => g.state.lit['lamp.hallChandelier'] ?? true; let lit = on() ? 1 : 0;
  const L = own ? FINE_LOOK : HALL_LOOK, fresh = (dt = 1) => { lit += ((on() ? 1 : 0) - lit) * Math.min(1, dt * 4); const el = FIELD_SUN.elevation, day = ss(el, -3, 18), gold = FIELD_SUN.low * ss(el, 2, 16), blue = ss(el, -10.5, -4) * (1 - day), warm = (1 - day) * (1 - blue), sum = Math.max(day + 0.75 * blue + 0.55 * warm, 1e-3);
    const c = [0, 1, 2].map((i) => (day * (L.cool[i] + (L.gold[i] - L.cool[i]) * gold) + 0.75 * blue * L.blue[i] + 0.55 * warm * L.lamp[i]) / sum); HALL_TINT.value.set(c[0], c[1], c[2], Math.min(1, sum));
    HALL_DAY.value.set(L.night + (L.ambient - L.night) * day - 0.14 * gold - 0.02 * blue, L.floor - 0.1 * gold + 0.3 * warm, L.window * (1 + 0.2 * gold) * day + 1.5 * blue, 1 - L.lampsAway * day - 0.12 * blue); const k = lit * (L.candle[0] + (L.candle[1] - L.candle[0]) * (1 - day)) * (1 + 0.8 * gold) * (1 - 0.18 * blue); garden = L.garden[0] * day + (L.garden[1] - L.garden[0]) * gold + L.garden[2] * blue; HALL_CROWN.value.set(L.crown[0] * k, L.crown[1] * k, L.crown[2] * k, L.porch[0] + (L.porch[1] - L.porch[0]) * (1 - day)); };
  let garden = 0; const glow = (dt = 1) => { fresh(dt); lu += ((up() ? 1 : 0) - lu) * Math.min(1, dt * 5); const k = HALL_DAY.value.w * (1 - 0.6 * garden / (L.garden[1] + 0.6 * garden)); /* beside daylight a lamp hardly tints a wall */ BACK_LAMPS.value.set(L.back[0] * k, L.back[1] * k * lu, garden); READ_LAMP.value.w = 13 * k * (1 - 0.5 * garden / (L.garden[1] + 0.2 * garden)); };
  w.onUpdate(glow); glow(); const undo = w.dispose.bind(w); w.dispose = () => { HALL_DAY.value.set(1, 1, 0, 1); HALL_TINT.value.set(1, 1, 1, 0); HALL_CROWN.value.set(0, 0, 0, 0); BACK_LAMPS.value.set(0, 0, 0); READ_LAMP.value.set(0, 0, 0, 0); undo(); };
}

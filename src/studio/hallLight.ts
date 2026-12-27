// VIS-05D: the light of the definitive hall. Two halves:
//  - where light can come: hall and entrance of the baked field (world/lightField.ts), computed again with this stair, this passage and this
//    furniture standing there (scripts/lightfield/bake.mjs, FIELD_STUDY=cfg:HD). Nothing of the old stair's shade is left in it.
//    Its four channels in the hall: near shade, daylight with the front door open, daylight with it shut, and how much of the candles is in sight.
//  - what it looks like at an hour of the day: level, fall towards the back of the house, colour, and how much of the lamps is left. Daylight comes in
//    at the south only (front door, window over it, the glass passage), so every hour reads as a way from light into shade, or the other way round.
import type { GameApi, World } from '../interactions/world';
import { FIELD_SUN, HALL_CROWN, HALL_DAY, HALL_TINT } from '../world/lightField';

/** Plan metres of the part, and layers. */
const PART = { x0: 85, x1: 95, z0: 76, z1: 104, ny: 22 };
let part: Uint8Array | null = null;
export async function hallField(data: Uint8Array, b: { x0: number; z0: number; nx: number; nz: number }) {
  const W = (PART.x1 - PART.x0) * 4, H = (PART.z1 - PART.z0) * 4, i0 = Math.round((PART.x0 - b.x0) * 4), k0 = Math.round((PART.z0 - b.z0) * 4);
  if (!part) { const r = await fetch(new URL('./hal-licht.bin', import.meta.url).href); if (!r.ok) return; const f = await r.blob(); if (f.size < 9) return; part = new Uint8Array(await new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); if (part.length !== W * H * PART.ny * 4) { console.warn('hall light: baked for another plan'); part = null; return; } }
  for (let c = 0, o = 0; c < 4; c++) for (let y = 0; y < PART.ny; y++) for (let z = 0; z < H; z++) for (let x = 0, v = 0; x < W; x++, o++) { v = x ? (v + part[o]) & 255 : part[o]; data[((y * b.nz + z + k0) * b.nx + x + i0) * 4 + c] = v; }
}

/** level of the indoor light at night and by day; share of it far from the light; extra near it; what the lamps lose by day */
export const HALL_LOOK = { night: 0.42, ambient: 1.17, floor: 0.6, window: 1.4, lampsAway: 0.74, cool: [0.95, 1.0, 1.06], gold: [1.08, 0.99, 0.88], blue: [0.6, 0.86, 1.5], lamp: [0.94, 0.97, 1.08], /** the candles: colour × strength, by day and in the evening */ crown: [1.0, 0.75, 0.46], candle: [7, 44], /** the lantern in the vestibule */ porch: [1.2, 9] };
const ss = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function hallAir(w: World, g: GameApi) {
  const on = () => g.state.lit['lamp.hallChandelier'] ?? true; let lit = on() ? 1 : 0;
  const L = HALL_LOOK, fresh = (dt = 1) => { lit += ((on() ? 1 : 0) - lit) * Math.min(1, dt * 4); const el = FIELD_SUN.elevation, day = ss(el, -3, 18), gold = FIELD_SUN.low * ss(el, 2, 16), blue = ss(el, -10.5, -4) * (1 - day), warm = (1 - day) * (1 - blue), sum = Math.max(day + 0.75 * blue + 0.55 * warm, 1e-3);
    const c = [0, 1, 2].map((i) => (day * (L.cool[i] + (L.gold[i] - L.cool[i]) * gold) + 0.75 * blue * L.blue[i] + 0.55 * warm * L.lamp[i]) / sum); HALL_TINT.value.set(c[0], c[1], c[2], Math.min(1, sum));
    HALL_DAY.value.set(L.night + (L.ambient - L.night) * day - 0.14 * gold - 0.02 * blue, L.floor - 0.1 * gold + 0.3 * warm, L.window * (1 + 0.2 * gold) * day + 1.5 * blue, 1 - L.lampsAway * day - 0.12 * blue); const k = lit * (L.candle[0] + (L.candle[1] - L.candle[0]) * (1 - day)) * (1 + 0.8 * gold) * (1 - 0.18 * blue); HALL_CROWN.value.set(L.crown[0] * k, L.crown[1] * k, L.crown[2] * k, L.porch[0] + (L.porch[1] - L.porch[0]) * (1 - day)); };
  w.onUpdate(fresh); fresh(); const undo = w.dispose.bind(w); w.dispose = () => { HALL_DAY.value.set(1, 1, 0, 1); HALL_TINT.value.set(1, 1, 1, 0); HALL_CROWN.value.set(0, 0, 0, 0); undo(); };
}

// PERF-01 — the rules of review/proof.ts without the game, so that they can be tried out in a test: what counts as finished, and when a measurement is not to be believed.
type GL = WebGL2RenderingContext;
export const quantile = (a: number[], q: number) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))] ?? 0;
export interface Spread { median: number; p95: number; p99: number; worst: number }
export const spread = (a: number[]): Spread => { const r = (x: number) => +x.toFixed(2); return { median: r(quantile(a, 0.5)), p95: r(quantile(a, 0.95)), p99: r(quantile(a, 0.99)), worst: r(a.length ? Math.max(...a) : 0) }; };
export const range = (a: number[]) => a.length ? [Math.min(...a), quantile(a, 0.5), Math.max(...a)] : [];

/** Pictures handed to the graphics card and not yet reported done. Looked at once per turn: a fence is seen a turn late at most, so `waits` is an upper bound. */
export class Fences {
  private open: { s: WebGLSync; t: number }[] = []; done = 0; most = 0; failed = 0; waits: number[] = []; at: number[] = [];
  constructor(private gl: Pick<GL, 'fenceSync' | 'clientWaitSync' | 'deleteSync' | 'flush' | 'SYNC_GPU_COMMANDS_COMPLETE' | 'ALREADY_SIGNALED' | 'CONDITION_SATISFIED' | 'WAIT_FAILED'>, private now = () => performance.now()) {}
  get pending() { return this.open.length; }
  add() { const s = this.gl.fenceSync(this.gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!s) { this.failed++; return; } this.gl.flush(); this.open.push({ s, t: this.now() }); this.most = Math.max(this.most, this.open.length); }
  look() { // in order: a later one cannot be done before an earlier one
    while (this.open.length) { const { s, t } = this.open[0], r = this.gl.clientWaitSync(s, 0, 0); if (r === this.gl.WAIT_FAILED) this.failed++; else if (r !== this.gl.ALREADY_SIGNALED && r !== this.gl.CONDITION_SATISFIED) return; else { this.done++; const n = this.now(); this.waits.push(n - t); this.at.push(n); } this.gl.deleteSync(s); this.open.shift(); }
  }
  drop() { for (const o of this.open) this.gl.deleteSync(o.s); this.open.length = 0; }
}

export function gpuVerdict(there: boolean, ms: number[], asked: number, dropped: number): { gpu: Spread | null; why: string } {
  if (!there) return { gpu: null, why: 'deze browser geeft de klok van de videokaart niet vrij' };
  if (ms.length < 10 || ms.length < asked * 0.5) return { gpu: null, why: `te weinig geldige waarden (${ms.length} van ${asked}, ${dropped} verworpen)` };
  if (quantile(ms, 0.9) <= 0) return { gpu: null, why: 'de klok geeft alleen nullen' };
  return { gpu: spread(ms), why: '' };
}

export interface Surface { canvas: [number, number]; buffer: [number, number]; expected: [number, number]; samples: number; askedAA: boolean }
export interface Evidence {
  seconds: number; callbacks: number; pictures: number; poses: number; finished: number; /** a second */ rate: { asked: number; drawn: number; finished: number };
  /** pictures at the card at once, the most */ backlog: number; /** ms from handing over to seen done, one turn too long at most */ wait: Spread; fenceFailed: number;
  /** ms of the game itself per picture (moving, visibility, handing over) */ cpu: Spread; gpu: Spread | null; gpuWhy: string; gpuSamples: number; gpuDropped: number;
  tris: number[]; calls: number[]; surface: Surface; /** cannot be measured in a page */ shown: 'onbekend';
}
/** Was the whole house there all along? The walk against the same places drawn again afterwards, looking the same way: the middle and the lowest tenth of the shares. */
export function complete(ref: { at: number; tris: number }[], seen: { at: number; tris: number }[], from: number): { places: number; share: number; low: number } {
  const all: number[] = []; for (const q of ref) { if (q.at < from) continue; let best: { at: number; tris: number } | null = null; for (const s of seen) if (Math.abs(s.at - q.at) < Math.abs((best?.at ?? 1e9) - q.at)) best = s; if (best && Math.abs(best.at - q.at) < 0.5 && q.tris) all.push(best.tris / q.tris); }
  return { places: all.length, share: +quantile(all, 0.5).toFixed(3), low: +quantile(all, 0.1).toFixed(3) };
}
/** What is wrong with a measurement, in words; empty when the pictures a second may be called pictures. `moving`: the camera was meant to go somewhere all the time. */
export function doubts(e: Evidence, moving = true): string[] {
  const out: string[] = [], pct = (a: number, b: number) => Math.round(100 * a / Math.max(1, b)), s = e.surface;
  if (e.pictures < e.callbacks * 0.97 - 2) out.push(`het spel tekende in ${pct(e.pictures, e.callbacks)}% van de beurten een beeld`);
  if (e.finished < e.pictures * 0.97 - 2) out.push(`de videokaart maakte ${pct(e.finished, e.pictures)}% van de beelden af`);
  if (moving && e.poses < e.pictures * 0.95 - 3) out.push(`de camera stond in ${100 - pct(e.poses, e.pictures)}% van de beelden stil`);
  if (s.buffer[0] !== s.canvas[0] || s.buffer[1] !== s.canvas[1]) out.push(`de browser gaf een kleiner tekenvlak (${s.buffer.join('×')} in plaats van ${s.canvas.join('×')})`);
  if (Math.abs(s.canvas[0] - s.expected[0]) > 2 || Math.abs(s.canvas[1] - s.expected[1]) > 2) out.push(`het tekenvlak is ${s.canvas.join('×')}, verwacht ${s.expected.join('×')}`);
  if (s.askedAA && s.samples < 2) out.push('zachte randen gevraagd, maar niet gekregen');
  return out;
}

export const perPicture = (at: number[]) => { const n = Math.floor(at.length * 0.25), a = at.slice(n); return a.length > 1 ? (a.at(-1)! - a[0]) / (a.length - 1) : 0; }; // the first quarter is for the clocks to rise
export function caught(plain: Evidence, third: Evidence, load: { turns: number; ms: number }[], heavy: Evidence) {
  const [a, b, c] = load, x = b && a ? b.ms - a.ms : 0, y = c && a ? c.ms - a.ms : 0;
  return { third: third.pictures < third.callbacks * 0.45 && third.pictures > third.callbacks * 0.22 && doubts(third, false).length > 0 && doubts(plain, false).every((d) => !d.includes('tekende')), load: x > Math.max(1, a.ms * 0.15) && y / x > 1.4 && y / x < 2.8, heavy: heavy.rate.finished < plain.rate.finished * 0.85 || heavy.wait.median > plain.wait.median * 1.5 };
}

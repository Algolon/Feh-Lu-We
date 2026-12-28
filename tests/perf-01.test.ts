// PERF-01: the measurement must notice when it is wrong, and the proposal for a following sharpness must stay calm. Pure parts only; on a real page: scripts/meting-loop.mjs.
import { describe, expect, it } from 'vitest';
import { caught, complete, doubts, Fences, gpuVerdict, perPicture, type Evidence } from '../src/review/proofRules';
import { LIMITS, Sharpness, type Change } from '../src/review/dynres';

const s = { median: 1, p95: 1, p99: 1, worst: 1 };
const seen = (o: Partial<Evidence> = {}): Evidence => ({ seconds: 2, callbacks: 240, pictures: 240, poses: 239, finished: 240, rate: { asked: 120, drawn: 120, finished: 120 }, backlog: 1, wait: { ...s, median: 8 }, fenceFailed: 0, cpu: s, gpu: null, gpuWhy: '', gpuSamples: 0, gpuDropped: 0, tris: [], calls: [], surface: { canvas: [540, 933], buffer: [540, 933], expected: [540, 933], samples: 4, askedAA: true }, shown: 'onbekend', ...o });

describe('what a measurement may claim', () => {
  it('has no doubts about a good one', () => expect(doubts(seen())).toEqual([]));
  it('sees a game that draws less often than it is asked, though the browser keeps its pace', () => {
    const e = seen({ pictures: 80, finished: 80, poses: 80, rate: { asked: 120, drawn: 40, finished: 40 } }); expect(doubts(e).join()).toContain('33% van de beurten');
    expect(caught(seen(), e, [{ turns: 0, ms: 8 }, { turns: 64, ms: 14 }, { turns: 128, ms: 20 }], seen({ rate: { asked: 60, drawn: 60, finished: 60 } }))).toEqual({ third: true, load: true, heavy: true });
  });
  it('does not call itself good when more work for the card changes nothing', () => {
    const c = caught(seen(), seen(), [{ turns: 0, ms: 8 }, { turns: 64, ms: 8.1 }, { turns: 128, ms: 8 }], seen()); expect(c).toEqual({ third: false, load: false, heavy: false });
  });
  it('sees unfinished pictures, a camera that stands still, a smaller surface and missing soft edges', () => {
    expect(doubts(seen({ finished: 120 })).join()).toContain('maakte 50%'); expect(doubts(seen({ poses: 60 })).join()).toContain('75% van de beelden stil'); expect(doubts(seen({ poses: 1 }), false)).toEqual([]);
    expect(doubts(seen({ surface: { ...seen().surface, buffer: [400, 700] } })).join()).toContain('kleiner tekenvlak'); expect(doubts(seen({ surface: { ...seen().surface, samples: 0 } })).join()).toContain('zachte randen');
  });
  it('sees a house that was not all there', () => {
    const ref = [10, 30, 40, 50].map((at) => ({ at, tris: 400 })); expect(complete(ref, [{ at: 30.1, tris: 400 }, { at: 40, tris: 400 }, { at: 50, tris: 396 }], 24)).toEqual({ places: 3, share: 1, low: 0.99 });
    expect(complete(ref, ref.map((r) => ({ ...r, tris: 100 })), 24).share).toBe(0.25); expect(complete(ref, [], 24).places).toBe(0);
  });
  it('gives no time of the graphics card without good ground', () => {
    expect(gpuVerdict(false, [], 0, 0).gpu).toBeNull(); expect(gpuVerdict(true, [5, 5], 60, 40).why).toContain('2 van 60'); expect(gpuVerdict(true, Array(50).fill(0), 50, 0).gpu).toBeNull(); expect(gpuVerdict(true, Array(50).fill(6), 50, 0).gpu?.median).toBe(6);
  });
  it('counts fences in order, once, and not before the card says so', () => {
    let t = 0; const state = new Map<object, number>(), dropped: object[] = [], gl = { SYNC_GPU_COMMANDS_COMPLETE: 1, ALREADY_SIGNALED: 2, CONDITION_SATISFIED: 3, WAIT_FAILED: 4, flush() {}, fenceSync: () => { const o = {}; state.set(o, 0); return o; }, clientWaitSync: (o: object) => state.get(o), deleteSync: (o: object) => dropped.push(o) }, f = new Fences(gl as never, () => t);
    f.add(); t = 5; f.add(); const [a, b] = [...state.keys()]; f.look(); expect([f.done, f.pending, f.most]).toEqual([0, 2, 2]); state.set(b, 2); f.look(); expect(f.done).toBe(0); t = 12; state.set(a, 3); f.look(); expect([f.done, f.pending]).toEqual([2, 0]); expect(f.waits).toEqual([12, 7]); expect(dropped).toHaveLength(2);
  });
  it('takes the pace from the pictures after the clocks have risen', () => { expect(perPicture([0, 40, 50, 60, 70, 80, 90, 100])).toBeCloseTo(10); expect(perPicture([3])).toBe(0); });
});

/** A made-up phone: the card needs `ms1` at sharpness 1 and more with the pixels; the screen shows at most `hz` a second. `heat(s)`: how much slower it is after s seconds. */
function phone(minutes: number, ms1: number, cpu: number, start: number, heat = (_: number) => 1, hz = 60) {
  const c = new Sharpness(start), log: (Change & { s: number })[] = []; let t = 0, late = 0, n = 0;
  while (t < minutes * 60) { const card = ms1 * (0.35 + 0.65 * c.now ** 2) * heat(t), slot = 1000 / hz, ms = Math.ceil(Math.max(card, cpu) / slot - 1e-6) * slot; t += ms / 1000; n++; if (ms > 17) late++; const d = c.picture(ms, cpu); if (d) log.push({ ...d, s: Math.round(t) }); }
  return { log, end: c.now, late: late / n };
}
describe('a sharpness that follows the phone (proposal)', () => {
  it('goes down within seconds when it is too heavy, and then stays where it fits', () => { const r = phone(10, 8, 3, 2); expect(r.log[0].why).toBe('te zwaar'); expect(r.log[0].s).toBeLessThan(5); expect(r.end).toBeLessThanOrEqual(1.5); expect(r.late).toBeLessThan(0.06); });
  it('does not keep trying: every failed try waits twice as long', () => { const tries = phone(30, 8, 3, 1.5).log.filter((x) => x.why === 'proef').map((x) => x.s), gaps = tries.slice(1).map((x, i) => x - tries[i]); expect(tries.length).toBeLessThan(12); for (let i = 1; i < Math.min(3, gaps.length); i++) expect(gaps[i]).toBeGreaterThan(gaps[i - 1]); });
  it('reaches the sharpest step on a strong phone and stays there', () => { const r = phone(5, 3, 3, 1.5); expect(r.end).toBe(2); expect(r.log).toHaveLength(2); });
  it('leaves the sharpness alone when the processor is what takes the time', () => expect(phone(3, 2, 22, 1.5).log).toEqual([]));
  it('comes down when the phone grows warm', () => { const r = phone(12, 6, 3, 2, (s) => (s > 300 ? 1.5 : 1)); expect(r.end).toBeLessThan(2); expect(r.late).toBeLessThan(0.08); });
  it('forgets a window in which something else took the time, and never leaves its steps', () => { const c = new Sharpness(1); for (let i = 0; i < 400; i++) { expect(c.picture(i % 20 ? 40 : 900, 3)).toBeNull(); } expect(c.now).toBe(LIMITS.steps[0]); });
});

// PERF-01 — a proposal, used by nothing yet: the sharpness follows what the phone can keep up with. Pure, so that it can be tried against made-up phones (tests/perf-01.test.ts).
// Why it is this careful: a page cannot see how much room is left once every picture is on time, so going sharper is always a try; and on a surface with soft edges every change
// makes the whole surface anew (the phone measurement times that: `schakel`). So: down at once when it is clearly too heavy, up seldom, and a try that failed waits longer each time.
export interface Limits { /** pixels per screen point, rough to sharp */ steps: readonly number[]; /** ms a picture may take */ target: number; /** seconds looked at together */ window: number; /** quiet seconds before a try at sharper */ calm: number; /** longest wait between tries */ patience: number }
export const LIMITS: Limits = { steps: [1, 1.25, 1.5, 1.75, 2], target: 1000 / 60, window: 1.5, calm: 20, patience: 320 };
export type Why = 'te zwaar' | 'proef' | 'terug na proef';
export interface Change { to: number; why: Why }
export class Sharpness {
  private i: number; private ms: number[] = []; private cpu: number[] = []; private sum = 0; private heavy = 0; private quiet = 0; private wait: number; private trying = 0;
  constructor(start: number, private l: Limits = LIMITS, /** highest step the profile allows */ private top = l.steps.length - 1) { this.i = Math.min(top, Math.max(0, l.steps.filter((s) => s <= start).length - 1)); this.wait = l.calm; }
  get now() { return this.l.steps[this.i]; }
  /** Something else took the time (loading, a door to another scene, the page was away): forget this window. */
  skip() { this.ms.length = this.cpu.length = 0; this.sum = 0; }
  /** One picture: ms since the last, and ms of the game itself. Fewer pixels only help when the card is what takes the time, so a slow processor changes nothing. */
  picture(ms: number, cpu: number): Change | null {
    if (ms > 250) { this.skip(); return null; }
    this.ms.push(ms); this.cpu.push(cpu); this.sum += ms / 1000; if (this.sum < this.l.window) return null;
    const at = (a: number[], q: number) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) * q)], late = at(this.ms, 0.8) > this.l.target * 1.2, card = at(this.cpu, 0.5) < this.l.target * 0.7, s = this.sum; this.skip();
    if (this.trying > 0) this.trying -= s;
    if (late && card) {
      this.quiet = 0; if (++this.heavy < 2 || this.i === 0) return null; this.heavy = 0; this.i--; const failed = this.trying > 0; this.trying = 0;
      if (failed) this.wait = Math.min(this.l.patience, this.wait * 2); return { to: this.now, why: failed ? 'terug na proef' : 'te zwaar' };
    }
    this.heavy = 0; if (late) { this.quiet = 0; return null; }
    this.quiet += s; if (this.quiet < this.wait || this.i >= this.top) return null; this.quiet = 0; this.i++; this.trying = this.wait; return { to: this.now, why: 'proef' };
  }
}

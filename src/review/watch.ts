// VIS-05: a round of a measurement only counts when nothing disturbed it. On 27 December 2026 a phone lay on its side during one of eight rounds
// (416.636 instead of 160.450 triangles at the porch) while the result, which compared the screen at the start and at the very end, still mixed it with the rest.
// This watches all the time: screen away, turned or resized, however short. A spoiled round is kept apart and done again.
export interface Screen { hidden(): boolean; size(): string; /** calls back on anything that may have changed one of the two; returns how to stop */ listen(f: () => void): () => void }
export interface Round<T> { value: T | null; /** empty: valid */ reason: string }
export class Watch {
  /** the size every round has to have */ readonly size: string; reason = ''; private stop: () => void;
  constructor(private s: Screen) { this.size = s.size(); this.stop = s.listen(() => this.look()); this.look(); }
  look() { if (this.s.hidden()) this.reason ||= 'scherm even weg'; else if (this.s.size() !== this.size) this.reason ||= 'scherm gedraaid of verkleind'; return this.reason; }
  /** Starts looking afresh; the screen may still be wrong. */
  fresh() { this.reason = ''; return this.look(); }
  end() { this.stop(); }
}
/** Does `work` until it went undisturbed, at most `tries` times. Waits first until the screen is there and as it was. Everything that was spoiled comes back too. */
export async function undisturbed<T>(w: Watch, work: () => Promise<T>, wait: (why: string) => Promise<void>, tries = 3): Promise<{ good: T | null; spoiled: Round<T>[] }> {
  const spoiled: Round<T>[] = [];
  for (let i = 0; i < tries; i++) {
    for (let k = 0; w.fresh() && k < 1200; k++) await wait(w.reason); // ten minutes, then the round is given up
    if (w.reason) { spoiled.push({ value: null, reason: w.reason }); continue; }
    const value = await work(); if (!w.look()) return { good: value, spoiled }; spoiled.push({ value, reason: w.reason });
  }
  return { good: null, spoiled };
}
/** The screen of this page. `drawn`: how large the picture is, in points. */
export const pageScreen = (drawn: () => string): Screen => ({
  hidden: () => document.hidden, size: () => `${innerWidth}×${innerHeight} ${drawn()}`,
  listen(f) { const o: [EventTarget, string][] = [[document, 'visibilitychange'], [window, 'resize'], [window, 'orientationchange'], ...(window.visualViewport ? [[window.visualViewport, 'resize'] as [EventTarget, string]] : [])]; for (const [t, n] of o) t.addEventListener(n, f); return () => { for (const [t, n] of o) t.removeEventListener(n, f); }; },
});

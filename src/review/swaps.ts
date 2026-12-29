// PERF-02 — old and new version in turn: what stays behind in memory after the third time is a leak. A test of its own, because on 29 December 2026 it took a
// whole measurement with it (build 2b84c4f0: three swaps of 5 to 6 seconds, the fourth not done after 103, screen away once). What it does differently since:
//   every swap says which part it is in before it starts, and keeps the time of each part      no part waits without end, and never on a card that must "finish"
//   time with the screen away does not count, and spoils only the swap that was running          what is done is handed over at once, whatever comes after
export interface Part { deel: string; ms: number }
export interface Swap { cfg: string; /** with the screen on */ ms: number; delen: Part[]; /** seconds with the screen away */ weg?: number; onderbroken?: boolean; /** where and why it ended; nothing after it was tried */ gestopt?: string; voorraad?: object }
/** A clock that stands still while the screen is away: a page that slept has not waited in vain. */
export class Awake {
  private at = 0; private gone = 0; turns = 0; private off: () => void;
  constructor(private d: Pick<Document, 'hidden' | 'addEventListener' | 'removeEventListener'> = document, private now = () => performance.now()) { const f = () => this.look(); d.addEventListener('visibilitychange', f); this.off = () => d.removeEventListener('visibilitychange', f); this.look(); }
  private look() { const t = this.now(); if (this.d.hidden) { if (!this.at) { this.at = t || 1e-9; this.turns++; } } else if (this.at) { this.gone += t - this.at; this.at = 0; } }
  get away() { return this.gone + (this.at ? this.now() - this.at : 0); }
  get hidden() { return !!this.at; }
  time() { return this.now() - this.away; }
  end() { this.off(); }
}
export interface Tools<Id extends string> {
  /** builds that version; calls `part` just before each part of the work */ build(id: Id, part: (name: string) => void): Promise<void>;
  /** hands one picture over; tells afterwards whether the card is done with it */ picture(): { done(): boolean; drop(): void };
  stock(): object; say(text: string): void; /** after each swap, finished or not */ keep(all: Swap[]): void; nap(ms: number): Promise<void>; clock: Awake; lost(): boolean;
}
const LATE = Symbol('late');
/** `limit`: ms of screen time for one swap. Stops at the first that takes longer: the world behind it is in an unknown state. */
export async function swapTest<Id extends string>(t: Tools<Id>, ids: Id[], limit = 60000): Promise<Swap[]> {
  const out: Swap[] = []; let again = 0;
  for (let i = 0; i < ids.length; i++) {
    const c = t.clock; while (c.hidden) await t.nap(200);
    const s: Swap = { cfg: ids[i], ms: 0, delen: [] }, t0 = c.time(), away = c.away, turns = c.turns; let name = '', at = t0; out.push(s);
    const part = (n: string) => { const u = c.time(); if (name) s.delen.push({ deel: name, ms: Math.round(u - at) }); name = n; at = u; s.ms = Math.round(u - t0); if (n) { t.say(`Geheugen: wissel ${i + 1} van ${ids.length}, ${n}`); s.gestopt = `bezig met ${n}`; t.keep(out); } };
    const watch = async () => { while (c.time() - t0 < limit) await t.nap(100); return LATE; };
    let pic: ReturnType<Tools<Id>['picture']> | null = null, over = false;
    const work = async () => { part('voorbereiden'); await t.nap(40); await t.build(ids[i], (n) => { if (!over) part(n); }); if (over) return; part('eerste beeld'); await t.nap(0); pic = t.picture(); part('wachten op de videokaart'); while (!over && !pic.done()) { if (t.lost()) throw new Error('tekenvlak verloren'); await t.nap(4); } if (!over) { part('rust'); await t.nap(500); } };
    let why = ''; try { if ((await Promise.race([work(), watch()])) === LATE) why = `na ${Math.round(limit / 1000)} seconden nog bezig met ${name}`; } catch (e) { why = `${name}: ${e instanceof Error ? e.message : e}`; }
    over = true; const last = name; part(''); (pic as { drop(): void } | null)?.drop(); if (c.away > away) s.weg = Math.round((c.away - away) / 100) / 10;
    if (why || t.lost()) { s.gestopt = why || `${last}: tekenvlak verloren`; t.keep(out); return out; }
    delete s.gestopt; if (c.turns > turns) { s.onderbroken = true; if (again++ < 3) i--; } s.voorraad = t.stock(); t.keep(out);
  }
  return out;
}

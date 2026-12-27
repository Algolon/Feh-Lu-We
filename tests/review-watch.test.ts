import { describe, expect, it } from 'vitest';
import { undisturbed, Watch, type Screen } from '../src/review/watch';

const screen = () => { let f = () => {}; const s = { away: false, at: '360×621', hidden: () => s.away, size: () => s.at, listen: (g: () => void) => { f = g; return () => { f = () => {}; }; }, change(o: { away?: boolean; at?: string }) { Object.assign(s, o); f(); } }; return s satisfies Screen & Record<string, unknown>; };

describe('a disturbed round of a measurement never counts', () => {
  it('sees a phone that was turned and turned back before the end', async () => {
    const s = screen(), w = new Watch(s); let n = 0;
    const r = await undisturbed(w, async () => { if (!n++) { s.change({ at: '780×292' }); s.change({ at: '360×621' }); return 416636; } return 160450; }, async () => {});
    expect(r.good).toBe(160450); expect(r.spoiled).toEqual([{ value: 416636, reason: 'scherm gedraaid of verkleind' }]);
  });
  it('sees a screen that was away for a moment', async () => {
    const s = screen(), w = new Watch(s); let n = 0;
    const r = await undisturbed(w, async () => { if (!n++) { s.change({ away: true }); s.change({ away: false }); } return n; }, async () => {});
    expect(r.good).toBe(2); expect(r.spoiled[0].reason).toBe('scherm even weg');
  });
  it('waits until the screen is as it was before it starts again', async () => {
    const s = screen(), w = new Watch(s); let waits = 0, done = 0; s.change({ at: '780×292' });
    const r = await undisturbed(w, async () => { done++; return s.at; }, async () => { if (++waits === 3) s.change({ at: '360×621' }); });
    expect([r.good, waits, done, r.spoiled.length]).toEqual(['360×621', 3, 1, 0]);
  });
  it('gives no value when it never went undisturbed', async () => {
    const s = screen(), w = new Watch(s);
    const r = await undisturbed(w, async () => { s.change({ away: true }); s.change({ away: false }); return 1; }, async () => {});
    expect(r.good).toBeNull(); expect(r.spoiled).toHaveLength(3);
  });
});

// VIS-05F: the whole puzzle chain, first lock to last letter, in the house with the new hall. The steps are those of `walkthrough` in scripts/e2e.mjs, read from that file so the two
// cannot drift apart; only the way over the stair differs, since the stair stands elsewhere, and the tutorial at home is left out (another scene, the hall is not in it).
//   REVIEW_URL=… node scripts/vis-05-hal-doorloop.mjs [HV|HD|V6A…V6M|A]
import { chromium } from 'playwright-core'; import { readFileSync } from 'node:fs';
const cfg = process.argv[2] ?? 'HV', read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8'), src = read('./e2e.mjs'), helpers = read('./e2e-helpers.js');
const cut = (a, b, from = 0) => { const i = src.indexOf(a, from), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`e2e.mjs changed: ${a}`); return src.slice(i, j); };
const swap = (t, a, b) => { if (t.split(a).length !== 2) throw new Error(`e2e.mjs changed: ${a}`); return t.replace(a, b); };
const UP = '[90, 86], [91.6, 88.8], [93.2, 90.1], [94, 91.4], [94.0, 96.3]', DOWN = '[94.0, 96.3], [94, 91.4], [93.2, 90.1], [91.6, 88.8], [90, 86]';
let steps = cut('    // --- arrival', "    const st = await E(page"); if (/^[HV]/.test(cfg)) { steps = swap(steps, '[90, 92], [94.0, 85.6], [94.0, 96.3]', UP); steps = swap(steps, '[94.0, 96.3], [94.0, 85.6]', DOWN); }
// VIS-07B: the garden door on the axis of the house
if (/^S7[PQ]/.test(cfg)) { steps = swap(steps, '[90, 121], [91.5, 111.0]', '[90, 121], [90, 111.0]'); steps = swap(steps, '[91.5, 108.6], [92.4, 106.5], [91.6, 104.6]', '[90, 108.6], [90, 106.5], [90.4, 104.8]'); }
// (stepping back from the lock takes 0.4 s by the clock, and the steps run faster than the clock)
steps = swap(steps, "await step('D: down the stair under", "await page.waitForTimeout(1500); await step('D: down the stair under");
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await b.newPage({ viewport: { width: 640, height: 360 } }), bad = [];
page.on('pageerror', (e) => bad.push(e.message)); page.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
await page.goto(`${process.env.REVIEW_URL ?? 'http://localhost:4180/'}?q=low&aa=0&dpr=1`); await page.waitForFunction(() => window.__bench, null, { timeout: 60000 }); await page.evaluate(() => __game.start(false));
await page.evaluate((c) => __bench.apply(__bench.CONFIGS[c]), cfg);
// what a player has on arrival, after the tutorial; doors and drawers as in a new game
await page.evaluate(() => { const g = __game; g.state.inventory = ['invitation', 'torch', 'matches', 'notebook', 'frontKey']; g.state.open = {}; g.state.unlocked = []; g.state.flags = { leftHome: true }; g.world.syncAll(); g.player.setPose({ x: 90, y: g.world.col.supportHeight(90, 8, 0, 0.42), z: 8, yaw: 0, pitch: 0 }); g.running = true; });
await page.evaluate(helpers); const shot = async () => {}, T0 = Date.now(); let n = 0, last = '';
const UIsrc = cut('const UI = {', 'async function walkthrough'); await page.evaluate(`${UIsrc.replace('const UI', 'window.UI')}`);
const step = async (label, fn, arg) => { last = label; const r = await page.evaluate(fn, arg); n++; console.log(`goed ${label}`); return r; };
const Fn = Object.getPrototypeOf(async () => {}).constructor;
try { await new Fn('page', 'step', 'shot', 'helpers', steps)(page, step, shot, helpers); } catch (e) { bad.push(`${last}: ${e.message.split('\n')[0]}`); }
console.log(cfg, n, 'stappen', bad.length ? 'FOUT ' + bad.slice(0, 4).join(' | ') : 'tot en met de eindbrief, goed', await page.evaluate(() => ({ clues: __game.state.clues.length, finished: !!__game.state.finished, minuten: +((window.__simTicks ?? 0) / 1800).toFixed(1) })), Math.round((Date.now() - T0) / 1000) + ' s');
await b.close(); process.exit(bad.length ? 1 : 0);

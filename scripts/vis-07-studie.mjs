// VIS-07: the same places in and around the billiard room for every direction (review build).
//   node scripts/vis-07-studie.mjs OUT V6D,S7A,S7B,S7C dag,avond [place,place…|alle]        SIZE=1280x720 DPR=1.5 REVIEW_URL=…
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const F = 0.15, UP = 3.35, PH = { dag: 0, goud: 0.33, schemer: 0.66, avond: 1 };
/** [stand x, z, height of the feet], [look at x, height, z] */
export const VIEWS = {
  voorplein: [[90, 70, 0], [90, 1.8, 90]], voordeur: [[90, 77.8, F], [90, 1.5, 104]], hal: [[90, 84.9, F], [90, 1.5, 104]], achterhal: [[89.4, 98.6, F], [90.2, 1.4, 107]], glasdeur: [[90, 102.6, F], [91.2, 1.35, 109.6]],
  kamer: [[89.6, 104.75, F], [93.6, 1.1, 108.6]], oost: [[94.4, 109.1, F], [88.6, 1.2, 105.2]], west: [[91.2, 105.0, F], [86, 1.1, 108.8]], hoek: [[88.7, 109.0, F], [94.2, 1.15, 105.2]], tuindeur: [[91.5, 109.2, F], [90.2, 1.4, 102]], tuin: [[91.7, 114.5, 0], [91.2, 1.6, 107]],
  gevel: [[90.4, 127, 0], [90, 2.9, 110]], schuin: [[99.5, 121, 0], [89, 2.3, 110]], zit: [[93.3, 105.75, F], [90.9, 1.3, 112], 1.2], galerij: [[88.4, 83.9, UP], [91.4, 4.3, 77.6]], aanstoot: [[90.35, 83.4, UP], [90.35, 4.0, 77]], terras: [[94.6, 118.6, 0.15], [89.6, 1.75, 110]], serre: [[117.4, 97.5, F], [124, 1.5, 105.5]], paneelzijde: [[89.0, 83.2, 3.35], [88.9, 4.2, 78.6]], raam: [[89.1, 77.5, UP], [91.2, 4.1, 82]],
  boven: [[88.0, 84.6, UP], [90.6, 4.1, 79.4]], tafel: [[90.9, 104.9, F], [92.4, 0.75, 107.4]],
};
if (process.argv[1].endsWith('vis-07-studie.mjs')) {
  const [out, dirs, phases = 'dag', only = 'alle'] = process.argv.slice(2), [W, H] = (process.env.SIZE ?? '960x540').split('x').map(Number); mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } });
  let bad = 0; const err = (t) => { if (bad++ < 4) console.log('ERR', t.slice(0, 500)); }; p.on('pageerror', (e) => err(e.stack ?? e.message)); p.on('console', (m) => (m.type() === 'error' || /INVALID/.test(m.text())) && err(m.text()));
  await p.goto(`${process.env.REVIEW_URL ?? 'http://localhost:4180/'}?q=${process.env.Q ?? 'low'}&aa=1&dpr=${process.env.DPR ?? 1}`); await p.waitForFunction(() => window.__bench, null, { timeout: 60000 }); await p.addStyleTag({ content: '#app > *:not(canvas), #start, #boot { visibility: hidden !important }' });
  await p.evaluate(() => [...document.querySelectorAll('#start button')].find((b) => b.textContent === 'Eerst rondlopen').click()); await p.waitForFunction(() => window.__game?.running, null, { timeout: 90000 });
  for (const dir of dirs.split(',')) {
    await p.evaluate((c) => __bench.apply(__bench.CONFIGS[c]), dir);
    await p.evaluate(() => { const g = __game; for (const d of ['door.front', 'door.entranceHall', 'door.library', 'door.reis', 'door.sterren', 'door.billiard', 'door.billiardOut'].filter((x) => x in g.state.open || /front|entrance|library|billiard|WC|libGallery|bath/.test(x))) g.state.open[d] = true; g.world.syncAll(); });
    for (const ph of phases.split(',')) { await p.evaluate((on) => { __game.state.lit['lamp.billiard'] = on; __game.world.syncAll(); }, PH[ph] > 0.5); /* somebody put the lamp on: the game leaves that to the player */ await p.evaluate((d) => __bench.dusk(d), PH[ph]); for (const [k, [at, look, eye]] of Object.entries(VIEWS)) { if (only !== 'alle' && !only.split(',').includes(k)) continue; await p.evaluate(([a, l, e]) => { __bench.goTo(a, l); if (e) { const P = __game.player, o = P.applyCamera; P.applyCamera = function (c) { o.call(this, c); c.position.y = this.y + e; c.updateMatrixWorld(); }; __bench.draw?.(); P.applyCamera = o; } else __bench.draw?.(); }, [[at[0], at[1], at[2]], look, eye]); await p.screenshot({ path: `${out}/${dir}-${ph}-${k}.${process.env.PNG ? 'png' : 'jpg'}`, ...(process.env.PNG ? {} : { quality: 90, type: 'jpeg' }) }); } }
  }
  await b.close(); console.log('klaar', dirs, phases, bad ? `${bad} fouten` : 'ok'); process.exit(bad ? 1 : 0);
}

// VIS-06A: the same places in the back hall and on the landing for every direction (review build).
//   node scripts/vis-06-studie.mjs OUT prod,nu,A,B,C,M,D dag,avond [place,place…|alle]        SIZE=1280x720 DPR=1.5 REVIEW_URL=…
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const F = 0.15, UP = 3.35, PH = { dag: 0, goud: 0.33, schemer: 0.66, avond: 1 };
/** [stand x, z, height of the feet], [look at x, height, z] */
export const VIEWS = {
  as: [[90, 82.6, F], [88.9, 1.75, 104]], halachter: [[89.4, 91.6, F], [88.6, 1.55, 104]], achterhal: [[88.5, 98.5, F], [89.2, 1.55, 104]], noord: [[91.3, 99.0, F], [86.4, 1.5, 104]], terug: [[88.9, 103.2, F], [89.8, 1.75, 90]], bibliotheek: [[91.3, 101.4, F], [78, 1.5, 100.6]], kelder: [[86.6, 99.6, F], [92.4, 1.4, 102.2]],
  voet: [[91.0, 87.0, F], [93.4, 2.6, 96]], halverwege: [[94, 92.6, 1.75], [91.6, 4.9, 101.5]], aankomst: [[94.0, 95.9, UP], [89.0, 4.7, 103.4]], noordwand: [[90.4, 96.7, UP], [90, 4.95, 104]], kroon: [[88.7, 99.2, UP], [90.2, 4.35, 90]], slaapkamers: [[86.0, 95.4, UP], [85.7, 4.75, 84]], west: [[93.6, 100.6, UP], [85, 4.7, 98.8]], oost: [[86.6, 100.8, UP], [95, 4.7, 98]], nis: [[91.4, 100.2, UP], [92.4, 4.7, 109]],
};
/** VIS-06E: from close by, and through every door that opens on to these two rooms. `details` / `deuren` as place. */
export const CLOSE = { klaarplek: [[90.0, 101.4, F], [91.9, 1.15, 102.3]], buitengoed: [[90.7, 102.4, F], [91.7, 0.25, 103.2]], glas: [[89.3, 102.0, F], [90.3, 1.25, 104]], berken: [[87.9, 102.3, F], [87.72, 1.75, 104]], tegels: [[88.6, 98.9, F], [88.9, 0.15, 100.4]], leesplek: [[92.2, 104.9, UP], [93.6, 4.0, 108.1]], tafel: [[91.9, 100.2, UP], [90.7, 4.15, 101.4]], boek: [[92.3, 106.4, UP], [92.8, 3.75, 107.15]], kast: [[89.4, 101.6, UP], [89.6, 3.95, 104]] };
export const DOORS = { uitbieb: [[84.3, 101, F], [92, 1.5, 101.2]], uitbiljart: [[90.4, 106.6, F], [88.8, 1.55, 98]], uitwc: [[86.5, 104.9, F], [88.6, 1.5, 98]], uitgalerij: [[84.3, 100, UP], [95, 4.75, 101]], uitbad: [[87.5, 104.8, UP], [90, 4.6, 97]], uitgang: [[96.4, 97.3, UP], [85, 4.75, 100]], uitnis: [[92.8, 107.0, UP], [91.4, 4.7, 97]], tuin: [[91.5, 113.5, 0], [89.8, 1.5, 98]] };
if (process.argv[1].endsWith('vis-06-studie.mjs')) {
  const [out, dirs, phases = 'dag', only = 'alle'] = process.argv.slice(2), [W, H] = (process.env.SIZE ?? '960x540').split('x').map(Number); mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } });
  let bad = 0; const err = (t) => { if (bad++ < 4) console.log('ERR', t.slice(0, 500)); }; p.on('pageerror', (e) => err(e.message)); p.on('console', (m) => (m.type() === 'error' || /INVALID/.test(m.text())) && err(m.text()));
  await p.goto(`${process.env.REVIEW_URL ?? 'http://localhost:4180/'}?q=${process.env.Q ?? 'low'}&aa=1&dpr=${process.env.DPR ?? 1}`); await p.waitForFunction(() => window.__bench, null, { timeout: 60000 }); await p.addStyleTag({ content: '#app > *:not(canvas), #start, #boot { visibility: hidden !important }' });
  await p.evaluate(() => [...document.querySelectorAll('#start button')].find((b) => b.textContent === 'Eerst rondlopen').click()); await p.waitForFunction(() => window.__game?.running, null, { timeout: 90000 });
  for (const dir of dirs.split(',')) {
    await p.evaluate((c) => __bench.apply(__bench.CONFIGS[c]), { nu: 'HV', prod: 'A' }[dir] ?? `V6${dir}`);
    await p.evaluate((only) => { const g = __game; for (const d of ['door.front', 'door.entranceHall', 'door.library', 'door.reis', 'door.sterren', ...(only === 'deuren' ? ['door.billiard', 'door.billiardOut', 'door.guestWC', 'door.libGallery', 'door.bath'] : [])].filter((x) => x in g.state.open || /front|entrance|library|billiard|WC|libGallery|bath/.test(x))) g.state.open[d] = true; g.world.syncAll(); }, only);
    for (const ph of phases.split(',')) { await p.evaluate((d) => __bench.dusk(d), PH[ph]); for (const [k, [at, look]] of Object.entries(only === 'details' ? CLOSE : only === 'deuren' ? DOORS : only === 'alle' ? VIEWS : { ...VIEWS, ...CLOSE, ...DOORS })) { if (!['alle', 'details', 'deuren'].includes(only) && !only.split(',').includes(k)) continue; await p.evaluate(([a, l]) => { __bench.goTo(a, l); __bench.draw?.(); }, [[at[0], at[1], at[2]], look]); await p.screenshot({ path: `${out}/${dir}-${ph}-${k}.${process.env.PNG ? 'png' : 'jpg'}`, ...(process.env.PNG ? {} : { quality: 90, type: 'jpeg' }) }); } }
  }
  await b.close(); console.log('klaar', dirs, phases, bad ? `${bad} fouten` : 'ok'); process.exit(bad ? 1 : 0);
}

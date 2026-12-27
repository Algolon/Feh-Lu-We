// VIS-05, preliminary study: the hall, the vestibule and the main stair from every direction somebody comes from. (review build; REVIEW_URL, default :4180)
//   node scripts/vis-05-hall.mjs OUT CFG dag|goud|schemer|avond [low|high] [view,view…]          960 × 540 points at 1.5, or DPR=…; CLAY=1: grey, forms only; HALL=I|II|III: a study of src/review/hallStudy.ts over it
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const F = 0.15, UP = 3.35;
/** [stand x, z, height of the feet], [look at x, height, z] in plan metres */
export const HALL = {
  voordeur: [[90, 75.4, 0], [90, 1.7, 84]], vestibule: [[90, 81.0, F], [90, 1.75, 92]], binnen: [[89.6, 84.9, F], [90.3, 2.1, 95]], trapvoet: [[91.6, 87.6, F], [94.1, 2.4, 95]], trapoog: [[88.2, 91.6, F], [94.2, 2.5, 90.5]],
  westwand: [[92.0, 90.6, F], [85, 1.7, 90.4]], naarwoonkamer: [[91.8, 88.6, F], [84.5, 1.5, 88.4]], uitwoonkamer: [[83.4, 88.6, F], [94, 2.0, 89.6]], uitwoonkamerdiep: [[78.6, 88.6, F], [94, 1.7, 88.8]],
  uitlobby: [[88.6, 99.6, F], [90, 2.3, 85]], uiteetkamer: [[96.8, 85.4, F], [86, 1.8, 89]], omhoog: [[89.9, 87.2, F], [90, 5.6, 93]], vloer: [[90, 85.6, F], [90, 0.1, 89.5]],
  overloop: [[94.0, 96.6, UP], [90, 1.2, 86]], voorgalerij: [[90, 82.6, UP], [90, 1.6, 94]], trapaf: [[94.0, 95.2, UP], [94.0, 0.6, 86]], commode: [[87.6, 86.6, F], [85.4, 0.9, 85.4]], maquette: [[87.6, 94.2, F], [85.2, 1.0, 94.6]],
};
if (import.meta.url === `file://${process.argv[1]}`) {
  const [out, cfg, phase = 'dag', quality = 'low', only = ''] = process.argv.slice(2), PH = { dag: 0, goud: 0.33, schemer: 0.66, avond: 1 }; mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } });
  let bad = 0; const err = (t) => { if (bad++ < 3) console.log('ERR', t.slice(0, 400)); }; p.on('pageerror', (e) => err(e.message)); p.on('console', (m) => (m.type() === 'error' || /INVALID/.test(m.text())) && err(m.text()));
  await p.goto(`${process.env.REVIEW_URL ?? 'http://localhost:4180/'}?q=${quality}&aa=1&dpr=${process.env.DPR ?? 1.5}`); await p.waitForFunction(() => window.__bench, null, { timeout: 60000 }); await p.addStyleTag({ content: '#app > *:not(canvas), #start { visibility: hidden !important }' }); await p.evaluate(() => __game.start(false));
  if (process.env.HALL) await p.evaluate(() => { __bench.SAVE.walls = __bench.SAVE.memory = false; });
  await p.evaluate(([c, d]) => window.__bench.apply(window.__bench.CONFIGS[c]).then(() => window.__bench.dusk(d)), [cfg, PH[phase]]);
  if (process.env.HALL) console.log(process.env.HALL, JSON.stringify(await p.evaluate((h) => window.__bench.hall(h), process.env.HALL)));
  if (process.env.CLAY) await p.evaluate(() => { const T = window.__bench.THREE, m = new T.MeshLambertMaterial({ color: '#c4bfb6', side: T.DoubleSide }); window.__game.world.scene.traverse((o) => { if (!o.isMesh) return; const x = [o.material].flat()[0]; if (x.transparent || o.userData.lampmap || x.isShaderMaterial) { o.visible = false; o.layers.set(9); } else if (Math.abs(o.position.y) < 500) o.material = m; }); });
  for (const [k, [at, look]] of Object.entries(HALL)) { if (only && !only.split(',').includes(k)) continue; const r = await p.evaluate(([at, look]) => { window.__bench.goTo(at, look); const i = window.__game.renderer.info.render; return [document.getElementById('game').toDataURL('image/webp', 0.9), i.triangles, i.calls]; }, [at, look]);
    writeFileSync(`${out}/${k}-${process.env.HALL ?? cfg}-${process.env.CLAY ? 'klei' : phase}${quality === 'high' ? '-hoog' : ''}.webp`, Buffer.from(r[0].split(',')[1], 'base64')); if (process.env.PROBE) console.log(k, Math.round(r[1] / 1000) + 'k', r[2]); }
  await b.close(); console.log('hal', cfg, phase, bad ? `${bad} errors` : 'ok'); process.exit(bad ? 1 : 0);
}

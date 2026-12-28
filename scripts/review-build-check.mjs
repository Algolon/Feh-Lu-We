// VIS-01B: drives the review build as a phone would (touch, 844 × 390) and checks that versions really differ and really return.
// Usage: node scripts/review-build-check.mjs [url] [outDir] [quick|parts|room|toggle|return] [low|high]
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const [url = 'http://localhost:4180/', out = 'scripts/out/review', mode = 'toggle', quality = 'low'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const exe = process.env.CHROME ?? '/opt/pw-browsers/chromium';
const b = await chromium.launch({ ...(existsSync(exe) ? { executablePath: exe } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
let bad = 0;
const check = (ok, t, d = '') => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t, d); };
p.on('pageerror', (e) => check(false, 'page error', e.message));
p.on('console', (m) => { if (m.type() === 'error' || /Shader Error|not available/.test(m.text())) check(false, 'console', m.text().slice(0, 500)); });
if (quality === 'high') await p.addInitScript(() => { window.name ||= JSON.stringify({ quality: 'high', cfg: 'B' }); });
await p.goto(url + (quality === 'high' ? '' : '?v=B')); // the pilot; the page itself opens with the newest hall since VIS-05F
await p.screenshot({ path: `${out}/start.png` });
await p.getByRole('button', { name: 'Eerst rondlopen' }).click();
if (mode === 'toggle') {
  await p.waitForSelector('.rv-tab', { timeout: 120000 });
  await p.waitForFunction(() => window.__game.world.scene.userData.lightField === 'ready', null, { timeout: 60000 });
  await p.click('.rv-tab'); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${out}/panel.png` });
  const state = () => p.evaluate(() => {
    const g = window.__game, d = {}; let mats = new Set();
    g.world.scene.traverse((o) => { for (const m of [o.material].flat()) if (m?.defines) mats.add(m); });
    for (const m of mats) for (const k of Object.keys(m.defines)) if (/FIELD|RELIEF$|SHEEN$/.test(k) && !/LEAN/.test(k)) d[k] = (d[k] ?? 0) + 1;
    return { d, field: g.world.scene.userData.lightField ?? null, tex: g.renderer.info.memory.textures, geo: g.renderer.info.memory.geometries };
  });
  const idle = () => p.waitForFunction(() => document.querySelector('.rv-cover').hidden, null, { timeout: 120000 });
  const first = await state(); check(first.d.FLW_FIELD > 0 && first.d.FLW_SHEEN > 0, 'pilot has every system', JSON.stringify(first));
  await p.click('#rv-ab'); await p.waitForTimeout(300); await idle();
  const old = await state(); check(!Object.keys(old.d).length && !old.field, 'current version has none of them left', JSON.stringify(old));
  await p.click('#rv-relief'); await p.waitForTimeout(300); await idle();
  const rel = await state(); check(rel.d.FLW_RELIEF > 0 && !rel.d.FLW_FIELD, 'relief alone', JSON.stringify(rel));
  await p.click('#rv-relief'); await p.waitForTimeout(300); await idle();
  await p.click('#rv-ab'); await p.waitForTimeout(300); await idle();
  const again = await state(); check(JSON.stringify(again.d) === JSON.stringify(first.d), 'pilot comes back complete', JSON.stringify(again));
  check(again.geo <= first.geo * 1.1, 'rebuilding does not pile up memory', `${first.geo} → ${again.geo} geometries, ${first.tex} → ${again.tex} textures`);
} else if (mode === 'return') { // VIS-05G: with the light field, without it and with it again has to give the very same picture (parts used to vanish without a word)
  await p.waitForSelector('.rv-tab', { timeout: 120000 });
  const look = (id) => p.evaluate(async (id) => { const B = __bench, g = __game, gl = g.renderer.getContext(); await B.apply(B.CONFIGS[id]); const sums = [];
    for (const [at, to] of [[[90, 84.9, 0.15], [90.3, 2.1, 95]], [[80.6, 84.4, 0.15], [72.6, 1.2, 86.9]]]) { B.goTo(at, to); g.mushroomVision.render(g.renderer, g.world.scene, g.camera, g.time, true, false, false); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); let s = 0; for (let i = 0; i < a.length; i++) s = (s * 31 + a[i]) >>> 0; sums.push(s.toString(16)); }
    return sums.join(' '); }, id);
  await look('HV'); const kept = await look('HV'), other = await look('A'), back = await look('HV');
  check(kept !== other, 'the two versions differ', `${kept} / ${other}`); check(kept === back, 'the renewed version comes back exactly', `${kept} / ${back}`);
} else {
  { await p.waitForSelector('.rv-tab', { timeout: 120000 }); await p.click('.rv-tab'); await p.getByRole('button', { name: mode === 'quick' ? 'Meting: oud en nieuw' : mode === 'room' ? 'Meting: woonkamer A, D, E+, E+ Assets en gordijn Veluws' : 'Meting: per onderdeel' }).click(); }
  await p.waitForFunction(() => window.__result, null, { timeout: 1500000, polling: 1000 });
  const r = await p.evaluate(() => window.__result);
  writeFileSync(`${out}/result-${mode}-${quality}.json`, JSON.stringify(r, null, 1));
  await p.screenshot({ path: `${out}/result-${mode}.png` });
  check(!r.probleem, 'measurement complete', `${r.seconden} s, drift ${r.verloop}`);
  for (const x of r.rondes) console.log(x.versie.padEnd(3), x.plekken.map((c) => `${c.spot} ${c.ms.toFixed(1)}`).join('  '), x.route ? `route ${x.route.fps.toFixed(1)} fps` : '');
}
await b.close();
process.exit(bad ? 1 : 0);

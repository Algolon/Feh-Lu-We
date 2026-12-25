// VIS-02E: what the room costs. node scripts/living-cost.mjs out.json low|high cfg,cfg   (review build on :4180)
// Submitted triangles and draw calls at ten fixed views, split into camera and everything (with shadow passes); frame time
// is software-rendered: only the ratio between versions means anything, never the number.
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const [out, quality, cfgs] = process.argv.slice(2);
const V = { overview: [[84.2, 81.2, 0.15], [74, 1.2, 89]], northwest: [[73.6, 92.6, 0.15], [83, 1.2, 84]], arch: [[84.0, 88.5, 0.15], [73, 1.2, 87.4]], door: [[78.9, 93.2, 0.15], [77.6, 1.1, 82]], hearthside: [[77.9, 84.2, 0.15], [75.4, 1.3, 93.6]], reading: [[80.6, 89.6, 0.15], [84, 0.9, 92]], tea: [[80.2, 84.2, 0.15], [82.8, 0.9, 81.4]], sofa: [[77.6, 84.9, 0.15], [79.3, 0.55, 86.7]], fromHall: [[88.5, 88.6, 0.15], [78, 1.2, 87]], forecourt: [[79, 66, 0], [80, 1.6, 80]] };
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); let bad = 0; p.on('console', (m) => { if (m.type() === 'error' || /INVALID/.test(m.text())) { if (bad++ < 3) console.log('ERR', m.text().slice(0, 300)); } });
await p.addInitScript((q) => { if (!window.name) window.name = JSON.stringify({ quality: q, cfg: 'A' }); }, quality);
await p.goto(process.env.REVIEW_URL ?? 'http://localhost:4180/'); await p.getByRole('button', { name: 'Eerst rondlopen' }).click(); await p.waitForSelector('.rv-tab', { timeout: 60000 }); const res = {};
for (const id of cfgs.split(',')) { const t = Date.now(); await p.evaluate((c) => window.__bench.apply(window.__bench.CONFIGS[c]), id); const load = Date.now() - t; res[id] = await p.evaluate(([v]) => window.__bench.count(v), [V]); res[id].load = load; res[id].mem = await p.evaluate(() => window.__bench.memory()); }
writeFileSync(out, JSON.stringify(res, null, 1)); await b.close();
for (const v of Object.keys(V)) console.log(v.padEnd(12), Object.keys(res).map((c) => `${c} ${String(Math.round(res[c][v].tris / 1e3)).padStart(4)}k ${String(res[c][v].calls).padStart(3)}c ${res[c][v].ms.toFixed(0).padStart(4)}ms`).join(' | '));
for (const c of Object.keys(res)) console.log(c, 'load', res[c].load, 'ms', JSON.stringify(res[c].mem)); process.exit(bad ? 1 : 0);

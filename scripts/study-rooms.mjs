// VIS-02 in the real rooms: node scripts/study-rooms.mjs outDir low|high cfg,cfg,… [spot,spot,…]   (review build on :4180)
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const [out, quality, cfgs, only] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const SPOTS = { // at: plan x, z, feet; look: x, y, z
  hall: [[90, 85.4, 0.15], [89, 2.4, 97]], stair: [[91.2, 84.2, 0.15], [93.4, 1.0, 87.6]], newel: [[92.0, 85.6, 0.15], [93.12, 1.05, 86.35]], newelClose: [[92.55, 85.7, 0.15], [93.12, 1.3, 86.35]],
  living: [[80.6, 84.4, 0.15], [72.6, 1.2, 86.9]], chair: [[78.3, 85.6, 0.15], [76.3, 0.75, 83.1]], chairClose: [[76.9, 84.35, 0.15], [76.4, 0.62, 83.0]], hearth: [[75.6, 86.9, 0.15], [73.0, 1.0, 86.0]],
  l1: [[84.2, 81.2, 0.15], [74, 1.2, 89]], l2: [[73.6, 92.6, 0.15], [83, 1.2, 84]], l3: [[84.0, 88.5, 0.15], [73, 1.2, 87.4]], l4: [[78.9, 93.2, 0.15], [77.6, 1.1, 82]], l5: [[77.9, 84.2, 0.15], [75.4, 1.3, 93.6]], l6: [[80.6, 89.6, 0.15], [84, 0.9, 92]], l7: [[80.2, 84.2, 0.15], [82.8, 0.9, 81.4]], l8: [[77.6, 84.9, 0.15], [79.3, 0.55, 86.7]],
  l9: [[81.2, 85.6, 0.15], [84.9, 1.6, 84.8]], l10: [[75.6, 91.4, 0.15], [75.3, 1.2, 93.7]], l11: [[74.6, 87.9, 0.15], [79.4, 0.8, 86.4]],
  case: [[81.4, 89.6, 0.15], [81.5, 1.35, 93.6]], caseClose: [[81.6, 92.4, 0.15], [82.3, 2.15, 93.5]], library: [[82.4, 97.5, 0.15], [76, 1.6, 103]], floor: [[83.5, 88.6, 0.15], [79.5, 0.1, 90.8]], beam: [[78.5, 90.0, 0.15], [77.4, 2.9, 87.2]],
};
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 })).newPage(); let bad = 0;
p.on('console', (m) => { if (m.type() === 'error' || /WebGL: |INVALID/.test(m.text())) { bad++; console.log('ERR', m.text().slice(0, 800)); } }); p.on('pageerror', (e) => { bad++; console.log('ERR', e.stack.slice(0, 500)); });
await p.addInitScript((q) => { if (!window.name) window.name = JSON.stringify({ quality: q, cfg: 'B' }); }, quality);
await p.goto(process.env.REVIEW_URL ?? 'http://localhost:4180/'); await p.getByRole('button', { name: 'Eerst rondlopen' }).click(); await p.waitForSelector('.rv-tab', { timeout: 60000 });
await p.addStyleTag({ content: '#app > *:not(canvas), #start { visibility: hidden !important }' });
await p.evaluate((c) => window.__bench.apply(window.__bench.CONFIGS[c]), 'A'); // the lamps settle
for (const id of cfgs.split(',')) {
  await p.evaluate((c) => window.__bench.apply(window.__bench.CONFIGS[c]), id);
  for (const [n, [at, look]] of Object.entries(SPOTS)) { if (only && !only.split(',').includes(n)) continue; await p.evaluate(([a, l]) => window.__bench.goTo(a, l), [at, look]); await p.waitForTimeout(60);
    const url = await p.evaluate(([a, l]) => { window.__bench.goTo(a, l); return document.getElementById('game').toDataURL('image/png'); }, [at, look]);
    (await import('node:fs')).writeFileSync(`${out}/${n}-${id}.png`, Buffer.from(url.split(',')[1], 'base64')); }
  console.log(id, 'ok');
}
await b.close(); process.exit(bad ? 1 : 0);

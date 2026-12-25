// VIS-02E: the same cameras for every version. (review build on :4180)
//   node scripts/living-showcase.mjs shots outDir low|high cfg dusk(0–1) [spot,spot,…]
//   node scripts/living-showcase.mjs walk  outDir low|high cfg dusk part/parts        frames of one fixed walk, 12 per second
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const [mode, out, quality, cfg, dusk, only] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const H = 0.15, S = { // at: plan x, z, floor; look: x, y, z. First what a player sees walking in, then full room, then close
  vanuithal: [[86.6, 88.5, H], [78, 1.2, 87.2]], vanafdeur: [[79.0, 93.0, H], [77.6, 1.05, 84]], overzicht: [[84.2, 81.2, H], [74, 1.2, 89]], overzicht2: [[73.6, 92.6, H], [83, 1.2, 84]],
  haard: [[78.2, 88.9, H], [73.2, 1.15, 85.6]], bank: [[77.6, 84.9, H], [79.3, 0.55, 86.7]], leeshoek: [[80.9, 89.8, H], [84, 0.8, 91.8]], thee: [[80.2, 84.2, H], [82.8, 0.9, 81.4]], buffet: [[75.9, 91.0, H], [75.3, 1.25, 93.7]],
  dichtbij_stoel: [[77.3, 84.1, H], [76.4, 0.62, 83.0]], dichtbij_kussen: [[78.0, 85.2, H], [79.2, 0.66, 86.0]], dichtbij_lamp: [[80.6, 87.0, H], [79.6, 1.12, 86.4]], dichtbij_kast: [[75.0, 92.5, H], [74.7, 0.72, 93.5]], dichtbij_tafel: [[77.7, 85.5, H], [77.2, 0.6, 86.5]], dichtbij_gordijn: [[73.9, 84.2, H], [72.6, 1.2, 82.0]],
};
const WALK = [[88.4, 88.5, 78, 1.3, 87.2], [84.6, 88.5, 77, 1.2, 87], [81.6, 88.9, 75, 1.1, 86.4], [79.9, 89.2, 76.4, 0.9, 88.6], [77.9, 89.0, 73.2, 1.0, 86.4], [75.2, 88.4, 75.0, 1.1, 92.6], [75.6, 91.6, 75.4, 1.1, 93.6], [78.2, 91.8, 84, 1.0, 91.2], [81.4, 90.2, 84, 0.8, 91.8], [81.2, 86.6, 84.4, 1.5, 84.6], [80.8, 84.2, 82.8, 0.9, 81.6], [79.4, 83.2, 78.6, 0.7, 86.6]];
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const size = mode === 'walk' ? { width: 640, height: 360 } : { width: 1120, height: 560 };
const p = await (await b.newContext({ viewport: size, deviceScaleFactor: mode === 'walk' ? 1 : 2 })).newPage(); let bad = 0; p.on('console', (m) => { if ((m.type() === 'error' || /INVALID/.test(m.text())) && bad++ < 2) console.log('ERR', m.text().slice(0, 300)); }); p.on('pageerror', (e) => { bad++; console.log('ERR', e.message); });
await p.addInitScript((q) => { if (!window.name) window.name = JSON.stringify({ quality: q, cfg: 'A' }); }, quality);
await p.goto(process.env.REVIEW_URL ?? 'http://localhost:4180/'); await p.getByRole('button', { name: 'Eerst rondlopen' }).click(); await p.waitForSelector('.rv-tab', { timeout: 60000 }); await p.addStyleTag({ content: '#app > *:not(canvas), #start { visibility: hidden !important }' });
await p.evaluate(([c, d]) => window.__bench.apply(window.__bench.CONFIGS[c]).then(() => window.__bench.dusk(d)), [cfg, +dusk]);
const grab = async (at, look, file, type) => { const u = await p.evaluate(([a, l, t]) => { window.__bench.goTo(a, l); return document.getElementById('game').toDataURL(t, 0.92); }, [at, look, type]); writeFileSync(file, Buffer.from(u.split(',')[1], 'base64')); };
if (mode === 'shots') for (const [n, [at, look]] of Object.entries(S)) { if (only && !only.split(',').includes(n)) continue; await grab(at, look, `${out}/${n}-${cfg}-${dusk}.png`, 'image/png'); }
else { const [k, of] = only.split('/').map(Number), N = 216, cr = (a, b_, c, d, t) => 0.5 * (2 * b_ + (c - a) * t + (2 * a - 5 * b_ + 4 * c - d) * t * t + (3 * b_ - a - 3 * c + d) * t * t * t);
  for (let i = 0; i < N; i++) { if (i % of !== k) continue; const u = (i / (N - 1)) * (WALK.length - 1), j = Math.min(WALK.length - 2, Math.floor(u)), q = (m) => WALK[Math.max(0, Math.min(WALK.length - 1, m))], v = WALK[0].map((_, c) => cr(q(j - 1)[c], q(j)[c], q(j + 1)[c], q(j + 2)[c], u - j)); await grab([v[0], v[1], H], [v[2], v[3], v[4]], `${out}/${String(i).padStart(4, '0')}.jpg`, 'image/jpeg'); } }
await b.close(); console.log(mode, cfg, dusk, only ?? 'all', bad ? `${bad} errors` : 'ok'); process.exit(bad ? 1 : 0);

// Cost per frame of each direction: node scripts/study-perf.mjs out.json low|high A,B,…   Runs the list forward and back.
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const [out, quality, list] = process.argv.slice(2), ids = list.split(','), plan = [...ids, ...[...ids].reverse()];
const SPOTS = { Voorplein: [[79, 66, 0], [92, 3.6, 78]], Hal: [[90, 85.4, 0.15], [89, 2.4, 97]], Woonkamer: [[80.6, 84.4, 0.15], [72.6, 1.2, 86.9]], Vloer: [[83.5, 88.6, 0.15], [79.5, 0.1, 90.8]] };
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await p.addInitScript((q) => { if (!window.name) window.name = JSON.stringify({ quality: q, cfg: 'B' }); }, quality);
await p.goto(process.env.REVIEW_URL ?? 'http://localhost:4180/'); await p.getByRole('button', { name: 'Eerst rondlopen' }).click(); await p.waitForSelector('.rv-tab', { timeout: 60000 });
const rows = [];
for (const id of plan) { await p.evaluate((c) => window.__bench.apply(window.__bench.CONFIGS[c]), id); const r = { id };
  for (const [n, [a, l]] of Object.entries(SPOTS)) { const c = await p.evaluate(([x, y]) => window.__bench.cost(x, y), [a, l]); r[n] = { ms: +c.ms.toFixed(1), min: +c.min.toFixed(1), calls: c.calls, tris: c.tris }; }
  rows.push(r); writeFileSync(out, JSON.stringify(rows)); console.log(id, ...Object.keys(SPOTS).map((n) => r[n].ms)); }
await b.close();

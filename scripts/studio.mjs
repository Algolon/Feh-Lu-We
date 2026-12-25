// Renders studio shots: node scripts/studio.mjs shots.json outDir  (review build served on :4180; REVIEW_URL overrides)
// shots.json = [{ name, ...Shot }], see src/studio/main.ts
import { chromium } from 'playwright-core';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const [shotsFile, out] = process.argv.slice(2), shots = JSON.parse(readFileSync(shotsFile, 'utf8')); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); let bad = 0;
p.on('console', (m) => { if (m.type() === 'error') { bad++; console.log('ERR', m.text().slice(0, 1200)); } }); p.on('pageerror', (e) => { bad++; console.log('ERR', e.stack.slice(0, 600)); });
await p.goto((process.env.REVIEW_URL ?? 'http://localhost:4180/') + 'studio.html'); await p.waitForFunction(() => window.studio, null, { timeout: 20000 });
const info = {};
for (const s of shots) { const r = await p.evaluate((o) => window.studio.show(o), s); await p.locator('canvas').screenshot({ path: `${out}/${s.name}.png` }); info[s.name] = r; console.log(s.name, JSON.stringify(r)); }
writeFileSync(`${out}/info.json`, JSON.stringify(info, null, 1)); await b.close(); process.exit(bad ? 1 : 0);

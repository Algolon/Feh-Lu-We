// Gameplay contract of a build: colliders, floors, ramps and interactables of the estate, as one comparable list.
//   node scripts/ve-contract.mjs <baseUrl> <out.json> [page]     then diff the two files of two builds
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const [base, out, sub = ''] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 320, height: 160 } });
await p.goto(base + sub + '?autotest=1');
await p.evaluate(() => { for (const n of ['fehluwe', 'fehluwe.family']) localStorage.setItem(n + '.save', JSON.stringify({ version: 4, scene: 'estate', inventory: [], flags: { leftHome: true }, unlocked: [], open: {}, player: { home: null, estate: { x: 90, y: 0, z: 66, yaw: 0, pitch: 0 } } })); });
await p.reload(); await p.click('[data-cont]');
await p.waitForFunction(() => window.__game?.world?.id === 'estate', null, { timeout: 90000 });
const r = await p.evaluate(() => {
  const g = window.__game, w = g.world; g.running = false; w.scene.updateMatrixWorld(true);
  const plain = (v) => JSON.stringify(v, (k, x) => typeof x === 'number' ? +x.toFixed(4) : typeof x === 'function' ? undefined : x);
  const col = Object.fromEntries(Object.entries(w.col).filter(([, v]) => Array.isArray(v)).map(([k, v]) => [k, v.map(plain)]));
  // every hitbox: world matrix (place, turn, scale); plus reach and label
  const items = [...w.byId].map(([id, it]) => `${id} reach ${it.reach} ${it.label()} ${it.hit.map((h) => h.matrixWorld.elements.map((n) => n.toFixed(3)).join()).join(' | ')}`).sort();
  return { col, items };
});
writeFileSync(out, JSON.stringify(r, null, 1));
console.log(Object.entries(r.col).map(([k, v]) => `${k} ${v.length}`).join(', '), '| interactables', r.items.length, r.items[3]);
await b.close();

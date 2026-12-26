// VIS-02E: can a player still walk everywhere in the living room and use everything in it? Compares the versions with production (A).
//   node scripts/living-reach.mjs [url of a review build] [version,version…]
import { chromium } from 'playwright-core';
const url = process.argv[2] ?? 'http://localhost:4180/', cfgs = (process.argv[3] ?? 'LB,LC,LD,LE').split(',');
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 320, height: 180 } });
await p.goto(url); await p.getByRole('button', { name: 'Eerst rondlopen' }).click(); await p.waitForSelector('.rv-tab', { timeout: 60000 });
const res = {};
for (const cfg of ['A', ...cfgs]) res[cfg] = await p.evaluate(async (c) => {
  await window.__bench.apply(window.__bench.CONFIGS[c]);
  const w = window.__game.world, x0 = 70.5, x1 = 88.5, z0 = 79, z1 = 95, s = 0.1, y = 0.15, W = Math.round((x1 - x0) / s) + 1, H = Math.round((z1 - z0) / s) + 1;
  const free = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) free.push(!w.col.overlaps(x0 + i * s, z0 + j * s, y, 0.36, 1.7, 0.35));
  const start = Math.round((88.5 - z0) / s) * W + Math.round((87.6 - x0) / s), seen = new Set([start]); // from the hall, in front of the arch
  for (const k of seen) for (const d of [1, -1, W, -W]) { const n = k + d; if (n >= 0 && n < free.length && Math.abs((n % W) - (k % W)) < 2 && free[n]) seen.add(n); }
  const near = {};
  for (const [id, it] of w.byId) {
    const f = it.focus, X = f.x, Z = -f.z; if (X < x0 || X > 86.2 || Z < z0 || Z > z1 || f.y > 4) continue;
    let ok = 0; for (const k of seen) { const x = x0 + (k % W) * s, z = z0 + Math.floor(k / W) * s; if (Math.hypot(x - X, z - Z, y + 1.65 - f.y) <= it.reach && !w.col.segmentBlocked(x, y + 1.65, z, X, f.y, Z, it.ignore)) ok++; }
    near[id] = ok;
  }
  return { start: free[start], floor: +(seen.size * s * s).toFixed(1), near };
}, cfg);
await b.close();
let bad = 0; console.log('walkable m²', Object.entries(res).map(([c, r]) => `${c} ${r.floor}`).join('  '));
for (const [id, n] of Object.entries(res.A.near)) { const v = [n, ...cfgs.map((c) => res[c].near[id])], lost = n > 0 && v.some((k) => !k); if (lost) bad++; console.log(lost ? 'FAIL' : 'ok  ', id.padEnd(28), v.join(' / '), 'standing places'); }
if (!Object.values(res).every((r) => r.start)) { bad++; console.log('FAIL start point is not free'); }
process.exit(bad ? 1 : 0);

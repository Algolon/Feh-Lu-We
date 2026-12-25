// VIS-02G: everything the new rooms compute, computed once → src/studio/room.pack, wood-low.webp, wood-high.webp (under a minute).
//   node scripts/assets/pack.mjs [version,version…]      (review build on :4180, REVIEW_URL overrides; default LB)
// The review build runs each version with the recorder on; every key it asks for is stored once, whichever room asked.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
export const SOURCES = ['assets.ts', 'families.ts', 'sculpt.ts'];
const here = (f) => new URL(`../../src/studio/${f}`, import.meta.url), url = process.env.REVIEW_URL ?? 'http://localhost:4180/', cfgs = (process.argv[2] ?? 'LB').split(',');
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const b64 = `const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };`;
const open = async () => { const p = await b.newPage({ viewport: { width: 420, height: 200 } }); await p.route(/room.*\.pack|wood-.*\.webp/, (r) => r.fulfill({ status: 404 })); await p.goto(url); await p.waitForFunction(() => window.__bench, null, { timeout: 30000 }); return p; };
const rooms = async () => { const p = await open(); const r = await p.evaluate(`(async () => { ${b64} const B = __bench; await __game.start(false); B.REC.on = true; for (const c of ${JSON.stringify(cfgs)}) await B.apply(B.CONFIGS[c]);
  const L = [...B.REC.out], x = B.pack(L.map(([k, v]) => [k, v.parts])); return { head: x.head, body: b64(x.body), skipped: x.skipped, ms: L.map(([k, v]) => [k, v.ms]) }; })()`);
  const src = createHash('sha256'); for (const f of SOURCES) src.update(readFileSync(here(f)));
  const h = Buffer.from(JSON.stringify({ src: src.digest('hex').slice(0, 16), parts: r.head })), len = Buffer.alloc(4); len.writeUInt32LE(h.length); const head = Buffer.concat([len, h, Buffer.alloc((4 - ((4 + h.length) % 4)) % 4)]), out = gzipSync(Buffer.concat([head, Buffer.from(r.body, 'base64')]), { level: 9 });
  writeFileSync(here('room.pack'), out); console.log('room.pack', (out.length / 1024).toFixed(0), 'KB,', r.ms.length, 'pieces,', r.head.reduce((n, e) => n + e.t, 0), 'triangles, saves', Math.round(r.ms.reduce((n, x) => n + x[1], 0)), 'ms; not packed:', r.skipped.join(', ') || 'none'); };
const wood = async (low) => { const p = await open(); const s = await p.evaluate(`(async () => { ${b64} const { d, W, H } = __bench.makeWood(${low}), n = d.length / (W * H * 4), c = document.createElement('canvas'); c.width = 2 * W; c.height = n * H; const x = c.getContext('2d'), im = x.createImageData(2 * W, n * H);
  for (let j = 0; j < n * H; j++) for (let i = 0; i < W; i++) { const o = (j * W + i) * 4, a = j * 2 * W + i, q = (a + W) * 4; for (let k = 0; k < 3; k++) { im.data[a * 4 + k] = d[o + k]; im.data[q + k] = d[o + 3]; } im.data[a * 4 + 3] = im.data[q + 3] = 255; }
  x.putImageData(im, 0, 0); return b64(new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/webp', 0.86))).arrayBuffer())); })()`);
  const u = Buffer.from(s, 'base64'); writeFileSync(here(`wood-${low ? 'low' : 'high'}.webp`), u); console.log(`wood-${low ? 'low' : 'high'}.webp`, (u.length / 1024).toFixed(0), 'KB'); };
const only = process.argv[3]; await Promise.all([only !== 'wood' && rooms(), only !== 'rooms' && wood(true), only !== 'rooms' && wood(false)]); await b.close();

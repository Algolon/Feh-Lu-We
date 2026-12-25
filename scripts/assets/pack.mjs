// VIS-02G: everything the new rooms compute, computed once → src/studio/room.pack, wood-low.webp, wood-high.webp (under a minute).
//   node scripts/assets/pack.mjs [version,version…] [rooms+wood+pictures+lamps]      (review build on :4180, REVIEW_URL overrides; default LB)
// The review build runs each version with the recorder on; every key it asks for is stored once, whichever room asked.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier as S } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
const ERR = 0.0008; // metres: triangles whose loss moves the surface or its shading less than this go
/** Error-bounded edge collapse on every packed part (position + shading normal + baked shade), offline. */
async function lighten(head, body) {
  await S.ready; const pad = (n) => (n + 3) & ~3, out = []; let p = 0;
  const b = body.buffer.slice(body.byteOffset, body.byteOffset + body.length), pick = (A, src, k, vs) => { const o = new A(vs.length * k); vs.forEach((v, i) => { for (let a = 0; a < k; a++) o[i * k + a] = src[v * k + a]; }); return Buffer.from(o.buffer); };
  const parts = head.map((e) => { const q = new Int16Array(b, p, e.n * 3); p += pad(e.n * 6); const nr = new Int8Array(b, p, e.n * 3); p += pad(e.n * 3); const sh = new Uint8Array(b, p, e.n); p += pad(e.n); const ix = new Uint16Array(b, p, e.t * 3); p += pad(e.t * 6);
    const pos = Float32Array.from(q, (v) => v * e.s), a = new Float32Array(e.n * 4), sc = S.getScale(pos, 3); for (let i = 0; i < e.n; i++) { for (let k = 0; k < 3; k++) a[i * 4 + k] = nr[i * 3 + k] / 127; a[i * 4 + 3] = sh[i] / 255; }
    const r = S.simplifyWithAttributes(Uint32Array.from(ix), pos, 3, a, 4, [0.012 / sc, 0.012 / sc, 0.012 / sc, 0.035 / sc], null, 0, ERR / sc, [])[0], re = new Map(); for (const v of r) if (!re.has(v)) re.set(v, re.size); const vs = [...re.keys()];
    for (const u of [pick(Int16Array, q, 3, vs), pick(Int8Array, nr, 3, vs), pick(Uint8Array, sh, 1, vs), Buffer.from(Uint16Array.from(r, (v) => re.get(v)).buffer)]) out.push(u, Buffer.alloc(pad(u.length) - u.length));
    return { ...e, n: vs.length, t: r.length / 3 }; });
  return { head: parts, body: Buffer.concat(out) };
}
export const SOURCES = ['assets.ts', 'families.ts', 'sculpt.ts', 'veluwe.ts', 'place.ts', 'living.ts'];
const here = (f) => new URL(`../../src/studio/${f}`, import.meta.url), url = process.env.REVIEW_URL ?? 'http://localhost:4180/', cfgs = (process.argv[2] ?? 'LB').split(',');
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const b64 = `const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };`;
const open = async () => { const p = await b.newPage({ viewport: { width: 420, height: 200 } }); await p.route(/room.*\.pack|(wood-|prints|rug|lamps).*\.webp/, (r) => r.fulfill({ status: 404 })); await p.goto(url); await p.waitForFunction(() => window.__bench, null, { timeout: 30000 }); return p; };
const rooms = async () => { const p = await open(); const r = await p.evaluate(`(async () => { ${b64} const B = __bench; await __game.start(false); B.REC.on = true; for (const c of ${JSON.stringify(cfgs)}) await B.apply(B.CONFIGS[c]);
  const L = [...B.REC.out], x = B.pack(L.map(([k, v]) => [k, v.parts])); return { head: x.head, body: b64(x.body), skipped: x.skipped, ms: L.map(([k, v]) => [k, v.ms]) }; })()`);
  const was = r.head.reduce((n, e) => n + e.t, 0), light = await lighten(r.head, Buffer.from(r.body, 'base64')); r.head = light.head; console.log('triangles', was, '→', r.head.reduce((n, e) => n + e.t, 0));
  const src = createHash('sha256'); for (const f of SOURCES) src.update(readFileSync(here(f)));
  const h = Buffer.from(JSON.stringify({ src: src.digest('hex').slice(0, 16), parts: r.head })), len = Buffer.alloc(4); len.writeUInt32LE(h.length); const head = Buffer.concat([len, h, Buffer.alloc((4 - ((4 + h.length) % 4)) % 4)]), out = gzipSync(Buffer.concat([head, light.body]), { level: 9 });
  writeFileSync(here('room.pack'), out); console.log('room.pack', (out.length / 1024).toFixed(0), 'KB,', r.ms.length, 'pieces,', r.head.reduce((n, e) => n + e.t, 0), 'triangles, saves', Math.round(r.ms.reduce((n, x) => n + x[1], 0)), 'ms; not packed:', r.skipped.join(', ') || 'none'); };
const wood = async (low) => { const p = await open(); const s = await p.evaluate(`(async () => { ${b64} const { d, W, H } = __bench.makeWood(${low}), n = d.length / (W * H * 4), c = document.createElement('canvas'); c.width = 2 * W; c.height = n * H; const x = c.getContext('2d'), im = x.createImageData(2 * W, n * H);
  for (let j = 0; j < n * H; j++) for (let i = 0; i < W; i++) { const o = (j * W + i) * 4, a = j * 2 * W + i, q = (a + W) * 4; for (let k = 0; k < 3; k++) { im.data[a * 4 + k] = d[o + k]; im.data[q + k] = d[o + 3]; } im.data[a * 4 + 3] = im.data[q + 3] = 255; }
  x.putImageData(im, 0, 0); return b64(new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/webp', 0.86))).arrayBuffer())); })()`);
  const u = Buffer.from(s, 'base64'); writeFileSync(here(`wood-${low ? 'low' : 'high'}.webp`), u); console.log(`wood-${low ? 'low' : 'high'}.webp`, (u.length / 1024).toFixed(0), 'KB'); };
const pictures = async () => { const p = await open(); for (const [k, f, q] of [['prints', 'drawPrints', 0.88], ['rug', 'drawRug', 0.86]]) { const s = await p.evaluate(`(async () => { ${b64} const c = __bench.${f}(); return b64(new Uint8Array(await (await new Promise((r) => c.toBlob(r, 'image/webp', ${q}))).arrayBuffer())); })()`), u = Buffer.from(s, 'base64'); writeFileSync(here(`${k}.webp`), u); console.log(`${k}.webp`, (u.length / 1024).toFixed(0), 'KB'); } };
const lamps = async () => { for (const c of cfgs.filter((k) => k === 'LP' || k === 'LD')) { const p = await open(), t = Date.now(), s = await p.evaluate(`(async () => { ${b64} const B = __bench; await __game.start(false); await B.apply(B.CONFIGS.${c}); const a = B.bake(), v = document.createElement('canvas'); v.width = 1024; v.height = 512; const x = v.getContext('2d'), im = x.createImageData(1024, 512); for (let i = 0; i < a.length; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = a[i]; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); return b64(new Uint8Array(await (await new Promise((r) => v.toBlob(r, 'image/webp', 0.92))).arrayBuffer())); })()`), u = Buffer.from(s, 'base64'), f = `lamps-${c === 'LD' ? 'D' : 'B'}.webp`; writeFileSync(here(f), u); console.log(f, (u.length / 1024).toFixed(0), 'KB', ((Date.now() - t) / 1000).toFixed(0), 's'); await p.close(); } };
const only = process.argv[3], want = (k) => !only || only.split('+').includes(k); await Promise.all([want('rooms') && rooms(), want('wood') && wood(true), want('wood') && wood(false), want('pictures') && pictures(), want('lamps') && lamps()]); await b.close();

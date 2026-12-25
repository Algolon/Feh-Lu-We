// VIS-02D: all heavy pieces of the living room, generator → src/studio/forged.bin, no hands involved (about a minute).
//   node scripts/assets/forge-room.mjs            (review build on :4180)
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { source, seen, weld, simplify } from './forge.mjs';
const PLAN = { chair: [4700, 1500], sofa: [9000, 2800], sofaL: [9600, 3000], pillow: [560, 160], stool: [1200, 420], sideChair: [1900, 640], newel: [3000, 1000] };
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const one = async (asset) => { const p = await b.newPage(); await p.goto((process.env.REVIEW_URL ?? 'http://localhost:4180/') + 'studio.html'); await p.waitForFunction(() => window.studio, null, { timeout: 30000 });
  const src = await source(p, asset), keep = await seen(p, src), w = src.map((x, i) => weld(x, keep[i])), out = []; await p.close();
  for (const [level, n] of PLAN[asset].entries()) { const r = await simplify(w, n); console.log(asset, `level ${level}`, src.reduce((a, x) => a + x.pos.length / 9, 0), '→', r.meshes.reduce((a, m) => a + m.ix.length / 3, 0), `error ${(r.error * 1000).toFixed(2)} mm`); for (const m of r.meshes) if (m.ix.length) out.push({ asset, level, m }); } return out; };
const names = Object.keys(PLAN), all = []; for (let i = 0; i < names.length; i += 3) all.push(...(await Promise.all(names.slice(i, i + 3).map(one))).flat()); await b.close();
const pad = (u) => Buffer.concat([u, Buffer.alloc((4 - (u.length % 4)) % 4)]), bytes = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength), head = [], body = [];
for (const { asset, level, m } of all) { const n = m.pos.length / 3; if (n > 65535) throw new Error('too many vertices'); head.push({ asset, level, kind: m.kind, n, t: m.ix.length / 3 });
  body.push(pad(bytes(Int16Array.from(m.pos, (v) => Math.round(v * 2e4)))), pad(bytes(Int8Array.from(m.nor, (v) => Math.round(v * 127)))), pad(bytes(Uint8Array.from({ length: n }, (_, i) => Math.min(255, Math.round(m.col[i * 3 + 1] * 255))))), pad(bytes(Uint16Array.from(m.ix)))); }
const h = Buffer.from(JSON.stringify(head)), len = Buffer.alloc(4); len.writeUInt32LE(h.length); const bin = gzipSync(Buffer.concat([pad(Buffer.concat([len, h])), ...body]), { level: 9 });
writeFileSync(new URL('../../src/studio/forged.bin', import.meta.url), bin); console.log('forged.bin', (bin.length / 1024).toFixed(0), 'KB');

// VIS-02J: living room and library as files → src/studio/rooms/ (review build on :4180, REVIEW_URL overrides; under a minute).
//   node scripts/assets/rooms.mjs [version,version…] [chunk,chunk…] [folder]
// Takes the shapes from the running game, so a file is what the generators make; tests/room-files.test.ts tells when it is out of date.
import { chromium } from 'playwright-core';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { sourceHash } from './room-sources.mjs';
const cfgs = (process.argv[2] ?? 'B,LP,LD,LE,LEP,LEA,LGB').split(','), chunks = (process.argv[3] ?? 'mLiv,mLib').split(','), dir = process.argv[4] ? new URL(`file://${process.argv[4]}/`) : new URL('../../src/studio/rooms/', import.meta.url);
mkdirSync(dir, { recursive: true }); for (const f of readdirSync(dir)) if (/\.(room|lite|png)$/.test(f)) rmSync(new URL(f, dir));
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 320, height: 160 } }), sets = {}, rooms = {}; await p.goto(process.env.REVIEW_URL ?? 'http://localhost:4180/'); await p.waitForFunction(() => window.__bench);
await p.evaluate(() => __game.start(false));
for (const c of cfgs) {
  const L = await p.evaluate(async ([c, chunks]) => { const B = __bench, r = B.record(chunks, c === 'LEA' || c === 'LGB'); B.LATE.live = true; await B.apply(B.CONFIGS[c]); const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
    const rooms = r.finish(__game.world).map((x) => ({ ...x, body: b64(x.body), lite: b64(x.lite) })); return { rooms, probe: /^L/.test(c) ? b64(new Uint8Array(await (await B.probe()).arrayBuffer())) : '' }; }, [c, chunks]);
  sets[c] = {}; if (L.probe) { writeFileSync(new URL(`${c}.png`, dir), Buffer.from(L.probe, 'base64')); console.log(c, 'probe', (L.probe.length * 0.75 / 1024).toFixed(0), 'KB'); }
  for (const { info, body, lite, report } of L.rooms) {
    const raw = Buffer.from(body, 'base64'), id = `${info.chunk}-${createHash('sha256').update(raw).update(JSON.stringify({ ...info, lite: undefined })).digest('hex').slice(0, 8)}`, gz = gzipSync(raw, { level: 9 }); if (!gunzipSync(gz).equals(raw)) throw new Error('gzip');
    sets[c][info.chunk] = id; rooms[id] = info; writeFileSync(new URL(`${id}.room`, dir), gz); const small = gzipSync(Buffer.from(lite, 'base64'), { level: 9 }); writeFileSync(new URL(`${id}.lite`, dir), small); console.log(c, id, `${(gz.length / 1024).toFixed(0)} KB (${(raw.length / 1024).toFixed(0)} KB unpacked), sketch ${(small.length / 1024).toFixed(0)} KB`, JSON.stringify(report), 'index', JSON.stringify(info).length);
  }
}
await b.close(); writeFileSync(new URL('index.json', dir), JSON.stringify({ src: sourceHash(), sets, rooms }));

// VIS-02J: src/studio/shared.pack = the pieces of room.pack that stand in other rooms too (bookcases, armchairs, newels).
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
const f = (n) => new URL(`../../src/studio/${n}`, import.meta.url), raw = gunzipSync(readFileSync(f('room.pack'))), hl = raw.readUInt32LE(0), head = JSON.parse(raw.subarray(4, 4 + hl)), pad = (n) => (n + 3) & ~3, body = [], parts = []; let p = pad(4 + hl);
for (const e of head.parts) { const n = pad(e.n * 6) + pad(e.n * 3) + pad(e.n) + pad(e.t * 6); if (/^[abn][ABC]?[\d.]/.test(e.k)) { parts.push(e); body.push(raw.subarray(p, p + n)); } p += n; }
const h = Buffer.from(JSON.stringify({ src: head.src, parts })), len = Buffer.alloc(4); len.writeUInt32LE(h.length); const out = gzipSync(Buffer.concat([len, h, Buffer.alloc(pad(4 + h.length) - 4 - h.length), ...body]), { level: 9 }); writeFileSync(f('shared.pack'), out);
console.log([...new Set(head.parts.map((e) => e.k))].join(' | ').slice(0, 1500)); console.log('shared:', [...new Set(parts.map((e) => e.k))], (out.length / 1024).toFixed(0), 'KB');

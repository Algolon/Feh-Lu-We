// The file that src/studio/soft.ts reads: a list of meshes, then their numbers (position 0.05 mm, normal and shade 8 bits), gzipped.
import { gzipSync } from 'node:zlib';
const pad = (u) => Buffer.concat([u, Buffer.alloc((4 - (u.length % 4)) % 4)]), bytes = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
export function packSets(all, cloth) {
  const head = [], body = []; for (const { asset, level, m } of all) { const n = m.pos.length / 3; if (n > 65535) throw new Error(`${asset} ${m.key}: ${n} points`); head.push({ asset, level, key: m.key, n, t: m.ix.length / 3, ...(m.fabric ? { fabric: m.fabric } : { fabric: m.key === 'cloth' ? cloth(asset) : undefined }), ...(m.uv ? { uv: 1 } : {}) });
    body.push(pad(bytes(Int16Array.from(m.pos, (v) => Math.round(v * 2e4)))), pad(bytes(Int8Array.from(m.nor, (v) => Math.round(v * 127)))), pad(bytes(Uint8Array.from({ length: n }, (_, i) => Math.min(255, Math.round(m.col[i * 3 + 1] * 255))))), ...(m.uv ? [pad(bytes(Int16Array.from(m.uv, (v) => Math.round(v * 1e4))))] : []), pad(bytes(Uint16Array.from(m.ix)))); }
  const h = Buffer.from(JSON.stringify(head)), len = Buffer.alloc(4); len.writeUInt32LE(h.length); return gzipSync(Buffer.concat([pad(Buffer.concat([len, h])), ...body]), { level: 9 });
}

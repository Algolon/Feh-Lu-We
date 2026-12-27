// VIS-04A: src/studio/fabricGen.ts → fabric-256.webp (Low, Medium) and fabric-512.webp (High): grey, the four values side by side, layers from top to bottom.
//   node scripts/assets/fabric.mjs [size,size…] [outDir]        (a few seconds, no server needed)
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { FABRICS, paint } from '../../src/studio/fabricGen.ts';
const sizes = (process.argv[2] ?? '256,512').split(',').map(Number), dir = process.argv[3] ? `${process.argv[3]}/` : new URL('../../src/studio/', import.meta.url).pathname;
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium' }), p = await b.newPage();
// VIS-04B: the woven border is a picture of its own, so the sheet of E+ Assets stays as it is
for (const [name, L] of [['fabric', FABRICS.slice(1)], ['fabric-rand', ['rand']]]) for (const W of sizes) { const g = Buffer.alloc(W * 4 * W * L.length); for (const [l, k] of L.entries()) { const d = paint(k, W); for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) for (let c = 0; c < 4; c++) g[(l * W + j) * W * 4 + c * W + i] = d[(j * W + i) * 4 + c]; }
  const s = await p.evaluate(async ([b64, w, h]) => { const u = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), c = new OffscreenCanvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h); for (let i = 0; i < u.length; i++) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = u[i]; im.data[i * 4 + 3] = 255; } x.putImageData(im, 0, 0); const o = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality: 0.82 })).arrayBuffer()); let t = ''; for (let i = 0; i < o.length; i += 32768) t += String.fromCharCode(...o.subarray(i, i + 32768)); return btoa(t); }, [g.toString('base64'), W * 4, W * L.length]);
  const u = Buffer.from(s, 'base64'); writeFileSync(`${dir}${name}-${W}.webp`, u); console.log(`${name}-${W}.webp`, (u.length / 1024).toFixed(0), 'KB, in memory with mipmaps', (W * W * 4 * (name === 'fabric' ? FABRICS.length : 1) * 4 / 3 / 1048576).toFixed(1), 'MB'); }
await b.close();

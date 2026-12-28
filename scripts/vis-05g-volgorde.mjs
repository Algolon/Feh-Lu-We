// VIS-05G: does drawing from near to far change the picture? Same world, same places, day and evening, both orders; counts pixels that differ and how much.
// Found on 28 December 2026: 0 to 21 of 230,400, once 125 (a cornice line on the front of the house): two faces in exactly the same plane, where the last one drawn wins.
//   REVIEW_URL=… node scripts/vis-05g-volgorde.mjs HV [outDir]
import { chromium } from 'playwright-core'; import { mkdirSync, writeFileSync } from 'node:fs';
const [cfg = 'HV', out = 'scripts/out/volgorde'] = process.argv.slice(2); mkdirSync(out, { recursive: true }); const F = 0.15, U = 3.33;
const AT = { oprit: [[90, 60, 0], [90, 2.5, 84]], voordeur: [[90, 77, 0], [90, 1.8, 90]], vestibule: [[90, 82.4, F], [90, 1.7, 95]], hal: [[90, 84.9, F], [90.3, 2.1, 95]], halterug: [[90, 96, F], [90, 1.8, 84]], achterhal: [[88.5, 98.5, F], [89.2, 1.55, 104]], trap: [[88.5, 92, F], [93.5, 2.2, 88]], galerij: [[92, 97, U], [90, 4.4, 88]],
  woonkamer: [[80.6, 84.4, F], [72.6, 1.2, 86.9]], haard: [[78, 88, F], [73, 1.2, 87]], raam: [[76, 90, F], [80, 1.6, 80]], bibliotheek: [[82, 99, F], [76, 2, 104]], keuken: [[98, 88, F], [103, 1.4, 92]], tuin: [[90, 116, 0], [90, 2.5, 100]], gazon: [[70, 112, 0], [88, 3, 96]] };
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } });
await p.goto(`${process.env.REVIEW_URL ?? 'http://localhost:4180/'}?q=low&aa=0&dpr=1`); await p.waitForFunction(() => window.__bench, null, { timeout: 60000 }); await p.evaluate(() => __game.start(false)); await p.evaluate((c) => __bench.apply(__bench.CONFIGS[c]), cfg);
let worst = 0, bad = 0;
for (const v of [0, 1]) { await p.evaluate((v) => __bench.dusk(v), v);
  for (const [n, [at, look]] of Object.entries(AT)) {
    const r = await p.evaluate(([at, look]) => { const g = __game, r = g.renderer, gl = r.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; __bench.goTo(at, look);
      const shot = (on) => { __bench.near(on); g.mushroomVision.render(r, g.world.scene, g.camera, g.time, true, false, false); g.mushroomVision.render(r, g.world.scene, g.camera, g.time, true, false, false); const a = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
      const x = shot(false), y = shot(true), z = shot(false), d = document.createElement('canvas'); d.width = w; d.height = h; const c = d.getContext('2d'), im = c.createImageData(w, h); let seen = 0, any = 0, max = 0, self = 0; for (let i = 0; i < x.length; i += 4) { const e = Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])), k = ((h - 1 - (i / 4 / w | 0)) * w + (i / 4) % w) * 4; if (e) any++; if (e > 8) seen++; max = Math.max(max, e); if (x[i] !== z[i]) self++; for (let q = 0; q < 3; q++) im.data[k + q] = e > 8 ? (q ? 0 : 255) : y[i + q] * 0.4; im.data[k + 3] = 255; } c.putImageData(im, 0, 0);
      return { any, seen, max, self, calls: r.info.render.calls, png: seen ? d.toDataURL() : '' }; }, [at, look]);
    worst = Math.max(worst, r.seen); if (r.png) { bad++; writeFileSync(`${out}/${n}-${v}.png`, Buffer.from(r.png.split(',')[1], 'base64')); } delete r.png; console.log(v ? 'avond' : 'dag  ', n.padEnd(12), JSON.stringify(r)); } }
console.log(bad ? `${bad} beelden met zichtbaar verschil, meeste ${worst} beeldpunten` : 'nergens zichtbaar verschil'); await b.close();

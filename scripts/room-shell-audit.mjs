// Every room, doors shut: does the picture miss anything that is there when nothing is culled by room?
// Usage: node scripts/room-shell-audit.mjs <url> [k/n] [outDir]
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const [url = 'http://localhost:4173/Feh-Lu-We/', part = '0/1', out] = process.argv.slice(2), [pi, pn] = part.split('/').map(Number);
if (out) mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 422, height: 195 } }); await p.goto(url + '?autotest=1');
await p.evaluate(() => { localStorage.setItem('fehluwe.save', JSON.stringify({ version: 4, scene: 'estate', inventory: ['notebook'], flags: { leftHome: true } })); localStorage.setItem('fehluwe.settings', JSON.stringify({ quality: 'low' })); });
await p.reload(); await p.click('[data-cont]'); await p.waitForFunction(() => window.__game?.world?.id === 'estate', null, { timeout: 60000 });
const rooms = (await p.evaluate(() => { const g = __game; for (const k of g.world.byId.keys()) if (k.startsWith('door.')) g.state.open[k] = false; g.changed(); for (let i = 0; i < 12; i++) g.tick(0.13); return g.world.rooms.rooms.map((r) => r.id); })).filter((_, i) => i % pn === pi);
let bad = 0;
for (const id of rooms) {
  const r = await p.evaluate((id) => {
    const g = __game, w = g.world, gl = g.renderer.getContext(), c = g.renderer.domElement, n = c.width * c.height * 4, A = new Uint8Array(n), B = new Uint8Array(n), R = w.rooms.get(id);
    let at = null; const m = 0.45;
    for (let k = 0; k < 400 && !at; k++) { const x = R.x0 + m + (R.x1 - R.x0 - 2 * m) * ((0.5 + k * 0.618034) % 1), z = R.z0 + m + (R.z1 - R.z0 - 2 * m) * ((0.5 + k * 0.754878) % 1);
      for (let y0 = R.y1; y0 > R.y0 - 0.3 && !at; y0 -= 0.25) { const y = w.col.supportHeight(x, z, y0, 0.3); if (Number.isFinite(y) && Math.abs(y - y0) < 0.3 && w.rooms.roomAt(x, y + 0.02, z) === id && !w.col.overlaps(x, z, y, 0.3, 1.7, 0.35)) at = [x, y, z]; } }
    if (!at) return null;
    const res = [];
    for (let h = 0; h < 6; h++) {
      Object.assign(g.player, { x: at[0], y: at[1], z: at[2], velX: 0, velZ: 0, yaw: h * 1.0472 + 0.2, pitch: h % 2 ? -0.25 : 0.05 }); g.tick(0.05); g.tick(0.13);
      const grab = (buf) => { g.renderer.render(w.scene, g.camera); gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, buf); };
      grab(A); const seen = c.toDataURL('image/png'), off = [];
      for (const q of w.regions) for (const o of q.meshes) if (!o.visible) { off.push(o); o.visible = true; }
      grab(B); let v = 0; for (let k = 0; k < n; k += 4) if (Math.max(Math.abs(A[k] - B[k]), Math.abs(A[k + 1] - B[k + 1]), Math.abs(A[k + 2] - B[k + 2])) > 24) v++;
      const all = c.toDataURL('image/png'); for (const o of off) o.visible = false;
      res.push([v, h, all, seen]);
    }
    res.sort((a, b) => b[0] - a[0]); return { at: at.map((v) => +v.toFixed(2)), here: w.hereRoom, v: res.map((r) => r[0]), img: res[0][0] > 40 ? [res[0][2], res[0][3]] : null };
  }, id);
  if (!r) { console.log(id.padEnd(16), 'no standing point'); continue; }
  const flag = r.v[0] > 40; if (flag) bad++;
  console.log(id.padEnd(16), flag ? 'MISSING' : 'ok     ', JSON.stringify(r.at), r.here, 'px', r.v.join(' '));
  if (out && r.img) r.img.forEach((u, i) => writeFileSync(`${out}/${id}-${i ? 'seen' : 'all'}.png`, Buffer.from(u.split(',')[1], 'base64')));
}
console.log(part, 'rooms', rooms.length, 'with missing parts:', bad); await b.close();

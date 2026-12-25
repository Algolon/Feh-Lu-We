// VIS-02C: does the recovery change the picture?  node scripts/perf/pixel-proof.mjs <url> <out.json> <part>/<parts> [low|high] [first pose; the grounds start at 137]
// Walkable standing points over the house and grounds, several headings each, doors open and shut. The same frozen frame
// is rendered with World.recover on and off and compared pixel by pixel (844 x 390 CSS px, DPR 1).
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const [url, out, part = '0/1', quality = 'low', from = '0'] = process.argv.slice(2), [pi, pn] = part.split('/').map(Number);
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 } }); await p.goto(url + '?autotest=1');
await p.evaluate((q) => { localStorage.setItem('fehluwe.save', JSON.stringify({ version: 4, scene: 'estate', inventory: ['notebook'], flags: { leftHome: true } })); localStorage.setItem('fehluwe.settings', JSON.stringify({ quality: q })); }, quality);
const start = async () => { await p.reload(); await p.click('[data-cont]'); await p.waitForFunction(() => window.__game?.world?.id === 'estate', null, { timeout: 60000 }); };
await start();
const open = pi % 2 === 0; // even parts: every door open; odd parts: every door shut
const rows = [], t0 = Date.now(), poses = await p.evaluate(() => {
  const g = __game, w = g.world, P = [], ok = (x, y, z) => !w.col.overlaps(x, z, y, 0.32, 1.7, 0.35) && Math.abs(w.col.supportHeight(x, z, y + 0.3, 0.4) - y) < 0.12;
  const near = (x, y, z, r) => { for (let d = 0; d <= r; d += 0.2) for (let k = 0; k < 12; k++) { const a = k * 0.5236, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (ok(X, y, Z)) return [X, Z]; } return null; };
  for (const r of w.rooms.rooms) { const y = r.floor === 'g' ? 0.15 : r.floor === 'u' ? 3.35 : null; if (y === null || r.x0 < 70 || r.x1 > 120) continue; const nx = Math.max(1, Math.round((r.x1 - r.x0) / 4)), nz = Math.max(1, Math.round((r.z1 - r.z0) / 4)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const q = near(r.x0 + (i + 0.5) * (r.x1 - r.x0) / nx, y, r.z0 + (j + 0.5) * (r.z1 - r.z0) / nz, 1.6); if (q) P.push([r.id, q[0], y, q[1]]); } }
  for (let x = 58; x <= 124; x += 7) for (let z = 54; z <= 140; z += 7) { if (x > 71 && x < 117 && z > 78 && z < 111) continue; const y = w.col.supportHeight(x, z, 1.5, 2); const q = Math.abs(y) < 1 && near(x, y, z, 1); if (q) P.push(['out', q[0], y, q[1]]); }
  for (const [x, z] of [[68, 82], [68, 95], [68, 107], [66, 88], [72.2, 72], [70.4, 77.5], [73, 113], [84, 113], [95, 114], [104, 113], [70, 111.5], [118, 76], [90, 74.6], [88, 71], [80, 76], [100, 76]]) { const q = near(x, 0, z, 1.2); if (q) P.push(['wall', q[0], 0, q[1]]); }
  return P;
});
// Doors are opened in the running game: a save edited before a reload is overwritten by the game's own save on leaving the page.
const doors = await p.evaluate((open) => { const g = __game, ids = [...g.world.byId.keys()].filter((k) => k.startsWith('door.')); for (const k of ids) { g.state.open[k] = open; if (open) g.state.unlocked.push('lock.' + k); }  g.changed(); for (let k = 0; k < 40; k++) g.tick(0.13); return [ids.length, ids.filter((k) => g.world.isOpen(k)).length]; }, open);
if (doors[1] !== (open ? doors[0] : 0)) throw new Error(`doors: ${doors[1]} of ${doors[0]} open, wanted ${open ? 'all' : 'none'}`);
console.log(`doors open: ${doors[1]} of ${doors[0]}`);
for (let i = +from + pi; i < poses.length; i += pn) {
  const r = await p.evaluate(([[room, x, y, z], i, open]) => {
    const g = __game, W = g.world.constructor, gl = g.renderer.getContext(), c = g.renderer.domElement, n = c.width * c.height * 4, A = (window.__a ??= new Uint8Array(n)), B = (window.__b ??= new Uint8Array(n)), res = [];
    for (let h = 0; h < 4; h++) {
      Object.assign(g.player, { x, z, y, velX: 0, velZ: 0 }); g.player.yaw = (h + (i % 5) / 5) * Math.PI / 2; g.player.pitch = [0, 0.12, -0.15, 0.3][(h + i) % 4];
      W.recover = true; for (let k = 0; k < 3; k++) g.tick(0.13);
      const shot = (on, buf) => { W.recover = on; g.world.scene.traverse((o) => { if (o.isDirectionalLight) o.shadow.needsUpdate = true; }); g.world.updateCulling(g.camera.position, g.camera); g.world.outdoorWindowsVersion++; g.renderer.info.autoReset = true; g.renderer.render(g.world.scene, g.camera); const t = g.renderer.info.render.triangles; gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, buf); return t; };
      const t1 = shot(true, A), t0 = shot(false, B); let px = 0, mx = 0, vis = 0; for (let k = 0; k < n; k += 4) { const d = Math.max(Math.abs(A[k] - B[k]), Math.abs(A[k + 1] - B[k + 1]), Math.abs(A[k + 2] - B[k + 2])); if (d > 4) px++; if (d > 24) vis++; if (d > mx) mx = d; }
      W.recover = true; res.push({ i, h, room, at: [x, y, z].map((v) => +v.toFixed(2)), yaw: +g.player.yaw.toFixed(2), pitch: g.player.pitch, open, t0, t1, px, vis, mx });
    }
    return res;
  }, [poses[i], i, open]);
  rows.push(...r); if (Date.now() - t0 > 50000) { console.log('time limit after', rows.length, 'of', Math.ceil(poses.length / pn) * 4); break; }
}
const s = [...rows].sort((a, b) => b.vis - a.vis || b.px - a.px), pct = (a, q) => a.sort((x, y) => x - y)[Math.floor((a.length - 1) * q)];
console.log(part, open ? 'doors open' : 'doors shut', 'poses', poses.length, 'views', rows.length, 'identical (≤4/255)', rows.filter((r) => !r.px).length, '| over 24/255 in >10 px:', rows.filter((r) => r.vis > 10).length, '| triangles before p50/max', pct(rows.map((r) => r.t0), 0.5), pct(rows.map((r) => r.t0), 1), 'after', pct(rows.map((r) => r.t1), 0.5), pct(rows.map((r) => r.t1), 1));
for (const r of s.slice(0, 6)) console.log(' ', JSON.stringify(r)); writeFileSync(out, JSON.stringify(rows)); await b.close();

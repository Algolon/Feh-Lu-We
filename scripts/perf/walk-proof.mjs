// A player on the move: the same fixed walk twice, with World.recover on and off, at the game's own culling cadence,
// opening every door ahead and shutting it behind. Compares the pictures frame by frame.
// Usage: node scripts/perf/walk-proof.mjs <url> <path|all> [low|high] [outDir] [control: both walks without the recovery, what the test itself makes of it]
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const PATHS = { // plan x, z, floor
  ground: [[90, 78, 0.15], [90, 87, 0.15], [86, 88.5, 0.15], [79, 88.5, 0.15], [79, 98, 0.15], [83.5, 101, 0.15], [88.3, 101, 0.15], [90, 94, 0.15], [99, 88, 0.15], [101, 104, 0.15]],
  upstairs: [[90, 99.6, 3.35], [86, 95, 3.35], [86, 82.2, 3.35], [79, 83, 3.35], [86.2, 82.2, 3.35], [86, 97.3, 3.35], [98.2, 97.3, 3.35], [98.2, 90, 3.35], [98.2, 97.3, 3.35], [106, 97.3, 3.35]],
  arrival: [[90, 40, 0], [90, 60, 0], [84, 72, 0], [68, 78, 0], [66, 96, 0], [68, 114, 0.1], [84, 118, 0.1], [101, 112.5, 0.1], [101, 104, 0.15]],
  garden: [[100.9, 103, 0.15], [101, 112.5, 0.1], [112, 118, 0.1], [128, 114, 0.15], [122, 104, 0.15], [113, 102.4, 0.15], [104, 102.4, 0.15]],
};
const [url = 'http://localhost:4173/Feh-Lu-We/', only = 'all', quality = 'low', out, control] = process.argv.slice(2); if (out) mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 422, height: 195 } }); await p.goto(url + '?autotest=1');
await p.evaluate((q) => { localStorage.setItem('fehluwe.save', JSON.stringify({ version: 4, scene: 'estate', inventory: ['notebook'], flags: { leftHome: true } })); localStorage.setItem('fehluwe.settings', JSON.stringify({ quality: q })); }, quality);
await p.reload(); await p.click('[data-cont]'); await p.waitForFunction(() => window.__game?.world?.id === 'estate', null, { timeout: 60000 });
for (const [name, path] of Object.entries(PATHS)) {
  if (only !== 'all' && only !== name) continue;
  const r = await p.evaluate(([path, every, control]) => {
    const g = __game, w = g.world, W = w.constructor, gl = g.renderer.getContext(), c = g.renderer.domElement, n = c.width * c.height * 4, ids = [...w.byId.keys()].filter((k) => k.startsWith('door.'));
    const doors = ids.map((id) => { const o = w.byId.get(id).hit[0]; o.updateWorldMatrix(true, false); const m = o.matrixWorld.elements; return [id, m[12], -m[14], m[13]]; });
    const pose = []; let yaw = null; const dt = 1 / 30, speed = 3.2; // a fixed trajectory: walking pace, looking about
    for (let i = 0; i + 1 < path.length; i++) { const [x0, z0, y0] = path[i], [x1, z1, y1] = path[i + 1], d = Math.hypot(x1 - x0, z1 - z0), k = Math.ceil(d / (speed * dt)), to = Math.atan2(x1 - x0, z1 - z0);
      for (let j = 0; j < k; j++) { const t = j / k; if (yaw === null) yaw = to; let e = to - yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); yaw += Math.sign(e) * Math.min(Math.abs(e), 5 * dt); pose.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, yaw]); } }
    const run = (on) => {
      W.recover = on; for (const k of ids) { g.state.open[k] = false; if (!g.state.unlocked.includes('lock.' + k)) g.state.unlocked.push('lock.' + k); } g.changed(); g.time = 500; g.cullTimer = 0;
      const at = (q, i) => Object.assign(g.player, { x: q[0], y: q[1], z: q[2], velX: 0, velZ: 0, yaw: q[3] + 0.7 * Math.sin(i * 0.045), pitch: 0.12 * Math.sin(i * 0.031) });
      // the same start for both walks, also for the lamps (which light holds which slot depends on where you came from)
      g.pool.timer = 0; for (let k = 0; k < 80; k++) { at(k < 40 ? [20, 0, 20, 0] : pose[0], 0); g.tick(0.05); }
      const shots = [], tris = [];
      pose.forEach((q, i) => {
        let changed = false; for (const [id, x, z, y] of doors) { const near = Math.hypot(x - q[0], z - q[2]) < 1.9 && Math.abs(y - q[1] - 1.1) < 1.3; if (near !== !!g.state.open[id]) { g.state.open[id] = near; changed = true; } } if (changed) g.changed();
        at(q, i); g.tick(dt); if (i % every) return;
        g.renderer.render(w.scene, g.camera); tris.push(g.renderer.info.render.triangles); const a = new Uint8Array(n); gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, a); shots.push(a);
      });
      return { shots, tris };
    };
    const A = run(!control), B = run(false); W.recover = true; const res = [];
    A.shots.forEach((a, i) => { const q = B.shots[i]; let v = 0; for (let k = 0; k < n; k += 4) if (Math.max(Math.abs(a[k] - q[k]), Math.abs(a[k + 1] - q[k + 1]), Math.abs(a[k + 2] - q[k + 2])) > 24) v++; res.push([v, i, A.tris[i], B.tris[i], pose[i * every].map((x) => +x.toFixed(2))]); });
    const top = [...res].sort((x, y) => y[0] - x[0]).slice(0, 3), png = (buf) => { const e = document.createElement('canvas'); e.width = c.width; e.height = c.height; const x = e.getContext('2d'), im = x.createImageData(c.width, c.height); for (let r = 0; r < c.height; r++) im.data.set(buf.subarray((c.height - 1 - r) * c.width * 4, (c.height - r) * c.width * 4), r * c.width * 4); for (let k = 3; k < im.data.length; k += 4) im.data[k] = 255; x.putImageData(im, 0, 0); return e.toDataURL(); };
    const s = (l) => [...l].sort((x, y) => x - y), q = (l, f) => s(l)[Math.floor((l.length - 1) * f)];
    return { frames: res.length, over: res.filter((x) => x[0] > 10).length, top, on: [q(A.tris, 0.5), q(A.tris, 1)], off: [q(B.tris, 0.5), q(B.tris, 1)], heavy: [A.tris.filter((t) => t > 750e3).length, B.tris.filter((t) => t > 750e3).length], img: top.map((t) => [png(A.shots[t[1]]), png(B.shots[t[1]])]) };
  }, [path, 5, control]);
  console.log(name, quality, 'frames', r.frames, 'over 24/255 in >10 px:', r.over, '| median/max', r.off.join('/'), '->', r.on.join('/'), '| >750k', r.heavy[1], '->', r.heavy[0]); for (const t of r.top) console.log('  ', JSON.stringify(t));
  if (out) r.img.forEach((q, i) => q.forEach((u, j) => writeFileSync(`${out}/${name}-${quality}-${i}-${j ? 'off' : 'on'}.png`, Buffer.from(u.split(',')[1], 'base64'))));
}
await b.close();

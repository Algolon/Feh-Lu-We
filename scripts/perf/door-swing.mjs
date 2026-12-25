// Doors in motion: open and shut every door in front of the player, frame by frame, and compare the drawn picture with one
// in which that doorway always counts as open and World.recover is off (standing still: scripts/perf/pixel-proof.mjs). Usage: node scripts/perf/door-swing.mjs <url> [k/n] [low|high]
import { chromium } from 'playwright-core';
const [url = 'http://localhost:4173/Feh-Lu-We/', part = '0/1', quality = 'low'] = process.argv.slice(2), [pi, pn] = part.split('/').map(Number);
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 422, height: 195 } }); await p.goto(url + '?autotest=1');
await p.evaluate((q) => { localStorage.setItem('fehluwe.save', JSON.stringify({ version: 4, scene: 'estate', inventory: ['notebook'], flags: { leftHome: true } })); localStorage.setItem('fehluwe.settings', JSON.stringify({ quality: q })); }, quality);
await p.reload(); await p.click('[data-cont]'); await p.waitForFunction(() => window.__game?.world?.id === 'estate', null, { timeout: 60000 });
const ids = await p.evaluate(() => { const g = __game; for (const k of g.world.byId.keys()) if (k.startsWith('door.')) { g.state.open[k] = false; g.state.unlocked.push('lock.' + k); } g.changed(); for (let k = 0; k < 10; k++) g.tick(0.13); return [...g.world.byId.keys()].filter((k) => k.startsWith('door.')); });
let bad = 0, views = 0;
for (const id of ids.filter((_, i) => i % pn === pi)) {
  const rows = await p.evaluate((id) => {
    const g = __game, w = g.world, W = w.constructor, gl = g.renderer.getContext(), c = g.renderer.domElement, n = c.width * c.height * 4, A = new Uint8Array(n), B = new Uint8Array(n), out = [];
    const V = w.scene.position.constructor, leaf = w.byId.get(id).hit[0], box = new (leaf.geometry.boundingBox?.constructor ?? Object)(); leaf.updateWorldMatrix(true, false); box.setFromObject(leaf);
    const q = box.getCenter(new V()), size = box.getSize(new V()), alongX = size.x > size.z, feet = q.y - 1.2;
    for (const side of [1, -1]) {
      const x = q.x + (alongX ? 0.4 : side * 2), z = -q.z + (alongX ? side * 2 : 0.4);
      const y = w.col.supportHeight(x, z, feet + 0.6, 0.6); if (!Number.isFinite(y) || Math.abs(y - feet) > 0.7) continue;
      Object.assign(g.player, { x, y, z, velX: 0, velZ: 0, yaw: Math.atan2(q.x - x, -q.z - z), pitch: 0 });
      const shot = (on, buf) => { const isOpen = w.isOpen, own = w.byId.get(id).ignore, add = on ? [] : [...own].filter((c) => !w.visualPassThrough.has(c)); W.recover = on; if (!on) { w.isOpen = (d) => d === id || isOpen(d); for (const c of add) w.visualPassThrough.add(c); } w.updateCulling(g.camera.position, g.camera); w.isOpen = isOpen; for (const c of add) w.visualPassThrough.delete(c); w.outdoorWindowsVersion++; w.scene.traverse((o) => { if (o.isDirectionalLight && o.castShadow) o.shadow.needsUpdate = true; }); g.renderer.render(w.scene, g.camera); gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, buf); };
      g.tick(0.05); g.tick(0.05);
      for (const open of [true, false]) {
        g.state.open[id] = open; g.changed();
        for (let k = 0; k < 9; k++) { g.tick(0.08); shot(true, A); shot(false, B); W.recover = true; let v = 0; for (let j = 0; j < n; j += 4) if (Math.max(Math.abs(A[j] - B[j]), Math.abs(A[j + 1] - B[j + 1]), Math.abs(A[j + 2] - B[j + 2])) > 24) v++; out.push([side, open ? 'opening' : 'closing', k, v]); }
      }
    }
    return out;
  }, id);
  views += rows.length; const w = rows.filter((r) => r[3] > 10); bad += w.length;
  console.log(id.padEnd(20), 'frames', rows.length, 'over 10 px:', w.length, JSON.stringify(w.sort((a, b) => b[3] - a[3]).slice(0, 5)));
}
console.log(part, quality, 'frames', views, 'over 24/255 in >10 px:', bad); await b.close();

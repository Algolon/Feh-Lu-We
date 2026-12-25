// Movement evidence for FLW-VISUAL-EVOLUTION-01: the real player walks (KeyW, collisions, bobbing) along waypoints; every
// frame is stepped by hand, so two builds give the same path. node scripts/ve-walk.mjs <outDir> <segment> [baseUrl]
// env: Q=low|high, QUERY, FPS=12. Then: ffmpeg -framerate 12 -i out/%04d.jpg …
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const SEG = {
  a: { at: [90, 60.5], way: [[86, 65], [84.2, 70], [88.6, 74]], look: [90, 2.6, 78], n: 72 }, // forecourt
  b: { at: [89, 73.4], way: [[90, 76], [90, 81]], look: [90, 1.8, 92], n: 48 }, // steps, front door
  c: { at: [90, 81, 0.15], way: [[90, 86], [88.6, 91]], look: [92.5, 2.2, 95], n: 54 }, // foyer → hall
  d: { at: [88.6, 90.4, 0.15], yaw: -2.2, way: [[86.4, 88.6], [83.5, 88.5], [80, 88]], look: [73, 1.3, 86.7], n: 54 }, // hall → living room (untuned)
};
const [OUT, seg, BASE = 'http://localhost:4173/Feh-Lu-We/'] = process.argv.slice(2);
const S = SEG[seg], { Q = 'low', QUERY = '', FPS = '12' } = process.env;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 844, height: 390 } })).newPage();
page.on('pageerror', (e) => console.log('pageerror', e.message));
await page.goto(BASE + '?autotest=1' + (QUERY ? '&' + QUERY : ''));
await page.evaluate(([save, q]) => { localStorage.setItem('fehluwe.save', JSON.stringify(save)); localStorage.setItem('fehluwe.settings', JSON.stringify({ quality: q })); },
  [{ version: 4, scene: 'estate', inventory: ['invitation', 'frontKey'], flags: { leftHome: true }, unlocked: ['lock.door.front'], open: { 'door.front': true, 'door.entranceHall': true }, player: { home: null, estate: { x: S.at[0], y: S.at[2] ?? 0, z: S.at[1], yaw: 0, pitch: 0 } } }, Q]);
await page.reload();
await page.click('[data-cont]');
await page.waitForFunction(() => window.__game?.world?.id === 'estate', null, { timeout: 120000 });
await page.waitForFunction(() => window.__game.world.scene.userData.lightField !== 'loading', null, { timeout: 60000 });
  await page.waitForTimeout(1200);
await page.evaluate((S) => {
  const g = window.__game, p = g.player; g.running = false;
  for (const id of ['toast', 'hud', 'stick', 'compass']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
  p.setPose({ x: S.at[0], y: S.at[2] ?? 0, z: S.at[1], yaw: S.yaw ?? 0, pitch: 0 });
  for (let i = 0; i < 100; i++) g.tick(1 / 30);
  g.time = 41.7; let w = 0;
  window.__step = (dt) => {
    for (let k = 0; k < 3; k++) {
      const [tx, tz] = S.way[w]; if (Math.hypot(tx - p.x, tz - p.z) < 0.5 && w < S.way.length - 1) w++;
      const go = Math.atan2(tx - p.x, tz - p.z), see = Math.atan2(S.look[0] - p.x, S.look[2] - p.z);
      const turn = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f;
      p.yaw = turn(p.yaw, turn(go, see, 0.2), 0.2); p.pitch += (Math.atan2(S.look[1] - (p.y + 1.65), Math.hypot(S.look[0] - p.x, S.look[2] - p.z)) - p.pitch) * 0.1;
      g.tick(dt / 3);
    }
    g.mushroomVision.render(g.renderer, g.world.scene, g.camera, g.time, true, false, g.settings.quality === 'high');
  };
}, S);
await page.keyboard.down('KeyW');
for (let i = 0; i < S.n; i++) { await page.evaluate((dt) => window.__step(dt), 1 / +FPS); await page.screenshot({ path: `${OUT}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 86 }); }
await page.keyboard.up('KeyW');
console.log(seg, await page.evaluate(() => { const p = window.__game.player; return [p.x, p.y, p.z].map((v) => +v.toFixed(2)); }));
await browser.close();

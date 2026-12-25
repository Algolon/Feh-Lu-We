// FLW-VISUAL-EVOLUTION-01 — deterministic in-game WebGL captures (matched pose, FOV, quality, save state, seeds, time).
// The frame loop is stopped and stepped by hand, so two builds rendered with the same arguments differ only by code.
//
// Usage: node scripts/ve-capture.mjs <outDir> [baseUrl]
//   ONLY=porch,hall   subset (prefix match)      Q=low|high           DPR=1|2 (page scale; the game caps it itself)
//   QUERY="ve=0"      extra URL flags             DUSK=0..1            VIEW=844x390
//   PASSES=game,neutral,clay                      PAGE=game/           family edition
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { POSES } from './ve-poses.mjs';

const OUT = process.argv[2] ?? 'scripts/out/ve';
const BASE = process.argv[3] ?? 'http://localhost:4173/Feh-Lu-We/';
const { ONLY, QUERY = '', Q = 'low', DPR = '1', DUSK, VIEW = '844x390', PASSES = 'game', PAGE = '', MOBILE } = process.env;
const [width, height] = VIEW.split('x').map(Number);
mkdirSync(OUT, { recursive: true });
const helpers = readFileSync(new URL('./e2e-helpers.js', import.meta.url), 'utf8');
export const CHROME = ['/opt/pw-browsers/chromium-1194/chrome-linux/chrome', '/opt/pw-browsers/chromium'].find((p) => process.env.CHROME || existsSync(p));
const browser = await chromium.launch({
  executablePath: process.env.CHROME ?? CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: +DPR, hasTouch: !!MOBILE, isMobile: !!MOBILE });
const page = await ctx.newPage();
const problems = [];
page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error' || /shader|WebGL/i.test(m.text())) problems.push(`console: ${m.text().slice(0, 600)}`); });

const want = POSES.filter((p) => !ONLY || ONLY.split(',').some((o) => p.name.startsWith(o)));
const passes = PASSES.split(',');
const record = [];
let scene = null;
async function load(s, at) {
  await page.goto(BASE + PAGE + '?autotest=1' + (QUERY ? '&' + QUERY : ''));
  await page.evaluate(([save, q]) => {
    for (const p of ['fehluwe', 'fehluwe.family']) {
      localStorage.setItem(p + '.save', JSON.stringify(save));
      localStorage.setItem(p + '.settings', JSON.stringify({ quality: q }));
    }
  }, [{ version: 4, scene: s, inventory: ['invitation', 'torch', 'matches', 'notebook', 'frontKey'], flags: { leftHome: s === 'estate' },
    unlocked: ['lock.door.front'], open: { 'door.front': true, 'door.entranceHall': true }, player: { home: null, estate: at } }, Q]);
  await page.reload();
  await page.click('[data-cont]');
  await page.waitForFunction((id) => window.__game?.world?.id === id, s, { timeout: 120000 });
  await page.evaluate(helpers);
  await page.waitForFunction(() => window.__game.world.scene.userData.lightField !== 'loading', null, { timeout: 60000 });
  await page.waitForTimeout(1200); // async texture atlas
  await page.evaluate(() => {
    const g = window.__game;
    if (window.T.modalOpen()) window.T.closeModal();
    g.running = false; // from here on frames are stepped by hand
    for (const id of ['toast', 'hud', 'stick', 'compass']) { const el = document.getElementById(id); if (el) el.style.display = 'none'; }
  });
  scene = s;
}
const renderNow = () => page.evaluate(() => {
  const g = window.__game;
  g.mushroomVision.render(g.renderer, g.world.scene, g.camera, g.time, g.settings.reducedMotion, g.settings.mushroomDistortion, g.settings.quality === 'high');
});
const shot = async (n) => { await renderNow(); await page.screenshot({ path: `${OUT}/${n}.jpg`, type: 'jpeg', quality: 88 }); };

for (const p of want) {
  if (problems.some((q) => /Shader Error/.test(q))) break; // broken build: stop at once
  if (scene !== (p.scene ?? 'estate') || passes.length > 1) await load(p.scene ?? 'estate', { x: 90, y: 0, z: 66, yaw: 0, pitch: 0 });
  const m = await page.evaluate(([p, dusk]) => {
    const g = window.__game, pl = g.player;
    for (const d of p.open ?? []) g.state.open[d] = true;
    if (p.open) g.world.syncAll();
    pl.setPose({ x: p.at[0], y: p.at[2] ?? 0, z: p.at[1], yaw: 0, pitch: 0 });
    const aim = () => { const [x, y, z] = p.look, dx = x - pl.x, dz = z - pl.z; pl.yaw = Math.atan2(dx, dz); pl.pitch = Math.atan2(y - (pl.y + 1.65), Math.hypot(dx, dz)); };
    aim();
    for (let i = 0; i < 130; i++) g.tick(1 / 30); // light pool, culling, LOD and doors settle
    aim();
    if (dusk !== null) g.dusk = dusk;
    g.indoor = g.world.hereRoom !== 'out' ? 1 : 0;
    g.time = 41.7;
    g.tick(1 / 1000); if (dusk !== null) { g.dusk = dusk; g.extras.env?.update(dusk, g.camera.position, g.indoor); }
    g.mushroomVision.render(g.renderer, g.world.scene, g.camera, g.time, true, false, g.settings.quality === 'high');
    const i = g.renderer.info;
    return { x: +pl.x.toFixed(2), y: +pl.y.toFixed(2), z: +pl.z.toFixed(2), room: g.world.hereRoom ?? 'home', calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs.length };
  }, [p, DUSK !== undefined ? +DUSK : p.dusk ?? null]);
  if (passes.includes('game')) await shot(p.name);
  if (passes.includes('neutral') || passes.includes('clay')) {
    await page.evaluate(() => {
      const g = window.__game, env = g.extras.env;
      env.hemi.color.set('#ffffff'); env.hemi.groundColor.set('#8a8a8a'); env.hemi.intensity = 2; env.sun.color.set('#ffffff'); env.sun.intensity = 1.6;
      const f = g.world.scene.fog; if (f) { f.near = 1e4; f.far = 2e4; }
      g.renderer.toneMappingExposure = 1;
    });
    if (passes.includes('neutral')) await shot(p.name + '-neutral');
  }
  if (passes.includes('clay')) {
    await page.evaluate(() => {
      const g = window.__game; let Lam = null;
      g.world.scene.traverse((o) => { if (!Lam && o.isMesh && o.material?.type === 'MeshLambertMaterial') Lam = o.material.constructor; });
      const solid = new Lam({ color: '#c9c3b8' }), glass = new Lam({ color: '#c9c3b8', transparent: true, opacity: 0.15, depthWrite: false });
      g.world.scene.traverse((o) => {
        if (o.isPointLight || o.isSpotLight) o.intensity = 0;
        if (!o.isMesh || !o.material) return;
        if (o.userData.lightPatches || o.userData.contactShadows) { o.visible = false; return; }
        for (let q = o; q; q = q.parent) if (q.userData.fire) { o.visible = false; return; }
        const swap = (x) => x.type === 'ShaderMaterial' ? x : x.transparent ? glass : solid;
        o.material = Array.isArray(o.material) ? o.material.map(swap) : swap(o.material);
        if (o.isInstancedMesh) o.instanceColor = null;
      });
    });
    await shot(p.name + '-clay');
  }
  record.push({ name: p.name, ...m });
  console.log(p.name.padEnd(22), m.x, m.y, m.z, m.room, `calls ${m.calls} tris ${m.triangles} tex ${m.textures} prog ${m.programs}`);
}
writeFileSync(`${OUT}/poses.json`, JSON.stringify({ build: process.env.LABEL ?? '', query: QUERY, quality: Q, dpr: +DPR, view: [width, height], page: PAGE, renderer: 'SwiftShader (software) — images representative, frame rate not', shots: record }, null, 1));
console.log(problems.length ? [...new Set(problems)].slice(0, 8).join('\n') : 'no page errors');
await browser.close();
process.exitCode = problems.some((p) => /pageerror|shader/i.test(p)) ? 1 : 0;

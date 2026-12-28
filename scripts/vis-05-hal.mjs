// VIS-05B…E: pictures of the definitive hall in the real house (review build; REVIEW_URL, default :4180)
//   node scripts/vis-05-hal.mjs OUT CONFIG[,CONFIG…] dag|goud|schemer|avond[,…] [place,place…|alle] [klei]      SIZE=1280x720 DPR=1.5 Q=low|high STAIR=D:G34b
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const F = 0.15, UP = 3.35, [out, cfgs, phases = 'dag', only = 'alle', clay = ''] = process.argv.slice(2), PH = { dag: 0, goud: 0.33, schemer: 0.66, avond: 1 };
/** [stand x, z, height of the feet], [look at x, height, z], doors open? (default yes) */
export const VIEWS = {
  voorplein: [[90, 71.9, 0], [90, 2.0, 84]], voordeur: [[90, 77.3, F], [90.5, 1.9, 94]], vestibule: [[90, 80.2, F], [90.7, 1.95, 94]], vestibulewest: [[92.6, 78.4, F], [86.2, 1.3, 83.4]], vestibuleoost: [[87.4, 78.4, F], [94, 1.3, 83.2]],
  glas: [[90, 82.0, F], [90, 1.75, 90]], glasdicht: [[90, 81.2, F], [90, 1.75, 90], false], eerstestap: [[90, 84.9, F], [91.6, 1.95, 94]], hal: [[87.4, 85.2, F], [92.6, 2.3, 94]], halmidden: [[89.4, 89.4, F], [94, 1.75, 91.6]],
  panelen: [[91.2, 91.6, UP], [94.9, 1.0, 92.7]], kroon: [[87.4, 87.2, F], [90, 4.7, 90]], kroonboven: [[86.2, 88.6, UP], [90, 1.35, 90]], kroondicht: [[86.1, 91.4, UP], [90.2, 4.55, 89.8]], kleed: [[90, 85.4, F], [90, 0.0, 87.6]], jassen: [[87.6, 82.6, F], [85, 1.1, 82.0]], entreeoost: [[91.4, 82.6, F], [94.4, 0.7, 82.2]], wandtafel: [[92.2, 87.0, F], [94.9, 0.9, 88.3]],
  voet: [[91.0, 87.0, F], [93.8, 1.7, 93.2]], voetwest: [[89.2, 91.6, F], [94, 1.35, 90.2]], voetnoord: [[91.0, 94.4, F], [93.4, 0.9, 90.2]], steen: [[91.2, 88.6, F], [92.9, 0.25, 90.0]], paal: [[91.6, 90.0, F], [93.3, 1.35, 91.4]], zijkant: [[90.2, 94.0, F], [93.2, 1.5, 93.4]],
  bordes: [[94.0, 90.4, 0.65], [94.1, 3.4, 97]], halverwege: [[94, 93.0, 1.9], [88.2, 1.6, 86.4]], bovenaan: [[94.0, 96.0, UP], [91.8, 1.2, 87.6]], galerij: [[86.0, 90.6, UP], [94.2, 1.3, 91.6]], galerijzuid: [[88.6, 83.2, UP], [92.4, 2.0, 95]], overloop: [[90, 97.2, UP], [89.6, 2.4, 84]],
  kratten: [[87.5, 95.3, F], [85.3, 0.8, 96.8]], onder: [[87.6, 94.6, F], [92.6, 2.8, 95.4]], wandel: [[88.4, 86.0, F], [85.6, 2.6, 92.6]], vloer: [[89.2, 85.4, F], [90.8, 0.1, 89.4]], naarvoordeur: [[90, 93.6, F], [90, 1.7, 80]], naarwoonkamer: [[91.4, 88.8, F], [84.5, 1.5, 88.4]], woonkamer: [[83.6, 88.6, F], [94, 1.9, 91.2]], naarbibliotheek: [[88.8, 97.0, F], [85.6, 1.5, 101.2]], bibliotheek: [[86.45, 101.0, F], [92.6, 1.9, 94.4]], plafond: [[88, 86, F], [91.5, 6.2, 93]],
};
const [W, H] = (process.env.SIZE ?? '960x540').split('x').map(Number), q = process.env.Q ?? 'low';
if (process.argv[1].endsWith('vis-05-hal.mjs')) {
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: H } });
let bad = 0; const err = (t) => { if (bad++ < 4) console.log('ERR', t.slice(0, 500)); }; p.on('pageerror', (e) => err(e.message)); p.on('console', (m) => (m.type() === 'error' || /INVALID/.test(m.text())) && err(m.text()));
await p.goto(`${process.env.REVIEW_URL ?? 'http://localhost:4180/'}?q=${q}&aa=1&dpr=${process.env.DPR ?? 1}`); await p.waitForFunction(() => window.__bench, null, { timeout: 60000 }); await p.addStyleTag({ content: '#app > *:not(canvas), #start { visibility: hidden !important }' }); await p.evaluate(() => __game.start(false));
for (const cfg of cfgs.split(',')) {
  const st = process.env.STAIR?.split(':'); if (st) await p.evaluate(() => { __bench.SAVE.walls = __bench.SAVE.memory = false; }); await p.evaluate((c) => __bench.apply(__bench.CONFIGS[c]), cfg); if (st) await p.evaluate(async ([a, d]) => { __bench.stair(a, 'stof'); __bench.arrival(d); await __bench.light(a); }, st);
  const set = (open) => p.evaluate((o) => { const g = __game; for (const d of ['door.front', 'door.entranceHall', 'door.library']) g.state.open[d] = o; g.world.syncAll(); }, open); await set(true);
  if (clay) await p.evaluate(() => { const T = __bench.THREE, S = __game.world.scene; let src = null; S.traverse((o) => { const m = [o.material].flat()[0]; if (m?.isMeshLambertMaterial && !m.map && m.defines?.FLW_FIELD && !m.defines.FLW_METAL && !m.defines.FLW_GLAZE && !m.transparent) src ??= m; }); if (!src) throw new Error('geen bron voor klei');
    const all = new T.MeshLambertMaterial({ color: '#cbc6bd', side: T.DoubleSide }); all.defines = { ...src.defines }; delete all.defines.FLW_SURFACE; all.onBeforeCompile = src.onBeforeCompile; all.customProgramCacheKey = src.customProgramCacheKey;
    S.traverse((o) => { if (!o.isMesh) return; const x = [o.material].flat()[0]; if (x.fog === false) return; if (x.transparent && x.map == null && x.isMeshLambertMaterial) return; if (x.transparent || o.userData.lampmap || x.isShaderMaterial) { o.visible = false; o.layers.set(9); } else if (x.isMeshLambertMaterial || x.isMeshPhongMaterial) o.material = all; }); });
  let was = true; for (const ph of phases.split(',')) { await p.evaluate((d) => __bench.dusk(d), PH[ph]); for (const [k, [at, look, open = true]] of Object.entries(VIEWS)) { if (only !== 'alle' && !only.split(',').includes(k)) continue; if (open !== was) { await set(open); was = open; } /* three lamps at a time throw real light and the game remembers which: come in the way a player does first, so that every version starts alike */ const u = await p.evaluate(([at, look, from]) => { __bench.goTo(...from); __bench.goTo(at, look); return document.getElementById('game').toDataURL('image/webp', 0.92); }, [at, look, VIEWS.eerstestap]); writeFileSync(`${out}/${k}-${st ? 'B' : cfg}-${ph}${clay ? '-klei' : ''}.webp`, Buffer.from(u.split(',')[1], 'base64')); } }
}
await b.close(); console.log('klaar', cfgs, phases, bad ? `${bad} fouten` : 'ok'); process.exit(bad ? 1 : 0);
}

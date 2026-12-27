// VIS-04A: what each family of parts costs. Counts are exact on any device; nothing here is a frame rate. (review build)
//   node scripts/vis-04-cost.mjs [out.json] [low|high]      REVIEW_URL
// one-off = textures and shader programs, the same for ten rooms; per room = what this living room adds; per view = submitted at fixed places
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const [out = '', q = 'low'] = process.argv.slice(2), E = 1.65, F = 0.15;
const V = { boog: [[84.0, 88.5, F], [73, 1.2, 87.4]], zithoek: [[78.4, 89.2, F], [73.2, 0.9, 84.2]], bank: [[74.4, 87.6, F], [79.4, 0.7, 86.3]], noordwest: [[73.6, 92.6, F], [83, 1.2, 84]], overzicht: [[84.2, 81.2, F], [74, 1.2, 89]], leeshoek: [[80.9, 90.5, F], [84.3, 0.95, 92.4]], raam: [[76.6, 84.3, F], [73.3, 0.7, 81.4]], tafel: [[83.0, 84.6, F], [79.4, 0.8, 82.2]] };
const SETS = { 'E+': null, zacht: ['soft'], stof: ['fabric'], planten: ['plants'], klein: ['detail'], alles: ['soft', 'fabric', 'plants', 'detail'] };
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const one = async (names) => { const p = await b.newPage({ viewport: { width: 480, height: 270 } }), res = {}; p.on('pageerror', (e) => console.log('ERR', e.message)); await p.goto(`${process.env.REVIEW_URL ?? 'http://localhost:4180/'}?q=${q}&dpr=1`); await p.waitForFunction(() => window.__bench, null, { timeout: 60000 }); await p.evaluate(() => __game.start(false));
  for (const n of names) res[n] = await p.evaluate(async ([V, assets]) => { const B = window.__bench, C = B.CONFIGS.LEP; await B.apply({ ...C, study: { ...C.study, ...(assets ? { assets } : {}) } }); const r = window.__game.renderer, sc = window.__game.world.scene, view = {};
    let near = 0, far = 0, bytes = 0, meshes = 0; sc.traverse((o) => { if (!o.isMesh || !/^mLiv/.test(o.userData.chunk ?? '')) return; meshes++; const L = o.userData.detail?.levels ?? [o.geometry], n = (g) => (g.index?.count ?? g.attributes.position.count) / 3; near += n(L[0]); far += n(L[L.length - 1]); for (const g of L) { for (const a of Object.values(g.attributes)) bytes += (a.array ?? a.data.array).byteLength; bytes += g.index?.array.byteLength ?? 0; } });
    for (const [k, [at, look]] of Object.entries(V)) { B.goTo(at, look); const i = r.info.render; view[k] = [i.triangles, i.calls]; } return { near, far, meshes, mb: bytes / 1048576, programs: r.info.programs.length, textures: r.info.memory.textures, view }; }, [V, SETS[n]]);
  await p.close(); return res; };
const names = Object.keys(SETS), R = Object.assign({}, ...(await Promise.all([one(names.slice(0, 2)), one(names.slice(2, 4)), one(names.slice(4))]))); await b.close(); void E;
if (out) writeFileSync(out, JSON.stringify(R, null, 1)); const k = (x) => String(Math.round(x / 1e3)).padStart(5);
console.log(''.padEnd(9), 'room near/far k', ' parts  MB  programs textures |', Object.keys(V).join('  ')); for (const n of names) { const r = R[n]; console.log(n.padEnd(9), k(r.near), k(r.far), String(r.meshes).padStart(8), r.mb.toFixed(1).padStart(6), String(r.programs).padStart(4), String(r.textures).padStart(6), ' |', Object.values(r.view).map(([t, c]) => `${k(t)}/${c}`).join(' ')); }

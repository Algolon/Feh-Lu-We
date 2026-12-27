// VIS-04A: one set of cameras for the parts of the living room: same place, light, resolution and background for every version.
//   node scripts/vis-04-assets.mjs OUT CFG dag|goud|schemer|avond [low|high] [part,part…] [distance,distance…] [clay]
//   (review build; REVIEW_URL, default :4180; PROBE=1 prints triangles and draw calls)      960 × 540 points at 1.5, or DPR=2
// A part is looked at from 0.5, 1, 2 and 4 metres along one line; `loop` views stand where a player stands.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
const F = 0.15, EYE = 1.65; // floor of the house, eye above the feet
/** part: [target x, height above the floor, z (plan)], [direction to the camera], distances that make sense there */
export const PARTS = {
  kussens: [[78.3, 0.62, 85.75], [-0.86, 0.42, 0.3]], deken: [[78.42, 0.72, 86.9], [-0.8, 0.5, -0.35]], dekenAchter: [[78.8, 0.85, 87.0], [0.8, 0.45, 0.4], [0.5, 1, 2]],
  bank: [[78.2, 0.5, 86.45], [-0.93, 0.3, 0.25]], stoel: [[75.0, 0.55, 84.85], [0.35, 0.35, 0.87]], leer: [[74.2, 0.55, 89.05], [0.72, 0.35, -0.62]], leeshoek: [[83.9, 0.6, 91.15], [-0.62, 0.4, -0.67], [1.4, 2, 4]], nis: [[74.7, 0.85, 93.5], [0.25, 0.3, -0.92]],
  plant: [[81.24, 1.2, 86.6], [-0.75, 0.15, 0.63]], tak: [[80.04, 1.05, 82.32], [-0.35, 0.3, 0.88]], droog: [[82.9, 1.2, 89.67], [-0.7, 0.15, 0.7]],
  linde: [[73.3, 1.0, 81.4], [0.75, 0.2, 0.63]], aspidistra: [[84.4, 0.65, 80.95], [-0.8, 0.3, 0.52]], varen: [[73.95, 0.32, 81.6], [0.6, 0.55, 0.6], [0.5, 1, 2]],
  gordijn: [[72.62, 1.45, 89.55], [0.93, 0.05, 0.35]], gordijnVoet: [[72.65, 0.3, 91.45], [0.85, 0.4, -0.35], [0.5, 1, 2]], kleed: [[75.0, 0.02, 88.05], [0.45, 0.6, 0.65]], franje: [[78.1, 0.02, 88.0], [0.35, 0.65, 0.6], [0.5, 1, 2]],
  lamp: [[79.08, 1.18, 85.83], [0.8, 0.1, -0.55]], keramiek: [[79.05, 0.84, 87.15], [0.72, 0.45, 0.5], [0.5, 1, 2]], glazen: [[79.75, 0.84, 82.08], [-0.55, 0.35, 0.75], [0.5, 1, 2]], messing: [[78.9, 0.68, 86.45], [0.95, 0.12, 0.2], [0.5, 1, 2]], hout: [[80.9, 0.76, 82.8], [0.2, 0.45, 0.85], [0.5, 1, 2]],
};
/** SOLO=1: the same shots with only this box of the room left (plan x, x, height above the floor, height, z, z), before grey. Light, material and camera stay what they are. */
export const SOLO = {
  bank: [77.55, 78.85, -0.05, 1.3, 85.1, 87.8], stoel: [74.4, 75.55, -0.05, 1.2, 84.25, 85.4], leer: [73.6, 74.8, -0.05, 1.2, 88.45, 89.65], linde: [72.6, 74.0, 0.02, 2, 80.5, 82.1], aspidistra: [83.7, 84.84, 0.02, 1.5, 80.5, 81.6],
  lamp: [78.85, 79.3, 0.755, 1.6, 85.55, 86.1], plant: [80.6, 81.9, -0.05, 1.8, 85.95, 87.25], gordijn: [72.5, 72.95, 0, 2.9, 88.9, 90.0], kussens: [77.55, 78.85, -0.05, 1.3, 85.1, 87.8], deken: [77.55, 78.85, -0.05, 1.3, 85.1, 87.8],
};
/** where people walk: from the hall, along the sofa, at the fire, at the table */
export const WALKED = { hal: [[87.6, 88.5, F], [76, 1.45, 87.2]], boog: [[84.2, 88.5, F], [74, 1.35, 86.6]], zithoek: [[78.4, 89.2, F], [73.2, 0.9, 84.2]], zitten: [[77.9, 87.3, -0.4], [72.6, 0.95, 86.5]], bank: [[74.4, 87.6, F], [79.4, 0.7, 86.3]], leeshoek: [[80.9, 90.5, F], [84.3, 0.95, 92.4]], nis: [[75.6, 89.4, F], [75.0, 1.2, 93.2]], tafel: [[79.9, 87.6, F], [82.5, 1.0, 83.8]], raam: [[75.5, 91.3, F], [72.4, 1.55, 90.6]] };
if (import.meta.url === `file://${process.argv[1]}`) {
  const [out, cfg, phase = 'dag', quality = 'low', only = '', dist = '', clay = ''] = process.argv.slice(2), DPR = +(process.env.DPR ?? 1.5), PH = { dag: 0, goud: 0.33, schemer: 0.66, avond: 1 }; mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } }); let bad = 0; const err = (t) => { if (bad++ < 3) console.log('ERR', t.slice(0, 400)); }; p.on('pageerror', (e) => err(e.message)); p.on('console', (m) => (m.type() === 'error' || /INVALID/.test(m.text())) && err(m.text()));
  await p.goto(`${process.env.REVIEW_URL ?? 'http://localhost:4180/'}?q=${quality}&aa=1&dpr=${DPR}`); await p.waitForFunction(() => window.__bench, null, { timeout: 60000 }); await p.addStyleTag({ content: '#app > *:not(canvas), #start { visibility: hidden !important }' });
  await p.evaluate(() => __game.start(false)); await p.evaluate(([c, d, s]) => { const C = window.__bench.CONFIGS[c]; if (s) C.study = { ...C.study, ...JSON.parse(s) }; return window.__bench.apply(C).then(() => window.__bench.dusk(d)); }, [cfg, PH[phase], process.env.STUDY ?? '']);
  if (clay) await p.evaluate(() => { const T = window.__bench.THREE, m = new T.MeshLambertMaterial({ color: '#c4bfb6', side: T.DoubleSide }); window.__game.world.scene.traverse((o) => { if (!o.isMesh) return; const x = [o.material].flat()[0]; if (x.transparent || o.userData.lampmap || x.isShaderMaterial) { o.visible = false; o.layers.set(9); } else if (Math.abs(o.position.y) < 500) o.material = m; }); });
  const grab = async (at, look, name) => { const r = await p.evaluate(([at, look]) => { window.__bench.goTo(at, look); const i = window.__game.renderer.info.render; return [document.getElementById('game').toDataURL('image/webp', 0.9), i.triangles, i.calls]; }, [at, look]); writeFileSync(`${out}/${name}-${cfg}${process.env.TAG ?? ''}-${clay ? 'klei' : phase}${quality === 'high' ? '-hoog' : ''}.webp`, Buffer.from(r[0].split(',')[1], 'base64')); if (process.env.PROBE) console.log(name, Math.round(r[1] / 1000) + 'k', r[2]); };
  const solo = (box, m, F) => p.evaluate(([b, m, F]) => { const T = window.__bench.THREE, sc = window.__game.world.scene, S = (window.__solo ??= []); for (const o of S.splice(0)) { sc.remove(o); o.geometry.dispose(); }
    sc.traverse((o) => { if (o.isMesh || o.isPoints || o.isSprite || o.isLine) { o.userData.lay ??= o.layers.mask; o.layers.set(9); } }); sc.background = new T.Color('#8b8984'); sc.fog = null; const B = new T.Box3(new T.Vector3(b[0], b[2] + F, -b[5]), new T.Vector3(b[1], b[3] + F, -b[4])), all = []; sc.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isBatchedMesh && o.visible && /^mLiv/.test(o.userData.chunk ?? '') && !o.material.isShaderMaterial) all.push(o); });
    for (const o of all) { const d = o.userData.detail, g = d && m >= d.from[0] ? d.levels[d.levels.length - 1] : d ? d.levels[0] : o.geometry, P = g.attributes.position, keep = [], q = new T.Vector3(), c = new T.Vector3(), ix = g.index, n = ix ? ix.count : P.count, id = (i) => (ix ? ix.getX(i) : i); if (!P.count) continue;
      for (let i = 0; i < n; i += 3) { c.set(0, 0, 0); for (let k = 0; k < 3; k++) c.add(q.fromBufferAttribute(P, id(i + k))); if (B.containsPoint(c.divideScalar(3))) keep.push(id(i), id(i + 1), id(i + 2)); } if (!keep.length) continue;
      const h = new T.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) h.setAttribute(k, a); h.setIndex(keep); const x = new T.Mesh(h, o.material); x.matrixAutoUpdate = false; x.frustumCulled = false; x.receiveShadow = true; S.push(x); }
    sc.add(...S); return S.reduce((n, x) => n + x.geometry.index.count / 3, 0); }, [box, m, F]);
  const list = only ? only.split(',') : [...Object.keys(PARTS), ...Object.keys(WALKED).map((k) => `loop-${k}`)];
  for (const k of list) { if (k.startsWith('loop-')) { const [at, look] = WALKED[k.slice(5)]; await grab(at, look, k); continue; }
    const [t, d, ds] = PARTS[k], l = Math.hypot(...d); for (const m of (dist ? dist.split(',').map(Number) : ds ?? [0.5, 1, 2, 4])) { if (process.env.SOLO) { if (!SOLO[k]) continue; const t3 = await solo(SOLO[k], m, 0.158); if (process.env.PROBE) console.log('solo', k, m, Math.round(t3), 'triangles'); } await grab([t[0] + d[0] / l * m, t[2] + d[2] / l * m, F + t[1] + d[1] / l * m - EYE], [t[0], F + t[1], t[2]], `${process.env.SOLO ? 'los-' : ''}${k}-${String(m).replace('.', '')}m`); } }
  await b.close(); console.log(cfg, phase, quality, bad ? `${bad} errors` : 'ok'); process.exit(bad ? 1 : 0);
}

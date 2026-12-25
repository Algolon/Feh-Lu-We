// VIS-02D: how much of a high-detail asset survives a lighter mesh, at the distances a player stands?
//   node scripts/assets/compare.mjs <asset> <forgeDir> <out.json> <sheetDir>
// Reference = the source at full density (direction C); zero = production (A). "kept" = 1 − |variant − C| / |A − C| over
// the asset's pixels, with the game's lens (62°… see FOV) at 390 px height, averaged over three directions and two lights.
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
const [name, dir, out, sheets] = process.argv.slice(2), FOV = +(process.env.FOV ?? 70), QOPT = +(process.env.QOPT ?? 0.36); mkdirSync(sheets, { recursive: true });
const ONLY = process.env.ONLY?.split(','), DIST = name === 'chair' ? [1.1, 1.8, 3, 5, 8] : [0.6, 1.1, 1.8, 3, 5], AT = name === 'chair' ? [0, 0.45, 0] : [0, 1.05, 0], EYE = 1.62;
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 700, height: 390 } });
await p.goto((process.env.REVIEW_URL ?? 'http://localhost:4180/') + 'studio.html'); await p.waitForFunction(() => window.studio, null, { timeout: 30000 });
const V = { A: { dir: 'A' }, C: { dir: 'C', q: 1 }, 'C-opt': { dir: 'C', q: QOPT } };
for (const f of readdirSync(dir)) { const m = f.match(new RegExp(`^${name}-(b?\\d+)\\.json$`)); if (m && (!ONLY || ONLY.includes(m[1]))) V[m[1]] = { forged: JSON.parse(readFileSync(`${dir}/${f}`, 'utf8')) }; }
const res = {}; await p.evaluate(() => { window.refs = {}; });
for (const d of DIST) for (const v of ['C', 'A', ...Object.keys(V).filter((k) => !'AC'.includes(k))]) {
  const r = await p.evaluate(async ([asset, v, o, d, AT, EYE, FOV, mat]) => {
    const c = document.querySelector('canvas'), acc = []; let tris = 0, url;
    for (const [i, a] of [0.5, 2.4, -1.1].entries()) { const h = Math.min(d * (asset === 'chair' ? 0.72 : 0.5), EYE - AT[1]), g = Math.sqrt(Math.max(0.01, d * d - h * h)), from = [AT[0] + Math.sin(a) * g, AT[1] + h, AT[2] + Math.cos(a) * g];
      const s = await window.studio.show({ asset, ...o, mat, light: i === 1 ? 'neutral' : 'warm', from, at: AT, fov: FOV, w: 700, h: 390, dpr: 1 }); tris = s.tris;
      const x = new OffscreenCanvas(700, 390).getContext('2d'); x.drawImage(c, 0, 0); acc.push(x.getImageData(0, 0, 700, 390).data); if (!i) url = c.toDataURL(); }
    window.refs[v + d] = acc; const C = window.refs['C' + d], A = window.refs['A' + d], L = (q, k) => q[k] * 0.2126 + q[k + 1] * 0.7152 + q[k + 2] * 0.0722; let e = 0, z = 0, n = 0;
    if (A) for (let i = 0; i < 3; i++) for (let k = 0; k < C[i].length; k += 4) { const da = Math.abs(L(A[i], k) - L(C[i], k)), dv = Math.abs(L(acc[i], k) - L(C[i], k)); e += dv; z += da; if (da > 1.5 || dv > 1.5) n++; }
    return { tris, e: e / 3, z: z / 3, px: n / 3, url };
  }, [name, v, V[v], d, AT, EYE, FOV, process.env.MAT ?? 'C']);
  (res[v] ??= { tris: r.tris, kept: {} }).kept[d] = r.z ? +(1 - r.e / r.z).toFixed(3) : 1; writeFileSync(`${sheets}/${name}-${v}-${d}.png`, Buffer.from(r.url.split(',')[1], 'base64'));
}
console.log(name, 'kept at', DIST.join(' / '), 'm'); for (const [k, r] of Object.entries(res).sort((a, b) => b[1].tris - a[1].tris)) console.log(k.padEnd(8), String(r.tris).padStart(6), DIST.map((d) => `${(r.kept[d] * 100).toFixed(0)}%`.padStart(5)).join(' '));
writeFileSync(out, JSON.stringify(res)); await b.close();

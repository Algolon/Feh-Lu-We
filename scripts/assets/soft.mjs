// VIS-04A: soft furnishing, made once on the desk → src/studio/soft.bin (each set about ten seconds; four at a time).
//   node scripts/assets/soft.mjs [set,set…] [outDir for full-density json]      (review build on :4180; REVIEW_URL overrides)
//   node scripts/assets/soft.mjs light FROM [set,set…]      only the last step again, from sets saved earlier (20 s, no browser)
// 1 the used seat comes from its generator (studio, USED in living.ts); 2 covers and blanket fall on it (soft/solver.mjs);
// 3 seams, hems and thickness are added; 4 one occlusion bake for the whole set, so a cushion darkens the seat it lies on;
// 5 triangles nobody can see go, the rest is simplified per material to its budget. Deterministic: same input, same file.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import * as THREE from 'three';
import { MeshoptSimplifier as S } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { source, seen, weld } from './forge.mjs';
import { Field, relax, rng } from './soft/solver.mjs';
import { packSets } from './soft/pack.mjs';
import { cushion, blanket, pose, normals } from './soft/shapes.mjs';
import { bakeOcclusion } from '../../src/studio/sculpt.ts';

const P = Math.PI;
/** What lies where. Metres in the furniture's own space: x along the seat, front = −z. `tri`: [near, far] triangles for the whole set. */
export const SETS = {
  sofa: { from: 'sofaU', cloth: 'wool', tri: [13800, 3900], lo: [-1.5, 0, -0.72], hi: [1.5, 1.25, 0.7], time: 2.6,
    solid: [[[-1.2, 0, 0.555], [1.2, 0.76, 0.7]]], // the table behind it
    soft: [
      { id: 'ochre', fabric: 'velvet', edge: 'cord', w: 0.48, h: 0.48, fill: 15, soft: 7000, rho: 20, body: 1.2e-4, at: [-1.0, 0.672, 0.12], lean: 0.3, turn: 0.16, roll: 0.03 },
      { id: 'heather', fabric: 'wool', edge: 'knife', w: 0.42, h: 0.42, fill: 9.6, soft: 3500, rho: 28, body: 2.5e-4, at: [-0.63, 0.64, 0.015], lean: 0.42, turn: -0.12, roll: -0.07, from: 0.35 },
      { id: 'linen', fabric: 'linen', edge: 'flange', w: 0.52, h: 0.4, fill: 9.5, soft: 3500, rho: 28, body: 2.5e-4, at: [0.99, 0.635, 0.1], lean: 0.34, turn: -0.22, roll: 0.04 },
      { id: 'throw', fabric: 'blanket', blanket: true, w: 0.92, l: 1.5, over: [0.36, 0.4], skew: 0.12, front: 0.86 }] },
  chair1: { from: 'chairU1', cloth: 'velvet', tri: [6800, 1700], soft: [] },
  chair2: { from: 'chairU2', cloth: 'velvet', tri: [5250, 1650], lo: [-0.55, 0, -0.6], hi: [0.55, 1.1, 0.6], time: 2.2, soft: [{ id: 'wine', fabric: 'wool', edge: 'knife', w: 0.45, h: 0.41, fill: 11.6, soft: 6500, rho: 18, body: 1e-4, at: [0.02, 0.645, 0.135], lean: 0.24, turn: 0.1, roll: -0.03, grip: 3 }] },
  leather: { from: 'chairL', cloth: 'leather', tri: [6800, 1700], soft: [] },
  reading: { from: 'chairR', cloth: 'wool', tri: [5250, 1650], lo: [-0.55, 0, -0.6], hi: [0.55, 1.1, 0.6], time: 2.2, soft: [{ id: 'ochre', fabric: 'linen', edge: 'flange', w: 0.46, h: 0.36, fill: 9, soft: 5000, rho: 22, body: 1.5e-4, at: [-0.04, 0.612, 0.12], lean: 0.3, turn: -0.16, roll: 0.05 }] },
  // the seat in the wall: x as in N_.nook (a0…a1 = ∓1.08), z = 0 at its front, 0.96 the panelling; only the cushions
  nook: { tri: [2200, 640], lo: [-1.2, 0.3, 0.1], hi: [1.2, 1.4, 1.1], time: 2.4, solid: [[[-1.2, 0.3, 0.0], [1.2, 0.54, 1.1]], [[-1.4, 0.3, 0], [-1.08, 1.4, 1.1]], [[-1.2, 0.3, 0.952], [1.2, 1.4, 1.2]]],
    soft: [
      { id: 'linen', fabric: 'linen', edge: 'flange', w: 0.5, h: 0.42, fill: 10, soft: 3500, rho: 28, body: 2.5e-4, at: [-0.975, 0.775, 0.62], lean: 0.17, turn: -P / 2 + 0.06, roll: 0, grip: 3 },
      { id: 'heather', fabric: 'wool', edge: 'knife', w: 0.43, h: 0.43, fill: 11, soft: 4500, rho: 24, body: 2e-4, at: [-0.77, 0.765, 0.6], lean: 0.33, turn: -P / 2 - 0.2, roll: 0.04, from: 0.35, grip: 3 },
      { id: 'ochre', fabric: 'velvet', edge: 'cord', w: 0.5, h: 0.5, fill: 17, soft: 7500, rho: 18, body: 1e-4, at: [-0.16, 0.805, 0.825], lean: 0.17, turn: 0.06, roll: -0.03, grip: 3 },
      { id: 'moss', fabric: 'wool', edge: 'knife', w: 0.45, h: 0.45, fill: 12.2, soft: 4500, rho: 24, body: 2e-4, at: [0.29, 0.775, 0.775], lean: 0.25, turn: -0.12, roll: 0.05, from: 0.35, grip: 3 }] },
};
const geo = (pos, ix, nor, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex([...ix]); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; };

/** Small regular ripples are the grid's, not the cloth's: two passes of smoothing inside the panels, the seam stays. */
const calm = (b, times) => { const m = b.out.length / 3, rim = new Set(b.rim ?? []), nb = Array.from({ length: m }, () => new Set()); for (let t = 0; t < b.ix.length; t += 3) for (let k = 0; k < 3; k++) { nb[b.ix[t + k]].add(b.ix[t + (k + 1) % 3]); nb[b.ix[t + k]].add(b.ix[t + (k + 2) % 3]); } let P0 = [...b.out]; for (let q = 0; q < times; q++) { const o = [...P0], w = q % 2 ? -0.42 : 0.4; for (let i = 0; i < m; i++) if (!rim.has(i)) for (let a = 0; a < 3; a++) { let s = 0; for (const j of nb[i]) s += P0[j * 3 + a]; o[i * 3 + a] += (s / nb[i].size - P0[i * 3 + a]) * w; } P0 = o; } return P0; };
function build(name, src) {
  const T = SETS[name], t0 = Date.now(), pieces = []; // {key, fabric, g}
  for (const m of src) pieces.push({ key: m.kind, g: geo(m.pos, m.ix, m.nor) });
  if (T.soft.length) {
    const F = new Field(T.lo, T.hi, 0.0085); if (src.length) { const pos = [], ix = []; for (const m of src) { const b = pos.length / 3; for (const v of m.pos) pos.push(v); for (const i of m.ix) ix.push(b + i); } F.add(pos, ix); }
    for (const [lo, hi] of T.solid ?? []) for (let i = 0, q = 0; i < F.n[0]; i++) for (let j = 0; j < F.n[1]; j++) for (let k = 0; k < F.n[2]; k++, q++) { const d = [F.lo[0] + i * F.h, F.lo[1] + j * F.h, F.lo[2] + k * F.h].map((v, a) => Math.max(lo[a] - v, v - hi[a])), out = Math.hypot(...d.map((v) => Math.max(0, v))); F.d[q] = Math.min(F.d[q], out || Math.max(...d)); }
    const bodies = T.soft.map((s) => { if (!s.blanket) return Object.assign(cushion({ ...s, slack: 1.004, rho: s.rho, grip: s.grip ?? 1.3, place: pose(s.at, s.lean, s.turn, s.roll) }), { spec: s });
      // laid over the back: starts as an upturned U just above it, a little askew, not quite straight
      const [cx, cz] = s.over, top = 0.96, R = 0.1; return Object.assign(blanket({ w: s.w, l: s.l, nx: 62, from: 0, grip: 0.75, path: (u, v) => { const d = v * s.l - s.front, a = Math.min(P / 2, Math.max(-P / 2, d / R)), rest = Math.max(0, Math.abs(d) - R * P / 2), down = d < 0 ? Math.min(rest, 0.42) : rest, on = rest - down, wave = 0.014 * Math.sin(u * 15 + 1.3) + 0.007 * Math.sin(u * 29 + v * 5); // up the back, over it, down to the seat and a little forward
        return [cx + (u - 0.5) * s.w * 0.95 + d * s.skew, top + Math.cos(a) * R - down * 0.98 + on * 0.04 + (on ? Math.abs(wave) : 0), cz + Math.sin(a) * (R + 0.02) + (on ? 0 : wave) - (d < 0 ? down * 0.34 : 0) - on + (u - 0.5) * 0.05]; } }), { spec: s }); });
    const r = relax(bodies, F, { time: T.time, gap: 0.012 }); console.log(name, `simulated ${bodies.reduce((n, b) => n + b.P.length / 3, 0)} points in ${Date.now() - t0} ms, last movement ${(r.speed * 1000).toFixed(0)} mm/s`);
    for (const b of bodies) { const s = b.spec, pos = calm(b, s.blanket ? 2 : 6), n = normals(pos, b.ix);
      if (!s.blanket) { pieces.push({ key: s.id, fabric: s.fabric, body: s.id, g: geo(pos, b.ix, n, b.uv) });
        if (s.edge === 'cord') { const pts = b.rim.map((i) => new THREE.Vector3(pos[i * 3] + n[i * 3] * 0.001, pos[i * 3 + 1] + n[i * 3 + 1] * 0.001, pos[i * 3 + 2] + n[i * 3 + 2] * 0.001)), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), 200, 0.0045, 6, true); g.attributes.uv.array.forEach((_, i, a) => { a[i] *= i % 2 ? 0.028 : 1.8; }); pieces.push({ key: `${s.id}Edge`, fabric: s.fabric, g }); }
        if (s.edge === 'flange') { // a flat border outside the seam, 22 mm, a little wavy
          const m = b.rim.length, fp = [], fu = [], fi = [], w = 0.022, ran = rng(m + s.w * 1000);
          const wave = Array.from({ length: 8 }, () => ran() * 6), on = b.rim.map((a) => new THREE.Vector3(n[a * 3], n[a * 3 + 1], n[a * 3 + 2])), so = on.map((_, i) => { const q = new THREE.Vector3(); for (let k = -4; k <= 4; k++) q.addScaledVector(on[(i + k + m) % m], 5 - Math.abs(k)); return q.normalize(); }); for (let i = 0; i < m; i++) { const a = b.rim[i], p0 = b.rim[(i + m - 1) % m], p1 = b.rim[(i + 1) % m], at = (q) => new THREE.Vector3(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]), A = at(a), t = at(p1).sub(at(p0)).normalize(), o = so[i].clone(); o.addScaledVector(t, -o.dot(t)).normalize(); const up = new THREE.Vector3().crossVectors(t, o), th = i / m * 2 * P, k = 0.0022 * (Math.sin(th * 7 + wave[0]) + 0.5 * Math.sin(th * 13 + wave[1])), U = [b.uv[a * 2], b.uv[a * 2 + 1]], L = Math.hypot(...U) || 1;
            for (const [d, h] of [[-0.004, 0.0012], [w, 0.0008], [w, -0.0008], [-0.004, -0.0012]]) { const q = A.clone().addScaledVector(o, d).addScaledVector(up, h + k * Math.max(0, d) / w); q.y = Math.max(q.y, -9); const g = [0, 0, 0], dd = F.at(q.x, q.y, q.z, g); if (dd < 0.002) q.add(new THREE.Vector3(...g).multiplyScalar(0.002 - dd)); fp.push(q.x, q.y, q.z); fu.push(U[0] * (1 + d / L), U[1] * (1 + d / L)); } }
          for (let i = 0; i < m; i++) { const a = i * 4, d = ((i + 1) % m) * 4; for (let k = 0; k < 3; k++) fi.push(a + k, a + k + 1, d + k, d + k, a + k + 1, d + k + 1); } const g = geo(fp, fi, null, fu); g.computeVertexNormals();
          { const N = g.attributes.normal; let sgn = 0; for (let i = 4; i < N.count; i += 4) sgn += (N.getX(i + 1) + N.getX(i + 2)) * (fp[(i + 1) * 3] - fp[i * 3]) + (N.getY(i + 1) + N.getY(i + 2)) * (fp[(i + 1) * 3 + 1] - fp[i * 3 + 1]) + (N.getZ(i + 1) + N.getZ(i + 2)) * (fp[(i + 1) * 3 + 2] - fp[i * 3 + 2]); if (sgn < 0) { for (let i = 0; i < fi.length; i += 3) [fi[i + 1], fi[i + 2]] = [fi[i + 2], fi[i + 1]]; g.setIndex(fi); g.computeVertexNormals(); }}
          pieces.push({ key: s.id, fabric: s.fabric, body: s.id, g }); } }
      else { // cloth has two sides and an edge: two sheets 7 mm apart, closed round; the woven bands are pieces of their own
        const [nx, ny] = b.grid, half = 0.0035, m = pos.length / 3, two = [], nn = []; for (const k of [1, -1]) for (let i = 0; i < m; i++) { const th = half * k; for (let a = 0; a < 3; a++) { two.push(pos[i * 3 + a] + n[i * 3 + a] * th); nn.push(n[i * 3 + a] * k); } }
        const id = (i, j) => i * (ny + 1) + j, band = (j) => { const v = (j + 0.5) / ny * s.l; return [v, s.l - v].some((q) => (q > 0.09 && q < 0.15) || (q > 0.175 && q < 0.19)); }, ix = [[], []], uv = [...b.uv, ...b.uv];
        for (let t = 0; t < b.ix.length; t += 3) { const j = Math.min(...[0, 1, 2].map((k) => b.ix[t + k] % (ny + 1))), l = ix[+band(j)], [x, y, z] = [b.ix[t], b.ix[t + 1], b.ix[t + 2]]; l.push(x, y, z, x + m, z + m, y + m); }
        const rim = []; for (let i = 0; i < nx; i++) rim.push([id(i, 0), id(i + 1, 0), 0], [id(i + 1, ny), id(i, ny), 0]); for (let j = 0; j < ny; j++) rim.push([id(nx, j), id(nx, j + 1), +band(j)], [id(0, j + 1), id(0, j), +band(j)]);
        for (const [a, c, k] of rim) ix[k].push(a, a + m, c, c, a + m, c + m);
        for (const k of [0, 1]) { const g = geo(two, ix[k], nn, uv); pieces.push({ key: k ? `${s.id}Band` : s.id, fabric: s.fabric, body: s.id, g, twoSided: true }); } } }
  }
  bakeOcclusion(pieces.map((p) => ({ mat: null, color: '#fff', g: p.g })), { cell: 0.0115, reach: 0.2, strength: 0.85, floor: name !== 'nook' });
  // where two panels meet the cloth is thinner than the bake's cells: no edge is darker than half, and nothing changes from one thread to the next
  for (const p of pieces) if (p.fabric) { const C = p.g.attributes.color, ix = p.g.index.array, m = C.count; let v = Float32Array.from({ length: m }, (_, i) => Math.max(0.5, C.getX(i))); for (let q = 0; q < 3; q++) { const s = new Float32Array(m), w = new Float32Array(m); for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) { s[ix[t + k]] += v[ix[t + (k + 1) % 3]] + v[ix[t + (k + 2) % 3]]; w[ix[t + k]] += 2; } v = v.map((a, i) => (w[i] ? (a + s[i] / w[i]) / 2 : a)); } for (let i = 0; i < m; i++) C.setXYZ(i, v[i], v[i], v[i]); }
  console.log(name, 'pieces', pieces.length, Math.round(pieces.reduce((n, p) => n + p.g.index.count / 3, 0)), 'triangles', Date.now() - t0, 'ms'); return pieces;
}
const soup = (g) => { const f = g.index ? g.toNonIndexed() : g; return { pos: f.attributes.position.array, nor: f.attributes.normal.array, col: f.attributes.color.array }; };
/** Per piece: vertices with every attribute; uv only where the cloth has its own. */
const mesh = (p, keep) => { const g = p.g, ix = g.index.array, out = []; for (let t = 0; t < ix.length; t += 3) if (!keep || keep[t / 3]) out.push(ix[t], ix[t + 1], ix[t + 2]); return pick({ key: p.key, fabric: p.fabric, pos: g.attributes.position.array, nor: g.attributes.normal.array, col: g.attributes.color.array, uv: p.fabric ? g.attributes.uv.array : null }, out); };
const pick = (m, ix) => { const re = new Map(), o = { key: m.key, fabric: m.fabric, pos: [], nor: [], col: [], uv: m.uv ? [] : null, ix: [] }; for (const v of ix) { let k = re.get(v); if (k === undefined) { k = re.size; re.set(v, k); for (const a of ['pos', 'nor', 'col']) o[a].push(m[a][v * 3], m[a][v * 3 + 1], m[a][v * 3 + 2]); if (m.uv) o.uv.push(m.uv[v * 2], m.uv[v * 2 + 1]); } o.ix.push(k); } return o; };
async function light(ms, target, weight) { // as in forge.mjs, plus a weight per piece and uv carried along. Shading counts five to fifteen times as much as there, and upholstery may move its points: a flat front otherwise shows dark splinters where a long triangle runs from the piping into the panel
  await S.ready; const wn = 0.06, wc = 0.3, run = (e, keep) => ms.map((m) => { const n = m.pos.length / 3, pos = Float32Array.from(m.pos), a = new Float32Array(n * 6), sc = S.getScale(pos, 3), w = weight(m), W = [wn / sc, wn / sc, wn / sc, wc / sc, wc / sc, wc / sc], ix = Uint32Array.from(m.ix); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { a[i * 6 + k] = m.nor[i * 3 + k]; a[i * 6 + 3 + k] = m.col[i * 3 + k]; }
    if (m.uv) { const r = S.simplifyWithAttributes(ix, pos, 3, a, 6, W, null, 0, e / w / sc, ['Prune'])[0]; return keep ? pick(m, r) : r; }
    const r = ix.subarray(0, S.simplifyWithUpdate(ix, pos, 3, a, 6, W, null, 0, e / w / sc, ['Prune'])[0]); if (!keep) return r;
    const o = { ...m, pos, nor: [], col: [] }; for (let i = 0; i < n; i++) { const l = Math.hypot(a[i * 6], a[i * 6 + 1], a[i * 6 + 2]) || 1; for (let k = 0; k < 3; k++) { o.nor.push(a[i * 6 + k] / l); o.col.push(Math.min(1, Math.max(0, a[i * 6 + 3 + k]))); } } return pick(o, r); });
  let lo = 1e-6, hi = 0.2; for (let i = 0; i < 20; i++) { const mid = Math.sqrt(lo * hi), n = run(mid).reduce((s, x) => s + x.length / 3, 0); if (n > target) lo = mid; else hi = mid; } return { error: hi, ms: run(hi, true).filter((m) => m.ix.length) };
}
if (process.argv[2] === 'full') { // the sets before they were made light (written by an earlier run with [outDir]): quality ceiling for comparisons, never shipped
  const from = process.argv[3], all = Object.keys(SETS).flatMap((asset) => JSON.parse(readFileSync(`${from}/${asset}.json`)).map((m) => ({ asset, level: 0, m }))), bin = packSets(all, (k) => SETS[k].cloth); writeFileSync(process.argv[4], bin); console.log('full', all.reduce((n, x) => n + x.m.ix.length / 3, 0), 'triangles', (bin.length / 1048576).toFixed(1), 'MB'); process.exit(0); }
const again = process.argv[2] === 'light' ? process.argv.splice(2, 2)[1] : null; // light FROM [sets] [outDir]: only the last step again, from sets saved earlier
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',') : Object.keys(SETS), dir = process.argv[3]; if (dir) mkdirSync(dir, { recursive: true });
const b = again ? null : await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const one = async (name) => {
  const T = SETS[name]; let ms; if (again) ms = JSON.parse(readFileSync(`${again}/${name}.json`)); else { const p = await b.newPage(); await p.goto((process.env.REVIEW_URL ?? 'http://localhost:4180/') + 'studio.html'); await p.waitForFunction(() => window.studio, null, { timeout: 30000 });
  let src = []; if (T.from) { const s = await source(p, T.from), k = await seen(p, s); src = s.map((x, i) => weld(x, k[i])); }
  const full = build(name, src), vis = await seen(p, full.map((x) => soup(x.g))); await p.close(); ms = full.map((x, i) => mesh(x, vis[i])).filter((m) => m.ix.length); if (dir) writeFileSync(`${dir}/${name}.json`, JSON.stringify(ms)); }
  const out = []; for (const [level, n] of T.tri.entries()) { const r = await light(ms, n, (m) => (m.fabric === 'blanket' ? 0.75 : m.fabric ? 1.5 : name === 'leather' && m.key === 'cloth' ? 1.6 : 1)); console.log(name, `level ${level}`, ms.reduce((a, m) => a + m.ix.length / 3, 0), '→', r.ms.reduce((a, m) => a + m.ix.length / 3, 0), r.ms.map((m) => `${m.key} ${m.ix.length / 3}`).join(' '), `error ${(r.error * 1000).toFixed(2)} mm`); for (const m of r.ms) out.push({ asset: name, level, m }); if (dir) writeFileSync(`${dir}/${name}-${level}.json`, JSON.stringify(r.ms)); } return out; };
const all = (await Promise.all(only.map(one))).flat(); await b?.close();
const to = new URL('../../src/studio/soft.bin', import.meta.url);
// each set keeps its own light mesh, so one set can be redone without the others
const store = new URL('./soft/made/', import.meta.url); mkdirSync(store, { recursive: true }); const rnd = (a, k) => a.map((v) => Math.round(v * k) / k);
for (const k of only) writeFileSync(new URL(`${k}.json.gz`, store), gzipSync(JSON.stringify(all.filter((x) => x.asset === k).map(({ level, m }) => ({ level, m: { ...m, pos: rnd(m.pos, 2e4), nor: rnd(m.nor, 127), col: rnd(m.col, 255), uv: m.uv && rnd(m.uv, 1e4) } }))), { level: 9 }));
if (Object.keys(SETS).every((k) => existsSync(new URL(`${k}.json.gz`, store)))) { const all = Object.keys(SETS).flatMap((k) => JSON.parse(gunzipSync(readFileSync(new URL(`${k}.json.gz`, store)))).map((x) => ({ asset: k, ...x })));
  const bin = packSets(all, (k) => SETS[k].cloth); writeFileSync(to, bin); console.log('soft.bin', (bin.length / 1024).toFixed(0), 'KB'); }

// VIS-04B: curtains, hung and let go. Cloth of its real width is pinched into pleats at the top, hooked to rings, and falls:
// through its own weight, against the wall, past the window sill, onto the floor. Once, on the desk; the game reads src/studio/curtain.bin.
//   node scripts/assets/curtains.mjs [only=0,1,…] [outDir]        (about a minute on four cores, no browser, no server)
// Metres in the window's own space, as in families.ts: x along the wall (away from the window = +, the other side is mirrored in the
// game), y above the floor, wall at z = 0, room towards −z. The rail runs at y = 2.73, z = −0.15.
import * as THREE from 'three';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { gunzipSync, gzipSync } from 'node:zlib';
import { MeshoptSimplifier as S } from 'meshoptimizer';
import { relax, rng } from './soft/solver.mjs';
import { blanket, normals } from './soft/shapes.mjs';
import { packSets } from './soft/pack.mjs';
import { MID, RAIL, SHAPES, TOP } from '../../src/studio/curtainShapes.ts';
import { bakeOcclusion } from '../../src/studio/sculpt.ts';

const PINCH = 0.085, BAND = [0.05, 0.2]; // the woven border: from 5 to 20 cm off the leading edge
const BEND = 0.06, BODY = 1.2, TRAIN = 0.62; // how slow the lining makes it to fold, over 3 cm and over 8 cm; how much of its pleats it remembers
export const TRI = [1250, 300];

/** The heading seen from above: flat pieces between hooks, and at each hook a pleat that stands out into the room. Gives the place of a point s metres
 *  along the cloth; the pleats are exactly as deep as the cloth is long. neck: how far the pleat is nipped in behind its nose. */
function heading(o, neck) {
  const { wide, cloth, pleats } = o, gap = wide / pleats, open = 0.03, line = (d) => { const P = []; for (let i = 0; i < pleats; i++) { P.push([i * gap, 0]); for (let k = 0; k <= 48; k++) { const u = k / 48, a = u * Math.PI, w = open * (u - 0.5 - neck * Math.sin(2 * a) * 0.16); P.push([(i + 0.5) * gap + w, -d * Math.pow(Math.sin(a), 0.7)]); } } P.push([wide, 0]); const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, L }; };
  let lo = 0, hi = 0.3; for (let i = 0; i < 40; i++) { const d = (lo + hi) / 2; if (line(d).L.at(-1) < cloth) lo = d; else hi = d; } const { P, L } = line(lo);
  return (s) => { let i = 1; while (i < L.length - 1 && L[i] < s) i++; const t = Math.min(1, Math.max(0, (s - L[i - 1]) / (L[i] - L[i - 1] || 1))); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };
}
export function hang(o) {
  const nx = 66, r = rng(o.seed), L = TOP + o.extra, wob = Array.from({ length: 12 }, () => r() * 2 - 1), top = heading(o, 0), mid = heading(o, 1);
  // starts as the pleats let down straight, opened a little, with the slow bends a hand leaves in it
  const path = (u, v) => { const y = TOP - v * L, down = v * L, s = u * o.cloth, a = top(s), b = mid(s), k = Math.min(1, down / PINCH), open = Math.min(1, Math.max(0, down - PINCH) / 0.7), x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k;
    return [o.x0 + x + open * 0.02 * (wob[0] * Math.sin(u * 5 + v * 3 + wob[1] * 3) + wob[2] * Math.sin(u * 9 - v * 5 + wob[3] * 3)), Math.max(0.004, y), RAIL.z + z + open * 0.018 * (wob[4] * Math.sin(u * 7 + v * 4 + wob[5] * 3) + wob[6] * Math.sin(u * 13 + wob[7] * 3))]; };
  const c = blanket({ w: o.cloth, l: L, nx, path, mass: 0.62, bend: 1e3, stretch: 1e-8, grip: 0.8 }), [, ny] = c.grid, id = (i, j) => i * (ny + 1) + j; // lined wool: heavy, and slow to fold
  // the heading tape is stiff: its rows stay where the hooks hold them
  c.pins = []; const held = Math.round(PINCH / L * ny); for (let i = 0; i <= nx; i++) for (let j = 0; j <= held; j++) c.pins.push(id(i, j));
  c.tether = []; for (let i = 0; i <= nx; i++) for (let j = held + 1; j <= ny; j++) c.tether.push(id(i, j), id(i, held), (j - held) / ny * L * 1.002);
  { // lining and interlining resist bending over a hand's breadth, so folds come out broad and round instead of crumpled. A dressed curtain has been
    // steamed into its folds: at rest it is partly folded, not flat (TRAIN), or it would open into a flat sheet towards the floor
    const P = c.rest, Q = c.P, flat = (a, b) => Math.hypot(P[a * 2] - P[b * 2], P[a * 2 + 1] - P[b * 2 + 1]), was = (a, b) => Math.hypot(Q[a * 3] - Q[b * 3], Q[a * 3 + 1] - Q[b * 3 + 1], Q[a * 3 + 2] - Q[b * 3 + 2]), add = (a, b, k, t) => c.springs.push([a, b, flat(a, b) + (Math.min(flat(a, b), was(a, b)) - flat(a, b)) * t, k]);
    const own = Array.from({ length: o.pleats + 1 }, () => 0.6 + 0.8 * r()); // one pleat remembers its fold better than the next, and all of them less towards the floor
    for (let i = 0; i <= nx; i++) for (let j = held; j <= ny; j++) { const q = id(i, j), p = i / nx * o.pleats, T = Math.min(0.8, TRAIN * (own[Math.floor(p)] * (1 - p % 1) + own[Math.min(o.pleats, Math.floor(p) + 1)] * (p % 1)) * (1.15 - 0.55 * j / ny)); if (i + 2 <= nx) add(q, id(i + 2, j), BEND, T); if (i + 5 <= nx) add(q, id(i + 5, j), BODY, T); if (j + 2 <= ny) add(q, id(i, j + 2), BEND, 0); if (j + 6 <= ny) add(q, id(i, j + 6), BODY * 0.2, 0); } }
  // solved from one end to the other a long hanging cloth starts to whip (160 rows: it flies apart); in mixed order it hangs still
  for (let i = c.springs.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [c.springs[i], c.springs[k]] = [c.springs[k], c.springs[i]]; }
  const solid = { at(x, y, z, g) { let d = y, k = 1; const see = (v, q) => { if (v < d) { d = v; k = q; } }; see(-(z + (y < 0.9 ? 0.04 : 0.006)), 3); // floor, wall (panelling below)
    if (y > 1 && y < 1.09 && z > -0.145) see(x - 0.682, 5); /* the end of the sill */ g[0] = k === 5 ? 1 : 0; g[1] = k === 1 ? 1 : 0; g[2] = k === 3 ? -1 : 0; return d; } };
  // someone let go of it a moment ago: it swings once, along the wall and out
  const n = c.P.length / 3, relaxed = relax([c], solid, { time: 4, sub: 16, gap: 0.0135, friction: 0.6, drag: 4, start: 8, each: (f, X, V) => { if (f > 24) return; const w = Math.sin(f / 24 * Math.PI) * 0.045; for (let i = 0; i < n; i++) { const down = (TOP - X[i * 3 + 1]) / TOP; V[i * 3] += w * wob[8] * down; V[i * 3 + 2] += w * wob[9] * down * 0.7; } } });
  return { body: c, speed: relaxed.speed, nx, ny, L };
}
const geo = (pos, ix, nor, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex([...ix]); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; };

/** Cloth with two sides, a hem and a side seam. The leading strip is a piece of its own: there the border is woven. */
export function make(o) {
  const t0 = Date.now(), { body: b, speed, nx, ny, L } = hang(o), id = (i, j) => i * (ny + 1) + j, m = b.out.length / 3; let P = Float64Array.from(b.out);
  for (let q = 0; q < 4; q++) { const N = Float64Array.from(P), w = q % 2 ? -0.42 : 0.4; for (let i = 1; i < nx; i++) for (let j = 1; j < ny; j++) for (let a = 0; a < 3; a++) { const k = id(i, j) * 3 + a; N[k] += ((P[id(i - 1, j) * 3 + a] + P[id(i + 1, j) * 3 + a] + P[id(i, j - 1) * 3 + a] + P[id(i, j + 1) * 3 + a]) / 4 - P[k]) * w; } P = N; }
  { const q = normals(P, b.ix); let z = 0; for (let i = 2; i < q.length; i += 3) z += q[i]; if (z > 0) for (let t = 0; t < b.ix.length; t += 3) [b.ix[t + 1], b.ix[t + 2]] = [b.ix[t + 2], b.ix[t + 1]]; } // the front faces the room
  const half = 0.0032, n = normals(P, b.ix), two = [], nn = [], uv = []; for (const k of [1, -1]) for (let i = 0; i < m; i++) { const j = i % (ny + 1), u = b.rest[i * 2], hem = Math.max(0, 1 - Math.abs(j / ny * L - (L - 0.11)) / 0.012) * 0.0012; for (let a = 0; a < 3; a++) { two.push(P[i * 3 + a] + n[i * 3 + a] * (half - hem) * k); nn.push(n[i * 3 + a] * k); } if (two[two.length - 2] < 0.0015) two[two.length - 2] = 0.0015; uv.push(u, L - b.rest[i * 2 + 1]); }
  // the leading edge is the one next to the window: i = 0. The border is cut out afterwards, from the light mesh: two halves made light apart from each other gape
  const ix = []; for (let t = 0; t < b.ix.length; t += 3) { const [x, y, z] = [b.ix[t], b.ix[t + 1], b.ix[t + 2]]; ix.push(x, y, z, x + m, z + m, y + m); }
  const rim = []; /* closed round: hem, heading and both sides */ for (let i = 0; i < nx; i++) rim.push([id(i, 0), id(i + 1, 0)], [id(i + 1, ny), id(i, ny)]); for (let j = 0; j < ny; j++) rim.push([id(nx, j), id(nx, j + 1)], [id(0, j + 1), id(0, j)]);
  let out = 0; for (let i = 0; i < m; i++) out += n[i * 3 + 2]; for (const [a, c] of rim) ix.push(a, a + m, c, c, a + m, c + m);
  const pieces = [{ key: 'cloth', g: geo(two, ix, nn, uv) }], front = Array.from({ length: m * 2 }, (_, i) => +(i < m)); bakeOcclusion(pieces.map((p) => ({ mat: null, color: '#fff', g: p.g })), { cell: 0.0125, reach: 0.22, strength: 0.95, floor: true });
  // deep in a fold it is dark, but a thread never jumps
  for (const p of pieces) { const C = p.g.attributes.color, X = p.g.index.array; let v = Float32Array.from({ length: C.count }, (_, i) => Math.max(0.34, C.getX(i))); for (let q = 0; q < 2; q++) { const s = new Float32Array(C.count), w = new Float32Array(C.count); for (let t = 0; t < X.length; t += 3) for (let k = 0; k < 3; k++) { s[X[t + k]] += v[X[t + (k + 1) % 3]] + v[X[t + (k + 2) % 3]]; w[X[t + k]] += 2; } v = v.map((a, i) => (w[i] ? (a + s[i] / w[i]) / 2 : a)); } for (let i = 0; i < C.count; i++) { const k = v[i] * (i < m ? 1 : 0.55); /* the lining looks at the wall, a hand away */ C.setXYZ(i, k, k, k); } }
  let low = 9, wall = -9, wide = [9, -9], foot = 0; for (let i = 0; i < m; i++) { low = Math.min(low, P[i * 3 + 1]); wall = Math.max(wall, P[i * 3 + 2]); wide = [Math.min(wide[0], P[i * 3]), Math.max(wide[1], P[i * 3])]; } for (let i = 0; i <= nx; i++) if (P[id(i, ny) * 3 + 1] < 0.012) foot++;
  let len = 0; for (let j = 0; j < ny; j++) len += Math.hypot(...[0, 1, 2].map((a) => P[id(33, j + 1) * 3 + a] - P[id(33, j) * 3 + a]));
  console.log(`curtain ${o.id}: ${m} points, ${((Date.now() - t0) / 1000).toFixed(0)} s, last movement ${(speed * 1000).toFixed(0)} mm/s, ${(foot / (nx + 1) * 100).toFixed(0)}% of the hem on the floor, x ${wide.map((v) => v.toFixed(2)).join('…')}, nearest the wall ${(-wall * 1000).toFixed(0)} mm, stretched ${((len / L - 1) * 100).toFixed(1)}%, front ${out < 0 ? 'room' : 'WALL'}`);
  return { ms: pieces.map((p) => pick({ key: p.key, fabric: 'curtain', pos: p.g.attributes.position.array, nor: p.g.attributes.normal.array, col: p.g.attributes.color.array, uv, front }, p.g.index.array)) };
}
const pick = (m, ix) => { const re = new Map(), o = { key: m.key, fabric: m.fabric, pos: [], nor: [], col: [], uv: [], front: [], ix: [] }; for (const v of ix) { let k = re.get(v); if (k === undefined) { k = re.size; re.set(v, k); for (const a of ['pos', 'nor', 'col']) o[a].push(m[a][v * 3], m[a][v * 3 + 1], m[a][v * 3 + 2]); o.uv.push(m.uv[v * 2], m.uv[v * 2 + 1]); o.front.push(m.front[v]); } o.ix.push(k); } return o; };
async function light(ms, target) { // the side that faces the wall may be twelve times as coarse
  await S.ready; const wn = 0.055, wc = 0.3, run = (e, keep) => ms.map((m) => { const n = m.pos.length / 3, pos = Float32Array.from(m.pos), a = new Float32Array(n * 6), sc = S.getScale(pos, 3), ix = Uint32Array.from(m.ix); for (let i = 0; i < n; i++) { const f = m.nor[i * 3 + 2] < 0.25 ? 1 : 0.22; for (let k = 0; k < 3; k++) { a[i * 6 + k] = m.nor[i * 3 + k] * f; a[i * 6 + 3 + k] = m.col[i * 3 + k] * f; } }
    const r = S.simplifyWithAttributes(ix, pos, 3, a, 6, [wn / sc, wn / sc, wn / sc, wc / sc, wc / sc, wc / sc], null, 0, e / sc, ['Prune'])[0]; return keep ? pick(m, r) : r; });
  let lo = 1e-6, hi = 0.2; for (let i = 0; i < 20; i++) { const mid = Math.sqrt(lo * hi), n = run(mid).reduce((s, x) => s + x.length / 3, 0); if (n > target) lo = mid; else hi = mid; } return { error: hi, ms: run(hi, true) };
}
/** Cuts the border out of the front: every triangle that crosses one of its two lines is divided there. */
function border(m) {
  const A = ['pos', 'nor', 'col'], w = { ...m, pos: [...m.pos], nor: [...m.nor], col: [...m.col], uv: [...m.uv], front: [...m.front] }, seen = new Map(), at = (a, b, u) => { const k = a < b ? `${a} ${b} ${u}` : `${b} ${a} ${u}`; let v = seen.get(k); if (v !== undefined) return v; v = w.front.length; seen.set(k, v); const t = (u - w.uv[a * 2]) / (w.uv[b * 2] - w.uv[a * 2]), mix = (x, y) => x + (y - x) * t;
    for (const n of A) for (let q = 0; q < 3; q++) w[n].push(mix(w[n][a * 3 + q], w[n][b * 3 + q])); w.uv.push(u, mix(w.uv[a * 2 + 1], w.uv[b * 2 + 1])); w.front.push(1); return v; };
  let tris = []; const back = []; for (let t = 0; t < m.ix.length; t += 3) { const T = [m.ix[t], m.ix[t + 1], m.ix[t + 2]]; (T.every((v) => m.front[v]) ? tris : back).push(T); }
  for (const u of BAND) { const out = []; for (const T of tris) { const poly = [[], []]; for (let k = 0; k < 3; k++) { const a = T[k], b = T[(k + 1) % 3], ua = w.uv[a * 2] - u, ub = w.uv[b * 2] - u; if (ua <= 1e-7) poly[0].push(a); if (ua >= -1e-7) poly[1].push(a); if ((ua < -1e-7 && ub > 1e-7) || (ua > 1e-7 && ub < -1e-7)) { const c = at(a, b, u); poly[0].push(c); poly[1].push(c); } } for (const p of poly) for (let k = 2; k < p.length; k++) out.push([p[0], p[k - 1], p[k]]); } tris = out; }
  const mid = (T) => T.reduce((s, v) => s + w.uv[v * 2], 0) / 3, inside = (T) => mid(T) > BAND[0] && mid(T) < BAND[1]; return [['cloth', [...back, ...tris.filter((T) => !inside(T))]], ['band', tris.filter(inside)]].map(([key, l]) => pick({ ...w, key }, l.flat()));
}
const store = new URL('./soft/made/', import.meta.url), at = (k) => new URL(`curtain-${k}.json.gz`, store), rnd = (a, k) => a.map((v) => Math.round(v * k) / k);
if (!isMainThread) { const o = SHAPES[workerData.k], r = make(o), out = []; if (workerData.dir) writeFileSync(`${workerData.dir}/curtain-${o.id}-full.json`, JSON.stringify(r));
  for (const [level, n] of TRI.entries()) { const q = await light(r.ms, n - (level ? 30 : 110)); q.ms = q.ms.flatMap(border); console.log(`curtain ${o.id} level ${level}: ${r.ms.reduce((a, m) => a + m.ix.length / 3, 0)} → ${q.ms.map((m) => `${m.key} ${m.ix.length / 3}`).join(', ')}, error ${(q.error * 1000).toFixed(1)} mm`); for (const { front, ...m } of q.ms) out.push({ level, m: { ...m, pos: rnd(m.pos, 1e4), nor: rnd(m.nor, 127), col: rnd(m.col, 255), uv: rnd(m.uv, 1e4) } }); }
  writeFileSync(at(o.id), gzipSync(JSON.stringify({ out }), { level: 9 })); parentPort.postMessage('ok');
} else if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const only = (process.argv[2] && process.argv[2] !== 'all' ? process.argv[2].split(',').map(Number) : SHAPES.map((s) => s.id)), dir = process.argv[3]; mkdirSync(store, { recursive: true }); if (dir) mkdirSync(dir, { recursive: true });
  await Promise.all(only.map((k) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { k, dir } }); w.on('error', no); w.on('exit', ok); })));
  if (SHAPES.every((s) => existsSync(at(s.id)))) { const sets = SHAPES.map((s) => JSON.parse(gunzipSync(readFileSync(at(s.id))))), bin = packSets(sets.flatMap((x, i) => x.out.map((q) => ({ asset: `curtain${i}`, level: q.level, m: { ...q.m, pos: q.m.pos.map((v, i) => (i % 3 === 1 ? v - MID : v)) } }))), () => 'curtain'); writeFileSync(new URL('../../src/studio/curtain.bin', import.meta.url), bin); console.log('curtain.bin', (bin.length / 1024).toFixed(0), 'KB'); }
}

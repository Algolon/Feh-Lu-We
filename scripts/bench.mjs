// VIS-04B: THE measurement. One script, one set of places, one way of counting, for every version and every coming room.
//   node scripts/bench.mjs CONFIG[,CONFIG…] [low|high] [parts=binnen,buiten,loop,looptuin,huis] [out.json]      REVIEW_URL, PAGES=4, LATE=1 (rooms from a file), STAIR=nu|A|B|C|C2|D:G34b (VIS-05A: a stair study, with a passage for VIS-05A2; measured without the walls list, so compare with STAIR=nu)
//   npx vite build -c vite.review.config.ts --outDir dist-review && npx vite preview --outDir dist-review --port 4500 --strictPort
// How it counts (the reason two reports once gave 124 and 149 draw calls for the same room, see docs/visual-evolution/VIS-04B-benchmark.md):
//   · places, doors and walks come from scripts/bench/places.mjs and nowhere else
//   · after a jump the FIRST picture prepares materials: one triangle and one draw call each. It is counted apart (`sprong`); the budget is about
//     the pictures after it. In the walks nothing is skipped: there every fourth picture of the ordinary clock counts, whatever it holds
//   · 640 × 360 points at sharpness 1, quality `low` unless told otherwise: the numbers do not depend on the device, and say nothing about frame rate
// Counts are exact. Memory is what was handed to WebGL (buffers and textures alive at that moment), not what a driver makes of it.
import { chromium } from 'playwright-core';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { DOORS, OUTDOORS, PROTOCOL, WALK, WALK_OUT, chance, fixed } from './bench/places.mjs';
export const BUDGET = { tris: 750e3, calls: 150, room: 1.5e6 }; // docs/PERFORMANCE_BUDGET.md and tests/room-files.test.ts. Not to be changed here
const [set = 'LEA', q = 'low', what = 'binnen,buiten,loop,looptuin,huis', file = ''] = process.argv.slice(2), URL_ = process.env.REVIEW_URL ?? 'http://localhost:4500/', PAGES = Number(process.env.PAGES ?? 4);
for (const [w, ok] of [[q, ['low', 'high']], ...what.split(',').map((w) => [w, ['binnen', 'buiten', 'loop', 'looptuin', 'huis']])]) if (!ok.includes(w)) { console.error(`'${w}' is not one of ${ok.join(', ')}. Use: bench.mjs CONFIG low|high parts out.json`); process.exit(2); }

/** Before the page runs: keep account of what is handed to the graphics card. */
function ledger() {
  // Nothing is really drawn: the counts are made by three.js and the picture is not looked at here (scripts/occlusion-check.mjs does that). Without it a run takes ten times as long.
  { const P = WebGL2RenderingContext.prototype, no = () => {}; for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear']) P[n] = no; const get = P.getExtension; P.getExtension = function (n) { const e = get.call(this, n); if (e && n === 'WEBGL_multi_draw') for (const k of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']) e[k] = no; return e; }; }
  const G = WebGL2RenderingContext.prototype, live = { buffer: new Map(), texture: new Map(), target: new Map() }, bound = new Map(); let unit = 0; window.__gpu = () => Object.fromEntries(Object.entries(live).map(([k, m]) => [k, [...m.values()].reduce((a, b) => a + b, 0)]));
  const wrap = (n, f) => { const o = G[n]; G[n] = function (...a) { const r = o.apply(this, a); f.call(this, a, r); return r; }; };
  const px = (gl, f) => ({ [gl.R8]: 1, [gl.RG8]: 2, [gl.RGB8]: 3, [gl.SRGB8]: 3, [gl.RGBA8]: 4, [gl.SRGB8_ALPHA8]: 4, [gl.R16F]: 2, [gl.RGBA16F]: 8, [gl.RGBA32F]: 16, [gl.R32F]: 4, [gl.R32UI]: 4, [gl.DEPTH_COMPONENT16]: 2, [gl.DEPTH_COMPONENT24]: 4, [gl.DEPTH_COMPONENT32F]: 4, [gl.DEPTH24_STENCIL8]: 4, [gl.R11F_G11F_B10F]: 4 })[f] ?? 4;
  wrap('activeTexture', ([u]) => { unit = u; }); wrap('bindBuffer', ([t, b]) => bound.set(`b${t}`, b)); wrap('bindTexture', ([t, x]) => bound.set(`t${unit}.${t}`, x)); wrap('bindRenderbuffer', ([, x]) => bound.set('r', x));
  wrap('bindVertexArray', () => bound.delete('b34963')); const elements = () => bound.get('b34963');
  wrap('bufferData', function ([t, d]) { const b = t === 34963 ? elements() ?? this.getParameter(this.ELEMENT_ARRAY_BUFFER_BINDING) : bound.get(`b${t}`); if (b) live.buffer.set(b, typeof d === 'number' ? d : d?.byteLength ?? 0); }); wrap('deleteBuffer', ([b]) => live.buffer.delete(b));
  const levels = (w, h, d, n) => { let s = 0; for (let i = 0; i < n; i++) s += Math.max(1, w >> i) * Math.max(1, h >> i) * d; return s; }, tex = (t) => bound.get(`t${unit}.${t >= 0x8515 && t <= 0x851a ? 0x8513 : t}`);
  wrap('texStorage2D', function ([t, n, f, w, h]) { live.texture.set(tex(t), levels(w, h, t === 0x8513 ? 6 : 1, n) * px(this, f)); }); wrap('texStorage3D', function ([t, n, f, w, h, d]) { let s = levels(w, h, d, n); if (t === this.TEXTURE_3D) { s = 0; for (let i = 0; i < n; i++) s += Math.max(1, w >> i) * Math.max(1, h >> i) * Math.max(1, d >> i); } live.texture.set(tex(t), s * px(this, f)); });
  wrap('texImage2D', function (a) { const [t, l, f] = a, [w, h] = a.length > 6 ? [a[3], a[4]] : [a[5]?.width ?? 0, a[5]?.height ?? 0], x = tex(t); live.texture.set(x, (l || (t >= 0x8515 && t <= 0x851a) ? live.texture.get(x) ?? 0 : 0) + w * h * px(this, f)); }); wrap('deleteTexture', ([x]) => live.texture.delete(x));
  wrap('renderbufferStorage', function ([, f, w, h]) { live.target.set(bound.get('r'), w * h * px(this, f)); }); wrap('renderbufferStorageMultisample', function ([, n, f, w, h]) { live.target.set(bound.get('r'), w * h * px(this, f) * Math.max(1, n)); }); wrap('deleteRenderbuffer', ([x]) => live.target.delete(x));
}

/** In the page: one job, one share of it. */
async function job({ cfg, kind, part, parts, places, round, doors, way, late, stair }) {
  const B = window.__bench, g = window.__game; B.LATE.on = late; if (stair) B.SAVE.walls = B.SAVE.memory = false; await B.apply({ ...B.CONFIGS[cfg] }); if (stair && stair !== 'nu') { const [a, pass] = stair.split(':'); B.stair(a, pass ? 'stof' : 'neutraal'); if (pass) B.arrival(pass); } const w = g.world, R = g.renderer, P = g.player; g.running = false;
  const ids = [...w.byId.keys()].filter((k) => k.startsWith('door.')); for (const k of ids) { g.state.open[k] = false; if (!g.state.unlocked.includes('lock.' + k)) g.state.unlocked.push('lock.' + k); }
  const settle = (n) => { for (let i = 0; i < n; i++) g.tick(0.12); }, draw = () => { R.setRenderTarget(null); R.info.reset(); R.render(w.scene, g.camera); return [R.info.render.triangles, R.info.render.calls]; }; g.changed(); settle(12);
  const out = [];
  if (kind === 'binnen' || kind === 'buiten') {
    const V = kind === 'binnen' ? places : round.flatMap(([n, x, z]) => { const y = w.col.supportHeight(x, z, 3, 3); return [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [`${n}${k * 45}`, [x, z, y], [x + Math.sin(k * Math.PI / 4) * 6, y + 1.65, z + Math.cos(k * Math.PI / 4) * 6]]); }); let i = 0;
    for (const [dn, s] of Object.entries(doors)) { for (const d of ids) g.state.open[d] = (s ?? ids).includes(d); g.changed(); settle(12); for (const [n, at, look] of V) { if (i++ % parts !== part) continue; B.goTo(at, look); g.running = false; settle(4); const sprong = draw(); settle(1); draw(); settle(1); const [t, c] = draw(); out.push({ n: `${n} ${dn}`, t, c, sprong: sprong[1], at, look, doors: dn }); } }
  } else if (kind.startsWith('loop')) { // the game's own clock: doors swing, lists grow old, new things come into view while walking
    const garden = kind === 'looptuin', dt = 1 / 30, foot = (x, z) => (garden ? w.col.supportHeight(x, z, P.y, 0.6) : 0.15); let f = 0; if (garden) g.state.open['door.front'] = true; g.state.open['door.entranceHall'] = true; g.changed(); P.setPose({ x: way[0][0], y: garden ? w.col.supportHeight(way[0][0], way[0][1], 3, 3) : 0.15, z: way[0][1], yaw: 0, pitch: 0 }); settle(12); draw(); draw();
    const step = async () => { if (late) await new Promise((r) => setTimeout(r, 12)); g.tick(dt); g.running = false; if (f++ % 4 === 0) { const [t, c] = draw(); out.push({ n: `stap${f}`, t, c, at: [P.x, P.z, P.y], look: [P.yaw, P.pitch] }); } };
    for (const s of way) {
      if (typeof s[0] === 'number') for (let n = 0; n < 400; n++) { const dx = s[0] - P.x, dz = s[1] - P.z, d = Math.hypot(dx, dz); if (d < 0.08) break; const v = Math.min(d, 3.4 * dt), yaw = Math.atan2(dx, dz); let e = yaw - P.yaw; e -= Math.round(e / 2 / Math.PI) * 2 * Math.PI; P.setPose({ x: P.x + dx / d * v, y: foot(P.x + dx / d * v, P.z + dz / d * v), z: P.z + dz / d * v, yaw: P.yaw + Math.max(-0.12, Math.min(0.12, e)), pitch: Math.sin(f / 40) * 0.25 }); await step(); }
      else if (s[0] === 'spin') for (let n = 0; n < 32; n++) { P.setPose({ x: P.x, y: P.y, z: P.z, yaw: P.yaw + 0.21, pitch: 0 }); await step(); }
      else { g.state.open[s[0]] = !!s[1]; g.changed(); for (let n = 0; n < 24; n++) await step(); }
    }
  } else { // what the house costs that no view shows: memory, programs, and who fills the heaviest view (door to the library open)
    for (const d of ids) g.state.open[d] = d === 'door.livLib'; g.changed(); settle(12); for (const [, at, look] of places.slice(0, 8)) { B.goTo(at, look); settle(1); draw(); draw(); }
    const chunks = {}; w.scene.traverse((o) => { if (!o.isMesh) return; const k = o.userData.chunk ?? '(los)', c = (chunks[k] ??= { meshes: 0, near: 0, far: 0, bytes: 0 }), L = o.userData.detail?.levels ?? [o.geometry], n = (x) => (x.index?.count ?? x.attributes.position?.count ?? 0) / 3 * (o.isInstancedMesh ? o.count : 1); c.meshes++; c.near += n(L[0]); c.far += n(L[L.length - 1]); for (const x of L) { for (const a of Object.values(x.attributes)) c.bytes += (a.array ?? a.data?.array)?.byteLength ?? 0; c.bytes += x.index?.array?.byteLength ?? 0; } });
    const fill = (at, look) => { B.goTo(at, look); settle(1); draw(); const by = {}, was = R.renderBufferDirect; R.renderBufferDirect = function (...a) { const t = R.info.render.triangles, c = R.info.render.calls, r = was.apply(this, a), k = a[4]?.userData.chunk ?? (a[4]?.isInstancedMesh || a[4]?.isBatchedMesh ? '(begroeiing)' : '(los)'), b = (by[k] ??= [0, 0]); b[0] += R.info.render.triangles - t; b[1] += R.info.render.calls - c; return r; }; draw(); R.renderBufferDirect = was; return by; };
    const heavy = {}; for (const [n, at, look] of places.slice(0, 8)) heavy[n] = fill(at, look);
    out.push({ n: 'huis', chunks, heavy, gpu: window.__gpu(), programs: R.info.programs.length, textures: R.info.memory.textures, geometries: R.info.memory.geometries });
  }
  return out;
}

const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), t0 = Date.now(), late = !!process.env.LATE;
const list = set.split(',').flatMap((cfg) => what.split(',').flatMap((kind) => Array.from({ length: { binnen: 3, buiten: 4 }[kind] ?? 1 }, (_, part) => ({ cfg, kind, part, parts: { binnen: 3, buiten: 4 }[kind] ?? 1 }))));
const res = {}, wait = [...list].sort((a, z) => (z.kind.startsWith('loop') ? 1 : 0) - (a.kind.startsWith('loop') ? 1 : 0));
await Promise.all(Array.from({ length: PAGES }, async () => { for (let j; (j = wait.shift()); ) {
  const p = await b.newPage({ viewport: { width: 640, height: 360 } }); let bytes = 0; p.on('pageerror', (e) => { console.log('ERR', j.cfg, j.kind, e.message); process.exitCode = 1; }); p.on('response', async (r) => { bytes += Number(r.headers()['content-length'] ?? 0); });
  await p.addInitScript(ledger); await p.goto(`${URL_}?q=${q}&dpr=1`); await p.waitForFunction(() => window.__bench, null, { timeout: 90000 }); await p.evaluate(() => window.__game.start(false));
  const o = await p.evaluate(job, { ...j, places: [...fixed(), ...chance(4)], round: OUTDOORS, doors: DOORS, way: j.kind === 'looptuin' ? WALK_OUT : WALK, late, stair: process.env.STAIR });
  if (j.kind === 'huis') { const c = await p.context().newCDPSession(p); await c.send('HeapProfiler.collectGarbage'); const h = await c.send('Runtime.getHeapUsage'); Object.assign(o[0], { heap: h.usedSize, buffers: h.backingStorageSize, fetched: bytes }); }
  ((res[j.cfg] ??= {})[j.kind] ??= []).push(...o); await p.close(); } })); await b.close();

const top = (a, k) => a.reduce((x, y) => (y[k] > x[k] ? y : x)), k = (v) => `${Math.round(v / 1e3)}k`, mb = (v) => (v / 1048576).toFixed(1);
console.log(`protocol ${PROTOCOL}, stand ${q}${late ? ', kamers uit een bestand' : ''}, ${((Date.now() - t0) / 1000).toFixed(0)} s. Budget ${k(BUDGET.tris)} / ${BUDGET.calls}`);
const index = JSON.parse(readFileSync(new URL('../src/studio/rooms/index.json', import.meta.url))), dir = new URL('../src/studio/rooms/', import.meta.url);
for (const [cfg, r] of Object.entries(res)) { console.log(`\n${cfg}`);
  for (const [kind, a] of Object.entries(r)) if (kind !== 'huis') { const t = top(a, 't'), c = top(a, 'c'), s = a.map((x) => x.t).sort((x, y) => x - y), d = a.map((x) => x.c).sort((x, y) => x - y), over = a.filter((x) => x.t > BUDGET.tris || x.c > BUDGET.calls); console.log(`  ${kind.padEnd(9)} ${String(a.length).padStart(3)} beelden  hoogste ${k(t.t)} (${t.n}) / ${c.c} (${c.n})   helft onder ${k(s[s.length >> 1])} / ${d[d.length >> 1]}   over ${k(BUDGET.tris - t.t)} / ${BUDGET.calls - c.c}   boven budget ${over.length}${over.length ? `: ${over.slice(0, 4).map((x) => `${x.n} ${k(x.t)}/${x.c}`).join(', ')}` : ''}${a[0].sprong !== undefined ? `   eerste beeld na een sprong tot ${Math.max(...a.map((x) => x.sprong))}` : ''}`); }
  const h = r.huis?.[0]; if (h) { r.rooms = Object.fromEntries(Object.entries(index.sets[cfg] ?? {}).map(([c, id]) => [c, statSync(new URL(`${id}.room`, dir)).size])); console.log(`  huis      vormen ${mb(h.gpu.buffer)} MB, texturen ${mb(h.gpu.texture)} MB, beeldbuffers ${mb(h.gpu.target)} MB op de kaart; ${h.programs} shaders, ${h.textures} texturen; werkgeheugen ${mb(h.heap)} + ${mb(h.buffers)} MB; opgehaald ${mb(h.fetched)} MB; kamerbestanden ${Object.entries(r.rooms).map(([c, s]) => `${c} ${(s / 1e6).toFixed(2)} van ${BUDGET.room / 1e6} MB`).join(', ')}`); } }
if (file) writeFileSync(file, JSON.stringify({ protocol: PROTOCOL, quality: q, late, budget: BUDGET, res }));

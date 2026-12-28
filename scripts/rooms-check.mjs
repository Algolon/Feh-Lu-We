// VIS-02J: does the loading of rooms hold up? Walks a real build and watches living room and library come and go.
//   node scripts/rooms-check.mjs <url> [scenario,scenario…]      CHROME=… to choose the browser
//   SIMULATE=leak|textures|heap|gap|hole  makes that mistake on purpose: `cycles` (first three) or `slow` (last two) must then FAIL.
//   ROUNDS=24 makes `cycles` longer (6 measured rounds otherwise).
//   PROVE=1 runs `cycles` and `slow` with each of these mistakes and passes only when every one of them is caught.
// url: …/?autotest=1&rooms=later (game, /game/) or the review build …/?v=LD&rooms=later. Software rendering: times compare, they do not predict a phone.
import { chromium } from 'playwright-core';
const url = process.argv[2], PROVE = !!process.env.PROVE, only = process.argv[3]?.split(','), review = /[?&]v=/.test(url), later = /rooms=later/.test(url), res = [];
const ok = (n, pass, info = '') => { res.push(pass); console.log(pass ? 'PASS ' : 'FAIL ', n, typeof info === 'string' ? info : JSON.stringify(info)); };
const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
let mistake = process.env.SIMULATE ?? '';
const HALL = [90, 88, 1.5], open = { 'door.front': true, 'door.entranceHall': true, 'door.livLib': false };
async function start(pose, { net, block, view = [480, 240] } = {}) {
  const c = await b.newContext({ viewport: { width: view[0], height: view[1] } }), p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.errs = errs; p.block = block ?? 0; p.asked = 0;
  await p.route(/\.room(\?|$)/, (r) => { p.asked++; return p.block-- > 0 ? r.abort() : r.continue(); });
  const save = { version: 4, scene: 'estate', inventory: ['torch'], unlocked: ['lock.door.front'], open, flags: { leftHome: true }, player: { estate: { x: pose[0], y: pose[3] ?? 0.15, z: pose[1], yaw: pose[2], pitch: 0 } } };
  // What really lives on the GPU: three.js counts shapes, not the buffers behind them, so a shape that is emptied but not freed would go unseen.
  await p.addInitScript(() => { const P = WebGL2RenderingContext.prototype, live = new Map(), at = new Map(), G = (window.GPU = { get buffers() { return live.size; }, get MB() { let n = 0; for (const v of live.values()) n += v; return n / 1e6; } }), wrap = (k, f) => { const was = P[k]; P[k] = function (...a) { const r = was.apply(this, a); f(r, a); return r; }; }; void G;
    wrap('createBuffer', (b) => live.set(b, 0)); wrap('deleteBuffer', (_, [b]) => live.delete(b)); wrap('bindBuffer', (_, [t, b]) => at.set(t, b)); wrap('bufferData', (_, [t, d]) => { const b = at.get(t); if (b && live.has(b)) live.set(b, typeof d === 'number' ? d : d?.byteLength ?? 0); }); });
  await p.addInitScript(([s, pose]) => { try { for (const k of ['fehluwe', 'fehluwe.family']) { localStorage.setItem(`${k}.settings`, JSON.stringify({ quality: 'low', muted: true })); localStorage.setItem(`${k}.save`, JSON.stringify(s)); } } catch { /* none */ } if (!window.name) window.name = JSON.stringify({ quality: 'low', pose }); }, [save, save.player.estate]);
  await p.goto(url); await p.waitForFunction((r) => (r ? window.__bench : document.querySelector('[data-cont]')), review);
  if (net) { const d = await c.newCDPSession(p); await d.send('Network.enable'); await d.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: net * 125, uploadThroughput: net * 125 }); }
  const ms = await p.evaluate(async (review) => { const t = performance.now(); (review ? document.querySelector('#start .btn') : document.querySelector('[data-cont]')).click(); while (!(window.__game?.world?.id === 'estate' && __game.running && __game.renderer.info.render.frame > 1)) await new Promise(requestAnimationFrame); return performance.now() - t; }, review);
  await p.evaluate(([open, mistake]) => {
    const G = __game, gl = G.renderer.getContext(), px = new Uint8Array(4); G.running = false; Object.assign(G.state.open, open); G.world.syncAll();
    const T = window.T = { R: () => G.world.scene.userData.roomFiles, frames: [], pop: 0, holes: 0, hole: null, stood: 0, mistake, state: () => (T.R()?.rooms ?? []).map((r) => r.state).join(), frame(dt) { const t = performance.now(); G.tick(dt); T.spoil(); const gap = T.missing(); if (gap) { T.holes++; T.hole ??= gap; } G.mushroomVision.render(G.renderer, G.world.scene, G.camera, G.time, true, false, G.settings.quality === 'high'); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const ms = performance.now() - t; T.frames.push(ms); const s = (T.R()?.rooms ?? []).some((r) => r.seen && r.state !== 'here'); if (s) T.pop++; return s; },
      /** Is something of a room that can be seen not there in this picture? A room that has come must have every triangle of the file; before that the sketch or the blocks must stand there. */
      missing() {
        const shown = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return !!(o.layers.mask & G.camera.layers.mask); };
        for (const r of T.R()?.rooms ?? []) {
          if (!r.seen) continue; const n = r.src.info.chunk;
          if (r.state !== 'here') { T.stood++; const k = r.sketch, ok = (r.sketched === 'yes' && shown(k) && k.geometry.index?.count === r.src.info.lite.i) || (shown(r.blocks) && r.blocks.count > 0); if (!ok) return `${n}: nothing stands in (${r.state})`; }
          else for (let i = 0; i < r.meshes.length; i++) { const m = r.meshes[i], L = m.userData.levels, k = L.indexOf(m.geometry), g = m.geometry; if (m.visible && (k < 0 || g.index?.count !== r.src.info.meshes[i].levels[k].i || !g.attributes.position?.count)) return `${n}: shape ${i} level ${k} is empty`; }
        } return null;
      },
      /** The mistakes for SIMULATE, made after the game's own work and before the picture. */
      spoil() {
        const R = T.R(); if (!R) return; const seen = R.rooms.filter((r) => r.seen);
        if (T.mistake === 'gap') for (const r of seen) if (r.state !== 'here' && ++T.spoiled <= 3) { r.blocks.count = 0; r.sketch?.layers.set(9); }
        if (T.mistake === 'hole') for (const r of seen) if (r.state === 'here' && ++T.spoiled <= 2) { const m = r.meshes.find((q) => q.visible && q.geometry.index); if (m) { const g = m.geometry, x = g.index; g.setIndex(null); setTimeout(() => g.setIndex(x)); } }
      }, spoiled: 0,
      /** Every mesh once in a picture, every level of detail too, without drawing a triangle of it: all that is made on first use is made now. */
      useAll() {
        const L = [], own = new Set((T.R()?.rooms ?? []).flatMap((r) => r.meshes)), sc = G.world.scene; let most = 1; sc.traverse((o) => { if (!own.has(o) && (o.isMesh || o.isPoints || o.isLine || o.isSprite)) { const g = [...new Set([o.geometry, ...(o.userData.levels ?? []), ...(o.userData.detail?.levels ?? [])])].filter((x) => x?.isBufferGeometry); L.push([o, o.geometry, g, o.frustumCulled]); most = Math.max(most, g.length); } });
        const shown = []; sc.traverse((o) => shown.push([o, o.visible, o.layers.mask])); for (let k = 0; k < most; k++) { const R = []; for (const [o] of shown) { if (own.has(o)) continue; o.visible = true; } for (const [o, , g] of L) { o.geometry = g[Math.min(k, g.length - 1)]; o.frustumCulled = false; if (!o.isBatchedMesh) { R.push([o.geometry, { ...o.geometry.drawRange }]); o.geometry.setDrawRange(0, 0); } } G.renderer.render(sc, G.camera); for (const [g, d] of R.reverse()) g.setDrawRange(d.start, d.count); }
        for (const [o, g, , f] of L) { o.geometry = g; o.frustumCulled = f; } for (const [o, v] of shown) o.visible = v;
      },
      door(id, on) { G.state.open[id] = on; G.world.syncAll(); },
      /** Walk through points at v m/s, looking ahead; real time, so a slow line stays slow. */
      async walk(pts, v, each) { let p = pts[0]; for (const q of pts.slice(1)) { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), yaw = Math.atan2(q[0] - p[0], q[1] - p[1]); let d = 0, last = performance.now(); while (d < L) { const now = performance.now(), dt = Math.min(0.1, Math.max(1 / 60, (now - last) / 1000)); last = now; d = Math.min(L, d + v * dt); const k = d / L; G.player.setPose({ x: p[0] + (q[0] - p[0]) * k, y: G.player.y, z: p[1] + (q[1] - p[1]) * k, yaw, pitch: 0 }); G.player.y = G.world.col.supportHeight(G.player.x, G.player.z, G.player.y, 0.42); T.frame(dt); each?.(d); await new Promise((f) => setTimeout(f)); } p = q; } },
      async until(f, s = 20) { const t = performance.now(); while (!f() && performance.now() - t < s * 1000) { T.frame(1 / 30); await new Promise((f) => setTimeout(f, 15)); } return f(); }, here: () => T.state().split(',').every((s) => s === 'here'),
      sum() { const f = T.frames.splice(0).sort((a, b) => a - b), q = (k) => +(f[Math.min(f.length - 1, Math.floor(f.length * k))] ?? 0).toFixed(0), pop = T.pop, holes = T.holes, hole = T.hole, stood = T.stood; T.pop = T.holes = T.stood = 0; T.hole = null; return { frames: f.length, stood, holes, ...(hole ? { hole } : {}), p50: q(0.5), p95: q(0.95), p99: q(0.99), worst: q(1), popIn: pop }; } };
  }, [open, mistake]);
  p.ms = Math.round(ms); return p;
}
const S = {
  /** From far away: nothing is asked for; on the way to the door the rooms come; walking in shows no gap. */
  async approach() {
    const p = await start([90, 20, 0, 0]); const far = await p.evaluate(() => T.state()), asked = p.asked;
    const r = await p.evaluate(async () => { T.frames.length = 0; const at = {}; await T.walk([[90, 20], [90, 72], [90, 88]], 5, () => { const k = T.state(); at[k] ??= +__game.player.z.toFixed(0); }); const way = T.sum(); await T.walk([[90, 88], [84, 88.5], [79, 88.5], [79, 92]], 3); const into = T.sum(); T.door('door.livLib', true); await T.walk([[79, 92], [79, 97], [79, 100]], 3); return { at, way, into, library: T.sum() }; });
    if (later) ok('approach: nothing loaded far away, both rooms there before the door', far === 'away,away' && asked === 0 && r.into.popIn === 0 && r.library.popIn === 0, { startMs: p.ms, ...r }); else console.log('BASE  approach', JSON.stringify({ startMs: p.ms, ...r })); return p;
  },
  /** Doors, turning on the spot, quick changes of direction round the edge where rooms are loaded and freed. */
  async turns() {
    const p = await start(HALL); const r = await p.evaluate(async () => { await T.until(T.here); T.sum(); for (let i = 0; i < 6; i++) { T.door('door.livLib', i % 2 === 0); await T.walk([[82, 88.5], [79, 91.5], [82, 88.5]], 6); } const doors = T.sum(), n = T.R().log.length; for (let i = 0; i < 3; i++) await T.walk([[90, 70], [90, 48], [90, 70]], 9); return { doors, edge: T.sum(), reloads: T.R().log.slice(n).filter((l) => l.what === 'fetch').length, state: T.state() }; });
    ok('turns: doors and rapid changes of direction leave no gap and cause no reloading', r.doors.popIn === 0 && r.edge.popIn === 0 && r.reloads === 0, r); return p;
  },
  /** Through the windows from the garden, close by and running past. */
  async windows() {
    const p = await start([68, 70, 0, 0]); const r = await p.evaluate(async () => { await T.until(T.here); T.sum(); await T.walk([[68, 70], [69, 88], [69, 104], [76, 108]], 6); return { ...T.sum(), state: T.state() }; }); ok('windows: the rooms are there when you look in', r.popIn === 0, r); return p;
  },
  /** A saved game inside such a room: no first frame without furniture, colliders as always. */
  async save() {
    for (const [n, pose] of [['living room', [79, 91.2, 2]], ['library', [80, 99, 0]]]) { const p = await start(pose); const r = await p.evaluate(() => { const first = T.frame(1 / 60); return { seenMissing: first, state: T.state(), pose: [__game.player.x, __game.player.z].map((v) => +v.toFixed(1)) }; }); ok(`save: starting in the ${n}`, !r.seenMissing && Math.hypot(r.pose[0] - pose[0], r.pose[1] - pose[1]) < 0.3, { startMs: p.ms, ...r }); errors(p, 'save'); await p.context().close(); }
  },
  /**
   * Away and back, again and again: what is freed stays freed. Some things reach the GPU once, the first time they are in view (the
   * conservatory, a level of detail); that is not a leak, but it can come at any moment. So first everything that is in the scene is used
   * once (T.useAll), the WARM rounds let the rooms themselves settle, and in the ROUNDS after that every count, away and here, must be the
   * same as in the first of them: shapes, textures and programs as three.js counts them, buffers and their bytes as the GPU got them. The JS
   * heap may differ less than 8 MB, as before. `first` names whatever was still drawn for the first time in those rounds.
   */
  async cycles() {
    const WARM = 2, ROUNDS = Number(process.env.ROUNDS ?? 6), p = await start(HALL, { view: [240, 120] }); const r = await p.evaluate(async (N) => { const G = __game, out = []; T.R().limits.linger = 0.5; const m = () => { gc(); const i = G.renderer.info; return { geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs.length, buffers: GPU.buffers, bufferMB: +GPU.MB.toFixed(2), heapMB: Math.round(performance.memory.usedJSHeapSize / 1e6), roomMB: +(T.R().bytes / 1e6).toFixed(1) }; };
      const R = G.renderer, draw = R.renderBufferDirect, had = new WeakSet(), fresh = []; R.renderBufferDirect = function (c, s, g, m, o, q) { if (!had.has(g)) { had.add(g); fresh.push(`${o.userData.chunk ?? o.parent?.name ?? ''}/${o.name || m.name || m.type}`); } return draw.call(this, c, s, g, m, o, q); };
      const kept = [], spoil = () => { const r = T.R().rooms[0], g = r.meshes[0].userData.levels[0]; if (T.mistake === 'leak') { const was = g.dispose; g.dispose = () => { g.dispose = was; }; } if (T.mistake === 'heap') kept.push(new Float64Array(250000).fill(1)); if (T.mistake === 'textures') { const t = G.world.scene.getObjectByProperty('isMesh', true), M = Object.values(T.R().rooms.flatMap((q) => q.meshes).find((q) => q.material.map)?.material ?? {}).find((v) => v?.isTexture), c = M.clone(); c.source = Object.assign(Object.create(Object.getPrototypeOf(M.source)), M.source); c.needsUpdate = true; G.renderer.initTexture(c); kept.push(c); void t; } };
      const go = async (x, z) => { G.player.setPose({ x, y: 0.15, z, yaw: 1.5, pitch: 0 }); G.player.y = G.world.col.supportHeight(x, z, 0.15, 0.42); }; await T.until(T.here); T.frame(1 / 30); const before = m(); T.useAll(); fresh.length = 0; const after = m(); for (let i = 0; i < N; i++) { spoil(); await go(90, 20); if (!(await T.until(() => T.state() === 'away,away', 30))) return { stuck: T.state() }; const away = m(); await go(82, 88.5); if (!(await T.until(T.here))) return { stuck: T.state() }; for (let k = 0; k < 24; k++) { G.player.setPose({ x: 82, y: G.player.y, z: 88.5, yaw: 1.5 + k * Math.PI / 12, pitch: 0 }); T.frame(1 / 30); } /* once round: what nobody looks at does not reach the GPU */ out.push({ away, here: m(), fresh: fresh.splice(0) }); } return { rounds: out, before, after, ...T.sum() }; }, WARM + ROUNDS);
    const all = r.rounds ?? [], from = all[WARM], keys = ['geometries', 'textures', 'programs', 'buffers', 'bufferMB'], diff = (a, b) => Object.fromEntries(keys.flatMap((k) => ['away', 'here'].filter((w) => a[w][k] !== b[w][k]).map((w) => [`${w}.${k}`, +(b[w][k] - a[w][k]).toFixed(2)])));
    const grown = all.slice(WARM + 1).map((x, i) => [WARM + 2 + i, diff(from, x)]).filter(([, d]) => Object.keys(d).length), heap = from ? Math.max(...['away', 'here'].map((w) => all.at(-1)[w].heapMB - from[w].heapMB)) : NaN;
    ok(`cycles: ${WARM} rounds to settle, then ${ROUNDS} rounds away and back without growth`, all.length === WARM + ROUNDS && !grown.length && heap < 8 && r.holes === 0, { stuck: r.stuck, onceOnly: r.after && Object.fromEntries(keys.map((k) => [k, +(r.after[k] - r.before[k]).toFixed(2)])), settling: from && diff(all[0], from), grown, first: Object.fromEntries(all.map((x, i) => [i + 1, [...new Set(x.fresh)].slice(0, 8).join(' ')]).filter(([i, t]) => i > WARM && t)), heapMB: heap, holes: r.holes, away: from?.away, here: from?.here }); return p;
  },
  /** 1.6 Mbit/s: the sketch or blocks stand in, in every picture, until the room is there with every triangle; the game goes on. */
  async slow() {
    const p = await start([90, 40, 0, 0], { net: 1600 }); const r = await p.evaluate(async () => { T.frames.length = 0; const t = performance.now(); await T.walk([[90, 40], [90, 72], [90, 88], [80, 88.5]], 5); const walk = T.sum(), at = T.state(); await T.until(T.here, 40); for (let i = 0; i < 10; i++) T.frame(1 / 30); const wait = T.sum(); return { walk, at, sketches: T.R().log.filter((l) => l.what === 'sketch').length, wait, seconds: +((performance.now() - t) / 1000).toFixed(1), state: T.state() }; });
    ok('slow line: something stands there in every picture, then the whole room, no stop', r.state === 'here,here' && r.walk.stood === r.walk.popIn && r.walk.holes + r.wait.holes === 0, r); return p;
  },
  /** The first four requests fail. In the review build review/boot.js asks three times before the game hears of it (VIS-05G): four broken requests are then one report and one retry inside. */
  async fail() {
    const p = await start([90, 20, 0, 0]); p.block = 4; const r = await p.evaluate(async () => { T.sum(); await T.walk([[90, 40], [90, 88], [82, 88.5]], 8); const at = T.state(); await T.until(T.here, 25); const L = T.R().log; return { at, state: T.state(), failed: L.filter((l) => l.what.startsWith('failed')).length, ...T.sum() }; }); ok('failed requests: tried again, room complete', r.state === 'here,here' && p.block < 0 && r.failed === (review ? 1 : 4), { ...r, broken: 4 - Math.max(0, p.block + 1), asked: p.asked }); return p;
  },
  /** A file that never comes: playable, no hanging start. */
  async gone() {
    const p = await start([79, 91.2, 2], { block: 1e9 }); const r = await p.evaluate(async () => { const s = T.frame(1 / 30); await T.walk([[79, 91.2], [79, 88.5], [84, 88.5]], 3); const R0 = T.R().rooms[0]; return { standIn: R0.standIn, blocks: R0.blocks.count, s, pose: +__game.player.x.toFixed(1), y: __game.player.y, ...T.sum() }; }); ok('file missing: the game starts and plays on with the sketch or blocks', (r.standIn === 'sketch' || (r.standIn === 'blocks' && r.blocks > 0)) && r.pose === 84 && r.popIn === r.frames, { startMs: p.ms, ...r }); return p;
  },
};
const errors = (p, n) => p.errs.length && ok(`${n}: page errors`, false, p.errs);
const run = async (n) => { try { const p = await S[n](); if (p) { errors(p, n); await p.context().close(); } } catch (e) { ok(n, false, String(e.message).slice(0, 300)); } };
if (PROVE) for (const [n, m] of [['cycles', 'leak'], ['cycles', 'textures'], ['cycles', 'heap'], ['slow', 'gap'], ['slow', 'hole']].filter(([n, m]) => !only || only.includes(n) || only.includes(m))) { // the mistake must be found, and for its own reason
  mistake = m; const from = res.length; await run(n); const caught = res.splice(from).includes(false); mistake = ''; ok(`PROOF ${n} catches a simulated ${m}`, caught); }
else for (const n of Object.keys(S)) if (only ? only.includes(n) : later) await run(n);
await b.close(); console.log(`${res.filter(Boolean).length}/${res.length} checks passed`); process.exit(res.every(Boolean) ? 0 : 1);

// VIS-03G: does src/world/occlusion.ts leave out only what cannot be seen? The same picture is drawn with and without it, at many
// places, in many directions and with every set of open doors, and compared point by point; and the two are counted.
// node scripts/occlusion-check.mjs [config=LEP] [low|high] [part/parts] ; REVIEW_URL.  GRID=4: four chance places in each of 19 rooms too.
// WALK=1: instead a walk of a minute through hall, living room, library and back, doors swinging, turning fast, every fourth picture; LATE=1: rooms from a file. OUTSIDE=1: 13 places round the house, eight directions. Exit 1 when a picture differs.
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright-core');
const [cfg = 'LEP', quality = 'low', share = '1/1'] = process.argv.slice(2), [part, parts] = share.split('/').map(Number), OUT = process.env.OUT ?? '';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 622, height: 360 } }); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(`${process.env.REVIEW_URL ?? 'http://localhost:4300/'}?q=${quality}`); await p.getByRole('button', { name: 'Eerst rondlopen' }).click(); await p.waitForSelector('.rv-tab', { timeout: 110000 });
const { out: r, note } = await p.evaluate(async ([c, part, parts, grid, quality, names, walk, late, outside]) => {
  __bench.LATE.on = late; await __bench.apply({ ...__bench.CONFIGS[c] }); const g = __game, w = g.world, R = g.renderer, O = __bench.OCCLUSION, gl = R.getContext(), H = 0.15; g.running = false; __bench.FIRST.on = false; O.split = 1e3;
  const ids = [...w.byId.keys()].filter((k) => k.startsWith('door.')); for (const k of ids) { g.state.open[k] = false; if (!g.state.unlocked.includes('lock.' + k)) g.state.unlocked.push('lock.' + k); }
  const settle = (n = 12) => { for (let i = 0; i < n; i++) g.tick(0.12); }; g.changed(); settle();
  const picture = () => { R.setRenderTarget(null); R.info.reset(); R.render(w.scene, g.camera); const W = gl.drawingBufferWidth, h = gl.drawingBufferHeight, a = new Uint8Array(W * h * 4); gl.readPixels(0, 0, W, h, gl.RGBA, gl.UNSIGNED_BYTE, a); return { a, t: R.info.render.triangles, c: R.info.render.calls }; };
  // A hairline crack between two pieces of wall lets a lone point of what is behind it shine through; without that thing the point has the
  // colour of the wall round it. Such points are counted apart: the point lies between its neighbours left and right, and above and below.
  const crack = (a, k, W, h) => { const x = (k / 4) % W, y = Math.floor(k / 4 / W), at = (dx, dy, c) => a[(Math.min(h - 1, Math.max(0, y + dy)) * W + Math.min(W - 1, Math.max(0, x + dx))) * 4 + c]; for (const [dx, dy] of [[1, 0], [0, 1]]) for (let c = 0; c < 3; c++) { const p = at(-dx, -dy, c), q = at(dx, dy, c), v = a[k + c]; if (v < Math.min(p, q) - 12 || v > Math.max(p, q) + 12) return false; } return true; };
  const ray = new __bench.THREE.Raycaster(), solid = (x, y, gone, runs) => {
    const W = gl.drawingBufferWidth, h = gl.drawingBufferHeight, out = new Set(gone), all = []; w.scene.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || !o.geometry.attributes.position?.array) return; if (!out.has(o)) for (let q = o; q; q = q.parent) if (!q.visible) return; if (o.material.transparent) return; all.push(o); });
    for (const [dx, dy] of [[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]) {
      ray.setFromCamera({ x: (x + dx) / W * 2 - 1, y: (y + dy) / h * 2 - 1 }, g.camera); let kept = Infinity, left = Infinity;
      for (const m of all) { const { start, count } = m.geometry.drawRange; m.geometry.setDrawRange(0, Infinity); for (const q of ray.intersectObject(m, false)) { const run = runs.get(m), i = q.faceIndex * 3; if (out.has(m) && !(run && i >= run[0] && i < run[1])) left = Math.min(left, q.distance); else kept = Math.min(kept, q.distance); } m.geometry.setDrawRange(start, count); }
      if (left < kept) return false;
    }
    return true;
  };
  const V = []; const fixed = { overzicht: [[84.2, 81.2, H], [76, 1.2, 93]], zuidwest: [[73.3, 81.4, H], [80, 1.25, 94]], haard: [[78.2, 88.9, H], [79, 1.3, 95]], boog: [[84.0, 88.5, H], [77, 1.3, 94]], bibliotheek: [[79.0, 97.5, H], [79, 1.3, 86]], bibliotheekdiep: [[82, 101, H], [78.6, 1.3, 90]], hal: [[88.5, 88.6, H], [78, 1.2, 88]], halnoord: [[89.5, 91, H], [83, 1.2, 87.5]] };
  for (const [n, [at, look]] of Object.entries(fixed)) V.push([n, at, look]);
  if (grid) { // rooms on both floors, 6 directions each, at places that are free to stand
    const rooms = [['living', 72.9, 84.5, 80.9, 93.5, H], ['library', 72.9, 84.5, 94.5, 109, H], ['hall', 85.5, 94.5, 84.5, 97.5, H], ['foyer', 87, 93, 77.5, 83.5, H], ['lobby', 85.5, 91.5, 98.5, 103.5, H], ['billiard', 85.5, 94.5, 105.2, 109, H], ['dining', 95.6, 107, 81, 91.5, H], ['kitchen', 95.6, 107, 92.6, 109, H], ['corridor', 108.5, 115, 101.5, 103.5, H], ['workshop', 108.5, 115, 93, 100.5, H], ['gallery', 85.5, 94.5, 77.5, 83.5, 3.35], ['walkway', 85.4, 86.4, 84.5, 95, 3.35], ['landing', 85.5, 94.5, 96, 103.5, 3.35], ['reis', 73, 84.5, 81, 86, 3.35], ['sterren', 73, 84.5, 87.4, 93.4, 3.35], ['libGallery', 83.6, 84.6, 95, 107, 3.35], ['ucorr', 95.6, 107, 96.4, 98.2, 3.35], ['study', 95.6, 100.8, 81, 95.4, 3.35], ['attic', 81, 94, 93, 103, 6.55]];
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const n = grid;
    for (const [k, x0, x1, z0, z1, y] of rooms) for (let i = 0; i < n; i++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0), a = rnd() * Math.PI * 2, e = (rnd() - 0.6) * 1.6; V.push([k + i, [+x.toFixed(2), +z.toFixed(2), y], [x + Math.sin(a) * 6, y + 1.65 + e * 2, z + Math.cos(a) * 6]]); }
  }
  if (outside) { V.length = 0; // round the house, eight directions each
    for (const [n, x, z] of [['voorplein', 90, 62], ['oprit', 90, 30], ['west', 60, 88], ['zuidwest', 64, 72], ['noordwest', 62, 112], ['noord', 90, 125], ['noordoost', 118, 120], ['oost', 130, 95], ['zuidoost', 118, 70], ['tuin', 50, 60], ['serre', 122, 88], ['achterdeur', 84, 113], ['gevel', 80, 78]]) { const y = w.col.supportHeight(x, z, 3, 3); for (let k = 0; k < 8; k++) V.push([n + k * 45, [x, z, y], [x + Math.sin(k * Math.PI / 4) * 6, y + 1.65, z + Math.cos(k * Math.PI / 4) * 6]]); } }
  if (walk) { V.length = 0; }
  const judge = (n, dn, at, look, fresh = true) => {
      O.on = true; if (fresh) w.scene.userData.occlusion.look(); if (quality === 'high') picture(); const q = picture(), st = w.scene.userData.occlusion, ms = st.ms, trees = st.trees; O.on = false; const f = picture(); O.on = true; let bad = 0, worst = 0, cracks = 0, proven = 0; const pts = [], odd = [], thin = [], gone = [...st.gone], runs = new Map(st.runs); const box = [1e9, 1e9, -1, -1], W = gl.drawingBufferWidth;
      for (let k = 0; k < q.a.length; k += 4) { const e = Math.max(Math.abs(q.a[k] - f.a[k]), Math.abs(q.a[k + 1] - f.a[k + 1]), Math.abs(q.a[k + 2] - f.a[k + 2])); if (e && crack(q.a, k, gl.drawingBufferWidth, gl.drawingBufferHeight)) { cracks++; thin.push([(k / 4) % W, Math.floor(k / 4 / W)]); } else if (e) { bad++; odd.push([(k / 4) % W, Math.floor(k / 4 / W)]); if (pts.length < 6) pts.push([(k / 4) % W, Math.floor(k / 4 / W)]); worst = Math.max(worst, e); const x = (k / 4) % W, y = Math.floor(k / 4 / W); box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); } }
      // a crack more than one point long: measured with five lines of sight through such points (all of the odd ones up to eight, a sample of a long row). All must meet something that was
      // drawn before they meet what was left out; one that does not is a real miss.
      if ((bad || cracks > 40) && bad + cracks <= 120) { const step = Math.ceil(thin.length / 8), all = [...odd.slice(0, 8), ...odd.slice(8).filter((_, i) => i % 5 === 0), ...thin.filter((_, i) => i % step === 0)]; if (all.every(([x, y]) => solid(x, y, gone, runs))) { proven = 1; cracks += bad; bad = 0; } }
      let who = []; if (cracks > 40 && !proven) bad += cracks;
      if (bad) { // which shape was missed: put them back one by one
        const differs = (z) => { let m = 0; for (let k = 0; k < z.a.length; k += 4) if (z.a[k] !== f.a[k] || z.a[k + 1] !== f.a[k + 1] || z.a[k + 2] !== f.a[k + 2]) m++; return m; }, all = [...st.gone, ...(w.scene.userData.crowds ?? []).flatMap((c) => c.items.filter((t) => t.vis && st.picture.hides(t.box, 0.35)))]; picture();
const label = (o) => (o.isMesh ? `${o.userData.chunk ?? o.parent?.name ?? ''}/${o.name || o.material.name || o.material.type}` : `boom ${o.key} ${o.p.x.toFixed(1)},${(-o.p.z).toFixed(1)}`);
        const find = (set) => { if (who.length > 4) return; O.keep = new Set(set); const m = differs(picture()); if (m >= bad) return; if (set.length === 1) { who.push([label(set[0]), bad - m]); return; } const h = set.length >> 1; find(set.slice(0, h)); find(set.slice(h)); }; find(all); O.keep = new Set();
      }
      // the point itself, with and without, between its neighbours: a single odd point is a hairline crack in the wall that no longer shines through
      const round = pts.map(([x, y]) => { const at = (a, dx, dy) => { const X = Math.min(W - 1, Math.max(0, x + dx)), k = ((y + dy) * W + X) * 4; return [a[k], a[k + 1], a[k + 2]].join('.'); }; return { at: [x, y], with: at(q.a, 0, 0), without: at(f.a, 0, 0), left: at(f.a, -1, 0), right: at(f.a, 1, 0), up: at(f.a, 0, 1), down: at(f.a, 0, -1) }; });
      out.push({ n, dn, who, round, cracks, room: w.hereRoom, at, look, with: [q.t, q.c], without: [f.t, f.c], bad, worst, box: bad ? box : null, ms, trees });
  };
  const D = [['dicht', []], ['bieb', ['door.livLib']], ['alle', ids]], out = []; let i = 0;
  for (const [dn, set] of D) {
    for (const d of ids) g.state.open[d] = set.includes(d); g.changed(); settle();
    for (const [n, at, look] of V) {
      if (i++ % parts !== part - 1 || (names && !names.split(',').includes(n + ' ' + dn))) continue; __bench.goTo(at, look); g.running = false; settle(6);
      judge(n, dn, at, look);
    }
  }
  if (walk) { // the game's own clock: doors swing, the room graph looks round every 0.12 s, the lists of this test grow old
    O.split = 1; const P = g.player, path = [[90, 82.6], [90, 85.4], [87.6, 88.4], [82.6, 88], [79, 91], ['door.livLib', 1], [79, 96.5], [82, 101], ['door.library', 1], [87, 101], ['door.livLib', 0], [88.5, 96], [90, 90], ['spin'], [87, 88.4], [82, 88.2], ['spin'], [79.2, 91], ['door.livLib', 1], ['spin'], [79, 98]], dt = 1 / 30;
    // OUTSIDE=1 with it: from the forecourt to the door, in and out again, along the west front and round the back
    if (outside) path.splice(0, path.length, [90, 62], [90, 74], ['spin'], [90, 82.6], [90, 85.4], [87.6, 88.4], ['spin'], [90, 85.4], ['door.entranceHall', 0], ['door.entranceHall', 1], [90, 74], [80, 74], [66, 74], [63, 92], ['spin'], [63, 114], [84, 114], ['spin'], [100, 118]);
    const foot = (x, z) => (outside ? w.col.supportHeight(x, z, P.y, 0.6) : H); P.setPose({ x: 90, y: outside ? w.col.supportHeight(90, 62, 3, 3) : H, z: outside ? 62 : 82.6, yaw: 0, pitch: 0 }); if (outside) g.state.open['door.front'] = true; g.state.open['door.entranceHall'] = true; g.changed(); let f = 0; const step = async () => { if (late) await new Promise((q) => setTimeout(q, 12)); const t = Math.floor(f / 4); g.tick(dt); g.running = false; if (f++ % 4 === 0 && t % parts === part - 1) judge(`stap${f}`, '', [P.x, P.z, P.y], [P.yaw, 0, 0], false); };
    for (const s of path) {
      if (typeof s[0] === 'number') for (let n = 0; n < 400; n++) { const dx = s[0] - P.x, dz = s[1] - P.z, d = Math.hypot(dx, dz); if (d < 0.08) break; const v = Math.min(d, 3.4 * dt), yaw = Math.atan2(dx, dz); let e = yaw - P.yaw; e -= Math.round(e / 2 / Math.PI) * 2 * Math.PI; P.setPose({ x: P.x + dx / d * v, y: foot(P.x + dx / d * v, P.z + dz / d * v), z: P.z + dz / d * v, yaw: P.yaw + Math.max(-0.12, Math.min(0.12, e)), pitch: Math.sin(f / 40) * 0.25 }); await step(); }
      else if (s[0] === 'spin') for (let n = 0; n < 32; n++) { P.setPose({ x: P.x, y: P.y, z: P.z, yaw: P.yaw + 0.21, pitch: 0 }); await step(); }
      else { g.state.open[s[0]] = !!s[1]; g.changed(); for (let n = 0; n < 24; n++) await step(); }
    }
  }
  const { shapes, indexMB, prepared, last } = w.scene.userData.occlusion; return { out, note: `${shapes} grote vormen op volgorde, index ${indexMB.toFixed(1)} MB, ${prepared.toFixed(0)} ms bij de start; langste uit een bestand ${last.toFixed(1)} ms` };
}, [cfg, part, parts, Number(process.env.GRID ?? 0), quality, process.env.ONLY ?? '', !!process.env.WALK, !!process.env.LATE, !!process.env.OUTSIDE]);
const k = (v) => `${Math.round(v / 1e3)}k`; let wrong = 0;
for (const o of r) { if (o.bad) wrong++; if (o.bad || !process.env.GRID) console.log(`${(o.n + ' ' + o.dn).padEnd(24)} zonder ${k(o.without[0])}/${o.without[1]}  met ${k(o.with[0])}/${o.with[1]}  bomen weg ${o.trees}  ${o.ms.toFixed(2)} ms${o.bad ? `  VERSCHIL ${o.bad} punten, grootste ${o.worst}, vak ${o.box} door ${JSON.stringify(o.who)} ${JSON.stringify(o.round)} op ${o.at} naar ${o.look.map((v) => +v.toFixed(1))}` : ''}`); }
const top = (f) => Math.max(...r.map(f)); console.log(`${cfg} ${quality} deel ${share}: ${r.length} beelden, ${wrong} met verschil, ${r.filter((o) => o.cracks).length} met samen ${r.reduce((a, o) => a + o.cracks, 0)} dichte kierpunten; hoogste zonder ${k(top((o) => o.without[0]))}/${top((o) => o.without[1])}, met ${k(top((o) => o.with[0]))}/${top((o) => o.with[1])}; boven budget met: ${r.filter((o) => o.with[0] > 750e3 || o.with[1] > 150).length}`);
console.log(note); if (OUT) writeFileSync(OUT, JSON.stringify(r)); await b.close(); process.exit(wrong ? 1 : 0);

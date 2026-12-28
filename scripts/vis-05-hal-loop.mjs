// VIS-05B: walks the definitive hall in the real house with the player's own update() and the colliders that stand there (review build; REVIEW_URL, default :4180)
//   node scripts/vis-05-hal-loop.mjs paden|save|routes|plekken [k/n] [CONFIG]       run the four side by side; plekken can be split further
import { chromium } from 'playwright-core';
const [part = 'paden', slice = '0/1', cfg = 'HD'] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 480, height: 270 } });
let bad = 0; const err = (t) => { if (bad++ < 3) console.log('ERR', t.slice(0, 400)); }; p.on('pageerror', (e) => err(e.message)); p.on('console', (m) => m.type() === 'error' && err(m.text()));
await p.goto(`${process.env.REVIEW_URL ?? 'http://localhost:4180/'}?q=low&aa=0&dpr=1`); await p.waitForFunction(() => window.__bench, null, { timeout: 60000 }); await p.evaluate(() => __game.start(false)); await p.evaluate((c) => __bench.apply(__bench.CONFIGS[c]), cfg);
const r = await p.evaluate(async ([part, [k, of]]) => {
  const g = __game, P = g.player, col = g.world.col, log = [], F = 0.15, UP = 3.35, say = (n, ok, ...x) => log.push([n, ok, ...x]), T = __bench.THREE;
  const doors = (on) => { for (const d of ['door.front', 'door.entranceHall', 'door.library']) g.state.open[d] = on; g.world.syncAll(); for (let i = 0; i < 40; i++) g.tick(1 / 10); }; doors(true);
  const go = (from, y, pts, dt, run = 0, off = 0) => { P.setPose({ x: from[0], z: from[1], y, yaw: 0, pitch: 0 }); let t = 0, jump = 0, drop = 0, i = 0; while (i < pts.length && t < 40) { const [x, z] = pts[i], dx = x - P.x, dz = z - P.z; if (Math.hypot(dx, dz) < 0.35) { i++; continue; } P.yaw = Math.atan2(dx, dz) + off * Math.sin(t * 2.2); const y0 = P.y; P.update(dt, 0, 1, run, col); jump = Math.max(jump, P.y - y0); drop = Math.max(drop, y0 - P.y); t += dt; } return { ok: i === pts.length, t: +t.toFixed(1), x: +P.x.toFixed(2), z: +P.z.toFixed(2), y: +P.y.toFixed(3), jump: +jump.toFixed(3), drop: +drop.toFixed(3) }; };
  const S = 94.02, up = [[S, 91.3], [S, 96.3]], feet = { zuid: [93.6, 86.9], zuidwest: [91.3, 88.4], west: [90.9, 90.4], noordwest: [91.6, 92.6] };
  const free = (x, z, y) => Math.abs(col.supportHeight(x, z, y, 0.42) - y) < 0.02 && !col.overlaps(x, z, y, 0.28, 1.75, 0.42);
  if (part === 'paden') {
    for (const [n, from] of Object.entries(feet)) for (const [f, dt] of [['60', 1 / 60], ['30', 1 / 30], ['15', 1 / 15]]) for (const [m, run, off] of [['lopen', 0, 0], ['rennen', 1, 0], ['slingeren', 1, 0.9]]) {
      const mid = n === 'noordwest' ? [[91.9, 90.6]] : [], a = go(from, F, [...mid, [93.9, 90.5], ...up], dt, run, off), c = go([S, 96.3], UP, [[S, 91.3], [93.6, 90.4], ...mid, from], dt, run, off);
      say(`op vanuit ${n}, ${m} ${f}/s`, a.ok && Math.abs(a.y - UP) < 0.02 && a.jump < 0.42, a); say(`af naar ${n}, ${m} ${f}/s`, c.ok && Math.abs(c.y - F) < 0.02 && c.drop < 0.42, c); }
    // diagonally over the stone steps: straight lines across every corner
    for (const [n, a, z] of [['schuin over de ZW-hoek', [91.4, 91.6], [94.2, 88.2]], ['schuin over de ZW-hoek terug', [94.2, 88.2], [91.4, 91.2]]]) for (const run of [0, 1]) { const q = go(a, F, [z], 1 / 30, run); say(`${n}${run ? ', rennend' : ''}`, q.ok && Math.abs(q.y - F) < 0.02, q); }
  } else if (part === 'plekken') {
    const pts = []; for (let z = 88.7; z < 97; z += 0.3) for (const x of z < 91.2 ? [91.9, 92.3, 92.7, 93.1, 93.5, 94, 94.5] : [93.5, 94.02, 94.5]) pts.push([x, z]);
    for (let x = 85.8; x < 94; x += 0.9) for (const z of [82.5, 83.3, 96.6]) pts.push([x, z, UP]); for (let z = 85; z < 97; z += 0.9) pts.push([86, z, UP]);
    const wrong = [], wedge = []; let n = 0; pts.forEach(([x, z, y], i) => { if (i % of !== k) return; let foot = y ?? (z < 91.15 ? 0.66 : 0.66 + (z - 90.86) / 0.29 * 3.2 / 19); foot = Math.min(UP, foot); foot = col.supportHeight(x, z, foot, 0.42); if (col.overlaps(x, z, foot, 0.29, 1.75, 0.42)) return; n++;
      for (let d = 0; d < 24; d++) { P.setPose({ x, z, y: foot, yaw: d * Math.PI / 12, pitch: 0 }); let drop = 0; for (let j = 0; j < 90; j++) { const q = P.y; P.update(1 / 30, 0, 1, 1, col); drop = Math.max(drop, q - P.y); } for (let j = 0; j < 20; j++) P.update(1 / 30, 0, 0, 0, col);
        if (Math.hypot(P.x - 94.13, P.z - 83.65) < 0.03 && P.y > 3.3) { wedge.push(1); continue; } // existing: 57 cm between the gallery bench and the wall, the same in the production house; you walk out backwards
        if (P.z > 80 && (!free(P.x, P.z, P.y) || drop > 0.35)) wrong.push([d * 15, x.toFixed(2), z.toFixed(2), foot.toFixed(2), '→', P.x.toFixed(2), P.z.toFixed(2), P.y.toFixed(2), 'val', drop.toFixed(2)]); } });
    say(`${n} plekken × 24 richtingen`, n > 20 / of && !wrong.length, wrong.slice(0, 6), wrong.length, wedge.length);
  } else if (part === 'save') {
    // everybody who saved on the old stair, through the game's own loading: stands free, near the same height, and can walk off
    let n = 0, moved = 0; const no = [], inside = []; const reach = (x, z, y) => { const q = go([x, z], y, y > 0.7 ? [[S, Math.max(z, 91.5)], [S, 96.3]] : [[91.2, 88.4]], 1 / 30); return q.ok; };
    for (let z = 86.45; z < 95.6; z += 0.15) for (const x of [92.95, 93.1, 93.5, 94, 94.4, 94.62]) { const y = F + Math.min(1, Math.max(0, (z - 86.5) / 9)) * 3.2; g.restorePose(g.world, { x, y, z, yaw: 0.4, pitch: 0 }); n++; if (Math.hypot(P.x - x, P.z - z) > 0.01) moved++; const at = [P.x, P.z, P.y]; if (!free(...at) || Math.abs(P.y - y) > 0.36) no.push([x, z.toFixed(2), y.toFixed(2), '→', ...at.map((v) => v.toFixed(2))]); else if (!reach(...at)) inside.push([x, z.toFixed(2), '→', ...at.map((v) => v.toFixed(2))]); }
    say(`${n} plekken op de oude trap via het echte laden (${moved} verplaatst)`, !no.length, no.slice(0, 5), no.length); say('vanaf al die plekken loopt men verder', !inside.length, inside.slice(0, 5), inside.length);
    // everywhere else in hall and entrance, on both floors: stays where it was, or is put on a free place
    const off = []; let m = 0, far = 0; for (const y of [F, UP]) for (let x = 85.4; x < 94.8; x += 0.4) for (let z = 77.2; z < 103.6; z += 0.4) { g.restorePose(g.world, { x, y, z, yaw: 0, pitch: 0 }); m++; if (Math.hypot(P.x - x, P.z - z) > 0.01) far++; if (!free(P.x, P.z, P.y)) off.push([x.toFixed(1), z.toFixed(1), y, '→', P.x.toFixed(2), P.z.toFixed(2), P.y.toFixed(2)]); }
    say(`${m} andere plekken in hal en entree (${far} bezet, dus naar een vrije plek)`, !off.length, off.slice(0, 5), off.length);
    for (const c of g.world.checkpoints) { const y = col.supportHeight(c.pose.x, c.pose.z, c.pose.y + 0.05, 0.42); say(`controlepunt ${c.name}`, Math.abs(y - c.pose.y) < 0.3 && !col.overlaps(c.pose.x, c.pose.z, y, 0.28, 1.75, 0.42), c.pose); } // standing on the ground there, as the game does when it loads
  } else if (part === 'routes') {
    const R = [['voorplein → hal', [90, 74], [[90, 78], [90, 85]], 0.15], ['hal → voorplein', [90, 88], [[90, 82], [90, 75]], F], ['hal → keuken', [90, 90], [[90.0, 93], [89.2, 96.6], [94, 96.55], [96.5, 96.55]], F], ['hal → eetkamer', [90, 88], [[91.5, 85.2], [96.5, 85.2]], F], ['hal → woonkamer', [90, 88.4], [[84, 88.4], [82, 88.4]], F], ['woonkamer → hal', [82.5, 88.4], [[90, 88.4]], F], ['hal → lobby', [90, 88], [[89, 94], [88.5, 99.5]], F], ['lobby → hal', [88.5, 99.5], [[89, 94], [90, 88]], F], ['galerij → oostkant', [86, 92], [[86, 96.6], [92, 97.3], [96.5, 97.3]], UP], ['galerij → biljart', [86, 92], [[86, 83], [88, 82]], UP], ['langs de wandtafel', [94, 85.3], [[93.6, 86.6], [92.6, 88.0], [91.5, 88.6]], F], ['kast onder de trap', [90, 93], [[92.4, 94.8]], F]];
    for (const [n, a, q, y] of R) for (const dt of [1 / 60, 1 / 15]) { const o = go(a, y, q, dt); say(`${n} ${Math.round(1 / dt)}/s`, o.ok, o); }
    // doors: shut they stop you, moving they never leave you inside a leaf
    doors(false); { const o = go([90, 80], F, [[90, 86]], 1 / 30); say('glazen deuren dicht houden tegen', !o.ok && o.z < 84, o); }
    for (const z of [82.2, 82.8, 83.4, 84.6, 85.4]) for (const x of [88.4, 89.2, 90, 90.8, 91.6]) { doors(false); P.setPose({ x, z, y: F, yaw: 0, pitch: 0 }); g.state.open['door.entranceHall'] = true; g.world.syncAll(); for (let i = 0; i < 40; i++) g.tick(1 / 20); const q = go([P.x, P.z], P.y, [[90, z < 84 ? 80.8 : 87]], 1 / 30); say(`deur open terwijl je op ${x},${z} staat`, q.ok, q); }
    doors(true);
    // head room above stair, gallery and entrance: straight up through what is drawn
    const ray = new T.Raycaster(), up3 = new T.Vector3(0, 1, 0), solid = []; g.world.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isBatchedMesh && o.visible && !o.userData.lampmap && Math.abs(o.position.y) < 500) solid.push(o); });
    const above = (n, pts, min) => { let low = 99, at = null; for (const [x, z, y0] of pts) { const f = col.supportHeight(x, z, y0, 0.42); ray.set(new T.Vector3(x, f + 0.9, -z), up3); ray.far = 8; let h = Infinity; for (const o of solid) { const m = [o.material].flat()[0], s = m.side; m.side = T.DoubleSide; const q = ray.intersectObject(o, false)[0]; m.side = s; if (q) h = Math.min(h, q.distance + 0.9); } if (h < low) { low = h; at = [x, z]; } } say(`vrije hoogte ${n}: ${low.toFixed(2)} m bij ${at?.map((v) => v.toFixed(2))}`, low > min); };
    const line = (a, c, y0, y1 = y0, n = 14) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (c[0] - a[0]) * i / n, a[1] + (c[1] - a[1]) * i / n, y0 + (y1 - y0) * i / n]);
    above('trap', line([S, 90.9], [S, 96.3], 0.7, UP, 24), 2.3); above('onder de galerij', [...line([86, 85], [86, 97], F), ...line([86, 97], [94, 97], F)], 2.1); above('vestibule', [...line([90, 77.4], [90, 83.6], F, F, 22), [90, 81.2, F]], 2.05); above('galerij', [...line([86, 83], [86, 97], UP), ...line([86, 97], [94, 97], UP)], 2.1);
  }
  return log; }, [part, slice.split('/').map(Number)]);
let fail = 0; for (const [n, ok, ...x] of r) if (!ok) { fail++; console.log('FOUT', n, JSON.stringify(x)); } else if (/plekken|hoogte/.test(n)) console.log('goed', n);
await b.close(); console.log(part, slice, `${r.length - fail}/${r.length} goed`, bad ? `${bad} fouten in de console` : ''); process.exit(bad + fail ? 1 : 0);

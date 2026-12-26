// VIS-03F: what the four "art sample" checks of scripts/e2e.mjs mean, asked of a living room with its own furniture. Those checks
// compare with the old layout (same colliders, same three meshes in the fire, same place for the sofa); this one asks the thing itself:
//   1. every object you can use and every lamp of the game is still there, in the same place;   2. extra lamps are only extra;
//   3. with reduced motion the fire burns on, still;   4. nothing solid can be walked through (furniture shapes against colliders, 5 cm grid). A spot the game itself already has
//      (a leaf of the house plant at 83.78,80.78) is named, not blamed on the variant; it has to be the same spot of the same size.
//   node scripts/living-contract.mjs LD,LE,LEP
import { chromium } from 'playwright-core';
const cfgs = (process.argv[2] ?? 'LD,LE,LEP').split(',');
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 320, height: 180 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERR', e.message); });
await p.goto(process.env.REVIEW_URL ?? 'http://localhost:4180/'); await p.getByRole('button', { name: 'Eerst rondlopen' }).click(); await p.waitForSelector('.rv-tab', { timeout: 110000 });
const look = (c) => p.evaluate(async (c) => {
  __bench.LATE.on = false; await __bench.apply({ ...__bench.CONFIGS[c] }); const g = __game, w = g.world, V = __bench.THREE.Vector3, r = (v) => Math.round(v * 100) / 100, inside = (x, z) => x > 72 && x < 85.2 && z > 80 && z < 94.3;
  const items = w.items.filter((i) => { const q = i.focus ?? i.obj.getWorldPosition(new V()); return inside(q.x, -q.z); }).map((i) => { const q = i.focus ?? i.obj.getWorldPosition(new V()); return `${i.id} ${r(q.x)} ${r(q.y)} ${r(-q.z)}`; }).sort();
  const lamps = w.lamps.filter((l) => inside(l.pos.x, -l.pos.z)).map((l) => `${l.id} ${r(l.pos.x)} ${r(l.pos.y)} ${r(-l.pos.z)} ${l.intensity} ${l.distance}`).sort();
  // fire: visible, clock stopped
  g.player.setPose({ x: 76, y: 0.15, z: 86.7, yaw: -Math.PI / 2, pitch: 0 }); const was = g.settings.reducedMotion; g.settings.reducedMotion = true; g.applyQuality(); for (let i = 0; i < 5; i++) g.tick(0.016);
  const fires = []; w.scene.traverse((o) => { if (o.userData.fire && o.position.x < 73 && Math.abs(-o.position.z - 86.7) < 0.3) fires.push(o); }); const parts = fires.flatMap((f) => f.children), motion = parts.map((m) => m.material?.uniforms?.uMotion?.value).filter((v) => v !== undefined);
  const fire = { shown: fires.length > 0 && fires.every((f) => f.visible) && parts.every((m) => m.visible), motion: Math.max(0, ...motion), triangles: parts.reduce((n, m) => n + (m.geometry ? (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3 : 0), 0) }; g.settings.reducedMotion = was; g.applyQuality();
  // solid shapes between knee and chest against the colliders
  const x0 = 72.5, z0 = 80.5, s = 0.05, W = 248, H = 268, full = new Uint8Array(W * H), a = new V(), q = new V(), t = new V();
  w.scene.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.userData.chunk !== 'mLiv' || o.material.type === 'ShaderMaterial') return; /* light on the walls is no shape */ const P = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : P.count; o.updateMatrixWorld();
    for (let i = 0; i < n; i += 3) { const id = (k) => (ix ? ix.getX(i + k) : i + k); a.fromBufferAttribute(P, id(0)).applyMatrix4(o.matrixWorld); q.fromBufferAttribute(P, id(1)).applyMatrix4(o.matrixWorld); t.fromBufferAttribute(P, id(2)).applyMatrix4(o.matrixWorld);
      const lo = Math.min(a.y, q.y, t.y), hi = Math.max(a.y, q.y, t.y); if (hi < 0.55 || lo > 1.45) continue; const m = Math.max(1, Math.ceil(Math.max(a.distanceTo(q), a.distanceTo(t), q.distanceTo(t)) / s)); if (m > 400) continue;
      for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const e = u / m, f = v / m, y = a.y + (q.y - a.y) * e + (t.y - a.y) * f; if (y < 0.55 || y > 1.45) continue; const X = Math.floor((a.x + (q.x - a.x) * e + (t.x - a.x) * f - x0) / s), Z = Math.floor((-(a.z + (q.z - a.z) * e + (t.z - a.z) * f) - z0) / s); if (X >= 0 && Z >= 0 && X < W && Z < H) full[Z * W + X] = 1; } } });
  const open = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (full[j * W + i]) { const x = x0 + (i + 0.5) * s, z = z0 + (j + 0.5) * s; if (!w.col.overlaps(x, z, 0.15, 0.36, 1.7, 0.35)) open.push([x, z]); }
  const groups = []; for (const [x, z] of open) { const k = groups.find((k) => Math.hypot(k.x - x, k.z - z) < 0.6); if (k) k.n++; else groups.push({ x: r(x), z: r(z), n: 1 }); }
  return { items, lamps, fire, solid: full.reduce((n, v) => n + v, 0), open: groups.filter((k) => k.n > 3).map((k) => `${k.x},${k.z} (${(k.n * 25 / 1e4).toFixed(2)} m²)`) };
}, c);
const A = await look('A'), say = (ok, t) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', t); }; console.log('A: vaste vormen waar je doorheen kunt', A.open.join(' ') || 'geen');
for (const c of cfgs) { const r = await look(c), lost = (a, b) => a.filter((x) => !b.includes(x)); say(!lost(A.items, r.items).length && r.items.length === A.items.length, `${c} dezelfde ${A.items.length} bruikbare objecten op dezelfde plek ${lost(A.items, r.items)}`); say(!lost(A.lamps, r.lamps).length, `${c} alle ${A.lamps.length} lampen van het spel onveranderd; extra: ${lost(r.lamps, A.lamps).length} ${lost(A.lamps, r.lamps)}`);
  say(r.fire.shown && r.fire.motion === 0 && r.fire.triangles > 100, `${c} minder beweging: vuur zichtbaar en stil ${JSON.stringify(r.fire)}`); const added = lost(r.open, A.open); say(!added.length, `${c} nergens nieuw door een vaste vorm te lopen (${(r.solid * 25 / 1e4).toFixed(1)} m² vaste vorm) ${added.join(' ')}${r.open.length > added.length ? `; zat al in het spel: ${r.open.filter((k) => A.open.includes(k)).join(' ')}` : ''}`); }
await b.close(); process.exit(bad ? 1 : 0);

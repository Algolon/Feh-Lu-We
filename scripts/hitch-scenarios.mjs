// VIS-03G: where does the picture stop? Seven ways to start and to move, each in a fresh page, with and without the preparation of
// materials on the way (src/world/firstDraws.ts), so that a hitch that moved elsewhere shows too. (review build)
//   REVIEW_URL=… node scripts/hitch-scenarios.mjs [scenario,…] [on|off|both] [LEP]
// A hitch is what a picture costs above twice the middle one. Software rendering: compare the two columns, not with a phone.
import { createServer, get } from 'node:http';
import { chromium } from 'playwright-core';
const [names = '', which = 'both', cfg = 'LEP'] = process.argv.slice(2), H = 0.15;
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
/** start pose, then what happens: [x, z] walk to, 'spin' once round in 0.8 s, 'stand' 30 pictures, [door, open] */
const S = {
  koud: { pose: [90, 62, 0, 0], does: ['stand'] },
  binnenkomst: { pose: [90, 62, 0, 0], speed: 3.4, does: [[90, 82], [90, 87], [87, 88.4], [82, 88.4], [79, 91]] },
  omdraaien: { pose: [90, 88, 1.5], does: ['spin', 'spin'] },
  rennen: { pose: [90, 86, 0], speed: 8, does: [[87, 88.4], [82, 88.4], [79, 91], ['door.livLib', 1], [79, 98], [82, 101], ['door.library', 1], [88, 101], [90, 107], [90, 97], [94, 90], ['door.botanic', 1], [98, 87], [98, 95], [104, 100], [98, 95], [98, 87], [90, 88]] },
  heenenweer: { pose: [90, 88, 1.5], speed: 5, does: Array.from({ length: 4 }, () => [[82, 88.4], 'spin', [90, 88]]).flat(1), split: 3 },
  opgeslagen: { pose: [79, 91.2, 2], does: ['spin', [82, 88.4], [88, 88.4]] },
  traag: { pose: [90, 62, 0, 0], net: 1600, speed: 5, does: [[90, 86], [87, 88.4], [80, 88.6], 'stand', 'spin', 'stand'] },
  afgebroken: { pose: [90, 62, 0, 0], cut: 3, speed: 5, does: [[90, 86], [87, 88.4], [80, 88.6], 'stand', 'spin', 'stand', 'wait'] },
};
async function one(n, on) {
  const s = S[n], c = await b.newContext({ viewport: { width: 480, height: 240 } }), p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message)); let cut = s.cut ?? 0;
  const base = new URL(process.env.REVIEW_URL ?? 'http://localhost:4180/'); let line = null; // a line that drops: half of the file comes, then the connection is gone
  const from = new URL(base); if (cut) { line = createServer(async (q, a) => { const f = await new Promise((ok, no) => get(new URL(q.url, from), { agent: false }, ok).on('error', no)), body = Buffer.concat(await f.toArray()), half = /\.room/.test(q.url) && cut-- > 0; a.writeHead(f.statusCode, { 'content-type': f.headers['content-type'] ?? '', 'content-length': body.length }); if (half) a.write(body.subarray(0, body.length >> 1), () => setTimeout(() => a.destroy(), 50)); else a.end(body); }); await new Promise((f) => line.listen(0, '127.0.0.1', f)); base.port = line.address().port; base.hostname = '127.0.0.1'; }
  await p.addInitScript((pose) => { if (!window.name) window.name = JSON.stringify({ quality: 'low', pose }); }, { x: s.pose[0], y: s.pose[3] ?? H, z: s.pose[1], yaw: s.pose[2], pitch: 0 });
  await p.goto(`${base}?v=${cfg}&rooms=later`); await p.waitForFunction(() => window.__bench); await p.evaluate((on) => { __bench.FIRST.on = on; }, on);
  if (s.net) { const d = await c.newCDPSession(p); await d.send('Network.enable'); await d.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: s.net * 125, uploadThroughput: s.net * 125 }); }
  const r = await p.evaluate(async ({ s }) => {
    const t0 = performance.now(); document.querySelector('#start .btn:not(.primary)').click(); while (!(window.__game?.world?.id === 'estate' && __game.running && __game.renderer.info.render.frame > 0)) await new Promise(requestAnimationFrame);
    const G = __game, w = G.world, P = G.player, gl = G.renderer.getContext(), px = new Uint8Array(4), start = performance.now() - t0, F = [], ud = w.scene.userData; G.running = false; G.state.open['door.entranceHall'] = G.state.open['door.front'] = true; w.syncAll(); let part = 0;
    const frame = async (dt = 1 / 30) => { const done = ud.firstDraws?.done ?? 0, sort = ud.occlusion?.last ?? 0, t = performance.now(); G.tick(dt); G.running = false; const js = performance.now(); G.mushroomVision.render(G.renderer, w.scene, G.camera, G.time, true, false, false); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const e = performance.now(); F.push({ ms: e - t, js: js - t, prep: (ud.firstDraws?.done ?? 0) > done, sort: (ud.occlusion?.last ?? 0) !== sort, part, x: +P.x.toFixed(0), z: +P.z.toFixed(0) }); await new Promise((q) => setTimeout(q)); };
    let i = 0; for (const d of s.does) {
      part = s.split ? Math.floor(i++ / s.split) : 0;
      if (d === 'stand') for (let k = 0; k < 30; k++) await frame();
      else if (d === 'wait') { const t = performance.now(); while (performance.now() - t < 25000 && !(ud.roomFiles?.rooms ?? []).every((q) => q.state === 'here')) await frame(); }
      else if (d === 'spin') { const y = P.yaw; for (let k = 1; k <= 24; k++) { P.setPose({ x: P.x, y: P.y, z: P.z, yaw: y + k * Math.PI / 12, pitch: 0 }); await frame(); } }
      else if (typeof d[0] === 'string') { G.state.open[d[0]] = !!d[1]; w.syncAll(); await frame(); }
      else { const x0 = P.x, z0 = P.z, L = Math.hypot(d[0] - x0, d[1] - z0), yaw = Math.atan2(d[0] - x0, d[1] - z0), n = Math.max(1, Math.ceil(L / (s.speed ?? 3.4) * 12)); for (let k = 1; k <= n; k++) { const x = x0 + (d[0] - x0) * k / n, z = z0 + (d[1] - z0) * k / n; P.setPose({ x, y: w.col.supportHeight(x, z, P.y, 0.42), z, yaw, pitch: 0 }); await frame(1 / 12); } }
    }
    return { F, start, state: (ud.roomFiles?.rooms ?? []).map((q) => q.state).join(), failed: (ud.roomFiles?.log ?? []).filter((l) => l.what.startsWith('failed')).map((l) => l.what), prepared: ud.firstDraws?.done ?? 0 };
  }, { s });
  await c.close(); line?.close(); return { ...r, errs };
}
const sum = (F) => { const a = F.map((f) => f.ms).sort((x, y) => x - y), mid = a[a.length >> 1], over = F.filter((f) => f.ms > 2 * mid), prep = F.filter((f) => f.prep).map((f) => f.ms).sort((x, y) => x - y); return { beelden: F.length, mediaan: mid, p95: a[Math.floor(a.length * 0.95)], zwaarste: a.at(-1), haperingen: over.length, samen: over.reduce((n, f) => n + f.ms - mid, 0), voorbereid: prep.length, voorbereidZwaarste: prep.at(-1) ?? 0 }; };
let bad = 0;
for (const n of names ? names.split(',') : Object.keys(S)) for (const on of which === 'both' ? [true, false] : [which === 'on']) {
  const r = await one(n, on), s = sum(r.F), top = [...r.F].sort((a, c) => c.ms - a.ms).slice(0, 3).map((f) => `${f.ms.toFixed(0)}${f.prep ? 'v' : ''}${f.sort ? 's' : ''}/${f.js.toFixed(0)}@${r.F.indexOf(f)}(${f.x},${f.z})`).join(' '); if (r.errs.length || (r.state && n !== 'koud' && n !== 'omdraaien' && !r.state.includes('here'))) bad++;
  console.log(`${n.padEnd(12)} ${on ? 'met ' : 'zonder'} | start ${(r.start / 1000).toFixed(1)} s | ${s.beelden} beelden, mediaan ${s.mediaan.toFixed(0)}, p95 ${s.p95.toFixed(0)}, zwaarste ${s.zwaarste.toFixed(0)} ms | haperingen ${s.haperingen}, samen ${s.samen.toFixed(0)} ms | voorbereid ${s.voorbereid}, zwaarste daarvan ${s.voorbereidZwaarste.toFixed(0)} | ${top} | ${r.state}${r.failed.length ? ` | ${r.failed.join('; ')}` : ''}${r.errs.length ? ` | FOUT ${r.errs[0]}` : ''}`);
  if (S[n].split) console.log('   per ronde, zwaarste:', [...new Set(r.F.map((f) => f.part))].map((k) => Math.max(...r.F.filter((f) => f.part === k).map((f) => f.ms)).toFixed(0)).join(' '));
}
await b.close(); process.exit(bad ? 1 : 0);

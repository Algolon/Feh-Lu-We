// VIS-05G: where the time of one picture goes, by leaving one thing out at a time (review build, software renderer; run it alone).
// KORT=1: only the whole picture and the plain one, to repeat a row of versions there and back.
//   REVIEW_URL=… node scripts/vis-05g-rekentijd.mjs A,HV,HV-field,HV-relief,HV-sheen [out.json]       "HV-field" = HV without that system
// Software draws every picture on the processor: shares per picture element are too high against a phone, shares per draw call too low. The counts (layers, lights, texture reads) hold everywhere.
import { chromium } from 'playwright-core'; import { writeFileSync } from 'node:fs';
const [cfgs = 'A,HV', out = ''] = process.argv.slice(2), all = {};
const SPOT = { hal: [[90, 84.9, 0.15], [90.3, 2.1, 95]], woonkamer: [[80.6, 84.4, 0.15], [72.6, 1.2, 86.9]] };
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } });
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)));
await p.goto(`${process.env.REVIEW_URL ?? 'http://localhost:4180/'}?q=low&aa=0&dpr=1`); await p.waitForFunction(() => window.__bench, null, { timeout: 60000 }); await p.evaluate(() => __game.start(false));
for (const id of cfgs.split(',')) {
  all[id] = await p.evaluate(async ([id, SPOT, short]) => {
    const B = __bench, g = __game, T = B.THREE, [cfg, ...off] = id.split('-'), c = { ...B.CONFIGS[cfg] }; for (const k of off) c[k] = false; const t0 = performance.now(); await B.apply(c); const R = { bouwen: Math.round(performance.now() - t0) }, r = g.renderer, gl = r.getContext(), px = new Uint8Array(4), scene = g.world.scene, mid = (a) => a.sort((x, y) => x - y)[a.length >> 1];
    const draw = () => { g.mushroomVision.render(r, scene, g.camera, g.time, true, false, false); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }, time = (warm = 2, n = 7) => { for (let i = 0; i < warm; i++) draw(); return +mid(Array.from({ length: n }, () => { const t = performance.now(); draw(); return performance.now() - t; })).toFixed(1); };
    const seen = () => { const m = new Map(); scene.traverseVisible((o) => { if (o.material) for (const q of [o.material].flat()) (m.get(q) ?? m.set(q, []).get(q)).push(o); }); return m; };
    for (const [k, [at, look]] of Object.entries(SPOT)) {
      B.goTo(at, look); const o = (R[k] = {}); o.alles = time(6, 11); o.opdrachten = r.info.render.calls; o.driehoeken = r.info.render.triangles;
      // processor only: the same picture without a single draw call
      const P = WebGL2RenderingContext.prototype, keep = {}; for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) { keep[n] = P[n]; gl[n] = () => {}; } const ext = r.extensions.get('WEBGL_multi_draw'), own = {}; if (ext) for (const n of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']) { own[n] = ext[n]; ext[n] = () => {}; }
      o.processor = time(2, 9); for (const n of Object.keys(keep)) delete gl[n]; if (ext) for (const n of Object.keys(own)) ext[n] = own[n];
      const pr = r.getPixelRatio(); r.setPixelRatio(0.02); o.zonderBeeldpunten = time(2, 9); r.setPixelRatio(pr);
      scene.overrideMaterial = new T.MeshBasicMaterial({ color: 0x888888 }); o.effen = time(3, 7); if (short) { scene.overrideMaterial = null; o.nogmaals = time(4, 11); continue; }
      { // how many layers are really worked out per picture element
        const rt = new T.WebGLRenderTarget(320, 180), m = new T.MeshBasicMaterial({ blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: false }); m.color.setRGB(1 / 255, 1 / 255, 1 / 255, T.LinearSRGBColorSpace); m.toneMapped = false; m.fog = false; const bg = scene.background; scene.background = null; scene.overrideMaterial = m; const cc = r.getClearColor(new T.Color()), ca = r.getClearAlpha(); r.setClearColor(0, 0); const a = r.autoClear; r.autoClear = true; r.setRenderTarget(rt); r.clear(); r.render(scene, g.camera); const d = new Uint8Array(320 * 180 * 4); r.readRenderTargetPixels(rt, 0, 0, 320, 180, d); r.setRenderTarget(null); r.autoClear = a; r.setClearColor(cc, ca); scene.background = bg; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; o.lagen = +(s / (320 * 180)).toFixed(2); rt.dispose(); }
      scene.overrideMaterial = null;
      const mats = seen(), white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
      { const was = []; for (const m of mats.keys()) for (const n of ['map', 'normalMap', 'roughnessMap', 'bumpMap', 'alphaMap', 'aoMap']) if (m[n]) { was.push([m, n, m[n]]); m[n] = white; } white.colorSpace = T.SRGBColorSpace; o.zonderPlaatjes = time(4, 7); for (const [m, n, v] of was) m[n] = v; o.plaatjes = was.length; }
      { const was = []; for (const [m, l] of mats) if (m.transparent) for (const q of l) { was.push(q); q.visible = false; } o.zonderDoorzichtig = time(2, 7); for (const q of was) q.visible = true; o.doorzichtig = was.length; }
      { const was = []; for (const m of mats.keys()) if (m.envMap) { was.push([m, m.envMap]); m.envMap = null; m.needsUpdate = true; } const e = scene.environment; scene.environment = null; o.zonderSpiegeling = was.length || e ? time(4, 7) : null; for (const [m, v] of was) { m.envMap = v; m.needsUpdate = true; } scene.environment = e; o.spiegelend = was.length; }
      { const was = []; scene.traverseVisible((q) => { if (q.isPointLight || q.isSpotLight) was.push(q); }); for (const q of was) q.visible = false; o.zonderLampen = time(4, 7); for (const q of was) q.visible = true; o.lampen = was.length; }
      o.nogmaals = time(4, 9); // the same as "alles": shows how far the machine itself drifts
    }
    // what the programs ask per picture element, whatever machine draws them
    const progs = r.info.programs, frag = (q) => gl.getShaderSource(q.fragmentShader) ?? ''; R.programmas = progs.length; R.plaatjeslezingen = mid(progs.map((q) => (frag(q).match(/\btexture\s*\(|texture2D\s*\(|textureLod\s*\(/g) ?? []).length)); R.regels = mid(progs.map((q) => frag(q).split('\n').length)); return R; }, [id, SPOT, !!process.env.KORT]);
  console.log(id, JSON.stringify(all[id]));
}
await b.close(); if (out) writeFileSync(out, JSON.stringify(all, null, 1));

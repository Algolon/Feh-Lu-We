// VIS-02C: what happens to every submitted camera triangle?  node scripts/perf/anatomy.mjs <url> <out.json> [low|high] [poses,…]
// The exact draw list of one game frame is replayed into an ID buffer (one colour per triangle, alpha-tested like the
// game, 2 × 2 samples per pixel). Each triangle then falls in exactly one class:
//   seen      covers at least one sample
//   back      faces away (single-sided materials)
//   outside   off screen: submitted because its batch is partly in view
//   tiny      on screen, facing us, but smaller than a quarter pixel and hit by no sample
//   hidden    on screen and large enough, but something opaque is in front
// Grouped by batch (chunk / object name) and material. Diagnostic only: moves the camera, changes no state.
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const [url, out, quality = 'low', only] = process.argv.slice(2);
export const POSES = { // plan x, z, floor y, look at x, y, z
  forecourt: [90, 60, 0, 90, 2.6, 78], gate: [90, 3, 0, 90, 1.7, 40], hall: [90, 85.4, 0.15, 89, 2.4, 97], living: [80.6, 84.4, 0.15, 72.6, 1.2, 86.9], library: [82.4, 97.5, 0.15, 76, 1.6, 103],
  dining: [98, 84, 0.15, 105, 1.4, 89], kitchen: [98.5, 96, 0.15, 104, 1.4, 104], gallery: [90, 99.5, 3.35, 90, 4.6, 84], garden: [92, 136, 0, 100, 3, 112], woods: [50, 44, 0, 42, 1.7, 38], boslust: [63, 9, 0, 63, 2, 20],
};
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 844, height: 390 } });
await p.goto(url + (url.includes('?') ? '&' : '?') + 'autotest=1');
await p.evaluate((q) => { localStorage.setItem('fehluwe.save', JSON.stringify({ version: 4, scene: 'estate', inventory: ['notebook'], flags: { leftHome: true }, unlocked: ['lock.door.front'], open: { 'door.front': true, 'door.entranceHall': true } })); localStorage.setItem('fehluwe.settings', JSON.stringify({ quality: q })); }, quality);
await p.reload(); await p.click('[data-cont]'); await p.waitForFunction(() => window.__game?.world?.id === 'estate', null, { timeout: 60000 });
await p.waitForTimeout(500);
const res = {};
for (const [name, pose] of Object.entries(POSES)) {
  if (only && !only.split(',').includes(name)) continue;
  res[name] = await p.evaluate(anatomy, { pose, quality });
  const t = res[name].total; console.log(name.padEnd(10), 'submitted', t.n, 'calls', res[name].calls, 'check', res[name].reported, '|', ['seen', 'back', 'outside', 'tiny', 'hidden'].map((k) => `${k} ${(t[k] / t.n * 100).toFixed(0)}%`).join('  '));
  writeFileSync(out, JSON.stringify(res));
}
await b.close();

function anatomy({ pose: [x, z, y, lx, ly, lz], quality }) {
  const g = window.__game, w = g.world, W = 844 * 2, H = 390 * 2;
  if (g.settings.quality !== quality) { g.settings.quality = quality; g.applyQuality(true); }
  Object.assign(g.player, { x, z, y, velX: 0, velZ: 0 }); g.player.yaw = Math.atan2(lx - x, lz - z); g.player.pitch = Math.atan2(ly - (y + 1.65), Math.hypot(lx - x, lz - z));
  for (let i = 0; i < 12; i++) g.tick(1 / 30);
  // hook every mesh: three calls onBeforeRender for exactly the objects it draws
  const drawn = [], undo = [];
  w.scene.traverse((o) => { if (!o.isMesh && !o.isSprite && !o.isPoints && !o.isLine) return; const f = o.onBeforeRender, own = Object.hasOwn(o, 'onBeforeRender'); o.onBeforeRender = function (r, s, c, geo, mat, grp) { f.call(this, r, s, c, geo, mat, grp); if (c === g.camera) drawn.push([o, geo, mat, grp, o.isBatchedMesh ? [o._multiDrawCount, Array.from(o._multiDrawStarts.slice(0, o._multiDrawCount)), Array.from(o._multiDrawCounts.slice(0, o._multiDrawCount)), o._indirectTexture ? Array.from(o._indirectTexture.image.data.slice(0, o._multiDrawCount)) : null] : null]); }; undo.push(() => { if (own) o.onBeforeRender = f; else delete o.onBeforeRender; }); });
  const auto = g.renderer.info.autoReset; g.renderer.info.autoReset = true; g.renderer.shadowMap.autoUpdate = false;
  g.renderer.render(w.scene, g.camera); const reported = g.renderer.info.render.triangles, calls = g.renderer.info.render.calls;
  g.renderer.info.autoReset = auto; g.renderer.shadowMap.autoUpdate = true; for (const u of undo) u();
  const cam = g.camera, VP = cam.projectionMatrix.clone().multiply(cam.matrixWorldInverse), M4 = VP.constructor, V3 = cam.position.constructor;
  // ---- ID renderer (own context)
  const D = (window.__idgl ??= (() => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const gl = cv.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: false });
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
in vec3 p; in vec2 uv; uniform mat4 m; uniform int base; flat out int id; out vec2 vu; void main(){ id = base + gl_VertexID/3; vu = uv; gl_Position = m*vec4(p,1.); }`));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; precision highp int; flat in int id; in vec2 vu; uniform sampler2D t; uniform float cut; out vec4 o;
void main(){ if (cut>0. && texture(t,vu).a<cut) discard; o = vec4(float(id&255),float((id>>8)&255),float((id>>16)&255),float((id>>24)&255))/255.; }`));
    gl.bindAttribLocation(pr, 0, 'p'); gl.bindAttribLocation(pr, 1, 'uv'); gl.linkProgram(pr); const U = (n) => gl.getUniformLocation(pr, n);
    return { gl, pr, m: U('m'), base: U('base'), cut: U('cut'), tex: new Map(), pb: gl.createBuffer(), ub: gl.createBuffer() };
  })());
  const { gl } = D; gl.useProgram(D.pr); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
  const texOf = (t) => { if (D.tex.has(t.uuid)) return D.tex.get(t.uuid); const o = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, t.flipY); const im = t.image; try { if (im?.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, im.width, im.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, im.data); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); } catch { D.tex.set(t.uuid, null); return null; } gl.generateMipmap(gl.TEXTURE_2D); D.tex.set(t.uuid, o); return o; };
  const parts = []; let total = 0; const m = new M4(), im = new M4(), v = new V3();
  const nameOf = (o, mat) => { let q = o, c = null, nm = ''; while (q && q !== w.scene) { c ??= q.userData.chunk ?? q.userData.region ?? null; if (q.name) nm = q.name; q = q.parent; } return (c ?? (nm || o.type)) + ' · ' + (mat.name || mat.userData?.kind || mat.type.replace('Mesh', '').replace('Material', '')); };
  // opaque first, transparent afterwards without depth writes: glass and shadow blobs hide nothing
  const emit = (o, geo, mat, start, count, mw) => {
    if (count < 3) return; const pos = geo.attributes.position, uva = geo.attributes.uv, ix = geo.index, n = Math.floor(count / 3), P = new Float32Array(n * 9), T = new Float32Array(n * 6), cut = mat.alphaTest > 0 && mat.map && uva ? mat.alphaTest : 0;
    for (let k = 0; k < n * 3; k++) { const i = ix ? ix.getX(start + k) : start + k; P[k * 3] = pos.getX(i); P[k * 3 + 1] = pos.getY(i); P[k * 3 + 2] = pos.getZ(i); if (cut) { v.set(uva.getX(i), uva.getY(i), 1); if (mat.map.matrixAutoUpdate) mat.map.updateMatrix(); const e = mat.map.matrix.elements, a = v.x, b = v.y; T[k * 2] = e[0] * a + e[3] * b + e[6]; T[k * 2 + 1] = e[1] * a + e[4] * b + e[7]; } }
    m.multiplyMatrices(VP, mw); const base = total + 1; total += n;
    gl.bindBuffer(gl.ARRAY_BUFFER, D.pb); gl.bufferData(gl.ARRAY_BUFFER, P, gl.STREAM_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, D.ub); gl.bufferData(gl.ARRAY_BUFFER, T, gl.STREAM_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
    let c = 0; if (cut) { const t = texOf(mat.map); if (t) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); c = cut; } }
    gl.uniform1f(D.cut, c); gl.uniform1i(D.base, base); gl.uniformMatrix4fv(D.m, false, m.elements); gl.depthMask(!mat.transparent && mat.depthWrite !== false);
    const flip = mw.determinant() < 0; gl.frontFace(flip ? gl.CW : gl.CCW); if (mat.side === 2) gl.disable(gl.CULL_FACE); else { gl.enable(gl.CULL_FACE); gl.cullFace(mat.side === 1 ? gl.FRONT : gl.BACK); }
    gl.drawArrays(gl.TRIANGLES, 0, n * 3);
    // class per triangle on the CPU: 1 back, 2 outside, 3 tiny, 4 candidate for hidden
    const cls = new Uint8Array(n), e = m.elements; const C = new Float64Array(12);
    for (let t = 0; t < n; t++) {
      for (let k = 0; k < 3; k++) { const a = P[t * 9 + k * 3], b = P[t * 9 + k * 3 + 1], c2 = P[t * 9 + k * 3 + 2]; C[k * 4] = e[0] * a + e[4] * b + e[8] * c2 + e[12]; C[k * 4 + 1] = e[1] * a + e[5] * b + e[9] * c2 + e[13]; C[k * 4 + 2] = e[2] * a + e[6] * b + e[10] * c2 + e[14]; C[k * 4 + 3] = e[3] * a + e[7] * b + e[11] * c2 + e[15]; }
      let off = false; for (let ax = 0; ax < 3 && !off; ax++) for (const s of [1, -1]) if (s * C[ax] > C[3] && s * C[4 + ax] > C[7] && s * C[8 + ax] > C[11]) { off = true; break; }
      if (off) { cls[t] = 2; continue; }
      const d = C[0] * (C[5] * C[11] - C[7] * C[9]) - C[1] * (C[4] * C[11] - C[7] * C[8]) + C[3] * (C[4] * C[9] - C[5] * C[8]), front = (d > 0) !== flip; // homogeneous area
      if (mat.side !== 2 && (mat.side === 1 ? front : !front)) { cls[t] = 1; continue; }
      if (C[3] > 0 && C[7] > 0 && C[11] > 0) { const ar = Math.abs(d / (C[3] * C[7] * C[11])) * 0.5 * (844 / 2) * (390 / 2); cls[t] = ar < 0.25 ? 3 : 4; } else cls[t] = 4;
    }
    parts.push({ key: nameOf(o, mat), base, n, cls, dist: 0 });
  };
  drawn.sort((a, b) => (a[2].transparent ? 1 : 0) - (b[2].transparent ? 1 : 0));
  const range = (geo, grp) => { const all = geo.index ? geo.index.count : geo.attributes.position.count, r = geo.drawRange; let s = r.start, e = Math.min(all, r.start + r.count); if (grp) { s = Math.max(s, grp.start); e = Math.min(e, grp.start + grp.count); } return [s, e - s]; };
  let skipped = 0;
  for (const [o, geo, mat, grp, multi] of drawn) {
    if (!o.isMesh || !geo.attributes.position) { skipped++; continue; }
    if (multi) { const [n, st, ct, ids] = multi; const bytes = geo.index ? geo.index.array.BYTES_PER_ELEMENT : 1; for (let i = 0; i < n; i++) { o.getMatrixAt(ids ? ids[i] : i, im); im.premultiply(o.matrixWorld); emit(o, geo, mat, st[i] / bytes, ct[i], im); } }
    else if (o.isInstancedMesh) { const [s, c] = range(geo, grp); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im); im.premultiply(o.matrixWorld); emit(o, geo, mat, s, c, im); } }
    else { const [s, c] = range(geo, grp); emit(o, geo, mat, s, c, o.matrixWorld); }
  }
  const px = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); const seen = new Uint32Array(total + 2), I = new Uint32Array(px.buffer); for (let i = 0; i < I.length; i++) if (I[i] <= total) seen[I[i]]++;
  const K = ['', 'back', 'outside', 'tiny', 'hidden'], zero = () => ({ n: 0, seen: 0, back: 0, outside: 0, tiny: 0, hidden: 0, px: 0, draws: 0 }), groups = {}, T = zero();
  for (const q of parts) { const a = (groups[q.key] ??= zero()); a.draws++; T.draws++; for (let t = 0; t < q.n; t++) { const s = seen[q.base + t], k = s ? 'seen' : K[q.cls[t]]; a.n++; T.n++; a[k]++; T[k]++; a.px += s / 4; T.px += s / 4; } }
  return { total: T, groups, reported, calls, skipped, err: gl.getError(), room: w.hereRoom, visible: [...w.visibleRooms] };
}

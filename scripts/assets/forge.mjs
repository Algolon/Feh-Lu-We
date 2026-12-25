// VIS-02D asset forge: a parametric source at full density → a light mesh, fully automatic.
//   node scripts/assets/forge.mjs <asset> <outDir> <n,n,…>          (studio on :4180; REVIEW_URL overrides)
// 1 the studio samples the generator densely; 2 triangles nobody can see from outside are dropped (rendered from 160
// directions); 3 error-bounded edge collapse on position + shading normal + baked occlusion; the kept vertices keep the
// source's own normals. Writes <asset>-<n>.json (plain arrays, for the studio) and prints the size as a packed binary.
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { MeshoptSimplifier as S } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
const f32 = (b) => { const u = Buffer.from(b, 'base64'); return new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)); };

export async function source(page, name, q = 1) { return (await page.evaluate(([n, k]) => window.studio.source(n, k), [name, q])).map((e) => ({ kind: e.kind, pos: f32(e.pos), nor: f32(e.nor), col: f32(e.col) })); }

/** Which triangles are ever the front-most one? One bit per triangle, all kinds together (they hide each other). */
export async function seen(page, parts, below = -0.12) {
  const pos = Float32Array.from(parts.flatMap((p) => Array.from(p.pos))), b64 = Buffer.from(pos.buffer).toString('base64');
  const mask = await page.evaluate(([b, low]) => {
    const u = Uint8Array.from(atob(b), (c) => c.charCodeAt(0)), P = new Float32Array(u.buffer), n = P.length / 9, W = 1400, cv = document.createElement('canvas'); cv.width = cv.height = W; const gl = cv.getContext('webgl2', { antialias: false });
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
in vec3 p; uniform vec3 X,Y,Z,c; uniform float r; flat out int id; void main(){ vec3 q=(p-c)/r; id=1+gl_VertexID/3; gl_Position=vec4(dot(q,X),dot(q,Y),-dot(q,Z),1.); }`));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; precision highp int; flat in int id; out vec4 o; void main(){ o=vec4(float(id&255),float((id>>8)&255),float((id>>16)&255),255.)/255.; }`));
    gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, P, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.enable(gl.DEPTH_TEST); gl.viewport(0, 0, W, W);
    const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < P.length; i++) { const k = i % 3; lo[k] = Math.min(lo[k], P[i]); hi[k] = Math.max(hi[k], P[i]); } const c = lo.map((v, i) => (v + hi[i]) / 2), r = Math.hypot(...hi.map((v, i) => v - lo[i])) / 2;
    const U = (k) => gl.getUniformLocation(pr, k); gl.uniform3f(U('c'), ...c); gl.uniform1f(U('r'), r); const px = new Uint8Array(W * W * 4), out = new Uint8Array(n);
    for (let i = 0; i < 160; i++) { const y = low + (0.995 - low) * ((i + 0.5) / 160), a = i * 2.39996, s = Math.sqrt(1 - y * y), Z = [s * Math.cos(a), y, s * Math.sin(a)], X = [-Math.sin(a), 0, Math.cos(a)], Y = [X[2] * Z[1] * -1, X[2] * Z[0] - X[0] * Z[2], X[0] * Z[1]].map((v) => v); // Y = Z × X up to sign
      gl.uniform3f(U('X'), ...X); gl.uniform3f(U('Y'), ...Y); gl.uniform3f(U('Z'), ...Z); gl.clearColor(0, 0, 0, 0); gl.clear(16640); gl.drawArrays(gl.TRIANGLES, 0, n * 3); gl.readPixels(0, 0, W, W, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (let k = 0; k < px.length; k += 4) { const id = px[k] | (px[k + 1] << 8) | (px[k + 2] << 16); if (id) out[id - 1] = 1; } }
    return Array.from(out);
  }, [b64, below]);
  let at = 0; return parts.map((p) => { const n = p.pos.length / 9, m = mask.slice(at, at + n); at += n; return m; });
}
/** Shared vertices: same place and same shading normal. */
export function weld(p, keep) {
  const map = new Map(), pos = [], nor = [], col = [], ix = []; let cnt = [];
  for (let t = 0; t < p.pos.length / 9; t++) { if (keep && !keep[t]) continue; const tri = [];
    for (let k = 0; k < 3; k++) { const i = (t * 3 + k) * 3, key = `${Math.round(p.pos[i] * 5e4)},${Math.round(p.pos[i + 1] * 5e4)},${Math.round(p.pos[i + 2] * 5e4)},${Math.round(p.nor[i] * 12)},${Math.round(p.nor[i + 1] * 12)},${Math.round(p.nor[i + 2] * 12)}`; let v = map.get(key);
      if (v === undefined) { v = pos.length / 3; map.set(key, v); for (let a = 0; a < 3; a++) { pos.push(p.pos[i + a]); nor.push(p.nor[i + a]); col.push(p.col[i + a]); } cnt.push(1); } tri.push(v); }
    if (tri[0] !== tri[1] && tri[1] !== tri[2] && tri[0] !== tri[2]) ix.push(...tri); }
  return { kind: p.kind, pos: Float32Array.from(pos), nor: Float32Array.from(nor), col: Float32Array.from(col), ix: Uint32Array.from(ix) };
}
const compact = (m, ix) => { const re = new Map(), o = { kind: m.kind, pos: [], nor: [], col: [], ix: [] }; for (const v of ix) { let k = re.get(v); if (k === undefined) { k = re.size; re.set(v, k); for (const a of ['pos', 'nor', 'col']) o[a].push(m[a][v * 3], m[a][v * 3 + 1], m[a][v * 3 + 2]); } o.ix.push(k); } return o; };
/** One error for every material, searched until the total fits: detail goes where the eye finds the difference. */
export async function simplify(meshes, target, wn = 0.012, wc = 0.02) {
  await S.ready; const run = (e) => meshes.map((m) => { const n = m.pos.length / 3, a = new Float32Array(n * 6), sc = S.getScale(m.pos, 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { a[i * 6 + k] = m.nor[i * 3 + k]; a[i * 6 + 3 + k] = m.col[i * 3 + k]; }
    return S.simplifyWithAttributes(m.ix, m.pos, 3, a, 6, [wn / sc, wn / sc, wn / sc, wc / sc, wc / sc, wc / sc], null, 0, e / sc, ['Prune'])[0]; });
  let lo = 1e-6, hi = 0.2; for (let i = 0; i < 22; i++) { const mid = Math.sqrt(lo * hi), n = run(mid).reduce((s, x) => s + x.length / 3, 0); if (n > target) lo = mid; else hi = mid; }
  return { error: hi, meshes: run(hi).map((ix, i) => compact(meshes[i], ix)) };
}
/** 16-bit positions, 8-bit normals, 8-bit colour, 16-bit indices: what would ship. */
export const packed = (ms) => { let raw = 0; const bufs = ms.map((m) => { const n = m.pos.length / 3, a = Buffer.concat([Buffer.from(Int16Array.from(m.pos, (v) => Math.round(v * 2e4)).buffer), Buffer.from(Int8Array.from(m.nor, (v) => Math.round(v * 127)).buffer), Buffer.from(Uint8Array.from({ length: n }, (_, i) => Math.round(Math.min(1, m.col[i * 3]) * 255)).buffer), Buffer.from(Uint16Array.from(m.ix).buffer)]); raw += a.length; return a; }); return { raw, gz: gzipSync(Buffer.concat(bufs), { level: 9 }).length }; };

if (process.argv[1].endsWith('forge.mjs')) {
  const [name, out, list] = process.argv.slice(2); mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  await p.goto((process.env.REVIEW_URL ?? 'http://localhost:4180/') + 'studio.html'); await p.waitForFunction(() => window.studio, null, { timeout: 30000 });
  const src = await source(p, name), t0 = Date.now(), keep = await seen(p, src), all = src.reduce((n, x) => n + x.pos.length / 9, 0), vis = keep.flat().reduce((a, v) => a + v, 0); console.log(name, 'source', all, 'ever visible', vis, `${Date.now() - t0} ms`);
  const welded = src.map((x, i) => weld(x, keep[i])); writeFileSync(`${out}/${name}-src.json`, JSON.stringify(welded.map((m) => compact(m, m.ix))));
  for (const n of list.split(',').map(Number)) { const t = Date.now(), r = await simplify(welded, n), tris = r.meshes.reduce((a, m) => a + m.ix.length / 3, 0); writeFileSync(`${out}/${name}-${n}.json`, JSON.stringify(r.meshes)); console.log(name, n, '→', tris, r.meshes.map((m) => `${m.kind} ${m.ix.length / 3}`).join(' '), `error ${(r.error * 1000).toFixed(2)} mm`, packed(r.meshes), `${Date.now() - t} ms`); }
  await b.close();
}

// FLW-VISUAL-EVOLUTION-01 — bakes the static light field of one region from the REAL game scene (no authored proxy).
//   npm run build && npx vite preview --port 4173 --strictPort &   then   node scripts/lightfield/bake.mjs manor
// Channels per voxel: R near occlusion (1.5 m), G daylight (visible sky + wall bounces, stored as a display weight), B sun visibility at 47°, A sun visibility at 24°.
// Output: src/assets/lightfield/<region>.bin (gzip of channel-planar, x-delta-coded, 6-bit quantised bytes).
import { chromium } from 'playwright-core';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { gzipSync } from 'node:zlib';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { availableParallelism } from 'node:os';
import { REGIONS, SUN_AZ, SUN_EL } from './regions.mjs';
import { buildBVH, trace } from './bvh.mjs';

const RADIUS = 1.5, SUB = 5, DOOR = [89.1, 90.9, 2.8, 76.785];
const CANDLES = Array.from({ length: 6 }, (_, j) => { const i = j * 2, t = i / 11, a = (200 + i * 50) * Math.PI / 180, r = 1.02 - 0.5 * t; return [90 + Math.cos(a) * r, 4.35 + 0.98 * t, -90 - Math.sin(a) * r]; });
/** VIS-05D: FIELD_STUDY=cfg:HD bakes one configuration of the review build as it stands, hall and entrance (src/studio/hallLight.ts PART). */
const CFG = process.env.FIELD_STUDY?.startsWith('cfg:') ? process.env.FIELD_STUDY.slice(4) : null;

/** VIS-06D: the definitive back hall and landing (V6D) have lamps whose light on walls, ceiling and floor is computed here too: [x, y, z] in plan metres, per switch. */
const LAMPS = CFG === 'V6D' ? [[[85.48, 2.2, 99.72], [91.52, 2.2, 100.1]], [[88.42, 5.35, 103.5]]] : null;

if (isMainThread) await main(); else work();

async function main() {
  const name = process.argv[2] ?? 'manor', base = process.argv[3] ?? 'http://localhost:4173/Feh-Lu-We/';
  const R = REGIONS[name];
  let t = Date.now();
  const lap = (s) => { console.log(`${s}: ${((Date.now() - t) / 1000).toFixed(1)} s`); t = Date.now(); };
  if (CFG) R.nearHall = [4, -10, -12, LAMPS ? 8 : -6]; // V6D has glass at the back: the north wall of the house counts, and what stands behind it; rays start in hall and entrance only: the trees they can see stand in front of the house
  const { solid, soft } = await collect(base, R);
  lap(`collected ${solid.length / 9} solid + ${soft.length / 9} foliage triangles`);
  const A = share(buildBVH(solid)), B = share(buildBVH(soft));
  lap('BVH');
  const n = R.nx * R.ny * R.nz, out = new Uint8Array(new SharedArrayBuffer(n * 4)), valid = new Uint8Array(new SharedArrayBuffer(n));
  const next = new Int32Array(new SharedArrayBuffer(4)), sky = new Float32Array(new SharedArrayBuffer(n * 4)), open = new Uint8Array(new SharedArrayBuffer(n)), shut = new Float32Array(new SharedArrayBuffer(n * 8)), glow = LAMPS ? new Float32Array(new SharedArrayBuffer(n * 8)) : null;
  // VIS-05A2: a study changes the hall only. One full run ('nu') is kept in FIELD_CACHE; the studies after it cast rays in and round the hall alone, the bounces still run through the whole house
  const keep = process.env.FIELD_CACHE, near = keep && existsSync(keep), parts = [out, valid, new Uint8Array(sky.buffer), open];
  if (near) { const f = readFileSync(keep); let at = 0; for (const p of parts) { p.set(f.subarray(at, at + p.length)); at += p.length; } R.only = { x: [60, 132], z: [CFG ? 72 : 90, CFG ? 188 : 170], y: 24 }; for (let y = 0; y < R.only.y; y++) for (let z = R.only.z[0]; z < R.only.z[1]; z++) for (let x = R.only.x[0]; x < R.only.x[1]; x++) open[(y * R.nz + z) * R.nx + x] = 0; }
  const threads = Math.min(4, availableParallelism());
  await Promise.all(Array.from({ length: threads }, () => new Promise((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: { R, A, B, out, valid, next, sky, open, shut, glow, CFG } });
    w.on('error', no); w.on('exit', ok);
  })));
  lap(`${n} voxels on ${threads} threads`);
  if (keep && !near) writeFileSync(keep, Buffer.concat(parts.map((p) => Buffer.from(p))));
  const far = bounce(R, sky, open, valid, out);
  if (CFG) { // the hall: daylight as eyes that have come in see it, with the front door open (G) and shut (B); no ray of the sun itself gets past the glass passage
    const o2 = Uint8Array.from(open), kz = Math.floor((DOOR[3] - R.z0) / R.dz); for (let y = 0; y < 11; y++) for (let x = 90; x < 104; x++) o2[((y * R.nz + kz) * R.nx + x)] &= ~2;
    const a0 = Float32Array.from(sky); for (let y = 0; y < R.only.y; y++) for (let z = R.only.z[0]; z < R.only.z[1]; z++) for (let x = R.only.x[0]; x < R.only.x[1]; x++) { const i = (y * R.nz + z) * R.nx + x; if (R.z0 + (z + 0.5) * R.dz > DOOR[3]) a0[i] = shut[i]; }
    const near2 = bounce(R, a0, o2, valid, new Uint8Array(n * 4)), w = (v) => q(1 - Math.exp(-Math.pow(v * 26, 0.62)));
    for (let y = 0; y < R.only.y; y++) for (let z = Math.round((84 - R.z0) / R.dz); z < Math.round((104 - R.z0) / R.dz); z++) for (let x = Math.round((85 - R.x0) / R.dx); x < Math.round((95 - R.x0) / R.dx); x++) { const i = (y * R.nz + z) * R.nx + x; out[i * 4 + 1] = w(far[i]); out[i * 4 + 2] = w(near2[i]); out[i * 4 + 3] = q(shut[n + i]); }
    if (LAMPS) { // what is left in the air by the lamps, in place of what cannot be seen there: the crown from the back hall, the front door from the landing
      const [low, up] = [0, 1].map((k) => leftover(R, glow.subarray(k * n, k * n + n), open, valid)); for (let y = 0; y < R.only.y; y++) for (let z = Math.round((97 - R.z0) / R.dz); z < Math.round((104.25 - R.z0) / R.dz); z++) for (let x = Math.round((85 - R.x0) / R.dx); x < Math.round((95 - R.x0) / R.dx); x++) { const i = (y * R.nz + z) * R.nx + x, h = R.y0 + (y + 0.5) * R.dy; if (h > 3.2) out[i * 4 + 2] = q(Math.sqrt(up[i])); else if (R.z0 + (z + 0.5) * R.dz > 98) out[i * 4 + 3] = q(Math.sqrt(low[i])); }
    }
  }
  lap('daylight bounces');
  dilate(R, out, valid);
  if (process.env.FIELD_STUDY) return part(R, out, process.env.FIELD_OUT);
  const packed = pack(R, out);
  const gz = gzipSync(packed, { level: 9 });
  const file = new URL(`../../src/assets/lightfield/${name}.bin`, import.meta.url);
  writeFileSync(file, gz);
  lap(`written ${(gz.length / 1024).toFixed(0)} KiB (${(n * 4 / 1048576).toFixed(1)} MiB on the GPU), sha ${createHash('sha1').update(gz).digest('hex').slice(0, 10)}`);
}

/** VIS-05A2: only the hall's voxels (src/review/studyLight.ts PART), channel after channel, differences along x, the same 64 steps. */
function part(R, out, file) {
  const x0 = Math.round((85 - R.x0) / 0.25), x1 = Math.round((95 - R.x0) / 0.25), z0 = Math.round(((CFG ? 76 : 84) - R.z0) / 0.25), z1 = Math.round(((CFG ? 104 : 98) - R.z0) / 0.25), p = [];
  for (let c = 0; c < 4; c++) for (let y = 0; y < 22; y++) for (let z = z0; z < z1; z++) for (let x = x0, l = 0; x < x1; x++) { const v = (Math.round(out[((y * R.nz + z) * R.nx + x) * 4 + c] / 255 * 63) * 255 / 63) | 0; p.push((v - l) & 255); l = v; }
  const gz = gzipSync(Uint8Array.from(p), { level: 9 }); writeFileSync(file, gz); console.log(`${process.env.FIELD_STUDY}: ${(gz.length / 1024).toFixed(0)} KiB`);
}

function share(b) {
  const o = {};
  for (const [k, v] of Object.entries(b)) { const s = new v.constructor(new SharedArrayBuffer(v.byteLength)); s.set(v); o[k] = s; }
  return o;
}

async function collect(base, R) {
  const exe = [process.env.CHROME, '/opt/pw-browsers/chromium'].find((p) => p && existsSync(p));
  const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 320, height: 160 } });
  if (process.env.FIELD_STUDY) { // a study of the review build instead of the game: 'nu', or a stair and a passage, as in B:G34
    const [stair, pass] = process.env.FIELD_STUDY.split(':'); await page.goto(`${base}?q=low`); await page.waitForFunction(() => window.__bench, null, { timeout: 60000 });
    if (CFG) await page.evaluate(async (id) => { __game.start(false); __bench.SAVE.walls = __bench.SAVE.memory = false; await __bench.apply(__bench.CONFIGS[id]); __bench.goTo([90, 66, 0], [90, 2, 80]); }, CFG);
    else await page.evaluate(async ([stair, pass]) => { __game.start(false); __bench.SAVE.walls = __bench.SAVE.memory = false; await __bench.apply(__bench.CONFIGS.LGB); if (stair !== 'nu') { __bench.stair(stair, 'stof'); __bench.arrival(pass); } __bench.goTo([90, 66, 0], [90, 2, 80]); }, [stair, pass]);
  } else {
    await page.goto(base + '?autotest=1&field=0');
    await page.evaluate((p) => {
      localStorage.setItem('fehluwe.save', JSON.stringify({ version: 4, scene: 'estate', inventory: [], flags: { leftHome: true }, unlocked: [], open: {}, player: { home: null, estate: { ...p, yaw: 0, pitch: 0 } } }));
      localStorage.setItem('fehluwe.settings', JSON.stringify({ quality: 'low' }));
    }, R.pose);
    await page.reload();
    await page.click('[data-cont]');
    await page.waitForFunction(() => window.__game?.world?.id === 'estate', null, { timeout: 120000 });
    await page.waitForTimeout(1500); // tree LODs settle on the player's position
  }
  const res = await page.evaluate((R) => {
    const g = window.__game; g.running = false;
    const sc = g.world.scene; sc.updateMatrixWorld(true);
    const [w, e, s, n] = R.nearHall ?? R.near, X0 = R.x0 - w, X1 = R.x0 + R.nx * R.dx + e, Z0 = R.z0 - s, Z1 = R.z0 + R.nz * R.dz + n;
    const solid = [], soft = [];
    const tri = (dst, a) => {
      if (Math.max(a[0], a[3], a[6]) < X0 || Math.min(a[0], a[3], a[6]) > X1) return;
      if (Math.max(-a[2], -a[5], -a[8]) < Z0 || Math.min(-a[2], -a[5], -a[8]) > Z1) return;
      for (let i = 0; i < 9; i++) dst.push(a[i]);
    };
    const a = new Float32Array(9);
    const emit = (dst, geo, m, from, to) => {
      const p = geo.attributes.position, ix = geo.index, E = m.elements;
      for (let i = from; i < to; i += 3) {
        for (let k = 0; k < 3; k++) {
          const v = ix ? ix.getX(i + k) : i + k, x = p.getX(v), y = p.getY(v), z = p.getZ(v);
          a[k * 3] = E[0] * x + E[4] * y + E[8] * z + E[12]; a[k * 3 + 1] = E[1] * x + E[5] * y + E[9] * z + E[13]; a[k * 3 + 2] = E[2] * x + E[6] * y + E[10] * z + E[14];
        }
        tri(dst, a);
      }
    };
    sc.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material)) return;
      const m = o.material;
      if (!m.visible || m.transparent || !/^Mesh(Lambert|Phong|Standard)Material$/.test(m.type)) return;
      for (let q = o; q; q = q.parent) if (q.userData.hit || q.userData.interactId || q.userData.fire) return; // doors, pickups, flames move
      const ch = o.userData.chunk ?? o.name ?? '';
      if (['grass', 'capSpots', 'caps'].includes(ch)) return; // ankle-high plants would only speckle the ground
      const prof = m.userData.surface, dst = prof === 'tree' || prof === 'foliage' ? soft : solid;
      const geo = o.geometry, M = o.matrixWorld.clone(), I = M.clone();
      if (o.isBatchedMesh) {
        o._instanceInfo.forEach((ii, id) => {
          if (!ii.active) return;
          const gi = o._geometryInfo[ii.geometryIndex]; if (!gi) return;
          o.getMatrixAt(id, I).premultiply(M); emit(dst, geo, I, gi.start, gi.start + gi.count);
        });
      } else {
        const cnt = geo.index ? geo.index.count : geo.attributes.position.count;
        if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); I.premultiply(M); emit(dst, geo, I, 0, cnt); }
        else emit(dst, geo, M, 0, cnt);
      }
    });
    const b64 = (arr) => { const u = new Uint8Array(new Float32Array(arr).buffer), parts = []; for (let i = 0; i < u.length; i += 32768) parts.push(String.fromCharCode.apply(null, u.subarray(i, i + 32768))); return btoa(parts.join('')); };
    return { solid: b64(solid), soft: b64(soft) };
  }, R);
  await browser.close();
  const f = (s) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
  return { solid: f(res.solid), soft: f(res.soft) };
}

function work() {
  const { R, A, B, out, valid, next, sky: skyF, open, shut, glow, CFG } = workerData;
  // the front door as a plane: what of the sky somebody sees through it is gone when it is shut
  const [DX0, DX1, DY1, DZ] = DOOR, thru = (x, y, z, d) => { if (!CFG || !d[2]) return false; const t = (-DZ - z) / d[2]; if (t <= 0) return false; const px = x + d[0] * t, py = y + d[1] * t; return px > DX0 && px < DX1 && py > 0 && py < DY1; };
  // 64 fixed directions over the sphere (spherical Fibonacci): the same set everywhere keeps the field smooth
  const N = 64, dirs = [];
  for (let i = 0; i < N; i++) { const y = 1 - (2 * i + 1) / N, r = Math.sqrt(1 - y * y), p = i * 2.399963; dirs.push([r * Math.cos(p), y, r * Math.sin(p)]); }
  // indoors the sky is a few small windows: 256 more directions over the upper hemisphere, or the daylight turns to noise
  const M = 256, more = [];
  for (let i = 0; i < M; i++) { const y = (i + 0.5) / M, r = Math.sqrt(1 - y * y), p = i * 2.399963 + 1; more.push([r * Math.cos(p), y, r * Math.sin(p)]); }
  const rad = Math.PI / 180, az = SUN_AZ * rad;
  const suns = SUN_EL.map((e) => [Math.sin(az) * Math.cos(e * rad), Math.sin(e * rad), -Math.cos(az) * Math.cos(e * rad)]);
  const subs = [[0, 0, 0], [-0.3, 0.25, 0.3], [0.3, -0.25, -0.3], [0.3, 0.25, 0.3], [-0.3, -0.25, -0.3]].slice(0, SUB);
  const hit = { t: 0, back: false, n: 0 };
  for (let j; (j = Atomics.add(next, 0, 1)) < R.ny * R.nz;) {
    const iy = Math.floor(j / R.nz), iz = j % R.nz;
    if (R.only && (iy >= R.only.y || iz < R.only.z[0] || iz >= R.only.z[1])) continue;
    const y = R.y0 + (iy + 0.5) * R.dy, z = -(R.z0 + (iz + 0.5) * R.dz);
    for (let ix = 0; ix < R.nx; ix++) {
      if (R.only && (ix < R.only.x[0] || ix >= R.only.x[1])) continue;
      const x = R.x0 + (ix + 0.5) * R.dx, o = (j * R.nx + ix) * 4;
      let occ = 0, sky = 0, dark = 0, back = 0, up = 0, roof = 0;
      for (const d of dirs) {
        const isUp = d[1] > 0, far = isUp ? 200 : RADIUS;
        trace(A, x, y, z, d[0], d[1], d[2], far, 0, hit);
        const t = hit.t;
        if (t < far && hit.back) back++;
        if (isUp && t >= far) roof += d[1]; // sky not blocked by something solid
        let w = t < RADIUS ? 1 - t / RADIUS : 0, s = t < far ? 0 : 1;
        trace(B, x, y, z, d[0], d[1], d[2], Math.min(t, isUp ? 60 : RADIUS), 1, hit); // foliage: partial, counted hits
        if (hit.n) { w = Math.max(w, hit.t < RADIUS ? 0.6 * (1 - hit.t / RADIUS) : 0); s *= Math.pow(0.6, Math.min(4, hit.n)); }
        occ += w;
        if (isUp) { sky += s * d[1]; if (!thru(x, y, z, d)) dark += s * d[1]; up += d[1]; }
      }
      const inside = back > N * 0.3;
      valid[o / 4] = inside ? 0 : 1;
      out[o] = q(1 - occ / N);
      if (!inside && roof / up < 0.35) for (const d of more) {
        trace(A, x, y, z, d[0], d[1], d[2], 200, 0, hit);
        up += d[1]; if (hit.t < 200) continue;
        trace(B, x, y, z, d[0], d[1], d[2], 60, 1, hit);
        const s = d[1] * Math.pow(0.6, Math.min(4, hit.n)); sky += s; if (!thru(x, y, z, d)) dark += s;
      }
      skyF[o / 4] = sky / up; shut[o / 4] = dark / up;
      // which neighbours (+x, +plan z, +y) light can pass to: walls (16 cm) are thinner than a voxel
      const FAR = [[1, 0, 0, R.dx], [0, 0, -1, R.dz], [0, 1, 0, R.dy]];
      for (let k = 0; k < 3; k++) { trace(A, x, y, z, FAR[k][0], FAR[k][1], FAR[k][2], FAR[k][3], 0, hit); if (hit.t >= FAR[k][3]) open[o / 4] |= 1 << k; }
      for (let k = 0; k < 2; k++) {
        const s = suns[k]; let lit = 0, cnt = 0;
        for (const p of subs) {
          const px = x + p[0] * R.dx, py = y + p[1] * R.dy, pz = z + p[2] * R.dz;
          trace(A, px, py, pz, s[0], s[1], s[2], 200, 0, hit);
          if (hit.t < 200 && hit.back && hit.t < 0.3) continue; // sub-sample started inside a wall
          cnt++;
          if (hit.t < 200) continue;
          trace(B, px, py, pz, s[0], s[1], s[2], 80, 1, hit);
          lit += Math.pow(0.55, Math.min(5, hit.n));
        }
        if (!cnt) valid[o / 4] = 0;
        out[o + 2 + k] = q(cnt ? lit / cnt : 0);
      }
      if (CFG && x > 85 && x < 95 && z < -84 && z > -104 && y < 6.4) { // the candles of the chandelier (hallRoom.ts CROWN), seen from five points in the voxel; the crown does not shade itself
        let see = 0, cnt = 0; for (const p of subs) { const px = x + p[0] * R.dx, py = y + p[1] * R.dy, pz = z + p[2] * R.dz;
          for (const [cx, cy, cz] of CANDLES) { const d = [cx - px, cy - py, cz - pz], l = Math.hypot(...d); trace(A, px, py, pz, d[0] / l, d[1] / l, d[2] / l, l, 0, hit); if (hit.t < 0.3 && hit.back) break; cnt++; const h = [px + d[0] / l * hit.t, py + d[1] / l * hit.t, pz + d[2] / l * hit.t]; if (hit.t >= l || (Math.hypot(h[0] - 90, h[2] + 90) < 1.15 && h[1] > 3.5)) see++; } }
        shut[R.nx * R.ny * R.nz + o / 4] = cnt ? see / cnt : 0;
      }
      if (glow && valid[o / 4]) for (const [k, L] of LAMPS.entries()) for (const [lx, ly, lz] of L) { const d = [lx - x, ly - y, -lz - z], l = Math.hypot(...d); if (l > 14) continue; trace(A, x, y, z, d[0] / l, d[1] / l, d[2] / l, l, 0, hit); if (hit.t >= l - 0.12) glow[k * R.nx * R.ny * R.nz + o / 4] += 1 / (0.35 + l * l); }
    }
  }
  parentPort.close();
}
function q(v) { return Math.round(Math.max(0, Math.min(1, v)) * 255); }

/**
 * Daylight that has bounced: steady diffusion through the open voxels, with the directly seen sky as the source. A blocked
 * neighbour returns 62 % of the light (plaster and wood), so light runs along rooms and through doorways but not through walls.
 */
function bounce(R, sky, open, valid, out) {
  const { nx, ny, nz } = R, n = nx * ny * nz, S = [1, nx, nx * nz], WALL = 0.62;
  let a = Float32Array.from(sky), b = new Float32Array(n);
  const todo = []; for (let i = 0; i < n; i++) if (valid[i] && sky[i] < 0.35) todo.push(i);
  const T = Int32Array.from(todo);
  for (let it = 0; it < 160; it++) {
    b.set(a);
    for (let j = 0; j < T.length; j++) {
      const i = T[j], v = a[i]; let s = 0;
      for (let k = 0; k < 3; k++) {
        const u = i + S[k], d = i - S[k];
        s += (open[i] >> k & 1) && u < n && valid[u] ? a[u] : v * WALL;
        s += d >= 0 && (open[d] >> k & 1) && valid[d] ? a[d] : v * WALL;
      }
      b[i] = Math.min(0.35, sky[i] * 0.9 + s / 6 * 0.985);
      if (b[i] < sky[i]) b[i] = sky[i];
    }
    [a, b] = [b, a];
  }
  for (let i = 0; i < n; i++) out[i * 4 + 1] = q((1 - Math.exp(-5 * a[i])) * 1.0068);
  return a;
}

/** Light of lamps after it left the first surface: what bounces between the walls, without what shines on them directly. 1 = the brightest spot. */
function leftover(R, src, open, valid) {
  const { nx, ny, nz } = R, n = nx * ny * nz, S = [1, nx, nx * nz], T = []; let a = new Float32Array(n), b = new Float32Array(n);
  for (let y = 0; y < R.only.y; y++) for (let z = R.only.z[0]; z < R.only.z[1]; z++) for (let x = R.only.x[0]; x < R.only.x[1]; x++) { const i = (y * nz + z) * nx + x; if (valid[i]) T.push(i); }
  for (let it = 0; it < 90; it++) { for (const i of T) { const v = a[i]; let s = 0; for (let k = 0; k < 3; k++) { const u = i + S[k], d = i - S[k]; s += (open[i] >> k & 1) && valid[u] ? a[u] : v * 0.62; s += (open[d] >> k & 1) && valid[d] ? a[d] : v * 0.62; } b[i] = src[i] * 0.05 + s / 6 * 0.985; } [a, b] = [b, a]; }
  let max = 0; for (const i of T) { a[i] = Math.max(0, a[i] - src[i] * 0.05); } const L = T.map((i) => a[i]).sort((p, q) => q - p); max = L[Math.floor(L.length * 0.0005)]; console.log('lamps left in the air: max', max.toFixed(4)); for (const i of T) a[i] = Math.min(1, a[i] / max); return a;
}

/** Voxels inside walls / soil take the average of their valid neighbours (4 rounds), so filtering never pulls in solid black. */
function dilate(R, out, valid) {
  const { nx, ny, nz } = R, id = (x, y, z) => (y * nz + z) * nx + x;
  for (let round = 0; round < 4; round++) {
    const fix = [];
    for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
      const i = id(x, y, z); if (valid[i]) continue;
      const s = [0, 0, 0, 0]; let n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy, Z = z + dz; if (X < 0 || Y < 0 || Z < 0 || X >= nx || Y >= ny || Z >= nz) continue;
        const k = id(X, Y, Z); if (!valid[k]) continue;
        n++; for (let c = 0; c < 4; c++) s[c] += out[k * 4 + c];
      }
      if (n) fix.push([i, s.map((v) => v / n)]);
    }
    for (const [i, s] of fix) { valid[i] = 1; for (let c = 0; c < 4; c++) out[i * 4 + c] = Math.round(s[c]); }
  }
}
function pack(R, out) {
  const n = R.nx * R.ny * R.nz, p = new Uint8Array(n * 4);
  for (let c = 0, o = 0; c < 4; c++) for (let i = 0; i < n; i++, o++) {
    const v = Math.round(out[i * 4 + c] / 255 * 63), l = i % R.nx ? Math.round(out[(i - 1) * 4 + c] / 255 * 63) : 0;
    p[o] = (v - l) & 255;
  }
  return p;
}

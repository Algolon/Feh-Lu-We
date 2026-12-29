// VIS-05G: breaks the start of the test version and of the phone measurement on purpose, and checks that the page always says what is wrong.
//   node scripts/meting-check.mjs DIR [case ...]      DIR: a built folder with meting.html (or index.html)
// Never call evaluate() before a case that is about sound: Playwright counts it as a tap. The page talks through the console instead.
import http from 'node:http'; import { readFileSync, existsSync } from 'node:fs'; import { join, extname } from 'node:path'; import { chromium } from 'playwright-core';
const [dir, ...only] = process.argv.slice(2), page = existsSync(join(dir, 'meting.html')) ? 'meting.html' : 'index.html', T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = (fault) => new Promise((ok) => { const s = http.createServer(async (q, r) => { const u = decodeURIComponent(q.url.split('?')[0]).slice(1), h = { 'access-control-allow-origin': '*', 'cache-control': 'no-store' };
  if (u === 'kader') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(`<body style="margin:0"><iframe sandbox="allow-scripts" style="border:0;width:100vw;height:100vh" src="http://localhost:${s.address().port}/${page}"></iframe>`); }
  for (const [k, v] of Object.entries(fault ?? {})) if (u.includes(k)) { if (v === 404) { r.writeHead(404, h); return r.end(); } if (v === 'hang') return; if (v === 'half') { const b = readFileSync(join(dir, u)); r.writeHead(200, { ...h, 'content-length': b.length }); return r.write(b.subarray(0, b.length >> 1)); } }
  try { const b = readFileSync(join(dir, u)); r.writeHead(200, { ...h, 'content-type': T[extname(u)] ?? 'application/octet-stream' }); r.end(b); } catch { r.writeHead(404, h); r.end(); } }).listen(0, () => ok(s)); });
const button = /meting/.test(page) ? 'Start de meting' : 'Eerst rondlopen';
/** name: [faults of the server, what the page itself lacks, expected words on the screen, limit in seconds, tap or not, words that have to stand in the report] */
const CASES = {
  geluid: [null, () => { const R = AudioContext.prototype.resume; AudioContext.prototype.resume = function () { return new Promise(() => {}); }; void R; }, /Eerste gebruik|Wandeling|KLAAR/, 70, true],
  script: [{ '.js': 404 }, null, /Het laden is gestopt.*spelbestand/s, 8, false, /kon niet worden geladen/],
  scripthangt: [{ '.js': 'hang' }, () => { window.__bootScale = 0.1; }, /Dit duurt langer|Het laden is gestopt/, 12, false],
  weg: [{ 'forged': 404 }, null, /Het laden is gestopt.*forged/s, 25, true, /fout 404/],
  hangt: [{ 'soft-': 'hang' }, () => { window.__bootScale = 0.12; }, /Het laden is gestopt.*soft-.*komt niet binnen/s, 40, true, /poging 2/],
  half: [{ 'wood-low': 'half' }, () => { window.__bootScale = 0.12; }, /Het laden is gestopt/, 40, true, /wood-low/],
  webgl: [null, () => { HTMLCanvasElement.prototype.getContext = function () { return null; }; }, /Het laden is gestopt/, 15, true],
  verloren: [null, () => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (...a) { const g = o.apply(this, a); if (g && this.id === 'game' && !window.__x) { window.__x = 1; setTimeout(() => g.getExtension('WEBGL_lose_context').loseContext(), 2500); } return g; }; }, /Het laden is gestopt.*tekenvlak/s, 45, true, /tekenvlak verloren/],
  ...(/meting/.test(page) ? { verlorenlater: [null, () => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (...a) { const g = o.apply(this, a); if (g && this.id === 'game' && !window.__x) { window.__x = 1; setTimeout(() => g.getExtension('WEBGL_lose_context').loseContext(), 24000); } return g; }; }, /Het laden is gestopt.*tekenvlak/s, 90, true, /tekenvlak verloren/] } : {}), // in the middle of measuring
  // PERF-02: a swap that never ends keeps what came before it, and the page goes on
  ...(/meting/.test(page) ? { wissel: [null, null, /MT Geheugenwissel klaar.*6\. Vernieuwd\n[\d,]+ s/s, 260, 'Alleen de geheugenwissel'], wisselhangt: [null, () => { const o = window.setTimeout; WebGL2RenderingContext.prototype.fenceSync = ((f) => function (...a) { window.__n = (window.__n ?? 0) + 1; const s = f.apply(this, a); if (window.__n === 4) window.__s = s; return s; })(WebGL2RenderingContext.prototype.fenceSync); WebGL2RenderingContext.prototype.clientWaitSync = ((f) => function (s, ...a) { return s === window.__s ? this.TIMEOUT_EXPIRED : f.call(this, s, ...a); })(WebGL2RenderingContext.prototype.clientWaitSync); void o; }, /MT Geheugenwissel klaar.*3\. Huidig spel\n[\d,]+ s.*4\. Vernieuwd\ngestopt: na 60 seconden nog bezig met wachten op de videokaart/s, 300, 'Alleen de geheugenwissel'] } : {}),
  licht: [{ 'manor': 404 }, null, /meting/.test(page) ? /Het laden is gestopt.*lichtveld/s : /KLAAR/, 200, true, /manor[^}]*fout 404/],
  belofte: [null, () => { window.__bootScale = 0.12; const o = window.createImageBitmap; let n = 0; window.createImageBitmap = (...a) => (++n === 2 ? new Promise(() => {}) : o(...a)); }, /Het laden is gestopt.*kwam niet verder/s, 40, true],
  opslag: [null, () => { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { get() { throw new DOMException('dicht'); } }); }, /Eerste gebruik|Wandeling|KLAAR/, 70, true],
};
let bad = 0; const one = async (name) => {
  const [fault, init, want, limit, tap, inReport] = CASES[name], s = await server(fault), b = await chromium.launch({ executablePath: process.env.CHROME || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const p = await b.newPage({ viewport: { width: 300, height: 420 } }); let seen = ''; const all = []; p.on('console', (m) => { if (m.text().startsWith('BOOT ')) { seen = m.text().slice(5); all.push(seen); } });
    if (init) await p.addInitScript(init); await p.addInitScript(() => { let was = ''; setInterval(() => { const o = document.getElementById('boot'), g = document.getElementById('mt'), t = o && !o.hidden ? o.innerText : window.__game?.world && (!g || g.hidden) ? 'KLAAR' : / klaar/.test(g?.innerText ?? '') ? 'MT ' + g.innerText : ''; if (t && t !== was) console.log('BOOT ' + (was = t)); }, 300); });
    const t0 = Date.now(); await p.goto(`http://127.0.0.1:${s.address().port}/kader`, { waitUntil: 'commit' }); if (tap) { const f = await (async () => { while (!p.frames()[1]) await wait(50); return p.frames()[1]; })(), k = f.getByRole('button', { name: typeof tap === 'string' ? tap : button }); await k.waitFor({ timeout: 15000 }); await k.click(); }
    while (Date.now() - t0 < limit * 1000 && !want.test(seen)) await wait(200); const s1 = ((Date.now() - t0) / 1000).toFixed(1); let ok = want.test(seen), more = '';
    if (ok && inReport) { const r = JSON.stringify(await p.frames()[1].evaluate(() => window.__boot.report())); if (!inReport.test(r)) { ok = false; more = r.slice(0, 600); } }
    if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/${name}.png`, timeout: 4000 }).catch(() => {});
    console.log(ok ? 'ok  ' : 'FOUT', name, `${s1} s`, JSON.stringify(seen.slice(0, 170)), more); if (!ok) bad++;
  } catch (e) { bad++; console.log('FOUT', name, e.message.slice(0, 200)); } finally { await b.close(); s.closeAllConnections(); s.close(); }
};
const list = only.length ? only : Object.keys(CASES), workers = Array.from({ length: +(process.env.JOBS || 3) }, async () => { while (list.length) await one(list.shift()); }); await Promise.all(workers); process.exit(bad ? 1 : 0);

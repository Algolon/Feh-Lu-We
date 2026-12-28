// REL-01: one test copy of the game as it would go live, made from any commit, without touching production, GitHub or this working folder.
//   node scripts/staging.mjs [commit or branch] [--base /Feh-Lu-We/] [--out dist-staging] [--check] [--serve [port]]
// Both editions. Three things differ from a release, all of them checked while building: saves under a name of their own, a mark on the start screen, and
// the lighting of the live game on whatever address it stands (the live game switches it on by looking at its own address).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, loadConfigFromFile, mergeConfig } from 'vite';

const ROOT = fileURLToPath(new URL('..', import.meta.url)), A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf(n); return i < 0 ? null : A[i + 1] && !A[i + 1].startsWith('--') ? A[i + 1] : d; };
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' }).trim(), used = new Set(['--base', '--out', '--serve'].map((n) => A.indexOf(n) + 1).filter((i) => i > 0));
const ref = A.find((a, i) => !a.startsWith('--') && !used.has(i)) ?? 'HEAD', base = opt('--base', '/Feh-Lu-We/') ?? '/Feh-Lu-We/', out = resolve(ROOT, opt('--out', 'dist-staging') ?? 'dist-staging'), sha = git('rev-parse', '--short', `${ref}^{commit}`);
if (!/^\/([\w.-]+\/)*$/.test(base)) throw new Error('--base moet met / beginnen en eindigen');
if (existsSync(out) && !existsSync(join(out, 'staging.json')) && readdirSync(out).length) throw new Error(`${out} bestaat al en is geen eerdere proefversie; kies een andere --out`);

/** [file, what is there, what a test copy has instead] — each must be found exactly once, or the build stops: a silent miss would mix a test with a real save. */
const SWAP = [
  ['src/core/state.ts', "FAMILY_EDITION ? 'fehluwe.family' : 'fehluwe'", "FAMILY_EDITION ? 'fehluwe.proef.family' : 'fehluwe.proef'"],
  ['src/world/stableLighting.ts', "location.pathname === '/Feh-Lu-We/' ||", 'true ||'],
];
const done = new Set(), staging = (dir) => ({
  name: 'proefversie', enforce: 'pre',
  transform(code, id) { const hit = SWAP.filter(([f]) => id.split('?')[0] === join(dir, f)); for (const [f, a, b] of hit) { if (code.split(a).length !== 2) throw new Error(`${f}: "${a}" staat er niet precies één keer`); code = code.replace(a, b); done.add(f); } return hit.length ? { code, map: null } : null; },
  transformIndexHtml: (html) => html.replace(/\/Feh-Lu-We\//g, base).replace('</head>', '<meta name="robots" content="noindex,nofollow"></head>').replace('<title>', '<title>PROEF · ').replace('</body>', `<div style="position:fixed;left:50%;top:0;transform:translateX(-50%);z-index:9;padding:2px 10px;font:12px system-ui;color:#fff;background:#7a2e22;pointer-events:none;border-radius:0 0 6px 6px">Proefversie ${sha}</div></body>`),
});

const dir = mkdtempSync(join(tmpdir(), 'flw-proef-')), tree = join(dir, 'bron');
try {
  git('worktree', 'add', '--detach', '--quiet', tree, sha); symlinkSync(join(ROOT, 'node_modules'), join(tree, 'node_modules'));
  const same = git('diff', '--stat', sha, 'HEAD', '--', 'package-lock.json'); if (same) console.log('let op: package-lock.json van deze versie verschilt van de geïnstalleerde pakketten');
  const cwd = process.cwd(); process.chdir(tree); const own = await loadConfigFromFile({ command: 'build', mode: 'production' }, join(tree, 'vite.config.ts'), tree); // its build number is that of the commit
  await build(mergeConfig(own.config, { configFile: false, root: tree, base, logLevel: 'warn', plugins: [staging(tree)], build: { outDir: out, emptyOutDir: true } })); process.chdir(cwd);
  for (const [f] of SWAP) if (!done.has(f)) throw new Error(`${f} zit niet in de bouw`);
} finally { try { git('worktree', 'remove', '--force', tree); } catch { /* never made */ } rmSync(dir, { recursive: true, force: true }); }

const files = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : [p]; }), list = Object.fromEntries(files(out).sort().map((p) => [p.slice(out.length + 1), createHash('sha256').update(readFileSync(p)).digest('hex').slice(0, 16)]));
writeFileSync(join(out, 'staging.json'), JSON.stringify({ commit: git('rev-parse', sha), onderwerp: git('log', '-1', '--format=%s', sha), gemaakt: new Date().toISOString(), base, bestanden: list }, null, 1));
console.log(`proefversie van ${sha} in ${out}: ${Object.keys(list).length} bestanden, ${(files(out).reduce((n, p) => n + statSync(p).size, 0) / 1e6).toFixed(1)} MB`);

const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wasm': 'application/wasm' };
const serve = (port) => new Promise((ok) => { const s = createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, 'http://x').pathname); let p = u.startsWith(base) ? resolve(out, u.slice(base.length)) : ''; if (p && existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html'); if (!p.startsWith(out) || !existsSync(p)) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPE[extname(p)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(readFileSync(p)); }); s.listen(port, process.env.HOST ?? '127.0.0.1', () => ok(s)); });

if (A.includes('--check')) {
  const { chromium } = await import('playwright-core'), s = await serve(0), url = `http://127.0.0.1:${s.address().port}${base}`, b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
  const say = (ok, t) => { console.log(ok ? '  goed ' : '  FOUT ', t); if (!ok) bad++; };
  // the game saves when it is put away: 'pagehide'
  await Promise.all([['volledige editie', '', 'fehluwe.proef.save'], ['familie-editie', 'game/', 'fehluwe.proef.family.save']].map(async ([name, path, key]) => {
    const p = await b.newPage({ viewport: { width: 640, height: 360 } }), wrong = []; p.on('pageerror', (e) => wrong.push(String(e))); p.on('response', (r) => { if (r.status() >= 400) wrong.push(`${r.status()} ${r.url()}`); });
    await p.goto(url + path); await p.evaluate(() => localStorage.setItem('fehluwe.save', 'van het echte spel')); const start = p.locator('#start .btn.primary').first(); await start.waitFor({ timeout: 40000 }); say(await p.getByText(`Proefversie ${sha}`).isVisible(), `${name}: herkenbaar als proef`);
    await start.click(); await p.waitForFunction((k) => { dispatchEvent(new Event('pagehide')); return localStorage.getItem(k); }, key, { timeout: 45000, polling: 500 }).catch(() => {}); const K = await p.evaluate(() => Object.keys(localStorage)); say(K.includes(key), `${name}: bewaart onder ${key}`);
    say((await p.evaluate(() => localStorage.getItem('fehluwe.save'))) === 'van het echte spel', `${name}: het echte spel blijft onaangeraakt`); say(!wrong.length, `${name}: geen fouten ${wrong.slice(0, 2).join(' | ')}`); await p.close();
  }));
  await b.close(); s.close(); if (bad) process.exitCode = 1;
}
if (A.includes('--serve')) { const port = Number(opt('--serve', 4600)) || 4600; await serve(port); console.log(`http://localhost:${port}${base}  en  http://localhost:${port}${base}game/   (HOST=0.0.0.0 voor een telefoon in hetzelfde netwerk)`); }

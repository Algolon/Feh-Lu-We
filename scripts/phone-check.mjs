// VIS-04B: was what was measured on a phone really what it says? Plays a saved measurement back and compares.
//   node scripts/phone-check.mjs RESULT.json [...]      REVIEW_URL = a build of the SAME commit (the check says so when it is not)
// A result is what "Bewaar voor Claude" or "Kopieer" gives. For every round the named variant is put up here, at the same picture size and with the
// same settings, and the triangles and draw calls at the same places are counted. They belong to the variant, not to the device: another number means that
// something else stood there. Then: disturbed? the same settings in every round? did the phone slow down on the way? Exit 1 when a result cannot be used.
import { chromium } from 'playwright-core';
import { readFileSync } from 'node:fs';
const DRIFT = 0.15, SLACK = 0.02; // a phone that needs 15 % more or less for the same picture at the end was not steady; 2 % triangles for doors and fire
const files = process.argv.slice(2), url = process.env.REVIEW_URL ?? 'http://localhost:4180/'; if (!files.length) { console.error('give one or more saved measurements'); process.exit(2); }
const b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
const pct = (x) => `${(x * 100).toFixed(1)}%`;
for (const f of files) {
  const j = JSON.parse(readFileSync(f, 'utf8')), r = typeof j.json === 'string' ? JSON.parse(j.json) : j, t = r.toestel ?? {}, say = (ok, s) => { if (ok === false) bad++; console.log(`  ${ok === false ? 'FOUT' : ok === null ? 'LET OP' : 'goed'}  ${s}`); };
  console.log(`${f}: ${r.soort}, ${r.datum}, build ${r.build}`);
  console.log(`  ${t.gpu}, ${t.resolution} punten, scherpte ${t.gameDpr} van ${t.screenDpr}, stand ${t.quality}, zachte randen ${t.antialias ? 'aan' : 'uit'}, schaduw ${t.shadows ? 'aan' : 'uit'}`);
  say(!r.probleem, r.probleem || 'niet onderbroken');
  // the rounds, whatever the kind of test: [variant, places]
  const rounds = r.rondes?.[0]?.plekken ? r.rondes.map((x) => [x.versie ?? r.cfg, x.plekken, x]) : r.rijen ? r.rijen.map((x) => [r.cfg, x.plekken, x]) : r.begin ? [[r.cfg, [r.begin, r.eind], {}]] : [];
  if (!rounds.length) { say(null, 'dit soort meting telt geen driehoeken per plek: de variant is niet na te gaan'); continue; }
  if (rounds.some(([id]) => !id)) { say(null, `deze meting noemt de variant alleen bij naam (${r.versie}): gemaakt voor VIS-04B`); continue; }
  const [w, h] = t.beeld ?? String(t.resolution).split('×').map((v) => Math.round(v / (t.gameDpr || 1))), p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(`${url}?q=${t.quality ?? 'low'}&dpr=1`); await p.waitForFunction(() => window.__bench, null, { timeout: 60000 }); await p.evaluate(() => __game.start(false));
  const build = await p.evaluate(() => window.__bench.BUILD ?? ''); const same = build === r.build; if (!same) say(null, `andere build hier (${build || 'onbekend'}): bouw eerst die van de meting; verschillen hieronder zeggen anders niets over de telefoon`);
  for (const id of [...new Set(rounds.map(([x]) => x))]) {
    const names = [...new Set(rounds.filter((x) => x[0] === id).flatMap((x) => x[1].map((q) => q.spot)))];
    const here = await p.evaluate(async ([id, names]) => { const B = window.__bench; await B.apply(B.CONFIGS[id]); return Object.fromEntries(names.map((n) => { const s = B.SPOTS.find((q) => q.name === n); if (!s) return [n, null]; B.goTo(s.at, s.look); B.goTo(s.at, s.look); const i = window.__game.renderer.info.render; return [n, [i.triangles, i.calls]]; })); }, [id, names]);
    for (const [k, [, places]] of rounds.map((x, i) => [i + 1, x]).filter(([, x]) => x[0] === id)) { const off = places.filter((q) => here[q.spot]).map((q) => [q.spot, q.tris / here[q.spot][0] - 1, q.calls - here[q.spot][1]]), worst = off.reduce((a, x) => (Math.abs(x[1]) > Math.abs(a[1]) ? x : a), ['', 0, 0]);
      say(Math.abs(worst[1]) <= SLACK || (same ? false : null), `ronde ${k}: ${id}, ${off.length} plekken, grootste verschil ${pct(worst[1])} driehoeken, ${worst[2]} tekenopdrachten${worst[0] ? ` (${worst[0]})` : ''}`); }
  }
  // the same variant and settings twice in one test: how steady was the phone?
  const key = ([id, , x]) => `${id}|${x.dpr ?? ''}|${x.aa ?? ''}|${x.schaduw ?? ''}`, seen = new Map(); let drift = 0;
  for (const x of rounds) { const ms = x[1].reduce((s, q) => s + q.ms, 0), was = seen.get(key(x)); if (was) drift = Math.max(drift, Math.abs(ms / was - 1)); else seen.set(key(x), ms); }
  if (r.soort === 'duurtest') drift = Math.abs(r.eind.ms / r.begin.ms - 1);
  say(r.soort === 'duurtest' ? null : drift <= DRIFT, r.soort === 'duurtest' ? `na afloop ${pct(r.eind.ms / r.begin.ms - 1)} tijd per beeld erbij: dat is hier de uitkomst` : `dezelfde versie twee keer gemeten: ${pct(drift)} verschil${drift > DRIFT ? '; te onrustig om versies te vergelijken, laat het toestel afkoelen en meet opnieuw' : ''}`);
  await p.close();
}
await b.close(); process.exit(bad ? 1 : 0);

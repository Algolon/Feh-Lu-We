// VIS-04A: looks for objects that stand in each other, hang in the air or would fall over, in the living room or the hall. (review build)
//   node scripts/believe.mjs [LEP|LEA|HD] [out.json]     REVIEW_URL     exit 1 when something is found that is not on the list of joints
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { believe } from './believe-core.mjs';
/** Overlaps that a joiner, a gardener or gravity made: pattern, pattern, deepest that is still that joint (m), why. */
export const JOINTS = [
  [/^(linde|aspidistra|varen)$/, /^pot$/, 0.06, 'steel in de aarde'], [/^(droogboeket|los)$/, /^(kruik|los)$/, 0.08, 'takken in de hals van een kruik'],
  [/^zacht/, /^(zacht.*|sofaL|chair|nook)$/, 0.022, 'vulling en bekleding geven mee'], [/^(chair|sofaL|stool|low|side)$/, /^kleed$/, 0.016, 'poot in de pool van het kleed'], [/^los$/, /^side$/, 0.026, 'oor van de beker over de rand'],
  // VIS-05: the hall
  [/^plant$/, /^pot$/, 0.06, 'steel in de aarde'], [/^(takken|stok|paraplu)$/, /^(kruik|stok)$/, 0.135, 'in de hals van een kruik, die als vol telt'], [/^kapstok$/, /^hoed$/, 0.085, 'hoed over de knop'], [/^loper$/, /^huis$/, 0.06, 'loper om de neus van de trede'], [/^kroon$/, /^huis$/, 0.05, 'stang in de balk'], [/^(jas|sjaal|hoed)$/, /^(kapstok|jas|sjaal)$/, 0.05, 'lus om de haak, stof tegen stof'], [/^(bank|wandtafel|kapstok|wandlamp|lijst|kroon|hanglantaarn)$/, /^huis$/, 0.03, 'tegen of in de wand, aan de balk'],
  [/^pijpenstro$/, /^kruik$/, 0.135, 'in de hals van een kruik, die als vol telt'], [/^huis$/, /^strohoed$/, 0.085, 'hoed over de knop van de haaklijst'], // VIS-06
  [/^gordijn$/, /^roede$/, 0.05, 'haak in de plooiband'], // VIS-04B: curtains are objects like any other
];
/** What the house is made of: these meet by design and nothing has to carry them. */
const HOUSE = /^(haard|breast|dado\d|beam\d|joist|pillar|leaf|nook|window|curtain\d|roede|boards|plafond|huis)$/, HANG = new RegExp(`${HOUSE.source}|^(kleed|droogboeket|vloerkleed|loper|jas|sjaal|hoed|kapstok|wandlamp|lijst|kroon|hanglantaarn)$`);
const [cfg = 'LEA', out = ''] = process.argv.slice(2), b = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } });
await p.goto(`${process.env.REVIEW_URL ?? 'http://localhost:4180/'}?q=low&dpr=1`); await p.waitForFunction(() => window.__bench, null, { timeout: 60000 }); await p.evaluate(() => __game.start(false));
const raw = await p.evaluate(async (cfg) => { const B = window.__bench; B.PLACED.on = true; B.PLACED.list.length = 0; await B.apply(B.CONFIGS[cfg]); const V = B.THREE.Vector3, all = [];
  for (const { name, P, at: [x, y, z, yaw], m: placed } of B.PLACED.list) { const by = new Map(), m = new B.THREE.Matrix4().makeRotationY(-yaw).setPosition(x, y, -z); if (placed) m.fromArray(placed); // three: z = − plan z
    for (const q of P) { const g = q.g.index ? q.g.toNonIndexed() : q.g, k = q.g.userData.part ?? '', a = g.attributes.position; let l = by.get(k); if (!l) by.set(k, (l = [])); const v = new V(); for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m); l.push(v.x, v.y, v.z); } }
    for (const [k, pos] of by) all.push({ name: k ? `zacht: ${k}` : name, pos: btoa(Array.from(new Uint8Array(Float32Array.from(pos).buffer), (c) => String.fromCharCode(c)).join('')) }); } return all; }, cfg); await b.close(); const HAL = /^[HV]/.test(cfg);
const count = new Map(), objects = raw.map(({ name, pos }) => { const b = Buffer.from(pos, 'base64'), P = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); let lo = 1e9; for (let i = 1; i < P.length; i += 3) lo = Math.min(lo, P[i]); const n = (count.get(name) ?? 0) + 1; count.set(name, n); return { name, pos: P, thin: /throw|^blanket$/.test(name), house: HOUSE.test(name), hangs: HANG.test(name) || lo > 1.2 }; }).filter((o) => !/^(boards.*|floor)$/.test(o.name) && o.pos.length && (!HAL || o.name !== 'huis' || o.pos.length < 9 * 6e4));
const t = Date.now(), F = believe(objects, { floor: 0.158, allow: JOINTS, walls: HAL ? null : [72.425, 84.915, -93.915, -80.425] }), bad = F.filter((f) => !f.allowed); if (out) writeFileSync(out, JSON.stringify(F, null, 1));
console.log(cfg, objects.length, 'objects', Math.round(objects.reduce((n, o) => n + o.pos.length / 9, 0) / 1e3) + 'k triangles', Date.now() - t, 'ms;', bad.length, 'findings,', F.length - bad.length, 'joints'); for (const f of bad.sort((a, b) => b.mm - a.mm)) console.log(f.kind.padEnd(9), String(f.mm).padStart(4), 'mm', f.a, f.b ? `in ${f.b}` : '', [f.at[0], f.at[1], -f.at[2]].join(' ')); process.exit(bad.length ? 1 : 0);

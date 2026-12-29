// PERF-01 — the one phone measurement: one tap, one answer to every open question about a phone. (VIS-05G had a quick and a long one; two buttons meant two results that could not be compared.)
//   A   the current version        V6D  hall, living room, back hall and landing renewed, with every saving
// It first proves on this very phone that it can see too few pictures and too heavy a card (review/proof.ts), then measures. A page of its own (vite.meting.config.ts), nothing of it in the game.
// Every round is kept at once, on this device and (inside Claude) in the page's storage: a phone that puts the page away loses one round, not the measurement.
import '../ui/style.css';
import './meting.css';
import { BUILD, Game } from '../core/game';
import { defaultState, SAVE_KEY, SETTINGS_KEY, storage } from '../core/state';
import { apply, CONFIGS, device, draw, goTo, memory, nap, pause, prepare, quality, resume, SAVE, SPOTS, type Cfg } from './bench';
import { boot } from './boot';
import { laps, phoneRound, type PhoneRound, type Walk } from './phone';
import { doubts, Fences, selfcheck, surface as surfaceOf, type Selfcheck } from './proof';
import { Awake, swapTest, type Swap } from './swaps';
import { pageScreen, undisturbed, Watch } from './watch';

type Id = 'A' | 'V6D';
/** Soft edges belong to the drawing surface, so another value of `aa` needs a new page; rounds with the same value stand together. */
export interface Plan { naam: string; cfg: Id; aa: boolean; dpr: number; /** as the game's High: shadows, four lamps */ hoog?: boolean; turn?: boolean; /** seconds of walking on after it */ duur?: number; /** first the proof that the measurement sees what it has to see */ proef?: boolean; /** what another sharpness costs at the moment it changes */ schakel?: boolean; /** old and new in turn, four times: does memory come back */ wissel?: boolean; /** nothing but that */ alleen?: boolean }
const NEW = 'Vernieuwd', FULL: Plan[] = [
  { naam: 'Huidig spel, scherpte 1', cfg: 'A', aa: false, dpr: 1, proef: true }, { naam: `${NEW}, scherpte 1`, cfg: 'V6D', aa: false, dpr: 1, turn: true, wissel: true },
  { naam: `${NEW}, scherpte 1,5 en zachte randen`, cfg: 'V6D', aa: true, dpr: 1.5, turn: true }, { naam: `${NEW}, scherpte 2 en zachte randen`, cfg: 'V6D', aa: true, dpr: 2, turn: true, schakel: true },
  { naam: `${NEW}, scherpte 1,5 met schaduwen`, cfg: 'V6D', aa: true, dpr: 1.5, hoog: true }, { naam: `${NEW}, scherpte 1,5 na alles, en dan twee minuten door`, cfg: 'V6D', aa: true, dpr: 1.5, duur: 120 },
];
const PLANS = { volledig: { titel: 'Telefoonmeting', rondes: FULL }, wissel: { titel: 'Geheugenwissel', rondes: [{ naam: 'Geheugenwissel', cfg: 'A', aa: false, dpr: 1, wissel: true, alleen: true }] as Plan[] } };
type Kind = keyof typeof PLANS;
type Row = PhoneRound & { naam: string; laps?: Walk[]; memoryEnd?: object; /** kept apart by kind, see stock() */ voorraad?: object; schakel?: object[]; twijfel: string[] };
interface Memo { id: string; soort: Kind; at: number; rows: Row[]; bad: object[]; /** goes on by itself after the reload it asked for */ door: boolean; build: string; tries: number; duur: number; proef?: Selfcheck; /** old and new in turn */ wissel?: Swap[]; accu?: (number | null)[] }

const KEY = 'flw.meting';
const read = (): Memo | null => { for (const get of [() => window.name, () => localStorage.getItem(KEY)]) try { const m = JSON.parse(get() || 'null') as Memo; if (m?.id && m.rows && m.soort in PLANS) return m; } catch { /* the next place */ } return null; };
const write = (m: Memo | null) => { const s = m ? JSON.stringify(m) : ''; window.name = s; try { if (s) localStorage.setItem(KEY, s); else localStorage.removeItem(KEY); } catch { /* window.name is enough for a reload */ } };
let memo = read(); if (memo && memo.build !== BUILD) { write(null); memo = null; }
const next = (m: Memo) => PLANS[m.soort].rondes.filter((r) => r.dpr <= Math.max(1, devicePixelRatio))[m.rows.length] as Plan | undefined;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const screen$ = el('div'), page = el('div'); screen$.id = 'mt'; screen$.append(page); document.body.append(screen$);
const button = (t: string, sub: string, f: (b: HTMLButtonElement) => void, first = false) => { const b = el('button', first ? 'first' : '', t); b.type = 'button'; if (sub) b.append(el('span', '', sub)); b.onclick = () => f(b); return b; };
const inClaude = !!(window as unknown as { claude?: { use?: unknown } }).claude?.use;

let game: Game | null = null, surface = false;
/** The game, without its start screen, its sound or a first world: every round builds its own. */
async function open(p: Plan) {
  if (game && surface !== p.aa) { memo!.door = true; write(memo); location.reload(); await new Promise(() => {}); }
  if (!game) {
    boot.step('Bestanden ophalen', 25); await nap(30); quality.low = true; await boot.guard(prepare(CONFIGS.V6D)); // all of them now: nothing is fetched during a round
    { const gone = Object.entries(boot.state.files).filter(([, f]) => /fout|mislukt/.test(f.stand)).map(([k]) => k); if (gone.length) throw new Error(`${gone.join(', ')} ontbreekt of kwam niet over`); } // a file that a room can do without fails quietly there; a measurement can't
    boot.step('Tekenvlak maken', 20); await nap(30);
    storage.set(SETTINGS_KEY, JSON.stringify({ quality: 'low', muted: true })); storage.remove(SAVE_KEY);
    const canvas = document.getElementById('game') as HTMLCanvasElement, gl = canvas.getContext('webgl2', { alpha: true, depth: true, stencil: false, antialias: p.aa, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('deze browser geeft geen 3D-tekenvlak (WebGL 2)');
    surface = p.aa; const g = (game = new Game(canvas)), own = g.resize.bind(g); g.resize = () => { g.renderer.setPixelRatio(DPR); own(); };
    g.settings.quality = 'low'; g.settings.muted = true; g.audio.unlock = async () => {}; g.audio.resume = async () => {}; // a measurement makes no sound, and so never waits for permission to
    const s = (g.state = defaultState()); Object.assign(s, { scene: 'estate', flags: { leftHome: true }, clues: ['c.invitation'], inventory: ['invitation', 'torch', 'matches', 'notebook', 'frontKey'], unlocked: ['lock.door.front'] }); s.open = { 'door.front': true, 'door.entranceHall': true }; s.player.estate = { x: 90, y: 0, z: 62, yaw: 0, pitch: 0 };
    const load = g.loadScene.bind(g); g.loadScene = async () => {}; boot.step('Spel starten', 20); await boot.guard(g.start(false)); pause(g); g.loadScene = load; (window as unknown as { __game: Game }).__game = g;
  }
  return game!;
}
let DPR = 1;

/** Memory by kind. `berekend` follows from sizes, `geteld` comes from the renderer, `browser` is what the browser says of all its JavaScript, in coarse steps and not at every moment, and in a WebView of the whole app. They cannot be added up. */
function stock(g: Game) {
  const s = surfaceOf(g), px = s.buffer[0] * s.buffer[1], n = Math.max(1, s.samples), h = (performance as unknown as { memory?: { usedJSHeapSize: number; totalJSHeapSize: number; jsHeapSizeLimit: number } }).memory, i = g.renderer.info, files = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  return { berekend: { ...memory(g), tekenvlakMB: +((px * (n > 1 ? n * 8 + 4 : 8) + px * 4) / 1e6).toFixed(1) }, geteld: { geometrie: i.memory.geometries, texturen: i.memory.textures, programmas: i.programs?.length ?? 0 }, browser: h ? { gebruiktMB: +(h.usedJSHeapSize / 1e6).toFixed(1), toegekendMB: +(h.totalJSHeapSize / 1e6).toFixed(1), grensMB: Math.round(h.jsHeapSizeLimit / 1e6), precies: !!self.crossOriginIsolated } : null, bestandenMB: +(files.reduce((a, f) => a + f.decodedBodySize, 0) / 1e6).toFixed(1), apparaatGB: (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? null };
}
const battery = async () => { try { const b = await (navigator as unknown as { getBattery?: () => Promise<{ level: number; charging: boolean }> }).getBattery?.(); return b ? b.level * (b.charging ? -1 : 1) : null; } catch { return null; } };
/** Old and new in turn (review/swaps.ts). Every finished swap is in the memo and in the technical information before the next one starts. */
async function swaps(g: Game, m: Memo, n: number) {
  const ids = Array.from({ length: n }, (_, i): Id => (i % 2 ? 'V6D' : 'A')), clock = new Awake(), gl = g.renderer.getContext() as WebGL2RenderingContext; pause(g); boot.thin(true);
  try { return await swapTest<Id>({ build: (id, part) => { SAVE.walls = SAVE.memory = id !== 'A'; return apply(g, CONFIGS[id], part); }, picture: () => { const f = new Fences(gl); draw(g); f.add(); return { done: () => { f.look(); return !f.pending; }, drop: () => f.drop() }; }, stock: () => stock(g), say: (t) => boot.step(t, 60), keep: (all) => { m.wissel = all; write(m); share(m); }, nap, clock, lost: () => !!boot.state.lost }, ids); } finally { clock.end(); boot.thin(false); }
}
/** What is known so far goes along with the technical information: also a measurement that does not get to its end has something to pass on. */
const share = (m: Memo) => boot.info({ uitslag: result(m, false) });
/** Another sharpness in the middle of the game: how long until the card has finished the first picture of the new size. */
async function sharper(g: Game, say: (t: string) => void) { say('Schakelen tussen scherptes'); goTo(g, SPOTS[2]); const out: object[] = [], was = DPR, gl = g.renderer.getContext() as WebGL2RenderingContext; for (const d of [1.5, 2, 1, 1.5, 1.25, 2]) { if (d > was) continue; const t = performance.now(); DPR = d; g.resize(); const u = performance.now(), f = new Fences(gl); draw(g); f.add(); while (f.pending && performance.now() - t < 3000) { await nap(1); f.look(); } out.push({ naar: d, omzetten: +(u - t).toFixed(1), eersteBeeld: +(performance.now() - t).toFixed(1) }); f.drop(); for (let i = 0; i < 8; i++) { draw(g); await new Promise(requestAnimationFrame); } } DPR = was; g.resize(); return out; }

async function measure() {
  const m = memo!; (m.accu ??= [])[0] ??= await battery(); const w0 = window as unknown as { __result?: object }, plan = PLANS[m.soort].rondes.filter((r) => r.dpr <= Math.max(1, devicePixelRatio)); screen$.hidden = true; boot.title(PLANS[m.soort].titel); boot.thin(false);
  type Lock = { release(): Promise<void> }; const held: { lock: Lock | null } = { lock: null }; let on = true; const awake = async () => { if (on && !document.hidden) try { held.lock = await (navigator as unknown as { wakeLock?: { request(k: string): Promise<Lock> } }).wakeLock?.request('screen') ?? null; } catch { /* the owner keeps the screen on */ } };
  document.addEventListener('visibilitychange', awake); void awake(); let watch: Watch | null = null; const t0 = Date.now();
  try {
    for (let p = next(m); p; p = next(m)) {
      DPR = p.dpr; const g = await open(p), i = m.rows.length, c: Cfg = CONFIGS[p.cfg];
      g.settings.quality = p.hoog ? 'high' : 'low'; g.applyQuality(true); g.resize(); SAVE.walls = SAVE.memory = p.cfg !== 'A'; await nap(60); watch?.end(); watch = new Watch(pageScreen(() => device(g).resolution)); const w = watch, bad = () => { boot.beat(); return w.look() || (boot.state.lost ? 'tekenvlak verloren' : ''); };
      if (p.alleen) { boot.title(PLANS[m.soort].titel); boot.info({ versie: BUILD, soort: m.soort }); await boot.guard(swaps(g, m, 6)); break; } let k = 0; const gone = () => { if (boot.state.lost) throw new Error('de grafische kaart heeft het tekenvlak losgelaten (vaak te weinig geheugen)'); }; // also when it happened between two guarded steps; doing the round over cannot mend it
      const say = (t: string) => { gone(); boot.thin(!/opbouwen|Eerste/.test(t)); boot.step(t, /opbouwen/.test(t) ? 60 : 45, (i + Math.min(0.95, k++ / 6)) / plan.length); }; boot.title(`Ronde ${i + 1} van ${plan.length}: ${p.naam.charAt(0).toLowerCase()}${p.naam.slice(1)}`); boot.info({ versie: BUILD, ronde: p, soort: m.soort });
      const { good, spoiled } = await boot.guard(undisturbed(w, async () => {
        k = 0; if (p!.proef && !m.proef) { say('Wereld opbouwen'); await nap(40); await apply(g, c); goTo(g, SPOTS[2]); draw(g); m.proef = await selfcheck(g, say, () => resume(g), () => pause(g)); (window as unknown as { __proef: object }).__proef = m.proef; if (bad()) { m.proef = undefined; return null; } } const missing = Object.values(boot.state.files).filter((f) => /fout|mislukt/.test(f.stand)).length, r = await phoneRound(g, c, p!.cfg, m.at, say, bad, { turn: p!.turn, proof: true }) as Row | null; if (!r) return null;
        if (Object.values(boot.state.files).filter((f) => /fout|mislukt/.test(f.stand)).length > missing) throw new Error('er ontbrak een bestand, dus deze ronde telt niet');
        r.naam = p!.naam; r.twijfel = r.proof ? doubts(r.proof) : ['niet geteld']; if (r.whole && r.whole.places < 20) r.twijfel.push(`te weinig plekken om na te gaan of het hele huis er stond (${r.whole.places} van 40)`); else if (r.whole && (r.whole.share < 0.97 || r.whole.low < 0.8)) r.twijfel.push(`onderweg ontbrak een deel van het huis (${Math.round(r.whole.share * 100)}%, op de slechtste plekken ${Math.round(r.whole.low * 100)}%)`); r.voorraad = stock(g); if (p!.schakel) r.schakel = await sharper(g, say); if (p!.duur) { r.laps = await laps(g, p!.duur, say, bad); pause(g); r.memoryEnd = memory(g); if (bad()) return null; } return r;
      }, async (why) => { boot.thin(false); boot.step(why.includes('weg') ? 'Gepauzeerd: het scherm was even weg. De ronde begint zo opnieuw' : 'Draai je telefoon terug zoals bij de start, dan begint de ronde opnieuw', 600); await nap(700); }));
      gone(); for (const s of spoiled) m.bad.push({ ronde: i + 1, naam: p.naam, reden: s.reason });
      if (!good) throw new Error(`ronde ${i + 1} is drie keer gestoord (${spoiled.at(-1)!.reason})`);
      m.rows.push(good); share(m); if (p.wissel) { write(m); await boot.guard(swaps(g, m, 4)); } m.door = false; m.tries = 0; write(m); await boot.keep('metingen', result(m, false), null, m.id); await boot.keep('lopend', m, null, 'nu');
    }
    m.duur += Math.round((Date.now() - t0) / 1000); m.accu![1] = await battery(); const all = result(m, true); w0.__result = all; boot.step('Uitslag bewaren', 40, 1); const kept = await boot.keep('metingen', all, null, m.id); write(null); memo = null; void boot.keep('lopend', {}, null, 'nu'); boot.done(); finish(m, all, kept);
  } catch (e) { m.duur += Math.round((Date.now() - t0) / 1000); m.door = false; write(m); boot.fail(e); } finally { on = false; document.removeEventListener('visibilitychange', awake); void held.lock?.release().catch(() => {}); watch?.end(); }
}
function result(m: Memo, ready: boolean) { return { soort: `telefoon-${m.soort}`, klaar: ready, datum: new Date().toISOString(), begonnen: new Date(m.at).toISOString(), build: BUILD, seconden: Math.round((Date.now() - m.at) / 1000), rekentijd: m.duur, toestel: game ? device(game) : null, pagina: inClaude ? 'Claude' : location.protocol, accu: m.accu, proef: m.proef, gestoord: m.bad, rondes: m.rows, wissel: m.wissel, opstart: ready ? boot.report() : undefined }; }

const n1 = (x: number) => x.toLocaleString('nl', { maximumFractionDigits: 1 }), mb = (r: object) => { const q = r as { geometryMB?: number; textureMB?: number }; return Math.round((q.geometryMB ?? 0) + (q.textureMB ?? 0)); };
/** Sixty pictures a second with a fifth of the time to spare: finished by the card on the walk, and at both places one after the other. Says nothing about another phone. */
export const holds = (r: PhoneRound) => !!r.proof && !doubts(r.proof).length && r.walk.p95 <= 18 && r.proof.rate.finished >= 57 && (r.flow ?? []).every((s) => s.ms <= 13.5);
const flowOf = (r: PhoneRound) => { const f = r.flow ?? []; return f.reduce((a, s) => a + s.ms, 0) / Math.max(1, f.length); };
export function verdict(rows: Row[], proof?: Selfcheck) {
  const best = rows.filter((r) => r.cfg === 'V6D' && !r.shadows && holds(r)).sort((a, b) => b.dpr - a.dpr)[0], old = rows.find((r) => r.cfg === 'A'), same = rows.find((r) => r.cfg === 'V6D' && r.dpr === 1);
  return [proof && !proof.good ? `De controle vooraf slaagde niet helemaal (${proof.words.join(', ')}): lees de getallen als aanwijzing.` : 'De meting is vooraf op deze telefoon gecontroleerd.', best ? `De vernieuwde versie haalt hier 60 afgemaakte beelden per seconde met ruimte over, tot en met scherpte ${n1(best.dpr)}${best.aa ? ' met zachte randen' : ''}.` : 'De vernieuwde versie haalt hier in geen enkele stand 60 beelden per seconde met ruimte over.', old && same ? `Bij gelijke scherpte kost ze ${n1(flowOf(same))} ms per beeld, tegen ${n1(flowOf(old))} ms nu.` : ''].filter(Boolean).join(' ');
}
/** One line a swap: how long, and what was in memory after it. */
const swapList = (w: Swap[]) => { const s = el('section'), d = el('dl'); s.append(el('b', '', 'Wisselen tussen oud en vernieuwd'), d); for (const [i, x] of w.entries()) { const v = x.voorraad as { berekend?: object; geteld?: { geometrie: number } } | undefined; d.append(el('dt', '', `${i + 1}. ${x.cfg === 'A' ? 'Huidig spel' : NEW}`), el('dd', '', x.gestopt ? `gestopt: ${x.gestopt}` : `${n1(x.ms / 1000)} s, ${mb(v?.berekend ?? {})} MB, ${v?.geteld?.geometrie} vormen${x.onderbroken ? ', telt niet: scherm was even weg' : ''}`)); } return s; };
function finish(m: Memo, all: object, kept: boolean) {
  screen$.hidden = false; const save = button(kept ? 'Bewaard, Claude kan het lezen' : 'Bewaar voor Claude', '', (b) => void boot.keep('metingen', all, b, m.id), !kept); save.id = 'mt-save'; if (kept) save.disabled = true;
  const copy = button('Kopieer de uitslag', inClaude ? '' : 'Plak hem daarna in het gesprek met Claude', (b) => boot.copy(all, b), !inClaude); copy.id = 'mt-copy';
  page.replaceChildren(el('h1', '', `${PLANS[m.soort].titel} klaar`), el('p', '', m.rows.length ? verdict(m.rows, m.proef) : 'Hieronder staat per wissel hoe lang hij duurde en wat er daarna in het geheugen stond.'), ...(m.bad.length ? [el('p', '', `${m.bad.length === 1 ? 'Eén ronde werd gestoord en is' : `${m.bad.length} rondes werden gestoord en zijn`} overgedaan.`)] : []), ...(inClaude ? [save, copy] : [copy]), ...(m.wissel?.length ? [swapList(m.wissel)] : []), ...(m.rows.length ? [el('h2', '', 'Per ronde')] : []),
    ...m.rows.map((r) => { const s = el('section'), d = el('dl'); s.append(el('b', '', r.naam), d); const put = (k: string, v: string) => d.append(el('dt', '', k), el('dd', '', v)); if (r.proof) put('Beelden per seconde: gevraagd, getekend, afgemaakt', `${n1(r.proof.rate.asked)} · ${n1(r.proof.rate.drawn)} · ${n1(r.proof.rate.finished)}`); if (r.twijfel?.length) put('Let op', r.twijfel.join('; ')); put('Traagste 5% (ms per beeld)', n1(r.walk.p95)); put('Haperingen boven 50 ms', String(r.walk.hitches)); for (const q of r.flow ?? []) put(`${q.spot}, tijd per beeld (ms)`, n1(q.ms)); put('Huis opbouwen (s)', n1(r.build / 1000)); put('Traagste eerste beeld (ms)', n1(r.first.worst)); if (r.turn) put('Haperingen bij rondkijken', String(r.turn.hitches)); if (r.laps?.length) put('Beelden per seconde, eerste en laatste ronde', `${n1(r.laps[0].fps)} en ${n1(r.laps.at(-1)!.fps)}`); put('Geheugen voor vormen en platen (MB)', String(mb(r.memory))); return s; }), button('Nog een keer meten', '', () => menu()));
  screen$.scrollTop = 0;
}
function begin(soort: Kind, again: Memo | null = null) { memo = again ?? { id: `m${Date.now()}`, soort, at: Date.now(), rows: [], bad: [], door: false, build: BUILD, tries: 0, duur: 0 }; write(memo); void measure(); }
/** A measurement that did not end: what it had can still be passed on. */
const rest = (m: Memo) => button('Kopieer wat al gemeten was', `${m.rows.length} rondes${m.wissel?.length ? ` en ${m.wissel.length} wissels` : ''}`, (b) => boot.copy(result(m, false), b));
function menu() {
  screen$.hidden = false; const left = memo && memo.rows.length && next(memo) ? memo : null;
  page.replaceChildren(el('h1', '', 'Telefoonmeting'), el('p', '', 'Tik één keer. De telefoon loopt zelf door het huis en vergelijkt het huidige spel met de vernieuwde hal, woonkamer, achterhal en overloop. Eerst controleert hij zichzelf.'),
    ...(left ? [button('Verder waar je was', `${PLANS[left.soort].titel}, ${left.rows.length} van ${PLANS[left.soort].rondes.length} rondes klaar`, () => begin(left.soort, left), true)] : []), ...(memo && (memo.rows.length || memo.wissel?.length) ? [rest(memo)] : []),
    button('Start de meting', 'Ongeveer 10 minuten, zes rondes', () => begin('volledig'), !left), button('Alleen de geheugenwissel', 'Ongeveer 1 minuut, los van de meting', () => begin('wissel')),
    el('p', '', 'Houd de telefoon stil zoals je hem nu vasthoudt en laat het scherm aan. Draait hij of gaat de app weg, dan doet hij alleen die ronde over. Na twee rondes laadt de pagina één keer opnieuw.'), el('small', '', `Je echte spel blijft ongemoeid. Versie ${BUILD}.`));
}
boot.ready(); boot.info({ versie: BUILD });
window.addEventListener('boot:again', () => { if (memo) { memo.door = memo.tries++ < 3; write(memo); } });
// after the reload this page asked for itself it goes on; after anything else the owner decides
/** The page was put away and its own memory with it: what was kept in Claude's storage is offered too. */
async function elsewhere() { if (memo || !inClaude) return; const m = await boot.look('lopend', 'nu') as Memo | null; if (!memo && !game && m?.rows?.length && m.build === BUILD && m.soort in PLANS && Date.now() - m.at < 6 * 3600e3) { memo = m; menu(); } }
if (memo?.door && next(memo) && Date.now() - memo.at < 3600e3) { memo.door = false; write(memo); void measure(); } else { boot.done(); menu(); void elsewhere(); }


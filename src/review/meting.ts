// VIS-05G — the small phone measurement: one tap, two versions, one answer. A page of its own (vite.meting.config.ts), nothing of it in the game.
//   A   the current version        HV  the renewed hall with the renewed living room and every saving
// Every round is kept at once, on this device and (inside Claude) in the page's storage: a phone that puts the page away loses one round, not the measurement.
import '../ui/style.css';
import './meting.css';
import { BUILD, Game } from '../core/game';
import { defaultState, SAVE_KEY, SETTINGS_KEY, storage } from '../core/state';
import { CONFIGS, device, memory, nap, pause, prepare, quality, SAVE, type Cfg } from './bench';
import { boot } from './boot';
import { laps, phoneRound, type PhoneRound, type Walk } from './phone';
import { pageScreen, undisturbed, Watch } from './watch';

type Id = 'A' | 'HV';
/** Soft edges belong to the drawing surface, so another value of `aa` needs a new page; rounds with the same value stand together. */
export interface Plan { naam: string; cfg: Id; aa: boolean; dpr: number; /** as the game's High: shadows, four lamps */ hoog?: boolean; /** without the savings of VIS-03G and VIS-05F */ kaal?: boolean; turn?: boolean; /** seconds of walking on after it */ duur?: number }
const RENEWED = 'Vernieuwd', QUICK: Plan[] = [
  { naam: 'Huidig, scherpte 1', cfg: 'A', aa: false, dpr: 1 }, { naam: `${RENEWED}, scherpte 1`, cfg: 'HV', aa: false, dpr: 1 },
  { naam: `${RENEWED}, scherpte 1,5 en zachte randen`, cfg: 'HV', aa: true, dpr: 1.5 },
], LONG: Plan[] = [
  { ...QUICK[0], turn: true }, { ...QUICK[1], turn: true }, { naam: `${RENEWED}, scherpte 1, zonder besparingen`, cfg: 'HV', aa: false, dpr: 1, kaal: true, turn: true },
  { ...QUICK[2], turn: true }, { naam: `${RENEWED}, scherpte 1,5 met schaduwen`, cfg: 'HV', aa: true, dpr: 1.5, hoog: true }, { naam: `${RENEWED}, scherpte 2 en zachte randen`, cfg: 'HV', aa: true, dpr: 2 },
  { naam: `${RENEWED}, scherpte 1,5, na een poos lopen`, cfg: 'HV', aa: true, dpr: 1.5, duur: 120 },
];
const PLANS = { snel: { titel: 'Snelle meting', rondes: QUICK }, uitgebreid: { titel: 'Uitgebreide meting', rondes: LONG } };
type Kind = keyof typeof PLANS;
type Row = PhoneRound & { naam: string; laps?: Walk[]; memoryEnd?: object };
interface Memo { id: string; soort: Kind; at: number; rows: Row[]; bad: object[]; /** goes on by itself after the reload it asked for */ door: boolean; build: string; tries: number; duur: number }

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
    boot.step('Bestanden ophalen', 25); await nap(30); quality.low = true; await boot.guard(prepare(CONFIGS.HV)); // all of them now: nothing is fetched during a round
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

async function measure() {
  const m = memo!, w0 = window as unknown as { __result?: object }, plan = PLANS[m.soort].rondes.filter((r) => r.dpr <= Math.max(1, devicePixelRatio)); screen$.hidden = true; boot.title(PLANS[m.soort].titel); boot.thin(false);
  type Lock = { release(): Promise<void> }; const held: { lock: Lock | null } = { lock: null }; let on = true; const awake = async () => { if (on && !document.hidden) try { held.lock = await (navigator as unknown as { wakeLock?: { request(k: string): Promise<Lock> } }).wakeLock?.request('screen') ?? null; } catch { /* the owner keeps the screen on */ } };
  document.addEventListener('visibilitychange', awake); void awake(); let watch: Watch | null = null; const t0 = Date.now();
  try {
    for (let p = next(m); p; p = next(m)) {
      DPR = p.dpr; const g = await open(p), i = m.rows.length, c: Cfg = { ...CONFIGS[p.cfg], ...(p.kaal ? { tight: false } : {}) };
      g.settings.quality = p.hoog ? 'high' : 'low'; g.applyQuality(true); g.resize(); SAVE.walls = SAVE.memory = !p.kaal; await nap(60); watch?.end(); watch = new Watch(pageScreen(() => device(g).resolution)); const w = watch, bad = () => { boot.beat(); return w.look() || (boot.state.lost ? 'tekenvlak verloren' : ''); };
      let k = 0; const say = (t: string) => { boot.thin(!/opbouwen|Eerste/.test(t)); boot.step(t, /opbouwen/.test(t) ? 60 : 45, (i + Math.min(0.95, k++ / 6)) / plan.length); }; boot.title(`Ronde ${i + 1} van ${plan.length}: ${p.naam.charAt(0).toLowerCase()}${p.naam.slice(1)}`); boot.info({ versie: BUILD, ronde: p, soort: m.soort });
      const { good, spoiled } = await boot.guard(undisturbed(w, async () => {
        k = 0; const missing = Object.values(boot.state.files).filter((f) => /fout|mislukt/.test(f.stand)).length, r = await phoneRound(g, c, p!.cfg, m.at, say, bad, { turn: p!.turn }) as Row | null; if (!r) return null;
        if (Object.values(boot.state.files).filter((f) => /fout|mislukt/.test(f.stand)).length > missing) throw new Error('er ontbrak een bestand, dus deze ronde telt niet');
        r.naam = p!.naam; if (p!.duur) { r.laps = await laps(g, p!.duur, say, bad); pause(g); r.memoryEnd = memory(g); if (bad()) return null; } return r;
      }, async (why) => { boot.thin(false); boot.step(why.includes('weg') ? 'Gepauzeerd: het scherm was even weg. De ronde begint zo opnieuw' : 'Draai je telefoon terug zoals bij de start, dan begint de ronde opnieuw', 600); await nap(700); }));
      for (const s of spoiled) m.bad.push({ ronde: i + 1, naam: p.naam, reden: s.reason });
      if (!good) throw new Error(`ronde ${i + 1} is drie keer gestoord (${spoiled.at(-1)!.reason})`);
      m.rows.push(good); m.door = false; m.tries = 0; write(m); await boot.keep('metingen', result(m, false), null, m.id); await boot.keep('lopend', m, null, 'nu');
    }
    m.duur += Math.round((Date.now() - t0) / 1000); const all = result(m, true); w0.__result = all; boot.step('Uitslag bewaren', 40, 1); const kept = await boot.keep('metingen', all, null, m.id); write(null); memo = null; void boot.keep('lopend', {}, null, 'nu'); boot.done(); finish(m, all, kept);
  } catch (e) { m.duur += Math.round((Date.now() - t0) / 1000); m.door = false; write(m); boot.fail(e); } finally { on = false; document.removeEventListener('visibilitychange', awake); void held.lock?.release().catch(() => {}); watch?.end(); }
}
function result(m: Memo, ready: boolean) { return { soort: `telefoon-${m.soort}`, klaar: ready, datum: new Date().toISOString(), begonnen: new Date(m.at).toISOString(), build: BUILD, seconden: Math.round((Date.now() - m.at) / 1000), rekentijd: m.duur, toestel: game ? device(game) : null, pagina: inClaude ? 'Claude' : location.protocol, gestoord: m.bad, rondes: m.rows, opstart: ready ? boot.report() : undefined }; }

const n1 = (x: number) => x.toLocaleString('nl', { maximumFractionDigits: 1 }), mb = (r: object) => { const q = r as { geometryMB?: number; textureMB?: number }; return Math.round((q.geometryMB ?? 0) + (q.textureMB ?? 0)); };
/** Sixty pictures a second with a fifth of the time to spare, on the walk and at both places. Says nothing about another phone. */
export const holds = (r: PhoneRound) => r.walk.p95 <= 18 && r.spots.every((s) => s.ms <= 13.5);
export function verdict(rows: Row[]) {
  const best = rows.filter((r) => r.cfg === 'HV' && !r.shadows && holds(r)).sort((a, b) => b.dpr - a.dpr)[0], old = rows.find((r) => r.cfg === 'A'), same = rows.find((r) => r.cfg === 'HV' && r.dpr === 1), t = (r: PhoneRound) => r.spots.reduce((a, s) => a + s.ms, 0) / r.spots.length;
  return [best ? `De vernieuwde versie haalt op deze telefoon 60 beelden per seconde met ruimte over, tot en met scherpte ${n1(best.dpr)}${best.aa ? ' met zachte randen' : ''}.` : 'De vernieuwde versie haalt op deze telefoon in geen enkele stand 60 beelden per seconde met ruimte over.', old && same ? `Bij gelijke scherpte kost ze ${n1(t(same))} ms per beeld, tegen ${n1(t(old))} ms nu.` : ''].filter(Boolean).join(' ');
}
function finish(m: Memo, all: object, kept: boolean) {
  screen$.hidden = false; const save = button(kept ? 'Bewaard, Claude kan het lezen' : 'Bewaar voor Claude', '', (b) => void boot.keep('metingen', all, b, m.id), !kept); save.id = 'mt-save'; if (kept) save.disabled = true;
  const copy = button('Kopieer de uitslag', inClaude ? '' : 'Plak hem daarna in het gesprek met Claude', (b) => boot.copy(all, b), !inClaude); copy.id = 'mt-copy';
  page.replaceChildren(el('h1', '', `${PLANS[m.soort].titel} klaar`), el('p', '', verdict(m.rows)), ...(m.bad.length ? [el('p', '', `${m.bad.length === 1 ? 'Eén ronde werd gestoord en is' : `${m.bad.length} rondes werden gestoord en zijn`} overgedaan.`)] : []), ...(inClaude ? [save, copy] : [copy]), el('h2', '', 'Per ronde'),
    ...m.rows.map((r) => { const s = el('section'), d = el('dl'); s.append(el('b', '', r.naam), d); const put = (k: string, v: string) => d.append(el('dt', '', k), el('dd', '', v)); put('Beelden per seconde, wandeling', `${n1(r.walk.fps)}`); put('Traagste 5% (ms per beeld)', n1(r.walk.p95)); put('Haperingen boven 50 ms', String(r.walk.hitches)); for (const q of r.spots) put(`${q.spot}, rekentijd (ms)`, n1(q.ms)); put('Huis opbouwen (s)', n1(r.build / 1000)); put('Traagste eerste beeld (ms)', n1(r.first.worst)); if (r.turn) put('Haperingen bij rondkijken', String(r.turn.hitches)); if (r.laps?.length) put('Beelden per seconde, eerste en laatste ronde', `${n1(r.laps[0].fps)} en ${n1(r.laps.at(-1)!.fps)}`); put('Geheugen voor vormen en platen (MB)', String(mb(r.memory))); return s; }), button('Nog een keer meten', '', () => menu()));
  screen$.scrollTop = 0;
}
function begin(soort: Kind, again: Memo | null = null) { memo = again ?? { id: `m${Date.now()}`, soort, at: Date.now(), rows: [], bad: [], door: false, build: BUILD, tries: 0, duur: 0 }; write(memo); void measure(); }
function menu() {
  screen$.hidden = false; const left = memo && memo.rows.length && next(memo) ? memo : null;
  page.replaceChildren(el('h1', '', 'Telefoonmeting'), el('p', '', 'Tik één keer. De telefoon loopt zelf door het huis en vergelijkt het huidige spel met de vernieuwde hal en woonkamer.'),
    ...(left ? [button('Verder waar je was', `${PLANS[left.soort].titel}, ${left.rows.length} van ${PLANS[left.soort].rondes.length} rondes klaar`, () => begin(left.soort, left), true)] : []),
    button('Snelle meting', 'Ongeveer 3 minuten, drie rondes', () => begin('snel'), !left), button('Uitgebreide meting', 'Ongeveer 10 minuten, ook met schaduwen en scherpte 2', () => begin('uitgebreid')),
    el('p', '', 'Houd de telefoon stil zoals je hem nu vasthoudt en laat het scherm aan. Draait hij of gaat de app weg, dan doet hij alleen die ronde over. Halverwege laadt de pagina één keer opnieuw.'), el('small', '', `Je echte spel blijft ongemoeid. Versie ${BUILD}.`));
}
boot.ready(); boot.info({ versie: BUILD });
window.addEventListener('boot:again', () => { if (memo) { memo.door = memo.tries++ < 3; write(memo); } });
// after the reload this page asked for itself it goes on; after anything else the owner decides
/** The page was put away and its own memory with it: what was kept in Claude's storage is offered too. */
async function elsewhere() { if (memo || !inClaude) return; const m = await boot.look('lopend', 'nu') as Memo | null; if (!memo && !game && m?.rows?.length && m.build === BUILD && m.soort in PLANS && Date.now() - m.at < 6 * 3600e3) { memo = m; menu(); } }
if (memo?.door && next(memo) && Date.now() - memo.at < 3600e3) { memo.door = false; write(memo); void measure(); } else { boot.done(); menu(); void elsewhere(); }


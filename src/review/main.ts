// VIS-01B — entry of the review build (vite.review.config.ts). Not part of the production bundle.
// The panel only reads frame times that the browser hands out anyway; it repaints once per second and only when open.
import { hallStudy, type Direction } from './hallStudy';
import { stairStudy, type Tones } from './stairStudy';
import { arrival } from './arrival';
import { fieldOf, studyLight } from './studyLight';
import * as STAIRS from './stairPlans';
import { PLACED } from '../studio/heerdPlus';
import * as THREE from 'three';
import '../ui/style.css';
import './review.css';
import { BUILD, Game } from '../core/game';
import { defaultState, SAVE_KEY, SETTINGS_KEY, storage } from '../core/state';
import { apply, CONFIGS, LATE, walkIn, cost, count, dusk, memory, near, room, SAVE, device, draw, FrameLog, goTo, nap, prepare, quality, resume, route, select, BACK_SPOTS, ROOM_SPOTS, SPOTS, summary, type Cfg, type CfgId, type Cost, type Frames } from './bench';
import { boot } from './boot';
import { pageScreen, undisturbed, Watch } from './watch';
import { advice, ORDER, PACE, phoneRound, STEPS, WALK, type PhoneRound } from './phone';
import { placed } from '../studio/variants';
import { pack, REC } from '../studio/pack';
import { record } from '../studio/roomBake';
import { probeFile } from '../studio/ambitious';
import { makeWood } from '../studio/wood';
import { bakeLamps } from '../studio/lampmap';
import { drawPrints, drawRug } from '../studio/prints';
import { drawHeerd } from '../studio/heerdArt';
import { bakeDay, ROOM_LOOK, ROOM_LOOK_PLUS } from '../studio/daymap';
import { Batcher } from '../world/kit';
import { FIRST } from '../world/firstDraws';
import { COMPACT } from '../world/compact';
import { OCCLUSION } from '../world/occlusion';

type Memo = { quality: 'low' | 'high'; cfg: CfgId; later?: boolean; /** anti-aliasing and pixels per screen point, apart from the game's own two qualities; undefined = as the game does */ aa?: boolean; dpr?: number; sweep?: { cfg: CfgId; stage: number; rows: Row[]; at: number }; /** VIS-05F: the phone test, between two pages */ phone?: { step: number; rows: PhoneRound[]; bad: object[]; at: number; was: CfgId }; pose?: { x: number; y: number; z: number; yaw: number; pitch: number } };
const memo: Memo = { quality: 'low', cfg: 'V6D' };
try { Object.assign(memo, JSON.parse(window.name || '{}')); } catch { /* a fresh tab */ }
if (!(memo.cfg in CONFIGS)) memo.cfg = 'V6D';
{ const q = new URLSearchParams(location.search), v = q.get('v'); if (v && v in CONFIGS) memo.cfg = v as CfgId; if (q.get('rooms') === 'later') memo.later = true; if (q.get('q') === 'high') memo.quality = 'high'; if (q.has('aa')) memo.aa = q.get('aa') === '1'; if (q.has('dpr')) memo.dpr = +q.get('dpr')! || undefined; }
quality.low = memo.quality === 'low'; LATE.on = !!memo.later;
const remember = () => { window.name = JSON.stringify(memo); };

storage.set(SETTINGS_KEY, JSON.stringify({ quality: memo.quality, muted: true })); // before the renderer: anti-aliasing is fixed at creation
storage.remove(SAVE_KEY);
const canvas = document.getElementById('game') as HTMLCanvasElement;
// anti-aliasing belongs to the drawing surface: made here first, the game then gets the same one
if (memo.aa !== undefined) canvas.getContext('webgl2', { alpha: true, depth: true, stencil: false, antialias: memo.aa, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
const game = new Game(canvas);
{ const own = game.resize.bind(game); game.resize = () => { if (memo.dpr) game.renderer.setPixelRatio(memo.dpr); own(); }; if (memo.dpr) game.resize(); }
if (game.settings.quality !== memo.quality) { game.settings.quality = memo.quality; game.applyQuality(); } // no storage: High without AA
game.settings.muted = true;
const s = (game.state = defaultState());
s.scene = 'estate'; s.flags = { leftHome: true }; s.clues = ['c.invitation'];
s.inventory = ['invitation', 'torch', 'matches', 'notebook', 'frontKey'];
s.unlocked = ['lock.door.front']; s.open = { 'door.front': true, 'door.entranceHall': true };
s.player.estate = memo.pose ?? { x: 90, y: 0, z: 62, yaw: 0, pitch: 0 };
(window as unknown as { __game: Game }).__game = game; // checked by scripts/review-build-check.mjs
(window as unknown as { __bench: object }).__bench = { BUILD, PACE, SPOTS: [...SPOTS, ...ROOM_SPOTS], hall: (d: Direction) => hallStudy(game.world!.scene, d), STAIRS, stair: (d: STAIRS.StairId, tones?: Tones) => stairStudy(game.world!.scene, game.world!.col, d, tones), arrival: (d: STAIRS.PassageId, into?: boolean) => arrival(game.world!, d, into), light: (d: STAIRS.StairId) => studyLight(game.world!.scene, d), field: () => fieldOf(game.world!.scene), PLACED, runLong, runWalls, THREE, Batcher, FIRST, OCCLUSION, COMPACT, SAVE, record, walkIn, probe: () => probeFile(game.renderer), LATE, REC, pack, makeWood, drawPrints, drawRug, drawHeerd, bakeDay: () => bakeDay(game.world!.scene), ROOM_LOOK, ROOM_LOOK_PLUS, bake: () => bakeLamps(game.world!.scene), placed, apply: (c: Cfg) => apply(game, c), goTo: (at: [number, number, number], look: [number, number, number]) => { goTo(game, { name: '', at, look }); draw(game); }, CONFIGS, near: (on: boolean) => near(game, on), room: () => room(game), dusk: (v: number) => dusk(game, v), count: (v: Parameters<typeof count>[1]) => count(game, v), memory: () => memory(game), cost: (at: [number, number, number], look: [number, number, number]) => cost(game, { name: '', at, look }) }; // scripts/study-rooms.mjs

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const app = document.getElementById('app')!;
const log = new FrameLog();
let busy = false;

// ---------------------------------------------------------------- start card
const start = document.getElementById('start')!;
const card = el('div', 'card');
card.append(el('h1', '', 'Feh Lu We'), el('p', 'sub', 'Testversie: achterhal en overloop definitief, met de verfijnde hal en de woonkamer'));
const play = el('button', 'btn primary', 'Eerst rondlopen'); // PERF-01: measuring a phone has a page of its own, so nobody runs the wrong one here
const row = el('div', 'row'); row.append(play);
card.append(row, el('p', 'note', 'Rechtsboven zit Meten: daar kies je een andere versie, een plek of het licht. Je telefoon meten doe je niet hier, maar op de aparte pagina Telefoonmeting.'), el('p', 'note', `Dit is niet je echte spel: je voortgang blijft ongemoeid. Build ${BUILD}`));
start.append(card);
const begin = async () => {
  if (busy) return;
  busy = true; play.disabled = true; boot.info({ keuze: memo.cfg, kwaliteit: memo.quality, scherpte: memo.dpr ?? null, randen: memo.aa ?? null, meting: memo.phone ? `telefoon ${memo.phone.step}` : memo.sweep ? `beeld ${memo.sweep.stage}` : null });
  try {
    // the world is built once, with the chosen version. VIS-05G: every step is named and ends (review/boot.js); the sound is not waited for
    boot.step('Kamers, stoffen en platen ophalen', 30, 0.2); await nap(30); await boot.guard(prepare(CONFIGS[memo.cfg])); select(CONFIGS[memo.cfg]);
    void game.audio.unlock().catch(() => {});
    boot.step('Huis opbouwen. Het beeld staat even stil, dat hoort zo', 60, 0.5); await nap(60); await boot.guard(game.start(false));
    boot.step('Eerste beeld tekenen', 30, 0.9); await nap(30); mount(); await boot.guard(new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); boot.done(); busy = false;
    if (memo.phone) await phone(); else if (memo.sweep) await sweep();
  } catch (e) { busy = false; memo.phone = memo.sweep = undefined; memo.dpr = memo.aa = undefined; remember(); boot.fail(e); }
};
boot.ready(); boot.info({ versie: BUILD }); if (!memo.sweep && !memo.phone) boot.done();
if (memo.sweep || memo.phone) queueMicrotask(() => void begin()); // the quality test goes on after a reload
play.onclick = () => begin();
const fail = (e: unknown) => { console.error(e); say(`Er ging iets mis: ${e instanceof Error ? e.message : e}`); };

// ---------------------------------------------------------------- panel
const panel = el('section', 'rv'), bar = el('button', 'rv-tab', 'Meten'), body = el('div', 'rv-body'), live = el('pre', 'rv-live');
const cover = el('div', 'rv-cover'), msg = el('p'), sub = el('p', 'rv-sub'), acts = el('div', 'rv-row'), table = el('div', 'rv-table');
panel.setAttribute('aria-label', 'Meetpaneel'); cover.setAttribute('role', 'status');
const box = el('div', 'rv-box'); box.append(msg, sub, acts, table) /* the buttons first: on a phone held sideways a long table would hide them */; cover.append(box); cover.hidden = true;
const say = (t: string, small = '') => { cover.hidden = false; msg.textContent = t; sub.textContent = small; table.replaceChildren(); acts.replaceChildren(btn('Sluiten', () => { cover.hidden = true; resume(game); })); };
function btn(t: string, f: () => void) { const b = el('button', '', t); b.type = 'button'; b.onclick = f; return b; }

const HALL_SPOT = { name: 'Hal, net binnen', at: [90, 84.9, 0.15] as [number, number, number], look: [90, 2.0, 97] as [number, number, number] };
const STAIR_SPOT: (typeof SPOTS)[number] = { name: 'Trap', at: [90, 85.2, 0.15], look: [91.2, 1.95, 94] };
const kinds: Partial<Record<CfgId, HTMLButtonElement>> = {};
const boxes: Record<'field' | 'relief' | 'sheen' | 'joinery', HTMLInputElement> = {} as never;
let current: Cfg = { ...CONFIGS[memo.cfg] };
function mount() {
  bar.type = 'button'; bar.setAttribute('aria-expanded', 'false');
  bar.onclick = () => { const o = panel.classList.toggle('open'); bar.setAttribute('aria-expanded', String(o)); bar.textContent = o ? 'Sluiten' : 'Meten'; paint(); };
  const ab = btn('', () => void swap()); ab.id = 'rv-ab'; ab.title = 'Wissel tussen de huidige versie en de pilot';
  const parts = el('div', 'rv-parts');
  for (const [k, t] of [['field', 'Lichtveld'], ['relief', 'Reliëf in steen en tegels'], ['sheen', 'Glans op vloeren'], ['joinery', 'Timmerwerk']] as const) {
    const l = el('label'), i = el('input'); i.type = 'checkbox'; i.checked = current[k]; i.id = `rv-${k}`; boxes[k] = i;
    i.onchange = () => void change({ ...current, name: 'Eigen keuze', field: boxes.field.checked, relief: boxes.relief.checked, sheen: boxes.sheen.checked, joinery: boxes.joinery.checked });
    l.append(i, document.createTextNode(t)); parts.append(l);
  }
  const study = el('div', 'rv-row');
  for (const id of ['A', 'V6D', 'S7A', 'S7P', 'S7Q', 'S7B', 'S7C', 'V6M', 'V6A', 'V6B', 'V6C', 'LP', 'LD', 'LE', 'LEP', 'LEA', 'LGA', 'LGB', 'LGC', 'HD', 'HV', 'HK', 'HS2', 'HFA', 'HFB', 'HM1', 'HM3', 'LC', 'LB', 'MB', 'MC', 'GB', 'GC', 'N'] as const) study.append((kinds[id] = btn(CONFIGS[id].name, () => void change({ ...CONFIGS[id] }))));
  { const l = el('label'), i = el('input'); i.type = 'checkbox'; i.checked = LATE.on; i.id = 'rv-later'; i.onchange = () => { LATE.on = memo.later = i.checked; void change({ ...current }); }; l.append(i, document.createTextNode('Kamers later laden (B, B+, D, E, E+ en E+ Assets)')); parts.append(l); }
  const spots = el('div', 'rv-row');
  for (const p of [...SPOTS, ...ROOM_SPOTS, ...BACK_SPOTS]) spots.append(btn(p.name, () => { goTo(game, p); log.reset(); }));
  // VIS-05: sketches to look at, laid over the house you stand in. Built anew every time, since a sketch cuts the old stair away for good.
  const hall = el('div', 'rv-row'); for (const [t, d] of [['Hal nu', null], ['I. Het voorhuis', 'I'], ['II. De trap als gastheer', 'II'], ['III. De lichte hal', 'III'], ['Voorstel (I + II)', 'V']] as const) hall.append(btn(t, () => { if (busy) return; const was = { ...SAVE }; if (d) SAVE.walls = SAVE.memory = false; /* a sketch cuts into plain shapes, and the list of what walls hide is made for the house as it is */
    void change({ ...current }).then(() => { Object.assign(SAVE, was); if (!cover.hidden) return; if (d) hallStudy(game.world!.scene, d); goTo(game, HALL_SPOT); log.reset(); }); }));
  // VIS-05A: the same, for the three stairs; these can be walked on
  const steps = el('div', 'rv-row'); for (const [t, d] of [['Trap nu', null], ['A. Behoudend', 'A'], ['B. Representatief', 'B'], ['C. Landhuis', 'C'], ['C2. Kwart onderaan', 'C2']] as const) steps.append(btn(t, () => { if (busy) return; const was = { ...SAVE }; if (d) SAVE.walls = SAVE.memory = false;
    void change({ ...current }).then(() => { Object.assign(SAVE, was); if (!cover.hidden) return; if (d) stairStudy(game.world!.scene, game.world!.col, d); goTo(game, STAIR_SPOT); log.reset(); }); }));
  // VIS-05A2: a stair and a passage together, in light worked out for that stair. B and C2 stand here as they were, with the new passage if you like.
  const pick: { stair: STAIRS.StairId | null; pass: STAIRS.PassageId; tones: Tones } = { stair: null, pass: 'G34b', tones: 'stof' }, marks: (() => void)[] = [];
  const show = (at?: (typeof SPOTS)[number]) => { if (busy) return; const was = { ...SAVE }, pose = game.player.pose(); if (pick.stair) SAVE.walls = SAVE.memory = false; for (const m of marks) m();
    void change({ ...current }).then(async () => { Object.assign(SAVE, was); if (!cover.hidden) return; if (pick.stair) { stairStudy(game.world!.scene, game.world!.col, pick.stair, pick.tones); arrival(game.world!, pick.pass); await studyLight(game.world!.scene, pick.stair).catch((e: unknown) => console.warn('licht van de studie niet geladen:', e)); } if (at) goTo(game, at); else { game.player.setPose(pose); draw(game); } log.reset(); }); };
  const pickRow = <K extends keyof typeof pick>(k: K, list: readonly (readonly [string, (typeof pick)[K]])[], at?: (typeof SPOTS)[number]) => { const row = el('div', 'rv-row'); for (const [t, v] of list) { const b = btn(t, () => { if (busy) return; pick[k] = v; if (k !== 'stair' && !pick.stair) pick.stair = 'D'; show(at); }); marks.push(() => b.setAttribute('aria-pressed', String(pick[k] === v))); marks.at(-1)!(); row.append(b); } return row; };
  const five = pickRow('stair', [['Trap nu', null], ['B', 'B'], ['C2', 'C2'], ['B+', 'Bp'], ['C2+', 'C2p'], ['D. Hybride', 'D']], STAIR_SPOT), pass = pickRow('pass', Object.values(STAIRS.PASSAGES).map((q) => [q.name, q.id] as const), { name: 'Voordeur', at: [90, 77.6, 0.15], look: [90.5, 1.9, 94] }), tone = pickRow('tones', [['Met materialen', 'stof'], ['Neutrale kleuren', 'neutraal']]);
  const light = el('div', 'rv-row'); for (const [t, v] of [['Dag', 0], ['Gouden uur', 1 / 3], ['Schemering', 2 / 3], ['Avond', 1]] as const) light.append(btn(t, () => { dusk(game, v); draw(game); log.reset(); }));
  const reload = (f: () => void) => () => { f(); memo.pose = game.player.pose(); remember(); location.reload(); };
  const sharp = el('div', 'rv-row'); sharp.append(btn(memo.aa ?? memo.quality === 'high' ? 'Randen verzachten: aan' : 'Randen verzachten: uit', reload(() => { memo.aa = !(memo.aa ?? memo.quality === 'high'); })));
  for (const d of [1, 1.25, 1.5, 2]) { const b = btn(`Scherpte ${d.toLocaleString('nl')}`, () => { memo.dpr = d; remember(); game.resize(); for (const x of sharp.querySelectorAll('[data-d]')) x.setAttribute('aria-pressed', String(x === b)); log.reset(); paint(); }); b.dataset.d = String(d); b.setAttribute('aria-pressed', String(game.renderer.getPixelRatio() === d)); sharp.append(b); }
  { const b = btn('Scherpte 2 met zachte randen', reload(() => { memo.dpr = 2; memo.aa = true; })); b.id = 'rv-dpr2'; b.setAttribute('aria-pressed', String(memo.dpr === 2 && !!game.renderer.getContext().getContextAttributes()?.antialias)); sharp.prepend(b); } // VIS-07: both at once, one reload
  const q = btn(memo.quality === 'low' ? 'Naar hoge kwaliteit' : 'Naar lage kwaliteit', () => { memo.quality = memo.quality === 'low' ? 'high' : 'low'; memo.pose = game.player.pose(); remember(); location.reload(); });
  const tests = el('div', 'rv-row');
  tests.append(btn('Oude telefoonmeting VIS-05F (12 minuten; telt alleen gevraagde beelden)', () => startPhone()), btn('Meting: oud en nieuw', () => void run('quick')), btn('Meting: per onderdeel', () => void run('parts')), btn('Meting: materiaal en vorm', () => void run('study')), btn('Meting: woonkamer A, D, E+, E+ Assets en gordijn Veluws', () => void run('room')), btn('Meting: hal definitief en verfijnd', () => void run('hall')), btn('Meting: beeldkwaliteit (jouw keuze)', () => void startSweep()), btn('Meting: kamers later laden (D)', () => void runLater()), btn('Meting: hapering bij binnenkomst (E+)', () => void runLater('eerste')), btn('Meting: achter muren weglaten (jouw keuze)', () => void runWalls()), btn('Duurtest: 10 minuten (jouw keuze)', () => void runLong()));
  const more = el('div', 'rv-row'); more.append(btn('Teller op nul', () => { log.reset(); paint(); }), btn('Kopieer deze stand', () => void copy(JSON.stringify(now(), null, 1))), q);
  const head = (t: string) => el('p', 'rv-h', t); body.append(live, head('Versie'), study, head('Licht'), light, head('Aankomst en trap: kies een trap, je kunt erop lopen'), five, head('Glazen doorgang bij die trap'), pass, tone, head('Eerste trapstudies (VIS-05A, neutrale kleuren)'), steps, head('Oudere schetsen van de hal (alleen kijken)'), hall, head('Plek'), spots, head('Beeldkwaliteit'), sharp, head('Metingen'), tests, head('Overig'), parts, more);
  const top = el('div', 'rv-top'); top.append(bar, ab);
  panel.append(top, body); app.append(panel, cover); label(); setInterval(paint, 1000);
}
function label() {
  const old = !current.field && !current.relief && !current.sheen && !current.joinery;
  for (const [k, b] of Object.entries(kinds)) b.setAttribute('aria-pressed', String(k === (Object.keys(CONFIGS) as CfgId[]).find((id) => CONFIGS[id].name === current.name)));
  document.getElementById('rv-ab')!.textContent = old ? 'Nu: huidige versie' : current.name === 'Eigen keuze' ? 'Nu: eigen keuze' : `Nu: ${current.name.charAt(0).toLowerCase()}${current.name.slice(1)}`;
  for (const k of Object.keys(boxes) as (keyof typeof boxes)[]) boxes[k].checked = current[k];
}
const now = () => { const i = game.renderer.info.render, f = summary(log.get(300)); return { build: BUILD, versie: current.name, ...device(game), fps: +f.fps.toFixed(1), median: +f.median.toFixed(1), p95: +f.p95.toFixed(1), calls: i.calls, triangles: i.triangles }; };
function paint() {
  if (!panel.classList.contains('open') || busy) return;
  const n = now();
  live.textContent = `${n.fps} FPS   mediaan ${n.median} ms   P95 ${n.p95} ms\n${n.calls} draw calls   ${n.triangles.toLocaleString('nl')} driehoeken\n${n.resolution}   DPR ${n.gameDpr} (scherm ${n.screenDpr})   ${n.quality === 'low' ? 'laag' : 'hoog'}   randen ${n.antialias ? 'zacht' : 'hard'}`;
}
const change = async (c: Cfg) => {
  if (busy) return;
  busy = true; cover.hidden = false; msg.textContent = 'De wereld wordt opnieuw opgebouwd…'; sub.textContent = ''; table.replaceChildren(); acts.replaceChildren();
  await nap(40);
  try { await apply(game, c); current = { ...c }; draw(game); cover.hidden = true; busy = false; label(); resume(game); log.reset(); } catch (e) { busy = false; fail(e); }
};
let last: Cfg = CONFIGS.B; // the button goes back to what was chosen last, not always to the pilot
const swap = () => { const on = current.field || current.relief || current.sheen || current.joinery; if (on) last = { ...current }; return change({ ...(on ? CONFIGS.A : last) }); };

// ---------------------------------------------------------------- automatic measurement
type Kind = 'quick' | 'parts' | 'study' | 'room' | 'hall';
type Run = { cfg: CfgId; costs: Cost[]; route?: Frames; stand?: object };
const PLANS: Record<Kind, CfgId[]> = {
  quick: ['A', 'B', 'B', 'A'], // mirrored order: a phone that slows down as it warms up slows both versions equally
  parts: ['A', 'F', 'R', 'S', 'J', 'B', 'B0', 'A'],
  study: ['B', 'MB', 'MC', 'GB', 'GC', 'N', 'B'],
  room: ['A', 'LD', 'LEP', 'LEA', 'LGB', 'LGB', 'LEA', 'LEP', 'LD', 'A'], // VIS-05: D was missing here since VIS-03D, and the chosen curtain (LGB) was never in it
  hall: ['HD', 'HV', 'HV', 'HD'],
};
/** Keeps the screen on, and asks again after it was away: the browser lets go of the lock each time. */
function awake() {
  let lock: { release(): Promise<void> } | null = null, on = true; const ask = async () => { if (!on || document.hidden) return; try { lock = await (navigator as unknown as { wakeLock?: { request(k: string): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen') ?? null; } catch { /* the player keeps the screen on */ } };
  document.addEventListener('visibilitychange', ask); void ask(); return () => { on = false; document.removeEventListener('visibilitychange', ask); void lock?.release().catch(() => {}); };
}
const watching = () => new Watch(pageScreen(() => device(game).resolution));
const away = async (why: string) => { sub.textContent = `Meting wacht: ${why}. Houd het scherm aan en rechtop zoals bij de start; deze ronde wordt opnieuw gedaan.`; await nap(500); };
/** VIS-05: what the numbers of a round depend on besides the version. */
const stateOf = () => { const { muurtest, compact, kamersLater, stand, resolution } = device(game), o = game.state.open; return { muurtest, compact, kamersLater, wonen: stand, beeld: resolution, deurenOpen: Object.keys(o).filter((k) => o[k]).sort() }; };
async function run(kind: Kind) {
  if (busy) return;
  busy = true; panel.classList.remove('open'); bar.textContent = 'Meten'; bar.setAttribute('aria-expanded', 'false');
  const before = { ...current }, plan = PLANS[kind], runs: Run[] = [], bad: { ronde: number; cfg: CfgId; reden: string; waarden: Run | null }[] = [], t0 = performance.now(), sleep = awake(), w = watching(), doors = { ...game.state.open };
  try {
    cover.hidden = false; cover.classList.add('thin'); table.replaceChildren(); acts.replaceChildren();
    for (let i = 0; i < plan.length; i++) {
      const id = plan[i], step = (t: string) => { msg.textContent = `Ronde ${i + 1} van ${plan.length}: ${CONFIGS[id].name.toLowerCase()}`; sub.textContent = t; };
      const { good, spoiled } = await undisturbed(w, async () => { // everything is built anew, so nothing of a spoiled round is left
        const r: Run = { cfg: id, costs: [] }; step('Wereld opbouwen'); await nap(40); game.state.open = { ...doors };
        await apply(game, CONFIGS[id]); current = { ...CONFIGS[id] }; r.stand = stateOf();
        for (const p of SPOTS) { if (w.look()) return r; step(p.name); await nap(20); r.costs.push(await cost(game, p)); }
        if ((kind === 'quick' || kind === 'room' || kind === 'hall') && !w.look()) { step('Vaste route'); r.route = await route(game, log); }
        return r;
      }, away);
      for (const s of spoiled) bad.push({ ronde: i + 1, cfg: id, reden: s.reason, waarden: s.value });
      if (!good) throw new Error(`ronde ${i + 1} is drie keer gestoord (${spoiled.at(-1)!.reason}); er is geen uitslag gemaakt`);
      runs.push(good);
    }
    report(kind, runs, bad, Math.round((performance.now() - t0) / 1000));
  } catch (e) { fail(e); } finally {
    cover.classList.remove('thin'); w.end(); sleep();
    busy = false; label();
    if (current.name !== before.name) sub.textContent += sub.textContent ? '' : `Je staat nu in: ${current.name.toLowerCase()}.`;
  }
}

/** VIS-02J: living room D made at the start against loaded on the way, in mirrored order. */
async function runLater(kind: 'later' | 'eerste' = 'later') { // 'eerste' (VIS-03F): room E+ from a file, materials first used on sight against prepared on the way (world/firstDraws.ts)
  const first = kind === 'eerste', id = first ? 'LEP' : 'LD', names = first ? ['Zonder', 'Voorbereid'] : ['Bij de start', 'Later laden'];
  if (busy) return;
  busy = true; panel.classList.remove('open'); bar.textContent = 'Meten'; bar.setAttribute('aria-expanded', 'false'); const w = watching(), sleep = awake();
  try {
    cover.hidden = false; cover.classList.add('thin'); table.replaceChildren(); acts.replaceChildren(); const R: { later: boolean; r: Awaited<ReturnType<typeof walkIn>> }[] = [];
    for (const [i, l] of [false, false, true, true, false].entries()) { msg.textContent = i ? `Ronde ${i} van 4: ${first ? (l ? 'materialen voorbereid' : 'zonder voorbereiding') : l ? 'later laden' : 'alles bij de start'}` : 'Opwarmen (telt niet mee)'; sub.textContent = 'Opbouwen en van de laan naar de bibliotheek lopen'; await nap(40); FIRST.on = !first || l; const r = await walkIn(game, CONFIGS[id], first || l); if (i) R.push({ later: l, r }); }
    current = { ...CONFIGS[id] }; const problem = w.look() && `Tijdens de meting: ${w.reason}. De uitslag telt niet; doe de meting opnieuw.`;
    const m = (l: boolean, k: keyof (typeof R)[0]['r']) => { const v = R.filter((x) => x.later === l).map((x) => x.r[k]); return v.reduce((a, b) => a + b, 0) / v.length; }, result = { soort: kind, versie: CONFIGS[id].name, datum: new Date().toISOString(), build: BUILD, probleem: problem, toestel: device(game), rondes: R };
    (window as unknown as { __result: object }).__result = result; msg.textContent = problem || (first ? 'Klaar: woonkamer E+, met en zonder materialen voorbereiden' : 'Klaar: woonkamer D, alles bij de start tegen later laden'); sub.textContent = 'Lager is beter. Zwaarste beeld = de grootste hapering tijdens het lopen.';
    const t = el('table'), h = el('tr'); h.append(el('th'), ...names.map((n) => el('th', '', n))); t.append(h); for (const [n, k] of [['Wereld opbouwen (ms)', 'build'], ['Mediaan per beeld (ms)', 'median'], ['P95 (ms)', 'p95'], ['Zwaarste beeld (ms)', 'worst'], ['Beelden met blokken', 'missing']] as const) { const q = el('tr'); q.append(el('td', '', n), el('td', '', f1(m(false, k))), el('td', '', f1(m(true, k)))); t.append(q); } table.replaceChildren(t);
    const send = btn('Bewaar voor Claude', () => void save(result, send)); acts.replaceChildren(send, btn('Kopieer', () => void copy(JSON.stringify(result))), btn('Verder rondlopen', () => { cover.hidden = true; resume(game); log.reset(); }));
  } catch (e) { fail(e); } finally { FIRST.on = true; cover.classList.remove('thin'); w.end(); sleep(); busy = false; label(); }
}

/** VIS-03D: what more pixels, soft edges and real shadows cost this device. Soft edges need a new drawing surface, so the test reloads itself twice. */
/** VIS-04B: these tests used to measure E+ whatever was chosen. They now take the heerd variant you stand in, else E+ Assets, and say which one in the result. */
const subject = (): CfgId => (Object.keys(CONFIGS) as CfgId[]).find((id) => CONFIGS[id].name === current.name && /^(LE|LG|H)/.test(id)) ?? 'LEA';
const STAGES = [{ aa: false, quality: 'low' }, { aa: true, quality: 'low' }, { aa: true, quality: 'high' }] as const, SHARP = [1, 1.25, 1.5, 2, 1];
type Row = { aa: boolean; schaduw: boolean; dpr: number; plekken: Cost[]; route?: Frames };
function startSweep() { const cfg = subject(); memo.sweep = { cfg, stage: 0, rows: [], at: Date.now() }; Object.assign(memo, STAGES[0], { cfg, dpr: undefined, pose: undefined }); remember(); location.reload(); }
async function sweep() {
  busy = true; const S = memo.sweep!, C = CONFIGS[S.cfg], st = STAGES[S.stage], sleep = awake(), w = new Watch(pageScreen(() => '')); /* the sharpness changes the picture itself: only the screen counts */
  try {
    cover.hidden = false; cover.classList.add('thin'); msg.textContent = 'Wereld opbouwen'; await nap(40); await apply(game, C); current = { ...C };
    for (const [i, d] of SHARP.entries()) { memo.dpr = d; game.resize(); const row: Row = { aa: st.aa, schaduw: st.quality === 'high', dpr: d, plekken: [] };
      for (const p of [SPOTS[0], SPOTS[3], ROOM_SPOTS[0]]) { msg.textContent = `Deel ${S.stage + 1} van 3: ${st.aa ? 'zachte' : 'harde'} randen${st.quality === 'high' ? ' en schaduwen' : ''}, scherpte ${d.toLocaleString('nl')}`; sub.textContent = p.name; await nap(20); row.plekken.push(await cost(game, p, 160, 5)); }
      if (i === 2 || i === 3) { sub.textContent = 'Vaste route'; row.route = await route(game, log); } S.rows.push(row); }
    if (w.look()) throw new Error(w.reason + '; er is geen uitslag gemaakt: begin opnieuw met Meting: beeldkwaliteit');
    if (S.stage < STAGES.length - 1) { S.stage++; Object.assign(memo, STAGES[S.stage], { dpr: undefined }); remember(); location.reload(); return; }
    const rows = S.rows, at = S.at; memo.sweep = undefined; memo.dpr = undefined; remember();
    const result = { soort: 'beeldkwaliteit', cfg: S.cfg, versie: C.name, datum: new Date().toISOString(), build: BUILD, seconden: Math.round((Date.now() - at) / 1000), toestel: device(game), rijen: rows };
    (window as unknown as { __result: object }).__result = result; msg.textContent = 'Klaar: wat scherpte, zachte randen en schaduwen kosten in ' + C.name; sub.textContent = 'Rekentijd per beeld in ms. Onder 16,7 ms is 60 beelden per seconde haalbaar. De laatste regel per deel is de controle: gelijk aan de eerste betekent een rustige meting.';
    const t = el('table'), h = el('tr'); h.append(...['Stand', 'Scherpte', SPOTS[0].name, SPOTS[3].name, ROOM_SPOTS[0].name, 'FPS route', 'P95'].map((x) => el('th', '', x))); t.append(h);
    for (const r of rows) { const q = el('tr'); q.append(el('td', '', r.schaduw ? 'zacht + schaduw' : r.aa ? 'zacht' : 'hard'), el('td', '', r.dpr.toLocaleString('nl')), ...r.plekken.map((p) => el('td', '', f1(p.ms))), el('td', '', r.route ? f1(r.route.fps) : ''), el('td', '', r.route ? f1(r.route.p95) : '')); t.append(q); } table.replaceChildren(t);
    const send = btn('Bewaar voor Claude', () => void save(result, send)); acts.replaceChildren(send, btn('Kopieer', () => void copy(JSON.stringify(result))), btn('Verder rondlopen', () => { cover.hidden = true; resume(game); log.reset(); }));
  } catch (e) { memo.sweep = undefined; remember(); fail(e); } finally { cover.classList.remove('thin'); w.end(); sleep(); busy = false; label(); }
}

/** VIS-05F: every version at three sharpnesses, everything kept apart per round. Three pages, since soft edges need a new drawing surface; what was measured travels along in window.name. */
function startPhone() { memo.phone = { step: 0, rows: [], bad: [], at: Date.now(), was: subject() }; Object.assign(memo, STEPS[0], { quality: 'low', cfg: ORDER[0], sweep: undefined, pose: undefined }); remember(); location.reload(); }
async function phone() {
  busy = true; const P = memo.phone!, st = STEPS[P.step], sleep = awake(), w = watching(), steps = STEPS.filter((s) => s.dpr <= Math.max(1, devicePixelRatio)), n = (x: number) => x.toLocaleString('nl');
  try {
    cover.hidden = false; cover.classList.add('thin'); table.replaceChildren(); acts.replaceChildren();
    for (const [i, id] of ORDER.entries()) {
      msg.textContent = `Deel ${P.step + 1} van ${steps.length}, ronde ${i + 1} van ${ORDER.length}: ${CONFIGS[id].name.toLowerCase()}, scherpte ${n(st.dpr)}`;
      const { good, spoiled } = await undisturbed(w, () => phoneRound(game, CONFIGS[id], id, P.at, (t) => { sub.textContent = t; }, () => w.look()), away); current = { ...CONFIGS[id] };
      for (const s of spoiled) P.bad.push({ deel: P.step + 1, ronde: i + 1, cfg: id, reden: s.reason });
      if (!good) throw new Error(`ronde ${i + 1} is drie keer gestoord (${spoiled.at(-1)!.reason}); er is geen uitslag gemaakt`);
      P.rows.push(good);
    }
    if (P.step < steps.length - 1) { P.step++; Object.assign(memo, STEPS[P.step], { cfg: ORDER[0] }); remember(); location.reload(); return; }
    const rows = P.rows, drift = steps.map((_, k) => { const a = rows[k * ORDER.length].spots, b = rows[(k + 1) * ORDER.length - 1].spots, t = (q: Cost[]) => q.reduce((x, y) => x + y.ms, 0); return +(t(b) / t(a) - 1).toFixed(3); });
    const result = { soort: 'telefoon', datum: new Date().toISOString(), build: BUILD, seconden: Math.round((Date.now() - P.at) / 1000), probleem: '', toestel: device(game), verloopPerDeel: drift, route: { meter: Math.round(WALK.slice(1).reduce((t, b, i) => t + Math.hypot(b[0] - WALK[i][0], b[1] - WALK[i][1]), 0)), snelheid: PACE.speed }, gestoord: P.bad, rondes: rows };
    memo.phone = undefined; memo.dpr = memo.aa = undefined; memo.cfg = P.was; remember();
    (window as unknown as { __result: object }).__result = result; msg.textContent = `Klaar: alle hallen bij ${steps.length === 1 ? 'één scherpte' : `${steps.length} scherptes`}`; sub.textContent = `${advice(rows)} Verloop per deel: ${drift.map((d) => `${Math.round(d * 100)}%`).join(', ')}${drift.some((d) => Math.abs(d) > 0.15) ? '; de telefoon werd warm, dus meet later nog eens' : ''}.${P.bad.length ? ` ${P.bad.length} gestoorde rondes zijn overgedaan.` : ''}`;
    const t = el('table'), h = el('tr'); h.append(...['Versie', 'Scherpte', 'Beeldpunten', 'FPS', 'P50', 'P95', 'P99', 'Haperingen', 'Hal (ms)', 'Wonen (ms)', 'Opbouwen (s)'].map((x) => el('th', '', x))); t.append(h);
    for (const r of rows) { const q = el('tr'); q.append(...[CONFIGS[r.cfg].name, `${n(r.dpr)}${r.aa ? ' zacht' : ''}`, r.resolution, f1(r.walk.fps), f1(r.walk.median), f1(r.walk.p95), f1(r.walk.p99), String(r.walk.hitches), f1(r.spots[0].ms), f1(r.spots[1].ms), f1(r.build / 1000)].map((x) => el('td', '', x))); t.append(q); } table.replaceChildren(t);
    const send = btn('Bewaar voor Claude', () => void save(result, send)); acts.replaceChildren(send, btn('Kopieer', () => void copy(JSON.stringify(result))), btn('Verder rondlopen', () => { cover.hidden = true; resume(game); log.reset(); }));
  } catch (e) { memo.phone = undefined; memo.dpr = memo.aa = undefined; remember(); fail(e); } finally { cover.classList.remove('thin'); w.end(); sleep(); busy = false; label(); }
}

/** VIS-03G: one measurement with a cover, the screen kept on, and a check that nothing disturbed it. */
async function quiet(work: (undisturbed: () => boolean) => Promise<{ result: object; title: string; text: string; rows: string[][] }>) {
  if (busy) return; busy = true; panel.classList.remove('open'); bar.textContent = 'Meten'; bar.setAttribute('aria-expanded', 'false');
  const w = watching(), sleep = awake();
  try {
    cover.hidden = false; cover.classList.add('thin'); table.replaceChildren(); acts.replaceChildren(); msg.textContent = 'Wereld opbouwen'; sub.textContent = ''; await nap(40); const cfg = subject(), C = CONFIGS[cfg]; await apply(game, C); current = { ...C };
    const { result, title, text, rows } = await work(() => !w.look()), problem = w.look() && `Tijdens de meting: ${w.reason}. De uitslag telt niet; doe de meting opnieuw.`;
    const all = { cfg, versie: C.name, datum: new Date().toISOString(), build: BUILD, probleem: problem, toestel: device(game), ...result }; (window as unknown as { __result: object }).__result = all; msg.textContent = problem || title; sub.textContent = text;
    const t = el('table'); rows.forEach((r, i) => { const q = el('tr'); q.append(...r.map((x) => el(i ? 'td' : 'th', '', x))); t.append(q); }); table.replaceChildren(t);
    const send = btn('Bewaar voor Claude', () => void save(all, send)); acts.replaceChildren(send, btn('Kopieer', () => void copy(JSON.stringify(all))), btn('Verder rondlopen', () => { cover.hidden = true; resume(game); log.reset(); }));
  } catch (e) { fail(e); } finally { cover.classList.remove('thin'); w.end(); sleep(); busy = false; label(); }
}
/** What leaving out what stands behind walls costs and saves on this device; mirrored order. */
function runWalls() { return quiet(async () => {
  const spots = [SPOTS[2], SPOTS[3], SPOTS[4], ROOM_SPOTS[0]], R: { aan: boolean; plekken: Cost[]; route: Frames; test: number }[] = [], order = [false, true, true, false];
  try { for (const [i, on] of order.entries()) { OCCLUSION.on = on; const plekken: Cost[] = []; for (const p of spots) { msg.textContent = `Ronde ${i + 1} van 4: ${on ? 'weglaten' : 'alles tekenen'}`; sub.textContent = p.name; await nap(20); plekken.push(await cost(game, p)); } sub.textContent = 'Vaste route'; const r = await route(game, log); R.push({ aan: on, plekken, route: r, test: game.world!.scene.userData.occlusion?.ms ?? 0 }); } } finally { OCCLUSION.on = true; }
  const m = (on: boolean, f: (r: (typeof R)[0]) => number) => { const v = R.filter((r) => r.aan === on).map(f); return f1(v.reduce((a, b) => a + b, 0) / v.length); };
  return { result: { soort: 'muurtest', rondes: R }, title: 'Klaar: alles tekenen tegen weglaten wat achter muren staat', text: 'Lager is beter, behalve bij FPS.', rows: [['ms per beeld', 'Alles tekenen', 'Weglaten'], ...spots.map((p, k) => [p.name, m(false, (r) => r.plekken[k].ms), m(true, (r) => r.plekken[k].ms)]), ['FPS op de route', m(false, (r) => r.route.fps), m(true, (r) => r.route.fps)], ['P95 op de route', m(false, (r) => r.route.p95), m(true, (r) => r.route.p95)]] };
}); }
/** Heat: the same walk for ten minutes, and the cost of one spot at the start and the end. `memo`-free: nothing changes but the time. */
function runLong(minutes = 10) { return quiet(async (undisturbed) => {
  const t0 = performance.now(), laps: { minuut: number; fps: number; median: number; p95: number; p99: number; hitches: number; slow: number }[] = [], first = await cost(game, SPOTS[3]);
  while (performance.now() - t0 < minutes * 60000 && undisturbed()) { const at = (performance.now() - t0) / 60000; msg.textContent = `Duurtest: minuut ${Math.floor(at) + 1} van ${minutes}`; sub.textContent = 'Vaste route, steeds opnieuw'; const r = await route(game, log); laps.push({ minuut: +at.toFixed(2), fps: +r.fps.toFixed(1), median: +r.median.toFixed(2), p95: +r.p95.toFixed(2), p99: +(r.p99 ?? 0).toFixed(2), hitches: r.hitches ?? 0, slow: r.slow }); }
  const end = await cost(game, SPOTS[3]), rows: string[][] = [['Minuut', 'FPS', 'Mediaan (ms)', 'P95 (ms)', 'P99 (ms)']]; for (let k = 0; k < minutes; k += 2) { const v = laps.filter((l) => l.minuut >= k && l.minuut < k + 2), a = (f: (l: (typeof laps)[0]) => number) => (v.length ? f1(v.reduce((n, l) => n + f(l), 0) / v.length) : '–'); rows.push([`${k + 1}–${Math.min(minutes, k + 2)}`, a((l) => l.fps), a((l) => l.median), a((l) => l.p95), a((l) => l.p99)]); }
  return { result: { soort: 'duurtest', minuten: minutes, rondes: laps, begin: first, eind: end }, title: `Klaar: ${minutes} minuten lopen in ${current.name}`, text: `Woonkamer aan het begin ${f1(first.ms)} ms per beeld, aan het eind ${f1(end.ms)} ms. Loopt dat op, dan wordt de telefoon warm.`, rows };
}); }

const f1 = (n: number) => n.toLocaleString('nl', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
function report(kind: string, runs: Run[], bad: object[], seconds: number) {
  const problem = '';
  const ids = [...new Set(runs.map((r) => r.cfg))];
  const mean = (id: CfgId, k: number) => { const m = runs.filter((r) => r.cfg === id).map((r) => r.costs[k].ms); return m.reduce((a, b) => a + b, 0) / m.length; };
  const total = (id: CfgId) => SPOTS.reduce((t, _, k) => t + mean(id, k), 0) / SPOTS.length;
  const base = runs[0].cfg, to: CfgId = kind === 'room' ? 'LGB' : kind === 'hall' ? 'HV' : kind === 'study' ? 'N' : 'B', as = runs.filter((r) => r.cfg === base), sum = (r: Run) => r.costs.reduce((t, c) => t + c.ms, 0);
  const drift = sum(as[as.length - 1]) / sum(as[0]) - 1; // the same version, first and last: heat and noise
  const result = { soort: kind, datum: new Date().toISOString(), build: BUILD, seconden: seconds, probleem: problem, verloop: +drift.toFixed(3), toestel: device(game), /** not part of any average */ gestoord: bad, rondes: runs.map((r) => ({ versie: r.cfg, naam: CONFIGS[r.cfg].name, stand: r.stand, route: r.route, plekken: r.costs.map((c) => ({ ...c, ms: +c.ms.toFixed(2), min: +c.min.toFixed(2), submit: +c.submit.toFixed(2) })) })) };
  (window as unknown as { __result: object }).__result = result;
  const extra = total(to) / total(base) - 1;
  msg.textContent = problem || `${CONFIGS[to].name} kost ${extra >= 0 ? `${Math.round(extra * 100)}% meer` : `${Math.round(-extra * 100)}% minder`} rekentijd per beeld`;
  sub.textContent = `${f1(total(base))} → ${f1(total(to))} ms gemiddeld. Verloop tijdens de meting: ${Math.round(drift * 100)}%${Math.abs(drift) > 0.1 ? ', dus laat je telefoon afkoelen en meet nog eens' : ''}.${bad.length ? ` ${bad.length} gestoorde ${bad.length > 1 ? 'rondes zijn' : 'ronde is'} overgedaan en telt niet mee.` : ''}`;
  const t = el('table'), head = el('tr'); head.append(el('th', '', 'ms per beeld'), ...ids.map((i) => el('th', '', CONFIGS[i].name))); t.append(head);
  SPOTS.forEach((p, k) => { const tr = el('tr'); tr.append(el('td', '', p.name), ...ids.map((i) => el('td', '', f1(mean(i, k))))); t.append(tr); });
  const routes = (id: CfgId) => runs.filter((r) => r.cfg === id && r.route).map((r) => r.route!);
  if (kind === 'quick' || kind === 'room' || kind === 'hall') for (const [n, g] of [['FPS op de route', (r: Frames) => r.fps], ['P95 op de route (ms)', (r: Frames) => r.p95], ['P99 op de route (ms)', (r: Frames) => r.p99 ?? 0], ['Haperingen boven 50 ms', (r: Frames) => r.hitches ?? 0]] as const) {
    const tr = el('tr'); tr.append(el('td', '', n), ...ids.map((i) => el('td', '', f1(routes(i).reduce((a, r) => a + g(r), 0) / routes(i).length)))); t.append(tr);
  }
  table.replaceChildren(t);
  const json = JSON.stringify(result);
  const send = btn('Bewaar voor Claude', () => void save(result, send));
  acts.replaceChildren(send, btn('Kopieer', () => void copy(json)), btn('Verder rondlopen', () => { cover.hidden = true; resume(game); log.reset(); }));
}
async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); toast('Gekopieerd'); } catch {
    const a = el('textarea'); a.value = text; a.readOnly = true; table.replaceChildren(a); cover.hidden = false; a.focus(); a.select(); // copy by hand
  }
}
const toast = (t: string) => game.ui.toast(t);
async function save(result: object, b: HTMLButtonElement) {
  b.disabled = true; b.textContent = 'Bewaren…';
  try {
    type Db = { doc(p: string): { set(v: object): Promise<void> } };
    const claude = (window as unknown as { claude?: { use(n: string): Promise<Db | null> } }).claude;
    const db = claude && await Promise.race([claude.use('db'), nap(15000).then(() => null)]);
    if (!db) throw new Error('geen opslag');
    await db.doc(`metingen/m${Date.now()}`).set({ json: JSON.stringify(result) });
    b.textContent = 'Bewaard';
  } catch { b.disabled = false; b.textContent = 'Bewaren lukt hier niet: gebruik Kopieer'; }
}

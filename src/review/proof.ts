// PERF-01 — what a measurement may claim. Until 28 December 2026 "pictures a second" was the time between two calls of the browser: that says how often the game was ASKED for a
// picture, not that it drew one, and nothing about the graphics card having finished it. This counts each of those apart:
//   callbacks   the browser asked                      pictures   three.js went through a whole render (its own counter, not ours)
//   poses       the camera stood somewhere else         finished   the graphics card reports the picture done (a fence, WebGL 2)
//   cpu         the game's own work for one picture     gpu        the card's own clock, only where the browser gives it, and only when it says the value is good
// What nobody can measure from inside a page: whether the screen showed the picture. That stays "unknown" here.
import type { Game } from '../core/game';
import { draw, nap, priv } from './bench';
import { caught, Fences, gpuVerdict, perPicture, quantile, range, spread, type Evidence, type Spread, type Surface } from './proofRules';
export { caught, complete, doubts, Fences, type Evidence } from './proofRules';

type GL = WebGL2RenderingContext;
interface TimerExt { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }
/** The card's own clock. Values taken while the card changed its clock ("disjoint") are thrown away and counted. */
export class GpuClock {
  readonly ext: TimerExt | null; private open: WebGLQuery[] = []; private busy = false; ms: number[] = []; dropped = 0; asked = 0;
  constructor(private gl: GL) { this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExt | null; }
  begin() { if (!this.ext || this.busy || this.open.length > 8) return; const q = this.gl.createQuery(); if (!q) return; this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.open.push(q); this.busy = true; this.asked++; }
  end() { if (this.ext && this.busy) { this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.busy = false; } }
  look() {
    if (!this.ext || !this.open.length || this.busy) return; const gl = this.gl;
    if (gl.getParameter(this.ext.GPU_DISJOINT_EXT)) { this.dropped += this.open.length; for (const q of this.open) gl.deleteQuery(q); this.open.length = 0; return; }
    while (this.open.length && gl.getQueryParameter(this.open[0], gl.QUERY_RESULT_AVAILABLE)) { const q = this.open.shift()!; this.ms.push(gl.getQueryParameter(q, gl.QUERY_RESULT) as number / 1e6); gl.deleteQuery(q); }
  }
  drop() { this.end(); for (const q of this.open) this.gl.deleteQuery(q); this.open.length = 0; }
  /** `null` with the reason, rather than a number that only looks like one: a clock that gives nothing, always zero, or mostly spoiled values does not count. */
  result(): { gpu: Spread | null; gpuWhy: string; gpuSamples: number; gpuDropped: number } { const { gpu, why } = gpuVerdict(!!this.ext, this.ms, this.asked, this.dropped); return { gpu, gpuWhy: why, gpuSamples: this.ms.length, gpuDropped: this.dropped }; }
}
/** The drawing surface as the card has it, not as the game asked for it: a browser may give a smaller one. */
export function surface(g: Game): Surface {
  const gl = g.renderer.getContext() as GL, c = gl.canvas as HTMLCanvasElement, dpr = g.renderer.getPixelRatio(), was = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) as WebGLFramebuffer | null; gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); const samples = gl.getParameter(gl.SAMPLES) as number; gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, was);
  return { canvas: [c.width, c.height], buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight], expected: [Math.floor(innerWidth * dpr), Math.floor(innerHeight * dpr)], samples, askedAA: !!gl.getContextAttributes()?.antialias };
}

/** With shadows the sun draws the house once more, but only now and then: that is work, so it counts for the load, and it is not in the picture, so it does not count for whether the house was all there. In a picture with the sun large shapes go in whole instead of only the part in view (world/occlusion.ts): never compare one with one without. */
export function sunPass(renderer: Game['renderer']): { tris: number; undo(): void } {
  const m = renderer.shadowMap, paint = m.render, i = renderer.info.render, sun = { tris: 0, undo: () => { m.render = paint; } }; m.render = (...a) => { const n = i.triangles; paint.apply(m, a); sun.tris += i.triangles - n; }; return sun;
}

/** Stands between the game and its renderer for as long as it is on. `skip`: draws only one in so many turns, the control that the count has to catch. `after`: more work for the card. */
export class Proof {
  static skip = 1; static after: (() => void) | null = null; /** where on the way the camera is, set by whoever moves it; what was drawn there */ mark = 0; readonly seen: { at: number; tris: number; /** the sun drew too */ sun: boolean }[] = [];
  private on = false; private t0 = 0; private callbacks = 0; private pictures = 0; private poses = 0; private k = 0; private cpu: number[] = []; private tris: number[] = []; private calls: number[] = []; private last = ''; private undo: (() => void)[] = [];
  private fences: Fences; private clock: GpuClock;
  constructor(private g: Game) { const gl = g.renderer.getContext() as GL; this.fences = new Fences(gl); this.clock = new GpuClock(gl); }
  start() {
    const g = this.g, p = priv(g), m = p.mushroomVision, paint = m.render, turn = p.frame, info = g.renderer.info.render, cam = p.camera.matrixWorld.elements; const sun = sunPass(g.renderer); this.on = true;
    m.render = (...a) => { if (this.k++ % Proof.skip) return; const n = info.frame; sun.tris = 0; this.clock.begin(); paint.apply(m, a); Proof.after?.(); this.clock.end(); if (info.frame === n || !info.calls) return; // three counts for itself: a picture that was not drawn is not counted
      this.pictures++; this.fences.add(); this.tris.push(info.triangles); this.seen.push({ at: this.mark, tris: info.triangles - sun.tris, sun: sun.tris > 0 }); this.calls.push(info.calls); const at = `${cam[12].toFixed(3)} ${cam[13].toFixed(3)} ${cam[14].toFixed(3)} ${cam[8].toFixed(4)} ${cam[10].toFixed(4)}`; if (at !== this.last) this.poses++; this.last = at; };
    p.frame = (t) => { const u = performance.now(); turn(t); this.cpu.push(performance.now() - u); };
    this.undo = [sun.undo, () => { m.render = paint; }, () => { p.frame = turn; }]; this.t0 = performance.now();
    const ask = () => { if (!this.on) return; this.callbacks++; this.fences.look(); this.clock.look(); requestAnimationFrame(ask); }; requestAnimationFrame(ask);
  }
  /** Gives the card at most two seconds for what is still waiting; that time does not count. */
  async stop(): Promise<Evidence> {
    this.on = false; const seconds = (performance.now() - this.t0) / 1000, inTime = this.fences.done; for (const f of this.undo) f();
    for (let i = 0; i < 100 && this.fences.pending; i++) { await nap(20); this.fences.look(); this.clock.look(); }
    const r = (n: number) => +(n / Math.max(0.001, seconds)).toFixed(1), out: Evidence = { seconds: +seconds.toFixed(2), callbacks: this.callbacks, pictures: this.pictures, poses: this.poses, finished: this.fences.done, rate: { asked: r(this.callbacks), drawn: r(this.pictures), finished: r(inTime) }, backlog: this.fences.most, wait: spread(this.fences.waits), fenceFailed: this.fences.failed, cpu: spread(this.cpu), ...this.clock.result(), tris: range(this.tris), calls: range(this.calls), surface: surface(this.g), shown: 'onbekend' };
    this.fences.drop(); this.clock.drop(); return out;
  }
}
/** Pictures one after the other, as fast as the card finishes them, with two under way as in the game itself. No reading back: that would make the processor and the card wait for each other. */
export interface Flow { /** ms per finished picture */ ms: number; pictures: number; /** ms the processor needs to hand one over */ submit: number }
const turnOver = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
export async function flow(g: Game, ms = 1200, under = 2): Promise<Flow> {
  const f = new Fences(g.renderer.getContext() as GL), sub: number[] = [], t0 = performance.now(); let u = t0;
  while (u - t0 < ms || f.done < 6) { f.look(); while (f.pending < under) { const t = performance.now(); draw(g); Proof.after?.(); f.add(); sub.push(performance.now() - t); if (f.failed) break; } await turnOver(); u = performance.now(); if (u - t0 > ms * 8 || f.failed) break; }
  const out = { ms: +perPicture(f.at).toFixed(2), pictures: f.done, submit: +quantile(sub, 0.5).toFixed(2) }; f.drop(); return out;
}

/** More work for the card and next to none for the processor: every pixel does a sum of `turns` steps and adds nothing one can see. */
export class Load {
  turns = 0; private p: WebGLProgram; private u: WebGLUniformLocation | null; private gl: GL;
  constructor(private g: Game) {
    const gl = (this.gl = g.renderer.getContext() as GL), sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); return x; }, p = (this.p = gl.createProgram()!);
    gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}'));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;uniform int n;out vec4 o;void main(){float a=gl_FragCoord.x*.013,b=gl_FragCoord.y*.017;for(int i=0;i<n;i++){a=fract(sin(a*1.7+b)*43.3);b=fract(cos(b*1.3-a)*37.1);}o=vec4(vec3((a+b)*1e-7),0.);}'));
    gl.linkProgram(p); this.u = gl.getUniformLocation(p, 'n');
  }
  run = () => { const gl = this.gl; if (!this.turns) return; gl.bindVertexArray(null); gl.useProgram(this.p); gl.uniform1i(this.u, this.turns); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArrays(gl.TRIANGLES, 0, 3); this.g.renderer.resetState(); };
  end() { this.turns = 0; this.gl.deleteProgram(this.p); }
}

/** Does the measurement see what it has to see? Three controls, on this device, before anything is measured. */
export interface Selfcheck { plain: Evidence; third: Evidence; load: { turns: number; ms: number }[]; heavy: Evidence; caught: { third: boolean; load: boolean; heavy: boolean }; good: boolean; words: string[] }
export async function selfcheck(g: Game, step: (t: string) => void, resume: () => void, pause: () => void): Promise<Selfcheck> {
  const run = async (s: number) => { const p = new Proof(g); resume(); await nap(250); p.start(); await nap(s * 1000); const e = await p.stop(); pause(); return e; }, L = new Load(g), load: { turns: number; ms: number }[] = [];
  try {
    step('Controle: gewoon tekenen'); const plain = await run(2); step('Controle: het spel tekent expres te weinig'); Proof.skip = 3; const third = await run(2); Proof.skip = 1;
    step('Controle: de videokaart krijgt expres meer werk'); await flow(g, 500); const base = (await flow(g, 900)).ms; load.push({ turns: 0, ms: base }); Proof.after = L.run;
    let n = 8; for (; n < 4096; n *= 2) { L.turns = n; if ((await flow(g, 250)).ms > base * 1.6 + 4) break; await nap(0); } for (const k of [1, 2]) { L.turns = n * k; load.push({ turns: n * k, ms: (await flow(g, 900)).ms }); }
    while (load[2].ms < 20 && L.turns < 65536 && load[2].ms * (L.turns * 2 / (n * 2)) < 40) L.turns *= 2; const heavy = await run(2), c = caught(plain, third, load, heavy), good = c.third && c.load && c.heavy;
    return { plain, third, load, heavy, caught: c, good, words: [!c.third && 'te weinig tekenen werd niet opgemerkt', !c.load && 'meer werk voor de videokaart was niet terug te zien', !c.heavy && 'een te zware videokaart was niet terug te zien in de beelden per seconde'].filter((x): x is string => !!x) };
  } finally { Proof.skip = 1; Proof.after = null; L.end(); g.renderer.resetState(); }
}

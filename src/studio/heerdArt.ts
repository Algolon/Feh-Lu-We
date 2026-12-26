// VIS-03C: what is painted, glazed or woven in living room E, on one picture of 1024 × 1024. The tiles are the house's own:
// manganese and blue on tin glaze, as in farmhouses along the Veluwe, with the animals and plants of this estate. Drawn by
// code (scripts/assets/pack.mjs … pictures); no clue, name or date. Motifs repeat at random so that nobody reads them as a code.
import * as THREE from 'three';
import { LATER } from '../core/study';
import { surface } from '../world/surfaces';
import { FIRE_UNIFORMS } from '../world/fire';
import { define } from './response';
import { rng } from './veluwe';

const N = 1024, T = 128;
export const ART = { rug: [0, 256, 640, 516], runner: [0, 780, 640, 240], check: [640, 256, 384, 128], plaid: [640, 384, 384, 256], plateA: [640, 640, 192, 192], plateB: [832, 640, 192, 192] } as const;
export type ArtId = keyof typeof ART;
type X = CanvasRenderingContext2D;
const BLUE = '#3d5a7c', MANG = '#5d4256';

/** Twelve silhouettes in a 100 × 100 box: fill, brush lines, what stays white. */
const MOTIFS: [fill: string, line: string, white?: string][] = [
  ['M30 62Q34 48 50 48L62 46Q66 38 68 32L74 28L80 33L74 38Q72 48 70 56L69 62L70 82L66 82L64 66L44 66L42 82L38 82L38 66L34 82L30 82Z', 'M70 29Q66 20 58 16M66 22L61 24M72 28Q76 18 84 14M76 20L82 22'], // red deer
  ['M20 62Q22 44 44 42Q62 38 74 52L86 62L84 67L74 68L70 80L66 80L64 70L42 70L40 80L36 80L34 69L28 80L24 80Z', 'M30 46L27 40M38 43L36 36M46 41L45 34M54 41L54 34M20 60Q14 58 16 52'], // boar
  ['M28 58Q22 48 32 44Q34 34 44 38Q52 30 60 38Q70 36 70 46Q76 52 68 58Q66 68 56 66Q46 72 40 66Q28 68 28 58ZM68 42Q78 38 82 46Q82 54 74 54Z', 'M38 66L38 82M44 68L44 82M58 67L58 82M64 65L64 82'], // heath sheep
  ['M34 80Q30 62 42 54Q52 48 56 44Q52 26 56 18Q61 28 61 40Q64 26 69 20Q70 34 66 44Q74 48 72 54Q68 58 62 58L64 80L56 80L54 68L46 80Z', 'M30 76Q26 74 28 70'], // hare
  ['M50 24Q66 22 66 46Q66 72 50 80Q34 72 34 46Q34 22 50 24Z', 'M22 82Q50 76 80 84M36 26L38 32M64 26L62 32', 'M42 36m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M58 36m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0'], // owl
  ['M26 34Q34 20 48 24Q62 16 72 28Q80 36 68 40Q50 44 36 42Q24 42 26 34ZM52 50Q62 44 74 50Q76 56 64 57Q54 58 52 50Z', 'M48 40Q46 60 50 84M49 60Q56 58 62 54M24 86Q50 80 78 86'], // Scots pine
  ['M24 52Q28 26 50 24Q72 26 76 52Q50 60 24 52ZM44 57L42 79Q50 83 58 79L56 57Z', 'M22 84Q30 78 34 84M66 84Q70 78 76 83', 'M38 40a3 3 0 1 0 6 0a3 3 0 1 0-6 0M54 36a3 3 0 1 0 6 0a3 3 0 1 0-6 0M50 48a3 3 0 1 0 6 0a3 3 0 1 0-6 0M64 46a2 2 0 1 0 4 0a2 2 0 1 0-4 0'], // toadstool
  ['M34 30a4 4 0 1 0 8 0a4 4 0 1 0-8 0M42 22a4 4 0 1 0 8 0a4 4 0 1 0-8 0M30 42a4 4 0 1 0 8 0a4 4 0 1 0-8 0M52 30a4 4 0 1 0 8 0a4 4 0 1 0-8 0M60 40a4 4 0 1 0 8 0a4 4 0 1 0-8 0M56 50a4 4 0 1 0 8 0a4 4 0 1 0-8 0M34 54a4 4 0 1 0 8 0a4 4 0 1 0-8 0', 'M50 84Q48 60 46 26M48 58Q42 50 34 34M49 62Q58 54 64 42M48 66Q42 62 38 58'], // heather
  ['M50 20Q58 26 56 32Q66 34 62 42Q72 46 66 54Q72 62 60 66Q56 74 50 74Q44 74 40 66Q28 62 34 54Q28 46 38 42Q34 34 44 32Q42 26 50 20Z', 'M50 30L50 88M50 46L58 40M50 46L42 40M50 58L60 52M50 58L40 52'], // oak leaf
  ['M22 60Q34 48 52 54Q60 56 62 44Q62 28 70 26Q78 26 80 32L88 35L79 37Q74 40 73 50Q72 70 54 70Q36 72 22 60Z', 'M50 70L48 82L42 82M58 69L58 82L52 82M34 60Q44 64 54 60'], // goose
  ['M22 54L32 32L68 32L78 54ZM28 54L28 80L72 80L72 54Z', 'M18 82L84 82M60 32L60 24L66 24L66 32M14 80Q10 66 18 60Q24 68 18 80', 'M35 61h8v10h-8zM57 61h8v10h-8zM47 63h7v17h-7z'], // a house under a hipped roof
  ['M22 72Q22 46 48 44Q66 44 74 60L86 68L82 73L66 74L30 75Z', 'M30 50L25 42M38 46L35 37M46 44L45 34M54 45L56 35M62 48L66 40M27 58L19 53M34 75L34 80M58 75L58 80'], // hedgehog
];
function motif(x: X, i: number, cx: number, cy: number, s: number, ink: string, flip: boolean, r: () => number) {
  const [f, l, w] = MOTIFS[i]; x.save(); x.translate(cx, cy); x.scale(flip ? -s : s, s); x.translate(-50, -52); x.lineCap = x.lineJoin = 'round';
  x.fillStyle = ink; x.globalAlpha = 0.52; x.fill(new Path2D(f)); x.globalAlpha = 0.22; x.translate(1.5, 2); x.fill(new Path2D(f)); x.translate(-1.5, -2); // two coats: the second lies a little beside the first
  x.globalAlpha = 0.85; x.strokeStyle = ink; x.lineWidth = 1.7 + r(); x.stroke(new Path2D(f)); x.lineWidth = 2.2; x.stroke(new Path2D(l)); if (w) { x.globalAlpha = 0.95; x.fillStyle = '#e9e6da'; x.fill(new Path2D(w)); } x.restore();
}
function tile(x: X, i: number, ox: number, oy: number) {
  const r = rng(40 + i); x.save(); x.beginPath(); x.rect(ox, oy, T, T); x.clip(); const k = r() * 10 - 5; x.fillStyle = `rgb(${228 + k},${225 + k},${211 + k * 1.4})`; x.fillRect(ox, oy, T, T);
  for (let j = 0; j < 26; j++) { const a = ox + r() * T, b = oy + r() * T, q = 10 + r() * 34, g = x.createRadialGradient(a, b, 0, a, b, q), c = r() > 0.5 ? '255,253,242' : '196,196,188'; g.addColorStop(0, `rgba(${c},0.10)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(ox, oy, T, T); }
  if (i > 3) { const ink = i % 3 ? MANG : BLUE; motif(x, i - 4, ox + 64, oy + 62, 0.78, ink, r() > 0.5, r); x.strokeStyle = ink; x.lineWidth = 2.2; x.globalAlpha = 0.6; for (const [a, b, u, v] of [[0, 0, 1, 1], [T, 0, -1, 1], [0, T, 1, -1], [T, T, -1, -1]]) { x.beginPath(); x.moveTo(ox + a + u * 5, oy + b + v * 20); x.quadraticCurveTo(ox + a + u * 9, oy + b + v * 9, ox + a + u * 20, oy + b + v * 5); x.moveTo(ox + a + u * 5, oy + b + v * 5); x.lineTo(ox + a + u * 15, oy + b + v * 15); x.stroke(); } x.globalAlpha = 1; }
  x.strokeStyle = 'rgba(122,112,96,0.22)'; x.lineWidth = 0.7; for (let j = 0; j < 7; j++) { let a = ox + r() * T, b = oy + r() * T; x.beginPath(); x.moveTo(a, b); for (let q = 0; q < 4; q++) { a += (r() - 0.5) * 46; b += (r() - 0.5) * 46; x.lineTo(a, b); } x.stroke(); } // crazing
  const e = x.createLinearGradient(ox, oy, ox, oy + T); e.addColorStop(0, 'rgba(255,255,255,0.35)'); e.addColorStop(0.06, 'rgba(255,255,255,0)'); e.addColorStop(0.93, 'rgba(70,62,52,0)'); e.addColorStop(1, 'rgba(70,62,52,0.4)'); x.fillStyle = e; x.fillRect(ox, oy, T, T); const h = x.createLinearGradient(ox, oy, ox + T, oy); h.addColorStop(0, 'rgba(70,62,52,0.28)'); h.addColorStop(0.05, 'rgba(70,62,52,0)'); h.addColorStop(0.95, 'rgba(70,62,52,0)'); h.addColorStop(1, 'rgba(70,62,52,0.34)'); x.fillStyle = h; x.fillRect(ox, oy, T, T); x.restore();
}
/** Hand-woven in the wool of heath sheep: natural greys and browns, heather for the ground, broom yellow for the line. A quarter; the rest is its mirror. */
function rug(x: X, [ox, oy, w, h]: readonly number[]) {
  const S = 4, nx = w / S, ny = Math.ceil(h / S), r = rng(9), C = { ground: [112, 86, 90], dark: [72, 60, 58], sand: [168, 144, 110], cream: [196, 184, 160], moss: [96, 98, 78], grey: [130, 120, 108] } as Record<string, number[]>;
  const im = x.createImageData(w, h); const at = (i: number, j: number): string => { // measured from the corner, in stitches
    const d = Math.min(i, j), u = d === i ? j : i; if (d < 3) return 'dark'; if (d < 5) return 'sand'; if (d < 22) { const q = ((u + 4) % 24) - 12, v = d - 13; return Math.abs(q) + Math.abs(v) < 4 ? 'sand' : Math.abs(q) + Math.abs(v) < 8 ? 'moss' : Math.abs(Math.abs(q) + Math.abs(v) - 9) < 1 ? 'cream' : 'dark'; }
    if (d < 24) return 'sand'; if (d < 27) return 'dark'; if (d < 28) return 'cream'; const a = i - nx, b = j - ny, g = Math.abs(a) / 1.5 + Math.abs(b); if (g < 9) return 'cream'; if (g < 17) return 'moss'; if (g < 19) return 'sand'; if (g < 38) return (Math.round(Math.abs(a) / 1.5 - Math.abs(b)) % 10 === 0 ? 'sand' : 'grey'); if (g < 40) return 'cream'; if (g < 46) return 'dark';
    const p = ((i * 2 + (j % 32 < 16 ? 0 : 16)) % 32), q = j % 16; return Math.abs(p - 16) / 2 + Math.abs(q - 8) < 2.5 ? 'sand' : Math.abs(p - 16) / 2 + Math.abs(q - 8) < 4.2 ? 'dark' : 'ground'; };
  const dye = Array.from({ length: ny }, () => 0); let k = 0; for (let j = 0; j < ny; j++) { k = k * 0.95 + (r() - 0.5) * 0.085; dye[j] = 1 + k + (r() - 0.5) * 0.06; } // every new skein a little different
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const c = C[at(i, j)], v = dye[j] * (0.93 + 0.14 * r()); for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) { const px = i * S + a, py = j * S + b; if (py >= h) continue; const q = (py * w + px) * 4, s = v * (b === 3 ? 0.78 : a === (j % 2 ? 0 : 2) ? 0.88 : 1.03); for (let n = 0; n < 3; n++) im.data[q + n] = c[n] * s; im.data[q + 3] = 255; } }
  x.putImageData(im, ox, oy);
}
/** Woven checks and stripes. */
function weave(x: X, [ox, oy, w, h]: readonly number[], warp: (i: number) => number[], weft: (j: number) => number[], seed: number) { const im = x.createImageData(w, h), r = rng(seed); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = warp(i), b = weft(j), over = ((i >> 1) + (j >> 1)) % 2, q = (j * w + i) * 4, v = 0.94 + 0.1 * r(); for (let n = 0; n < 3; n++) im.data[q + n] = (over ? a[n] * 0.7 + b[n] * 0.3 : a[n] * 0.3 + b[n] * 0.7) * v * (over ? 1 : 0.93); im.data[q + 3] = 255; } x.putImageData(im, ox, oy); }
function plate(x: X, [ox, oy, w]: readonly number[], i: number, ink: string) { const c = ox + w / 2, d = oy + w / 2, R = w / 2, r = rng(70 + i); x.save(); x.fillStyle = '#e4e2d6'; x.fillRect(ox, oy, w, w); x.strokeStyle = ink; x.globalAlpha = 0.75; for (const [q, l] of [[0.95, 3], [0.68, 2], [0.64, 1]]) { x.lineWidth = l; x.beginPath(); x.arc(c, d, R * q, 0, 7); x.stroke(); } for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, u = c + Math.cos(a) * R * 0.81, v = d + Math.sin(a) * R * 0.81; x.lineWidth = 2.4; x.beginPath(); x.arc(u, v, 6 + (k % 2) * 3, a, a + 4); x.stroke(); } motif(x, i, c, d, 1.05, ink, false, r); x.restore(); }
export function drawHeerd(): HTMLCanvasElement { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d')!; x.fillStyle = '#8a8478'; x.fillRect(0, 0, N, N); for (let i = 0; i < 16; i++) tile(x, i, (i % 8) * T, Math.floor(i / 8) * T); rug(x, ART.rug);
  const W = [224, 217, 200], B = [82, 102, 128], M = [112, 78, 94], S = [178, 148, 104], G = [104, 108, 88]; weave(x, ART.check, (i) => (i % 32 < 16 ? W : B), (j) => (j % 32 < 16 ? W : B), 3); weave(x, ART.plaid, (i) => (i % 96 < 40 ? W : i % 96 < 44 ? M : i % 96 < 84 ? [196, 186, 164] : i % 96 < 90 ? S : G), (j) => (j % 128 < 60 ? W : j % 128 < 66 ? M : j % 128 < 112 ? [196, 186, 164] : S), 4);
  { const Q = [[120, 94, 96], [84, 70, 68], [172, 150, 116], [198, 186, 162], [100, 102, 82]], seq = [0, 0, 0, 1, 2, 1, 0, 0, 3, 0, 4, 4, 3, 4, 4, 0, 3, 0, 0, 1, 2, 1, 0, 0, 0, 0, 0, 1, 3, 1, 0, 0], r = rng(6); let k = 0; const band = Array.from({ length: 640 }, (_, i) => { if (i % 4 === 0) k = k * 0.9 + (r() - 0.5) * 0.08; return Q[seq[Math.floor(i / 20)]].map((v) => v * (1 + k)); }); weave(x, ART.runner, (i) => band[i], (j) => (j < 10 || j > 229 ? Q[1] : [140, 122, 108]), 8); }
  plate(x, ART.plateA, 0, BLUE); plate(x, ART.plateB, 5, MANG); return c; }

let src: ImageBitmap | undefined, tex: THREE.Texture | undefined;
export async function loadHeerd() { if (src) return; const r = await fetch(new URL('./heerd.webp', import.meta.url).href); if (r.ok) src = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }).catch(() => undefined); }
function texture() { if (tex) return tex; const wait = !src && LATER.dry('mLiv'); tex = new THREE.Texture((wait ? undefined : src ?? drawHeerd()) as unknown as HTMLImageElement); tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.needsUpdate = !wait; return tex; }
export async function heerdLater() { await loadHeerd(); if (tex && !tex.image) { if (!src) throw new Error('pictures'); tex.image = src; tex.needsUpdate = true; } }
const mats = new Map<string, THREE.Material>();
/** 'tile': glazed, shows the windows. 'weave': cloth. */
export const heerdMat = (k: 'tile' | 'weave') => { let m = mats.get(k); if (!m) { m = surface(new THREE.MeshLambertMaterial({ vertexColors: true, map: texture() }), k === 'tile' ? 'paint' : 'fabric'); if (k === 'tile') define(m, { FLW_GLAZE: 1, FLW_POW: '90.0' }); mats.set(k, m); } return m; };
/** Cloth that hangs free. Only two things do: the valance over the fire (rising warmth) and the scarf on the post (draught from the hall). */
export const swayMat = () => { let m = mats.get('sway'); if (!m) { m = surface(new THREE.MeshLambertMaterial({ vertexColors: true, map: texture(), side: THREE.DoubleSide }), 'fabric'); const before = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { before.call(m!, sh, r); sh.uniforms.uTime = FIRE_UNIFORMS.uTime; sh.uniforms.uMotion = FIRE_UNIFORMS.uMotion; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uMotion;').replace('#include <begin_vertex>', `#include <begin_vertex>
  { bool warm = position.x < 74.0; float w = clamp(((warm ? 1.33 : 1.8) - position.y) * (warm ? 5.0 : 1.7), 0.0, 1.0), q = uTime * uMotion; w *= w;
    transformed.x += w * uMotion * (warm ? 0.012 * (0.8 + sin(q * 2.1 + position.z * 9.0) * 0.6 + sin(q * 3.7 - position.z * 15.0) * 0.4) : -0.022 * (0.6 + sin(q * 0.9 + position.y * 2.2) * 0.7));
    transformed.z += w * uMotion * (warm ? 0.0 : 0.016 * sin(q * 0.7 + position.y * 3.0)); }`); }; m.customProgramCacheKey = () => 'heerd-sway'; mats.set('sway', m); } return m; };
/** UV corner points [u0, v0, u1, v1] of a picture, half a pixel in. */
export const spot = (k: ArtId | number, inset = 1): [number, number, number, number] => { const [a, b, w, h] = typeof k === 'number' ? [(k % 8) * T, Math.floor(k / 8) * T, T, T] : ART[k]; return [(a + inset) / N, (b + inset) / N, (a + w - inset) / N, (b + h - inset) / N]; };

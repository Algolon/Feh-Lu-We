// VIS-04A: small parts that gave the room away: lamp shades that glowed as one flat patch, and rug fringe cut from white paper.
import * as THREE from 'three';
import * as F from './families';
import { rng } from './veluwe';
import type { Piece } from './sculpt';

/** The cloth lets the most through at the height of the bulb, less towards the rims; there it is folded double round a wire. */
export function shadeMaterial() { const m = new THREE.MeshLambertMaterial({ color: '#e4d6b8', side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb * vColor.rgb * (gl_FrontFacing ? 1.0 : 1.5);'); }; m.customProgramCacheKey = () => 'flw-shade'; return m; }
/** Same place and measure as the pleated shade it replaces: a stretched linen drum with a bound rim above and below. */
export function shade(old: THREE.BufferGeometry): THREE.BufferGeometry { old.computeBoundingBox(); const b = old.boundingBox!, y0 = b.min.y, h = b.max.y - y0, R = 0.172, r = 0.104, S = 28, pos: number[] = [], nor: number[] = [], col: number[] = [], q = rng(3), st = Array.from({ length: S + 1 }, () => 0.96 + 0.06 * q()); st[S] = st[0];
  const rows = [[0, 0.004, 0.62], [0.045, 0.004, 0.66], [0.05, 0, 0.86], [0.2, 0, 0.97], [0.4, 0, 1.06], [0.62, 0, 0.99], [0.82, 0, 0.86], [0.945, 0, 0.72], [0.95, 0.004, 0.56], [1, 0.004, 0.5]], slope = (R - r) / h, l = Math.hypot(1, slope);
  const at = (i: number, j: number) => { const [t, out, k] = rows[i], a = j / S * Math.PI * 2, rad = R + (r - R) * t + out - 0.004 * Math.sin(Math.PI * t), c = k * (out ? 1 : st[j]); pos.push(rad * Math.cos(a), y0 + h * t, rad * Math.sin(a)); nor.push(Math.cos(a) / l, slope / l, Math.sin(a) / l); col.push(c, c * (0.93 + 0.07 * k), c * (0.84 + 0.14 * k)); };
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < S; j++) for (const [x, y] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) at(x, y);
  const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); return g; }
/** Warp ends of a rug, knotted in bunches: each bunch a knot and three threads that lie as they fell. From afar one strand a bunch. */
export function tassels(w: number, n: number, color: string): Piece[] {
  const make = (near: boolean) => { const pos: number[] = [], nor: number[] = [], col: number[] = [], r = rng(4), N = Math.round(n * 1.5), quad = (a: number[], b: number[], c: number[], d: number[], k: number, k2 = k) => { for (const [p, q] of [[a, k], [c, k2], [b, k], [a, k], [d, k2], [c, k2]] as const) { pos.push(...p); nor.push(0, 1, 0); col.push(q, q, q); } };
    for (let i = 0; i < N; i++) { const x = (i + 0.5) / N * w - w / 2, h = w / N * 0.24, lean = (r() - 0.5) * 0.02, tone = 0.72 + 0.22 * r(), L = 0.052 + 0.016 * r(); if (!near) { quad([x + h, 0.009, 0], [x - h, 0.009, 0], [x - h * 0.8 + lean, 0.003, -L], [x + h * 0.8 + lean, 0.003, -L], tone * 0.9, tone * 0.8); r(); r(); r(); continue; }
      quad([x + h * 0.8, 0.011, 0.002], [x - h * 0.8, 0.011, 0.002], [x - h, 0.0095, -0.011], [x + h, 0.0095, -0.011], tone); for (const k of [-1, 0, 1]) { const f = k * h * 0.7, e = f + lean + k * 0.004 + (r() - 0.5) * 0.007, l = L * (0.82 + 0.3 * r()), m = (f + e) / 2 + (r() - 0.5) * 0.005, t = tone * (0.86 + 0.2 * r()), s = h * 0.32; quad([x + f + s, 0.008, -0.01], [x + f - s, 0.008, -0.01], [x + m - s, 0.0045, -l * 0.55], [x + m + s, 0.0045, -l * 0.55], t); quad([x + m + s, 0.0045, -l * 0.55], [x + m - s, 0.0045, -l * 0.55], [x + e - s * 0.5, 0.0025, -l], [x + e + s * 0.5, 0.0025, -l], t, t * 0.9); } }
    const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.userData.keepColor = true; return g; };
  const g = make(true); g.userData.lod = { levels: [make(false)], from: [3] }; return [F.paint(g, color)]; }

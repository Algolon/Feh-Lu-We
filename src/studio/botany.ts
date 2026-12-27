// VIS-04A: house plants and dried flowers, each grown by its own rule instead of one language for all:
//   linden   Sparrmannia africana, the house lime of Dutch country houses: woody stems, a leaf at every turn of 137.5°, soft and lobed
//   aspidistra   Aspidistra elatior: no stem at all; dark blades straight out of the soil, bending under their own length
//   fern     Nephrolepis: fronds that unroll, arch and hang, leaflets along the rib
//   heather  Calluna, dried: tough bent stems, side shoots that turn up, bells on one side of the top third
//   grass    Molinia, dried: thin culms that lean together, a loose plume
// Leaves are cut shapes of a few dozen triangles, not pictures with holes: no fragment is drawn to be thrown away, and they
// go in the same draw call as the upholstery (fabric.ts, layer "leaf"). The underside is its own, paler and yellower skin:
// what light would come through is painted there. The far version leaves out points, never leaves.
import * as THREE from 'three';
import { getKit } from '../world/kit';
import { artMats } from '../world/artkit';
import { asFabric } from './fabric';
import type { Piece } from './sculpt';
import * as F from './families';
import { rng } from './veluwe';
import { CHOICE } from './variants';

const V = THREE.Vector3, UP = new V(0, 1, 0), sst = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, GOLD = 2.39996;
const fine = (lv: Lv) => lv === 0 && CHOICE.ceiling; // quality ceiling: the same plant with three times the points along and twice across
type Lv = 0 | 1; // near, far
/** Triangles in loose arrays, one skin (colour) each, for both distances. */
class Skin { pos: number[] = []; nor: number[] = []; uv: number[] = []; col: number[] = [];
  tri(a: P, b: P, c: P) { for (const p of [a, b, c]) { this.pos.push(p.p.x, p.p.y, p.p.z); this.nor.push(p.n.x, p.n.y, p.n.z); this.uv.push(p.u, p.v); this.col.push(p.k, p.k, p.k); } }
  geo() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['uv', this.uv, 2], ['color', this.col, 3]] as const) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.userData.keepColor = true; return g; } }
interface P { p: THREE.Vector3; n: THREE.Vector3; u: number; v: number; k: number }
class Grow { skins = new Map<string, [Skin, Skin]>();
  skin(color: string, lv: Lv) { let s = this.skins.get(color); if (!s) this.skins.set(color, (s = [new Skin(), new Skin()])); return s[lv]; }
  pieces(leafy: (c: string) => boolean): Piece[] { return [...this.skins].filter(([, s]) => s[0].pos.length).map(([c, [near, far]]) => { const leaf = leafy(c), g = leaf ? asFabric(near.geo(), 'leaf', true) : near.geo(); if (far.pos.length) { const f = leaf ? asFabric(far.geo(), 'leaf', true) : far.geo(); g.userData.lod = { levels: [f], from: [3.2] }; } return { mat: leaf ? artMats().upholstery : getKit().M.bark, color: c, g }; }); } }
/**
 * One leaf: a strip of `rows` along a bent midrib, half width given by `wide(t)`, folded up along the rib and drooping at the rim.
 * from = where it leaves its stalk, dir = where it points, up = which way its face looks.
 */
function leaf(G: Grow, lv: Lv, o: { from: THREE.Vector3; dir: THREE.Vector3; up: THREE.Vector3; len: number; wide: (t: number, side: number) => number; back?: (t: number) => number; rows: number[]; across: number; bend: number; fold: number; wave?: number; seed: number; top: string; under: string; shade: number; uv?: (u: number, v: number) => [number, number] }) {
  if (fine(lv)) o = { ...o, across: o.across * 2, rows: o.rows.flatMap((t, i) => (i ? [1, 2, 3].map((k) => lerp(o.rows[i - 1], t, k / 3)) : [t])) };
  const side = new V().crossVectors(o.dir, o.up).normalize(), pts: P[][] = [], c = o.from.clone(), d = o.dir.clone().normalize(), n = new V().crossVectors(side, d).normalize(); let t0 = 0;
  for (const t of o.rows) { const step = (t - t0) * o.len; const q = new THREE.Quaternion().setFromAxisAngle(side, -o.bend * (t - t0)); d.applyQuaternion(q); n.applyQuaternion(q); c.addScaledVector(d, step); t0 = t; const row: P[] = [];
    for (let j = 0; j <= o.across; j++) { const u = j / o.across * 2 - 1, a = Math.abs(u), w = o.wide(t, Math.sign(u) || 1), h = w * (o.fold * a - 0.55 * o.fold * a * a * 1.6) + (o.wave ?? 0) * a * Math.sin(t * 13 + o.seed + u * 2), p = c.clone().addScaledVector(side, u * w).addScaledVector(n, h).addScaledVector(d, -(o.back?.(t) ?? 0) * a * a); const m = n.clone().addScaledVector(side, -Math.sign(u) * o.fold * (1 - 1.76 * a) * 0.9 * (a > 0.01 ? 1 : 0)).normalize(), [U, W] = o.uv ? o.uv(0.5 + u / 2, t) : [0.5 + u / 2, t]; row.push({ p, n: m, u: U, v: W, k: o.shade * (0.9 + 0.1 * t) }); } pts.push(row); }
  const A = G.skin(o.top, lv), B = G.skin(o.under, lv), flip = (p: P): P => ({ ...p, n: p.n.clone().negate(), k: p.k * 0.92 });
  for (let i = 0; i + 1 < pts.length; i++) for (let j = 0; j < o.across; j++) { const [a, b, e, f] = [pts[i][j], pts[i][j + 1], pts[i + 1][j], pts[i + 1][j + 1]]; for (const [x, y, z] of [[a, b, e], [b, f, e]]) { const s = new V().crossVectors(y.p.clone().sub(x.p), z.p.clone().sub(x.p)); if (s.lengthSq() < 1e-14) continue; if (s.dot(x.n) > 0) { A.tri(x, y, z); B.tri(flip(x), flip(z), flip(y)); } else { A.tri(x, z, y); B.tri(flip(x), flip(y), flip(z)); } } }
}
/** A stalk or stem through points, tapering; `n` sides. */
function stem(G: Grow, lv: Lv, pts: THREE.Vector3[], r0: number, r1: number, n: number, color: string, shade = 0.85, lump?: (i: number) => number) {
  if (fine(lv)) n *= 2; const S = G.skin(color, lv), rings: P[][] = [], ax = new V(), a = new V(), b = new V(); for (let i = 0; i < pts.length; i++) { ax.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(0, i - 1)]).normalize(); a.set(ax.y, -ax.z, ax.x).cross(ax).normalize(); b.crossVectors(ax, a); const r = lerp(r0, r1, i / (pts.length - 1)) * (lump?.(i) ?? 1); rings.push(Array.from({ length: n + 1 }, (_, j) => { const w = j / n * Math.PI * 2, m = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); return { p: pts[i].clone().addScaledVector(m, r), n: m, u: 0.5, v: 0.02, k: shade }; })); }
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < n; j++) { const [p, q, s, t] = [rings[i][j], rings[i][j + 1], rings[i + 1][j], rings[i + 1][j + 1]], out = new V().crossVectors(q.p.clone().sub(p.p), s.p.clone().sub(p.p)).dot(p.n) > 0; if (out) { S.tri(p, q, s); S.tri(q, t, s); } else { S.tri(p, s, q); S.tri(q, s, t); } }
}
const arc = (from: THREE.Vector3, dir: THREE.Vector3, len: number, n: number, bend: (d: THREE.Vector3, t: number) => void) => { const out = [from.clone()], d = dir.clone().normalize(), p = from.clone(); for (let i = 1; i <= n; i++) { bend(d, i / n); d.normalize(); p.addScaledVector(d, len / n); out.push(p.clone()); } return out; };
const both = (f: (lv: Lv) => void) => { f(0); f(1); };

/** Soil that is not a lid: lumps, highest in the middle, a finger under the rim. */
export function soil(r: number, y: number, seed: number): Piece { const g = new THREE.CircleGeometry(r, 18).toNonIndexed(); const q = rng(seed), k = Array.from({ length: 24 }, () => q()); void k; const S = new THREE.CylinderGeometry(r * 0.2, r, 0.03, 16, 2, false).toNonIndexed(), A = S.attributes.position as THREE.BufferAttribute; g.dispose(); for (let i = 0; i < A.count; i++) { const x = A.getX(i), z = A.getZ(i); if (Math.hypot(x, z) < r * 0.96) A.setY(i, A.getY(i) + 0.007 * Math.sin(x * 61 + seed) * Math.cos(z * 53)); } S.translate(0, y, 0); S.deleteAttribute('uv'); S.computeVertexNormals(); return F.paint(S, '#33271d'); }
/** Glazed outside, bare clay at the foot and inside the rim: where the glaze was wiped off. */
export function crock(h: number, r: number, color: THREE.ColorRepresentation, foot: THREE.ColorRepresentation = '#9a7a5c'): Piece[] { return [F.glazed(F.turned([[r * 0.72, 0.012, 1], [r * 0.76, 0.03], [r * 0.93, h * 0.42], [r * 0.98, h * 0.7], [r * 0.93, h * 0.86, 1], [r * 1.02, h * 0.9], [r * 1.03, h * 0.97], [r * 0.99, h, 1], [r * 0.92, h * 0.985], [r * 0.88, h * 0.86, 1]], 1.6e-3), color), F.paint(F.turned([[0, 0, 1], [r * 0.7, 0, 1], [r * 0.72, 0.012, 1]], 2e-3), foot)]; }

export function linden(s: number, seed: number): Piece[] {
  const G = new Grow(), q0 = [['#63803a', '#8ea653'], ['#54732f', '#83994a'], ['#7f9a48', '#a6b562']]; // grown, old, young: top and underside
  both((lv) => { const r = rng(seed); for (let k = 0; k < 4; k++) { const a = k * GOLD + 0.4, h = [1.02, 0.84, 0.7, 0.5][k] * s, lean = [0.1, 0.3, 0.36, 0.5][k], dir = new V(Math.cos(a) * lean, 1, Math.sin(a) * lean), base = new V(Math.cos(a) * 0.03, 0, Math.sin(a) * 0.03), pts = arc(base, dir, h, 9, (d, t) => { d.y += 0.12; d.x += 0.07 * Math.sin(t * 7 + k * 2); d.z += 0.07 * Math.cos(t * 6 + k); });
      stem(G, lv, lv ? pts.filter((_, i) => i % 3 === 0) : pts, 0.0085 * s, 0.0035 * s, lv ? 3 : 6, '#6b5a3c'); const n = [11, 9, 8, 6][k];
      for (let i = 0; i < n; i++) { const t = 0.2 + 0.8 * (i / (n - 1)) ** 0.85, at = t * 9, j = Math.min(8, Math.floor(at)), p = pts[j].clone().lerp(pts[j + 1], at - j), az = i * GOLD + k * 1.3 + 0.4 * (r() - 0.5), out = new V(Math.cos(az), 0, Math.sin(az)), age = 1 - t, L = s * (t > 0.94 ? 0.07 : lerp(0.2, 0.13, t) * (0.82 + 0.36 * r())), pet = L * (0.55 + 0.35 * r()) * (t > 0.94 ? 0.4 : 1), sag = lerp(0.2, 0.75, age) + 0.25 * (r() - 0.5), q = q0[t > 0.8 ? 2 : r() < 0.35 ? 1 : 0], sh = lerp(0.72, 1.04, sst(Math.hypot(p.x, p.z) / s + t * 0.8, 0.1, 0.95));
        const stalk = arc(p, new V(out.x, 0.75, out.z), pet, 3, (d) => { d.y -= 0.12 + 0.18 * sag; }); stem(G, lv, lv ? [stalk[0], stalk[3]] : stalk, 0.0022 * s, 0.0014 * s, 3, '#8a9350'); const dir2 = out.clone().multiplyScalar(1).setY(0.12 - sag).normalize(), up = new V(-dir2.x * 0.2, 1, -dir2.z * 0.2).addScaledVector(dir2, -dir2.y).normalize(), sd = r() * 9;
        // heart at the stalk, widest at a third, five shallow points
        const wide = (v: number) => L * 0.5 * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, v + 0.035), 0.62)), 0.72) * (1 + (lv ? 0 : 0.13 * Math.pow(Math.max(0, Math.cos((v - 0.33) * 21)), 2) * sst(v, 0.1, 0.25)));
        leaf(G, lv, { from: stalk[3], dir: dir2, up, len: L, wide, back: (v) => L * 0.2 * Math.exp(-v * 9), rows: lv ? [0, 0.12, 0.45, 1] : [0, 0.06, 0.18, 0.33, 0.48, 0.63, 0.8, 1], across: lv ? 2 : 4, bend: 0.5 + 0.7 * r(), fold: 0.32, wave: lv ? 0 : L * 0.028, seed: sd, top: q[0], under: q[1], shade: sh }); } } });
  return G.pieces((c) => c !== '#6b5a3c');
}
/** room: how much space there is in a direction (1 = plenty); leaves that meet a wall or a path stand up. */
export function aspidistra(s: number, seed: number, room: (x: number, z: number) => number = () => 1): Piece[] {
  const G = new Grow(), T = [['#2f4d2a', '#5c7440'], ['#3a5a2e', '#66803f'], ['#4a6a35', '#7b9148']];
  both((lv) => { const r = rng(seed); for (let i = 0; i < 19; i++) { const a = i * GOLD, ring = Math.sqrt((i + 0.5) / 19), out = new V(Math.cos(a), 0, Math.sin(a)), L = s * lerp(0.62, 0.46, ring) * (0.85 + 0.3 * r()), W = s * (0.043 + 0.014 * r()), pet = L * 0.32, base = out.clone().multiplyScalar(0.075 * ring + 0.01), free = room(out.x, out.z), lean = (0.12 + 0.5 * ring + 0.15 * r()) * free, q = T[i < 4 ? 2 : r() < 0.4 ? 1 : 0], turn = (r() - 0.5) * 0.9;
      const st = arc(base, new V(out.x * lean, 1, out.z * lean), pet, 3, (d) => { d.addScaledVector(out, 0.05); }), d = st[3].clone().sub(st[2]).normalize(), up = new V(-out.x, 0.25, -out.z).applyAxisAngle(UP, turn).addScaledVector(d, 0).normalize(); up.addScaledVector(d, -up.dot(d)).normalize(); stem(G, lv, lv ? [st[0], st[3]] : st, 0.004 * s, 0.0032 * s, 3, '#50662f', 0.62);
      leaf(G, lv, { from: st[3], dir: d, up, len: L, wide: (t) => W * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, t * 0.985 + 0.012), 0.75)), 0.7), rows: lv ? [0, 0.3, 0.65, 1] : [0, 0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 0.92, 1], across: lv ? 1 : 2, bend: (0.55 + 1.25 * ring + 0.5 * r()) * free, fold: 0.36, wave: lv ? 0 : W * 0.09, seed: r() * 9, top: q[0], under: q[1], shade: lerp(0.78, 1.02, ring), uv: (u, v) => [0.5 + (u - 0.5) * 0.9, 0.47 + v * 0.07] }); } }); // the veins of a blade run along it
  return G.pieces(() => true);
}
export function fern(s: number, seed: number): Piece[] {
  const G = new Grow(), T = [['#5a7a37', '#87a050'], ['#6d8c42', '#98ad5c']];
  both((lv) => { const r = rng(seed); for (let i = 0; i < 26; i++) { const a = i * GOLD + 0.5 * (r() - 0.5), ring = Math.sqrt((i + 0.5) / 26) * (0.8 + 0.4 * r()), out = new V(Math.cos(a), 0, Math.sin(a)), L = s * (0.24 + 0.32 * ring) * (0.75 + 0.5 * r()), n = lv ? 5 : fine(lv) ? 26 : 13, pts = arc(out.clone().multiplyScalar(0.03), new V(out.x * (0.05 + 0.85 * ring), 1, out.z * (0.05 + 0.85 * ring)), L, n, (d, t) => { d.addScaledVector(out, (0.03 + 0.1 * ring) / n * 13); d.y -= (0.1 + 0.32 * ring * t) / n * 13; }), q = T[i < 7 ? 1 : 0], side = new V(-out.z, 0, out.x), A = G.skin(q[0], lv), B = G.skin(q[1], lv);
      stem(G, lv, lv ? [pts[0], pts[2], pts[5]] : pts.filter((_, k) => k % (fine(lv) ? 6 : 3) === 0 || k === n), 0.0022 * s, 0.001 * s, 3, '#6a5a35', 0.7);
      for (let k = 1; k <= n; k++) { const t = k / n, ax = pts[k].clone().sub(pts[k - 1]).normalize(), m = new V().crossVectors(side, ax).normalize(); if (m.y < 0) m.negate(); const w = s * 0.075 * Math.pow(Math.sin(Math.PI * Math.pow(t * 0.93 + 0.03, 0.6)), 0.8) * (0.9 + 0.2 * r()), b = L / n * (lv ? 0.52 : 0.46); for (const sg of [-1, 1]) { const p = pts[k], tip = p.clone().addScaledVector(side, sg * w).addScaledVector(ax, w * 0.28).addScaledVector(m, -w * 0.22), n1 = m.clone().addScaledVector(side, sg * 0.25).normalize(), sh = lerp(0.66, 1.04, ring * 0.5 + t * 0.5), mk = (v: THREE.Vector3, u: number, vv: number, kk: number): P => ({ p: v, n: n1, u, v: vv, k: kk }); const P0 = mk(p.clone().addScaledVector(ax, -b), 0.4, 0.3, sh * 0.85), P1 = mk(p.clone().addScaledVector(ax, b), 0.6, 0.3, sh * 0.85), P2 = mk(tip, 0.55, 0.7, sh), P3 = mk(p.clone().lerp(tip, 0.55).addScaledVector(ax, -b * 0.7), 0.4, 0.5, sh), P4 = mk(p.clone().lerp(tip, 0.55).addScaledVector(ax, b * 0.75), 0.6, 0.5, sh), F3 = lv ? [[P0, P1, P2]] : [[P0, P1, P4], [P0, P4, P3], [P3, P4, P2]];
          for (const [x, y, z] of F3) { const up = new V().crossVectors(y.p.clone().sub(x.p), z.p.clone().sub(x.p)).dot(m) > 0, neg = (c: P) => ({ ...c, n: c.n.clone().negate() }); if (up) { A.tri(x, y, z); B.tri(neg(x), neg(z), neg(y)); } else { A.tri(x, z, y); B.tri(neg(x), neg(y), neg(z)); } } } } } });
  return G.pieces((c) => c !== '#6a5a35');
}
/** Dried heather for a jar: `n` stems of about `h` metres above the rim. */
export function heather(n: number, h: number, seed: number, mouth = 0.03): Piece[] {
  const G = new Grow(), B = ['#7d5f72', '#94748a', '#a58a90'];
  both((lv) => { const r = rng(seed); for (let i = 0; i < n; i++) { const a = i * GOLD + r(), l = h * (0.72 + 0.45 * r()), lean = 0.12 + 0.42 * r(), out = new V(Math.cos(a), 0, Math.sin(a)), b0 = out.clone().multiplyScalar(-mouth * 0.7).setY(-h * 0.22), k1 = r() * 9, pts = arc(b0, new V(out.x * lean, 1, out.z * lean), l * 1.2, 8, (d, t) => { d.x += 0.16 * Math.sin(t * 8 + k1); d.z += 0.16 * Math.cos(t * 7 + k1); d.addScaledVector(out, 0.05); d.y += 0.03; });
      stem(G, lv, lv ? pts.filter((_, k) => k % 4 === 0) : pts, 0.0026, 0.0014, lv ? 3 : 4, '#5b4a35', 0.9);
      const m = 5 + Math.floor(r() * 3); for (let k = 0; k <= m; k++) { const t = lerp(0.46, 1, k / m), at = t * 8, j = Math.min(7, Math.floor(at)), p = pts[j].clone().lerp(pts[j + 1], at - j), az = k * GOLD + i, o2 = new V(Math.cos(az), 0, Math.sin(az)), L = l * (k === m ? 0.2 : lerp(0.27, 0.15, k / m) * (0.8 + 0.4 * r())), sp = arc(p, k === m ? pts[8].clone().sub(pts[7]) : new V(o2.x, 0.75, o2.z), L, 6, (d) => { d.y += 0.26; }), c = B[Math.floor(r() * 3)];
        if (!lv) stem(G, lv, [sp[0], sp[2]], 0.0013, 0.0011, 3, '#5b4a35', 0.9); // bare foot of the shoot, then bells close together
        const q = r() * 9; stem(G, lv, lv ? [sp[1], sp[3], sp[6]] : sp.slice(1), lv ? 0.0062 : 0.0066, 0.0022, lv ? 3 : 5, c, 0.95, (z) => (lv ? 1 : [0.5, 1.15, 0.8, 1.12, 0.72, 0.6][z % 6] * (1 + 0.12 * Math.sin(q + z * 2.3)))); } } });
  return G.pieces(() => false);
}
/** Dried moor grass: culms that lean one way, plumes that nod. */
export function moorGrass(n: number, h: number, seed: number): Piece[] {
  const G = new Grow(), T = ['#9a8253', '#a8925f', '#86704a'];
  both((lv) => { const r = rng(seed); for (let i = 0; i < n; i++) { const a = r() * 6.28, l = h * (0.65 + 0.6 * r()), out = new V(Math.cos(a) + 0.35, 0, Math.sin(a) + 0.2).normalize(), b0 = out.clone().multiplyScalar(-0.014).setY(-h * 0.25), c = T[i % 3], pts = arc(b0, new V(out.x * (0.1 + 0.22 * r()), 1, out.z * (0.1 + 0.22 * r())), l * 1.25, 7, (d, t) => { d.addScaledVector(out, 0.03 + 0.16 * t * t); });
      stem(G, lv, lv ? [pts[0], pts[4], pts[7]] : pts, 0.0017, 0.001, 3, c, 0.92); const tip = pts[7], d = pts[7].clone().sub(pts[6]).normalize(), pl = arc(pts[6].clone().lerp(tip, 0.2), d, l * 0.27, 4, (e) => { e.addScaledVector(out, 0.13); e.y -= 0.1; }); stem(G, lv, lv ? [pl[0], pl[2], pl[4]] : pl, 0.004, 0.0009, 3, T[(i + 1) % 3], 1, (z) => [0.45, 1.35, 1.1, 0.8, 0.6][z % 5]); } });
  return G.pieces(() => false);
}

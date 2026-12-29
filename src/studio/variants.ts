// The A / B / C directions, applied through the hooks of core/study.ts. A = production (all hooks empty).
import * as F from './families';
import * as THREE from 'three';
import { salon, type SalonId } from './salon';
import { LATER, STUDY, type Part } from '../core/study';
import { getKit, planMatrix, type Batcher } from '../world/kit';
import { artMats } from '../world/artkit';
import { surface } from '../world/surfaces';
import { bookshelf } from '../world/furniture';
import { LAYERS, LAYER_STEP, woodPart, woodTexture } from './wood';
import { define } from './response';
import { FABRIC, FROM, fabricTexture } from './fabric';
import { stoneTexture } from './stone';
import { armchairParts, bookcaseParts, newelParts } from './assets';
import type { Piece } from './sculpt';
import { dressLiving, heavy } from './living';
import { FORGED } from './forged';
import { blockout } from './blockout';
import { dressPlace, hearthPlace } from './place';
import { made as packed } from './pack';
import { dressHeerd, hearthHeerd } from './heerd';
import { heerdMat, swayMat } from './heerdArt';
import { dressPlus, hearthPlus, plantPlus } from './heerdPlus';
import { EIK } from './heerdPlusParts';
import { hallStudy } from './hall';
import { hallPlant } from './hallRoom';
import { PORTALS } from '../world/roomdefs';

export type Dir = 'A' | 'B' | 'C';
/** The living room knows more versions: X1…X3 = layout blockouts, D = "a place that remembers". */
export type Room = Dir | 'D' | 'E' | 'E+' | 'X1' | 'X2' | 'X3' | 'X4' | 'X5' | 'X6' | 'X7';
/** VIS-04A, "E+ Assets": which families of parts are renewed in the room of E+. null = E+ as it was approved. */
export type Family = 'soft' | 'fabric' | 'plants' | 'detail';
export const FAMILIES: readonly Family[] = ['soft', 'fabric', 'plants', 'detail'];
/** VIS-04B, three curtains beside the ones of E+ Assets: plain heavy wool, the same with a woven border of fern and heather, block damask. */
export type Curtain = 'A' | 'B' | 'C';
/** VIS-05F: what is refined in the definitive hall, each by itself, so that every change can be judged alone. Empty = the hall as approved. */
export type Refine = 'steen' | 'licht' | 'kroon' | 'gebruik' | 'kratten' | 'loper' | /** a study, not advised */ 'vorm';
export const REFINED: readonly Refine[] = ['steen', 'loper', 'licht', 'kroon', 'gebruik', 'kratten'];
export const CHOICE = { /** VIS-07: the billiard room */ salon: null as SalonId | null, /** VIS-05B: the definitive hall, with one of three floors and one of three combinations of materials. null = the hall of production */ hall: null as { floor: 'A' | 'B' | 'C'; mat: 1 | 2 | 3; fine?: readonly Refine[]; back?: 'A' | 'B' | 'C' | 'M' | 'D' } | null, assets: null as readonly Family[] | null, curtain: null as Curtain | null, /** VIS-04A: the same parts without regard to cost, to compare with */ ceiling: false, /** points per repeat of the fabrics, for the comparison of resolutions */ sheet: 0, material: 'A' as Dir, armchair: 'A' as Dir, bookcase: 'A' as Dir, newel: 'A' as Dir, living: 'A' as Room, lamps: false, low: false, q: 1 };

const lam = (o: THREE.MeshLambertMaterialParameters = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
const made = new Map<string, THREE.Material>();
const once = <T extends THREE.Material>(k: string, f: () => T) => { let m = made.get(k); if (!m) made.set(k, (m = f())); return m as T; };
export const woodC = () => once(`wood${CHOICE.low}${CHOICE.living === 'E+'}`, () => { const m = define(surface(lam({ map: woodTexture(CHOICE.low) }), 'timber'), { FLW_WOOD: 1, FLW_POW: '38.0', ...(CHOICE.living === 'E+' ? { FLW_WOOD_CALM: '0.5' } : {}) });
  m.userData.vegetationDepth = define(new THREE.MeshDepthMaterial(), { FLW_WOOD: 1 }); // three.js hands the map to the shadow pass too: it must expect the same kind of texture
  return m; });
const clothC = () => once('cloth', () => define(surface(lam({ map: artMats().upholstery instanceof THREE.MeshLambertMaterial ? (artMats().upholstery as THREE.MeshLambertMaterial).map : null }), 'fabric'), { FLW_CLOTH: '0.55' }));
const fabricC = () => once(`fabric${CHOICE.low}${FABRIC.size}${CHOICE.curtain ?? ''}`, () => { const k = CHOICE.curtain, m = define(surface(lam({ map: fabricTexture(CHOICE.low, k === 'B' ? 'rand' : k === 'C' ? 'pellen' : null) }), 'fabric'), k ? { FLW_FABRIC: 2, FLW_THROUGH: '0.45' } : { FLW_FABRIC: 1 }); m.userData.vegetationDepth = define(new THREE.MeshDepthMaterial(), { FLW_FABRIC: 1 }); return m; });
/** The weave everywhere else in the house must stay below the first new layer. */
const below = (g: THREE.BufferGeometry) => { if (g.userData.fabric || !g.attributes.uv) return g; const U = g.attributes.uv as THREE.BufferAttribute; let hi = 0; for (let i = 0; i < U.count; i++) hi = Math.max(hi, U.getY(i)); if (hi < FROM - 1) return g; const r = g.clone(), V = r.attributes.uv as THREE.BufferAttribute; r.userData = g.userData; for (let i = 0; i < V.count; i++) V.setY(i, V.getY(i) - Math.ceil(hi)); return r; };
const stoneC = () => once('stone', () => define(surface(lam({ map: stoneTexture() }), 'stone'), { FLW_STONEH: '0.006' }));
const metalC = () => once('metal', () => define(surface(lam(), 'metal'), { FLW_METAL: 1, FLW_POW: '60.0' }));
export const glazeC = () => once('glaze', () => define(surface(lam(), 'paint'), { FLW_GLAZE: 1, FLW_POW: '90.0' }));
/** B: the existing pipeline, better fed. One value-only map taken from the same generator, authored tints pulled away from orange. */
const woodB = () => once('woodB', () => {
  const t = woodTexture(), im = t.image as { data: Uint8Array; width: number; height: number }, W = im.width, H = im.height, d = new Uint8Array(W * H * 4), at = LAYERS.indexOf('oakPlain') * W * H * 4; let m = 0;
  for (let i = 0; i < W * H; i++) m += im.data[at + i * 4 + 1]; m /= W * H;
  for (let i = 0; i < W * H; i++) { const v = Math.min(255, 222 * Math.pow(im.data[at + i * 4 + 1] / m, 0.6)); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  const x = new THREE.DataTexture(d, W, H); x.colorSpace = THREE.SRGBColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = 4; x.needsUpdate = true;
  return surface(lam({ map: x }), 'timber');
});
function partB(mat: THREE.Material, geo: THREE.BufferGeometry, m: THREE.Matrix4, color: THREE.ColorRepresentation): Part | null {
  const r = woodPart(woodB)(mat, geo, m, color); if (!r) return null;
  if ((r.geo.attributes.uv as THREE.BufferAttribute).getY(0) > LAYERS.indexOf('floor') * LAYER_STEP) return null; // floors keep their boards
  const uv = r.geo.attributes.uv as THREE.BufferAttribute, c = new THREE.Color(color), l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; const n = uv.count, k = new Float32Array(n * 3), had = r.geo.attributes.color as THREE.BufferAttribute | undefined;
  for (let i = 0; i < n; i++) { const L = Math.floor(uv.getY(i) / LAYER_STEP); uv.setY(i, uv.getY(i) - L * LAYER_STEP); k[i * 3] = k[i * 3 + 1] = k[i * 3 + 2] = (LAYERS[L].endsWith('End') ? 0.7 : 1) * (had && geo.userData.keepColor ? had.getX(i) : 1); }
  r.geo.setAttribute('color', new THREE.BufferAttribute(k, 3)); r.geo.userData.keepColor = true;
  return { ...r, color: c.lerp(new THREE.Color(l * 1.12, l * 0.98, l * 0.8), 0.25) };
}

/** By name, for the room files. */
export const studyMaterials: Record<string, () => THREE.Material> = { wood: woodC, cloth: clothC, fabric: fabricC, stone: stoneC, metal: metalC, glaze: glazeC, tile: () => heerdMat('tile'), weave: () => heerdMat('weave'), sway: swayMat };
/** What the study put in the estate, for the triangle account. */
export const placed: { x: number; z: number; tris: number }[] = [];
export function put(b: Batcher, parts: Piece[], chunk: string, x: number, y0: number, z: number, yaw: number) { if (LATER.dry(chunk)) { b.add(getKit().M.paint, getKit().unitBox, new THREE.Matrix4(), '#ffffff', chunk); return; } // comes from a file: the batcher only notes that
  const m = planMatrix(x, y0, z, yaw).clone(); placed.push({ x, z, tris: parts.reduce((n, p) => n + (p.g.index ? p.g.index.count : p.g.attributes.position.count) / 3, 0) }); for (const p of parts) { b.add(p.mat, p.g, m, p.color, chunk, true, 0.015); p.g.dispose(); } }
/** The production bookcase without its carcass: only what stands on the shelves. */
class Contents { constructor(private b: Batcher) {} add(...a: Parameters<Batcher['add']>) { const hex = new THREE.Color(a[2] && a[3]).getHexString(); if (a[0] === getKit().M.wood || (a[0] === artMats().timber && hex !== '6e4a2c')) return; if (CHOICE.living[0] === 'E' && a[3]) { const c = new THREE.Color(a[3]), l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11; a[3] = c.lerp(new THREE.Color(l * 1.08, l, l * 0.86), 0.55); } // books that have stood in the light
    this.b.add(...a); } }
const qOf = () => CHOICE.q;
const memo = new Map<string, Piece[]>();
const parts = (k: string, f: () => Piece[]) => { let p = memo.get(k); if (!p) memo.set(k, (p = packed(k, f))); return p.map((x) => ({ ...x, g: x.g.clone() })).map((x, i) => { x.g.userData = { ...p![i].g.userData }; return x; }); };

/** In a room that comes from a file, what the generators made beforehand need not be there. */
const quiet = <A extends unknown[], R>(f: (...a: A) => R) => (...a: A) => { LATER.idle = LATER.dry('mLiv'); try { return f(...a); } finally { LATER.idle = false; } };
/** VIS-07B: windows one sees the garden room through, from outside and the other way round. */
let ownWindow: (typeof PORTALS)[number] | null = null;
function frontPortals() { for (let i = PORTALS.length - 1; i >= 0; i--) { const p = PORTALS[i]; if (p.a !== 'billiard' || p.kind !== 'window' || !p.aperture) continue; if (p.aperture.x === 88) ownWindow = p; PORTALS.splice(i, 1); }
  for (const q of STUDY.billiard?.facade?.windows ?? []) PORTALS.push({ ...ownWindow!, aperture: { x: q.at, y: q.sill + q.h / 2, z: 109.8, width: q.w, height: q.h, axis: 'x' } }); if (ownWindow && !STUDY.billiard?.facade) PORTALS.push(ownWindow); }
export function applyChoice() {
  // The living room sets the glaze while it is built, after the hall. Left over from the last world it gave the hall a batch more than a fresh start: 4 to 5 draw calls (VIS-07B).
  F.GLAZE.mat = null;
  placed.length = 0; STUDY.billiard = CHOICE.salon ? salon(CHOICE.salon) : null; STUDY.hall = CHOICE.hall ? hallStudy : null; { const p = PORTALS.find((q) => q.door === 'door.billiard')!; p.seeThrough = !!STUDY.hall?.back?.billiard.leaf; frontPortals(); } // VIS-06A: a glass door in that place is seen through
  const lr = CHOICE.living; STUDY.livingOwn = lr === 'D' || lr[0] === 'E' || lr[0] === 'X'; STUDY.day = lr[0] === 'E'; STUDY.artOwn = lr === 'E+'; STUDY.plant = lr === 'E+' && CHOICE.assets?.includes('plants') ? quiet((...a: Parameters<typeof plantPlus>) => plantPlus(...a) || (!!CHOICE.hall && hallPlant(a[0], a[1], a[2], a[3]))) : null; STUDY.hearth = lr === 'D' ? quiet(hearthPlace) : lr === 'E' ? quiet(hearthHeerd) : lr === 'E+' ? quiet(hearthPlus) : null;
  STUDY.living = lr === 'A' ? null : lr === 'B' || lr === 'C' ? quiet(dressLiving({ level: lr })) : lr === 'D' ? quiet(dressPlace) : lr === 'E' ? quiet(dressHeerd) : lr === 'E+' ? quiet(dressPlus) : blockout(lr);
  const { material: m, armchair: ac, bookcase: bc, newel: nw } = CHOICE;
  if (m === 'A') STUDY.part = null;
  else if (m === 'B') STUDY.part = partB;
  else { const wp = woodPart(woodC); STUDY.part = (mat, geo, mx, color, chunk) => { const M = artMats(); /* VIS-05: the house has two paint materials that are the same in every respect; in the new hall they are one. Only there: over the whole house the merged shapes grow so wide that more of them stay in view (measured: more draw calls, not less) */ if (STUDY.hall && chunk === 'mHall' && mat === getKit().M.paint) mat = M.paint; const r = mat === M.stone ? { mat: stoneC(), geo, color } : mat === M.upholstery ? (CHOICE.assets?.includes('fabric') ? { mat: fabricC(), geo: below(geo), color } : { mat: clothC(), geo, color }) : mat === M.brass ? { mat: metalC(), geo, color } : wp(mat, geo, mx, color); return STUDY.hall && chunk === 'mHall' && mat === M.paint ? { mat, geo, color, shadow: true } : r; }; }
  STUDY.armchair = ac === 'A' ? null : (c, x, z, y0, yaw, w, d, color) => {
    if (ac === 'C' && qOf() < 1 && w === 0.88 && d === 0.86 && FORGED.has('chair')) { put(c.b, heavy('chair', 'B', color), c.chunk, x, y0, z, yaw); return true; } // the same chair, already made
    put(c.b, parts(`a${ac}${w}${d}${qOf()}${color}`, () => armchairParts({ w, d, color, level: ac as 'B' | 'C', q: ac === 'B' ? 0.42 : qOf() })), c.chunk, x, y0, z, yaw); return true; };
  STUDY.bookcase = bc === 'A' ? null : (c, x, z, y0, yaw, w, h, d, palette, mix) => {
    put(c.b, parts(`b${bc}${w}${h}${d}${qOf()}`, () => bookcaseParts({ w, h, d, level: bc as 'B' | 'C', q: bc === 'B' ? 0.4 : qOf() })).map((p) => { const lr = CHOICE.living; if (lr[0] !== 'E' || p.mat !== artMats().timber) return p; p.g.userData.hue = lr === 'E' ? 0.86 : 0.62; return { ...p, color: lr === 'E' ? '#5d4c3a' : EIK.piece }; }), c.chunk, x, y0, z, yaw);
    const keep = STUDY.bookcase; STUDY.bookcase = null; const none = { addBox() {}, addOBB() {}, addCircle() {} };
    bookshelf({ ...c, b: new Contents(c.b) as unknown as Batcher, col: new Proxy(none, { get: () => () => {} }) as never }, x, z, y0, yaw, w, h, palette, d, mix); STUDY.bookcase = keep; return true;
  };
  STUDY.newel = nw === 'A' ? null : (c, x, y, z, color, h) => { const lv = nw === 'C' && h > 1.2 ? 'C' : 'B', f = lv === 'C' && qOf() < 1 && Math.abs(h - 1.3) < 1e-6 && FORGED.get('newel'); if (f) { put(c.b, f.map((p) => (p.mat === artMats().timber ? { ...p, color } : p)), c.chunk, x, y, z, 0); return true; } /* carving only on the principal post */ put(c.b, parts(`n${lv}${h}${qOf()}${color}`, () => newelParts({ h, wood: color, level: lv, q: lv === 'B' ? 0.3 : qOf() })), c.chunk, x, y, z, 0); return true; };
}

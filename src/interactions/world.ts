// Scene container + the shared interaction API. Every interactive object registers an Interactable
// with a stable id; the game picks one via reticle/tap raycast and calls its handlers.
import * as THREE from 'three';
import { CollisionWorld, type Collider } from '../player/collision';
import type { GameState, PlayerPose, SceneId } from '../core/state';
import type { Outcome, Sfx } from '../puzzles/rules';
import { type RoomGraph, type LampCandidate, type PortalDef, chooseLamps } from '../world/rooms';
import { TIGHT } from '../world/tight';
import type { RitualMix } from '../world/wickerRitual';

export interface Interactable {
  id: string;
  obj: THREE.Object3D; // root; nested meshes resolve to this id via userData.interactId
  hit: THREE.Object3D[]; // raycast targets (usually invisible hitboxes)
  focus: THREE.Vector3; // world-space point for distance prefilter
  reach: number;
  label: () => string | null; // null → not interactable right now
  /** `at` = the world-space point the reticle / tap hit on this target (where on the object it was used). */
  run: (at?: THREE.Vector3) => void;
  acceptsItems?: boolean;
  useItem?: (item: string) => void;
  /**
   * Contextual resolver for a held item. Return the label of the item action when using this item here is
   * meaningful (including a deliberate "wrong item" response), or null to fall back to the default action.
   * Without a resolver, accepting targets always route held items to useItem.
   */
  itemLabel?: (item: string) => string | null;
  ignore?: Set<Collider>; // the target's own colliders (doors) are ignored by the LOS test
}

/** What world builders may use from the running game. Kept small to avoid tight coupling. */
export interface GameApi {
  readonly state: GameState;
  readonly selected: string | null;
  act(o: Outcome, opts?: { save?: boolean }): void;
  sfx(name: Sfx | 'door' | 'drawer' | 'switch' | 'water' | 'steam' | 'electric-zap' | 'bongHit', gain?: number): void;
  toast(msg: string): void;
  /** Make the shader of one mesh now, for the lights that are in the scene at this moment and, with `toTexture`, for a pass that
   *  is drawn into a texture. Absent in unit tests. */
  precompile?(mesh: THREE.Mesh, scene: THREE.Scene, toTexture?: boolean): void;
  /** Play one handpan stroke at `freq` Hz (`vel` 0–1). False when nothing sounds (audio muted or unavailable). */
  playNote(freq: number, vel?: number): boolean;
  changed(): void; // state mutated → resync + save
  inspect(clueId: string, extra?: { title?: string; text?: string }): void;
  openPanel(kind: string, data?: Record<string, unknown>): void;
  /** Submit the same four-digit BOSLUST draft from the metal knob or accessible panel. */
  tryBoslustCode(digits?: readonly number[]): boolean;
  /** Enter a diegetic, movement-locked camera inspection; no puzzle popup. */
  enterBoslustInspect(): void;
  /** Whether the direct lock inspection currently owns input. */
  readonly isBoslustInspecting: boolean;
  playerXZ(): { x: number; z: number; y: number };
  playerRadius: number;
  readonly reducedMotion: boolean;
  /**
   * DEV-04D W01: hold something that is not an item (the Wickerman's hay bundle) in the held chip. Selecting an item or
   * tapping the chip calls `release`; `null` clears it without calling `release` (the holder put it down itself).
   */
  carry(held: { name: string; icon: string; release: () => void } | null): void;
  leaveHome(): void;
  finish(): void;
}

export interface LampSource {
  id: string;
  pos: THREE.Vector3; // three.js world position
  color: THREE.ColorRepresentation;
  intensity: number;
  distance: number;
  on: () => boolean;
  flicker?: number;
  /** VIS-05F: the room draws this lamp's light itself, always (world/lightField.ts HALL_FIXED); it takes no place in the pool. */ own?: boolean;
  room?: string; // explicit room (otherwise derived from the position)
}

export interface Checkpoint { name: string; pose: PlayerPose }

const tmpFwd = new THREE.Vector3(), tmpTo = new THREE.Vector3();
const DOOR_SAMPLES: [number, number][] = [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]];
/** A region doorway (plan centre; `n` = the plan direction into the region's room, found on first use). */
interface RegionDoor { door: string; x: number; y: number; z: number; r: number; n?: [number, number] | null }
/** An exterior opening in plan: centre, outward normal, half width, and its height range (world y). */
interface Aperture { x: number; z: number; nx: number; nz: number; half: number; y0: number; y1: number; depth: number }
/** A bounding box in plan coordinates (x east, z north) with its world height range. */
/** The outer face of a straight exterior wall (plan): `at` on `axis`, facing `out`, solid from `lo` to `hi`; what stands
 * against it reaches `proud` metres out, between `from` and `to`. */
export interface WallFace { axis: 'x' | 'z'; at: number; out: 1 | -1; lo: number; hi: number; proud: number; from: number; to: number }
interface PlanBox { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number }

/** The part of the view a box fills, seen from an eye: plan angle a (0 = the house's middle) and slope e = height / distance. */
interface Seen { a0: number; a1: number; e0: number; e1: number }
const newSeen = (): Seen => ({ a0: 0, a1: 0, e0: 0, e1: 0 }), tmpSeen = newSeen(), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
const overlap = (p: Seen, q: Seen) => p.a0 <= q.a1 && q.a0 <= p.a1 && p.e0 <= q.e1 && q.e0 <= p.e1;
const turn = (a: number) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
/** `ref` = the plan angle that counts as 0. A box around the eye fills the whole view. */
function seen(o: Seen, eye: THREE.Vector3, b: THREE.Box3, ref: number): Seen {
  const x0 = b.min.x - eye.x, x1 = b.max.x - eye.x, z0 = b.min.z - eye.z, z1 = b.max.z - eye.z;
  const near = Math.hypot(Math.max(x0, 0, -x1), Math.max(z0, 0, -z1)), far = Math.hypot(Math.max(-x0, x1), Math.max(-z0, z1));
  if (near < 1e-3) { o.a0 = o.e0 = -Infinity; o.a1 = o.e1 = Infinity; return o; }
  const mid = Math.atan2(z0 + z1, x0 + x1), at = turn(mid - ref), y0 = b.min.y - eye.y, y1 = b.max.y - eye.y;
  o.a0 = Infinity; o.a1 = -Infinity;
  for (let k = 0; k < 4; k++) { const a = at + turn(Math.atan2(k & 1 ? z1 : z0, k & 2 ? x1 : x0) - mid); if (a < o.a0) o.a0 = a; if (a > o.a1) o.a1 = a; }
  o.e0 = Math.min(y0 / near, y0 / far); o.e1 = Math.max(y1 / near, y1 / far);
  return o;
}
export class World {
  readonly scene = new THREE.Scene();
  readonly col = new CollisionWorld();
  readonly items: Interactable[] = [];
  readonly byId = new Map<string, Interactable>();
  readonly updaters: ((dt: number, t: number) => void)[] = [];
  readonly syncers: (() => void)[] = [];
  readonly lamps: LampSource[] = [];
  readonly checkpoints: Checkpoint[] = [];
  /** VIS-05B: a place that was rebuilt says where somebody goes on who saved the game there. Asked only when the saved place is no longer one to stand on. */
  relocate: ((p: { x: number; y: number; z: number }) => { x: number; y: number; z: number } | null) | null = null;
  readonly patches = new LightPatches();
  readonly ownMaterials: THREE.Material[] = [];
  readonly ownTextures: THREE.Texture[] = [];
  /** VIS-02J: what must be there before the first frame at this pose (rooms from a file). */
  ready: (() => Promise<void>) | null = null;
  spawn: PlayerPose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  /** Reduced-motion: procedural animation (fire, steam, water, flicker) holds a still, informative pose. */
  reducedMotion = false;
  ambience: 'home' | 'estate' = 'estate';
  /** Named sound emitters (fire crackle, water, heater) — audio reads these each frame. */
  readonly emitters: { kind: 'fire' | 'water' | 'steam'; pos: THREE.Vector3; on: () => boolean }[] = [];
  /** DEV-04D W01: the Wickerman ritual's sound (procedural layers + one-shot events), localised by Game.updateAudio. */
  ritual: { pos: THREE.Vector3; mix: () => RitualMix; events: string[] } | null = null;
  /** Small objects hidden beyond a size-dependent distance; whole interior chunks hidden by zone. */
  private cullables: { root: THREE.Object3D; meshes: THREE.Object3D[]; pos: THREE.Vector3; dist2: number; on: boolean; zone: { on: boolean } | null; rooms: string[] | null }[] = [];
  private zones: { meshes: THREE.Object3D[]; near: (x: number, z: number) => boolean; inside: (x: number, z: number) => boolean; on: boolean }[] = [];
  /** Room-based visibility (estate): regions are static chunks that belong to a set of rooms ('out' = outdoors). */
  rooms: RoomGraph | null = null;
  isOpen: (door: string) => boolean = () => false;
  /** VIS-02C: doors whose leaf is on its way (set by makeDoor). The state flips at once, the leaf takes 0.6 s: until it is shut you see past it. */
  readonly ajar = new Set<string>();
  /** Can the view pass this doorway? For visibility only; light, sound and play follow isOpen. */
  readonly doorShows = (door: string) => this.isOpen(door) || this.ajar.has(door);
  private regions: { meshes: THREE.Object3D[]; rooms: Set<string>; on: boolean; far: number; outFar: number; sph: THREE.Sphere; shade?: boolean; doors?: RegionDoor[]; ext?: PlanBox[]; win?: (PlanBox | null)[]; meshOn?: boolean[] }[] = [];
  visibleRooms = new Set<string>(['out']);
  hereRoom = 'out';
  /** VIS-02C: false draws as before the recovery (all regions by room only, no distance detail): for same-frame comparison. */
  static recover = true;
  /** VIS-02C: meshes with simpler geometry for a distance; `from[i]` metres is where levels[i + 1] takes over. */
  private details: { mesh: THREE.Mesh; levels: THREE.BufferGeometry[]; from: number[]; box: THREE.Box3; at: number }[] = [];
  /** VIS-02C: meshes whose geometry holds the triangles above a height first; only those are drawn from ground level outside. */
  private sills: { mesh: THREE.Mesh; high: number; cut: boolean }[] = [];
  constructor(public readonly id: SceneId) {}

  /** Register every non-static top-level object for distance (and room) culling. Call once after building. */
  setupCulling() {
    this.scene.traverse((o) => { const d = o.userData.detail as { levels: THREE.BufferGeometry[]; from: number[] } | undefined; if (d) this.distanceDetail(o as THREE.Mesh, d.levels, d.from); });
    const box = new THREE.Box3(), sph = new THREE.Sphere();
    for (const o of this.scene.children) {
      const im = o as THREE.InstancedMesh;
      if (!im.isInstancedMesh || !o.userData.veg) continue;
      if (!im.boundingSphere) im.computeBoundingSphere();
      this.veg.push({ m: im, c: im.boundingSphere!.center.clone(), r: im.boundingSphere!.radius, lod: o.userData.veg });
    }
    for (const o of this.scene.children) {
      if (o.userData.static || o.userData.noCull || (o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.Light).isLight || !o.visible && !o.children.length) continue;
      if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).frustumCulled === false) continue;
      const meshes: THREE.Object3D[] = [];
      o.traverse((c) => { if ((c as THREE.Mesh).isMesh && !c.userData.hit) meshes.push(c); });
      if (!meshes.length) continue;
      o.updateWorldMatrix(true, true);
      box.setFromObject(o, false);
      if (box.isEmpty()) continue;
      box.getBoundingSphere(sph);
      const d = Math.max(o.userData.cullDist ?? 0, 16 + 25 * sph.radius);
      const zone = this.zones.find((zz) => zz.inside(sph.center.x, -sph.center.z)) ?? null;
      let rooms: string[] | null = null;
      const probe = o.userData.roomProbe as { x: number; y: number; z: number } | undefined;
      if (this.rooms && Array.isArray(o.userData.rooms)) rooms = o.userData.rooms as string[]; // authored set (exterior skins: 'out' + the room)
      else if (this.rooms && o.userData.room) rooms = [o.userData.room]; // authored room
      else if (this.rooms && probe) rooms = [this.rooms.roomAt(probe.x, probe.y, probe.z)]; // wall-mounted: the room it faces
      else if (this.rooms) {
        // sample around the centre so objects in doorways belong to both rooms
        const set = new Set<string>();
        const cc = (o.userData.cullCentre as THREE.Vector3 | undefined) ?? sph.center; // doors: their closed pose (DEV-04A)
        const r = o.userData.cullCentre ? 0.6 : Math.min(0.6, sph.radius);
        for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) set.add(this.rooms.roomAt(cc.x + dx, cc.y, -cc.z + dz));
        // a sample poking through a wall reads as 'out'; underground and upstairs that is never true
        const centre = this.rooms.roomAt(cc.x, cc.y, -cc.z);
        if (centre !== 'out' && (cc.y < -0.6 || cc.y > 3.3)) set.delete('out');
        rooms = [...set];
      }
      this.cullables.push({ root: o, meshes, pos: sph.center.clone(), dist2: d * d, on: true, zone, rooms });
    }
  }
  /** Instanced vegetation chunks: distance culling + crown level of detail (see Vegetation.build). */
  private veg: { m: THREE.InstancedMesh; c: THREE.Vector3; r: number; lod: string }[] = [];
  static readonly VEG_FAR = 105;
  static readonly VEG_LOD = 26;
  static readonly VEG_SMALL = 42;
  /** Hide the meshes of a batched chunk unless `near(planX, planZ)` holds. */
  cullZone(chunk: string, near: (x: number, z: number) => boolean, inside: (x: number, z: number) => boolean) {
    const meshes = this.scene.children.filter((o) => o.userData.chunk === chunk);
    this.zones.push({ meshes, near, inside, on: true });
  }
  /** Static chunks (or objects tagged userData.region) shown only while one of `rooms` is visible. */
  /**
   * `outFar` (DEV-03): while the player is OUTSIDE, the region is drawn only within this distance (an interior seen
   * through an open door is a few pixels from 40 m but cost ~100 k triangles from the forest).
   */
  /**
   * `doors` (DEV-04D D3-b2, opt-in): the region's only doorways. From another room the region is then drawn only while
   * one of them is open and in (a generous cone round) the view with a line of sight, as the outdoors through
   * exteriorDoors: with every door open the graph reaches these rooms from the hall at depth 2-3, behind solid walls.
   */
  roomRegion(chunks: string[], rooms: string[], far = Infinity, outFar = Infinity, doors?: string[]) {
    const meshes = this.scene.children.filter((o) => chunks.includes(o.userData.chunk) || chunks.includes(o.userData.region));
    // bounding sphere of the whole region (for the optional distance limit)
    const box = new THREE.Box3();
    for (const m of meshes) box.expandByObject(m);
    const sph = box.isEmpty() ? new THREE.Sphere() : box.getBoundingSphere(new THREE.Sphere());
    const ds = doors?.flatMap((door) => {
      const it = this.byId.get(door);
      if (!it?.hit[0]) return [];
      it.hit[0].updateWorldMatrix(true, false);
      const v = it.hit[0].getWorldPosition(new THREE.Vector3());
      return [{ door, x: v.x, y: v.y, z: -v.z, r: 0.9 }];
    });
    this.regions.push({ meshes, rooms: new Set(rooms), on: true, far, outFar, sph, doors: ds?.length === doors?.length ? ds : undefined });
  }
  /**
   * PERF-R03-A: an exterior region (plants on or against the house's own walls). From outside it is drawn within `far`,
   * as before. From inside, it is drawn only while an exterior aperture that can show it is in view: an open (or glass)
   * exterior door, or a clear window, that passes the usual view-cone and line-of-sight tests (World.outdoorInView,
   * World.clearWindowInView), with the region's plan footprint inside the wedge the eye sees through that aperture.
   * The wedge is widened by 0.5 m either side and 0.1 m above and below; a window is a tunnel through the wall, only
   * ±0.15 m deep here (the manor walls are 0.4 m thick); all conservative. The glass room counts as outdoors.
   */
  exteriorRegion(chunks: string[], far = Infinity) {
    this.roomRegion(chunks, ['out'], far);
    const r = this.regions[this.regions.length - 1];
    const plan = (b: THREE.Box3): PlanBox => ({ x0: b.min.x, x1: b.max.x, z0: -b.max.z, z1: -b.min.z, y0: b.min.y, y1: b.max.y });
    // a mesh may list the world boxes of its separate parts (userData.visibilityBoxes, e.g. one per climber site; the
    // meshes of one group, one per material, share the same list: each list is used once)
    const lists = new Set<THREE.Box3[]>();
    r.ext = r.meshes.flatMap((m) => {
      const list = m.userData.visibilityBoxes as THREE.Box3[] | undefined;
      if (list) { if (lists.has(list)) return []; lists.add(list); return list.map(plan); }
      const b = new THREE.Box3().expandByObject(m);
      return b.isEmpty() ? [] : [plan(b)];
    });
  }
  /**
   * PERF-R03-B: outdoor regions whose meshes are culled per mesh while the outdoors is seen ONLY through glass (inside,
   * no exterior door or glass door in view: World.outdoorInView). Each mesh is then drawn only while its bounds lie in
   * the wedge the eye sees through one of the clear windows of a reachable room in the view cone (World.clearWindowInView
   * without its sampled line of sight, which can miss a sliver of glass), tested as
   * for exterior regions (apertureShows: the opening as a tunnel through the wall, plan and height) with margins for
   * the eye's movement between culling updates. No distance limit: a mesh in a window's wedge is drawn at any range.
   * With an exterior door in view, outside, or in the glass room, every mesh follows its region as before.
   */
  windowConstrained(chunks: string[]) {
    const box = new THREE.Box3();
    for (const r of this.regions) {
      if (r.ext || !r.meshes.some((m) => chunks.includes(m.userData.chunk) || chunks.includes(m.userData.region))) continue;
      r.win = r.meshes.map((m) => {
        box.makeEmpty().expandByObject(m);
        return box.isEmpty() ? null : { x0: box.min.x, x1: box.max.x, z0: -box.max.z, z1: -box.min.z, y0: box.min.y, y1: box.max.y };
      });
      r.meshOn = r.meshes.map(() => r.on);
    }
  }
  /** VIS-02C: register simpler geometry for a distance (same mesh and material: no extra draw call, no pop in placement). */
  distanceDetail(mesh: THREE.Mesh, levels: THREE.BufferGeometry[], from: number[]) {
    mesh.updateWorldMatrix(true, false);
    this.details.push({ mesh, levels, from, box: new THREE.Box3().setFromObject(mesh), at: 0 });
  }
  /**
   * VIS-02C: an upper-floor batch seen from the grounds. A sight line from below the sill through a window only rises,
   * so nothing that lies wholly below the sill can show. The triangles are put in two runs, those reaching above the
   * sill first (each run keeps its order), and from ground level outside only the first run is drawn: same draw call.
   */
  aboveSill(chunks: string[], sill: number, min = 3000) {
    for (const o of this.scene.children) {
      const m = o as THREE.Mesh, g = m.geometry;
      if (m.userData.high && chunks.includes(m.userData.chunk)) this.sills.push({ mesh: m, high: m.userData.high, cut: false }); // from a file: already in this order
      if (!m.isMesh || !chunks.includes(m.userData.chunk) || !g || g.index || g.attributes.position.count < min * 3) continue;
      const pos = g.attributes.position, n = pos.count / 3, hi: number[] = [], lo: number[] = [];
      for (let t = 0; t < n; t++) (Math.max(pos.getY(t * 3), pos.getY(t * 3 + 1), pos.getY(t * 3 + 2)) > sill ? hi : lo).push(t);
      if (!lo.length) continue;
      const order = hi.concat(lo);
      for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) {
        const src = a.array, dst = src.slice(), k = a.itemSize * 3;
        order.forEach((t, i) => dst.set(src.subarray(t * k, t * k + k), i * k));
        a.array = dst; a.needsUpdate = true;
      }
      this.sills.push({ mesh: m, high: hi.length * 3, cut: false });
    }
  }
  /** VIS-02C: a solid block of the house (three.js world box): what it covers completely, from outside, need not be drawn. */
  solid: THREE.Box3 | null = null;
  /** Shadow maps on: what the house hides from the eye may still cast a shadow into view, so nothing is skipped for it. */
  shadows = false;
  /**
   * Is the whole box behind the solid block? The space a convex block hides from a point is convex, so eight hidden
   * corners prove the box hidden. The block is taken 0.4 m smaller on every side: a proof from here then also holds
   * for every eye within 0.3 m (the distance the camera may move before the trees are tested again).
   */
  behindSolid(eye: THREE.Vector3, b: THREE.Box3) {
    const s = this.solid;
    if (!s || !World.recover || this.shadows || this.hereRoom !== 'out') return false;
    const m = 0.4, lo = [s.min.x + m, s.min.y - 9, s.min.z + m], hi = [s.max.x - m, s.max.y - m, s.max.z - m], e = [eye.x, eye.y, eye.z];
    for (let c = 0; c < 8; c++) {
      const q = [c & 1 ? b.max.x : b.min.x, c & 2 ? b.max.y : b.min.y, c & 4 ? b.max.z : b.min.z];
      let t0 = 0, t1 = 1;
      for (let a = 0; a < 3; a++) {
        const d = q[a] - e[a];
        if (Math.abs(d) < 1e-6) { if (e[a] < lo[a] || e[a] > hi[a]) return false; continue; }
        const u = (lo[a] - e[a]) / d, v = (hi[a] - e[a]) / d;
        t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v));
        if (t0 > t1) return false;
      }
    }
    // the house has windows: a tree may still show through two openings in line, on two sides of it
    const holes = this.peepholes(eye);
    if (holes.length) { seen(tmpSeen, eye, b, this.holesRef); for (const h of holes) if (overlap(h, tmpSeen)) return false; }
    return true;
  }
  private holesAt = new THREE.Vector3(NaN, 0, 0);
  private holes: Seen[] = [];
  private holesRef = 0;
  private openings: { box: THREE.Box3; side: string }[] | null = null;
  /**
   * What the eye could see right through the house: for every two openings on different sides, the part of the view they
   * share. Doors count as open, inner walls count once clearBetween has looked at that pair: until then the trees are drawn.
   * Openings are taken 0.35 m larger, for the 0.3 m the camera may move before the trees are tested again.
   */
  private peepholes(eye: THREE.Vector3): Seen[] {
    if (this.holesAt.equals(eye)) return this.holes;
    this.holesAt.copy(eye); this.holes = [];
    const s = this.solid!, ref = this.holesRef = Math.atan2((s.min.z + s.max.z) / 2 - eye.z, (s.min.x + s.max.x) / 2 - eye.x);
    if (!this.openings) {
      const near = s.clone().expandByScalar(4), list: { box: THREE.Box3; side: string }[] = [];
      const add = (x: number, y: number, z: number, hx: number, hy: number, hz: number) => {
        const c = new THREE.Vector3(x, y, -z); if (!near.containsPoint(c)) return;
        const d: [number, string][] = [[Math.abs(c.x - s.min.x), 'w'], [Math.abs(c.x - s.max.x), 'e'], [Math.abs(c.z - s.min.z), 'n'], [Math.abs(c.z - s.max.z), 's']];
        list.push({ box: new THREE.Box3().setFromCenterAndSize(c, new THREE.Vector3(hx, hy, hz).multiplyScalar(2)).expandByScalar(0.35), side: d.sort((p, q) => p[0] - q[0])[0][1] });
      };
      for (const { aperture: p, kind, a, b } of this.rooms?.portals ?? []) if (kind === 'window' && p && (a === 'out' || b === 'out')) add(p.x, p.y, p.z, p.axis === 'x' ? p.width / 2 : 0.2, p.height / 2, p.axis === 'z' ? p.width / 2 : 0.2);
      for (const d of this.exteriorDoors) add(d.x, 1.6, d.z, 1.3, 1.5, 1.3); // with fanlight and side lights; open or shut
      this.openings = list;
    }
    const v = this.openings.map((o) => ({ side: o.side, at: seen(newSeen(), eye, o.box, ref) }));
    const work = { left: 700 }; // sight lines per step of the camera: well under a millisecond
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
      const p = v[i], q = v[j]; if (p.side === q.side || !overlap(p.at, q.at) || !this.clearBetween(i, j, work)) continue;
      this.holes.push({ a0: Math.max(p.at.a0, q.at.a0), a1: Math.min(p.at.a1, q.at.a1), e0: Math.max(p.at.e0, q.at.e0), e1: Math.min(p.at.e1, q.at.e1) });
    }
    return this.holes;
  }
  private clear = new Map<number, { k: number; open: boolean }>();
  private wallsOnly: ReadonlySet<Collider> | null = null;
  /** Is there a straight line between two openings past the inner walls and floors? Answered once a pair, a few hundred lines at a time. */
  private clearBetween(i: number, j: number, work: { left: number }) {
    const key = i * 1024 + j; let c = this.clear.get(key);
    if (!c) this.clear.set(key, (c = { k: 0, open: false }));
    if (!this.wallsOnly) { // doors are open, glass is clear, and what is lower than a wall is looked over
      const doors = new Set<Collider>(this.visualPassThrough); for (const [id, it] of this.byId) if (id.startsWith('door.')) it.ignore?.forEach((d) => doors.add(d));
      this.wallsOnly = { has: (d: Collider) => doors.has(d) || d.kind !== 'box' || d.maxY - d.minY < 2.2 } as unknown as ReadonlySet<Collider>;
    }
    const A = this.openings![i].box, B = this.openings![j].box, W = 9, H = 3, rim = 0.4, all = (W * H) ** 2, at = (b: THREE.Box3, n: number, o: THREE.Vector3) => {
      const u = (n % W) / (W - 1), v = Math.floor(n / W) / (H - 1), wide = b.max.x - b.min.x >= b.max.z - b.min.z;
      return o.set(wide ? b.min.x + rim + u * (b.max.x - b.min.x - 2 * rim) : (b.min.x + b.max.x) / 2, b.min.y + rim + v * (b.max.y - b.min.y - 2 * rim), wide ? (b.min.z + b.max.z) / 2 : b.min.z + rim + u * (b.max.z - b.min.z - 2 * rim));
    };
    while (!c.open && c.k < all) {
      if (work.left-- <= 0) return true; // not known yet: draw
      const n = (c.k * 176) % all; c.k++; // spread over both openings, so an open pair is found early (176 and 729 share no factor)
      const p = at(A, n % (W * H), tmpA), q = at(B, Math.floor(n / (W * H)), tmpB);
      c.open = !this.col.segmentBlocked(p.x, p.y, -p.z, q.x, q.y, -q.z, this.wallsOnly) && !this.floorBetween(p.x, p.y, -p.z, q.x, q.y, -q.z);
    }
    return c.open;
  }
  /** VIS-02F: rooms with solid walls all round, known openings, and what stands wholly outside them (closedRoom). */
  private closed: { room: string; openings: (Aperture & { door?: string })[]; beyond: { m: THREE.Mesh; r: { on: boolean }; b: PlanBox; bins?: { x0: number; x1: number; from: number }[]; own?: number }[]; was: boolean }[] = [];
  /** Off = as before VIS-02F (to compare pictures). */
  static closedRooms = true;
  /** VIS-02F: seen through panes only, hedges and crowns are drawn one step simpler. */
  static glassSimple = true;
  /**
   * VIS-02F: inside a room with solid walls, the rest of the house shows only through the room's own openings. Meshes
   * with no triangle in the room are drawn only while an opening in view can show them (the tunnel test of
   * apertureShows); large merged meshes that lie partly in it are put in two runs, the room's own part first, so the
   * other part can be left out: same draw call. `sliced` chunks lie behind one doorway and are ordered across it, so
   * only the strip in the doorway's wedge is drawn. Openings: plan centre, outward normal, half width, optional door.
   */
  closedRoom(room: string, box: PlanBox, openings: (Aperture & { door?: string })[], sliced: string[] = []) {
    const t = new THREE.Box3(), v = new THREE.Vector3(), beyond: World['closed'][number]['beyond'] = [];
    for (const r of this.regions) {
      if (r.ext || r.win) continue;
      for (const o of r.meshes) {
        const m = o as THREE.Mesh, g = m.geometry, plain = m.isMesh && m.userData.static && !m.userData.detail && !g?.index && !this.sills.some((s) => s.mesh === m);
        t.setFromObject(m); if (t.isEmpty()) continue;
        const b: PlanBox = { x0: t.min.x, x1: t.max.x, z0: -t.max.z, z1: -t.min.z, y0: t.min.y, y1: t.max.y };
        const meets = (p: PlanBox) => p.x1 > box.x0 && p.x0 < box.x1 && p.z1 > box.z0 && p.z0 < box.z1 && p.y1 > box.y0 && p.y0 < box.y1;
        const at = plain ? g.attributes.position : null, n = at ? at.count / 3 : 0;
        const order = (key: (p: PlanBox) => number) => { // sort whole triangles by a key, in place
          const ks = new Float32Array(n), ids = Array.from({ length: n }, (_, i) => i);
          for (let i = 0; i < n; i++) { t.makeEmpty(); for (let k = 0; k < 3; k++) t.expandByPoint(v.fromBufferAttribute(at!, i * 3 + k)); ks[i] = key({ x0: t.min.x, x1: t.max.x, z0: -t.max.z, z1: -t.min.z, y0: t.min.y, y1: t.max.y }); }
          ids.sort((p, q) => ks[p] - ks[q] || p - q);
          for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) { const src = a.array, dst = src.slice(), k = a.itemSize * 3; ids.forEach((q, i) => dst.set(src.subarray(q * k, q * k + k), i * k)); a.array = dst; a.needsUpdate = true; }
          return ids.map((i) => ks[i]);
        };
        if (!meets(b)) {
          const e: (typeof beyond)[number] = { m, r, b, bins: m.userData.bins };
          if (n > 3000 && sliced.includes(m.userData.chunk)) { const ks = order((p) => Math.floor((p.x0 + p.x1) / 2 / 0.5)); const x = g.attributes.position; e.bins = []; ks.forEach((k, i) => { if (i === 0 || k !== ks[i - 1]) e.bins!.push({ x0: Infinity, x1: -Infinity, from: i * 3 }); const l = e.bins!.at(-1)!; for (let j = i * 3; j < i * 3 + 3; j++) { l.x0 = Math.min(l.x0, x.getX(j)); l.x1 = Math.max(l.x1, x.getX(j)); } }); }
          beyond.push(e);
        } else if (m.userData.own) beyond.push({ m, r, b, own: m.userData.own });
        else if (n > 3000) { const ks = order((p) => (meets(p) ? 0 : 1)), own = ks.lastIndexOf(0) + 1; if (n - own > 1500) beyond.push({ m, r, b, own: own * 3 }); }
      }
    }
    this.closed.push({ room, openings, beyond, was: false });
  }
  private updateClosed(eye: THREE.Vector3, cam: THREE.PerspectiveCamera | undefined, glass: () => Aperture[]) {
    for (const c of this.closed) {
      const here = World.closedRooms && !!cam && this.hereRoom === c.room; if (!here && !c.was) continue;
      c.was = here; let show: (Aperture & { door?: string })[] = [];
      if (here) {
        const fwd = cam!.getWorldDirection(tmpFwd), yaw = Math.atan2(fwd.x, -fwd.z), level = Math.hypot(fwd.x, fwd.z);
        // half the view across (wider when looking up or down) and 32 degrees for a turn before the next look
        const half = level < 0.75 ? Math.PI : Math.atan(Math.tan(THREE.MathUtils.degToRad(cam!.fov / 2)) * cam!.aspect) / level + THREE.MathUtils.degToRad(32);
        show = c.openings.filter((o) => { if (o.door && !this.doorShows(o.door)) return false; const dx = o.x - eye.x, dz = o.z + eye.z, d = Math.hypot(dx, dz); return d < o.half + 1 || Math.abs(turn(Math.atan2(dx, dz) - yaw)) - Math.asin(Math.min(1, o.half / d)) < half; }).concat(glass());
      }
      for (const q of c.beyond) {
        const seen = here ? show.filter((o) => this.apertureShows(eye, o, q.b, 1.0, 0.6)) : null, on = q.r.on && (!seen || !!q.own || seen.length > 0);
        q.m.visible = on; q.m.userData.regionOff = !on;
        if (q.own) q.m.geometry.setDrawRange(0, seen && !seen.length ? q.own : Infinity);
        if (q.bins && on) {
          let from = 0, to = Infinity; const o = seen?.length === 1 ? seen[0] : null, e = o ? (eye.x - o.x) * o.nx + (-eye.z - o.z) * o.nz : 0;
          if (o && o.nz && e < -1.2) { // the strip between the lines through the jambs, for an eye up to 0.4 m to either side
            const far = 1 + Math.max(...[q.b.z0, q.b.z1].map((z) => (z - o.z) * o.nz)) / (-e - 0.4), h = o.half + 0.25;
            const x0 = Math.min(o.x - h, eye.x + 0.4 + (o.x - h - eye.x - 0.4) * far) - 0.1, x1 = Math.max(o.x + h, eye.x - 0.4 + (o.x + h - eye.x + 0.4) * far) + 0.1;
            const show = q.bins.map((b) => b.x1 > x0 && b.x0 < x1), i = show.indexOf(true), j = show.lastIndexOf(true); from = i < 0 ? 0 : q.bins[i].from; to = i < 0 ? 0 : (q.bins[j + 1]?.from ?? Infinity);
          }
          q.m.geometry.setDrawRange(from, to === Infinity ? Infinity : to - from);
        } else if (q.bins) q.m.geometry.setDrawRange(0, Infinity);
      }
    }
  }
  private updateDetail(eye: THREE.Vector3) {
    // VIS-02F: a clipped hedge seen from inside, over the sill and through the glazing bars: its simplest leaves will do
    const glazed = World.glassSimple && !!this.glassApertures;
    for (const d of this.details) {
      const dist = d.box.distanceToPoint(eye);
      let at = 0;
      if (World.recover) while (at < d.from.length && dist >= d.from[at] + (d.at > at ? -1 : 0)) at++; // 1 m hysteresis
      if (glazed && World.recover && String(d.mesh.userData.chunk).startsWith('frontHedge')) at = d.from.length;
      if (at !== d.at) { d.at = at; d.mesh.geometry = d.levels[at]; }
    }
    // cut only well below the lowest sill (the eye may stand on a step or a low bank)
    const cut = World.recover && this.hereRoom === 'out' && eye.y < 3.4;
    for (const s of this.sills) if (cut !== s.cut) { s.cut = cut; s.mesh.geometry.setDrawRange(0, cut ? s.high : Infinity); }
  }
  /**
   * VIS-02C: is the wall itself in front of everything that stands against its outer face? True when the eye is behind
   * the wall's plane and its sight lines to every part cross that plane within the wall (0.3 m inside its ends).
   */
  private behindWall(eye: THREE.Vector3, w: WallFace) {
    const across = w.axis === 'x' ? eye.x : -eye.z, along = w.axis === 'x' ? -eye.z : eye.x;
    const e = (w.at - across) * w.out; // depth of the eye behind the outer face
    if (e < 0.5) return false;
    const t = e / (e + w.proud);
    return [w.from, w.to].every((q) => { const c = along + (q - along) * t; return c > w.lo + 0.3 && c < w.hi - 0.3; });
  }
  /** PERF-R03-B: the clear windows in view while the outdoors is seen only through glass (else null). */
  glassApertures: Aperture[] | null = null;
  private glassKey = '';
  /**
   * PERF-R03-B: through glass only, can one of the windows in view show this object (world position of its base,
   * bounding radius)? Its box is ± r across and from r below to 2 r above the base (a crown above its foot), with the
   * window-constrained margins. Always true while the outdoors is not seen through glass only.
   */
  glassShows(eye: THREE.Vector3, p: THREE.Vector3, r: number) {
    const a = this.glassApertures;
    if (!a) return true;
    const b = { x0: p.x - r, x1: p.x + r, z0: -p.z - r, z1: -p.z + r, y0: p.y - r, y1: p.y + 2 * r };
    return a.some((q) => this.apertureShows(eye, q, b, 1.0, 0.6));
  }
  /** The exterior apertures in view from inside (plan centre, outward normal, half width); see exteriorRegion. */
  private exteriorApertures(eye: THREE.Vector3, cam: THREE.PerspectiveCamera | undefined, clearWindows: PortalDef[], anyDoor = false) {
    const out: Aperture[] = [];
    if (!this.rooms) return out;
    for (const p of clearWindows) {
      const a = p.aperture!, room = this.rooms.get(p.a === 'out' ? p.b : p.a);
      if (!room) continue;
      out.push({ x: a.x, z: a.z, nx: a.axis === 'z' ? Math.sign(a.x - (room.x0 + room.x1) / 2) : 0, nz: a.axis === 'x' ? Math.sign(a.z - (room.z0 + room.z1) / 2) : 0, half: a.width / 2, y0: a.y - a.height / 2, y1: a.y + a.height / 2, depth: 0.15 });
    }
    for (const d of this.exteriorDoors) {
      if (d.door && !d.seeThrough && !this.doorShows(d.door)) continue;
      // PERF-R03-B (anyDoor): every open doorway in line of sight within 60 m, in any direction, as the tree cones
      // (outdoorWindows) take them: a turn can bring one into view before the next cull
      if (anyDoor ? !this.doorSeen(eye, d, 60) : !this.outdoorInView(eye, cam, 26, false, d.door)) continue;
      const p = this.rooms.portals.find((q) => q.door === d.door);
      // the house side of the opening (a glass room's door: the room it leads from)
      const side = p && [p.a, p.b].find((id) => id !== 'out' && !this.rooms!.portals.some((q) => q.kind === 'glass' && (q.a === id || q.b === id)));
      const n = side ? this.doorInward({ door: d.door, x: d.x, y: d.y, z: d.z, r: d.r }, new Set([side])) : null;
      // unknown orientation: every direction (conservative)
      if (!n) { out.push({ x: d.x, z: d.z, nx: 0, nz: 0, half: Infinity, y0: -Infinity, y1: Infinity, depth: 0 }); continue; }
      // a door's height is not recorded: its leaf centre ± 1.5 m (conservative)
      out.push({ x: d.x, z: d.z, nx: -n[0], nz: -n[1], half: d.r, y0: d.y - 1.5, y1: d.y + 1.5, depth: 0 });
    }
    return out;
  }
  /** Can the eye see any of the box through this aperture (the wedge from the eye through its width and height)? */
  private apertureShows(eye: THREE.Vector3, a: Aperture, b: PlanBox, mw = 0.5, mh = 0.1) {
    if (a.half === Infinity || (a.nx === 0 && a.nz === 0)) return true;
    const ex = eye.x, ez = -eye.z, tx = -a.nz, tz = a.nx;
    const eu = (ex - a.x) * a.nx + (ez - a.z) * a.nz, ev = (ex - a.x) * tx + (ez - a.z) * tz;
    if (eu > -0.05) return true; // the eye is in the opening (or beyond it)
    let u0 = Infinity, u1 = -Infinity;
    // where the eye's rays to the box corners cross the plane at depth p (the opening's inner and outer faces)
    const across = (p: number) => {
      let lo = Infinity, hi = -Infinity;
      for (const cx of [b.x0, b.x1]) for (const cz of [b.z0, b.z1]) {
        const u = Math.max((cx - a.x) * a.nx + (cz - a.z) * a.nz, p + 0.02), v = (cx - a.x) * tx + (cz - a.z) * tz;
        const vc = ev + ((v - ev) * (p - eu)) / (u - eu);
        if (vc < lo) lo = vc; if (vc > hi) hi = vc;
      }
      return lo <= a.half + mw && hi >= -a.half - mw;
    };
    let behind = false;
    for (const cx of [b.x0, b.x1]) for (const cz of [b.z0, b.z1]) { const u = (cx - a.x) * a.nx + (cz - a.z) * a.nz; if (u > 0) { if (u < u0) u0 = u; if (u > u1) u1 = u; } else behind = true; }
    // a box that straddles the opening's plane reaches right up to the glass: its nearest depth beyond it is ~0
    if (behind && u0 !== Infinity) u0 = 0.02;
    // behind the opening, or outside its width at either face of the wall
    if (u0 === Infinity || !across(-a.depth) || !across(a.depth)) return false;
    // height: the rays through the opening's bottom and top edges, at the box's nearest and farthest depth beyond it
    let yb = Infinity, yt = -Infinity;
    for (const u of [u0, u1]) { const k = (u - eu) / -eu; yb = Math.min(yb, eye.y + (a.y0 - eye.y) * k); yt = Math.max(yt, eye.y + (a.y1 - eye.y) * k); }
    return yb - mh <= b.y1 && yt + mh >= b.y0;
  }
  /**
   * A region doorway that is open, in the cone round the view and seen through: sight lines from the eye through points
   * of the opening (across its width, at three heights), carried 0.35 m on into the room, must be clear of walls, closed
   * doors and the walkable floors (an upstairs doorway is not seen from the ground floor through the gallery's floor;
   * the hall's open well has none). Without a room graph or a camera the region stays drawn.
   */
  private doorwayInView(eye: THREE.Vector3, cam: THREE.PerspectiveCamera | undefined, doors: RegionDoor[], rooms: Set<string>) {
    if (!cam || !this.rooms) return true;
    const fwd = cam.getWorldDirection(tmpFwd);
    const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect) + THREE.MathUtils.degToRad(32);
    const ex = eye.x, ey = eye.y, ez = -eye.z;
    for (const d of doors) {
      if (!this.doorShows(d.door)) continue;
      tmpTo.set(d.x - eye.x, d.y - eye.y, -d.z - eye.z);
      const dist = tmpTo.length();
      if (dist > d.r && Math.acos(THREE.MathUtils.clamp(tmpTo.dot(fwd) / dist, -1, 1)) - Math.asin(Math.min(1, d.r / dist)) >= half) continue;
      if (d.n === undefined) d.n = this.doorInward(d, rooms);
      if (!d.n || dist < 1.2) return true; // standing in the doorway
      const [nx, nz] = d.n;
      for (const dy of [0, -0.8, 0.8]) for (const s of [0, -0.35, 0.35]) {
        const px = d.x + nz * s, py = d.y + dy, pz = d.z + nx * s; // a point of the opening (its plane through the centre)
        const vx = px - ex, vy = py - ey, vz = pz - ez, inward = vx * nx + vz * nz;
        if (inward <= 0.05) continue; // the eye is not in front of the opening (or looks along it)
        const k = 1 + 0.35 / inward; // just past the wall: the jambs either side must be passed
        const tx = ex + vx * k, ty = ey + vy * k, tz = ez + vz * k;
        if (!this.col.segmentBlocked(ex, ey, ez, tx, ty, tz, this.visualPassThrough) && !this.floorBetween(ex, ey, ez, tx, ty, tz)) return true;
      }
    }
    return false;
  }
  /** The plan direction from a region doorway into its room: the room rectangle's nearest edge (null if unknown). */
  private doorInward(d: RegionDoor, rooms: Set<string>): [number, number] | null {
    const p = this.rooms?.portals.find((q) => q.door === d.door);
    const r = p && this.rooms?.get(rooms.has(p.a) ? p.a : p.b);
    if (!r) return null;
    const edges: [number, [number, number]][] = [[Math.abs(d.x - r.x0), [1, 0]], [Math.abs(d.x - r.x1), [-1, 0]], [Math.abs(d.z - r.z0), [0, 1]], [Math.abs(d.z - r.z1), [0, -1]]];
    edges.sort((a, b) => a[0] - b[0]);
    return edges[0][0] < 0.5 ? edges[0][1] : null;
  }
  /** Does the segment pass through a walkable floor plate (strictly between its ends)? */
  private floorBetween(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    for (const f of this.col.floors) {
      if ((ay - f.y) * (by - f.y) >= 0) continue;
      const t = (f.y - ay) / (by - ay), x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      if (x > f.minX + 0.05 && x < f.maxX - 0.05 && z > f.minZ + 0.05 && z < f.maxZ - 0.05) return true;
    }
    return false;
  }
  /** Top-level objects whose render meshes are currently culled: never pickable (explicit invariant). */
  readonly culledRoots = new Set<THREE.Object3D>();
  isCulled(o: THREE.Object3D) {
    let p: THREE.Object3D = o;
    while (p.parent && p.parent !== this.scene) p = p.parent;
    return this.culledRoots.has(p);
  }
  /**
   * DEV-03: exterior doorways (plan centre of the opening, radius, door id). Inside, when the outdoors is NOT directly
   * adjacent (e.g. living → hall → vestibule → front door), it is drawn only while one of these open doorways lies in a
   * generous cone round the view direction (half the horizontal FOV + 32°; culling runs every 0.12 s, so even a fast
   * turn reaches the doorway only after the outdoors is back). In the
   * living room this saved ~150 k triangles of forest drawn behind solid walls.
   */
  exteriorDoors: { door: string; x: number; y: number; z: number; r: number; seeThrough?: boolean }[] = [];
  /** Glass still blocks movement and picking; only visibility rays may pass through it. */
  readonly visualPassThrough = new Set<Collider>();
  private interiorThroughDoor = true;
  /**
   * DEV-03: while inside with the outdoors visible only through doorways, the plan-angle windows through them (eye
   * position, direction, half-angle). Instanced woodland outside every window is not drawn (TreeBatches): from the
   * lobby the drive is seen through the front door, not the forest to either side of it behind the walls.
   */
  outdoorWindows: { x: number; z: number; dx: number; dz: number; cos: number }[] | null = null;
  outdoorWindowsVersion = 0;
  private collectWindows = false;
  private windowsTmp: { x: number; z: number; dx: number; dz: number; cos: number }[] = [];
  private windowsKey = '';
  /** WINDOW-R01: both sides of a physically open window, limited by actual aperture, view cone and LOS.
   * The glass collider remains solid for movement and picking; only these visual rays skip it.
   */
  /**
   * PERF-R03-B: a window whose opening runs along a reachable room's wall (the upstairs botanic room's west window
   * reaches 0.3 m past the study partition: it is seen from the study through the corner) counts for the wedges too.
   */
  private besideReachable(p: NonNullable<PortalDef['aperture']>, reachable: ReadonlySet<string>) {
    const h = p.width / 2, x0 = p.axis === 'x' ? p.x - h : p.x, x1 = p.axis === 'x' ? p.x + h : p.x;
    const z0 = p.axis === 'z' ? p.z - h : p.z, z1 = p.axis === 'z' ? p.z + h : p.z, wall = 0.4;
    return !!this.rooms?.rooms.some((r) => reachable.has(r.id) && p.y >= r.y0 && p.y <= r.y1
      && x1 > r.x0 - wall && x0 < r.x1 + wall && z1 > r.z0 - wall && z0 < r.z1 + wall
      // the opening itself must lie beside the room, not only touch its corner
      && (p.axis === 'x' ? Math.min(x1, r.x1) - Math.max(x0, r.x0) > 0.05 : Math.min(z1, r.z1) - Math.max(z0, r.z0) > 0.05));
  }
  private clearWindowInView(eye: THREE.Vector3, cam: THREE.PerspectiveCamera | undefined, portal: PortalDef, reachable: ReadonlySet<string>, los = true) {
    const p = portal.aperture;
    // Do not require the camera to already be INSIDE this window's room: a kitchen
    // window must remain transparent when seen through the dining/kitchen arch.
    // Limit candidates to rooms reachable via OPEN interior portals (no glass/window
    // shortcuts), then retain the aperture cone + physical LOS below.
    const windowRoom = portal.a === 'out' ? portal.b : portal.a;
    if (!cam || !portal.seeThrough || !p || (this.hereRoom !== 'out' && !reachable.has(windowRoom) && (los || !this.besideReachable(p, reachable)))) return false;
    tmpTo.set(p.x - eye.x, p.y - eye.y, -p.z - eye.z);
    const dist = tmpTo.length();
    if (dist < 0.01 || dist > (this.hereRoom === 'out' ? 25 : 40)) return false;
    const forward = cam.getWorldDirection(tmpFwd);
    // PERF-R03-B: the wedges (no line of sight) add a turn allowance: a 6.3 rad/s turn sweeps 43° between two culls
    const half = Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect) + THREE.MathUtils.degToRad(los ? 32 : 77);
    const angular = Math.acos(THREE.MathUtils.clamp(tmpTo.dot(forward) / dist, -1, 1));
    if (angular - Math.asin(Math.min(1, Math.hypot(p.width, p.height) / (2 * dist))) > half) return false;
    if (!los) return true; // PERF-R03-B: the window-constrained wedges (a sliver of a window can be visible between rays)
    // Sample the centre and four offsets, and continue past the wall thickness to avoid false positives.
    for (const across of [0, -0.27, 0.27]) for (const up of [0, -0.25, 0.25]) {
      const tx = p.x + (p.axis === 'x' ? across * p.width : 0);
      const tz = p.z + (p.axis === 'z' ? across * p.width : 0);
      const ty = p.y + up * p.height;
      const dx = tx - eye.x, dy = ty - eye.y, dz = tz + eye.z;
      const d = Math.hypot(dx, dy, dz);
      if (d < 0.01) continue;
      const k = 1 + 0.35 / d;
      const endX = eye.x + dx * k, endY = eye.y + dy * k, endZ = -eye.z + dz * k;
      if (!this.col.segmentBlocked(eye.x, eye.y, -eye.z, endX, endY, endZ, this.visualPassThrough)
          && !this.floorBetween(eye.x, eye.y, -eye.z, endX, endY, endZ)) return true;
    }
    return false;
  }
  /** An exterior doorway within maxDist with part of its opening in line of sight (any view direction). */
  private doorSeen(eye: THREE.Vector3, d: { x: number; y: number; z: number }, maxDist: number) {
    if (Math.hypot(d.x - eye.x, d.y - eye.y, -d.z - eye.z) > maxDist) return false;
    for (const [ox, oz] of DOOR_SAMPLES) if (!this.col.segmentBlocked(eye.x, eye.y, -eye.z, d.x + ox, d.y, d.z + oz, this.visualPassThrough)) return true;
    return false;
  }
  private outdoorInView(eye: THREE.Vector3, cam?: THREE.PerspectiveCamera, maxDist = Infinity, all = false, onlyDoor?: string) {
    if ((!cam && !all) || !this.exteriorDoors.length) return true;
    const fwd = cam ? cam.getWorldDirection(tmpFwd) : tmpFwd.set(0, 0, -1);
    const half = cam ? Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect) + THREE.MathUtils.degToRad(32) : Math.PI;
    for (const d of this.exteriorDoors) {
      if (onlyDoor && d.door !== onlyDoor) continue;
      if (d.door && !d.seeThrough && !this.doorShows(d.door)) continue; // '' = a glass wall (always see-through)
      tmpTo.set(d.x - eye.x, d.y - eye.y, -d.z - eye.z);
      const dist = tmpTo.length();
      if (dist > maxDist) continue;
      if (this.collectWindows) { // inside: every open doorway in line of sight contributes a window (no early exit)
        let seen = false;
        for (const [ox, oz] of DOOR_SAMPLES) if (!this.col.segmentBlocked(eye.x, eye.y, -eye.z, d.x + ox, d.y, d.z + oz, this.visualPassThrough)) { seen = true; break; }
        if (seen) {
          const px = d.x - eye.x, pz = d.z + eye.z, pd = Math.hypot(px, pz) || 1;
          this.windowsTmp.push({ x: eye.x, z: -eye.z, dx: px / pd, dz: pz / pd, cos: Math.cos(Math.min(Math.PI / 2, Math.atan2(d.r + 0.6, pd) + 0.12)) });
        }
      }
      if (all) continue; // window collection only (done above)
      const ang = Math.acos(THREE.MathUtils.clamp(tmpTo.dot(fwd) / dist, -1, 1)) - Math.asin(Math.min(1, d.r / dist));
      if (ang >= half) continue;
      // in the cone: is any part of the doorway in line of sight (walls and closed doors occlude)?
      for (const [ox, oz] of DOOR_SAMPLES) if (!this.col.segmentBlocked(eye.x, eye.y, -eye.z, d.x + ox, d.y, d.z + oz, this.visualPassThrough)) return true;
    }
    return false;
  }
  updateCulling(eye: THREE.Vector3, cam?: THREE.PerspectiveCamera) {
    if (this.rooms) {
      this.hereRoom = this.rooms.roomAt(eye.x, eye.y - 0.8, -eye.z);
      // outdoors, an open door shows only the first rooms behind it (windows are opaque panes)
      // Closed glass adds a visual path only if that particular aperture can be seen from outside.
      // Otherwise the global 'out' node would pull the service wing into views behind opaque manor walls.
      // Pass through arches/open doors for sightlines (three hops as for room rendering),
      // but do not use glazing itself to make unrelated rooms reachable.
      const reachable = this.hereRoom === 'out' ? new Set(['out'])
        : this.rooms.visible(this.hereRoom, this.doorShows, 3, () => false, () => false);
      const clearWindows = this.rooms.portals.filter(p => p.kind === 'window' && p.seeThrough && this.clearWindowInView(eye, cam, p, reachable));
      if (this.hereRoom === 'out') {
        // WINDOW-R02: seeing through a window reveals its room, not every adjacent
        // room reached through that room's arches/doors. Otherwise many simultaneous
        // exterior apertures bypass the woodland/mobile culling budget.
        // Keep the previous two-step traversal for genuinely open exterior doors.
        const behindDoors = this.rooms.visible('out', this.doorShows, 2,
          door => this.outdoorInView(eye, cam, 22, false, door), () => false);
        this.visibleRooms = behindDoors;
        for (const p of clearWindows) this.visibleRooms.add(p.a === 'out' ? p.b : p.a);
      } else {
        // ENT-R02-P2 / WINDOW-R02: a clear window reveals OUTSIDE, not a new
        // transitive path through the global 'out' hub into the conservatory,
        // other windows, and remote rooms. The normal arch/open-door traversal
        // still sees physically connected rooms. Window/door LOS controls 'out'.
        this.visibleRooms = this.rooms.visible(this.hereRoom, this.doorShows, 3,
          undefined, () => false);
        if (clearWindows.length) this.visibleRooms.add('out');
      }
      // the outdoors and the glass Copacabana Room (whose walls show the outdoors) count as one view: from inside the
      // house they are drawn only while an open doorway to them is in (a generous cone round) the view
      if (this.hereRoom !== 'out' && this.hereRoom !== 'cons' && (this.visibleRooms.has('out') || this.visibleRooms.has('cons')) && !this.outdoorInView(eye, cam, 26) && !clearWindows.length) {
        this.visibleRooms.delete('out'); this.visibleRooms.delete('cons');
      }
      // portal windows for the woodland (inside, outdoors visible, not in the glass room or next to it)
      let wins: typeof this.outdoorWindows = null;
      if (this.hereRoom !== 'out' && this.hereRoom !== 'cons' && this.visibleRooms.has('out') && !this.rooms.visible(this.hereRoom, this.doorShows, 1).has('cons')) {
        this.windowsTmp = []; this.collectWindows = true;
        this.outdoorInView(eye, undefined, 60, true);
        this.collectWindows = false;
        // Pass the actual glazing cone to woodland LOD instead of drawing all trees behind the manor.
        for (const portal of clearWindows) {
          const p = portal.aperture!;
          const dx = p.x - eye.x, dz = p.z + eye.z, d = Math.hypot(dx, dz) || 1;
          this.windowsTmp.push({ x: eye.x, z: -eye.z, dx: dx / d, dz: dz / d,
            cos: Math.cos(Math.min(Math.PI / 2, Math.atan2(p.width / 2 + 0.6, d) + 0.12)) });
        }
        wins = this.windowsTmp.length ? this.windowsTmp : null;
      }
      const key = wins ? wins.map((q) => `${q.dx.toFixed(2)},${q.dz.toFixed(2)},${q.cos.toFixed(2)}`).join('|') : '';
      if (key !== this.windowsKey) { this.windowsKey = key; this.outdoorWindows = wins; this.outdoorWindowsVersion++; }
      // from outside, interiors are drawn only through an open doorway within 22 m in (the cone round) the view
      this.interiorThroughDoor = this.hereRoom !== 'out' || this.outdoorInView(eye, cam, 22) || clearWindows.length > 0;
      let apertures: ReturnType<World['exteriorApertures']> | null = null;
      // PERF-R03-B: the outdoors seen only through glass (no exterior door in view): window-constrained regions are
      // then culled per mesh (windowConstrained)
      const glassOnly = this.hereRoom !== 'out' && this.hereRoom !== 'cons' && this.visibleRooms.has('out') && clearWindows.length > 0 && !this.outdoorInView(eye, cam, 26);
      // the same windows for per-instance culling (tree batches: World.glassShows); a new set re-runs their culling
      // the wedges use every clear window of a reachable room in the view cone (plus a turn allowance), without the
      // sampled line of sight that qualifies a window above (it can miss a sliver of glass seen between balusters or
      // past a jamb), and every open doorway in line of sight in any direction
      const glass = World.recover && glassOnly ? this.exteriorApertures(eye, cam, this.rooms.portals.filter((p) => p.kind === 'window' && p.seeThrough && this.clearWindowInView(eye, cam, p, reachable, false)), true) : null;
      const glassKey = glass ? glass.map((a) => `${a.x},${a.z},${a.y0}`).join('|') : '';
      this.glassApertures = glass;
      if (glassKey !== this.glassKey) { this.glassKey = glassKey; this.outdoorWindowsVersion++; }
      for (const r of this.regions) {
        let on = false;
        if (r.ext && !World.recover) on = this.visibleRooms.has('out') || this.hereRoom !== 'out'; // as part of the manor shell
        else if (r.ext) { // PERF-R03-A: exterior region (exteriorRegion)
          const boxes = r.ext;
          on = this.hereRoom === 'out' || this.hereRoom === 'cons' || (apertures ??= this.exteriorApertures(eye, cam, clearWindows)).some((a) => boxes.some((b) => this.apertureShows(eye, a, b)));
        } else for (const id of r.rooms) if (this.visibleRooms.has(id)) { on = true; break; }
        // PERF-R02 integration (WINDOW-R02): a doorway region seen through one of its own clear windows is drawn
        // whatever its doorways show (the doorway rule only removes rooms that are behind solid walls)
        if (on && World.recover && r.doors && !r.rooms.has(this.hereRoom) && !clearWindows.some((p) => r.rooms.has(p.a === 'out' ? p.b : p.a))) on = this.doorwayInView(eye, cam, r.doors, r.rooms);
        if (on && r.far < Infinity) on = r.sph.center.distanceTo(eye) - r.sph.radius < r.far;
        if (on && r.outFar < Infinity && this.hereRoom === 'out') on = this.interiorThroughDoor && r.sph.center.distanceTo(eye) - r.sph.radius < r.outFar;
        if (r.win) {
          // per mesh: through glass only, a mesh is drawn while one of the windows in view can show it; margins 1.0 m
          // across and 0.6 m up / down at the opening cover the eye's movement until the next culling update (0.12 s)
          r.on = on;
          for (let i = 0; i < r.meshes.length; i++) {
            const b = r.win[i], v = on && (!glass || !b || glass.some((a) => this.apertureShows(eye, a, b, 1.0, 0.6)));
            if (v !== r.meshOn![i]) { r.meshOn![i] = v; const m = r.meshes[i]; m.visible = v; m.userData.regionOff = !v; }
          }
        } else if (on !== r.on) { r.on = on; for (const m of r.meshes) { m.visible = on; m.userData.regionOff = !on; } }
        // VIS-02C: plants against an outer wall, seen from outside on the wall's other side: the wall hides them
        if (r.ext && r.on) for (const m of r.meshes) if (m.userData.wall) {
          const v = !(World.recover && this.hereRoom === 'out' && this.behindWall(eye, m.userData.wall as WallFace));
          m.visible = v; m.userData.regionOff = !v;
        }
        // an interior seen from outside (through a doorway) lies under its own roof: it casts no sun shadow worth a
        // second render of its furniture in the shadow pass; inside, its casters are restored
        const shade = this.hereRoom !== 'out' || r.rooms.has('out');
        if (shade !== (r.shade ?? true)) {
          r.shade = shade;
          for (const m of r.meshes) m.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.userData.cast0 ??= o.castShadow; o.castShadow = shade && o.userData.cast0; } });
        }
      }
    }
    this.updateDetail(eye);
    if (World.recover) this.updateClosed(eye, cam, () => (this.rooms ? this.exteriorApertures(eye, cam, this.rooms.portals.filter((p) => p.kind === 'window' && p.seeThrough && this.clearWindowInView(eye, cam, p, new Set([this.hereRoom]), false))) : []));
    for (const v of this.veg) {
      const d = Math.max(0, v.c.distanceTo(eye) - v.r);
      let on = !v.m.userData.regionOff && d < World.VEG_FAR;
      if (on && v.lod === 'small') on = d < World.VEG_SMALL;
      // crown LOD by the chunk's nearest point: chunks the player stands in keep the detailed crowns
      else if (on && v.lod === 'near') on = d < World.VEG_LOD;
      else if (on && v.lod === 'far') on = d >= World.VEG_LOD;
      v.m.visible = on;
    }
    for (const z of this.zones) {
      const on = z.near(eye.x, -eye.z);
      if (on !== z.on) { z.on = on; for (const m of z.meshes) m.visible = on; }
    }
    for (const c of this.cullables) {
      let on = (!c.zone || c.zone.on) && c.pos.distanceToSquared(eye) < c.dist2;
      if (on && c.rooms) on = c.rooms.some((r) => this.visibleRooms.has(r));
      if (on !== c.on) {
        c.on = on;
        for (const m of c.meshes) m.visible = on;
        if (on) this.culledRoots.delete(c.root); else this.culledRoots.add(c.root);
      }
    }
  }

  add(i: Interactable) {
    if (this.byId.has(i.id)) throw new Error(`Duplicate interactable id ${i.id}`);
    i.obj.userData.interactId = i.id;
    for (const h of i.hit) h.userData.interactId = i.id;
    this.items.push(i);
    this.byId.set(i.id, i);
  }

  onUpdate(fn: (dt: number, t: number) => void) {
    this.updaters.push(fn);
  }
  onSync(fn: () => void) {
    this.syncers.push(fn);
  }
  syncAll() {
    for (const s of this.syncers) s();
  }
  update(dt: number, t: number) {
    for (const u of this.updaters) u(dt, t);
  }
  material<T extends THREE.Material>(m: T): T {
    this.ownMaterials.push(m);
    return m;
  }
  texture<T extends THREE.Texture>(t: T): T {
    this.ownTextures.push(t);
    return t;
  }

  /** Free GPU resources of this scene. Shared kit materials/textures are kept for the next scene. */
  dispose() {
    const seen = new Set<THREE.BufferGeometry>();
    this.scene.traverse((o) => {
      const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
      if (g && !seen.has(g) && !g.userData.shared) g.dispose();
      if (g) seen.add(g);
      const b = o as THREE.BatchedMesh & THREE.InstancedMesh;
      if (b.isBatchedMesh || b.isInstancedMesh) b.dispose(); // their matrix / colour data textures are not reachable any other way
    });
    for (const m of this.ownMaterials) m.dispose();
    for (const t of this.ownTextures) t.dispose();
    this.scene.clear();
    this.updaters.length = 0;
    this.syncers.length = 0;
    this.visualPassThrough.clear(); this.ajar.clear();
  }
}

/** Legacy view data accepted by LightPool callers but no longer used for ranking (LIGHT-R04). */
export interface LightView { dir: THREE.Vector3; cosHalf: number; blocked: (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => boolean }

/**
 * A small, fixed pool of point lights (no shader recompiles). Logical lamp state and the emissive fixture never depend
 * on this: losing a pooled light only fades its illumination, the source stays visibly lit.
 *
 * LIGHT-R04: eligibility follows up to six open or optically transparent portals,
 * independent of camera culling. Selection is based on metric distance, source strength and
 * incumbent hysteresis ONLY. Gaze/dwell must never reassign a point-light slot: the player
 * can look around a stationary room without the walls brightening after two seconds.
 * Closed opaque doors still block reachability; moving far enough can transfer a slot
 * using the existing fade-out/fade-in. Fixtures stay emissive independently of the pool.
 * No extra shader light slots are created.

 */
export class LightPool {
  readonly lights: THREE.PointLight[] = [];
  private timer = 0;
  private want: (string | null)[] = [];
  private shown: (LampSource | null)[] = [];
  reducedMotion = false;
  here = 'out';
  constructor(scene: THREE.Scene, count: number) {
    for (let i = 0; i < count; i++) {
      const l = new THREE.PointLight(0xffc77a, 0, 8, 1.6);
      l.castShadow = false;
      scene.add(l);
      this.lights.push(l);
      this.want.push(null);
      this.shown.push(null);
    }
  }
  private roomCache = new Map<LampSource, string>();
  /** Global multiplier for fixture light (art-refresh lighting comparison; 1 = original behaviour). */
  gain = 1;
  // There is intentionally no gaze/dwell priority. Direction changes must not alter lighting.
  update(dt: number, t: number, lamps: LampSource[], eye: THREE.Vector3, rooms?: RoomGraph, isOpen: (door: string) => boolean = () => true, _view?: LightView, _visibleRooms?: ReadonlySet<string>) {
    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = 0.25;
      const roomOf = (l: LampSource) => {
        let r = this.roomCache.get(l);
        if (r === undefined) { r = l.room ?? (rooms ? rooms.roomAt(l.pos.x, l.pos.y, -l.pos.z) : 'out'); this.roomCache.set(l, r); }
        return r;
      };
      this.here = rooms ? rooms.roomAt(eye.x, eye.y - 0.8, -eye.z) : 'out';
      // Dynamic point-light assignment must NEVER be gated by camera culling:
      // camera cones, exterior-window LOS and room culling change discretely at
      // specific distances / door thresholds. They are valid for rendering geometry
      // but produce unmistakable illumination pops when applied to light candidates.
      //
      // Use only physical *open* portal connectivity over six steps, independent
      // of where the camera looks. The pool already ranks by metric distance,
      // so expanding this inexpensive graph does not add point lights or draw calls.
      // Keep the one-way outdoor/window relevance used for outdoor practicals.
      const rel = rooms ? rooms.relevant(this.here, isOpen) : null;
      // Closed clear-glass doors also conduct visible light; opaque closed doors
      // do not. Window apertures are kept out of graph reachability.
      const stableRooms = rooms ? rooms.visible(this.here, isOpen, 6, () => true, () => false) : null;
      const byId = new Map<string, LampSource>();
      const cands: LampCandidate[] = [];
      for (const l of lamps) {
        if (l.own || !l.on()) continue;
        const room = roomOf(l);
        if (stableRooms && !stableRooms.has(room) && !(rel && rel.has(room))) continue;
        const d = l.pos.distanceTo(eye);
        // A stationary viewpoint has a stationary lamp ranking, regardless of
        // whether the fixture is inside the camera cone or how long it is watched.
        const w = 0.2 * l.intensity;
        byId.set(l.id, l);
        cands.push({ id: l.id, room, d, w });
      }
      // Do not use a room-identity or gaze preference: these change discretely
      // at door thresholds and during camera rotation. Rank by physical distance
      // with held-source hysteresis instead.
      this.want = chooseLamps(cands, this.here, this.want, this.lights.length, 2.3, 0);
      this.lookup = byId;
    }
    for (let i = 0; i < this.lights.length; i++) {
      const l = this.lights[i];
      const target = this.want[i] ? this.lookup.get(this.want[i]!) ?? null : null;
      const cur = this.shown[i];
      if (cur !== target) {
        // fade the old source out before the light moves: no pop when a slot changes hands
        // A fixed 20 units/s fade was still visibly abrupt for weak sources
        // (and left distant lamps dark until the viewer crossed a boundary).
        // Ease every source over roughly a second regardless of its brightness.
        const fadeRate = Math.max(3.5, (cur?.intensity ?? 4) * this.gain * 0.95);
        l.intensity = Math.max(0, l.intensity - dt * fadeRate);
        if (l.intensity > 0.05 && cur) continue;
        this.shown[i] = target;
        if (target) { l.position.copy(target.pos); l.color.set(target.color); l.distance = target.distance; }
        l.intensity = 0;
        continue;
      }
      if (!cur || !cur.on()) { l.intensity = Math.max(0, l.intensity - dt * Math.max(3.5, (cur?.intensity ?? 4) * this.gain * 0.95)); continue; }
      const f = cur.flicker && !this.reducedMotion ? 1 - cur.flicker * (0.5 + 0.5 * Math.sin(t * 13.1 + i) * Math.sin(t * 7.3)) : 1;
      l.intensity += (cur.intensity * f * this.gain - l.intensity) * (1 - Math.exp(-dt * 2.0));
    }
  }
  private lookup = new Map<string, LampSource>();
  /** Lamp ids currently holding a real light (tests/debug). */
  assigned() { return this.shown.map((l) => l?.id ?? null); }
}

/**
 * Cheap painted "light pools" on floors under fixtures (one instanced mesh, additive). They follow the
 * lamp's logical state only, so a room keeps its warm read even when its pooled point light moves away.
 */
export class LightPatches {
  private items: { x: number; y: number; z: number; r: number; color: THREE.Color; on: () => boolean; soft: boolean; aspect: number; yaw: number }[] = [];
  private meshes: { m: THREE.InstancedMesh; items: LightPatches['items'] }[] = [];
  /** `soft` (art sample) uses a wide gaussian falloff instead of the plateau disc; `aspect` stretches it along `yaw`. */
  add(x: number, y: number, z: number, r: number, color: THREE.ColorRepresentation, on: () => boolean, strength = 0.55, o: { soft?: boolean; aspect?: number; yaw?: number } = {}) {
    this.items.push({ x, y, z, r, color: new THREE.Color(color).multiplyScalar(strength), on, soft: !!o.soft, aspect: o.aspect ?? 1, yaw: o.yaw ?? 0 });
  }
  /** The picture of one pool, 64 points wide. */
  private paint(x: CanvasRenderingContext2D, soft: boolean) {
    if (soft) {
      const img = x.createImageData(64, 64);
      for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) {
        const d = Math.hypot((i + 0.5) / 32 - 1, (j + 0.5) / 32 - 1);
        const a = d >= 1 ? 0 : Math.exp(-3.2 * d * d) * (1 - d * d); // gaussian, forced to 0 at the rim
        const k = (j * 64 + i) * 4;
        img.data[k] = img.data[k + 1] = img.data[k + 2] = Math.round(a * 255); img.data[k + 3] = 255;
      }
      x.putImageData(img, 0, 0);
    } else {
      const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    }
  }
  /** VIS-05F (tight.ts): hard and soft pools as one set with one picture: the hard one in red, the soft one in green, so that far away they do not mix. Blue: where the hard one has any paint; the old picture was black outside it, which dims it far away. */
  private together(w: World) {
    const items = [...this.items].sort((a, b) => Number(a.soft) - Number(b.soft)), [hard, soft] = [false, true].map((k) => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d')!; this.paint(x, k); return { cv, x, d: x.getImageData(0, 0, 64, 64) }; });
    for (let i = 0; i < hard.d.data.length; i += 4) { hard.d.data[i] = hard.d.data[i + 3]; hard.d.data[i + 1] = soft.d.data[i]; hard.d.data[i + 2] = hard.d.data[i] ? 255 : 0; hard.d.data[i + 3] = 255; } hard.x.putImageData(hard.d, 0, 0);
    const tex = w.texture(new THREE.CanvasTexture(hard.cv)), geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat = w.material(new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    geo.setAttribute('flwSoft', new THREE.InstancedBufferAttribute(Float32Array.from(items, (p) => (p.soft ? 1 : 0)), 1));
    mat.onBeforeCompile = (s) => { s.vertexShader = `attribute float flwSoft;\nvarying float vFlwSoft;\n${s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvFlwSoft = flwSoft;')}`; s.fragmentShader = `varying float vFlwSoft;\n${s.fragmentShader.replace('#include <map_fragment>', 'vec3 flwPool = texture2D(map, vMapUv).rgb; diffuseColor *= vFlwSoft > 0.5 ? vec4(vec3(flwPool.g), 1.0) : vec4(vec3(flwPool.b), flwPool.r);')}`; }; mat.customProgramCacheKey = () => 'pools';
    const m = new THREE.InstancedMesh(geo, mat, items.length), mtx = new THREE.Matrix4(), rot = new THREE.Matrix4();
    items.forEach((p, i) => { mtx.makeScale(p.r * 2 * p.aspect, 1, p.r * 2); if (p.yaw) mtx.premultiply(rot.makeRotationY(-p.yaw)); m.setMatrixAt(i, mtx.setPosition(p.x, p.y, -p.z)); m.setColorAt(i, p.color); });
    m.computeBoundingSphere(); m.renderOrder = 1; m.userData.noCull = m.userData.lightPatches = true; w.scene.add(m); this.meshes.push({ m, items }); w.onSync(() => this.sync());
  }
  build(w: World) {
    if (TIGHT.house && this.items.some((p) => p.soft) && this.items.some((p) => !p.soft)) { this.together(w); return; }
    for (const soft of [false, true]) {
      const items = this.items.filter((p) => p.soft === soft);
      if (!items.length) continue;
      const cv = document.createElement('canvas');
      cv.width = cv.height = 64;
      this.paint(cv.getContext('2d')!, soft);
      const tex = w.texture(new THREE.CanvasTexture(cv));
      const geo = new THREE.PlaneGeometry(1, 1);
      geo.rotateX(-Math.PI / 2);
      const mat = w.material(new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      const m = new THREE.InstancedMesh(geo, mat, items.length);
      const mtx = new THREE.Matrix4(), rot = new THREE.Matrix4();
      items.forEach((p, i) => {
        mtx.makeScale(p.r * 2 * p.aspect, 1, p.r * 2);
        if (p.yaw) mtx.premultiply(rot.makeRotationY(-p.yaw));
        m.setMatrixAt(i, mtx.setPosition(p.x, p.y, -p.z));
        m.setColorAt(i, p.color);
      });
      m.computeBoundingSphere();
      m.renderOrder = 1;
      m.userData.noCull = true;
      m.userData.lightPatches = true;
      w.scene.add(m);
      this.meshes.push({ m, items });
    }
    if (this.meshes.length) w.onSync(() => this.sync());
  }
  private black = new THREE.Color(0, 0, 0);
  sync() {
    for (const { m, items } of this.meshes) {
      items.forEach((p, i) => m.setColorAt(i, p.on() ? p.color : this.black));
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}

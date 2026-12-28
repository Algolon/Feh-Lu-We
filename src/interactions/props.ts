// Reusable interactive object factories: hinged doors, sliding drawers, pickups, lamps, inspectables.
// All visual state is derived from GameState inside onSync, so restoring a save just calls syncAll().
import * as THREE from 'three';
import { World, type GameApi } from './world';
import { CollisionWorld, type Box } from '../player/collision';
import { getKit, compound, box, hitbox, v3, type Batcher } from '../world/kit';
import { has } from '../core/state';
import { pickup as pickupRule, unlockWithKey } from '../puzzles/rules';
import { ITEMS } from '../content/items';
import { frontDoorLeaf } from '../world/exteriorDetail';
import { registerSweep } from '../world/openings';

const DIRS = { 'x+': [1, 0], 'x-': [-1, 0], 'z+': [0, 1], 'z-': [0, -1] } as const;
export type Dir = keyof typeof DIRS;

export interface DoorOpts {
  id: string;
  x: number; z: number; // hinge (plan)
  dir: Dir; // leaf direction from hinge when closed
  width: number; height: number; y0: number;
  swing: 1 | -1; // +1 = counter-clockwise seen from above
  color?: THREE.ColorRepresentation;
  style?: 'panel' | 'plank' | 'glass' | 'foyer-glass' | 'gate' | 'estate';
  key?: string; // key item that unlocks (lock id = lock.<id>, or lockId when doors share one lock)
  lockId?: string;
  unlock?: string; // OR a lock id set by a puzzle (no key)
  lockedMsg?: string;
  name?: string;
  thickness?: number;
  /**
   * Second leaf of a double door (DEV-02 Copacabana door): same size/style, its own hinge, direction and swing. Both
   * leaves share ONE saved state (state.open[id]) and one lock, move together and are both solid while closed.
   */
  pair?: { x: number; z: number; dir: Dir; swing: 1 | -1 };
  /** VIS-05B: another leaf (hinge at the origin, along +X, base at 0) for the same door; how far it opens when that is more than a right angle. */
  leaf?: (b: Batcher) => void;
  /** The own leaf is mostly glass: closed, it stops the player and the pointer but not what is drawn behind it. */
  clear?: boolean;
  open?: number;
}

export function makeDoor(w: World, g: GameApi, o: DoorOpts) {
  const k = getKit();
  const [dx, dz] = DIRS[o.dir];
  const base = Math.atan2(dz, dx);
  const pivot = new THREE.Group();
  pivot.position.copy(v3(o.x, o.y0, o.z));
  pivot.rotation.y = base;
  const th = o.thickness ?? 0.07;
  const col = o.color ?? '#7a4f2c';
  const buildLeaf = () => compound((b: Batcher) => {
    // local leaf frame: built at plan origin, spanning +X; local plan z ≡ thickness
    if (o.leaf) o.leaf(b);
    else if (o.style === 'estate') {
      frontDoorLeaf(b,k,o.width,o.height,th,col);
    } else if (o.style === 'foyer-glass') {
      // ENT-GLASS-R01: thin bronze-black double-door joinery, with inset rectangles and long pulls.
      // All detailing belongs to the moving leaves; no disconnected static bars remain when open.
      const metal = '#302b29';
      const rail = 0.055;
      box(b, k.M.paint, metal, o.width / 2, 0, 0, o.width - 2 * rail, rail, th);
      box(b, k.M.paint, metal, o.width / 2, o.height - rail, 0, o.width - 2 * rail, rail, th);
      box(b, k.M.paint, metal, rail / 2, 0, 0, rail, o.height, th + 0.004);
      box(b, k.M.paint, metal, o.width - rail / 2, 0, 0, rail, o.height, th + 0.004);
      // The pane remains physically present and transparent while closed.
      box(b, k.M.glass, '#f1dfc8', o.width / 2, rail, 0, o.width - 2 * rail, o.height - 2 * rail, 0.014);
      const insetW = o.width * 0.38, insetL = (o.width - insetW) / 2;
      const low = 0.38, high = o.height - 0.34, strip = 0.021;
      // Slim rectangular ornament on both faces, with end-to-end joints (no coplanar overlap).
      for (const side of [-1, 1]) {
        const face = side * (th / 2 + 0.004);
        box(b, k.M.paint, metal, insetL + strip / 2, low, face, strip, high - low, 0.018);
        box(b, k.M.paint, metal, insetL + insetW - strip / 2, low, face, strip, high - low, 0.018);
        box(b, k.M.paint, metal, insetL + insetW / 2, low, face, insetW - 2 * strip, strip, 0.018);
        box(b, k.M.paint, metal, insetL + insetW / 2, high - strip, face, insetW - 2 * strip, strip, 0.018);
        // Each handle sits near the meeting stile (on the second leaf this mirrors automatically).
        const handleX = o.width - 0.145;
        const gripZ = side * (th / 2 + 0.069);
        box(b, k.M.paint, metal, handleX, 0.97, gripZ, 0.035, 0.87, 0.029);
        for (const y of [1.07, 1.72]) {
          box(b, k.M.paint, metal, handleX, y, side * (th / 2 + 0.029), 0.045, 0.039, 0.07);
        }
      }
    } else if (o.style === 'glass') {
      // DEV-04A: rails run BETWEEN the stiles (they overlapped them, sharing end, top and bottom faces: z-fighting), and
      // the stiles are 4 mm thicker so the joint faces never share a plane
      box(b, k.M.paint, '#2f4a3c', o.width / 2, 0, 0, o.width - 0.2, 0.1, th);
      box(b, k.M.paint, '#2f4a3c', o.width / 2, o.height - 0.1, 0, o.width - 0.2, 0.1, th);
      box(b, k.M.paint, '#2f4a3c', 0.05, 0, 0, 0.1, o.height, th + 0.004);
      box(b, k.M.paint, '#2f4a3c', o.width - 0.05, 0, 0, 0.1, o.height, th + 0.004);
      box(b, k.M.glass, '#ffffff', o.width / 2, 0.1, 0, o.width - 0.2, o.height - 0.2, 0.02);
    } else if (o.style === 'gate') {
      for (let i = 0; i < 6; i++) box(b, k.M.paint, '#2b2b2b', 0.1 + (i * (o.width - 0.2)) / 5, 0, 0, 0.05, o.height, 0.05);
      box(b, k.M.paint, '#2b2b2b', o.width / 2, 0.2, 0, o.width, 0.08, 0.06);
      box(b, k.M.paint, '#2b2b2b', o.width / 2, o.height - 0.25, 0, o.width, 0.08, 0.06);
    } else {
      // DEV-02: one material per leaf (panels, iron bands and handles tinted on the wood material) — one draw call per
      // door instead of two; the estate shows many doors at once from the hall
      box(b, k.M.wood, col, o.width / 2, 0, 0, o.width - 0.02, o.height, th, { uv: 1.2 });
      if (o.style !== 'plank') {
        for (const yy of [0.25, o.height * 0.55]) {
          box(b, k.M.wood, new THREE.Color(col).multiplyScalar(0.8), o.width / 2, yy, 0, o.width * 0.7, o.height * 0.33, th + 0.03, { uv: 1.2 });
        }
      } else {
        box(b, k.M.wood, '#2b2b2b', o.width / 2, o.height * 0.2, 0, o.width * 0.9, 0.08, th + 0.03);
        box(b, k.M.wood, '#2b2b2b', o.width / 2, o.height * 0.75, 0, o.width * 0.9, 0.08, th + 0.03);
      }
      // Keep short hatch handles on the leaf; full-size doors retain their 1 m grip height.
      const handleY = Math.min(1.0, o.height * 0.55);
      // handles both sides
      box(b, k.M.wood, '#e8c040', o.width - 0.12, handleY, 0, 0.05, 0.05, th + 0.12);
      box(b, k.M.wood, '#e8c040', o.width - 0.18, handleY, 0, 0.14, 0.04, th + 0.14);
    }
  });
  const leaf = buildLeaf();
  // compound() builds in plan space: plan (x, z) → three (x, -z). Leaf spans +X locally, which is what we want.
  pivot.add(leaf);
  const hb = hitbox(leaf, o.width, o.height, Math.max(0.2, th + 0.1), o.width / 2, o.height / 2, 0);
  w.scene.add(pivot);
  // DEV-04A: rooms for culling are sampled round the CLOSED leaf (straddling the wall), not its current pose: a door
  // loaded open swung its sphere into one room, and once closed it vanished (and could not be targeted) from the other
  pivot.userData.cullCentre = v3(o.x + (dx * o.width) / 2, o.y0 + o.height / 2, o.z + (dz * o.width) / 2);

  const leafCollider = (hx: number, hz: number, ddx: number, ddz: number) => {
    // ENT-GLASS-R01: physical leaves overlap by 24 mm only in their closed collider.
    // The visible stiles still meet exactly at X90; a zero-width seam must never allow a centre ray/player through.
    const seamOverlap = o.style === 'foyer-glass' && o.pair ? 0.024 : 0;
    const sx = ddx ? o.width + seamOverlap : th + 0.08, sz = ddz ? o.width + seamOverlap : th + 0.08;
    return w.col.addBoxC(hx + (ddx * o.width) / 2, hz + (ddz * o.width) / 2, sx, sz, o.y0, o.y0 + o.height, { occludes: true, tag: o.id });
  };
  /** A leaf that turns further than a right angle also passes behind its own hinge. */
  const beyond = (b: Box, hx: number, hz: number, ddx: number, ddz: number) => {
    if (!o.open || o.open <= Math.PI / 2 + 0.1) return;
    const back = -Math.cos(o.open) * o.width + 0.05;
    b.minX = Math.min(b.minX, hx - ddx * back); b.maxX = Math.max(b.maxX, hx - ddx * back); b.minZ = Math.min(b.minZ, hz - ddz * back); b.maxZ = Math.max(b.maxZ, hz - ddz * back);
  };
  let cx = o.x + (dx * o.width) / 2, cz = o.z + (dz * o.width) / 2;
  const collider: Box = leafCollider(o.x, o.z, dx, dz);
  // optional second leaf (double door): its own pivot, hitbox and collider, driven by the same state
  const pair = o.pair ? (() => {
    const [pdx, pdz] = DIRS[o.pair.dir];
    const pv = new THREE.Group();
    pv.position.copy(v3(o.pair.x, o.y0, o.pair.z));
    const pbase = Math.atan2(pdz, pdx);
    pv.rotation.y = pbase;
    const pl = buildLeaf();
    pv.add(pl);
    const phb = hitbox(pl, o.width, o.height, Math.max(0.2, th + 0.1), o.width / 2, o.height / 2, 0);
    w.scene.add(pv);
    pv.userData.cullCentre = v3(o.pair.x + (pdx * o.width) / 2, o.y0 + o.height / 2, o.pair.z + (pdz * o.width) / 2);
    const pcol = leafCollider(o.pair.x, o.pair.z, pdx, pdz);
    const [pnx, pnz] = [-pdz * o.pair.swing, pdx * o.pair.swing];
    const sweep: Box = {
      kind: 'box', enabled: true, occludes: false, solid: false,
      minX: Math.min(o.pair.x, o.pair.x + pdx * o.width, o.pair.x + pnx * o.width) - 0.05, maxX: Math.max(o.pair.x, o.pair.x + pdx * o.width, o.pair.x + pnx * o.width) + 0.05,
      minZ: Math.min(o.pair.z, o.pair.z + pdz * o.width, o.pair.z + pnz * o.width) - 0.05, maxZ: Math.max(o.pair.z, o.pair.z + pdz * o.width, o.pair.z + pnz * o.width) + 0.05,
      minY: o.y0, maxY: o.y0 + o.height,
    };
    beyond(sweep, o.pair.x, o.pair.z, pdx, pdz);
    return { pv, pbase, phb, pcol, sweep, k: o.pair.swing / o.swing };
  })() : null;
  if (pair) { cx = (cx + o.pair!.x + (DIRS[o.pair!.dir][0] * o.width) / 2) / 2; cz = (cz + o.pair!.z + (DIRS[o.pair!.dir][1] * o.width) / 2) / 2; }
  if (o.style === 'glass' || o.style === 'foyer-glass') {
    w.visualPassThrough.add(collider);
    if (pair) w.visualPassThrough.add(pair.pcol);
  }
  if (o.clear) w.visualPassThrough.add(collider);
  const lockId = o.key ? o.lockId ?? `lock.${o.id}` : o.unlock;
  let angle = 0, target = 0, first = true;
  const isLocked = () => !!lockId && !g.state.unlocked.includes(lockId);
  const isOpen = () => g.state.open[o.id] === true;

  const setOpen = (open: boolean) => {
    if (!open && playerInLeafPath()) {
      g.toast('Je staat waar de deur dichtzwaait. Doe een stapje opzij.');
      return;
    }
    g.state.open[o.id] = open;
    g.sfx('door');
    g.changed();
  };

  const tryUnlock = (item: string | null) => {
    if (!o.key) {
      g.act({ ok: false, msg: o.lockedMsg ?? 'Deze deur zit op slot.', sfx: 'locked' }, { save: false });
      return;
    }
    const r = unlockWithKey(g.state, lockId!, o.key, item);
    g.act(r);
    if (r.ok) setOpen(true);
  };

  w.add({
    id: o.id,
    obj: pivot,
    hit: pair ? [hb, pair.phb] : [hb],
    focus: v3(cx, o.y0 + 1.2, cz),
    reach: 2.6,
    ignore: new Set(pair ? [collider, pair.pcol] : [collider]),
    acceptsItems: !!o.key,
    label: () => {
      if (isLocked()) return o.key && has(g.state, o.key) ? 'Ontgrendelen' : 'Op slot';
      return isOpen() ? 'Sluiten' : 'Openen';
    },
    run: () => (isLocked() ? tryUnlock(null) : setOpen(!isOpen())),
    // A held item only matters while the door is locked; once unlocked the door simply opens/closes.
    itemLabel: (item) => (isLocked() ? (item === o.key ? 'Ontgrendelen' : `Gebruik: ${ITEMS[item]?.name ?? item}`) : null),
    useItem: (item) => (isLocked() ? tryUnlock(item) : setOpen(!isOpen())),
  });

  // Visual angle and collision are both derived from the persisted open state. The closed-leaf collider
  // stays solid while the leaf is mostly closed (< ~25°), so collision agrees with what the player sees.
  const OPEN = o.swing * (o.open ?? 1.6), SOLID_BELOW = 0.45;
  // Sweep area of the leaf: the square spanned by the closed leaf and the open leaf (swing side).
  const playerInLeafPath = () => {
    const p = g.playerXZ();
    if (!(p.y < o.y0 + o.height && p.y + 1.7 > o.y0)) return false;
    return CollisionWorld.circleHitsBox(p.x, p.z, g.playerRadius + 0.05, sweepBox) || (!!pair && CollisionWorld.circleHitsBox(p.x, p.z, g.playerRadius + 0.05, pair.sweep));
  };
  const [nx, nz] = [-dz * o.swing, dx * o.swing]; // plan normal on the swing side
  const sweepBox: Box = {
    kind: 'box', enabled: true, occludes: false, solid: false,
    minX: Math.min(o.x, o.x + dx * o.width, o.x + nx * o.width) - 0.05, maxX: Math.max(o.x, o.x + dx * o.width, o.x + nx * o.width) + 0.05,
    minZ: Math.min(o.z, o.z + dz * o.width, o.z + nz * o.width) - 0.05, maxZ: Math.max(o.z, o.z + dz * o.width, o.z + nz * o.width) + 0.05,
    minY: o.y0, maxY: o.y0 + o.height,
  };
  beyond(sweepBox, o.x, o.z, dx, dz);
  // DEV-04A wall-art contract: nothing hangs where a leaf sweeps (both leaves of a double door)
  for (const sw of pair ? [sweepBox, pair.sweep] : [sweepBox]) registerSweep({ id: o.id, x0: sw.minX, x1: sw.maxX, z0: sw.minZ, z1: sw.maxZ, y0: o.y0, y1: o.y0 + o.height });
  const applyCollision = () => { collider.enabled = Math.abs(angle) < SOLID_BELOW; if (pair) pair.pcol.enabled = collider.enabled; };
  // VIS-02C: a leaf on its way hides nothing (World.ajar), though its closed-leaf collider still stands
  const glass = o.style === 'glass' || o.style === 'foyer-glass' || !!o.clear, leaves = pair ? [collider, pair.pcol] : [collider];
  const markAjar = () => {
    if (angle !== target) { w.ajar.add(o.id); for (const c of leaves) w.visualPassThrough.add(c); }
    else if (w.ajar.delete(o.id) && !glass) for (const c of leaves) w.visualPassThrough.delete(c);
  };
  const pose = () => { pivot.rotation.y = base + angle; if (pair) pair.pv.rotation.y = pair.pbase + angle * pair.k; };
  w.onSync(() => {
    target = isOpen() ? OPEN : 0;
    if (first) {
      angle = target;
      pose(); // restored doors start at their real angle
      first = false;
    }
    applyCollision(); markAjar();
  });
  w.onUpdate((dt) => {
    if (angle !== target) {
      // a closing leaf waits instead of sweeping through the player
      if (target === 0 && playerInLeafPath()) return;
      const step = dt * 2.6;
      angle = Math.abs(target - angle) < step ? target : angle + Math.sign(target - angle) * step;
      pose();
      applyCollision(); markAjar();
    }
  });
  pivot.rotation.y = base;
  return { pivot, collider, angle: () => angle, pairCollider: pair?.pcol ?? null };
}

export interface DrawerOpts {
  id: string;
  x: number; y: number; z: number; // plan centre of the CLOSED drawer box
  yaw: number; // drawer front faces this plan heading
  w: number; h: number; d: number;
  travel?: number;
  color?: THREE.ColorRepresentation;
  unlock?: string; // lock id that must be in state.unlocked
  onLocked?: () => void; // e.g. open the code panel
  lockedLabel?: string;
}

export function makeDrawer(w: World, g: GameApi, o: DrawerOpts) {
  const k = getKit();
  const outer = new THREE.Group();
  outer.position.copy(v3(o.x, o.y, o.z));
  outer.rotation.y = -o.yaw;
  const slider = new THREE.Group();
  outer.add(slider);
  const col = o.color ?? '#8a5a33';
  const model = compound((b) => {
    // local: front faces three -Z == plan +z
    box(b, k.M.wood, col, 0, -o.h / 2, o.d / 2 - 0.02, o.w - 0.02, o.h - 0.02, 0.04, { uv: 1 }); // front
    box(b, k.M.paint, '#6b4426', 0, -o.h / 2 + 0.01, 0, o.w - 0.1, 0.02, o.d - 0.04); // bottom
    box(b, k.M.paint, '#6b4426', -o.w / 2 + 0.06, -o.h / 2, 0, 0.02, o.h * 0.7, o.d - 0.04);
    box(b, k.M.paint, '#6b4426', o.w / 2 - 0.06, -o.h / 2, 0, 0.02, o.h * 0.7, o.d - 0.04);
    box(b, k.M.paint, '#6b4426', 0, -o.h / 2, -o.d / 2 + 0.03, o.w - 0.1, o.h * 0.7, 0.02);
    box(b, k.M.paint, '#d4b25a', 0, -0.03, o.d / 2 + 0.02, 0.12, 0.05, 0.04); // knob
  }, false);
  slider.add(model);
  // a thin front plate: once open, the things lying inside stay pickable from above
  const hb = hitbox(slider, o.w, o.h + 0.04, 0.1, 0, 0, -o.d / 2);
  w.scene.add(outer);
  const travel = o.travel ?? o.d * 0.75;
  let pos = 0, first = true;
  const isOpen = () => g.state.open[o.id] === true;
  const locked = () => !!o.unlock && !g.state.unlocked.includes(o.unlock);
  w.add({
    id: o.id,
    obj: outer,
    hit: [hb],
    focus: v3(o.x, o.y, o.z),
    reach: 2.4,
    label: () => (locked() ? o.lockedLabel ?? 'Op slot' : isOpen() ? 'Dichtschuiven' : 'Openen'),
    run: () => {
      if (locked()) {
        if (o.onLocked) o.onLocked();
        else g.act({ ok: false, msg: 'De lade zit op slot.', sfx: 'locked' }, { save: false });
        return;
      }
      g.state.open[o.id] = !isOpen();
      g.sfx('drawer');
      g.changed();
    },
  });
  w.onSync(() => {
    if (first) {
      pos = isOpen() ? travel : 0;
      slider.position.z = -pos;
      first = false;
    }
  });
  w.onUpdate((dt) => {
    const t = isOpen() ? travel : 0;
    if (pos !== t) {
      const s = dt * 1.4;
      pos = Math.abs(t - pos) < s ? t : pos + Math.sign(t - pos) * s;
      slider.position.z = -pos;
    }
  });
  return { outer, slider, isOpen };
}

export interface PickupOpts {
  id: string;
  item: string;
  obj: THREE.Object3D; // already placed/parented
  hit?: [number, number, number]; // hitbox size (three local), default 0.35 cube
  hitOffset?: [number, number, number];
  available?: () => boolean; // e.g. drawer open
  label?: string;
  after?: () => void;
}

export function makePickup(w: World, g: GameApi, o: PickupOpts) {
  const s = o.hit ?? [0.35, 0.3, 0.35];
  const off = o.hitOffset ?? [0, s[1] / 2, 0];
  const hb = hitbox(o.obj, s[0], s[1], s[2], off[0], off[1], off[2]);
  const focus = new THREE.Vector3();
  o.obj.updateWorldMatrix(true, false);
  o.obj.getWorldPosition(focus);
  w.add({
    id: o.id,
    obj: o.obj,
    hit: [hb],
    focus,
    reach: 2.5,
    label: () => (g.state.taken.includes(o.id) || (o.available && !o.available()) ? null : o.label ?? `Pakken: ${ITEMS[o.item]?.name ?? o.item}`),
    run: () => {
      if (g.state.taken.includes(o.id)) return;
      g.act(pickupRule(g.state, o.id, o.item));
      o.after?.();
    },
  });
  w.onSync(() => {
    o.obj.visible = !g.state.taken.includes(o.id);
  });
}

export interface LampOpts {
  id: string;
  obj: THREE.Object3D;
  glow: THREE.MeshBasicMaterial[]; // materials to brighten when on
  light: THREE.Vector3; // three.js position of the light source
  color?: THREE.ColorRepresentation;
  intensity?: number;
  distance?: number;
  defaultOn?: boolean;
  hit?: [number, number, number];
  hitOffset?: [number, number, number];
  name?: string;
  toggle?: boolean; // false → not player-operated (driven by puzzles)
  flicker?: number;
  onColor?: THREE.ColorRepresentation;
  flames?: THREE.Object3D; // candle/fire visual shown while on (independent of the light pool)
  patch?: { y: number; r: number; strength?: number; soft?: boolean }; // painted floor glow under the fixture while on
}

export function makeLamp(w: World, g: GameApi, o: LampOpts) {
  const isOn = () => g.state.lit[o.id] ?? o.defaultOn ?? false;
  o.obj.userData.cullDist = 30; // lit lamps read from further away than plain props
  const onC = new THREE.Color(o.onColor ?? '#ffd27a');
  const offC = new THREE.Color('#5a5046');
  w.lamps.push({ id: o.id, pos: o.light, color: o.color ?? 0xffc77a, intensity: o.intensity ?? 6, distance: o.distance ?? 9, on: isOn, flicker: o.flicker });
  w.onSync(() => {
    for (const m of o.glow) m.color.copy(isOn() ? onC : offC);
    if (o.flames) o.flames.visible = isOn();
  });
  if (o.patch) w.patches.add(o.light.x, o.patch.y, -o.light.z, o.patch.r, o.color ?? '#ffc77a', isOn, o.patch.strength ?? 0.45, { soft: o.patch.soft });
  if (o.toggle === false) return { isOn };
  const s = o.hit ?? [0.5, 0.6, 0.5];
  const off = o.hitOffset ?? [0, s[1] / 2, 0];
  const hb = hitbox(o.obj, s[0], s[1], s[2], off[0], off[1], off[2]);
  w.add({
    id: o.id,
    obj: o.obj,
    hit: [hb],
    focus: o.light.clone(),
    reach: 2.6,
    label: () => (isOn() ? `Uitdoen${o.name ? ': ' + o.name : ''}` : `Aandoen${o.name ? ': ' + o.name : ''}`),
    run: () => {
      g.state.lit[o.id] = !isOn();
      g.sfx('switch');
      g.changed();
    },
  });
  return { isOn };
}

/** Glow material owned by a world (for lamps that change colour). */
export function glowMat(w: World, color: THREE.ColorRepresentation = '#ffd27a') {
  return w.material(new THREE.MeshBasicMaterial({ color }));
}

export interface InspectOpts {
  id: string;
  obj: THREE.Object3D;
  clue?: string;
  hit: [number, number, number];
  hitOffset?: [number, number, number];
  label?: string;
  reach?: number;
  onInspect?: () => boolean | void; // return false → skip default clue overlay
}

export function makeInspect(w: World, g: GameApi, o: InspectOpts) {
  const off = o.hitOffset ?? [0, o.hit[1] / 2, 0];
  const hb = hitbox(o.obj, o.hit[0], o.hit[1], o.hit[2], off[0], off[1], off[2]);
  const focus = new THREE.Vector3();
  o.obj.updateWorldMatrix(true, false);
  hb.updateWorldMatrix(true, false);
  hb.getWorldPosition(focus);
  w.add({
    id: o.id,
    obj: o.obj,
    hit: [hb],
    focus,
    reach: o.reach ?? 2.6,
    label: () => o.label ?? 'Bekijken',
    run: () => {
      const r = o.onInspect?.();
      if (r === false || !o.clue) return;
      g.inspect(o.clue);
    },
  });
}

/** Generic interactable from a placed object. */
export function makeAction(w: World, o: { id: string; obj: THREE.Object3D; hit: [number, number, number]; hitOffset?: [number, number, number]; reach?: number; label: () => string | null; run: () => void; useItem?: (item: string) => void; itemLabel?: (item: string) => string | null }) {
  const off = o.hitOffset ?? [0, o.hit[1] / 2, 0];
  const hb = hitbox(o.obj, o.hit[0], o.hit[1], o.hit[2], off[0], off[1], off[2]);
  const focus = new THREE.Vector3();
  o.obj.updateWorldMatrix(true, false);
  hb.updateWorldMatrix(true, false);
  hb.getWorldPosition(focus);
  w.add({ id: o.id, obj: o.obj, hit: [hb], focus, reach: o.reach ?? 2.6, label: o.label, run: o.run, acceptsItems: !!o.useItem, useItem: o.useItem, itemLabel: o.itemLabel });
}

/** Place an object at plan coords facing plan yaw. */
export function place(obj: THREE.Object3D, x: number, y: number, z: number, yaw = 0) {
  obj.position.copy(v3(x, y, z));
  obj.rotation.y = -yaw;
  return obj;
}

/** Standard resolver for "light it with matches" targets: matches light it; once lit, held items are ignored. */
export function lightableItemLabel(isLit: () => boolean) {
  return (item: string) => (isLit() ? null : item === 'matches' ? 'Aansteken' : `Gebruik: ${ITEMS[item]?.name ?? item}`);
}

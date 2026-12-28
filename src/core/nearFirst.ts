import * as THREE from 'three';

/**
 * VIS-05G: draw opaque parts from near to far, and the sky after them. three.js sorts by material first, so a wall behind a sofa behind a table is often
 * worked out three times over; the last one drawn is the only one you see. Same parts, same number of draw calls, same picture: what is hidden is just never
 * shaded. Off by default. Only the order depends on this, so a box that is a little out of date does no harm.
 */
interface Seen { box: THREE.Box3; size: number; frame: number; far: number }

export class NearFirst {
  private seen = new WeakMap<THREE.Object3D, Seen>();
  private eye = new THREE.Vector3();
  private box = new THREE.Box3();
  private frame = -1;

  constructor(private renderer: THREE.WebGLRenderer, private camera: () => THREE.Camera) {}

  set(on: boolean) { this.renderer.setOpaqueSort(on ? this.sort : (null as never)); }

  private sort = (a: Item, b: Item) => {
    const s = +isSky(a) - +isSky(b);
    return s || a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || this.far(a.object) - this.far(b.object) || a.id - b.id;
  };

  /** Distance to the part's box. A room's shell surrounds you and would be nearest of all: size counts a little, so what stands in the room goes first. */
  private far(o: THREE.Object3D): number {
    const f = this.renderer.info.render.frame;
    if (f !== this.frame) { this.frame = f; this.eye.setFromMatrixPosition(this.camera().matrixWorld); }
    let e = this.seen.get(o);
    if (!e) this.seen.set(o, e = { box: boxOf(o), size: 0, frame: -1, far: 0 });
    if (e.frame !== f) { e.frame = f; const b = this.box.copy(e.box).applyMatrix4(o.matrixWorld); e.far = b.isEmpty() ? Infinity : b.distanceToPoint(this.eye) + 0.15 * b.min.distanceTo(b.max); }
    return e.far;
  }
}

export interface Item { id: number; object: THREE.Object3D; material: THREE.Material; groupOrder: number; renderOrder: number }
/** The dome is drawn at the far plane and writes no depth: last, it only fills what is still empty. */
const isSky = (i: Item) => i.renderOrder === -10 && !i.material.depthWrite && i.material.depthTest;

/** The part's own box, without leaving anything behind on it: a box on a geometry changes what a click can hit. */
export function boxOf(o: THREE.Object3D): THREE.Box3 {
  const many = o as THREE.InstancedMesh & THREE.BatchedMesh, holds = (many.isInstancedMesh || many.isBatchedMesh ? many : (o as THREE.Mesh).geometry) as { boundingBox: THREE.Box3 | null; computeBoundingBox(): void } | undefined;
  if (!holds) return new THREE.Box3();
  if (holds.boundingBox) return holds.boundingBox.clone();
  holds.computeBoundingBox(); const b = holds.boundingBox!.clone(); holds.boundingBox = null; return b;
}

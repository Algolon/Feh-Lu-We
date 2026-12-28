import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buried } from '../src/world/tight';
const box = (a: number[], b: number[]) => new THREE.Box3(new THREE.Vector3(...a), new THREE.Vector3(...b));
// What is left out for somebody in the garden. The pond once was: it lies 30 cm down.
describe('what lies below the ground', () => {
  it('takes cellars and tunnels', () => { expect(buried(box([76, -3.4, -109.6], [107.6, -3.2, -90]))).toBe(true); expect(buried(box([55, -0.9, -98.1], [76.8, -0.3, -26]))).toBe(true); });
  it('keeps the pond, the steps of the swimming pool and the well', () => { expect(buried(box([31.4, -0.4, -158.6], [76.6, -0.3, -133.4]))).toBe(false); expect(buried(box([122.1, -1.9, -108.8], [123.9, -1.8, -107.2]))).toBe(false); expect(buried(box([143.3, -1.7, -39.7], [144.7, -1.7, -38.3]))).toBe(false); });
  it('keeps what stands on the ground', () => expect(buried(box([10, -1, 10], [12, 0.4, 12]))).toBe(false));
});

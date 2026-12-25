// Baked light-field regions (plan metres). Keep `box` in sync with LIGHTFIELDS in src/world/lightField.ts (unit-tested).
// near: occluders are collected this far round the box (low sun throws tree shadows ~35 m).
export const REGIONS = {
  manor: { x0: 65.75, y0: -0.3, z0: 57.75, nx: 208, ny: 33, nz: 220, dx: 0.25, dy: 0.3, dz: 0.25, near: [48, 10, 45, 6], pose: { x: 90, y: 0, z: 66 } },
};
export const SUN_AZ = 245, SUN_EL = [47, 24]; // lightingPhases.ts: daylight, golden afternoon (azimuth is fixed in env.ts)

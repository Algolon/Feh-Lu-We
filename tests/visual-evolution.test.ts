import { describe, expect, it } from 'vitest';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { LIGHTFIELDS, decodeField, fieldGlsl, fieldAuthority, FOYER, type FieldId } from '../src/world/lightField';
import { HALL_DADO, HALL_BEAMS, STAIR, nosing } from '../src/world/hallJoinery';
import { CEIL, ENTRANCE_R02, GF, UF } from '../src/world/layout';
import { VE } from '../src/core/artflags';
// @ts-expect-error plain JS module of the offline bake
import { REGIONS, SUN_AZ, SUN_EL } from '../scripts/lightfield/regions.mjs';

const load = (id: FieldId) => new Uint8Array(gunzipSync(readFileSync(`src/assets/lightfield/${id}.bin`)));
/** Channel c (0 occlusion, 1 daylight, 2 sun 47°, 3 sun 24°) at a plan position, 0..1. */
const at = (d: Uint8Array, id: FieldId, c: number, x: number, y: number, z: number) => {
  const b = LIGHTFIELDS[id], i = Math.floor((x - b.x0) / b.dx), j = Math.floor((y - b.y0) / b.dy), k = Math.floor((z - b.z0) / b.dz);
  return d[((j * b.nz + k) * b.nx + i) * 4 + c] / 255;
};

describe('FLW-VISUAL-EVOLUTION-01 light field', () => {
  it('shader box = baked box, for every region', () => {
    for (const id of Object.keys(LIGHTFIELDS) as FieldId[]) for (const [k, v] of Object.entries(LIGHTFIELDS[id])) expect(REGIONS[id][k], `${id}.${k}`).toBe(v);
  });
  it('is baked for the sun the game has (env.ts), at the elevations the shader blends', () => {
    const env = readFileSync('src/world/env.ts', 'utf8');
    expect(env).toContain(String(SUN_AZ)); expect(SUN_EL).toEqual([47, 24]);
  });
  it('manor data: open court, sheltered cupboard-dark corners, daylight falling off from the windows', () => {
    const d = decodeField(load('manor'), LIGHTFIELDS.manor);
    expect(at(d, 'manor', 1, 80, 1.5, 66)).toBeGreaterThan(0.9); // forecourt: sky
    expect(at(d, 'manor', 2, 80, 1.5, 66)).toBeGreaterThan(0.9); // … and sun
    expect(at(d, 'manor', 2, 90, 1.5, 90)).toBeLessThan(0.05); // no sun through the roof into the hall
    const wall = [101.5, 103.5, 105].map((z) => at(d, 'manor', 1, 73, 1.5, z)), core = at(d, 'manor', 1, 83.5, 1.5, 103);
    expect(Math.max(...wall)).toBeGreaterThan(core); // library: brighter at the west windows than at the inner wall
    expect(at(d, 'manor', 0, 85.2, 0.3, 97.8)).toBeLessThan(at(d, 'manor', 0, 89, 1.5, 91)); // corner vs room
  });
  it('rejects a file of the wrong size instead of showing noise', () => {
    expect(() => decodeField(new Uint8Array(12), LIGHTFIELDS.manor)).toThrow(/expected/);
  });
  it('is an identity until it is loaded, and its lookup never depends on the camera', () => {
    expect(fieldAuthority(90, 1.6, 90)).toBe(0);
    const glsl = fieldGlsl(LIGHTFIELDS.manor);
    expect(glsl).toContain('if (w <= 0.0) return vec3(1.0);');
    expect(glsl).not.toMatch(/cameraPosition|viewMatrix|flwFocus/);
  });
  it('gates the foyer daylight inside the vestibule only', () => {
    expect(FOYER.z1).toBeGreaterThanOrEqual(84); expect(FOYER.z0).toBeGreaterThan(ENTRANCE_R02.faceZ); expect(FOYER.y1).toBeLessThan(CEIL);
  });
});

describe('FLW-VISUAL-EVOLUTION-01 hall joinery', () => {
  it('keeps every opening clear of the dado', () => {
    const open: ['x' | 'z', number, number, number][] = [['x', 77.042, 89.15, 90.85], ['z', 85.08, 87, 90], ['x', 84.08, 88.8, 91.2], ['x', 83.92, 88.8, 91.2], ['x', 97.92, 86.4, 90.6], ['z', 94.92, 84.25, 86.15], ['z', 94.92, 95.725, 97.375]];
    for (const [axis, f, a, b] of open) for (const r of HALL_DADO) if (r.axis === axis && Math.abs(r.f - f) < 0.01) expect(r.a1 <= a || r.a0 >= b, `${axis}${f} ${r.a0}-${r.a1}`).toBe(true);
  });
  it('follows the stair and hangs the chandelier from a beam', () => {
    expect(nosing(STAIR.z0)).toBeCloseTo(GF); expect(nosing(STAIR.z1)).toBeCloseTo(UF);
    expect(HALL_BEAMS).toContain(90);
  });
  it('is on by default and can be switched off as a whole (?ve=0)', () => {
    expect(VE).toMatchObject({ field: true, relief: true, joinery: true });
    expect(readFileSync('src/world/lightField.ts', 'utf8')).toContain('if (!VE.field) return;');
    expect(THREE.ShaderChunk.normal_fragment_maps).toBeTypeOf('string');
  });
});

// VIS-02H: the fire itself. Three sheets of flame one behind the other, drawn in flat tongues like a woodcut in colour, and a
// bed of embers that breathes. One mesh each, no particles, no light of its own (the room's fire lamp does that work).
// Reduced motion stops the shared clock: a still, fully lit fire.
import * as THREE from 'three';
import { FIRE_UNIFORMS } from '../world/fire';
import type { World } from '../interactions/world';
import { rng } from './veluwe';

const NOISE = 'float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}';
/** Sheets facing −z; origin = middle of the grate, w × h of the tallest sheet. */
export function flames(w: World, width: number, height: number, sheets: [z: number, w: number, h: number, seed: number][]): THREE.Mesh {
  const pos: number[] = [], uv: number[] = [], sd: number[] = [], ix: number[] = []; // each sheet bends round the logs a little
  for (const [z, kw, kh, seed] of sheets) { const b = pos.length / 3, n = 6; for (let i = 0; i <= n; i++) for (const v of [0, 1]) { const u = i / n * 2 - 1; pos.push(u * width * kw / 2, v * height * kh, z + 0.07 * u * u); uv.push(u, v); sd.push(seed); } for (let i = 0; i < n; i++) { const a = b + i * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aSeed', new THREE.Float32BufferAttribute(sd, 1)); g.setIndex(ix);
  const m = w.material(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: FIRE_UNIFORMS,
    vertexShader: 'attribute float aSeed; varying vec2 vU; varying float vS; void main(){ vU=uv; vS=aSeed; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec2 vU; varying float vS; uniform float uTime; uniform float uMotion; ${NOISE}
void main(){
  float t = uTime * uMotion * 0.9 + vS * 7.0, y = vU.y, x = vU.x;
  x += (vn(vec2(x * 2.2 + vS, y * 2.6 - t * 1.5)) - 0.5) * 0.62 * y + (vn(vec2(x * 6.0, y * 6.0 - t * 2.6)) - 0.5) * 0.16 * y;
  float f = -1.0;
  for (int i = 0; i < 6; i++) { // tongues: wide foot, drawn-out tip, each with its own breath
    float k = float(i), c = -0.72 + k * 0.29 + 0.1 * sin(k * 5.1 + vS * 3.0), hi = (1.0 - 0.75 * c * c) * (0.62 + 0.38 * vn(vec2(k * 3.7 + vS * 5.0, t * 0.55))), q = y / hi, wd = 0.25 * sqrt(clamp(1.0 - q, 0.0, 1.0)) * (0.55 + 0.45 * smoothstep(-0.05, 0.3, q));
    f = max(f, (wd - abs(x - c)) / 0.25);
  }
  if (f <= 0.0) discard;
  float heat = f + 0.35 * (1.0 - y) - 0.2; // flat steps with a soft seam: read as drawn, not as a gradient
  vec3 col = mix(vec3(0.62, 0.075, 0.012), vec3(0.95, 0.25, 0.03), smoothstep(0.16, 0.26, heat));
  col = mix(col, vec3(1.0, 0.44, 0.06), smoothstep(0.42, 0.52, heat)); col = mix(col, vec3(1.0, 0.7, 0.24), smoothstep(0.82, 0.94, heat));
  gl_FragColor = vec4(col * 0.95, (0.55 + 0.4 * smoothstep(0.15, 0.5, heat)) * smoothstep(0.0, 0.06, f) * smoothstep(0.0, 0.05, y));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
  const me = new THREE.Mesh(g, m); me.renderOrder = 4; me.castShadow = false; return me;
}
/** Lumps of glowing charcoal in the ash, the cracks in the logs, and the light they throw on the bricks behind. */
export function glow(w: World, cracks: THREE.BufferGeometry[], back: THREE.BufferGeometry): THREE.Mesh {
  const pos: number[] = [], col: number[] = [], add = (g: THREE.BufferGeometry, own?: [number, number, number]) => { const t = g.index ? g.toNonIndexed() : g, P = t.attributes.position, C = t.attributes.color; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); if (own) col.push(...own); else col.push(C.getX(i), C.getY(i), C.getZ(i)); } };
  const r = rng(19); for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = Math.sqrt(r()), s = 0.011 + 0.017 * r(), g = new THREE.IcosahedronGeometry(1, 0).scale(s * 1.3, s * 0.75, s).rotateY(r() * 6), k = (1 - d * 0.75) * (0.55 + 0.6 * r()); g.translate(Math.cos(a) * d * 0.4, 0.105 - d * 0.035, -0.27 + Math.sin(a) * d * 0.12); add(g, [0.95 * k, 0.2 * k * k, 0.025 * k * k]); }
  cracks.forEach((g) => add(g)); add(back);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = w.material(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: FIRE_UNIFORMS, vertexShader: 'attribute vec3 color; varying vec3 vC; varying vec3 vP; void main(){ vC=color; vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 vC; varying vec3 vP; uniform float uTime; uniform float uMotion; ${NOISE}
void main(){ gl_FragColor = vec4(vC * (0.72 + 0.5 * vn(vP.xz * 14.0 + vec2(uTime * uMotion * 0.5, vP.y * 9.0))), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
  const me = new THREE.Mesh(g, m); me.renderOrder = 3; me.castShadow = false; return me;
}

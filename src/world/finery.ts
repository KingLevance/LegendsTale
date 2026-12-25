/* What's worn from the King's Stair besides its forms: the gold on a weapon that's been kingforged, and what's left behind
   by whoever's got a trail to leave. Both are made of what there is already: a coat of paint over the weapon's own, and
   the shared sparks. */
import * as THREE from 'three';
import type { TrailId } from '../engine/types';
import type { Emit, Particles } from './vfx';

/** The time, for what's moving in the gold (one clock for all of it). */
export const GOLD_TIME = { value: 0 };
/** Gold over a weapon's own paint: along every edge, on whatever was bright already, and a gleam that goes up it now and
    then. What's underneath is still what it was, so a favourite's still itself. */
function gold(mat: THREE.MeshPhongMaterial): THREE.MeshPhongMaterial {
  const m = mat.clone();
  const was = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  m.userData = { ...mat.userData };
  m.onBeforeCompile = (shader, renderer) => {
    was.call(m, shader, renderer);
    shader.uniforms.uGold = GOLD_TIME;
    shader.vertexShader = 'varying vec3 vGilt;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vGilt = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = 'uniform float uGold;\nvarying vec3 vGilt;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `{
  float face = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
  float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
  float trim = clamp(0.3 + smoothstep(0.2, 0.6, 1.0 - face) * 0.7 + smoothstep(0.3, 0.65, lum) * 0.6, 0.0, 1.0);
  float lit = 0.3 + 0.45 * clamp(0.5 + 0.5 * normal.y, 0.0, 1.0) + 0.25 * clamp(dot(outgoingLight, vec3(0.33)), 0.0, 1.0);
  vec3 au = mix(vec3(0.42, 0.14, 0.0), vec3(1.0, 0.6, 0.06), clamp(lit, 0.0, 1.0)) + vec3(0.7, 0.55, 0.25) * pow(face, 14.0) * 0.6;
  outgoingLight = mix(outgoingLight, au, trim);
  float gleam = pow(max(0.0, sin(dot(vGilt, vec3(1.6, 2.6, 1.6)) - uGold * 2.6)), 24.0);
  outgoingLight += vec3(1.0, 0.7, 0.2) * (gleam * 0.7 + pow(1.0 - face, 3.0) * 0.35);
}
#include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => `${key}-gold`;
  return m;
}
/** ...on the whole of something held. (Its paint may be shared with somebody else's, so it's given its own.) */
export function gild(o: THREE.Object3D) {
  const made = new Map<THREE.Material, THREE.Material>();
  o.traverse((c) => {
    const mesh = c as THREE.Mesh;
    const m = mesh.material as THREE.MeshPhongMaterial | undefined;
    if (!mesh.isMesh || !m || Array.isArray(m) || !m.isMeshPhongMaterial || m.transparent) return;
    let mine = made.get(m);
    if (!mine) made.set(m, (mine = gold(m)));
    mesh.material = mine;
  });
}

const NINE = ['#ff4d4d', '#ff9a3a', '#ffd84a', '#8fe04a', '#3fd6a0', '#4fc3ff', '#5b7bff', '#a86bff', '#ff6fc0'];
/** A trail, for one frame: more of it the quicker they're going, and only a little when they're stood still. */
export function leaveTrail(id: TrailId, P: Particles, f: { dt: number; clock: number; x: number; y: number; z: number; speed: number; vx: number; vz: number; dashing: boolean }) {
  const { x, y, z, dt } = f;
  const pace = f.dashing ? 4.5 : f.speed > 1.5 ? 2.6 : 0.35;
  const some = (rate: number) => Math.floor(rate * pace * dt + Math.random());
  const off = (w: number) => (Math.random() - 0.5) * w;
  // (It comes along after them a little: at a run, what's only dropped is spread too thin to see.)
  const put = (e: Emit) => P.emit({ ...e, size: e.size * 1.6, vx: (e.vx ?? 0) + f.vx * 0.4, vz: (e.vz ?? 0) + f.vz * 0.4 });
  switch (id) {
    case 'embers':
      for (let n = some(34); n > 0; n--) put({ x: x + off(0.6), y: y + 0.1 + Math.random() * 0.5, z: z + off(0.6), vy: 1.3, spread: 0.6, life: 0.9, size: 0.15, color: '#fff0b8', fadeTo: '#ff3d0c', alpha: 0.95, drag: 0.8 });
      for (let n = some(12); n > 0; n--) put({ x: x + off(0.5), y: y + 0.12, z: z + off(0.5), vy: 0.6, spread: 0.2, life: 0.45, size: 0.42, grow: 0.3, color: '#ffb347', fadeTo: '#d8301a', alpha: 0.5, drag: 1 });
      break;
    case 'snow':
      for (let n = some(26); n > 0; n--) put({ x: x + off(1.5), y: y + 1.9 + Math.random() * 0.8, z: z + off(1.5), vy: -0.7, spread: 0.35, life: 2.2, size: 0.12, grow: 0.9, color: '#ffffff', fadeTo: '#dff2ff', alpha: 0.95, drag: 0.5, glow: false });
      break;
    case 'petals':
      for (let n = some(20); n > 0; n--) put({ x: x + off(1), y: y + 0.6 + Math.random() * 1.3, z: z + off(1), vy: 0.25, spread: 0.9, life: 1.8, size: 0.17, grow: 0.8, color: Math.random() < 0.5 ? '#ffc2dc' : '#ff8fbd', fadeTo: '#ffe4f0', alpha: 1, gravity: 0.9, drag: 1.2, glow: false });
      break;
    case 'bubbles':
      for (let n = some(15); n > 0; n--) {
        const big = 0.16 + Math.random() * 0.26;
        const at = { x: x + off(0.9), y: y + 0.3 + Math.random() * 0.9, z: z + off(0.9), vx: off(0.5), vy: 0.8 + Math.random() * 0.5, vz: off(0.5), life: 1.5, drag: 0.2 };
        put({ ...at, size: big * 1.5, grow: 1.1, color: '#9fe6ff', fadeTo: '#c9a8ff', alpha: 0.42 });
        put({ ...at, x: at.x + big * 0.16, y: at.y + big * 0.2, size: big * 0.4, grow: 1, color: '#ffffff', alpha: 0.95 });
      }
      break;
    case 'goldleaf':
      for (let n = some(26); n > 0; n--) put({ x: x + off(0.8), y: y + 0.5 + Math.random() * 1, z: z + off(0.8), vy: 0.8, spread: 0.7, life: 1.2, size: 0.15, grow: 0.7, color: '#fff2b0', fadeTo: '#ffab1f', alpha: 1, gravity: 2.6, drag: 1 });
      break;
    case 'static':
      for (let n = some(20); n > 0; n--) {
        // (Three or four in a crooked line, all at once, is as good as a spark.)
        let [a, b, c] = [x + off(0.9), y + 0.1 + Math.random() * 0.9, z + off(0.9)];
        for (let i = 0; i < 4; i++) {
          put({ x: a, y: b, z: c, life: 0.22, size: 0.17, grow: 0.5, color: '#ffffff', fadeTo: '#8f7bff', alpha: 1 });
          a += off(0.32);
          b += off(0.32);
          c += off(0.32);
        }
      }
      break;
    case 'soot':
      for (let n = some(20); n > 0; n--) put({ x: x + off(0.6), y: y + 0.15 + Math.random() * 0.7, z: z + off(0.6), vy: 0.6, spread: 0.3, life: 1.3, size: 0.55, grow: 2, color: '#2b2733', fadeTo: '#0e0c14', alpha: 0.4, drag: 0.6, glow: false });
      for (let n = some(7); n > 0; n--) put({ x: x + off(0.6), y: y + 0.2, z: z + off(0.6), vy: 1.4, spread: 0.3, life: 0.8, size: 0.09, color: '#ff9a4a', fadeTo: '#7a1408', alpha: 0.9 });
      break;
    default:
      for (let n = some(36); n > 0; n--) {
        const c = NINE[Math.floor(f.clock * 5 + Math.random() * 2) % NINE.length];
        put({ x: x + off(0.55), y: y + 0.15 + Math.random() * 1.2, z: z + off(0.55), vy: 0.35, spread: 0.25, life: 1.1, size: 0.2, grow: 0.3, color: c, alpha: 1, drag: 0.8 });
        put({ x: x + off(0.55), y: y + 0.2 + Math.random() * 1.1, z: z + off(0.55), life: 0.8, size: 0.6, grow: 0.5, color: c, alpha: 0.4 });
      }
  }
}

// Props for the Hundredfold Palms: the air a palm drives out ahead of it, ring behind ring, and the wall of burning
// light behind the last one. See cutaway.ts for what each kind's numbers mean.

import * as THREE from 'three';
import { fang, murk, wake, wire } from './current';
import type { PropKind } from './cutaway';
import type { Look } from './props2';
import { slash } from './slash';

export const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p, float wrap) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float x0 = mod(i.x, wrap), x1 = mod(i.x + 1.0, wrap);
  return mix(mix(hash(vec2(x0, i.y)), hash(vec2(x1, i.y)), f.x), mix(hash(vec2(x0, i.y + 1.0)), hash(vec2(x1, i.y + 1.0)), f.x), f.y);
}`;
export const VERT = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export function lookFor6(kind: PropKind): Look | null {
  if (kind === 'gale') return gale();
  if (kind === 'sunburst') return sunburst();
  if (kind === 'slash') return slash();
  if (kind === 'wire') return wire();
  if (kind === 'murk') return murk();
  if (kind === 'fang') return fang();
  if (kind === 'wake') return wake();
  return null;
}

const QUAD = new THREE.PlaneGeometry(1, 1);
const Z = new THREE.Vector3(0, 0, 1);
const way = new THREE.Vector3();

const RINGS = 6;

function gale(): Look {
  const g = new THREE.Group();
  const discs = Array.from({ length: RINGS }, (_, i) => {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Color() }, uFill: { value: 0 }, uSeed: { value: i * 7.3 } },
      vertexShader: VERT,
      // Thin bright arcs run round it, broken and blurred along their way, thickest near the rim and gone past it.
      fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uFill, uSeed;
uniform vec3 uC;
${NOISE}
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  if (r > 1.0) discard;
  float a = atan(p.y, p.x) / 6.2831853 + 0.5;
  float turn = a * 5.0 - uT * 1.6 + r * 1.2;
  float broad = noise(vec2(turn + uSeed, r * 4.0 + uSeed), 5.0);
  float fine = noise(vec2(turn * 2.0 + uSeed, r * 26.0 + uSeed * 3.0), 10.0);
  float rim = smoothstep(0.42 * (1.0 - uFill), 0.86, r) * (1.0 - smoothstep(0.88, 1.0, r));
  float body = mix(rim, 1.0 - smoothstep(0.55, 1.0, r + 0.25 * (broad - 0.5)), uFill);
  float k = body * (0.12 + 0.55 * smoothstep(0.35, 0.8, broad) + 0.75 * smoothstep(0.55, 0.9, fine));
  gl_FragColor = vec4(mix(uC, vec3(1.0), clamp(k * 0.9 - 0.35, 0.0, 1.0)), clamp(k, 0.0, 1.0) * uA);
}`,
    });
    const mesh = new THREE.Mesh(QUAD, mat);
    mesh.renderOrder = 5;
    mesh.frustumCulled = false;
    g.add(mesh);
    return { mesh, mat };
  });
  return {
    obj: g,
    pose(pr, t) {
      way.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      const long = way.length() || 0.01;
      way.divideScalar(long);
      discs.forEach(({ mesh, mat }, i) => {
        const k = i / (RINGS - 1);
        // (Each opens a little after the one before.)
        const open = Math.min(1, Math.max(0, pr.h * 1.6 - k * 0.6));
        mesh.visible = open > 0 && pr.a > 0.01;
        mesh.position.set(pr.x, pr.y, pr.z).addScaledVector(way, long * k);
        mesh.quaternion.setFromUnitVectors(Z, way);
        mesh.scale.setScalar(Math.max(0.01, pr.r * (0.45 + 0.55 * k) * (1 - (1 - open) * (1 - open))));
        mat.uniforms.uT.value = t * (i % 2 ? 1 : 1.35);
        mat.uniforms.uA.value = pr.a * (0.9 - 0.4 * k);
        mat.uniforms.uFill.value = pr.k;
        (mat.uniforms.uC.value as THREE.Color).set(pr.color).convertLinearToSRGB(); // (this shader writes the screen's own colours)
      });
    },
  };
}

const eye = new THREE.Vector3();
const sun = new THREE.Vector3();

function sunburst(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    uniforms: { uT: { value: 0 }, uWide: { value: 2 }, uSun: { value: new THREE.Vector2() }, uC: { value: new THREE.Color() } },
    vertexShader: VERT,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uWide;
uniform vec2 uSun;
uniform vec3 uC;
${NOISE}
void main() {
  vec2 p = (vUv - 0.5) * 2.0 - uSun;
  p.x *= uWide;
  float r = length(p);
  float a = atan(p.y, p.x) / 6.2831853 + 0.5;
  float rays = noise(vec2(a * 14.0 + 3.0, r * 0.7 - uT * 3.0), 14.0) * 0.65 + noise(vec2(a * 46.0, r * 0.5 - uT * 5.0), 46.0) * 0.35;
  float heat = 0.32 / (r + 0.16) + (rays - 0.5) * (0.35 + 0.75 * min(r, 1.4)) - 0.1 * r;
  vec3 dark = uC * vec3(0.56, 0.3, 0.12);
  vec3 gold = mix(uC, vec3(1.0, 0.86, 0.35), 0.75);
  vec3 col = mix(dark, uC, smoothstep(-0.25, 0.28, heat));
  col = mix(col, gold, smoothstep(0.25, 0.75, heat));
  col = mix(col, vec3(1.0, 0.99, 0.93), smoothstep(0.75, 1.5, heat));
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const mesh = new THREE.Mesh(QUAD, mat);
  mesh.frustumCulled = false;
  return {
    obj: mesh,
    pose(pr, t, camera) {
      const cam = camera as THREE.PerspectiveCamera;
      mesh.visible = pr.a > 0.5;
      cam.updateMatrixWorld();
      eye.setFromMatrixPosition(cam.matrixWorld);
      sun.set(pr.x, pr.y, pr.z).applyMatrix4(cam.matrixWorldInverse);
      const deep = Math.max(0.5, -sun.z);
      const tall = 2 * deep * Math.tan(((cam.fov / cam.zoom) * Math.PI) / 360);
      way.set(0, 0, -1).transformDirection(cam.matrixWorld);
      mesh.position.copy(eye).addScaledVector(way, deep);
      mesh.quaternion.setFromRotationMatrix(cam.matrixWorld);
      mesh.scale.set(tall * cam.aspect * 1.15, tall * 1.15, 1);
      mat.uniforms.uT.value = t;
      mat.uniforms.uWide.value = cam.aspect;
      (mat.uniforms.uSun.value as THREE.Vector2).set(sun.x / (tall * cam.aspect * 0.575), sun.y / (tall * 0.575));
      (mat.uniforms.uC.value as THREE.Color).set(pr.color).convertLinearToSRGB(); // (this shader writes the screen's own colours)
    },
  };
}

// The star of Grudgestar (spells7.ts): a black ball with lightning running under its skin, in a thin glow. (These shaders
// write the screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { CRACK, NOISE } from './noise';
import type { Look } from './props2';
import { LAID, screen } from './props7';

const VERTEX = `
uniform float uR, uOut;
uniform vec3 uAt;
varying vec3 vN, vV, vP;
void main() {
  vP = normalize(position);
  vec4 mv = viewMatrix * vec4(uAt + uR * uOut * vP, 1.0);
  vN = mat3(viewMatrix) * vP;
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

function grudge(): Look {
  const shared = { uC: { value: new THREE.Color() }, uA: { value: 1 }, uT: { value: 0 }, uR: { value: 1 }, uAt: { value: new THREE.Vector3() }, uK: { value: 0 } };
  const ball = new THREE.ShaderMaterial({
    uniforms: { ...shared, uOut: { value: 1 } },
    fog: false,
    transparent: true,
    vertexShader: VERTEX,
    fragmentShader: `
uniform vec3 uC;
uniform float uA, uT, uK;
varying vec3 vN, vV, vP;
${NOISE}
${CRACK}
// Lightning along the seams between slabs, shaken out of straight, each stretch of it coming and going.
float web(vec2 p, float s) {
  p += s + 0.55 * vec2(noise(p * 2.7 + uT * 0.9, 64.0), noise(p * 2.7 + 19.0 - uT * 0.7, 64.0));
  float d = crack(p);
  float lit = smoothstep(0.35, 0.75, noise(p * 0.9 + vec2(floor(uT * 9.0) * 3.7, uT * 1.5), 64.0));
  return (smoothstep(0.09, 0.0, d) + 0.4 * smoothstep(0.42, 0.0, d)) * (0.25 + 0.9 * lit);
}
void main() {
  vec3 w = pow(abs(vP), vec3(5.0));
  w /= w.x + w.y + w.z;
  float a = uT * 0.5, c = cos(a), s = sin(a);
  vec3 p = vec3(vP.x * c - vP.z * s, vP.y, vP.x * s + vP.z * c);
  float k = 1.5 + 0.7 * uK;
  float v = w.x * web(p.yz * k + 20.0, 0.0) + w.y * web(p.xz * k + 30.0, 7.0) + w.z * web(p.xy * k + 40.0, 13.0);
  float rim = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 2.4);
  vec3 col = mix(vec3(0.03, 0.01, 0.06), uC * 0.34, 0.5 * rim);
  col += uC * min(v, 1.0) + vec3(1.0) * smoothstep(0.55, 1.15, v) * 0.85 + uC * rim * 0.9;
  gl_FragColor = vec4(col, uA);
}`,
  });
  // (Its glow: a wider ball seen only where it's behind the star, thinning to nothing at its edge.)
  const glow = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { ...shared, uOut: { value: 1.55 } },
    side: THREE.BackSide,
    vertexShader: VERTEX,
    fragmentShader: `
uniform vec3 uC;
uniform float uA, uT, uK;
varying vec3 vN, vV, vP;
void main() {
  float d = max(-dot(normalize(vN), normalize(vV)), 0.0);
  float g = pow(d, 3.0) * (0.75 + 0.1 * sin(uT * 23.0) + 0.1 * sin(uT * 37.0));
  gl_FragColor = vec4(uC * g * 1.1 * uA, g * 0.25 * uA);
}`,
  });
  const geo = new THREE.SphereGeometry(1, 32, 22);
  const obj = new THREE.Group();
  const halo = new THREE.Mesh(geo, glow);
  const star = new THREE.Mesh(geo, ball);
  halo.renderOrder = 5;
  star.renderOrder = 6;
  halo.frustumCulled = star.frustumCulled = false;
  obj.add(halo, star);
  return {
    obj,
    pose(pr, t) {
      screen(shared.uC, pr.color);
      shared.uA.value = pr.a;
      shared.uT.value = t % 600;
      shared.uR.value = pr.r;
      shared.uK.value = pr.k;
      shared.uAt.value.set(pr.x, pr.y, pr.z);
      ball.depthWrite = pr.a > 0.9;
      obj.visible = pr.a > 0.01 && pr.r > 0.001;
    },
  };
}

export const lookFor16 = (kind: PropKind): Look | null => (kind === 'grudge' ? grudge() : null);

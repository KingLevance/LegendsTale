// What Quicksand (spells13.ts) is drawn with: a pit of sand turning slowly down into its own middle, a lip heaped up round
// it, that goes to stone. (This shader writes the screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { CRACK, NOISE } from './noise';
import type { Look } from './props2';
import { screen } from './props7';
import { ON_GROUND, sheet } from './props8';

export const lookFor30 = (kind: PropKind): Look | null => (kind === 'quicksand' ? quicksand() : null);

function quicksand(): Look {
  const mat = new THREE.ShaderMaterial({
    ...ON_GROUND,
    uniforms: { uA: { value: 1 }, uTo: { value: 0 }, uTurn: { value: 0 }, uStone: { value: 0 }, uR: { value: 1 }, uHot: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: `
varying vec2 vUv;
uniform float uTo, uR, uStone;
void main() {
  vUv = uv;
  // (Heaped up at its lip, so whoever's in it is down inside something.)
  float r = length(uv) / max(uTo, 0.01);
  float lip = exp(-pow((r - 0.88) / 0.11, 2.0)) * (0.085 * uR) * uTo * (1.0 - 0.55 * uStone);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position + vec3(0.0, lip, 0.0), 1.0);
}`,
    fragmentShader: `
varying vec2 vUv;
uniform float uA, uTo, uTurn, uStone, uR, uHot;
uniform vec3 uC;
${NOISE}
${CRACK}
void main() {
  float r0 = length(vUv);
  vec2 way = vUv / max(r0, 0.001);
  float ragged = noise(way * 3.2 + 9.0, 4096.0) * 0.65 + noise(way * 9.0 + 4.0, 4096.0) * 0.35;
  float to = uTo * (0.9 + 0.14 * ragged);
  float in_ = (to - r0) * uR;
  if (in_ < 0.0 || uTo < 0.01) discard;
  float r = r0 / max(uTo, 0.01);
  // Arms of it winding in to the middle, the nearer in the tighter.
  float ang = atan(vUv.y, vUv.x);
  float bend = 1.7 * (noise(vUv * 2.7 + 3.0, 4096.0) - 0.5);
  float ph = 4.0 * ang + 11.0 * log(r + 0.09) + uTurn * 3.0 + bend;
  float fine = 9.0 * ang + 23.0 * log(r + 0.09) + uTurn * 5.0 + bend * 2.0;
  // (Lit from one side, as heaped sand is: which way the ground goes there, worked out from the arms themselves.)
  vec2 tang = vec2(-way.y, way.x);
  vec2 g1 = normalize(tang * 4.0 / (r + 0.05) + way * 11.0 / (r + 0.09));
  float flat_ = smoothstep(0.0, 0.22, r) * smoothstep(1.0, 0.8, r);
  float slope = cos(ph) * 0.62 * flat_ + cos(fine) * 0.22 * flat_;
  float lit = dot(g1, normalize(vec2(-0.6, 0.8))) * slope;
  // The lip: its outside toward the light on one side of the pit, its inside on the other.
  float lipSlope = -2.0 * (r - 0.88) / 0.0121 * exp(-pow((r - 0.88) / 0.11, 2.0)) * 0.075;
  lit += dot(way, normalize(vec2(0.6, -0.8))) * lipSlope * 0.55;
  float grain = noise(vUv * uR * 7.0 + way * uTurn, 4096.0) * 0.6 + noise(vUv * uR * 19.0, 4096.0) * 0.4;
  float down = 1.0 - exp(-r * r * 5.5);
  vec3 sand = mix(vec3(0.36, 0.2, 0.085), vec3(0.86, 0.62, 0.32), 0.25 + 0.75 * down);
  sand *= 0.86 + 0.24 * grain;
  vec3 col = sand * (1.0 + 0.62 * lit);
  // (The hole at the bottom of it.)
  col = mix(col, vec3(0.1, 0.05, 0.02), exp(-r * r * 60.0) * 0.9 * (1.0 - uStone));
  // Earth's own light, a little of it, down between the arms.
  col += uC * pow(max(0.0, -sin(ph)), 6.0) * 0.5 * flat_ * uHot * (0.4 + 0.6 * (1.0 - r));
  // Gone to stone: grey, split right across, and light in the cracks while it's new.
  if (uStone > 0.001) {
    float c = crack(vUv * uR * 0.42 + 5.0);
    vec3 stone = vec3(0.45, 0.4, 0.34) * (0.72 + 0.4 * grain + 0.2 * lit) * (0.35 + 0.65 * smoothstep(0.0, 0.1, c));
    stone += uC * (1.0 - smoothstep(0.0, 0.16, c)) * uHot * 1.2;
    // (From the middle outward.)
    col = mix(col, stone, smoothstep(0.0, 0.18, uStone * 1.25 - r));
  }
  float al = uA * smoothstep(0.0, 0.7, in_);
  gl_FragColor = vec4(col * al, al);
}`,
  });
  const s = sheet(24, 56, 1.06);
  const m = new THREE.Mesh(s.geo, mat);
  m.frustumCulled = false;
  m.renderOrder = 0;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.h > 0.01;
      if (!m.visible) return;
      s.lay(pr.x, pr.z, pr.r, t, 0.07);
      const u = mat.uniforms;
      u.uA.value = pr.a;
      u.uTo.value = pr.h;
      u.uTurn.value = pr.m;
      u.uStone.value = pr.k;
      u.uHot.value = pr.ny;
      u.uR.value = pr.r;
      screen(u.uC, pr.color);
    },
  };
}

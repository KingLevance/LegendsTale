// A slash let go off a blade, to fly on by itself: one clean crescent (see fxAtlas3.ts), white in the middle and its own
// colour at the edges, with a glow about it, a glint running along it, and a faint one of itself just behind.

import * as THREE from 'three';
import { CardSprite, sliceMap } from './fxkit';
import type { Look } from './props2';

const QUAD = new THREE.PlaneGeometry(1, 1);
const UP = new THREE.Vector3(0, 1, 0);
const axis = new THREE.Vector3();
const across = new THREE.Vector3();
const turn = new THREE.Quaternion();
const part = new THREE.Quaternion();

const VERT = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// (Drawn premultiplied: it covers what's behind it, so it's as red against a bright sky as in the dark.)
const FRAG = `
uniform sampler2D map;
uniform vec3 uC;
uniform float uA, uHeart;
varying vec2 vUv;
void main() {
  float c = texture2D(map, vec2(vUv.x, 1.0 - vUv.y)).r;
  vec3 col = mix(uC, mix(uC, vec3(1.0), 0.92) * 1.4, smoothstep(0.68, 0.97, c) * uHeart);
  float cover = smoothstep(0.04, 0.4, c) * uA;
  gl_FragColor = vec4(col * cover, cover * 0.95);
}`;

export function slash(): Look {
  const g = new THREE.Group();
  const blade = (order: number, heart: number) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: sliceMap() }, uC: { value: new THREE.Color() }, uA: { value: 0 }, uHeart: { value: heart } },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
    const mesh = new THREE.Mesh(QUAD, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    g.add(mesh);
    return { mesh, mat };
  };
  const [echo, edge] = [blade(4, 0), blade(5, 1)];
  const glow = new CardSprite(false, 3);
  const glint = new CardSprite(false, 6);
  g.add(glow.mesh, glint.mesh);
  return {
    obj: g,
    pose(pr, t, camera) {
      // Laid flat, pointing the way it flies; its leading edge tipped up, so whoever threw it sees the breadth of it from
      // behind; and rolled about the way it flies.
      turn.setFromAxisAngle(UP, Math.atan2(pr.tx - pr.x, pr.tz - pr.z));
      turn.multiply(part.setFromAxisAngle(axis.set(1, 0, 0), Math.PI / 2 - pr.m * 0.7));
      turn.multiply(part.setFromAxisAngle(axis.set(0, 1, 0), pr.h * Math.PI * 0.5));
      axis.set(0, 1, 0).applyQuaternion(turn);
      across.set(1, 0, 0).applyQuaternion(turn);
      for (const [p, back, a] of [[edge, 0, 1], [echo, 0.13, 0.3]] as const) {
        p.mesh.quaternion.copy(turn);
        p.mesh.scale.setScalar(pr.r * (1 - back * 0.6));
        p.mesh.position.set(pr.x, pr.y, pr.z).addScaledVector(axis, -pr.r * back);
        (p.mat.uniforms.uC.value as THREE.Color).set(pr.color).convertLinearToSRGB();
        p.mat.uniforms.uA.value = pr.a * a;
      }
      glow.show('light', pr.x, pr.y + pr.r * 0.08, pr.z, pr.r * 1.1, pr.color, pr.a * 0.16, camera, { hot: 0, tall: 0.45 });
      // (The glint: from horn to horn along the curve, over and over.)
      const s = ((t * 2.6) % 1) * 2 - 1;
      const x = s * 0.44 * pr.r;
      const y = (0.12 - 0.26 * s * s) * pr.r;
      glint.show('flare', pr.x + across.x * x + axis.x * y, pr.y + across.y * x + axis.y * y, pr.z + across.z * x + axis.z * y, pr.r * 0.3 * (1 - s * s), '#ffffff', pr.a, camera, { hot: 1 });
    },
  };
}

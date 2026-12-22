// What Twin Thunderfangs is made of (see fangs.ts): a straight channel of lightning, and the void it's thrown in. See
// cutaway.ts for what each kind's numbers mean.

import * as THREE from 'three';
import { NOISE, VERT } from './props6';
import type { Look } from './props2';

const QUAD = new THREE.PlaneGeometry(1, 1);
const eye = new THREE.Vector3();
const from = new THREE.Vector3();
const along = new THREE.Vector3();
const side = new THREE.Vector3();
const out = new THREE.Vector3();
const basis = new THREE.Matrix4();

/** Lightning running straight from one point to another: fine white strands that jump about a line, a glow round them.
 *  Filled in (`k`) it's a solid bolt; drawn to a head at the far end (`h`) it's a comet. */
export function wire(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uL: { value: 4 }, uHead: { value: 0 }, uFill: { value: 0 }, uAmp: { value: 0.3 }, uSeed: { value: 0 }, uOwn: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: VERT,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uL, uHead, uFill, uAmp, uSeed, uOwn;
uniform vec3 uC;
${NOISE}
float n1(float x, float row) { return noise(vec2(x, row + 0.5), 4096.0) - 0.5; }
void main() {
  float x = vUv.x;
  float y = (vUv.y - 0.5) * 2.0;
  // (A comet: a thread at the tail, broad at the head, and the head rounded off.)
  float tip = clamp((x - 0.8) / 0.2, 0.0, 1.0);
  float wide = mix(1.0, mix(0.1, 1.0, pow(x, 1.5)) * sqrt(max(0.0, 1.0 - tip * tip * tip)), uHead);
  y /= max(wide, 0.02);
  float s = x * uL + uSeed * 31.0;
  float jump = mix(floor(uT * 22.0) * 3.0, uT * 5.0, uOwn) + uSeed * 17.0; // (a thread sways; lightning jumps)
  float core = 0.0, glow = 0.0;
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    float c = (n1(s * (0.8 + f * 0.5), jump + f * 13.0) + 0.45 * n1(s * (3.5 + f), jump + f * 29.0)) * uAmp * (0.7 + f * 0.6);
    float d = abs(y - c);
    float thin = 0.1 - f * 0.025;
    core += (1.0 - smoothstep(thin * 0.4, thin, d)) * (1.0 - f * 0.22);
    glow += exp(-d * 5.5) * (0.6 - f * 0.12);
  }
  float torn = noise(vec2(s * 1.4 - uT * 16.0, y * 3.0 + 20.0), 4096.0);
  float body = uFill * (1.0 - smoothstep(0.3, 0.85, abs(y) + 0.55 * (torn - 0.35)));
  float ends = smoothstep(0.0, 0.015, x) * (1.0 - smoothstep(0.985, 1.0, x));
  float edge = (1.0 - smoothstep(0.7, 1.0, abs(y))) * mix(ends, 1.0, uHead * step(0.5, x));
  float hot = clamp(core + body * 1.3, 0.0, 1.0);
  float a = clamp(hot + glow * 0.55 + uFill * 0.25 * (1.0 - smoothstep(0.2, 1.0, abs(y))), 0.0, 1.0) * edge * uA;
  gl_FragColor = vec4(mix(uC, vec3(1.0), hot * mix(0.94, 0.3, uOwn)) * a, a * mix(0.8, 1.0, uOwn));
}`,
  });
  const mesh = new THREE.Mesh(QUAD, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.matrixAutoUpdate = false;
  return {
    obj: mesh,
    pose(pr, t, camera) {
      camera.updateMatrixWorld();
      eye.setFromMatrixPosition(camera.matrixWorld);
      from.set(pr.x, pr.y, pr.z);
      along.set(pr.tx, pr.ty, pr.tz).sub(from);
      const long = along.length();
      mesh.visible = long > 0.01 && pr.a > 0.01;
      if (!mesh.visible) return;
      along.divideScalar(long);
      from.addScaledVector(along, long / 2);
      out.subVectors(eye, from);
      side.crossVectors(out, along).normalize();
      out.crossVectors(along, side);
      basis.makeBasis(along.multiplyScalar(long), side.multiplyScalar(pr.r * 2), out).setPosition(from);
      mesh.matrix.copy(basis);
      mesh.matrixWorldNeedsUpdate = true;
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uL.value = Math.min(40, long / Math.max(0.1, pr.r * 1.6));
      u.uHead.value = pr.h;
      u.uFill.value = pr.k;
      u.uAmp.value = pr.m;
      u.uSeed.value = pr.nx;
      u.uOwn.value = pr.nz;
      (u.uC.value as THREE.Color).set(pr.color).convertLinearToSRGB(); // (this shader writes the screen's own colours)
    },
  };
}

/** Nowhere: the dark behind (x,y,z), a little lighter overhead, streaks of light (`k`) running down it. */
export function murk(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uWide: { value: 2 }, uC: { value: new THREE.Color() } },
    vertexShader: VERT,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uK, uWide;
uniform vec3 uC;
${NOISE}
void main() {
  float x = vUv.x * uWide;
  float up = vUv.y;
  float rain = noise(vec2(x * 16.0, up * 1.3 + uT * 2.2), 4096.0) * 0.6 + noise(vec2(x * 46.0 + 9.0, up * 1.8 + uT * 3.4), 4096.0) * 0.4;
  float cloud = noise(vec2(x * 2.2 + uT * 0.1, up * 2.0), 4096.0);
  vec3 col = uC * (0.05 + 0.75 * up * up * (0.75 + 0.5 * cloud));
  col += uC * vec3(0.8, 1.25, 1.3) * uK * smoothstep(0.42, 0.85, rain) * (0.25 + 0.75 * up) * 0.7;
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
      const deep = Math.max(0.5, -from.set(pr.x, pr.y, pr.z).applyMatrix4(cam.matrixWorldInverse).z);
      const tall = 2 * deep * Math.tan(((cam.fov / cam.zoom) * Math.PI) / 360);
      along.set(0, 0, -1).transformDirection(cam.matrixWorld);
      mesh.position.copy(eye).addScaledVector(along, deep);
      mesh.quaternion.setFromRotationMatrix(cam.matrixWorld);
      mesh.scale.set(tall * cam.aspect * 1.15, tall * 1.15, 1);
      mat.uniforms.uT.value = t;
      mat.uniforms.uK.value = pr.k;
      mat.uniforms.uWide.value = cam.aspect;
      (mat.uniforms.uC.value as THREE.Color).set(pr.color).convertLinearToSRGB(); // (this shader writes the screen's own colours)
    },
  };
}

// What Twin Thunderfangs is made of (see fangs.ts), a straight channel of lightning and the void it's thrown in; and
// Stormfang (moves6.ts), a fang of lightning and the wake a blade leaves. See
// cutaway.ts for what each kind's numbers mean.

import * as THREE from 'three';
import { NOISE } from './noise';
import type { Look } from './props2';
import { VERT } from './props6';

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
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uL: { value: 4 }, uSlim: { value: 0.2 }, uHead: { value: 0 }, uFill: { value: 0 }, uAmp: { value: 0.3 }, uSeed: { value: 0 }, uOwn: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: VERT,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uL, uSlim, uHead, uFill, uAmp, uSeed, uOwn;
uniform vec3 uC;
${NOISE}
// How far off the line a strand is at x (-0.5..0.5), and how steeply it's going: straight from corner to corner for lightning, curved for a thread.
vec2 zag(float x, float row) {
  float i = floor(x), f = x - i, r = floor(row), g = row - r;
  float a = mix(hash(vec2(mod(i, 4096.0), r)), hash(vec2(mod(i, 4096.0), r + 1.0)), g);
  float b = mix(hash(vec2(mod(i + 1.0, 4096.0), r)), hash(vec2(mod(i + 1.0, 4096.0), r + 1.0)), g);
  return vec2(mix(a, b, mix(f, f * f * (3.0 - 2.0 * f), uOwn)) - 0.5, (b - a) * mix(1.0, 6.0 * f * (1.0 - f), uOwn));
}
void main() {
  float x = vUv.x;
  float y = (vUv.y - 0.5) * 2.0;
  // (A comet: a thread at the tail, broad at the head, and the head rounded off.)
  float tip = clamp((x - 0.8) / 0.2, 0.0, 1.0);
  float wide = mix(1.0, mix(0.1, 1.0, pow(x, 1.5)) * sqrt(max(0.0, 1.0 - tip * tip * tip)), uHead);
  wide = max(wide, 0.02);
  y /= wide;
  float px = max(length(vec2(dFdx(y), dFdy(y))), 0.0005); // (one of the screen's, across it)
  float s = x * uL + uSeed * 31.0;
  float jump = mix(floor(uT * 22.0) * 3.0, uT * 5.0, uOwn) + uSeed * 17.0; // (a thread sways; lightning jumps)
  // (Its strands come together at either end of it: so that one length of a path meets the next in a point.)
  float pin = mix(smoothstep(0.0, 1.0, min(x, 1.0 - x) * uL * 0.7), 1.0, uHead);
  float core = 0.0, glow = 0.0;
  for (int i = 0; i < 3; i++) {
    float f = float(i);
    float slow = 0.8 + f * 0.5, fast = 2.6 + f * 0.7;
    // (The small zigzags are left out where they'd be too small to see for what they are.)
    float fine = 0.45 * smoothstep(3.0, 9.0, wide / (fast * uL * uSlim * px));
    vec2 z = zag(s * slow, jump + f * 13.0 + 0.5) * vec2(1.0, slow) + fine * zag(s * fast, jump + f * 29.0 + 0.5) * vec2(1.0, fast);
    z *= pin * uAmp * (0.7 + f * 0.6);
    // (Never so far out that it's off the edge of what it's drawn on.)
    float kept = 1.0 / (1.0 + 0.6 * abs(z.x));
    float c = z.x * kept;
    // Measured square to the strand, not straight across the lot, or it's thin to nothing wherever it's steep; and never less than the screen can show.
    float steep = z.y * kept * kept * uL * uSlim * wide;
    float d = abs(y - c) / sqrt(1.0 + steep * steep);
    float thin = 0.1 - f * 0.025;
    core += (1.0 - smoothstep(thin * 0.4, max(thin, thin * 0.4 + 1.5 * px), d)) * (1.0 - f * 0.22);
    glow += exp(-d * 5.5) * (0.6 - f * 0.12);
  }
  float torn = noise(vec2(s * 1.4 - uT * 16.0, y * 3.0 + 20.0), 4096.0);
  float body = uFill * (1.0 - smoothstep(0.3, 0.85, abs(y) / (0.35 + 0.65 * pin) + 0.55 * (torn - 0.35)));
  float ends = smoothstep(0.0, 0.015, x) * (1.0 - smoothstep(0.985, 1.0, x));
  float edge = (1.0 - smoothstep(0.7, 1.0, abs(y))) * mix(ends, 1.0, uHead * step(0.5, x));
  float hot = clamp(core + body * 1.3, 0.0, 1.0);
  // (Only the strands are white. What's filled in round them is its colour, deepest at the edge: white from side to side, it's a hole in the picture.)
  float white = clamp(0.8 * core + 0.4 * body * smoothstep(0.55, 0.0, abs(y)), 0.0, 1.0);
  vec3 tint = mix(uC * uC, uC, clamp(0.25 + 0.75 * body + core, 0.0, 1.0));
  float a = clamp(hot + glow * 0.55 + uFill * 0.25 * (1.0 - smoothstep(0.2, 1.0, abs(y))), 0.0, 1.0) * edge * uA;
  gl_FragColor = vec4(mix(mix(tint, uC, uOwn), vec3(1.0), mix(0.9 * white, 0.3 * hot, uOwn)) * a, a * mix(0.9, 1.0, uOwn));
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
      mat.depthTest = !pr.ny; // (`ny`: over whatever's in front of it)
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uL.value = Math.min(40, long / Math.max(0.1, pr.r * 1.6));
      u.uSlim.value = pr.r / long;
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

/** A tooth's skin: round it (x, z) and along it (y, 0 at the root to 1 at the point). */
const TOOTH = (() => {
  const g = new THREE.CylinderGeometry(1, 1, 1, 12, 16, true);
  g.translate(0, 0.5, 0);
  return g;
})();

/** A fang of lightning: curved, broad at the root and drawn to a point, white-hot down the middle as a blade is, or
 *  (`k`) a great tooth of it, its own colour, with veins of light running up it; a glow round it either way. */
export function fang(): Look {
  const g = new THREE.Group();
  const skin = (wide: number, halo: number) => {
    const mat = new THREE.ShaderMaterial({
      fog: false,
      transparent: true,
      depthWrite: false,
      side: halo ? THREE.BackSide : THREE.FrontSide,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uT: { value: 0 }, uA: { value: 1 }, uK: { value: 0 }, uLong: { value: 4 }, uSeed: { value: 0 }, uC: { value: new THREE.Color() }, uR: { value: 0.1 }, uBow: { value: 0 }, uX: { value: new THREE.Vector3() }, uY: { value: new THREE.Vector3() }, uZ: { value: new THREE.Vector3() }, uO: { value: new THREE.Vector3() } },
      vertexShader: `
uniform float uR, uBow, uLong;
uniform vec3 uX, uY, uZ, uO;
varying vec2 vUv;
varying vec3 vN, vV;
void main() {
  float s = position.y;
  vUv = vec2(uv.x, s);
  float w = uR * ${wide.toFixed(2)} * (smoothstep(-0.05, 0.12, s) * 0.35 + 0.65) * pow(max(0.0, 1.0 - s), 0.62);
  float bend = uBow * uLong * 4.0 * s * (1.0 - s) * 0.5;
  vec3 p = uO + uY * (s * uLong) + uZ * (bend + position.z * w) + uX * (position.x * w * 0.55);
  vN = normalize(uX * position.x + uZ * position.z * 0.55);
  vV = cameraPosition - p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
      fragmentShader: `
varying vec2 vUv;
varying vec3 vN, vV;
uniform float uT, uA, uK, uLong, uSeed;
uniform vec3 uC;
${NOISE}
void main() {
  float f = abs(dot(normalize(vN), normalize(vV)));
  float s = vUv.y;
  ${
    halo
      ? `float a = pow(f, 2.4) * (1.0 - 0.6 * s) * 0.5 * uA;
  gl_FragColor = vec4(uC * a, a * 0.25);`
      : `// (Veins: thin crooked lines of light that jump, running from the root to the point.)
  float jump = floor(uT * 16.0) + uSeed * 13.0;
  float n = noise(vec2(vUv.x * 5.0, s * uLong * 0.7 - uT * 5.0 + uSeed * 9.0), 5.0);
  float m = noise(vec2(vUv.x * 9.0 + jump * 3.0, s * uLong * 1.1 + jump * 7.0), 9.0);
  float vein = (1.0 - smoothstep(0.0, 0.07, abs(n - 0.5))) + 0.8 * (1.0 - smoothstep(0.0, 0.05, abs(m - 0.5)));
  float rim = pow(1.0 - f, 2.0);
  vec3 tooth = uC * (0.28 + 0.5 * n) + mix(uC, vec3(1.0), 0.75) * (rim * 0.9 + clamp(vein, 0.0, 1.0) * 0.85 + smoothstep(0.75, 1.0, s) * 0.6);
  vec3 blade = mix(uC, vec3(1.0), smoothstep(0.25, 0.75, f + (n - 0.5) * 0.35)) * 1.15;
  vec3 col = mix(blade, tooth, uK);
  float a = mix(1.0, 0.9, uK) * uA;
  gl_FragColor = vec4(col * a, a);`
  }
}`,
    });
    const mesh = new THREE.Mesh(TOOTH, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = halo ? 4 : 5;
    g.add(mesh);
    return mat;
  };
  const parts = [skin(2.6, 1), skin(1, 0)];
  return {
    obj: g,
    pose(pr, t) {
      from.set(pr.x, pr.y, pr.z);
      along.set(pr.tx, pr.ty, pr.tz).sub(from);
      const long = along.length();
      g.visible = long > 0.02 && pr.a > 0.01;
      if (!g.visible) return;
      along.divideScalar(long);
      // (Which way it bulges: as asked, squared to its length.)
      out.set(pr.nx, pr.ny, pr.nz).addScaledVector(along, -(pr.nx * along.x + pr.ny * along.y + pr.nz * along.z));
      if (out.lengthSq() < 1e-4) out.set(along.y, along.z, along.x).cross(along);
      out.normalize();
      side.crossVectors(along, out);
      for (const m of parts) {
        const u = m.uniforms;
        u.uT.value = t;
        u.uA.value = pr.a;
        u.uK.value = pr.k;
        u.uLong.value = long;
        u.uSeed.value = pr.m;
        u.uR.value = pr.r;
        u.uBow.value = pr.h;
        (u.uO.value as THREE.Vector3).copy(from);
        (u.uX.value as THREE.Vector3).copy(side);
        (u.uY.value as THREE.Vector3).copy(along);
        (u.uZ.value as THREE.Vector3).copy(out);
        (u.uC.value as THREE.Color).set(pr.color).convertLinearToSRGB(); // (this shader writes the screen's own colours)
      }
    },
  };
}

/** How many places a wake remembers, and how many steps are drawn from each to the next. */
const KEPT = 40;
const FINE = 4;
/** What a blade leaves in the air behind it: a smooth sheet swept by the outer part of it, thinning away. It remembers
 *  where the blade has been for as long as it's drawn. */
export function wake(): Look {
  const rows = (KEPT - 1) * FINE + 1;
  const pos = new Float32Array(rows * 2 * 3);
  const age = new Float32Array(rows * 2 * 2);
  const index: number[] = [];
  for (let i = 0; i < rows - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const geo = new THREE.BufferGeometry();
  geo.setIndex(index);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(age, 2).setUsage(THREE.DynamicDrawUsage));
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
    uniforms: { uA: { value: 1 }, uC: { value: new THREE.Color() } },
    vertexShader: VERT,
    fragmentShader: `
varying vec2 vUv;
uniform float uA;
uniform vec3 uC;
void main() {
  float old = clamp(vUv.x, 0.0, 1.0), y = vUv.y;
  float edge = smoothstep(0.86 + 0.1 * old, 0.97, y) * (1.0 - smoothstep(0.985, 1.0, y));
  float a = (edge * 0.95 + 0.42 * y * y * (1.0 - old)) * (1.0 - old) * uA;
  gl_FragColor = vec4(mix(uC, vec3(1.0), edge * (1.0 - old) * 0.85) * a, a * 0.7);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  const been: number[][] = []; // (newest first: root, point, when)
  const curve = (a: number, b: number, c: number, d: number, k: number) => 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k * k * k);
  return {
    obj: mesh,
    pose(pr) {
      // (`k`: the move's own clock, so it holds when that does; `m`: how much of the blade, from the point, sweeps it.)
      const now = pr.k;
      if (been.length && (now < been[0][6] || now - been[0][6] > 0.25)) been.length = 0;
      if (!been.length || now > been[0][6]) {
        been.unshift([pr.x + (pr.tx - pr.x) * (1 - pr.m), pr.y + (pr.ty - pr.y) * (1 - pr.m), pr.z + (pr.tz - pr.z) * (1 - pr.m), pr.tx, pr.ty, pr.tz, now]);
        if (been.length > KEPT) been.length = KEPT;
      }
      while (been.length > 1 && now - been[been.length - 1][6] > pr.h) been.pop();
      const n = been.length;
      mesh.visible = n > 1;
      if (!mesh.visible) return;
      let row = 0;
      for (let i = 0; i < n - 1; i++) {
        const [a, b, c, d] = [been[Math.max(0, i - 1)], been[i], been[i + 1], been[Math.min(n - 1, i + 2)]];
        for (let s = 0; s < FINE + (i === n - 2 ? 1 : 0); s++, row++) {
          const k = s / FINE;
          for (let j = 0; j < 6; j++) pos[row * 6 + j] = curve(a[j], b[j], c[j], d[j], k);
          const old = (now - (b[6] + (c[6] - b[6]) * k)) / pr.h;
          age[row * 4] = age[row * 4 + 2] = old;
          age[row * 4 + 1] = 0;
          age[row * 4 + 3] = 1;
        }
      }
      geo.setDrawRange(0, (row - 1) * 6);
      geo.attributes.position.needsUpdate = geo.attributes.uv.needsUpdate = true;
      mat.uniforms.uA.value = pr.a;
      (mat.uniforms.uC.value as THREE.Color).set(pr.color).convertLinearToSRGB();
    },
  };
}

// What Krampus (krampus.ts) has about him besides himself (snowkin.ts): the light in his eyes, the sack he sets down, and the
// snow that does as he says. (These shaders write the screen's own colours, but for the sack's, which is lit as anything is.)

import * as THREE from 'three';
import type { CutProp, PropKind } from './cutaway';
import { STONE, stoneMat } from './meteor';
import { NOISE } from './noise';
import type { Look } from './props2';
import { chance } from './props7';

export const lookFor31 = (kind: PropKind): Look | null => (kind === 'sack' ? sack() : kind === 'coal' ? coal() : kind === 'snowarm' ? snowarm() : null);

/** Where his hands are now, and which way he faces: he's bent before anything he's holding is drawn. */
export const HIS = { l: new THREE.Vector3(), r: new THREE.Vector3(), yaw: 0 };

/** Two lights, and the glare off them, toward the lens: `at` is where they are. */
export function eyes() {
  const own = { uA: { value: 0 }, uR: { value: 1 }, uT: { value: 0 } };
  const geo = new THREE.BufferGeometry();
  // (Four corners to each; which eye it is, in z.)
  geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 1].flatMap((e) => [-1, -1, e, 1, -1, e, 1, 1, e, -1, 1, e]), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
  const at = [new THREE.Vector3(), new THREE.Vector3()];
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    uniforms: { ...own, uAt: { value: at } },
    vertexShader: `
uniform vec3 uAt[2];
uniform float uR;
varying vec2 vQ;
void main() {
  vQ = position.xy;
  vec4 mv = viewMatrix * vec4(position.z < 0.5 ? uAt[0] : uAt[1], 1.0);
  // (Drawn a little nearer than they are, so his own brow doesn't cut them off.)
  mv.xyz *= 1.0 - 0.13 * uR / max(0.5, length(mv.xyz));
  // (Far off they'd be lost: they're never less than so big to look at.)
  float far = max(1.0, -mv.z / (uR * 2.2));
  mv.xy += position.xy * uR * vec2(0.085, 0.028) * far;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `
uniform float uA, uT;
varying vec2 vQ;
void main() {
  vec2 q = vQ * vec2(3.0, 1.0);
  float core = exp(-dot(q * vec2(0.75, 1.3), q * vec2(0.75, 1.3)) * 16.0) * 0.8;
  float halo = exp(-dot(q, q) * 4.0) * 0.3;
  float glare = exp(-abs(vQ.y) * 14.0) * pow(max(0.0, 1.0 - abs(vQ.x)), 2.5) * 0.4;
  float a = (core + halo + glare) * uA * (0.92 + 0.08 * sin(uT * 23.0)) * (1.0 - smoothstep(0.7, 1.0, max(abs(vQ.x), abs(vQ.y))));
  gl_FragColor = vec4(mix(vec3(0.16, 0.72, 1.0), vec3(1.0), clamp(core * 1.5, 0.0, 1.0)) * a, 1.0);
}`,
  });
  const obj = new THREE.Mesh(geo, mat);
  obj.frustumCulled = false;
  obj.renderOrder = 6;
  return { obj, at, own };
}

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const DOWN = new THREE.Vector3(0, -1, 0);
const q1 = new THREE.Quaternion();
const ss = (a: number, b: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** A lump of it, still alight. (`k`: how hot.) */
function coal(): Look {
  const mat = stoneMat();
  mat.color.set('#1c1a20');
  const m = new THREE.Mesh(STONE, mat);
  m.castShadow = true;
  return {
    obj: m,
    pose(pr, t) {
      m.position.set(pr.x, pr.y, pr.z);
      m.scale.set(pr.r, pr.r * 0.86, pr.r * 1.1);
      m.rotation.set(pr.m * 1.3, pr.m * 0.7, pr.m);
      mat.emissive.set(pr.color);
      mat.emissiveIntensity = pr.k * (1.1 + 0.2 * Math.sin(t * 7) + 0.1 * Math.sin(t * 17));
    },
  };
}

/** A sack of rough cloth, patched, tied at the neck; and it isn't still. (Its neck at 0, hanging down from there, one tall. Set
    down, it can be laid over: `nx`, `nz`: the way its neck's to go, as much as it's to be over. `tx`: how far it's been opened.) */
function sack(): Look {
  const [round, rows] = [40, 26];
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  /** How wide it is, so far down it. */
  // (All its weight's at the bottom of it: narrow a long way down from the rope, and then not.)
  const wide = (k: number) => (k < 0.1 ? 0.15 - 0.85 * k : k < 0.15 ? 0.065 : 0.065 + 0.325 * ss(0.12, 0.72, k) ** 0.85 - (k > 0.8 ? 0.17 * ((k - 0.8) / 0.2) ** 2.4 : 0));
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= round; i++) {
      const k = j / rows;
      const a = (i / round) * Math.PI * 2;
      const folds = (Math.sin(a * 11 + 0.6 * Math.sin(a * 3)) * 0.02 * (k < 0.1 ? 1.2 : 1) + Math.sin(a * 6 + 1) * 0.014) * (1 - 0.8 * ss(0.12, 0.75, k)) * (k > 0.09 && k < 0.15 ? 0.25 : 1);
      const lumps = 0.045 * Math.sin(a * 2 + 5 * k) * ss(0.25, 0.6, k) + 0.03 * Math.sin(a * 3 - 9 * k);
      const r = j === rows ? 0 : wide(k) + folds + lumps * ss(0.16, 0.4, k);
      pos.push(Math.cos(a) * r, -k * (j === rows ? 0.985 : 1), Math.sin(a) * r);
      // Rope at its neck, patches, and the damp coming up from under it.
      const rope = k > 0.075 && k < 0.15;
      const patch = [[1.1, 0.55], [3.6, 0.7], [5.1, 0.45]].findIndex(([pa, pk]) => Math.abs(a - pa) < 0.34 && Math.abs(k - pk) < 0.1);
      const c = rope ? [0.75, 0.6, 0.38] : patch === 0 ? [0.4, 0.07, 0.09] : patch > 0 ? [0.3, 0.25, 0.24] : [0.42, 0.27, 0.16];
      const shade = (0.86 + 0.2 * chance(i % round, j)) * (1 - 0.35 * ss(0.8, 1, k)) * Math.max(0.45, 1 + 16 * folds) * (k < 0.08 ? 0.75 : 1);
      col.push(c[0] * shade, c[1] * shade, c[2] * shade);
    }
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < round; i++) {
      const a = j * (round + 1) + i;
      idx.push(a, a + 1, a + round + 1, a + 1, a + round + 2, a + round + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const rest = Float32Array.from(pos);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#3a2c24', emissiveIntensity: 0.5 });
  // (Rough cloth: the weave of it, up close.)
  mat.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vCloth;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vCloth = position;');
    s.fragmentShader = `varying vec3 vCloth;\n${NOISE}\n` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float round1 = atan(vCloth.z, vCloth.x);
  float weave = sin(round1 * 90.0) * sin(vCloth.y * 210.0);
  float worn = noise(vec2(round1 * 3.0 + 20.0, vCloth.y * 9.0 + 40.0), 4096.0);
  diffuseColor.rgb *= (0.92 + 0.13 * weave) * (0.72 + 0.5 * worn);
  // (There's nothing to be seen in there.)
  if (vCloth.y < -0.03 && !gl_FrontFacing) diffuseColor.rgb *= 0.04;`);
  };
  mat.customProgramCacheKey = () => 'legendstale-sack';
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.frustumCulled = false;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.r > 0.02;
      if (!m.visible) return;
      // On the ground: up on its foot. On his shoulder: from his hand, down his back; and from one to the other as his arm swings.
      const held = ss(0, 0.28, pr.k);
      const over = ss(0.35, 1, pr.k);
      m.position.copy(v1.set(pr.x, pr.y + pr.r * 0.97, pr.z)).lerp(HIS.r, held);
      const way = v2.set(-Math.sin(HIS.yaw) * 0.62, -0.78, -Math.cos(HIS.yaw) * 0.62);
      // (Swung out ahead of him on the way over.)
      const swing = Math.sin(Math.PI * Math.min(1, pr.k * 1.05)) * 0.5;
      way.lerp(DOWN, 1 - over).addScaledVector(v1.set(Math.sin(HIS.yaw), 0, Math.cos(HIS.yaw)), swing * (1 - over));
      // (And round the outside of him, from the one to the other: not through him.)
      way.addScaledVector(v1.set(-Math.cos(HIS.yaw), 0, Math.sin(HIS.yaw)), 1.35 * Math.sin(Math.PI * ss(0.04, 0.98, pr.k))).normalize();
      const laid = Math.min(1, Math.hypot(pr.nx, pr.nz)) * (1 - held);
      if (laid > 0) {
        way.multiplyScalar(1 - laid).add(v1.set(-pr.nx, -0.06 * laid, -pr.nz)).normalize();
        m.position.add(v1.set(pr.nx * 0.5, -0.65 * laid, pr.nz * 0.5).multiplyScalar(pr.r));
      }
      const open = pr.tx;
      m.quaternion.copy(q1.setFromUnitVectors(DOWN, way));
      const squash = pr.h || 0;
      m.scale.set(pr.r * (1 + 0.5 * squash), pr.r * (1 - squash), pr.r * (1 + 0.5 * squash));
      if (held < 1) m.position.y -= pr.r * squash * (1 - held);
      // Whatever's in there, pushing.
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const [x, y, z] = [rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]];
        const k = -y;
        let push = 0;
        for (let n = 0; n < 3; n++) {
          const a = n * 2.3 + 1.7 * Math.sin(t * (0.9 + 0.3 * n) + n);
          const at = 0.55 + 0.2 * Math.sin(t * 1.3 + n * 2);
          const [dx, dy, dz] = [x - 0.38 * Math.cos(a), k - at, z - 0.38 * Math.sin(a)];
          push += Math.exp(-(dx * dx + dy * dy + dz * dz) * 45) * (0.5 + 0.5 * Math.sin(t * (4.1 + n) + n * 1.7));
        }
        const f = 1 + 0.42 * push * pr.m * ss(0.2, 0.35, k);
        // (Its neck, pulled wide.)
        const wider = open > 0 ? 1 + open * (1 - ss(0.14, 0.55, k)) * (0.3 / Math.max(0.04, Math.hypot(x, z)) - 1) : 1;
        p.setXYZ(i, x * f * wider, y, z * f * wider);
      }
      p.needsUpdate = true;
      geo.computeVertexNormals();
    },
  };
}

/** Snow, up out of the ground and alive: one long arm of it, thick at the root, with a head to it like a wave's; or wound round
    somebody. */
const ARM = (() => {
  const [long, round] = [52, 14];
  const p: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= long; j++) for (let i = 0; i <= round; i++) p.push(i / round, j / long, 0);
  for (let j = 0; j < long; j++)
    for (let i = 0; i < round; i++) {
      const a = j * (round + 1) + i;
      idx.push(a, a + round + 1, a + 1, a + 1, a + round + 1, a + round + 2);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  return g;
})();
function snowarm(): Look {
  const own = { uP: { value: new THREE.Vector3() }, uTip: { value: new THREE.Vector3() }, uBow: { value: new THREE.Vector3() }, uWide: { value: 1 }, uGrown: { value: 0 }, uWound: { value: 0 }, uSeed: { value: 0 }, uT: { value: 0 }, uA: { value: 1 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: own, fog: false, side: THREE.DoubleSide,
    vertexShader: `
uniform vec3 uP, uTip, uBow;
uniform float uWide, uGrown, uWound, uSeed, uT;
varying vec3 vN;
varying vec3 vW;
varying float vAlong, vDip, vFar;
${NOISE}
vec3 way(float s) {
  if (uWound > 0.0) {
    float a = s * uWound * 6.2832 + uSeed * 2.1 + uT * 0.6;
    return uP + vec3(cos(a) * mix(uBow.x, uBow.z, s), s * uBow.y, sin(a) * mix(uBow.x, uBow.z, s));
  }
  float k = 1.0 - s;
  vec3 c = mix(uP, uTip, 0.45) + uBow;
  vec3 p = k * k * uP + 2.0 * k * s * c + s * s * uTip;
  // (It doesn't come straight: it's feeling its way.)
  float sway = s * (1.0 - s) * uWide * 1.6;
  return p + sway * vec3(sin(s * 7.0 - uT * 6.0 + uSeed), 0.6 * sin(s * 9.0 - uT * 5.0 + uSeed * 2.0), cos(s * 6.0 - uT * 5.5 + uSeed));
}
void main() {
  float s = position.y * uGrown;
  float a = position.x * 6.2832;
  vec3 at = way(s);
  vec3 t1 = normalize(way(s + 0.01) - way(s - 0.01));
  vec3 up = abs(t1.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 b = normalize(cross(t1, up));
  vec3 n = cross(b, t1);
  vec3 out1 = cos(a) * b + sin(a) * n;
  float e = position.y;
  // Thick where it leaves the ground, lean, and a head on it.
  float girth = uWound > 0.0 ? 0.72 + 0.28 * sin(s * 21.0) : mix(1.5, 0.62, smoothstep(0.0, 0.34, s));
  girth *= 1.0 + 0.75 * exp(-pow((e - 0.88) / 0.085, 2.0)) * (uWound > 0.0 ? 0.0 : 1.0);
  girth *= sqrt(max(0.0, 1.0 - pow(max(0.0, e - 0.9) / 0.1, 2.0)));
  // Lumps of it, running up toward the tip.
  float l1 = noise(vec2(position.x * 4.0 + uSeed * 7.0, s * 9.0 - uT * 2.6 + 60.0), 4.0) ;
  float l2 = noise(vec2(position.x * 11.0 + uSeed * 3.0, s * 26.0 - uT * 4.2 + 60.0), 11.0);
  vDip = l1 * 0.62 + l2 * 0.38;
  vec3 p = at + out1 * uWide * girth * (0.66 + 0.68 * vDip);
  vN = normalize(out1 + t1 * (l1 - 0.5) * 1.4 + b * (l2 - 0.5));
  vW = p;
  vAlong = e;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vFar = -mv.z;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `
uniform float uT, uA, uSeed, uGrown;
varying vec3 vN;
varying vec3 vW;
varying float vAlong, vDip, vFar;
${NOISE}
void main() {
  float g = noise(vW.xz * 5.0 + vW.y * vec2(4.0, -5.0) - uT * vec2(0.0, 1.5) + 80.0, 4096.0) * 0.6 + noise(vW.xy * 13.0 + vW.z * 9.0 + 200.0, 4096.0) * 0.4;
  // (Flying to powder at the head of it, and all of it when it's let go.)
  float whole = min(uA, 1.0) * 1.25 - 0.42 * smoothstep(0.86, 1.0, vAlong);
  if (g > whole) discard;
  vec3 n = normalize(vN);
  float lit = clamp(dot(n, normalize(vec3(0.35, 0.8, 0.3))) * 0.5 + 0.5, 0.0, 1.0);
  float deep = smoothstep(0.5, 0.24, vDip);
  vec3 col = mix(vec3(0.42, 0.56, 0.8), vec3(0.97, 0.985, 1.0), lit * (0.7 + 0.3 * g));
  // There's light down in the folds of it: that's what's alive.
  float pulse = 0.65 + 0.35 * sin(vAlong * 16.0 - uT * 9.0 + uSeed);
  col = mix(col, vec3(0.2, 0.68, 0.98), deep * 0.62);
  col += vec3(0.1, 0.55, 0.85) * deep * pulse * 0.55;
  vec3 eye = normalize(cameraPosition - vW);
  float rim = pow(1.0 - abs(dot(n, eye)), 3.0);
  col += vec3(0.3, 0.6, 0.9) * rim * 0.35;
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const m = new THREE.Mesh(ARM, mat);
  m.frustumCulled = false;
  return {
    obj: m,
    pose(pr: CutProp, t) {
      m.visible = pr.a > 0.02 && pr.h > 0.01;
      if (!m.visible) return;
      own.uP.value.set(pr.x, pr.y, pr.z);
      // (`ty` far under the ground: it's reaching for his fist, wherever that is.)
      if (pr.ty < -900) own.uTip.value.copy(HIS.r);
      else own.uTip.value.set(pr.tx, pr.ty, pr.tz);
      own.uBow.value.set(pr.nx, pr.ny, pr.nz);
      own.uWide.value = pr.r;
      own.uGrown.value = Math.min(1, pr.h);
      own.uWound.value = pr.k;
      own.uSeed.value = pr.m;
      own.uA.value = pr.a;
      own.uT.value = t;
    },
  };
}

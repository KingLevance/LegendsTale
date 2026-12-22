// What Mountainfall and Dancing Tempest (moves8.ts) are made of: a piece of the land torn out whole, the hammer grown huge
// and running with fire, a fan as tall as a tower, a flower drawn in wind, and blossom on the air. See cutaway.ts for
// what each kind's numbers mean. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import { ground, type PropKind } from './cutaway';
import { modelNow } from './models';
import { CRACK, NOISE } from './noise';
import type { Look } from './props2';

export function lookFor7(kind: PropKind): Look | null {
  if (kind === 'island') return island();
  if (kind === 'spike') return island(SPIRE);
  if (kind === 'veil') return veil();
  if (kind === 'rift') return rift();
  if (kind === 'maul') return maul();
  if (kind === 'greatfan') return greatfan();
  if (kind === 'bloom') return bloom();
  if (kind === 'blossom') return blossom();
  if (kind === 'foliage') return blossom(true);
  return null;
}

export const UP = new THREE.Vector3(0, 1, 0);
const a1 = new THREE.Vector3();
const a2 = new THREE.Vector3();
const a3 = new THREE.Vector3();
const q1 = new THREE.Quaternion();
const m1 = new THREE.Matrix4();
export const LAID: THREE.ShaderMaterialParameters = { fog: false, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor };
export const screen = (u: { value: unknown }, color: string) => (u.value as THREE.Color).set(color).convertLinearToSRGB();
export const chance = (i: number, k = 0) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Turf over earth over rock, in wedges: `color` where it's laid, `aWay` the wedge it's in, `aHot` how near its core. */
const LAND = (() => {
  const WEDGES = 9;
  const AROUND = 4;
  const pos: number[] = [];
  const col: number[] = [];
  const way: number[] = [];
  const hot: number[] = [];
  const turf = new THREE.Color('#5c9e2e');
  const earth = new THREE.Color('#5a3c22');
  const rock = new THREE.Color('#8b7d72');
  const deep = new THREE.Color('#5a4e48');
  // Down the outside: how far out, how deep, and what it's made of there.
  const rings: [number, number, THREE.Color][] = [[1, 0, turf], [1.03, -0.05, turf], [0.97, -0.16, earth], [0.8, -0.38, rock], [0.5, -0.66, rock], [0.22, -0.88, deep], [0.03, -1, deep]];
  const edge = (i: number) => (i / WEDGES) * Math.PI * 2 + (chance(i, 1) - 0.5) * 0.34;
  for (let w = 0; w < WEDGES; w++) {
    const from = edge(w);
    const to = edge((w + 1) % WEDGES);
    const end = to < from ? to + Math.PI * 2 : to; // (the last comes round to the first)
    const mid = (from + end) / 2;
    const at = (s: number, ring: number): [number, number, number] => {
      const a = from + ((end - from) * s) / AROUND;
      const n = (s === 0 ? w : s === AROUND ? (w + 1) % WEDGES : w * 7 + s + 40) * 11 + ring;
      const r = rings[ring][0] * (1 + (chance(n, 2) - 0.5) * (ring < 2 ? 0.1 : 0.26));
      return [Math.sin(a) * r, rings[ring][1] * (1 + (ring > 1 ? (chance(n, 3) - 0.5) * 0.3 : 0)), Math.cos(a) * r];
    };
    const tri = (p: [number, number, number][], c: THREE.Color, h: [number, number, number]) => {
      const f = 0.86 + 0.28 * chance(pos.length, 4);
      p.forEach((v, i) => {
        pos.push(...v);
        col.push(c.r * f, c.g * f, c.b * f);
        way.push(Math.sin(mid), Math.cos(mid));
        hot.push(h[i]);
      });
    };
    const heart: [number, number, number] = [0, 0.02, 0];
    for (let s = 0; s < AROUND; s++) {
      tri([heart, at(s, 0), at(s + 1, 0)], turf, [0, 0, 0]);
      for (let r = 0; r < rings.length - 1; r++) {
        const c = rings[r + 1][2];
        tri([at(s, r), at(s, r + 1), at(s + 1, r)], c, [0, 0, 0]);
        tri([at(s + 1, r), at(s, r + 1), at(s + 1, r + 1)], c, [0, 0, 0]);
      }
    }
    // (Where it's cracked from the next: molten.)
    for (const s of [0, AROUND]) for (let r = 0; r < rings.length - 1; r++) {
      const p: [number, number, number][] = [[0, rings[r][1], 0], at(s, r), at(s, r + 1)];
      const q: [number, number, number][] = [[0, rings[r][1], 0], at(s, r + 1), [0, rings[r + 1][1], 0]];
      tri(s ? p.reverse() : p, deep, [1, 1, 1]);
      tri(s ? q.reverse() : q, deep, [1, 1, 1]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col.map((c) => Math.pow(c, 1 / 2.2)), 3));
  g.setAttribute('aWay', new THREE.Float32BufferAttribute(way, 2));
  g.setAttribute('aHot', new THREE.Float32BufferAttribute(hot, 1));
  g.computeVertexNormals();
  return g;
})();

/** A spike of rock, standing: its foot across the ground, its point one up. */
const SPIRE = (() => {
  const SIDES = 7;
  const pos: number[] = [];
  const col: number[] = [];
  const low = new THREE.Color('#2c2320');
  const high = new THREE.Color('#6e6057');
  const rings: [number, number][] = [[1.15, -0.12], [0.95, 0.06], [0.74, 0.28], [0.56, 0.5], [0.34, 0.76], [0, 1]];
  const at = (s: number, r: number): [number, number, number] => {
    const i = (s % SIDES) * 9 + r;
    const a = (s / SIDES) * Math.PI * 2 + 0.25 * (chance(i, 21) - 0.5);
    const w = rings[r][0] * (0.82 + 0.4 * chance(i, 22));
    return [Math.sin(a) * w + 0.12 * rings[r][1], rings[r][1] + (r && r < rings.length - 1 ? 0.12 * (chance(i, 23) - 0.5) : 0), Math.cos(a) * w];
  };
  for (let s = 0; s < SIDES; s++) for (let r = 0; r < rings.length - 1; r++) for (const p of [[at(s, r), at(s + 1, r), at(s, r + 1)], [at(s + 1, r), at(s + 1, r + 1), at(s, r + 1)]]) {
    const f = 0.8 + 0.4 * chance(pos.length, 24);
    for (const v of p) {
      const k = Math.max(0, v[1]);
      pos.push(...v);
      col.push(...([['r'], ['g'], ['b']] as ['r' | 'g' | 'b'][]).map(([q]) => Math.pow((low[q] + (high[q] - low[q]) * k) * f, 1 / 2.2)));
    }
  }
  const g = new THREE.BufferGeometry();
  const n = pos.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aWay', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('aHot', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
  g.computeVertexNormals();
  return g;
})();

/** A piece of the land torn out whole; or a spike of it. */
function island(geo = LAND): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    side: THREE.DoubleSide,
    uniforms: { uHeat: { value: 0 }, uOpen: { value: 0 }, uDim: { value: 1 }, uSpire: { value: geo === SPIRE ? 1 : 0 }, uT: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: `
attribute vec2 aWay;
attribute float aHot;
attribute vec3 color;
uniform float uOpen, uHeat;
varying vec3 vC, vN, vP;
varying float vHot;
void main() {
  vec3 p = position;
  vec3 n = normal;
  vec3 way = vec3(aWay.x, 0.0, aWay.y);
  // (Coming apart: each wedge out from the middle, tipping over as it goes.)
  vec3 c = way * 0.55 + vec3(0.0, -0.3, 0.0);
  float a = uOpen * (0.9 + 0.5 * sin(aWay.x * 9.0));
  vec3 q = p - c;
  float along = dot(q, way);
  float rise = q.y;
  q += way * (along * (cos(a) - 1.0) + rise * sin(a)) + vec3(0.0, rise * (cos(a) - 1.0) - along * sin(a), 0.0);
  p = c + q + way * (0.012 * uHeat + uOpen * 1.15) + vec3(0.0, uOpen * (0.35 + 0.3 * sin(aWay.y * 7.0)), 0.0);
  vHot = aHot;
  vC = color;
  vP = position;
  vN = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,
    fragmentShader: `
varying vec3 vC, vN, vP;
varying float vHot;
uniform float uHeat, uT, uDim, uSpire;
uniform vec3 uC;
${NOISE}
${CRACK}
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float day = 0.42 + 0.5 * max(0.0, dot(n, normalize(vec3(0.35, 0.85, 0.3)))) + 0.12 * n.y;
  vec3 col = vC * day * uDim;
  // Cracks through the rock, lit from inside.
  float a = atan(vP.x, vP.z);
  float m = crack(vec2(a * 2.4 + 9.0, vP.y * mix(5.0, 4.0, uSpire)) + 0.25 * vec2(noise(vP.xy * 9.0 + 20.0, 4096.0), noise(vP.zy * 9.0 + 20.0, 4096.0)));
  float under = mix(step(vP.y, -0.06), 1.0 - smoothstep(0.25, 0.95, vP.y), uSpire);
  float vein = (1.0 - smoothstep(0.02, 0.07, m)) * under;
  col += uC * (1.0 - smoothstep(0.0, 0.3, m)) * under * uHeat * 0.3;
  float heat = clamp(vHot + vein, 0.0, 1.0) * uHeat;
  col = mix(col, mix(uC, vec3(1.0, 0.95, 0.7), 0.35 + 0.35 * sin(uT * 9.0 + vP.y * 14.0) * vHot), heat);
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.02;
      mesh.position.set(pr.x, pr.y, pr.z);
      mesh.quaternion.setFromUnitVectors(UP, a1.set(pr.nx, pr.ny, pr.nz).normalize()).multiply(q1.setFromAxisAngle(UP, pr.m));
      if (geo === SPIRE) {
        mesh.quaternion.setFromUnitVectors(UP, a1.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).normalize()).multiply(q1.setFromAxisAngle(UP, pr.m));
        mesh.scale.set(pr.r, pr.h, pr.r);
      } else mesh.scale.set(pr.r, pr.r * 0.72, pr.r).multiplyScalar(pr.a);
      const u = mat.uniforms;
      u.uT.value = t;
      u.uHeat.value = geo === SPIRE ? pr.k : pr.h;
      u.uOpen.value = geo === SPIRE ? 0 : pr.k;
      screen(u.uC, pr.color);
    },
  };
}

/** The caster's own hammer, any size: dark as slag, with fire running in the cracks of it. */
function maul(): Look {
  const src = modelNow('weapons')?.scene.getObjectByName('hammerGreat') as THREE.Mesh | undefined;
  const geo = src?.isMesh ? src.geometry : new THREE.BoxGeometry(0.3, 2, 0.3).translate(0, 1, 0);
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const long = bb.max.y - bb.min.y;
  const mat = new THREE.ShaderMaterial({
    fog: false,
    uniforms: { uT: { value: 0 }, uHeat: { value: 0 }, uLong: { value: 1 / long }, uC: { value: new THREE.Color() } },
    vertexShader: `
uniform float uLong;
varying vec3 vN, vP, vV;
void main() {
  vP = position * uLong;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
varying vec3 vN, vP, vV;
uniform float uT, uHeat;
uniform vec3 uC;
${NOISE}
${CRACK}
void main() {
  vec3 n = normalize(vN);
  vec3 b = abs(n);
  vec2 p = b.x > b.y && b.x > b.z ? vP.zy : b.y > b.z ? vP.xz : vP.xy;
  float head = smoothstep(0.6, 0.66, vP.y);
  float day = 0.4 + 0.55 * max(0.0, dot(n, normalize(vec3(0.35, 0.85, 0.3))));
  float rim = pow(1.0 - abs(dot(n, normalize(vV))), 2.5);
  float grain = noise(p * 26.0 + 40.0, 4096.0);
  vec3 col = mix(vec3(0.36, 0.23, 0.14), vec3(0.3, 0.28, 0.3), head) * (0.75 + 0.5 * grain) * day;
  float m = crack(p * 11.0 + 30.0 + 0.35 * grain);
  float pulse = 0.75 + 0.25 * sin(uT * 7.0 + vP.y * 20.0);
  float vein = 1.0 - smoothstep(0.03, 0.09, m);
  float halo = 1.0 - smoothstep(0.0, 0.3, m);
  float h = uHeat * mix(0.35, 1.0, head);
  col += uC * (halo * 0.55 * h * pulse + rim * 0.9 * uHeat);
  col = mix(col, mix(uC, vec3(1.0, 0.93, 0.62), 0.7), vein * h * pulse);
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const body = new THREE.Mesh(geo, mat);
  body.frustumCulled = false;
  const g = new THREE.Group();
  body.position.y = -bb.min.y;
  g.add(body);
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.02;
      a1.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      if (a1.lengthSq() < 1e-6) a1.set(0, 1, 0);
      a1.normalize();
      // (Its face toward (nx,ny,nz): the way it's swung.)
      a2.set(pr.nx, pr.ny, pr.nz).addScaledVector(a1, -(pr.nx * a1.x + pr.ny * a1.y + pr.nz * a1.z));
      if (a2.lengthSq() < 1e-5) a2.set(a1.y, a1.z, a1.x).cross(a1);
      a2.normalize();
      g.position.set(pr.x, pr.y, pr.z);
      g.quaternion.setFromRotationMatrix(m1.makeBasis(a2, a1, a3.crossVectors(a2, a1)));
      g.scale.setScalar((pr.r / long) * pr.a);
      mat.uniforms.uT.value = t;
      mat.uniforms.uHeat.value = pr.k;
      screen(mat.uniforms.uC, pr.color);
    },
  };
}

export const TUBE = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0);
/** A veil of light round someone: clear in the middle, brighter toward its sides, gone before it has an end. */
function veil(): Look {
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Color() } },
    vertexShader: `
varying vec2 vUv;
varying vec3 vN, vV;
void main() {
  vUv = uv;
  vec3 p = position;
  p.xz *= 1.0 + 0.22 * uv.y; // (opening a little as it goes up)
  vec4 w = modelMatrix * vec4(p, 1.0);
  vN = normalize(mat3(modelMatrix) * vec3(normal.x, 0.0, normal.z));
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
varying vec2 vUv;
varying vec3 vN, vV;
uniform float uT, uA;
uniform vec3 uC;
${NOISE}
void main() {
  float face = abs(dot(normalize(vN.xz), normalize(vV.xz))); // (1 in the middle of it, 0 at its outline)
  float side = smoothstep(0.0, 0.3, face) * (1.0 - smoothstep(0.3, 1.0, face));
  float up = vUv.y;
  float fade = smoothstep(0.0, 0.14, up) * pow(1.0 - up, 1.25);
  // Fine rays standing in it, and light climbing them.
  float ray = noise(vec2(vUv.x * 34.0, 3.0), 34.0);
  float climb = noise(vec2(vUv.x * 17.0, up * 5.0 - uT * 2.6), 17.0);
  float a = min(0.85, fade * (0.14 + 1.0 * side) * (0.45 + 1.3 * smoothstep(0.35, 0.75, ray) * (0.4 + climb))) * uA;
  gl_FragColor = vec4(mix(uC, vec3(1.0), 0.35 * side) * a, a * 0.5);
}`,
  });
  const mesh = new THREE.Mesh(TUBE, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01 && pr.h > 0.05;
      mesh.position.set(pr.x, pr.y, pr.z);
      mesh.scale.set(pr.r, pr.h, pr.r);
      mat.uniforms.uT.value = t;
      mat.uniforms.uA.value = pr.a;
      screen(mat.uniforms.uC, pr.color);
    },
  };
}

const RIFT_IN = 26;
const RIFT_ROUND = 72;
/** Cracks in the ground, burning: laid over it, however it lies. */
function rift(): Look {
  const pos = new Float32Array((RIFT_IN + 1) * (RIFT_ROUND + 1) * 3);
  const uv = new Float32Array((RIFT_IN + 1) * (RIFT_ROUND + 1) * 2);
  const index: number[] = [];
  for (let i = 0; i <= RIFT_IN; i++) for (let j = 0; j <= RIFT_ROUND; j++) {
    const n = i * (RIFT_ROUND + 1) + j;
    const a = (j / RIFT_ROUND) * Math.PI * 2;
    const r = (i / RIFT_IN) * 1.2;
    uv[n * 2] = Math.sin(a) * r;
    uv[n * 2 + 1] = Math.cos(a) * r;
    if (i < RIFT_IN && j < RIFT_ROUND) index.push(n, n + RIFT_ROUND + 1, n + 1, n + 1, n + RIFT_ROUND + 1, n + RIFT_ROUND + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(index);
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    polygonOffset: true,
    polygonOffsetFactor: -0.5,
    polygonOffsetUnits: -4,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uK: { value: 0 }, uRing: { value: 0 }, uYaw: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uK, uRing, uYaw;
uniform vec3 uC;
${NOISE}
${CRACK}
void main() {
  float r = length(vUv);
  float a = atan(vUv.x, vUv.y);
  vec2 bend = vec2(noise(vUv * 7.0 + 30.0, 4096.0), noise(vUv * 7.0 + 60.0, 4096.0)) - 0.5;
  // The ring, running round both ways from where it was struck; and the slabs inside it.
  float jag = 0.055 * (noise(vUv * 6.0 + 90.0, 4096.0) - 0.5) + 0.035 * (noise(vUv * 19.0 + 90.0, 4096.0) - 0.5);
  float ring = abs(r + jag - 1.0);
  float gone = abs(atan(sin(a - uYaw), cos(a - uYaw))) / 3.14159265; // (0 where it was struck)
  float ringOn = uRing * smoothstep(0.0, 0.04, uK * 1.6 - gone);
  float slab = crack(vUv * 3.4 + bend * 0.7 + 50.0);
  // From the hammer inwards; or, with no ring, out from the middle.
  float front = mix(uK * 1.25 - r, uK * 2.6 - 0.5 - length(vUv - vec2(sin(uYaw), cos(uYaw))), uRing);
  float on1 = smoothstep(0.0, 0.12, front) * (1.0 - smoothstep(mix(0.75, 0.97, uRing), mix(1.15, 1.0, uRing), r));
  float w = mix(0.036, 0.026, uRing) * mix(1.6, 0.6, clamp(r, 0.0, 1.0));
  float hot = max((1.0 - smoothstep(0.012, 0.03, ring)) * ringOn, (1.0 - smoothstep(w, w * 2.2, slab)) * on1);
  float halo = max((1.0 - smoothstep(0.0, 0.1, ring)) * ringOn, (1.0 - smoothstep(0.0, 0.32, slab)) * on1 * 0.7);
  float edge = max((1.0 - smoothstep(0.02, 0.05, ring)) * ringOn, (1.0 - smoothstep(w * 2.0, w * 4.0, slab)) * on1);
  float beat = 0.8 + 0.2 * sin(uT * 8.0 - r * 9.0);
  vec3 col = uC * halo * 0.5 * beat;
  col = mix(col, vec3(0.05, 0.02, 0.01), edge * 0.75);
  col = mix(col, mix(uC, vec3(1.0, 0.9, 0.55), 0.6) * beat, hot);
  gl_FragColor = vec4(col * uA, max(edge * 0.75, hot) * uA);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  let last = -1;
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01;
      if (!mesh.visible) {
        last = -1;
        return;
      }
      // (The ground's asked again now and then: it may have been broken since.)
      if (last < 0 || Math.abs(t - last) > 0.12) {
        last = t;
        for (let n = 0; n < pos.length / 3; n++) {
          const x = pr.x + uv[n * 2] * pr.r;
          const z = pr.z + uv[n * 2 + 1] * pr.r;
          pos[n * 3] = x;
          pos[n * 3 + 1] = ground(x, z) + 0.14;
          pos[n * 3 + 2] = z;
        }
        geo.attributes.position.needsUpdate = true;
      }
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uK.value = pr.k;
      u.uRing.value = pr.h;
      u.uYaw.value = pr.m;
      screen(u.uC, pr.color);
    },
  };
}

const FOLDS = 14;
/** A folding fan, as big as you like: sticks, and a painted leaf of wind. */
function greatfan(): Look {
  const geo = new THREE.PlaneGeometry(1, 1, FOLDS * 2, 10).translate(0.5, 0.5, 0);
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uOpen: { value: 1 }, uR: { value: 1 }, uGlow: { value: 0 }, uFloor: { value: 0 }, uC: { value: new THREE.Color() }, uX: { value: new THREE.Vector3() }, uY: { value: new THREE.Vector3() }, uZ: { value: new THREE.Vector3() }, uO: { value: new THREE.Vector3() } },
    vertexShader: `
uniform float uOpen, uR, uT;
uniform vec3 uX, uY, uZ, uO;
varying vec2 vUv;
varying float vLit, vY;
void main() {
  vUv = uv;
  float a = (uv.x - 0.5) * mix(0.05, 2.75, uOpen);
  float i = floor(uv.x * ${(FOLDS * 2).toFixed(1)} + 0.5);
  float zig = mod(i, 2.0) * 2.0 - 1.0;
  float out1 = uv.y * uR;
  float sway = 0.03 * sin(uT * 2.2 + uv.x * 5.0) * uv.y * uv.y * uR;
  vec3 p = uO + (uY * cos(a) + uX * sin(a)) * out1 + uZ * (zig * uR * 0.028 * uv.y * mix(1.6, 1.0, uOpen) + sway);
  vLit = zig;
  vY = p.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`,
    fragmentShader: `
varying vec2 vUv;
varying float vLit, vY;
uniform float uT, uA, uOpen, uGlow, uFloor;
uniform vec3 uC;
${NOISE}
void main() {
  float x = vUv.x * ${FOLDS.toFixed(1)};
  float y = vUv.y;
  float stick = abs(fract(x + 0.5) - 0.5) * y; // (as wide at the end as at the pin)
  float wood = (1.0 - smoothstep(0.075, 0.095, stick)) * step(0.02, y);
  float leaf = smoothstep(0.375, 0.385, y);
  if (vY < uFloor || (leaf < 0.5 && wood < 0.05)) discard;
  vec3 gold = vec3(0.86, 0.62, 0.27);
  // The leaf: deep at the pin and pale at the edge, wind painted on it in long blown lines, and blossom.
  vec3 deep = uC * 0.32;
  vec3 col = mix(deep, uC, smoothstep(0.38, 0.95, y));
  float blow = noise(vec2(vUv.x * 5.0 - uT * 0.5 + y * 2.0, y * 16.0 + 1.6 * sin(vUv.x * 9.0 + uT)), 4096.0);
  float line = 1.0 - smoothstep(0.0, 0.07, abs(blow - 0.5));
  col += mix(uC, vec3(1.0), 0.75) * line * 0.75;
  vec2 cell = vec2(vUv.x * 9.0 + 0.5, y * 7.0);
  vec2 id = floor(cell);
  vec2 f = fract(cell) - 0.5 - 0.22 * vec2(sin(id.x * 7.0 + id.y * 3.0), cos(id.y * 5.0 + id.x));
  float r = length(f);
  float petals = 0.15 + 0.07 * cos(atan(f.y, f.x) * 5.0 + id.x);
  float flower = (1.0 - smoothstep(petals - 0.03, petals, r)) * step(0.45, fract(sin(dot(id, vec2(12.9, 78.2))) * 437.5));
  col = mix(col, mix(vec3(1.0, 0.62, 0.78), vec3(1.0, 0.95, 0.9), smoothstep(0.12, 0.0, r)), flower * 0.95);
  col *= 0.86 + 0.16 * vLit;
  float hem = smoothstep(0.955, 0.962, y) + (1.0 - smoothstep(0.395, 0.402, y));
  col = mix(col, gold, clamp(hem, 0.0, 1.0));
  col = mix(mix(gold * 0.8, gold, vLit * 0.5 + 0.5), col, leaf);
  col = mix(col, gold * 0.9, wood * leaf * 0.35);
  col += (uC * 0.35 + 0.08) * uGlow * leaf;
  float a = mix(1.0, 0.93, leaf) * uA;
  gl_FragColor = vec4(col * a, a);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01 && pr.r > 0.05;
      const u = mat.uniforms;
      a1.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).normalize();
      a2.set(pr.nx, pr.ny, pr.nz).addScaledVector(a1, -(pr.nx * a1.x + pr.ny * a1.y + pr.nz * a1.z)).normalize();
      (u.uY.value as THREE.Vector3).copy(a1);
      (u.uZ.value as THREE.Vector3).copy(a2);
      (u.uX.value as THREE.Vector3).crossVectors(a1, a2);
      (u.uO.value as THREE.Vector3).set(pr.x, pr.y, pr.z);
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uOpen.value = pr.h;
      u.uR.value = pr.r;
      u.uGlow.value = pr.k;
      u.uFloor.value = pr.m;
      screen(u.uC, pr.color);
    },
  };
}

const STEPS = 420;
/** A flower drawn in wind. */
function bloom(): Look {
  // (Its line is `flowerAt` in moves8.ts, said again in the shader: change both.)
  const g = new THREE.Group();
  const pos: number[] = [];
  const index: number[] = [];
  const STRANDS = 3;
  for (let q = 0; q < STRANDS; q++) for (let i = 0; i <= STEPS; i++) {
    pos.push(i / STEPS, -1, q, i / STEPS, 1, q);
    const b = (q * (STEPS + 1) + i) * 2;
    if (i < STEPS) index.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uR: { value: 1 }, uTo: { value: 1 }, uFold: { value: 0 }, uN: { value: 5 }, uWide: { value: 0.3 }, uYaw: { value: 0 }, uO: { value: new THREE.Vector3() }, uC: { value: new THREE.Color() }, uC2: { value: new THREE.Color('#ff9cc6').convertLinearToSRGB() } },
    vertexShader: `
uniform float uT, uR, uTo, uFold, uN, uWide, uYaw;
uniform vec3 uO;
varying float vU, vS, vFar, vQ;
vec3 line(float u, float q) {
  float k = clamp(u, 0.0, 0.99999) * uN;
  float j = floor(k);
  float s = k - j;
  float far = sin(3.14159265 * s);
  float a = j * 2.0 / uN * 6.2831853 + uFold * far * 1.8 + uYaw;
  float outw = mix(far, 0.36 * sin(3.14159265 * 0.9 * far), uFold) * (1.0 + 0.05 * q);
  float side = (0.3 + 0.05 * q) * sin(6.2831853 * s) * (1.0 - 0.5 * uFold);
  float y = mix(0.14 * far, 1.05 * far, uFold) + 0.02 * q * sin(uT * 3.0 + u * 40.0);
  return uO + uR * vec3(sin(a) * outw + cos(a) * side, y, cos(a) * outw - sin(a) * side);
}
void main() {
  float u = position.x, q = position.z - 1.0;
  vec3 p = line(u, q);
  vec3 d = normalize(line(u + 0.0006, q) - line(u - 0.0006, q) + 1e-5);
  vec3 side = normalize(cross(cameraPosition - p, d));
  vU = u; vS = position.y; vQ = q;
  float s = fract(clamp(u, 0.0, 0.99999) * uN);
  vFar = sin(3.14159265 * s);
  float w = uWide * (q == 0.0 ? 1.0 : 0.4) * (0.45 + 0.55 * vFar);
  gl_Position = projectionMatrix * viewMatrix * vec4(p + side * position.y * w, 1.0);
}`,
    fragmentShader: `
varying float vU, vS, vFar, vQ;
uniform float uT, uA, uTo, uN;
uniform vec3 uC, uC2;
${NOISE}
void main() {
  if (vU > uTo) discard;
  float d = abs(vS);
  float head = smoothstep(uTo - 0.16, uTo, vU) * step(uTo, 0.999);
  float blow = noise(vec2(vU * uN * 9.0 - uT * 3.0 + vQ * 5.0, vS * 2.5 + vQ * 9.0), 4096.0);
  float core = 1.0 - smoothstep(0.08, 0.3, d);
  float body = (1.0 - smoothstep(0.25, 1.0, d)) * (0.35 + 0.8 * smoothstep(0.35, 0.75, blow));
  vec3 col = mix(uC, uC2, smoothstep(0.45, 1.0, vFar));
  float a = clamp(core * (0.55 + 0.45 * head) + body * 0.75, 0.0, 1.0) * uA * (vQ == 0.0 ? 1.0 : 0.6);
  gl_FragColor = vec4(mix(col, vec3(1.0), core * 0.75 + head * 0.25) * a, a * 0.75);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  g.add(mesh);
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01 && pr.k > 0;
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uR.value = pr.r;
      u.uTo.value = pr.k;
      u.uFold.value = pr.m;
      u.uN.value = pr.h;
      u.uYaw.value = pr.nx;
      u.uWide.value = pr.nz;
      (u.uO.value as THREE.Vector3).set(pr.x, pr.y, pr.z);
      screen(u.uC, pr.color);
    },
  };
}

const PETALS = 170;
/** Blossom on the air: petals turning about a place, or blown off along the wind. */
function blossom(leaves = false): Look {
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1, 1, 2);
  geo.index = quad.index;
  geo.setAttribute('position', quad.attributes.position);
  geo.setAttribute('uv', quad.attributes.uv);
  const seed = new Float32Array(PETALS * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = chance(i, 9);
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  geo.instanceCount = PETALS;
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    defines: leaves ? { LEAVES: 1 } : {},
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uR: { value: 1 }, uH: { value: 1 }, uTurn: { value: 0 }, uFar: { value: 0 }, uWind: { value: new THREE.Vector3() }, uO: { value: new THREE.Vector3() }, uC: { value: new THREE.Color() } },
    vertexShader: `
attribute vec4 aSeed;
uniform float uT, uR, uH, uTurn, uFar;
uniform vec3 uO, uWind;
varying vec2 vUv;
varying float vLit, vKind, vFade;
void main() {
  vUv = uv;
  float a = aSeed.x * 6.2831853 + uTurn * (0.7 + 0.6 * aSeed.y);
  float up = fract(aSeed.w + uT * 0.05 * (0.6 + aSeed.y));
  float r = uR * (0.18 + 0.82 * sqrt(aSeed.z)) * (0.9 + 0.1 * sin(uT * 1.7 + aSeed.w * 20.0));
  vec3 at = uO + vec3(sin(a) * r, up * uH + 0.25 * sin(uT * 1.9 + aSeed.x * 30.0), cos(a) * r);
  at += uWind * uFar * (0.35 + aSeed.y) + vec3(sin(a), aSeed.w * 0.8, cos(a)) * uFar * 0.22;
  // Turning over as it goes.
  float p = uT * (2.0 + 3.0 * aSeed.y) + aSeed.z * 40.0, q = uT * (1.3 + 2.0 * aSeed.x) + aSeed.w * 40.0;
  vec3 X = vec3(cos(p), sin(p) * sin(q), sin(p) * cos(q));
  vec3 Y = vec3(0.0, cos(q), -sin(q));
  vec3 n = cross(X, Y);
  float size = 0.2 + 0.2 * aSeed.y;
#ifdef LEAVES
  size *= 2.1;
#endif
  at += X * position.x * size * 0.72 + Y * position.y * size + n * (0.25 - uv.y * (1.0 - uv.y)) * size * 0.5;
  vLit = 0.72 + 0.3 * abs(n.y);
  vKind = aSeed.x;
  vFade = smoothstep(0.0, 0.08, up) * (1.0 - smoothstep(0.9, 1.0, up));
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`,
    fragmentShader: `
varying vec2 vUv;
varying float vLit, vKind, vFade;
uniform float uA;
uniform vec3 uC;
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
#ifdef LEAVES
  // (Oak leaves: lobed, a stalk to them, a rib down the middle; some of them further turned than others.)
  float lw = (0.52 + 0.16 * cos(p.y * 11.0)) * sqrt(max(0.0, 1.0 - p.y * p.y)) * (0.8 + 0.35 * p.y);
  float la = (1.0 - smoothstep(lw - 0.08, lw, abs(p.x))) * vFade * uA;
  if (la < 0.02) discard;
  vec3 lc = mix(uC, vKind < 0.5 ? uC * vec3(1.0, 0.62, 0.35) : mix(uC, vec3(1.0), 0.35), 0.75 * fract(vKind * 7.0));
  gl_FragColor = vec4(lc * vLit * (0.82 + 0.3 * smoothstep(0.0, 0.1, abs(p.x))), la);
  return;
#endif
  float w = 0.92 * sqrt(max(0.0, 1.0 - p.y * p.y)) * (0.72 + 0.28 * p.y);
  float notch = smoothstep(0.0, 0.05, abs(p.x) * 1.4 + 0.98 - p.y - 0.12);
  float a = (1.0 - smoothstep(w - 0.1, w, abs(p.x))) * notch * vFade * uA;
  if (a < 0.02) discard;
  vec3 col = vKind < 0.62 ? mix(vec3(1.0, 0.6, 0.77), vec3(1.0, 0.9, 0.94), vUv.y) : vKind < 0.82 ? vec3(1.0, 0.97, 0.95) : uC;
  gl_FragColor = vec4(col * vLit, a);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01;
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uR.value = pr.r;
      u.uH.value = pr.h;
      u.uTurn.value = pr.m;
      u.uFar.value = pr.k;
      (u.uWind.value as THREE.Vector3).set(pr.nx, pr.ny, pr.nz);
      (u.uO.value as THREE.Vector3).set(pr.x, pr.y, pr.z);
      screen(u.uC, pr.color);
    },
  };
}

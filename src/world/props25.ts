/* What Pyre Beast (pyrebeast.ts) is made of, besides its phoenix (phoenix.ts): the end of the day, a sea of cloud, feathers
   as tall as a house, the fire round something falling fast, and a wall of it going out over the field. See cutaway.ts for
   what each kind's numbers mean. (These shaders write the screen's own colours.) */
import * as THREE from 'three';
import { ground, type PropKind } from './cutaway';
import { NOISE } from './noise';
import { phoenix } from './phoenix';
import type { Look } from './props2';
import { chance, LAID } from './props7';

export const lookFor25 = (kind: PropKind): Look | null =>
  kind === 'phoenix' ? phoenix() : kind === 'firebird' ? phoenix(true) : kind === 'emberdusk' ? emberdusk() : kind === 'cloudsea' ? cloudsea() : kind === 'quills' ? quills() : kind === 'stoop' ? stoop() : kind === 'firewall' ? firewall() : null;

const TAU = Math.PI * 2;
/** Fire's colours, coolest first. */
const FIRE = `
vec3 blaze(float k) {
  vec3 c = mix(vec3(0.34, 0.02, 0.03), vec3(0.93, 0.15, 0.03), smoothstep(0.0, 0.3, k));
  c = mix(c, vec3(1.0, 0.47, 0.07), smoothstep(0.22, 0.52, k));
  c = mix(c, vec3(1.0, 0.8, 0.27), smoothstep(0.48, 0.78, k));
  return mix(c, vec3(1.0, 0.97, 0.84), smoothstep(0.76, 1.0, k));
}`;

// ---------------------------------------------------------------------------------------------------- the end of the day

function emberdusk(): Look {
  const own = { uT: { value: 0 }, uA: { value: 0 }, uSun: { value: new THREE.Vector3(0, 0, 1) }, uHole: { value: new THREE.Vector4(0, 1, 0, 0) }, uOver: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.BackSide,
    uniforms: own,
    vertexShader: `
varying vec3 vD;
void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 40.0, 1.0); gl_Position.z = gl_Position.w * 0.99995; }`,
    fragmentShader: `
varying vec3 vD;
uniform float uT, uA, uOver;
uniform vec3 uSun;
uniform vec4 uHole;
${NOISE}
${FIRE}
void main() {
  vec3 d = normalize(vD);
  float up1 = max(d.y, 0.0);
  float toward = 0.5 + 0.5 * dot(normalize(d.xz + 0.0001), normalize(uSun.xz));
  toward *= toward;
  // Embers at the edge of the world, plum over that, and night coming on at the top.
  vec3 c = mix(mix(vec3(0.52, 0.29, 0.38), vec3(0.98, 0.58, 0.32), toward), mix(vec3(0.3, 0.17, 0.33), vec3(0.66, 0.31, 0.36), toward), smoothstep(0.0, 0.2, up1));
  c = mix(c, vec3(0.13, 0.085, 0.23), smoothstep(0.1, 0.62, up1));
  float s = acos(clamp(dot(d, uSun), -1.0, 1.0));
  c += vec3(0.8, 0.45, 0.2) * (0.5 * exp(-s * 5.5) + 0.16 * exp(-s * 1.9));
  float wide = mix(0.06, 0.13, uOver);
  float disc = 1.0 - smoothstep(wide * 0.96, wide * 1.04, s);
  c = mix(c, vec3(1.0, 0.9, 0.66), disc);
  if (uOver > 0.5) {
    // Over the clouds: a few stars, and long high wisps.
    vec2 cell = vec2(atan(d.x, d.z) * 34.0, asin(clamp(d.y, -1.0, 1.0)) * 34.0), id = floor(cell);
    float h = hash(id + 7.0);
    c += vec3(1.0, 0.9, 0.8) * step(0.86, h) * (1.0 - smoothstep(0.02, 0.09, length(fract(cell) - 0.5))) * smoothstep(0.25, 0.6, d.y) * (0.4 + 0.3 * sin(uT * 2.0 + h * 80.0));
    float wisp = noise(vec2(atan(d.x, d.z) * 2.2 + 9.0, d.y * 15.0 + 3.0), 4096.0) * 0.6 + noise(vec2(atan(d.x, d.z) * 7.0 + 20.0, d.y * 41.0), 4096.0) * 0.4;
    c += vec3(0.9, 0.5, 0.36) * smoothstep(0.52, 0.85, wisp) * smoothstep(0.04, 0.14, d.y) * (1.0 - smoothstep(0.3, 0.55, d.y)) * (0.16 + 0.5 * toward);
  } else if (d.y > 0.0) {
    // Under them: a roof of cloud, its ribs lit from beneath.
    vec2 q = d.xz / (d.y + 0.1) * 1.7 + vec2(uT * 0.025, 40.0);
    float n1 = noise(q, 4096.0), n2 = noise(q * 2.3 + 11.0, 4096.0), n3 = noise(q * 5.4 + n1 * 1.5, 4096.0);
    float thick = 0.55 * n1 + 0.29 * n2 + 0.16 * n3;
    float roof = smoothstep(0.3, 0.52, thick) * smoothstep(0.03, 0.2, d.y);
    float rib = smoothstep(0.62, 0.36, thick) + 0.5 * (n3 - 0.5);
    vec3 cloud = mix(vec3(0.15, 0.09, 0.18), mix(vec3(0.5, 0.23, 0.3), vec3(1.0, 0.5, 0.25), toward), clamp(rib, 0.0, 1.0) * (1.0 - 0.6 * up1));
    c = mix(c, cloud, roof * 0.9);
    // Something bright over it, coming; and it burns open.
    if (uHole.w > 0.0) {
      float a = acos(clamp(dot(d, uHole.xyz), -1.0, 1.0));
      float open = max(0.0, uHole.w - 0.25) * 0.3;
      c += vec3(0.85, 0.36, 0.1) * exp(-a * (7.5 - 3.5 * min(1.0, uHole.w))) * min(1.0, uHole.w * 1.8) * (0.35 + 0.75 * thick);
      float rim = open * (0.72 + 0.6 * n2 + 0.25 * n3) - a;
      c = mix(c, mix(vec3(1.0, 0.6, 0.2), vec3(0.98, 0.72, 0.42), smoothstep(0.0, 0.12, rim)), smoothstep(-0.01, 0.02, rim) * step(0.001, open));
      c += vec3(1.0, 0.42, 0.08) * (1.0 - smoothstep(0.0, 0.05, abs(rim))) * step(0.001, open);
      // (Its light in shafts, down from there.)
      float around = atan(dot(d, normalize(cross(uHole.xyz, vec3(0.0, 0.0, 1.0)))), dot(d, normalize(cross(uHole.xyz, vec3(1.0, 0.0, 0.0)))));
      c += vec3(1.0, 0.6, 0.24) * smoothstep(0.5, 0.9, noise(vec2(around * 5.0 + 20.0, uT * 0.4), 4096.0)) * exp(-a * 2.6) * min(1.0, open * 3.0) * 0.6;
    }
  }
  gl_FragColor = vec4(min(c, vec3(1.2)) * uA, uA);
}`,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), mat);
  ball.frustumCulled = false;
  ball.renderOrder = -9;
  return {
    obj: ball,
    pose(pr, t) {
      ball.visible = pr.a > 0.01;
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      own.uSun.value.set(pr.nx, 0.1, pr.nz).normalize();
      own.uHole.value.set(pr.tx, pr.ty, pr.tz, 0).normalize().setW(pr.k);
      own.uOver.value = pr.m;
    },
  };
}

// ------------------------------------------------------------------------------------------------------ the sea of cloud

const SEA = `
uniform float uT;
uniform vec4 uAt; // where it's lit from beneath (x, z), how brightly, and how wide it's open there
float heap(vec2 p) {
  float a = abs(2.0 * noise(p * 0.052 + vec2(uT * 0.012, 60.0), 4096.0) - 1.0);
  float b = abs(2.0 * noise(p * 0.13 + vec2(90.0, uT * 0.02 + 20.0), 4096.0) - 1.0);
  float c = abs(2.0 * noise(p * 0.31 + vec2(30.0 - uT * 0.03, 70.0), 4096.0) - 1.0);
  float r = length(p - uAt.xy);
  float dome = 5.0 * uAt.z * exp(-r * r / 60.0) * (1.0 - min(1.0, uAt.w));
  float pit = uAt.w > 0.0 ? 11.0 * min(1.0, uAt.w / 3.0) * exp(-pow(r / (uAt.w + 2.0), 2.0)) - 2.2 * exp(-pow((r - uAt.w * 1.5 - 2.5) / 2.6, 2.0)) : 0.0;
  return 6.5 * a + 3.0 * b + 1.1 * c - 4.0 + dome - pit;
}`;
function cloudsea(): Look {
  const [rings, spokes, out] = [58, 84, 320];
  const at: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= rings; i++)
    for (let j = 0; j < spokes; j++) {
      const r = i < 38 ? (i / 38) * 46 : 46 + (out - 46) * ((i - 38) / (rings - 38)) ** 1.7;
      const a = ((j + (i % 2) / 2) / spokes) * TAU;
      at.push(Math.cos(a) * r, 0, Math.sin(a) * r);
      if (i === rings) continue;
      const [p, q] = [i * spokes + j, i * spokes + ((j + 1) % spokes)];
      if (i % 2) index.push(p, q + spokes, p + spokes, p, q, q + spokes);
      else index.push(p, q, p + spokes, q, q + spokes, p + spokes);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setIndex(index);
  const own = { uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3() }, uAt: { value: new THREE.Vector4() } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    depthWrite: true,
    uniforms: own,
    vertexShader: `
uniform vec3 uC;
varying vec3 vW;
${NOISE}
${SEA}
void main() {
  vec3 p = position + uC;
  p.y += heap(p.xz);
  vW = p;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9999); // (never past the furthest the lens sees)
}`,
    fragmentShader: `
varying vec3 vW;
uniform float uA;
uniform vec3 uSun, uC;
${NOISE}
${SEA}
void main() {
  vec3 v = cameraPosition - vW;
  float far = length(v);
  v /= far;
  float e = 0.35 + far * 0.012;
  float h0 = heap(vW.xz), hx = heap(vW.xz + vec2(e, 0.0)), hz = heap(vW.xz + vec2(0.0, e));
  vec3 n = normalize(vec3(h0 - hx, e * 1.15, h0 - hz));
  float lit = dot(n, normalize(uSun + vec3(0.0, 0.16, 0.0)));
  float high = smoothstep(-3.5, 5.0, h0);
  // Rose and plum in the hollows, gold where the sun gets to it, and brightest along the edges with the sun behind.
  vec3 c = mix(vec3(0.24, 0.16, 0.34), vec3(0.62, 0.38, 0.46), high * 0.75 + 0.2 * n.y);
  c = mix(c, vec3(1.0, 0.75, 0.54), smoothstep(-0.05, 0.75, lit) * (0.3 + 0.6 * high));
  float back1 = pow(max(0.0, dot(-v, uSun)), 5.0);
  c += vec3(0.9, 0.5, 0.26) * pow(1.0 - max(0.0, dot(n, v)), 2.0) * (0.1 + 0.6 * back1);
  // Lit up from beneath.
  float r = length(vW.xz - uAt.xy);
  c += vec3(1.0, 0.52, 0.12) * uAt.z * exp(-r * 0.13) * (0.5 + 0.8 * (1.0 - high));
  c = mix(c, vec3(1.0, 0.86, 0.5), clamp(uAt.z * 1.2 * exp(-r * r / 30.0), 0.0, 0.9));
  if (uAt.w > 0.0) { // (burnt through, its edge alight)
    float edge = uAt.w * (0.8 + 0.5 * noise(vW.xz * 0.35 + 50.0, 4096.0)) - r;
    c = mix(c, vec3(0.2, 0.08, 0.14), smoothstep(-1.0, 1.4, edge) * 0.85);
    c += vec3(1.0, 0.5, 0.14) * exp(-abs(edge) * 1.3) * min(1.0, uAt.w * 0.4);
  }
  vec3 haze = mix(vec3(0.52, 0.29, 0.38), vec3(1.0, 0.62, 0.35), pow(0.5 + 0.5 * dot(normalize(-v.xz), normalize(uSun.xz)), 2.0));
  c = mix(c, haze, smoothstep(60.0, 300.0, far));
  gl_FragColor = vec4(min(c, vec3(1.15)) * uA, uA);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -6;
  // The inside of it, before the lens as it goes through.
  const inside = { uT: own.uT, uK: { value: 0 }, uHot: { value: 0 } };
  const murk = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      ...LAID,
      depthTest: false,
      uniforms: inside,
      vertexShader: `
varying vec2 vUv;
void main() { vUv = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `
varying vec2 vUv;
uniform float uT, uK, uHot;
${NOISE}
void main() {
  vec2 q = vUv * vec2(2.0, 1.0);
  float n = 0.6 * noise(q * 1.5 + vec2(30.0, 60.0 - uT * 9.0), 4096.0) + 0.4 * noise(q * 3.7 + vec2(60.0, 90.0 - uT * 16.0), 4096.0);
  float a = clamp(uK * 1.7 - 0.7 * n, 0.0, 1.0);
  vec3 c = mix(vec3(0.62, 0.27, 0.27), vec3(1.0, 0.72, 0.4), clamp(n + uHot * exp(-dot(q, q) * 0.8), 0.0, 1.0));
  gl_FragColor = vec4(c * a, a);
}`,
    }),
  );
  murk.frustumCulled = false;
  murk.renderOrder = 60;
  const g = new THREE.Group();
  g.add(mesh, murk);
  return {
    obj: g,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01;
      murk.visible = pr.m > 0.01;
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      own.uC.value.set(pr.x, pr.y, pr.z);
      own.uSun.value.set(pr.nx, 0.13, pr.nz).normalize();
      own.uAt.value.set(pr.tx, pr.tz, pr.k, pr.h);
      inside.uK.value = pr.m;
      inside.uHot.value = pr.k;
    },
  };
}

// ------------------------------------------------------------------------------------------- feathers as tall as a house

const QUILLS = 26;
function quills(): Look {
  // One, standing on its point: along +y, across x, curling back.
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const rows = 12;
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= 4; j++) {
      const [y, x] = [i / rows, j / 2 - 1];
      pos.push(x * 0.115, y, 0.16 * y * y - 0.05 * x * x);
      uv.push(x, y);
      if (i < rows && j < 4) index.push(i * 5 + j, i * 5 + j + 1, i * 5 + j + 5, i * 5 + j + 1, i * 5 + j + 6, i * 5 + j + 5);
    }
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  const place = new THREE.InstancedBufferAttribute(new Float32Array(QUILLS * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const how = new THREE.InstancedBufferAttribute(new Float32Array(QUILLS * 4), 4);
  for (let i = 0; i < QUILLS; i++) {
    // (When it lands; how tall for the rest; how far it leans; and a number of its own.)
    const inRing = i < 16;
    how.setXYZW(i, inRing ? 0.055 * ((i * 7) % 16) : 0.2 + 0.09 * (i - 16), inRing ? 0.85 + 0.35 * chance(i, 1) : 0.35 + 0.35 * chance(i, 1), 0.08 + 0.2 * chance(i, 2), chance(i, 3));
  }
  geo.setAttribute('aPlace', place);
  geo.setAttribute('aHow', how);
  const own = { uT: { value: 0 }, uA: { value: 1 }, uH: { value: 0 }, uTall: { value: 6 }, uC: { value: new THREE.Vector3() }, uGone: { value: 0 }, uHot: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    depthWrite: true,
    uniforms: own,
    vertexShader: `
attribute vec4 aPlace, aHow;
uniform float uT, uH, uTall;
uniform vec3 uC;
varying vec2 vUv;
varying float vOwn, vFell;
varying vec3 vN, vV;
void main() {
  vUv = uv;
  vOwn = aHow.w;
  float since = uH - aHow.x;
  float tall = uTall * aHow.y;
  vec3 p = position * tall;
  p.x *= 1.0 + 0.25 * aHow.w;
  // (Down like a dart, and it stands there shuddering.)
  float hum = since > 0.0 ? 0.1 * exp(-since * 5.0) * sin(since * 38.0) : 0.0;
  float lean = -aHow.z + hum * uv.y;
  p.yz = vec2(p.y * cos(lean) - p.z * sin(lean), p.y * sin(lean) + p.z * cos(lean));
  float a = aPlace.w;
  vec3 w = vec3(p.x * cos(a) + p.z * sin(a), p.y, p.z * cos(a) - p.x * sin(a)) + aPlace.xyz;
  float fall = max(0.0, -since);
  vFell = fall;
  w.y += fall * 62.0 - 0.09 * tall;
  vN = normalize(vec3(sin(a), 0.3, cos(a)) + 0.6 * uv.x * vec3(cos(a), 0.0, -sin(a)));
  vV = cameraPosition - w;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`,
    fragmentShader: `
varying vec2 vUv;
varying float vOwn, vFell;
varying vec3 vN, vV;
uniform float uT, uA, uGone, uHot;
${NOISE}
${FIRE}
void main() {
  if (vFell > 0.45) discard;
  float x = abs(vUv.x), y = vUv.y;
  // A quill, bare at the foot; barbs swept up either side of it, parting here and there.
  float vane = smoothstep(0.1, 0.3, y);
  float barb = y * 34.0 - x * 7.0 + vUv.x * 2.0;
  float torn = smoothstep(0.7, 0.78, noise(vec2(vUv.x > 0.0 ? 9.0 : 3.0, (y - x * 0.18) * 9.0 + vOwn * 30.0), 4096.0));
  float edge = vane * 0.96 * pow(sin(3.14159 * pow(clamp(y * 0.93 + 0.05, 0.0, 1.0), 0.75)), 0.45) - 0.12 * noise(vec2(barb, vOwn * 9.0), 4096.0) - torn * 0.5 * x;
  float shaft = 0.1 * (1.0 - 0.75 * y);
  if (x > max(edge, shaft)) discard;
  float n = 0.6 * noise(vec2(vUv.x * 2.0 + vOwn * 20.0, y * 5.0 - uT * 1.7), 4096.0) + 0.4 * noise(vec2(vUv.x * 5.0 + vOwn * 40.0, y * 13.0 - uT * 3.4), 4096.0);
  if (uGone > 0.0) {
    float left = 1.05 - uGone * 1.3 + 0.35 * (n - 0.5) - 0.3 * y;
    if (left < 0.0) discard;
  }
  float line = 0.5 + 0.5 * sin(barb * 6.2832);
  float eye = length(vec2(vUv.x * 0.42, (y - 0.78) * 2.3));
  float hot = 0.36 - 0.24 * y + 0.13 * line + 0.55 * (n - 0.45) + 0.26 * smoothstep(0.75, 1.0, x / max(edge, 0.05)) + 0.3 * uHot;
  hot += 0.35 * (1.0 - smoothstep(0.1, 0.16, abs(eye - 0.17))) - 0.35 * (1.0 - smoothstep(0.05, 0.12, eye));
  vec3 c = blaze(clamp(hot, 0.0, 1.0));
  c = mix(c, vec3(1.0, 0.93, 0.7), (1.0 - smoothstep(shaft * 0.55, shaft, x)) * 0.9);
  float f = abs(dot(normalize(vN), normalize(vV)));
  c *= 0.62 + 0.42 * f;
  gl_FragColor = vec4(min(c, vec3(1.15)) * uA, uA);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  let set = false;
  return {
    obj: mesh,
    pose(pr, t, camera, cut) {
      void camera;
      mesh.visible = pr.a > 0.01;
      if (!mesh.visible) {
        set = false;
        return;
      }
      if (!set) {
        set = true;
        for (let i = 0; i < QUILLS; i++) {
          // (The ring's open toward the lens, or it'd be all anyone saw of it.)
          const inRing = i < 16;
          const a = inRing ? cut.yaw + 2.2 * ((i / 15) * 2 - 1) : cut.yaw + 2.7 * (chance(i, 6) * 2 - 1);
          const r = pr.r * (inRing ? 1 + 0.1 * (chance(i, 4) - 0.5) : 1.35 + 0.9 * chance(i, 5));
          const [x, z] = [pr.x + Math.sin(a) * r, pr.z + Math.cos(a) * r];
          place.setXYZW(i, x, ground(x, z), z, a + (chance(i, 7) - 0.5) * 0.7);
        }
        place.needsUpdate = true;
      }
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      own.uH.value = pr.h;
      own.uTall.value = pr.ty - pr.y;
      own.uGone.value = pr.k;
      own.uHot.value = pr.m;
    },
  };
}

// ---------------------------------------------------------------------------------------- the fire round what's falling

function stoop(): Look {
  // (Its nose at nought, and back along +y: rounded, and drawn out to nothing.)
  const shape: THREE.Vector2[] = [];
  for (let i = 0; i <= 26; i++) {
    const y = (i / 26) ** 1.6;
    shape.push(new THREE.Vector2(Math.max(0.0001, 1.0 * Math.pow(y * 9, 0.5) * Math.exp(-y * 2.6) * 0.62 + 0.05 * y), y));
  }
  const geo = new THREE.LatheGeometry(shape, 26);
  const own = { uT: { value: 0 }, uA: { value: 1 }, uHot: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
varying vec2 vUv;
varying vec3 vN, vV;
uniform float uT;
${NOISE}
void main() {
  vUv = vec2(uv.x, position.y);
  vec3 p = position;
  float n = noise(vec2(uv.x * 9.0, p.y * 7.0 - uT * 9.0 + 200.0), 9.0) - 0.5;
  p.xz *= 1.0 + n * (0.2 + 1.3 * p.y);
  vec4 w = modelMatrix * vec4(p, 1.0);
  vN = normalize(mat3(modelMatrix) * vec3(normal.x, normal.y * 0.1, normal.z));
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
varying vec2 vUv;
varying vec3 vN, vV;
uniform float uT, uA, uHot;
${NOISE}
${FIRE}
void main() {
  float y = vUv.y;
  float n = 0.6 * noise(vec2(vUv.x * 12.0, y * 5.0 - uT * 7.0 + 300.0), 12.0) + 0.4 * noise(vec2(vUv.x * 30.0, y * 10.0 - uT * 13.0 + 500.0), 30.0);
  float face = abs(dot(normalize(vN), normalize(vV)));
  float a = smoothstep(0.02, 0.75, face) * smoothstep(0.25 + 0.5 * y, 0.6 + 0.45 * y, n + 0.35 * (1.0 - y)) * (1.0 - smoothstep(0.55, 1.0, y));
  a = max(a, (1.0 - smoothstep(0.0, 0.05, y)) * 0.9);
  vec3 c = blaze(clamp(0.95 - 1.0 * y + 0.55 * (n - 0.5) + 0.3 * uHot, 0.0, 1.0));
  gl_FragColor = vec4(c * a * uA, a * 0.45 * uA);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  const up1 = new THREE.Vector3(0, 1, 0);
  const way = new THREE.Vector3();
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01;
      if (!mesh.visible) return;
      way.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      const long = Math.max(0.01, way.length());
      mesh.position.set(pr.x, pr.y, pr.z);
      mesh.quaternion.setFromUnitVectors(up1, way.divideScalar(long));
      mesh.scale.set(pr.r, long, pr.r);
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      own.uHot.value = pr.k;
    },
  };
}

// --------------------------------------------------------------------------------------- a wall of it, going out from it

const ROUND = 72;
function firewall(): Look {
  // (Three rows: its foot, its shoulder, and its top, leaning out over what's ahead of it.)
  const rows = [0, 0.3, 0.65, 1];
  const pos: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= ROUND; i++)
    for (const y of rows) {
      const a = (i / ROUND) * TAU;
      pos.push(Math.sin(a), y, Math.cos(a));
    }
  const n = rows.length;
  for (let i = 0; i < ROUND; i++)
    for (let j = 0; j < n - 1; j++) {
      const p = i * n + j;
      index.push(p, p + n, p + 1, p + 1, p + n, p + n + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const foot = new THREE.BufferAttribute(new Float32Array((ROUND + 1) * n), 1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aFoot', foot);
  geo.setIndex(index);
  const own = { uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Vector3() }, uR: { value: 1 }, uTall: { value: 1 }, uLate: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
attribute float aFoot;
varying vec3 vP;
varying float vNear, vFace;
uniform vec3 uC;
uniform float uR, uTall;
void main() {
  vP = position;
  float lean = uTall * (0.5 * position.y * position.y - 0.25 * position.y);
  vec3 w = vec3(uC.x + position.x * (uR + lean), aFoot + position.y * uTall - 0.3, uC.z + position.z * (uR + lean));
  vNear = smoothstep(1.5, 9.0, length(cameraPosition - w)); // (never a sheet of it over the lens)
  vec2 to = cameraPosition.xz - w.xz;
  vFace = abs(dot(normalize(to), position.xz)); // (and thinning out where it turns away from it)
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`,
    fragmentShader: `
varying vec3 vP;
varying float vNear, vFace;
uniform float uT, uA, uR, uTall, uLate;
${NOISE}
${FIRE}
void main() {
  // (As many tongues to the metre however far round it's got.)
  float a = atan(vP.x, vP.z) / 6.2831853 + 0.5, y = vP.y;
  float round1 = floor(max(8.0, uR * 1.6 / max(1.0, uTall * 0.35)));
  float q = a * round1;
  float n1 = noise(vec2(q, y * 1.5 - uT * 1.9 + 300.0), round1);
  float n2 = noise(vec2(q * 2.0 + n1, y * 3.2 - uT * 4.2 + 600.0), round1 * 2.0);
  float n3 = noise(vec2(q * 5.0, y * 6.5 - uT * 7.5 + 900.0), round1 * 5.0);
  float n = 0.5 * n1 + 0.32 * n2 + 0.18 * n3;
  float f = n * 1.35 + 0.42 - y * 1.12 - uLate * 0.95 - 0.9 * (1.0 - smoothstep(0.0, 0.62, vFace));
  if (f < 0.0) discard;
  float s = smoothstep(0.0, 0.2, f) * vNear;
  vec3 c = blaze(clamp(0.18 + f * 1.05 + 0.25 * (n3 - 0.5), 0.0, 1.0));
  gl_FragColor = vec4(c * s * uA, s * 0.78 * uA);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01;
      if (!mesh.visible) return;
      for (let i = 0; i <= ROUND; i++) {
        const a = (i / ROUND) * TAU;
        const g = i === ROUND ? foot.array[0] : ground(pr.x + Math.sin(a) * pr.r, pr.z + Math.cos(a) * pr.r);
        for (let j = 0; j < n; j++) foot.array[i * n + j] = g;
      }
      foot.needsUpdate = true;
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      own.uC.value.set(pr.x, pr.y, pr.z);
      own.uR.value = pr.r;
      own.uTall.value = pr.h;
      own.uLate.value = pr.k;
    },
  };
}

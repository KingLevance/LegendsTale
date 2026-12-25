/* Pyre Beast's phoenix, drawn (pyrebeast.ts; phoenixway.ts says how it's holding itself). One model does for all of them:
   the one that's ridden, the little one, and the vast one of fire. It's bent on the graphics chip, every feather of it, and
   it burns: fire runs out along its feathers, a skin of flame streams off it, and longer tongues off the edges of its wings
   and its tail. Three draws, whatever its size. (These shaders write the screen's own colours.) */
import * as THREE from 'three';
import { solid } from './meshy';
import { NOISE } from './noise';
import { type BirdPose, birdPose } from './phoenixway';
import type { Look } from './props2';
import { chance, LAID } from './props7';

/** The model standing up, wings spread, facing +z, four across; its middle, between the shoulders, at nought. */
const MIDDLE = [0, 0.35, 0.3];

/** Where a point of it goes (and which way it faces), by how it's holding itself. Its wings close like fans about the
 *  shoulder, bend along their length, and beat with the tips behind; its tail follows; its head's lifted on its neck; and
 *  the whole of it is laid along the air. */
const BEND = `
uniform vec4 uBeat; // how far through a beat (radians), how deep, how high held, how curled
uniform vec4 uForm; // laid back, shut, head lifted, lying down
void bend(inout vec3 p, inout vec3 n) {
  float ax = abs(p.x), sg = p.x < 0.0 ? -1.0 : 1.0;
  float inner = mix(-0.06, 0.29, smoothstep(0.2, 0.6, p.y));
  float w = smoothstep(inner + 0.26, inner + 0.68, ax) * smoothstep(-0.47, -0.27, p.y);
  float body = 1.0 - w;
  float phase = uBeat.x, amp = uBeat.y;
  if (w > 0.0) {
    vec2 q = vec2(ax - 0.26, p.y - 0.07);
    float r = length(q), a = atan(q.y, q.x);
    float to = mix(a - uForm.x, -1.42 + (a - 0.85) * 0.2, uForm.y);
    float turn = (to - a) * w;
    float r1 = r * (1.0 - 0.1 * uForm.y * w);
    vec2 o = vec2(cos(a + turn), sin(a + turn)) * r1;
    n.xy = vec2(n.x * sg, n.y);
    n.xy = vec2(n.x * cos(turn) - n.y * sin(turn), n.x * sin(turn) + n.y * cos(turn));
    float l = max(0.0, o.x);
    float c = uBeat.w - 0.45 * amp * cos(phase);
    float half1 = c * l * 0.5;
    float chord = l * (abs(half1) < 0.001 ? 1.0 : sin(half1) / half1);
    float up1 = (uBeat.z + amp * sin(phase)) * w;
    float mid = up1 + half1, end = up1 + c * l * w;
    float x = 0.26 + min(o.x, 0.0) + chord * cos(mid) + p.z * sin(end);
    float z = p.z * cos(end) - chord * sin(mid);
    p = vec3(sg * x, 0.07 + o.y, z);
    n = vec3(sg * (n.x * cos(end) + n.z * sin(end)), n.y, n.z * cos(end) - n.x * sin(end));
  }
  // The tail: swaying, lifting and falling after the wings, and drawn together when it's shut.
  float d = max(0.0, -0.45 - p.y) * body;
  p.x *= 1.0 - 0.5 * uForm.y * smoothstep(0.0, 0.6, d);
  p.x += 0.13 * d * sin(phase * 0.5 - d * 1.6);
  p.z += (0.05 + 0.25 * amp) * d * sin(phase - 0.9 - d * 1.5);
  // Its head, on its neck.
  float hk = smoothstep(0.12, 0.72, p.y) * body;
  float ha = uForm.z * hk;
  vec2 h = vec2(p.y - 0.2, p.z);
  if (hk > 0.0) {
    p.y = 0.2 + h.x * cos(ha) + h.y * sin(ha);
    p.z = h.y * cos(ha) - h.x * sin(ha);
    n.yz = vec2(n.y * cos(ha) + n.z * sin(ha), n.z * cos(ha) - n.y * sin(ha));
  }
  p.z += 0.07 * amp * sin(phase); // (down as they come down on the air, or it'd have no weight)
  float cp = cos(uForm.w), sp = sin(uForm.w);
  p.yz = vec2(p.y * cp - p.z * sp, p.y * sp + p.z * cp);
  n.yz = vec2(n.y * cp - n.z * sp, n.y * sp + n.z * cp);
}`;

/** How hot (0..1) to what colour: blood red, orange, gold, white. */
const HEAT = `
vec3 blaze(float k) {
  vec3 c = mix(vec3(0.36, 0.01, 0.03), vec3(0.93, 0.13, 0.03), smoothstep(0.0, 0.3, k));
  c = mix(c, vec3(1.0, 0.47, 0.07), smoothstep(0.22, 0.52, k));
  c = mix(c, vec3(1.0, 0.8, 0.27), smoothstep(0.48, 0.78, k));
  return mix(c, vec3(1.0, 0.97, 0.84), smoothstep(0.76, 1.0, k));
}`;

/** How far out from the middle of it a point is, 0 to 1, along whatever it's part of (a wing, the tail, the crest). */
const OUT = `
float outward(vec3 p) {
  float wing = length(vec2(max(0.0, abs(p.x) - 0.3), max(0.0, p.y - 0.1) * step(0.55, abs(p.x)))) / 2.1;
  float tail = max(0.0, -0.75 - p.y) / 1.7;
  float head = max(0.0, p.y - 0.95) * (1.0 - step(0.55, abs(p.x))) / 0.6;
  return clamp(max(max(wing, tail), head * 0.8), 0.0, 1.0);
}`;

interface Made {
  geo: THREE.BufferGeometry;
  map: THREE.Texture | null;
  /** Where fire comes off it: the edges of it first, then all over. */
  tongues: THREE.InstancedBufferGeometry;
  edges: number;
}
let made: Made | null = null;
const TONGUES = 150;
function model(): Made | null {
  if (made) return made;
  const whole = solid('mPhoenix');
  if (!whole) return null;
  const { geo, map } = whole;
  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const c = box.getCenter(new THREE.Vector3());
  const k = 4 / (box.max.x - box.min.x);
  geo.translate(-c.x, -c.y, -c.z).scale(k, k, k).translate(-MIDDLE[0], -MIDDLE[1], -MIDDLE[2]);
  // The edges of it: the furthest point out each way from each shoulder, and from the root of the tail.
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const picks: number[] = [];
  const furthest = (bins: number, bin: (x: number, y: number) => number, far: (x: number, y: number) => number) => {
    const best = new Array<number>(bins).fill(-1);
    const most = new Array<number>(bins).fill(0);
    for (let i = 0; i < pos.count; i++) {
      const [x, y] = [pos.getX(i), pos.getY(i)];
      const b = Math.floor(bin(x, y));
      if (b < 0 || b >= bins) continue;
      const f = far(x, y);
      if (f > most[b]) [most[b], best[b]] = [f, i];
    }
    for (const b of best) if (b >= 0) picks.push(b);
  };
  for (const s of [1, -1])
    furthest(24, (x, y) => (x * s > 0.5 ? ((Math.atan2(y - 0.07, x * s - 0.26) + 0.35) / 1.3) * 24 : -1), (x, y) => Math.hypot(x * s - 0.26, y - 0.07));
  furthest(18, (x, y) => (y < -0.8 ? ((x + 1.1) / 2.2) * 18 : -1), (x, y) => Math.hypot(x, y + 0.5));
  furthest(4, (x, y) => (y > 1 && Math.abs(x) < 0.4 ? ((x + 0.4) / 0.8) * 4 : -1), (_, y) => y);
  const edges = picks.length;
  for (let i = 0; picks.length < TONGUES; i++) picks.push(Math.floor(chance(i, 5) * pos.count));
  const card = new THREE.PlaneGeometry(1, 1);
  const tongues = new THREE.InstancedBufferGeometry();
  tongues.index = card.index;
  tongues.attributes.position = card.attributes.position;
  tongues.attributes.uv = card.attributes.uv;
  tongues.setAttribute('aFrom', new THREE.InstancedBufferAttribute(Float32Array.from(picks.flatMap((i) => [pos.getX(i), pos.getY(i), pos.getZ(i)])), 3));
  tongues.setAttribute('aN', new THREE.InstancedBufferAttribute(Float32Array.from(picks, (_, i) => i), 1));
  made = { geo, map, tongues, edges };
  return made;
}

const TAU = Math.PI * 2;
const d1 = new THREE.Vector3();

/** The phoenix (`vast`: the one of fire). Nothing's seen of it until its model has loaded. */
export function phoenix(vast = false): Look {
  const own = {
    uT: { value: 0 },
    uA: { value: 1 },
    uBeat: { value: new THREE.Vector4() },
    uForm: { value: new THREE.Vector4() },
    uHeat: { value: 0 },
    // How much of it is fire and not feathers, and how far it's burnt away.
    uFire: { value: vast ? 1 : 0 },
    uGone: { value: 0 },
    uMap: { value: null as THREE.Texture | null },
    // Which way fire's blown off it (out in the world), and its size there.
    uWind: { value: new THREE.Vector3(0, 1, 0) },
    uR: { value: 1 },
  };
  const { depthWrite, ...laid } = LAID;
  void depthWrite;
  const skin = new THREE.ShaderMaterial({
    ...laid,
    depthWrite: true,
    uniforms: own,
    vertexShader: `
varying vec2 vUv;
varying vec3 vN, vP, vV;
varying float vOut;
uniform float uT, uFire, uGone;
${BEND}
${OUT}
${NOISE}
void main() {
  vUv = uv;
  vP = position;
  vOut = outward(position);
  vec3 p = position, n = normal;
  bend(p, n);
  // (Fire doesn't keep a hard edge: it stirs, the more the further out.)
  float stir = noise(position.xy * 3.4 + vec2(0.0, -uT * 1.9) + 40.0, 4096.0) - 0.5;
  p += n * stir * uFire * (0.04 + 0.2 * vOut);
  p.y += uGone * uGone * (0.25 + stir) * (0.6 + vOut); // (drawn up and off as it goes)
  vec4 w = modelMatrix * vec4(p, 1.0);
  vN = normalize(mat3(modelMatrix) * n);
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
varying vec2 vUv;
varying vec3 vN, vP, vV;
varying float vOut;
uniform sampler2D uMap;
uniform float uT, uA, uHeat, uFire, uGone;
${NOISE}
${HEAT}
void main() {
  vec3 tex = pow(texture2D(uMap, vUv).rgb, vec3(0.4545));
  // Fire running out along it from the breast: out along each feather, down the tail.
  float side = abs(vP.x) > 0.5 && vP.y > -0.4 ? atan(vP.y - 0.07, abs(vP.x) - 0.26) * 5.0 : vP.x * 5.0;
  float run = length(vec2(vP.x, vP.y)) * 2.3 - uT * 1.5;
  float f1 = noise(vec2(side * 1.3 + 20.0, run), 4096.0);
  float f2 = noise(vec2(side * 3.4 + 50.0 + f1 * 1.5, run * 2.2 - uT), 4096.0);
  float flow = 0.6 * f1 + 0.4 * f2;
  if (uGone > 0.0) { // (burnt away from the tips in, its edge alight)
    float left = 1.2 - vOut * 0.62 - 0.55 * noise(vP.xy * 7.5 + vec2(20.0, 60.0 - uT * 0.8), 4096.0) - 0.22 * f2 - uGone * 1.3;
    if (left < 0.0) discard;
    tex = mix(vec3(1.6, 1.4, 0.9), tex, smoothstep(0.0, 0.2, left));
  }
  vec3 n = normalize(vN), v = normalize(vV);
  if (!gl_FrontFacing) n = -n;
  float face = abs(dot(n, v));
  // Feathers: painted, and lit from inside themselves.
  tex *= mix(vec3(1.0, 0.84, 0.72), vec3(1.0), uFire); // (a shade deeper: they're never less than bright)
  float lit = 0.86 + 0.2 * n.y + 0.12 * face;
  vec3 col = tex * lit;
  float vein = smoothstep(0.56, 0.86, flow) * (0.35 + 0.65 * tex.g);
  col += vec3(1.0, 0.62, 0.18) * vein * 0.3;
  col = mix(col, vec3(1.0, 0.66, 0.2), 0.3 * pow(1.0 - face, 2.5));
  col = mix(col, blaze(0.75 + 0.25 * flow), clamp(uHeat, 0.0, 1.0) * (0.35 + 0.65 * smoothstep(0.1, 0.6, 1.0 - vOut)) * 0.92);
  // Or fire, with the shape of feathers in it.
  if (uFire > 0.0) {
    float quill = 0.55 * tex.g + 0.2 * tex.r;
    float hot = -0.06 + quill * 0.8 + 0.85 * (flow - 0.5) - 0.42 * vOut * vOut + 0.4 * uHeat * (1.0 - 0.6 * vOut) - 0.16 * pow(1.0 - face, 2.0);
    vec3 fire = blaze(hot);
    fire += vec3(1.0, 0.75, 0.35) * smoothstep(0.62, 0.9, f2) * 0.25;
    col = mix(col, fire, uFire);
  }
  gl_FragColor = vec4(min(col, vec3(1.25)) * uA, uA);
}`,
  });
  // A skin of flame, streaming off it.
  const shell = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
varying vec3 vN, vP, vV;
varying float vOut, vLift;
uniform float uT, uFire, uR, uHeat;
uniform vec3 uWind;
${BEND}
${OUT}
${NOISE}
void main() {
  vP = position;
  vOut = outward(position);
  vec3 p = position, n = normal;
  bend(p, n);
  vec4 w = modelMatrix * vec4(p, 1.0);
  vec3 wn = normalize(mat3(modelMatrix) * n);
  float t1 = noise(position.xy * 2.6 + vec2(3.0, 60.0 - uT * 2.3), 4096.0);
  float t2 = noise(position.xy * 7.0 + vec2(30.0, 60.0 - uT * 4.1), 4096.0);
  vLift = smoothstep(0.3, 0.85, 0.65 * t1 + 0.35 * t2);
  w.xyz += wn * uR * (0.02 + 0.035 * vLift * (1.0 + uFire)) + uWind * uR * vLift * (0.05 + 0.24 * vOut) * (1.0 + 0.5 * uFire);
  vN = wn;
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
varying vec3 vN, vP, vV;
varying float vOut, vLift;
uniform float uT, uA, uHeat, uFire, uGone;
${NOISE}
${HEAT}
void main() {
  float face = abs(dot(normalize(vN), normalize(vV)));
  float n = 0.6 * noise(vP.xy * 5.0 + vec2(9.0, 80.0 - uT * 2.8), 4096.0) + 0.4 * noise(vP.yx * 11.0 + vec2(70.0 - uT * 3.7, 5.0), 4096.0);
  // (Nothing where it's seen edge on: it has no outline.)
  float a = smoothstep(0.02, 0.5, face) * smoothstep(0.34, 0.8, n + 0.25 * vLift) * (0.35 + 0.65 * vOut);
  a *= 1.0 - smoothstep(0.0, 0.7, uGone + vOut * 0.5 * step(0.001, uGone));
  vec3 c = blaze(0.38 + 0.4 * n + 0.35 * uHeat - 0.12 * vLift);
  gl_FragColor = vec4(c * a * (0.4 + 0.4 * uHeat) * uA, a * 0.12 * uA);
}`,
  });
  // And tongues of it.
  const tongue = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { ...own, uLong: { value: vast ? 0.62 : 0.4 } },
    vertexShader: `
attribute vec3 aFrom;
attribute float aN;
varying vec2 vUv;
varying float vN1, vOut;
uniform float uT, uR, uLong, uHeat;
uniform vec3 uWind;
${BEND}
${OUT}
${NOISE}
void main() {
  vUv = vec2(uv.x * 2.0 - 1.0, uv.y);
  float s = hash(vec2(aN, 3.0));
  vN1 = aN;
  vOut = outward(aFrom);
  vec3 p = aFrom, n = vec3(0.0, 0.0, 1.0);
  bend(p, n);
  vec3 at = (modelMatrix * vec4(p, 1.0)).xyz;
  float sway = noise(vec2(aN * 7.3, uT * 1.7), 4096.0) - 0.5;
  vec3 way = uWind + vec3(sway, 0.12, -sway) * 0.7;
  float drag = length(way);
  way /= max(drag, 0.001);
  float long1 = uR * uLong * (0.5 + 0.9 * s) * (0.75 + 0.5 * noise(vec2(aN * 3.1, uT * 5.0), 4096.0)) * clamp(0.6 + 0.6 * drag, 0.6, 2.4);
  vec3 across = cross(way, cameraPosition - at);
  across /= max(length(across), 0.001);
  at += way * (uv.y - 0.12) * long1 + across * position.x * long1 * mix(0.62, 0.42, clamp(drag - 0.6, 0.0, 1.0));
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
}`,
    fragmentShader: `
varying vec2 vUv;
varying float vN1, vOut;
uniform float uT, uA, uHeat, uGone;
${NOISE}
${HEAT}
void main() {
  float y = vUv.y;
  float s = vN1 * 17.3;
  float n1 = noise(vec2(vUv.x * 1.6 + s, y * 1.9 - uT * 2.6), 4096.0);
  float n2 = noise(vec2(vUv.x * 3.9 + s + n1 * 1.4, y * 3.6 - uT * 5.0), 4096.0);
  float n = 0.6 * n1 + 0.4 * n2 - 0.5;
  float x = abs(vUv.x + (n1 - 0.5) * y * 1.1);
  float wide = 0.62 * sqrt(max(0.0, y + 0.02)) * (1.0 - y) * 1.75;
  float f = wide - x + n * (0.25 + 0.85 * y) - 0.12;
  f -= smoothstep(0.8, 1.0, abs(vUv.x)) + smoothstep(0.86, 1.0, y);
  if (f < 0.0) discard;
  float a = smoothstep(0.0, 0.2, f) * smoothstep(0.0, 0.1, y) * (1.0 - smoothstep(0.0, 0.6, uGone + vOut * 0.35 * step(0.001, uGone)));
  vec3 c = blaze(clamp(0.3 + f * 1.5 - y * 0.35 + 0.4 * uHeat, 0.0, 1.0));
  gl_FragColor = vec4(c * a * 0.95 * uA, a * 0.6 * uA);
}`,
  });
  const g = new THREE.Group();
  const nothing = new THREE.BufferGeometry();
  const parts = [skin, shell, tongue].map((mat, i) => {
    const m = new THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>(nothing, mat);
    m.frustumCulled = false;
    m.renderOrder = 4 + i * 0.1;
    g.add(m);
    return m;
  });
  const dress = () => {
    const it = model();
    if (!it) return false;
    parts[0].geometry = parts[1].geometry = it.geo;
    // (Its tongues are the edges' alone, but for the vast one: every one there is.)
    const own2 = new THREE.InstancedBufferGeometry();
    own2.index = it.tongues.index;
    Object.assign(own2.attributes, it.tongues.attributes);
    own2.instanceCount = vast ? TONGUES : it.edges;
    parts[2].geometry = own2;
    own.uMap.value = it.map;
    return true;
  };
  let ready = dress();
  return {
    obj: g,
    /** `h`: how far into its timetable (see phoenixway.ts), and `nx`: which of them it is; `k`: how much hotter than that;
     *  `m`: leaned over; its nose toward (tx,ty,tz); `ny`, `nz`: how fast it's going (that way, and up), which blows the
     *  fire off it. The vast one's burnt away by `k` instead. */
    pose(pr, t, camera, cut) {
      void camera;
      ready ||= dress();
      g.visible = ready && pr.a > 0.01;
      if (!g.visible) return;
      const b: BirdPose = birdPose(vast ? 2 : pr.nx, pr.h);
      const [dx, dy, dz] = [pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z];
      const flat = Math.hypot(dx, dz);
      const yaw = flat > 1e-3 ? Math.atan2(dx, dz) : cut.yaw;
      g.position.set(pr.x, pr.y, pr.z);
      g.rotation.set(-Math.atan2(dy, flat || 1e-3), yaw, -pr.m, 'YXZ');
      g.scale.setScalar(pr.r);
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      own.uR.value = pr.r;
      own.uBeat.value.set((b.beats % 1000) * TAU, b.amp, b.lift, b.curl);
      own.uForm.value.set(b.sweep, b.fold, b.crane, b.pitch);
      own.uHeat.value = b.heat + (vast ? 0 : pr.k);
      own.uGone.value = vast ? pr.k : 0;
      // (Back the way it came, and up, as fire goes.)
      d1.set(-Math.sin(yaw) * pr.ny, 0.55 - pr.nz, -Math.cos(yaw) * pr.ny);
      own.uWind.value.copy(d1);
    },
  };
}

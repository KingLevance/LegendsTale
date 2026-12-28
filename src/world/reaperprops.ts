// The one that comes up out of the black sea for Quiet Harvest (quietharvest.ts): modelled whole (made with Meshy, given its joints by
// scripts/rig-reaper.py), and moved here: how it's bent over itself, its jaw, and its two arms, that go wherever what it's holding goes.
// (Its scythe's props34.ts's.) See cutaway.ts for what the numbers mean. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { modelNow } from './models';
import { NOISE } from './noise';
import type { Look } from './props2';
import { LAID, screen } from './props7';
import { REACH } from './quietharvest';

export const lookForReaper = (kind: PropKind): Look | null => (kind === 'reaper' ? reaper() : null);

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** The joints of its left arm, a share of its height (the other's the same, over the other way): as in rig-reaper.py. */
const JOINTS = { arm: V(0.13, 0.735, 0), fore: V(0.245, 0.605, -0.018), hand: V(0.345, 0.484, 0.026), f1: V(0.404, 0.409, 0.044), f2: V(0.406, 0.367, 0.042), f3: V(0.397, 0.341, 0.035), t1: V(0.337, 0.45, 0.047), t2: V(0.328, 0.408, 0.06) };
type Joint = keyof typeof JOINTS;
const ORDER: Joint[] = ['arm', 'fore', 'hand', 'f1', 'f2', 'f3', 't1', 't2'];
/** What's in its hand goes through here, along the line of its knuckles (from the little finger to the first). */
const GRIP = V(0.374, 0.402, 0.042);
const KNUCKLES = V(-0.03, -0.012, 0.08).normalize();
/** How far each joint of the hand's closed (radians). */
const CLOSED: [Joint, Joint, number][] = [['f1', 'hand', -0.8], ['f2', 'f1', -1.55], ['f3', 'f2', -1], ['t1', 'hand', 0.2], ['t2', 't1', 0.4]];
/** Which way each side of it is: its right, and its left. */
const SIDES = [-1, 1];

/** How it's bent over by `uBow` (quietharvest.ts has the same sum), and what the wind does with the bottom of it. */
const BEND = `
uniform float uBow, uT;
vec3 bent(vec3 p) {
  float q = pow(max(0.0, p.y - 0.2), 1.4);
  p.z += uBow * q;
  p.y -= 0.42 * uBow * uBow * q;
  float low = 1.0 - smoothstep(0.02, 0.5, p.y);
  p.x += low * 0.014 * sin(p.y * 17.0 + uT * 1.6 + p.z * 9.0);
  p.z += low * 0.014 * sin(p.y * 13.0 - uT * 1.9 + p.x * 11.0);
  return p;
}`;
const VERTEX = `
attribute vec4 aBone, aHold;
uniform mat4 uArms[16];
uniform float uSea, uUnder, uJaw;
varying vec3 vN2, vW, vP;
varying vec2 vUv2;
${BEND}
void main() {
  vP = position;
  vUv2 = uv;
  // What the rest of it does (0), and its jaw (1), that's hung from under its ears.
  float jaw = 0.0, arm = 0.0;
  vec4 far = vec4(0.0);
  vec3 turned = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    int b = int(aBone[i] + 0.5);
    float h = aHold[i];
    if (b == 1) jaw += h;
    if (b > 1 && h > 0.0) {
      mat4 m = uArms[b - 2];
      far += h * (m * vec4(position, 1.0));
      turned += h * normalize(mat3(m) * normal);
      arm += h;
    }
  }
  vec3 p = position;
  float a = uJaw * 0.34 * jaw;
  const vec2 hinge = vec2(0.878, 0.06);
  vec2 q = p.yz - hinge;
  p.yz = hinge + vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  vec4 w = (1.0 - arm) * (modelMatrix * vec4(bent(p), 1.0)) + vec4(far.xyz, arm);
  float over = uBow * 1.4 * pow(max(0.0, p.y - 0.2), 0.4);
  vN2 = normalize((1.0 - arm) * normalize(mat3(modelMatrix) * normalize(vec3(normal.x, normal.y - over * normal.z, normal.z + over * 0.3 * normal.y))) + turned);
  vW = w.xyz;
  if (uUnder > 0.5) {
    float deep = w.y - uSea;
    w.y = uSea - deep;
    w.xz += vec2(sin(deep * 1.3 + uT * 2.1), cos(deep * 1.7 - uT * 1.7)) * min(1.0, deep * 0.05) * 0.5;
  }
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAGMENT = `
varying vec3 vN2, vW, vP;
varying vec2 vUv2;
uniform sampler2D uSkin;
uniform float uT, uA, uK, uSea, uUnder, uWet, uHome;
uniform vec3 uC;
${NOISE}
void main() {
  if (vW.y < uSea) discard;
  vec3 skin = pow(texture2D(uSkin, vUv2).rgb, vec3(0.4545));
  vec3 n = normalize(vN2), v = normalize(cameraPosition - vW);
  float inside = gl_FrontFacing ? 0.0 : 1.0;
  if (dot(n, v) < 0.0) n = -n;
  float facing = max(0.0, dot(n, v)), rim = pow(1.0 - facing, 2.6);
  float bone = smoothstep(0.4, 0.62, dot(skin, vec3(0.3, 0.5, 0.2)));
  // Cloth's all but black; what's on it's lit from in front, and a little over it.
  float lit = mix(0.3, 0.42, uHome) + 0.36 * facing * facing + 0.3 * max(0.0, n.y) * facing;
  vec3 c = skin * lit * mix(0.62, 1.0, bone);
  c = mix(c, c * mix(vec3(1.0), uC, 0.45) * 1.05, bone);
  // The red it's come up into, round every side of it that's turned away.
  c += mix(vec3(1.0, 0.14, 0.08) * 0.72, uC * 0.24, uHome) * rim * (1.0 - inside) * mix(1.0, 0.6, bone);
  // Its face, and what's lit in the eyes of it: on the bone about them, on the lip of the hood, and down its front.
  vec3 of = vP - vec3(0.0, 0.89, 0.09);
  float face = exp(-length(of * vec3(1.0, 0.75, 1.0)) * 11.0);
  c += uC * face * uK * 0.13 * (0.35 + 0.65 * facing);
  vec2 e = vec2(abs(vP.x) - 0.022, vP.y - 0.9035);
  float hollow = 1.0 - smoothstep(0.55, 1.0, length(e / vec2(0.0185, 0.0125)));
  float eye = step(0.075, vP.z) * hollow;
  c = mix(c, vec3(0.0), eye * 0.92);
  float ember = exp(-dot(e, e) * 9000.0);
  c += uC * uK * step(0.05, vP.z) * (0.9 * ember * eye + 0.16 * exp(-dot(e, e) * 1500.0) * (1.0 - eye));
  // (In under the hood, and in between its ribs, and up its sleeves, it's dark.)
  c *= 1.0 - 0.86 * inside;
  // The sea, running off it.
  float run = smoothstep(0.66, 0.84, noise(vec2(vP.x * 70.0 + vP.z * 58.0, vP.y * 7.0 + uT * 3.2), 4096.0)) * uWet * (1.0 - inside);
  c += vec3(1.0, 0.3, 0.22) * run * 0.32;
  float a = uA;
  if (uUnder > 0.5) {
    float deep = vW.y - uSea;
    a *= 0.4 * exp(-deep * 0.045) * (0.7 + 0.3 * sin(deep * 2.0 + uT * 3.0));
  }
  gl_FragColor = vec4(c * a, a);
}`;

/** What it's made of, once it's come in: with which joint each point of it goes with, in the order the shader has them. */
let made: { geo: THREE.BufferGeometry; skin: THREE.Texture | null } | null = null;
function model() {
  if (made) return made;
  const gltf = modelNow('mReaper');
  if (!gltf) return null;
  let of: THREE.SkinnedMesh | null = null;
  gltf.scene.traverse((o) => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) of = o as THREE.SkinnedMesh;
  });
  if (!of) return null;
  const mesh = of as THREE.SkinnedMesh;
  const from = mesh.geometry;
  // (A joint's name comes through without anything but letters, figures and underscores.)
  const which = mesh.skeleton.bones.map(({ name }) => (name === 'jaw' ? 1 : /_[lr]$/.test(name) ? 2 + ORDER.indexOf(name.slice(0, -2) as Joint) + (name.endsWith('l') ? ORDER.length : 0) : 0));
  const bones = from.getAttribute('skinIndex');
  const at = new Float32Array(bones.count * 4);
  for (let i = 0; i < bones.count; i++) for (let k = 0; k < 4; k++) at[i * 4 + k] = which[bones.getComponent(i, k)];
  const geo = new THREE.BufferGeometry();
  geo.setIndex(from.getIndex());
  for (const n of ['position', 'normal', 'uv']) geo.setAttribute(n, from.getAttribute(n));
  geo.setAttribute('aBone', new THREE.BufferAttribute(at, 4));
  geo.setAttribute('aHold', from.getAttribute('skinWeight'));
  return (made = { geo, skin: (mesh.material as THREE.MeshStandardMaterial).map });
}

const DOWN = V(0, -1, 0);
const [a1, a2, a3, a4, a5] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
const [b1, b2] = [new THREE.Matrix4(), new THREE.Matrix4()];
/** What's left of `v` square on to `n`, one unit long. */
const square = (out: THREE.Vector3, v: THREE.Vector3, n: THREE.Vector3) => out.copy(v).addScaledVector(n, -v.dot(n)).normalize();

/** One arm of it: from its shoulder to whatever it's got hold of. */
function limb(side: number) {
  const j = Object.fromEntries(ORDER.map((n) => [n, JOINTS[n].clone().setX(JOINTS[n].x * side)])) as Record<Joint, THREE.Vector3>;
  const grip = GRIP.clone().setX(GRIP.x * side);
  const along = KNUCKLES.clone().setX(KNUCKLES.x * side);
  const out = Object.fromEntries(ORDER.map((n) => [n, new THREE.Matrix4()])) as Record<Joint, THREE.Matrix4>;
  /** As it's modelled, the other way about: a part's own three ways, back to nothing. */
  const undo = (way: THREE.Vector3, up: THREE.Vector3, from: THREE.Vector3) => new THREE.Matrix4().makeBasis(way, up, V(0, 0, 0).crossVectors(way, up)).transpose().multiply(new THREE.Matrix4().makeTranslation(-from.x, -from.y, -from.z));
  const bones = ([['arm', 'fore'], ['fore', 'hand']] as const).map(([n, to]) => {
    const way = j[to].clone().sub(j[n]);
    const long = way.length();
    way.normalize();
    return { n, long, undo: undo(way, square(V(0, 0, 0), DOWN, way), j[n]) };
  });
  const wrist = j.hand.clone().sub(grip);
  const back = square(V(0, 0, 0), wrist, along);
  const undoHand = undo(along, back, grip);
  const curls = CLOSED.map(([n, on, by]) => ({ n, on, by: new THREE.Matrix4().makeTranslation(j[n]).multiply(b1.makeRotationAxis(along, by * side)).multiply(b2.makeTranslation(-j[n].x, -j[n].y, -j[n].z)) }));
  const [shoulder, elbow, hand, haft, up] = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
  const put = (m: THREE.Matrix4, at: THREE.Vector3, way: THREE.Vector3, u: THREE.Vector3, size: number, longer: number, un: THREE.Matrix4) => m.makeBasis(way, u, a5.crossVectors(way, u)).scale(a4.set(size * longer, size, size)).setPosition(at).multiply(un);
  return {
    out,
    /** `body`: what puts it in the world; `bow`: how far it's bent; `at`: what it's got hold of, and `way` which way that goes. */
    pose(body: THREE.Matrix4, size: number, bow: number, at: number[], way: number[]) {
      const q = Math.pow(j.arm.y - 0.2, 1.4);
      shoulder.set(j.arm.x, j.arm.y - 0.42 * bow * bow * q, j.arm.z + bow * q).applyMatrix4(body);
      haft.set(way[0], way[1], way[2]).normalize();
      a1.set(at[0], at[1], at[2]);
      elbow.copy(shoulder);
      const [l1, l2] = [bones[0].long * size, bones[1].long * size];
      let longer = 1;
      for (let i = 0; i < 3; i++) {
        // The back of its hand is on the side its forearm comes in from; and its elbow's out to the side, and down.
        square(up, a2.subVectors(elbow, a1), haft);
        put(out.hand, a1, haft, up, size, 1, undoHand);
        hand.copy(j.hand).applyMatrix4(out.hand);
        a2.subVectors(hand, shoulder);
        const far = a2.length();
        a2.normalize();
        // (It's got as much arm as it needs.)
        longer = Math.max(1, far / ((l1 + l2) * 0.97));
        const [u, f] = [l1 * longer, l2 * longer];
        const along1 = (far * far + u * u - f * f) / (2 * far);
        a3.set(side * 0.75, -0.75, -0.15).transformDirection(body);
        square(a3, a3.clone(), a2);
        elbow.copy(shoulder).addScaledVector(a2, along1).addScaledVector(a3, Math.sqrt(Math.max(0, u * u - along1 * along1)));
      }
      for (const [i, [from, to]] of [[shoulder, elbow], [elbow, hand]].entries()) {
        a2.subVectors(to, from).normalize();
        // (Its sleeve hangs from under its arm, whichever way that's going.)
        a3.set(-side * 0.25, 0, 0).transformDirection(body).multiplyScalar(0.25).add(DOWN);
        square(up, a3, a2);
        put(out[bones[i].n], from, a2, up, size, longer, bones[i].undo);
      }
      for (const c of curls) out[c.n].multiplyMatrices(out[c.on], c.by);
    },
  };
}

function reaper(): Look {
  const g = new THREE.Group();
  const arms = SIDES.map(limb);
  const own = { uT: { value: 0 }, uA: { value: 1 }, uK: { value: 0 }, uSea: { value: 0 }, uC: { value: new THREE.Color() }, uWet: { value: 0 }, uHome: { value: 0 }, uBow: { value: 0 }, uJaw: { value: 0 }, uSkin: { value: null as THREE.Texture | null }, uArms: { value: arms.flatMap((l) => ORDER.map((n) => l.out[n])) } };
  const nothing = new THREE.BufferGeometry();
  const body = [0, 1].map((under) => {
    const m = new THREE.Mesh(nothing, new THREE.ShaderMaterial({ ...LAID, depthWrite: !under, uniforms: { ...own, uUnder: { value: under } }, vertexShader: VERTEX, fragmentShader: FRAGMENT }));
    m.renderOrder = under ? -7 : -5;
    return m;
  });
  // Two lights, a long way in.
  const eyes = new THREE.Mesh(
    new THREE.PlaneGeometry(0.17, 0.1),
    new THREE.ShaderMaterial({
      fog: false,
      transparent: true,
      depthWrite: false,
      // (Laid in the sockets, near enough: not to be cut into by them.)
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -40,
      blending: THREE.AdditiveBlending,
      uniforms: own,
      vertexShader: `
varying vec2 vQ;
varying float vSeen;
${BEND}
void main() {
  vQ = position.xy;
  vec4 w = modelMatrix * vec4(bent(position + vec3(0.0, 0.901, 0.119)), 1.0);
  // (From behind there's a hood in the way.)
  vSeen = smoothstep(0.15, 0.4, dot(normalize(mat3(modelMatrix) * vec3(0.0, 0.0, 1.0)), normalize(cameraPosition - w.xyz)));
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
      fragmentShader: `
varying vec2 vQ;
varying float vSeen;
uniform float uT, uA, uK;
uniform vec3 uC;
void main() {
  vec2 p = vec2(abs(vQ.x) - 0.021, vQ.y);
  float d = length(p * vec2(1.0, 1.15));
  float burn = 0.9 + 0.1 * sin(uT * 23.0);
  float out1 = 1.0 - smoothstep(0.02, 0.05, d);
  vec3 c = uC * (exp(-d * 150.0) * 1.1 + 0.25 * exp(-d * 60.0) * out1) + vec3(1.0) * (1.0 - smoothstep(0.0025, 0.0065, d));
  gl_FragColor = vec4(c * uK * uA * burn * vSeen, 1.0);
}`,
    }),
  );
  eyes.renderOrder = -4.8;
  const all = [...body, eyes];
  for (const m of all) {
    m.frustumCulled = false;
    m.matrixAutoUpdate = false;
    g.add(m);
  }
  const m4 = new THREE.Matrix4();
  return {
    obj: g,
    pose(pr, t) {
      const it = model();
      g.visible = pr.a > 0.01 && !!it;
      if (!it) return;
      if (body[0].geometry !== it.geo) for (const m of body) m.geometry = it.geo;
      own.uSkin.value = it.skin;
      a3.set(pr.nx, 0, pr.nz).normalize();
      a2.set(0, 1, 0);
      a1.crossVectors(a2, a3);
      m4.makeBasis(a1, a2, a3).scale(a1.setScalar(pr.r)).setPosition(pr.x, pr.y, pr.z);
      for (const m of all) {
        m.matrix.copy(m4);
        m.matrixWorldNeedsUpdate = true;
      }
      arms.forEach((l, i) => l.pose(m4, pr.r, pr.ny, REACH.at[i], REACH.way));
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uK.value = pr.k;
      own.uSea.value = pr.h;
      own.uWet.value = pr.m;
      own.uBow.value = pr.ny;
      own.uHome.value = pr.ty;
      own.uJaw.value = pr.tx;
      screen(own.uC, pr.color);
    },
  };
}

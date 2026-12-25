/* What The Long Way Down is built of (longwaydown.ts; stairway.ts for its sums): a tower that comes up out of the ground a
   stone at a time and goes back into it all at once, the steps up to it, the floor at the top with the King's chair on it,
   and the sky it goes up through. The whole tower is one mesh of some eight hundred stones, each knowing where it belongs,
   when it gets there and where it's thrown, so nothing's worked out here from frame to frame. */
import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { terrain } from './props3';
import { chance, LAID } from './props7';
import { CLOUD, FALL, GATHERS, LIFT, LW, MEETS, R, ROUND as WIND, STUB, TALL, WAITING } from './stairway';
import { stonekin } from './stonekin';

export const lookForStair = (kind: PropKind): Look | null =>
  kind === 'kingtower' ? kingtower() : kind === 'kingsteps' ? kingsteps() : kind === 'kingtop' ? kingtop() : kind === 'stairsky' ? stairsky() : kind === 'echostone' ? stonekin() : null;

const TAU = Math.PI * 2;
const GRAVITY = 9; // (half of it)
const ROUND = 14;

/** Cut stone, whichever it's on: pale and mauve, its edges worn, a line of gold let into some of it. `vBox` is the place on
    its own block and `vHalf` how big that is, both in metres; `vKind` 0 wall, 1 with the gold, 2 a step, 3 rough. */
const STONE_HEAD = `
varying vec3 vBox, vHalf, vWay;
varying vec4 vTone;
uniform float uGold;
${NOISE.replace(/\bnoise\b/g, 'kNoise').replace(/\bhash\b/g, 'kHash')}
`;
const STONE_COLOR = `
  vec3 inset = vHalf - abs(vBox);
  vec3 face = abs(vWay);
  // (How near an edge of the face it's on: the least of the two ways across it.)
  float edge = face.x > 0.6 ? min(inset.y, inset.z) : face.y > 0.6 ? min(inset.x, inset.z) : min(inset.x, inset.y);
  vec2 on2 = face.x > 0.6 ? vBox.yz : face.y > 0.6 ? vBox.xz : vBox.xy;
  float grain = 0.6 * kNoise(on2 * 2.3 + vTone.x * 60.0 + 30.0, 4096.0) + 0.4 * kNoise(on2 * 9.0 + vTone.x * 90.0 + 30.0, 4096.0);
  vec3 stone = mix(vec3(0.5, 0.42, 0.53), vec3(0.8, 0.69, 0.68), clamp(0.15 + vTone.x * 0.55 + (grain - 0.5) * 0.9, 0.0, 1.0));
  if (vTone.w > 1.5) stone = vTone.w > 2.5 ? stone * vec3(0.55, 0.5, 0.56) : mix(stone, vec3(0.95, 0.86, 0.8), 0.6);
  stone *= 0.5 + 0.5 * smoothstep(0.0, 0.05, edge);
  stone += vec3(0.12, 0.1, 0.09) * smoothstep(0.03, 0.06, edge) * (1.0 - smoothstep(0.07, 0.14, edge));
  float gold = vTone.w > 0.5 && vTone.w < 1.5 && face.z > 0.6 ? 1.0 - smoothstep(0.05, 0.075, abs(vBox.y)) : 0.0;
  if (vTone.w > 1.5 && vTone.w < 2.5) gold = face.y > 0.6 ? 0.0 : 1.0 - smoothstep(0.03, 0.05, abs(vBox.y));
  stone = mix(stone, vec3(0.92, 0.62, 0.2), gold);
  diffuseColor.rgb = stone;`;

/** One block, a metre each way, that a stone is this one drawn out. */
const block = () => new THREE.BoxGeometry(1, 1, 1);

interface Stones {
  at: number[];
  size: number[];
  tone: number[];
}

/** Where every stone of it goes: round from the front (its own +z), and up. */
function laid(): Stones {
  const o: Stones = { at: [], size: [], tone: [] };
  let n = 0;
  const put = (a: number, r: number, y: number, w: number, h: number, d: number, kind: number, born: number, tip = 0) => {
    o.at.push(-Math.sin(a) * r, y, Math.cos(a) * r, -a + tip);
    o.size.push(w, h, d);
    o.tone.push(chance(n, 1), chance(n, 2), born, kind);
    n++;
  };
  // (Up out of the ground with the first of it; the rest a course at a time, always a little over their heads.)
  const born = (y: number, i: number) => (y < 13 ? 0 : LW.grown - 0.25 + ((y - 13) / (TALL - 13)) * (LW.over - 0.5 - LW.grown) + 0.22 * chance(i, 5));
  const wide = 2 * (R + 0.45) * Math.tan(Math.PI / ROUND) + 0.02;
  for (let c = 0; c < TALL; c++)
    for (let i = 0; i < ROUND; i++) {
      const a = ((i + (c % 2) / 2) / ROUND) * TAU;
      const y = c + 0.5;
      const near = WAITING.some((p) => y > p.high && y < p.high + 3.2 && Math.abs(Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a))) < 0.3);
      if (near) continue;
      put(a, R + 0.1 * (chance(n, 3) - 0.5), y, wide, 1, 0.9, c % 8 === 7 ? 1 : 0, born(y, n));
    }
  for (let i = 0; i < ROUND; i++) if (i % 2 && i > 1 && i < ROUND - 1) put((i / ROUND) * TAU, R + 0.1, TALL + 0.75, wide * 0.72, 1.5, 0.8, 0, born(TALL, n));
  // The landings: a slab, what holds it up, and the stone over the door.
  for (const p of WAITING) {
    const b = born(p.high, n);
    const b1 = b ? b + 0.1 : 0;
    put(p.a, R + 1.9, p.high - 0.25, 5.4, 0.5, 4.2, 2, b);
    for (const s of [-1, 1]) put(p.a + s * 0.24, R + 1.15, p.high - 1.1, 0.8, 1.2, 1.9, 0, b);
    put(p.a, R + 0.12, p.high + 3.4, 3.4, 0.7, 1.15, 1, b1);
    for (const s of [-1, 1]) put(p.a + s * 0.29, R + 0.2, p.high + 1.55, 0.6, 3.1, 1.15, 0, b1);
  }
  // The stair, on round and up: never through a landing, or anyone on it.
  for (let i = 0; ; i++) {
    const y = MEETS.h + WIND.rise * (i + 1);
    if (y > TALL - 1) break;
    const a = MEETS.a - WIND.turn * (i + 1);
    if (WAITING.some((p) => y > p.high - 2 && y < p.high + 5.5 && Math.abs(Math.atan2(Math.sin(a - p.a), Math.cos(a - p.a))) < 0.62)) continue;
    put(a, WIND.r, y - 0.15, 0.95, 0.3, 1.9, 2, y < 13 ? 0 : born(y, n) + 0.1);
  }
  // And what it all stands on, that nobody's meant to see.
  for (let i = 0; i < 40; i++) {
    const [y, a] = [-0.5 - 3.6 * chance(i, 11) ** 1.4, chance(i, 12) * TAU];
    const s = 1.5 + 1.5 * chance(i, 14);
    put(a, (R - 0.3 + y * 0.75) * Math.sqrt(chance(i, 13)), y, s, s * 0.8, s, 3, 0, chance(i, 15) * 3);
  }
  return o;
}

function kingtower(): Look {
  const stones = laid();
  const count = stones.tone.length / 4;
  const geo = new THREE.InstancedBufferGeometry();
  const b = block();
  geo.setIndex(b.index);
  geo.setAttribute('position', b.attributes.position);
  geo.setAttribute('normal', b.attributes.normal);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(stones.at), 4);
  geo.setAttribute('aAt', at);
  geo.setAttribute('aSize', new THREE.InstancedBufferAttribute(new Float32Array(stones.size), 3));
  geo.setAttribute('aTone', new THREE.InstancedBufferAttribute(new Float32Array(stones.tone), 4));
  // (Thrown: how fast out, up and to the side, and where the ground is under where it comes down.)
  const thrown = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  geo.setAttribute('aThrown', thrown);
  geo.instanceCount = count;
  const own = {
    uT: { value: 0 }, uRise: { value: 0 }, uLift: { value: 0 }, uFell: { value: -1 }, uGone: { value: 0 }, uDeep: { value: 0 }, uGold: { value: 0 }, uAwake: { value: 0 },
    uDoor: { value: WAITING.map((p) => new THREE.Vector3(-Math.sin(p.a) * (R + 0.9), p.high + 1.7, Math.cos(p.a) * (R + 0.9))) },
    uDoorC: { value: WAITING.map((p) => new THREE.Color(p.color)) },
    uDoorK: { value: WAITING.map(() => 0) },
  };
  const mat = new THREE.MeshLambertMaterial({ fog: false });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = `attribute vec4 aAt, aTone, aThrown;
attribute vec3 aSize;
uniform float uT, uRise, uLift, uFell, uGone, uDeep;
varying vec3 vBox, vHalf, vWay, vAt;
varying vec4 vTone;
mat3 about(vec3 u, float a) {
  float c = cos(a), s = sin(a), d = 1.0 - c;
  return mat3(c + u.x * u.x * d, u.y * u.x * d + u.z * s, u.z * u.x * d - u.y * s, u.x * u.y * d - u.z * s, c + u.y * u.y * d, u.z * u.y * d + u.x * s, u.x * u.z * d + u.y * s, u.y * u.z * d - u.x * s, c + u.z * u.z * d);
}
` + s.vertexShader.replace('#include <beginnormal_vertex>', `
  // Where this stone is by now.
  vec3 out1 = normalize(vec3(aAt.x, 0.0001, aAt.z));
  vec3 side1 = vec3(out1.z, 0.0, -out1.x);
  mat3 lie = about(vec3(0.0, 1.0, 0.0), aAt.w);
  vec3 mid = aAt.xyz;
  float grown = 1.0;
  if (aTone.z > 0.0) { // (Comes in from outside, turning, and is home.)
    float k = clamp((uT - aTone.z) / 0.4, 0.0, 1.0);
    float o = 1.0 - k;
    o *= o;
    mid += out1 * o * (2.0 + 3.0 * aTone.x) - vec3(0.0, o * 4.5, 0.0);
    lie = about(out1, o * (aTone.y - 0.5) * 5.0) * lie;
    grown = smoothstep(0.0, 0.3, k);
  }
  mid.y -= uRise * step(aTone.z, 0.0);
  vec3 half1 = aSize * 0.5 * grown;
  float down = uFell > 0.0 ? ${(TALL - STUB).toFixed(1)} * pow(min(1.0, uFell / ${FALL.toFixed(3)}), ${GATHERS.toFixed(2)}) : 0.0;
  float when = ${FALL.toFixed(3)} * pow(clamp(aAt.y / ${(TALL - STUB).toFixed(1)}, 0.0, 1.0), ${(1 / GATHERS).toFixed(4)});
  float mine = uFell - when;
  if (uFell > 0.0 && aAt.y < ${(TALL - STUB).toFixed(1)} - uDeep && mine > 0.0) {
    // It's got to the ground, and it's thrown out of the way of the rest.
    float vy = aThrown.y;
    float far = (vy + sqrt(max(0.0, vy * vy - 4.0 * ${GRAVITY.toFixed(1)} * aThrown.w))) / ${(GRAVITY * 2).toFixed(1)};
    float s1 = min(mine, far);
    mid = vec3(aAt.x, 0.0, aAt.z) + (out1 * aThrown.x + side1 * aThrown.z) * s1 + vec3(0.0, vy * s1 - ${GRAVITY.toFixed(1)} * s1 * s1, 0.0);
    mid.y += half1.y * 0.6 - uGone * uGone * (half1.y * 0.6 + length(half1) + 0.4); // (However it's come to lie.)
    lie = about(side1, (s1 / far) * 1.5708 * floor(2.0 + aTone.x * 4.0)) * lie;
    half1 *= 1.0 - 0.35 * aTone.y;
  } else mid.y += uLift - down - uGone * uGone * step(0.001, uFell) * (5.0 + uDeep);
  vBox = position * 2.0 * half1;
  vHalf = half1;
  vWay = normal;
  vTone = aTone;
  vec3 objectNormal = lie * normal;`).replace('#include <begin_vertex>', `
  vec3 transformed = mid + lie * vBox;
  vAt = aAt.xyz + about(vec3(0.0, 1.0, 0.0), aAt.w) * vBox;`);
    s.fragmentShader = `varying vec3 vAt;
uniform float uAwake, uFell;
uniform vec3 uDoor[${WAITING.length}], uDoorC[${WAITING.length}];
uniform float uDoorK[${WAITING.length}];
${STONE_HEAD}
` + s.fragmentShader.replace('#include <color_fragment>', STONE_COLOR + `
  // (Inside it's dark, but for what comes in at the doors.)
  float inside = 1.0 - smoothstep(${(R - 0.42).toFixed(2)}, ${(R - 0.3).toFixed(2)}, length(vAt.xz));
  if (vTone.w < 1.5 && vAt.y > 0.0) diffuseColor.rgb *= 1.0 - 0.72 * inside * step(uFell, 0.0);`).replace('#include <emissivemap_fragment>', `
  vec3 lit = vec3(0.0);
  for (int i = 0; i < ${WAITING.length}; i++) {
    vec3 to = uDoor[i] - vAt;
    float d2 = dot(to, to);
    lit += uDoorC[i] * uDoorK[i] / (1.0 + d2 * 0.22);
  }
  totalEmissiveRadiance += lit * (stone * 0.9 + 0.1) + vec3(1.0, 0.62, 0.18) * gold * uGold + stone * 0.07;`);
  };
  mat.customProgramCacheKey = () => 'legendstale-kingtower';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  const way = new THREE.Vector3();
  /** Where each of them ends up, found out as it's let go (the ground's just been broken): none in the way he comes down. */
  const scatter = (pr: { x: number; y: number; z: number }) => {
    const turn = mesh.rotation.y;
    for (let i = 0; i < count; i++) {
      const [x, y, z] = [stones.at[i * 4], stones.at[i * 4 + 1], stones.at[i * 4 + 2]];
      const high = Math.max(0, y) / TALL;
      // (Hardest at first; and some of it only as far as the heap.)
      let out = (chance(i, 34) < 0.3 ? 2 + 3 * chance(i, 31) : 6 + 11 * chance(i, 31) ** 1.4) * (1.1 - 0.4 * high);
      const up = (6 + 9 * chance(i, 32)) * (1.2 - 0.5 * high);
      let across = 5 * (chance(i, 33) - 0.5);
      const about1 = up / GRAVITY;
      const r = Math.hypot(x, z) || 1;
      const lands = [x + ((x / r) * out + (z / r) * across) * about1, z + ((z / r) * out - (x / r) * across) * about1];
      if (lands[1] > 1) {
        // (To the front, it goes to one side or the other, and never far enough to come down on the lens.)
        const side = (lands[0] || 1) > 0 ? 1 : -1;
        lands[0] = side * Math.max(Math.abs(lands[0]), 4.4 + 7 * chance(i, 35));
        lands[1] = Math.min(lands[1], 3 + 8 * chance(i, 36));
        // (Out and across, from where it starts to there.)
        const [dx, dz] = [(lands[0] - x) / about1, (lands[1] - z) / about1];
        out = (dx * x + dz * z) / r;
        across = (dx * z - dz * x) / r;
      }
      way.set(lands[0], 0, lands[1]).applyAxisAngle(UP, turn);
      thrown.setXYZW(i, out, up, across, Math.min((up * up) / (4 * GRAVITY) - 0.1, terrain.at(pr.x + way.x, pr.z + way.z) - pr.y));
    }
    thrown.needsUpdate = true;
  };
  let let1 = -1;
  return {
    obj: mesh,
    pose(pr) {
      const t = pr.h;
      mesh.position.set(pr.x, pr.y, pr.z);
      mesh.rotation.set(0, Math.atan2(pr.nx, pr.nz), 0);
      own.uT.value = t;
      const k = Math.max(0, Math.min(1, (t - LW.burst) / (LW.grown - LW.burst)));
      own.uRise.value = 15.5 * (1 - k) ** 2.4;
      own.uLift.value = pr.k * LIFT;
      own.uFell.value = t - LW.blow;
      own.uGone.value = pr.m;
      own.uDeep.value = pr.y - pr.ty;
      own.uGold.value = pr.a;
      WAITING.forEach((p, i) => {
        // (Lit from when they're near till it all comes down; brighter on the blow.)
        const s = t - p.at;
        own.uDoorK.value[i] = t < LW.blow ? Math.max(0, Math.min(1, (s + 1.2) * 2)) * (0.3 + 0.55 * Math.exp(-Math.abs(t - (p.off > p.at + 0.2 ? p.off : p.at)) * 6)) : 0;
      });
      if (t >= LW.blow && let1 !== pr.ny) {
        let1 = pr.ny;
        scatter(pr);
      }
    },
  };
}
const UP = new THREE.Vector3(0, 1, 0);

// ---------------------------------------------------------------------------------------------------------- the steps

const STEPS = 28;
/** Steps that come one at a time from nothing, and go again. */
function kingsteps(): Look {
  const own = { uGold: { value: 0.35 } };
  const mat = new THREE.MeshLambertMaterial({ fog: false });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = `attribute vec4 aNow;
varying vec3 vBox, vHalf, vWay;
varying vec4 vTone;
varying float vNew;
` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vHalf = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) * 0.5;
  vBox = position * 2.0 * vHalf;
  vWay = normal;
  vTone = vec4(aNow.x, 0.0, 0.0, 2.0);
  vNew = aNow.y;`);
    s.fragmentShader = 'varying float vNew;\n' + STONE_HEAD + s.fragmentShader.replace('#include <color_fragment>', STONE_COLOR).replace('#include <emissivemap_fragment>', `
  totalEmissiveRadiance += vec3(1.0, 0.64, 0.2) * gold * (uGold + 1.6 * vNew) + stone * (0.02 + 0.8 * vNew * vNew);`);
  };
  mat.customProgramCacheKey = () => 'legendstale-kingsteps';
  const geo = block();
  const now = new THREE.InstancedBufferAttribute(new Float32Array(STEPS * 4), 4);
  geo.setAttribute('aNow', now);
  const mesh = new THREE.InstancedMesh(geo, mat, STEPS);
  mesh.frustumCulled = false;
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  return {
    obj: mesh,
    pose(pr) {
      const yaw = Math.atan2(pr.nx, pr.nz);
      const n = Math.min(STEPS, Math.ceil(pr.h));
      mesh.count = n;
      for (let i = 0; i < n; i++) {
        // (`h` of them there; `k` of those gone again.)
        const come = Math.min(1, Math.max(0, pr.h - i));
        const gone = Math.min(1, Math.max(0, pr.k - i));
        const c = 1 - (1 - come) ** 3;
        p.set(pr.x + pr.nx * pr.r * i, pr.y + pr.m * (1 - (1 - i / pr.tx) ** pr.ny) - 0.14 + 0.5 * (1 - c) - 2.2 * gone * gone, pr.z + pr.nz * pr.r * i);
        q.setFromEuler(e.set(0.9 * gone * (chance(i, 3) - 0.2), yaw, 0.8 * gone * (chance(i, 4) - 0.5) + 0.35 * (1 - c)));
        const w = Math.max(0.001, c * (1 - gone * gone));
        s.set(1.9 * w, 0.28 * w, (pr.r + 0.16) * w);
        mesh.setMatrixAt(i, m.compose(p, q, s));
        now.setXYZW(i, chance(i, 1) * 0.6 + 0.3, 1 - come * come, 0, 0);
      }
      mesh.instanceMatrix.needsUpdate = true;
      now.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------------------------------------- the floor at the top

const PETALS = 8;
const HOLE = 2.75;
/** The floor, its trapdoor of eight stones, and the King's chair on the far side of it. */
function kingtop(): Look {
  const parts: { g: THREE.BufferGeometry; kind: number; piece: [number, number, number, number] }[] = [];
  // (Every piece knows its middle, and which it is: 0 and up falls to bits; below 0, a leaf of the trapdoor, and which way it lies.)
  const add = (g: THREE.BufferGeometry, x: number, y: number, z: number, kind: number, ry = 0, rz = 0, hinge?: number) => {
    const flat = g.index ? g.toNonIndexed() : g;
    flat.rotateZ(rz).rotateY(ry).translate(x, y, z);
    parts.push({ g: flat, kind, piece: hinge === undefined ? [x, y, z, 1 + parts.length] : [Math.sin(hinge), 0, Math.cos(hinge), -1] });
  };
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  const slab = (r0: number, r1: number, a0: number, a1: number, y0: number, y1: number, cuts: number) => {
    const s = new THREE.Shape();
    for (let i = 0; i <= cuts; i++) {
      const a = a0 + ((a1 - a0) * i) / cuts;
      if (i) s.lineTo(Math.sin(a) * r1, -Math.cos(a) * r1);
      else s.moveTo(Math.sin(a) * r1, -Math.cos(a) * r1);
    }
    if (r0 > 0.01) for (let i = cuts; i >= 0; i--) s.lineTo(Math.sin(a0 + ((a1 - a0) * i) / cuts) * r0, -Math.cos(a0 + ((a1 - a0) * i) / cuts) * r0);
    else s.lineTo(0, 0);
    return new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).scale(1, 1, 1).translate(0, y0, 0);
  };
  for (let i = 0; i < PETALS; i++) {
    const [a0, a1] = [((i - 0.5) / PETALS) * TAU, ((i + 0.5) / PETALS) * TAU];
    add(slab(0, HOLE, a0 + 0.012, a1 - 0.012, -0.28, 0, 3), 0, 0, 0, 4, 0, 0, (i / PETALS) * TAU);
    add(slab(HOLE + 0.03, R + 0.2, a0 + 0.006, a1 - 0.006, -0.45, 0, 3), 0, 0, 0, 5);
    parts[parts.length - 1].piece = [Math.sin((i / PETALS) * TAU) * 4, -0.2, Math.cos((i / PETALS) * TAU) * 4, 40 + i];
  }
  // The chair: two steps, a seat, arms with an orb at the end of each, and a back that goes up into a crown.
  const z = -3.75;
  add(box(4.0, 0.3, 2.7), 0, 0.15, z + 0.1, 0);
  add(box(3.0, 0.3, 2.1), 0, 0.45, z, 0);
  const seat = parts.length;
  add(box(1.55, 0.42, 1.0), 0, 0.43, z - 0.2, 0);
  add(box(1.3, 0.1, 0.95), 0, 0.68, z - 0.17, 3);
  for (const s of [-1, 1]) {
    add(box(0.3, 0.86, 1.25), s * 0.82, 0.65, z - 0.1, 0);
    add(box(0.38, 0.12, 1.4), s * 0.82, 1.13, z - 0.05, 1);
    add(new THREE.IcosahedronGeometry(0.17, 1), s * 0.82, 1.32, z + 0.52, 2);
    add(box(0.32, 3.5, 0.36), s * 0.86, 1.97, z - 0.78, 0);
    add(new THREE.ConeGeometry(0.27, 0.75, 4).rotateY(Math.PI / 4), s * 0.86, 4.08, z - 0.78, 2);
  }
  add(box(1.45, 2.9, 0.26), 0, 2.15, z - 0.82, 0);
  add(box(1.05, 2.1, 0.06), 0, 2.0, z - 0.67, 3);
  // (Its crown: nine points, for the nine of them.)
  for (let i = 0; i < 9; i++) {
    const k = (i - 4) / 4;
    add(new THREE.ConeGeometry(0.1, 0.55 + 0.75 * (1 - k * k), 4), k * 0.62, 3.6 + (0.55 + 0.75 * (1 - k * k)) / 2, z - 0.82, 2, 0, -k * 0.22);
  }
  add(new THREE.IcosahedronGeometry(0.2, 1), 0, 2.72, z - 0.62, 2);
  for (const q of parts.slice(seat)) {
    q.g.translate(0, 0.38, 0);
    q.piece[1] += 0.38;
  }
  const total = parts.reduce((n, p) => n + p.g.attributes.position.count, 0);
  const [pos, nor, col, piece] = [new Float32Array(total * 3), new Float32Array(total * 3), new Float32Array(total * 4), new Float32Array(total * 4)];
  const COLORS = [[0.86, 0.75, 0.76, 0], [0.93, 0.83, 0.8, 0], [0.95, 0.64, 0.2, 1], [0.45, 0.1, 0.2, 0], [0.74, 0.64, 0.66, 0], [0.66, 0.56, 0.62, 0]];
  let i = 0;
  for (const p of parts) {
    p.g.computeVertexNormals();
    const c = p.g.attributes.position.count;
    pos.set(p.g.attributes.position.array, i * 3);
    nor.set(p.g.attributes.normal.array, i * 3);
    for (let j = i; j < i + c; j++) {
      col.set(COLORS[p.kind], j * 4);
      piece.set(p.piece, j * 4);
    }
    i += c;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('aPaint', new THREE.BufferAttribute(col, 4));
  geo.setAttribute('aPiece', new THREE.BufferAttribute(piece, 4));
  const own = { uOpen: { value: 0 }, uGone: { value: 0 }, uGlow: { value: 0 }, uFloor: { value: 0 } };
  const mat = new THREE.MeshLambertMaterial({ fog: false, side: THREE.DoubleSide });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = `attribute vec4 aPaint, aPiece;
uniform float uOpen, uGone, uFloor;
varying vec4 vPaint;
varying vec3 vSpot;
` + s.vertexShader.replace('#include <begin_vertex>', `
  vec3 transformed = position;
  vPaint = aPaint;
  vSpot = position;
  if (aPiece.w < 0.0) {
    // (A leaf of the floor, hung from its outer edge.)
    vec3 h = aPiece.xyz * ${HOLE.toFixed(2)};
    float a = uOpen * 1.72;
    float r = dot(position.xz - h.xz, aPiece.xz);
    vec2 across = position.xz - h.xz - r * aPiece.xz;
    float y = position.y;
    vec2 ry = vec2(r * cos(a) - y * sin(a), y * cos(a) + r * sin(a));
    transformed = h + vec3(aPiece.x * ry.x + across.x, ry.y, aPiece.z * ry.x + across.y);
  }
  if (uGone > 0.0) {
    // To bits, from the top down, and into the ground.
    float id = aPiece.w < 0.0 ? 3.0 : aPiece.w;
    float odd = fract(sin(id * 12.9898) * 43758.5453);
    float k = clamp(uGone * 1.7 - 0.7 * odd * step(0.0, aPiece.w), 0.0, 1.0);
    vec3 c = aPiece.w < 0.0 ? vec3(0.0) : aPiece.xyz;
    float a = k * (odd - 0.5) * 4.0;
    vec3 d = transformed - c;
    d.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * d.xy;
    c.xz += normalize(c.xz + vec2(0.01, 0.02)) * k * (0.5 + odd);
    c.y = mix(c.y, uFloor - 4.5, k * k);
    transformed = c + d;
  }`);
    s.fragmentShader = `uniform float uGlow;
varying vec4 vPaint;
varying vec3 vSpot;
${NOISE.replace(/\bnoise\b/g, 'kNoise').replace(/\bhash\b/g, 'kHash')}
` + s.fragmentShader.replace('#include <color_fragment>', `
  float grain = kNoise(vSpot.xz * 1.7 + vSpot.y * 2.3 + 40.0, 4096.0) * 0.6 + kNoise(vSpot.xz * 6.0 + vSpot.y * 5.0 + 40.0, 4096.0) * 0.4;
  diffuseColor.rgb = vPaint.rgb * (0.78 + 0.44 * grain);
  // (Two rings of gold let into the floor.)
  float r = length(vSpot.xz);
  float ring = vSpot.y > -0.02 && vSpot.y < 0.02 ? 1.0 - smoothstep(0.04, 0.06, min(abs(r - 2.35), abs(r - 3.0))) : 0.0;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.64, 0.2), ring);`).replace('#include <emissivemap_fragment>', `
  totalEmissiveRadiance += vec3(1.0, 0.6, 0.2) * (vPaint.a * 0.25 + ring * uGlow) + diffuseColor.rgb * 0.1;`);
  };
  mat.customProgramCacheKey = () => 'legendstale-kingtop';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return {
    obj: mesh,
    pose(pr) {
      mesh.position.set(pr.x, pr.y, pr.z);
      mesh.rotation.set(0, Math.atan2(pr.nx, pr.nz), 0);
      own.uOpen.value = pr.h;
      own.uGone.value = pr.k;
      own.uGlow.value = pr.a;
      own.uFloor.value = pr.ty - pr.y;
    },
  };
}

// ------------------------------------------------------------------------------------------------------------- the sky

const CLOUDS = `
uniform float uT, uK;
uniform vec3 uSun;
/** The day (0), its end (a third), violet (two thirds), and midnight (1). */
vec3 four(vec3 a, vec3 b, vec3 c, vec3 d, float k) { return mix(mix(a, b, smoothstep(0.0, 0.34, k)), mix(c, d, smoothstep(0.66, 1.0, k)), smoothstep(0.3, 0.7, k)); }
vec3 horizon(float toward) {
  return four(mix(vec3(0.66, 0.77, 0.9), vec3(0.86, 0.82, 0.8), toward), mix(vec3(0.86, 0.56, 0.56), vec3(1.0, 0.64, 0.42), toward), mix(vec3(0.42, 0.26, 0.52), vec3(0.93, 0.45, 0.45), toward), mix(vec3(0.13, 0.12, 0.31), vec3(0.3, 0.22, 0.48), toward), uK);
}
/** The clouds from over them, at a place on them, this far off. */
vec3 deck(vec2 p, float far, vec3 v) {
  float a = noise(p * 0.07 + vec2(uT * 0.02, 60.0), 4096.0), b = noise(p * 0.19 + vec2(90.0, uT * 0.03 + 20.0), 4096.0), c = noise(p * 0.5 + vec2(30.0 - uT * 0.04, 70.0), 4096.0);
  float a2 = noise((p + uSun.xz * 2.2) * 0.07 + vec2(uT * 0.02, 60.0), 4096.0), b2 = noise((p + uSun.xz * 1.1) * 0.19 + vec2(90.0, uT * 0.03 + 20.0), 4096.0);
  float h = 0.55 * a + 0.3 * b + 0.15 * c;
  float lit = clamp(0.5 + 3.2 * (0.6 * (a - a2) + 0.4 * (b - b2)), 0.0, 1.0);
  vec3 low = four(vec3(0.62, 0.68, 0.82), vec3(0.66, 0.4, 0.5), vec3(0.25, 0.15, 0.4), vec3(0.06, 0.06, 0.2), uK);
  vec3 high = four(vec3(1.0, 0.98, 0.95), vec3(1.0, 0.8, 0.6), vec3(0.8, 0.45, 0.6), vec3(0.32, 0.32, 0.62), uK);
  vec3 col = mix(low, high, clamp(smoothstep(0.25, 0.75, h) * 0.55 + 0.6 * lit - 0.1, 0.0, 1.0));
  float toward = 0.5 + 0.5 * dot(normalize(v.xz + 0.0001), normalize(uSun.xz));
  return mix(col, horizon(toward * toward), smoothstep(25.0, 170.0, far));
}`;
/** All of it, `uK` of the way from day to midnight; under it, once the lens is over them, the clouds, near and far the same. */
function stairsky(): Look {
  const own = { uT: { value: 0 }, uA: { value: 0 }, uK: { value: 0 }, uSun: { value: new THREE.Vector3(0, 0, 1) }, uDeck: { value: 0 }, uOver: { value: 0 } };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 20),
    new THREE.ShaderMaterial({
      ...LAID,
      side: THREE.BackSide,
      uniforms: own,
      vertexShader: `
varying vec3 vD;
void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 40.0, 1.0); gl_Position.z = gl_Position.w * 0.99995; }`,
      fragmentShader: `
varying vec3 vD;
uniform float uA, uDeck, uOver;
${NOISE}
${CLOUDS}
void main() {
  vec3 d = normalize(vD);
  float toward = 0.5 + 0.5 * dot(normalize(d.xz + 0.0001), normalize(uSun.xz));
  toward *= toward;
  float u = max(d.y, 0.0);
  vec3 c = horizon(toward);
  c = mix(c, four(vec3(0.42, 0.62, 0.9), vec3(0.55, 0.42, 0.66), vec3(0.3, 0.2, 0.5), vec3(0.075, 0.075, 0.24), uK), smoothstep(0.0, 0.32, u));
  c = mix(c, four(vec3(0.2, 0.42, 0.8), vec3(0.24, 0.26, 0.56), vec3(0.12, 0.1, 0.33), vec3(0.02, 0.025, 0.1), uK), smoothstep(0.2, 0.85, u));
  float low = acos(clamp(dot(d, normalize(uSun + vec3(0.0, 0.05 - 0.25 * uK, 0.0))), -1.0, 1.0));
  c += vec3(0.7, 0.4, 0.2) * exp(-low * 3.0) * (1.0 - smoothstep(0.55, 0.9, uK));
  // Stars, thick along one band; and over the chair, nine of them in a crown.
  float night = smoothstep(0.55, 1.0, uK);
  if (night > 0.0 && d.y > 0.0) {
    vec2 at2 = vec2(atan(d.x, d.z) * 30.0, asin(clamp(d.y, -1.0, 1.0)) * 34.0);
    float band = exp(-pow((dot(d, normalize(vec3(uSun.z, 0.9, -uSun.x)))) * 2.6, 2.0));
    c += vec3(0.22, 0.17, 0.4) * band * night * (0.35 + 0.65 * noise(at2 * 0.22 + 20.0, 4096.0)) * smoothstep(0.0, 0.3, d.y);
    for (int i = 0; i < 2; i++) {
      vec2 cell = at2 * (i == 0 ? 1.0 : 2.1) + float(i) * 17.0, id = floor(cell);
      float h = hash(id + 7.0);
      vec2 off = vec2(hash(id + 3.0), hash(id + 11.0)) * 0.6 + 0.2;
      c += mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.88, 0.7), hash(id + 5.0)) * step(0.72 - 0.2 * band, h) * (1.0 - smoothstep(0.0, i == 0 ? 0.13 : 0.16, length(fract(cell) - off))) * night * smoothstep(0.03, 0.2, d.y) * (0.55 + 0.45 * sin(uT * 2.4 + h * 90.0));
    }
    vec3 ahead = normalize(vec3(uSun.x, 0.0, uSun.z)), side = vec3(ahead.z, 0.0, -ahead.x);
    vec2 q = vec2(dot(d, side), d.y) / max(0.2, dot(d, ahead));
    if (dot(d, ahead) > 0.2) for (int i = 0; i < 9; i++) {
      float k = (float(i) - 4.0) / 4.0;
      vec2 s = vec2(k * 0.46, 0.66 + 0.1 * (1.0 - k * k) + (mod(float(i), 2.0) < 0.5 ? 0.1 : 0.0));
      float r = length(q - s);
      c += vec3(1.0, 0.86, 0.55) * night * (exp(-r * 130.0) * 1.6 + exp(-r * 34.0) * 0.3);
    }
  }
  if (d.y < 0.0 && uOver > 0.0) {
    float far = uDeck / max(-d.y, 0.002);
    c = mix(c, deck(cameraPosition.xz + d.xz * far, far, d), smoothstep(0.0, 0.03, -d.y));
  }
  gl_FragColor = vec4(min(c, vec3(1.2)) * uA, uA);
}`,
    }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = -9;
  const sea = new THREE.Mesh(
    new THREE.CircleGeometry(400, 48).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      ...LAID,
      depthWrite: true,
      uniforms: own,
      vertexShader: `
varying vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9999); }`,
      fragmentShader: `
varying vec3 vW;
uniform float uA, uOver;
${NOISE}
${CLOUDS}
void main() {
  vec3 v = vW - cameraPosition;
  float far = length(v);
  v /= far;
  float a = uA * uOver;
  gl_FragColor = vec4(min(mix(deck(vW.xz, far, v), horizon(0.5), smoothstep(0.03, 0.0, -v.y)), vec3(1.2)) * a, a);
}`,
    }),
  );
  sea.frustumCulled = false;
  sea.renderOrder = -8;
  const g = new THREE.Group();
  g.add(dome, sea);
  return {
    obj: g,
    pose(pr, t, camera) {
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      own.uK.value = pr.k;
      own.uSun.value.set(pr.nx, 0, pr.nz);
      const y = pr.y + CLOUD;
      own.uDeck.value = camera.position.y - y;
      own.uOver.value = Math.max(0, Math.min(1, (camera.position.y - y - 0.5) / 3));
      dome.visible = pr.a > 0.004;
      sea.visible = dome.visible && own.uOver.value > 0.004;
      sea.position.set(camera.position.x, y, camera.position.z);
    },
  };
}


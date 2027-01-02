// The Clans' dead, who lay down beside Winterkeep rather than use it (winterkeeps.ts): the few in front, each a whole figure;
// the ranks behind them, drawn all together; and their axe again, made of ice, as long as a street. See cutaway.ts for what
// each kind's numbers mean.

import * as THREE from 'three';
import { AXE_GRIP, AXE_LONG } from './axeblows';
import { type Character, makeCharacter, ready } from './characters';
import { freeze, lighten } from './crowd';
import { ground, type PropKind } from './cutaway';
import { axeWhole } from './frostaxe';
import { CRACK, NOISE } from './noise';
import type { Look } from './props2';
import { likeness, veilMat } from './props3';
import { LAID, screen } from './props7';
import { between, REST, type Stance } from './stance';

export const lookForFrost = (kind: PropKind): Look | null => (kind === 'clansman' ? clansman() : kind === 'clanranks' ? clanranks() : kind === 'iceaxe' ? iceaxe() : null);

/** How tall one is, as made. */
const TALL = 2.3;
/** Axe on the shoulder; stood at arm's length beside them, its foot on the ground (well clear of a head that nods); held up to the sky; drawn back; and through them. */
export const CLAN: Stance[] = (
  [
    { drop: 0.04, r: [-0.32, -0.3, 0.5], rt: [-0.5, 0.55, -0.66], l: [0.36, -0.88, 0.1], rf: [-0.34, 0, 0.05], lf: [0.34, 0, -0.05] },
    { drop: 0.04, lean: 0.03, r: [-0.92, -0.2, 0.25], rt: [-0.1, 1, 0], l: [0.34, -0.9, 0.08], rf: [-0.4, 0, 0.04], lf: [0.4, 0, 0] },
    { drop: 0.02, lean: -0.16, r: [-0.24, 0.94, 0.1], rt: [-0.12, 1, 0], l: [0.62, 0.3, 0.3], rf: [-0.38, 0, -0.1], lf: [0.38, 0, 0.12], nod: -0.3 },
    { drop: 0.3, lean: -0.05, twist: -0.6, r: [-0.4, 0.5, -0.3], rt: [-0.2, 0.5, -0.85], l: [0.1, 0.55, 0.3], rf: [-0.45, 0, -0.4], lf: [0.45, 0, 0.4], nod: -0.1 },
    { drop: 0.45, lean: 0.6, twist: 0.4, r: [0.05, -0.35, 0.9], rt: [0.05, -0.15, 1], l: [0.05, -0.5, 0.75], rf: [-0.4, 0, -0.55], lf: [0.45, 0, 0.55], nod: -0.3 },
  ] as Partial<Stance>[]
).map((s) => ({ ...REST, ...s }));
export const NODDED = 0.55;

const make = () => {
  const outfit = ready('barbarian');
  // (On the new body he's a beard of his own.)
  return makeCharacter('mage', { outfit, weapon: 'axe', staff: 'winterkeep', blade: '#c4f2ff', trim: '#7e94b8', hair: outfit === 'barbarian' ? 'beard' : undefined });
};
/** Where the eyes are in one of them stood as he is (across, up and ahead), if he's on the new body: they're made for that one's face. */
function eyesOf(ch: Character): [number, number, number] | null {
  const e = ready('barbarian') === 'barbarian' ? null : ch.root.getObjectByName('eyel');
  if (!e) return null;
  ch.root.updateMatrixWorld(true);
  const p = ch.root.worldToLocal(e.getWorldPosition(new THREE.Vector3()));
  return [p.x, p.y, p.z];
}

function clansman(): Look {
  const g = new THREE.Group();
  const uCol = { value: new THREE.Color('#9fd4ff') };
  const uA = { value: 1 };
  const veil = veilMat();
  const likes = new Map<THREE.Material, THREE.Material>();
  const ch = make();
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#eaffff', transparent: true, fog: false });
  const eyes: THREE.Mesh[] = [];
  if (ch) {
    const meshes: THREE.Mesh[] = [];
    ch.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
    });
    for (const m of meshes) {
      const was = m.material as THREE.Material;
      if (!likes.has(was)) likes.set(was, likeness(was, uCol, uA));
      m.material = likes.get(was)!;
      m.castShadow = m.receiveShadow = false;
      m.frustumCulled = false;
      m.renderOrder = 4;
      const under = m.clone(false) as THREE.Mesh;
      under.material = veil;
      under.renderOrder = 3;
      m.parent?.add(under);
    }
    const head = ch.root.getObjectByName('head');
    const small = eyesOf(ch) !== null;
    for (const s of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(small ? 0.021 : 0.052, 8, 6).scale(1, small ? 0.8 : 1.25, 0.6), eyeMat);
      if (small) e.position.copy(ch.root.getObjectByName(s < 0 ? 'eyer' : 'eyel')!.position);
      else e.position.set(0.128 * s, 0.4, 0.44);
      e.renderOrder = 6;
      e.frustumCulled = false;
      head?.add(e);
      eyes.push(e);
    }
    g.add(ch.root);
  }
  let last = -1;
  return {
    obj: g,
    pose(pr, t) {
      if (!ch) return;
      uCol.value.set(pr.color);
      uA.value = pr.a;
      eyeMat.opacity = Math.min(1, pr.a * 1.6);
      const dt = last < 0 || t < last || t - last > 0.25 ? 0.016 : t - last;
      const i = Math.min(CLAN.length - 2, Math.max(0, Math.floor(pr.h)));
      const s = between(CLAN[i], CLAN[i + 1], Math.min(1, Math.max(0, pr.h - i)));
      ch.stance = { ...s, walk: pr.m ? 1 : 0, drop: pr.m ? 0 : s.drop, nod: s.nod + pr.ty * NODDED };
      ch.gait = pr.m ? { clip: pr.m > 1 ? 'Running_A' : 'Walking_A', metres: pr.k / (pr.r / TALL) } : null;
      ch.root.position.set(pr.x, pr.y, pr.z);
      ch.root.rotation.y = Math.atan2(pr.nx, pr.nz);
      ch.root.scale.setScalar(pr.r / TALL);
      ch.locomote(0, false);
      ch.update(dt);
      last = t;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------

export const FILES = 11;
export const ROWS = 5;
const MANY = FILES * ROWS;
/** How they stand: with their axes on their shoulders, two halves of a stride, axes up, two halves of a run. */
type Way = [stance: number, gait: string | null, metres: number];
const WAYS: Way[] = [[0, null, 0], [0, 'Walking_A', 0.25], [0, 'Walking_A', 1.05], [2, null, 0], [3, 'Running_A', 0.4], [3, 'Running_A', 1.7]];
/** Metres to a half of each. */
const HALF = { walk: 0.8, run: 1.3 };
let baked: THREE.BufferGeometry[] | null = null;
/** ...and which figure they were made from, and where that has its eyes in each. */
let from = '';
let sees: ([number, number, number] | null)[] = [];
/** One of them in each of those ways, worked out once. */
function ranks(): THREE.BufferGeometry[] {
  if (baked && from === ready('barbarian')) return baked;
  from = ready('barbarian');
  const ch = make();
  if (!ch) return [];
  sees = [];
  const plain = new THREE.MeshBasicMaterial();
  const parts = new Map();
  const all = WAYS.map(([i, clip, metres]) => {
    ch.stance = { ...CLAN[i], walk: clip ? 1 : 0, drop: clip ? 0 : CLAN[i].drop };
    ch.gait = clip ? { clip, metres } : null;
    ch.locomote(0, false);
    for (let n = 0; n < 12; n++) ch.update(0.05);
    sees.push(eyesOf(ch));
    return freeze(ch, plain, parts).map(([g]) => g);
  });
  const light = all[0].map((_, k) => lighten(all.map((p) => p[k]), 4, 0.075));
  // (All its pieces are the one colour, so they're one thing.)
  baked = WAYS.map((_, w) => {
    const pieces = light.map((l) => l[w]);
    const pos: number[] = [];
    const nor: number[] = [];
    for (const g of pieces) {
      const ix = g.index!.array;
      const [p, q] = [g.attributes.position.array, g.attributes.normal.array];
      for (let i = 0; i < ix.length; i++) for (let k = 0; k < 3; k++) {
        pos.push(p[ix[i] * 3 + k]);
        nor.push(q[ix[i] * 3 + k]);
      }
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(pos), 3));
    out.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(nor), 3));
    return out;
  });
  return baked;
}

function clanranks(): Look {
  const g = new THREE.Group();
  const geos = ranks();
  const u = { uC: { value: new THREE.Color() }, uA: { value: 1 }, uTall: { value: TALL } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    depthWrite: true,
    side: THREE.FrontSide,
    uniforms: u,
    vertexShader: `
varying vec3 vN, vV;
varying float vUp, vSee;
uniform float uTall;
attribute float aSee;
void main() {
  vUp = position.y / uTall;
  vSee = aSee;
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
varying vec3 vN, vV;
varying float vUp, vSee;
uniform vec3 uC;
uniform float uA;
void main() {
  vec3 n = normalize(vN);
  float edge = pow(1.0 - abs(dot(n, normalize(vV))), 2.2);
  float a = uA * vSee * smoothstep(-0.02, 0.22, vUp);
  if (a < 0.02) discard;
  vec3 col = mix(uC * (0.4 + 0.3 * n.y), uC * 1.1 + 0.4, edge * 0.85);
  gl_FragColor = vec4(col * a, a);
}`,
  });
  const meshes = geos.map((geo) => {
    const m = new THREE.InstancedMesh(geo.clone(), mat, MANY);
    m.geometry.setAttribute('aSee', new THREE.InstancedBufferAttribute(new Float32Array(MANY), 1));
    m.frustumCulled = false;
    m.renderOrder = 2;
    m.count = 0;
    g.add(m);
    return m;
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#dffaff', transparent: true, fog: false, depthWrite: false });
  const eyes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 5), eyeMat, MANY * 2);
  eyes.frustumCulled = false;
  eyes.renderOrder = 5;
  g.add(eyes);
  const at = new THREE.Object3D();
  const eye = new THREE.Object3D();
  return {
    obj: g,
    pose(pr) {
      screen(u.uC, pr.color);
      u.uA.value = pr.a;
      eyeMat.opacity = Math.min(1, pr.ty);
      const yaw = Math.atan2(pr.nx, pr.nz);
      const [sx, cz] = [Math.sin(yaw), Math.cos(yaw)];
      const half = pr.m === 3 ? HALF.run : HALF.walk;
      for (const m of meshes) m.count = 0;
      let e = 0;
      for (let i = 0; i < MANY; i++) {
        const row = Math.floor(i / FILES);
        const f = (i % FILES) - (FILES - 1) / 2;
        // (Each keeps his own place, and his own step on the run; on the march they step together.)
        const r1 = Math.sin(i * 12.9898) * 0.5;
        const r2 = Math.sin(i * 78.233) * 0.5;
        const e0 = f * pr.r + r1 * 0.5 + (row % 2 ? pr.r / 2 : 0);
        const d = -row * pr.r * 1.05 + r2 * 0.6 + (pr.m === 3 ? pr.k * (0.9 + 0.2 * r1) : pr.k);
        // (Round you and whoever's beside you, not through you.)
        if (pr.m === 3 && e0 > -1.5 && e0 < 3.3) continue;
        const x = pr.x + sx * d + cz * e0;
        const z = pr.z + cz * d - sx * e0;
        // (Out of the white, those in front first; and gone again once they're as far as they were going.)
        const see = Math.min(1, Math.max(0, pr.h * (ROWS + 1) - row)) * (pr.tx > 0 ? Math.min(1, Math.max(0, (pr.tx - d) / 5)) : 1);
        if (see <= 0) continue;
        const half2 = Math.floor(pr.k / half + (pr.m === 3 ? r1 * 2 + 4 : 0)) % 2;
        const w = pr.m === 0 ? 0 : pr.m === 1 ? 1 + half2 : pr.m === 2 ? 3 : 4 + half2;
        const m = meshes[w];
        if (!m) continue;
        const s = 0.98 + 0.1 * r2;
        const bob = pr.m === 1 ? 0.03 * Math.abs(Math.sin((pr.k / half) * Math.PI)) : pr.m === 3 ? 0.12 * Math.abs(Math.sin((pr.k / half + r1 * 2) * Math.PI)) : 0;
        at.position.set(x, ground(x, z) + bob, z);
        at.rotation.y = yaw + r1 * 0.1;
        at.scale.setScalar(s);
        at.updateMatrix();
        (m.geometry.attributes.aSee as THREE.InstancedBufferAttribute).setX(m.count, see);
        m.setMatrixAt(m.count++, at.matrix);
        const look = sees[w];
        for (const q of [-1, 1]) {
          const [ex, ez, up] = look ? [look[0] * s + (q < 0 ? -0.112 * s : 0), look[2] * s, look[1] * s] : [0.13 * q * s, (pr.m === 3 ? 0.68 : 0.46) * s, (pr.m === 3 ? 1.6 : 1.72) * s];
          eye.scale.setScalar(look ? 0.45 : 1);
          eye.position.set(x + cz * ex + sx * ez, ground(x, z) + bob + up, z - sx * ex + cz * ez);
          eye.updateMatrix();
          eyes.setMatrixAt(e++, eye.matrix);
        }
      }
      eyes.count = e;
      eyes.instanceMatrix.needsUpdate = true;
      for (const m of meshes) {
        m.visible = m.count > 0;
        m.instanceMatrix.needsUpdate = true;
        m.geometry.attributes.aSee.needsUpdate = true;
      }
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------

function iceaxe(): Look {
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    depthWrite: true,
    uniforms: { uC: { value: new THREE.Color() }, uA: { value: 1 }, uGrow: { value: 1 }, uT: { value: 0 } },
    vertexShader: `
varying vec3 vN, vP, vV;
void main() {
  vP = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
varying vec3 vN, vP, vV;
uniform vec3 uC;
uniform float uA, uGrow, uT;
${NOISE}
${CRACK}
void main() {
  float up = (vP.y + ${AXE_GRIP.toFixed(2)}) / ${AXE_LONG.toFixed(2)};
  float grain = noise(vP.xy * 9.0 + vP.z * 7.0 + 40.0, 4096.0);
  float come = uGrow * 1.3 - up - 0.22 * grain;
  if (come < 0.0) discard;
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float rim = pow(1.0 - abs(dot(n, normalize(vV))), 1.8);
  float day = 0.5 + 0.5 * max(0.0, dot(n, normalize(vec3(0.35, 0.85, 0.3))));
  float m = crack(vP.xy * 3.2 + 30.0 + 0.3 * grain);
  float vein = 1.0 - smoothstep(0.02, 0.07, m);
  vec3 deep = vec3(0.12, 0.36, 0.6);
  vec3 col = mix(deep, uC * 0.85, 0.4 + 0.4 * grain) * day + uC * rim * 0.9 + vec3(0.8, 0.96, 1.0) * vein * 0.55;
  col = mix(col, vec3(1.0), smoothstep(0.1, 0.0, come) * step(uGrow, 0.999));
  float a = uA * mix(0.86, 1.0, rim);
  gl_FragColor = vec4(col * a, a);
}`,
  });
  const body = new THREE.Mesh(axeWhole(), mat);
  body.frustumCulled = false;
  body.renderOrder = 3;
  const g = new THREE.Group();
  g.add(body);
  const [Y, F, Z] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const basis = new THREE.Matrix4();
  return {
    obj: g,
    pose(pr, t) {
      screen(mat.uniforms.uC, pr.color);
      mat.uniforms.uA.value = pr.a;
      mat.uniforms.uGrow.value = pr.h;
      mat.uniforms.uT.value = t;
      Y.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).normalize();
      F.set(-pr.nx, -pr.ny, -pr.nz).addScaledVector(Y, pr.nx * Y.x + pr.ny * Y.y + pr.nz * Y.z).normalize();
      Z.crossVectors(F, Y);
      basis.makeBasis(F, Y, Z);
      body.quaternion.setFromRotationMatrix(basis);
      const s = pr.r / AXE_LONG;
      body.scale.setScalar(s);
      body.position.set(pr.x, pr.y, pr.z).addScaledVector(Y, AXE_GRIP * s);
    },
  };
}

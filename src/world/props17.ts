// The judge of Scales of Truth (spells8.ts): the model (made with Meshy, given its bones by scripts/rig-judge.py), moved
// here; and what it holds, made here so that they're free of it: scales that tip, and a sword of light.

import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CardSprite } from './fxkit';
import { modelNow } from './models';
import type { Look } from './props2';
import { LAID } from './props7';
import { JUDGE } from './scales';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const NONE = new THREE.Quaternion();
const lerp3 = THREE.MathUtils.lerp;
const turnOf = (axis: THREE.Vector3, a: number) => new THREE.Quaternion().setFromAxisAngle(axis, a);
/** Its sword arm: lifted over its head; and brought down before it. (Each turn's from how it stands, in its own space.) */
const LIFTED = { armS: turnOf(Z, -2.23), foreS: turnOf(Z, -0.31) };
const BROUGHT = { armS: turnOf(X, -0.8), foreS: turnOf(X, -0.4) };

interface Figure {
  obj: THREE.Object3D;
  mat: THREE.MeshLambertMaterial;
  bones: Record<string, THREE.Bone>;
  /** Each bone as it stands: which way it lies in the figure's own space, and its parent's the other way round. */
  rest: Record<string, { lies: THREE.Quaternion; under: THREE.Quaternion }>;
}

function figure(): Figure | null {
  const gltf = modelNow('mJudge');
  if (!gltf) return null;
  const obj = cloneSkinned(gltf.scene);
  let map: THREE.Texture | null = null;
  const bones: Figure['bones'] = {};
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) map = map ?? (m.material as THREE.MeshStandardMaterial).map ?? null;
    if ((o as THREE.Bone).isBone) bones[o.name] = o as THREE.Bone;
  });
  // (Lit partly from within by its own colours, so it isn't lost against the sky or drowned by a spell's light.)
  const mat = new THREE.MeshLambertMaterial({ map, transparent: true, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.4 });
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.material = mat;
    m.frustumCulled = false;
  });
  obj.updateMatrixWorld(true);
  const rest: Figure['rest'] = {};
  for (const [name, b] of Object.entries(bones)) rest[name] = { lies: b.getWorldQuaternion(new THREE.Quaternion()), under: b.parent!.getWorldQuaternion(new THREE.Quaternion()).invert() };
  // (Modelled about its middle: its feet put at 0.)
  obj.position.y = JUDGE.tall / 2;
  return { obj, mat, bones, rest };
}

const GOLD = { color: '#e8b040', emissive: '#8a5a10' };
/** A pan on its three chains, hung from 0. */
function panGeometry() {
  const { drop } = JUDGE;
  const r = 0.135;
  const parts: THREE.BufferGeometry[] = [new THREE.LatheGeometry([[0, -0.075], [0.06, -0.066], [0.105, -0.04], [r, 0], [r + 0.012, 0.006], [r - 0.01, 0.006], [0.09, -0.028], [0, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 20).translate(0, -drop, 0)];
  const long = Math.hypot(r, drop);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    parts.push(new THREE.CylinderGeometry(0.0055, 0.0055, long, 4).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, new THREE.Vector3(-Math.sin(a) * r, drop, -Math.cos(a) * r).normalize())).translate((Math.sin(a) * r) / 2, -drop / 2, (Math.cos(a) * r) / 2));
  }
  return mergeGeometries(parts.map((g) => g.toNonIndexed()))!;
}
function beamGeometry() {
  const { half } = JUDGE;
  const parts: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    parts.push(new THREE.CylinderGeometry(0.009, 0.018, half, 8).rotateZ((-s * Math.PI) / 2).translate((s * half) / 2, 0, 0));
    parts.push(new THREE.SphereGeometry(0.019, 8, 6).translate(s * half, 0, 0));
  }
  parts.push(new THREE.SphereGeometry(0.034, 12, 8));
  return mergeGeometries(parts.map((g) => g.toNonIndexed()))!;
}
/** A blade of light along +y, one long, its hilt at 0. */
const bladeGeometry = (w: number) => new THREE.LatheGeometry([[0, 0], [w * 0.8, 0.02], [w, 0.12], [w * 0.8, 0.82], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 4).scale(1, 1, 0.45);

export function judge(): Look {
  const obj = new THREE.Group();
  const body = new THREE.Group();
  obj.add(body);
  let made: Figure | null = null;
  const gold = new THREE.MeshLambertMaterial({ ...GOLD, transparent: true });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.1, 6).translate(0, -0.05, 0), gold);
  const beam = new THREE.Mesh(beamGeometry(), gold);
  const panGeo = panGeometry();
  const pans = [new THREE.Mesh(panGeo, gold), new THREE.Mesh(panGeo, gold)];
  const core = new THREE.MeshBasicMaterial({ color: '#fffbe8', transparent: true, fog: false });
  const sheen = new THREE.MeshBasicMaterial({ color: '#ffc23c', transparent: true, fog: false, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide });
  const sword = new THREE.Group();
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.17, 6).rotateZ(Math.PI / 2).translate(0, 0.02, 0), gold);
  const blade = new THREE.Mesh(bladeGeometry(0.03), core);
  const glare = new THREE.Mesh(bladeGeometry(0.075), sheen);
  glare.renderOrder = 6;
  sword.add(guard, blade, glare);
  body.add(stem, beam, ...pans, sword);
  for (const m of [stem, beam, ...pans, guard, blade, glare]) m.frustumCulled = false;
  const heaps = [new CardSprite(), new CardSprite()];
  // The light behind its head: smooth all the way out (seen close to, against plain sky).
  const glow = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uA: { value: 0 } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uA; varying vec2 vAt; void main() { float d = max(0.0, 1.0 - length(vAt)); float g = d * d * (0.55 + 0.75 * d); gl_FragColor = vec4(vec3(1.0, 0.82, 0.46) * g * uA, g * uA * 0.55); }',
  });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glow);
  halo.position.set(0, 1.76, -0.14);
  halo.renderOrder = 4;
  body.add(halo);
  for (const c of heaps) obj.add(c.mesh);

  const own: Record<string, THREE.Quaternion> = {};
  const total: Record<string, THREE.Quaternion> = {};
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  const hand = new THREE.Vector3();
  /** Turn a bone by `d` from how it stands (in the figure's own space; whatever it hangs from carries it besides). */
  const turn = (name: string, d: THREE.Quaternion) => {
    const b = made!.bones[name];
    const r = made!.rest[name];
    if (b && r) b.quaternion.copy(r.under).multiply(d).multiply(r.lies);
  };
  const spin = (name: string, ...by: [THREE.Vector3, number][]) => {
    const d = (own[name] ??= new THREE.Quaternion()).identity();
    for (const [axis, a] of by) d.multiply(q.setFromAxisAngle(axis, a));
    turn(name, d);
    return d;
  };

  return {
    obj,
    pose(pr, t, camera) {
      if (!made) {
        made = figure();
        if (made) body.add(made.obj);
      }
      const k = pr.r / JUDGE.tall;
      const yaw = Math.hypot(pr.tx - pr.x, pr.tz - pr.z) > 0.01 ? Math.atan2(pr.tx - pr.x, pr.tz - pr.z) : 0;
      body.position.set(pr.x, pr.y, pr.z);
      body.rotation.y = yaw;
      body.scale.setScalar(k);
      const a = pr.a;
      for (const m of [gold, core]) m.opacity = a;
      const [lift, down] = [pr.k, pr.m];
      hand.set(-0.395, 1.04, 0.255);
      if (made) {
        made.mat.opacity = a;
        // Breathing: its wings never quite still, the tips a little behind.
        const open = 0.32 * pr.h + 0.05 * Math.sin(t * 1.1);
        const tip = 0.24 * pr.h + 0.06 * Math.sin(t * 1.1 - 0.7);
        const back = 0.42 * down - 0.12 * lift * (1 - down);
        spin('wingS', [Y, -back], [Z, -open]);
        spin('wingH', [Y, back], [Z, open]);
        spin('wingS2', [Z, -tip]);
        spin('wingH2', [Z, tip]);
        const bow = 0.02 * Math.sin(t * 0.9) - 0.1 * lift * (1 - down) + 0.46 * down;
        const chest = spin('chest', [X, bow]);
        // (Its head's bent to whoever it's looking down at.)
        spin('head', [X, 0.16 + 0.12 * down], [Z, 0.03 * Math.sin(t * 0.7)]);
        for (const n of ['armS', 'foreS'] as const) {
          const d = (own[n] ??= new THREE.Quaternion()).copy(NONE).slerp(LIFTED[n], lift);
          turn(n, d.slerp(BROUGHT[n], down));
        }
        // (What hangs from the arms goes on hanging.)
        const arm = (total.s ??= new THREE.Quaternion()).copy(chest).multiply(own.armS).multiply(own.foreS);
        turn('sleeveS', (own.sleeveS ??= new THREE.Quaternion()).copy(arm).slerp(NONE, 0.12).invert());
        const sway = spin('armH', [X, 0.02 * Math.sin(t * 0.9 + 1) - bow * 0.8]);
        turn('sleeveH', (own.sleeveH ??= new THREE.Quaternion()).copy(chest).multiply(sway).invert());
        obj.updateMatrixWorld(true);
        made.bones.handS?.getWorldPosition(hand);
        body.worldToLocal(hand);
        made.bones.handH?.getWorldPosition(w);
        body.worldToLocal(w);
      } else w.set(0.487, 1.455, 0.3);
      // The scales, hung from its hand: the beam tipped, the pans straight down whatever it does.
      const { half, dip, hang } = JUDGE;
      stem.position.set(w.x, w.y, w.z + 0.03);
      const by = w.y - 0.1;
      const bz = w.z + hang.z - 0.3;
      const tipped = pr.nx * dip;
      beam.position.set(w.x, by, bz);
      beam.rotation.z = -tipped;
      const load = [Math.max(0, -pr.nx), Math.max(0, pr.nx)];
      pans.forEach((p, i) => {
        const s = i ? 1 : -1;
        p.position.set(w.x + s * half * Math.cos(tipped), by - s * half * Math.sin(tipped), bz);
        p.rotation.z = 0.05 * Math.sin(t * 2.1 + i * 2);
        v.set(p.position.x, p.position.y - JUDGE.drop + 0.03, bz);
        body.localToWorld(v);
        heaps[i].show('light', v.x, v.y, v.z, pr.r * (0.12 + 0.2 * load[i]), i ? '#ffc93c' : '#ff4a3a', a * (0.55 + 0.45 * load[i]) * (1 - 0.75 * lift), camera, { hot: 0.35 + 0.4 * load[i] });
      });
      // The sword: point down by its side, up over its head, and down before it.
      sword.visible = pr.nz > 0.01;
      if (sword.visible) {
        sword.position.copy(hand);
        const from = -0.3 * lift; // (leaning back, before it comes down)
        // (The way from its hand to whatever it's come down on.)
        v.set(pr.tx, pr.ty, pr.tz);
        body.worldToLocal(v).sub(hand);
        const reach = v.length();
        const ang = THREE.MathUtils.lerp(from, Math.atan2(v.z, v.y), down);
        w.set(lerp3(-0.05, v.x / Math.max(0.01, reach), down), Math.cos(ang), Math.sin(ang)).normalize();
        // (Raised, it turns out and up past its side.)
        const up = Math.min(1, lift);
        if (up < 1) {
          const c = up * Math.PI;
          w.set(-Math.sin(c) - 0.2 * (1 - up), -Math.cos(c), 0.12 * (1 - up) - 0.29 * up).normalize();
        }
        q.setFromUnitVectors(Y, w);
        sword.quaternion.copy(q);
        const long = lerp3(1.05 + 0.4 * up, reach * 1.06, down) * pr.nz;
        sword.scale.set(1 + 0.6 * up, long, 1 + 0.6 * up);
        guard.scale.set(1, 1 / Math.max(0.01, long), 1);
        sheen.opacity = a * pr.nz * (0.5 + 0.1 * Math.sin(t * 17));
      }
      // A light behind its head.
      halo.scale.setScalar(1 + 0.35 * pr.nz + 0.03 * Math.sin(t * 2));
      glow.uniforms.uA.value = a * (0.55 + 0.45 * pr.nz);
      obj.visible = a > 0.01;
    },
  };
}

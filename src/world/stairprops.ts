// The echo in the Tenth Step: whoever holds it, in light, doing what they'd do with it. See cutaway.ts for what its numbers mean.

import * as THREE from 'three';
import { makeCharacter, ready } from './characters';
import type { PropKind } from './cutaway';
import type { Look } from './props2';
import { likeness, veilMat } from './props3';
import { litSteps } from './stairarms';
import { STEPS } from './stairfall';
import { between, REST, type Stance } from './stance';

export const lookForStair = (kind: PropKind): Look | null => (kind === 'stairecho' ? echo() : null);

const TALL = 2.3;
/** Drawn right back and low; struck up over the head; and run through with it. */
const DOES: Stance[] = (
  [
    { drop: 0.55, lean: 0.35, twist: -0.9, r: [-0.62, -0.62, -0.05], l: [0.06, -0.62, 0.52], rt: [-0.5, -0.35, -0.8], rf: [-0.55, 0, -0.35], lf: [0.45, 0, 0.5], nod: -0.2 },
    { drop: 0.02, lean: -0.3, twist: 0.6, r: [0.02, 0.78, 0.5], l: [0.34, 0.5, 0.6], rt: [0.3, 0.92, 0.2], rf: [-0.4, 0, -0.35], lf: [0.45, 0, 0.3], nod: -0.5 },
    { drop: 0.5, lean: 0.6, twist: 0.45, r: [-0.05, -0.2, 0.95], l: [0.2, -0.35, 0.7], rt: [0.02, 0.02, 1], rf: [-0.35, 0, -0.75], lf: [0.4, 0, 0.6], nod: -0.45 },
  ] as Partial<Stance>[]
).map((s) => ({ ...REST, ...s }));

function echo(): Look {
  const g = new THREE.Group();
  const uCol = { value: new THREE.Color('#fff3c4') };
  const uA = { value: 1 };
  const veil = veilMat();
  const likes = new Map<THREE.Material, THREE.Material>();
  const ch = makeCharacter('mage', { outfit: ready('mage'), weapon: 'spear', staff: 'tenthstep', blade: '#a9d2ff', trim: '#e6b84a' });
  if (ch) {
    if (ch.steps) litSteps(ch.steps, STEPS);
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
      under.frustumCulled = false;
      m.parent?.add(under);
    }
    g.add(ch.root);
  }
  let last = -1;
  return {
    obj: g,
    pose(pr, t, _camera, cut) {
      if (!ch) return;
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      uCol.value.set(pr.color);
      uA.value = pr.a;
      const dt = last < 0 || t < last || t - last > 0.25 ? 0 : t - last;
      const i = Math.min(DOES.length - 2, Math.max(0, Math.floor(pr.h)));
      ch.stance = between(DOES[i], DOES[i + 1], Math.min(1, pr.h - i));
      ch.root.position.set(pr.x, pr.y, pr.z);
      ch.root.rotation.y = Math.hypot(dx, dz) > 1e-2 ? Math.atan2(dx, dz) : cut.yaw;
      ch.root.scale.setScalar(pr.r / TALL);
      ch.locomote(0, false);
      ch.update(dt);
      last = t;
    },
  };
}

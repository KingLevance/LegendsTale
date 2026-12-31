import { describe, expect, it, jest } from '@jest/globals';
import * as THREE from 'three';
import { Poser } from '../poser';
import { REST, type Stance } from '../stance';

/** The bones a stance moves, set out as in the models, in a figure turned and grown as a giant king is. */
function figure() {
  const root = new THREE.Group();
  root.position.set(3, 1, -2);
  root.rotation.y = 0.8;
  root.scale.setScalar(4);
  const all: Record<string, THREE.Object3D> = {};
  const bone = (name: string, on: THREE.Object3D, x: number, y: number, z: number) => {
    const b = (all[name] = new THREE.Bone());
    b.name = name;
    b.position.set(x, y, z);
    b.rotation.set(0.05 * x, 0.1, 0.07 * y);
    on.add(b);
    return b;
  };
  const hips = bone('hips', root, 0, 1, 0);
  const chest = bone('chest', bone('spine', hips, 0, 0.2, 0), 0, 0.3, 0);
  bone('head', chest, 0, 0.4, 0);
  for (const [s, side] of [['r', -1], ['l', 1]] as const) {
    const hand = bone(`hand${s}`, bone(`lowerarm${s}`, bone(`upperarm${s}`, chest, 0.25 * side, 0.3, 0), 0.05 * side, -0.35, 0), 0, -0.35, 0.03);
    bone(`handslot${s}`, hand, 0, -0.1, 0.02).add(new THREE.Group());
    bone(`foot${s}`, bone(`lowerleg${s}`, bone(`upperleg${s}`, hips, 0.15 * side, -0.05, 0), 0, -0.45, 0.02), 0, -0.45, -0.02);
  }
  return { root, all };
}
/** Into a stance, and where that puts every bone worked out: which is left, in the game, till he's drawn. */
function put(poser: Poser, root: THREE.Object3D, s: Partial<Stance>) {
  poser.apply({ ...REST, ...s });
  root.updateWorldMatrix(true, true);
}
const STANCES: Partial<Stance>[] = [
  { drop: 0.3, hip: 0.4, lean: 0.5, twist: -0.8, tip: 0.2, nod: 0.3, look: -0.4, r: [-0.2, 0.9, 0.3], rt: [0, 0.7, 0.7], rf: [-0.4, 0, 0.5], lf: [0.4, 0.1, -0.5] },
  { drop: 0.1, l: [0.2, 0.2, 0.9], lp: 1, hang: 1 },
  { hang: 0.4, r: [-0.8, 0.1, 0.1], rp: 0.5, rt: [0.5, 0.2, 0] },
];

describe('a figure put into a stance', () => {
  // (Which way each bone lies is read off where it was last worked out to be: so nothing may be left out of date.)
  it('has every bone where its joints say it is', () => {
    const { root, all } = figure();
    const poser = new Poser(root, root);
    for (const s of STANCES) {
      put(poser, root, s);
      const joints = (poser as unknown as { all: { o: THREE.Object3D; at: THREE.Vector3; lies: THREE.Quaternion }[] }).all;
      expect(joints.length).toBeGreaterThan(15);
      for (const { o, at, lies } of joints) {
        // (Whatever size he is, it's all worked out as if he were the size he was made.)
        const from = root.position;
        expect(o.getWorldPosition(new THREE.Vector3()).sub(from).divide(root.scale).add(from).distanceTo(at)).toBeLessThan(1e-6);
        expect(o.getWorldQuaternion(new THREE.Quaternion()).angleTo(lies)).toBeLessThan(1e-6);
      }
      poser.undo();
    }
  });

  it('lets go of an arm with the elbow where it’ll be once it has', () => {
    const { root, all } = figure();
    for (const s of ['l', 'r'] as const) all[`lowerarm${s}`].rotation.set(-0.5, 0, 0.3);
    const poser = new Poser(root, root);
    const elbows = () => ['lowerarml', 'lowerarmr'].map((n) => new THREE.Vector3().setFromMatrixPosition(all[n].matrixWorld));
    root.updateWorldMatrix(true, true);
    let was = elbows();
    // (Out to the side and up from however the clip has it, a frame at a time: no frame of it may jump.)
    for (let i = 1; i <= 40; i++) {
      const k = i / 40;
      put(poser, root, { drop: 0, walk: 1, l: [0.24, -0.36, 0.62], r: [-0.24, -0.36, 0.62], ls: 1 - k, rs: 1 - k });
      const now = elbows();
      now.forEach((e, j) => expect(e.distanceTo(was[j])).toBeLessThan(4 * 0.05));
      was = now;
      poser.undo();
    }
  });

  it('puts the hand where it was asked for', () => {
    const { root, all } = figure();
    const len = 4 * (all.lowerarmr.position.length() + all.handr.position.length());
    put(new Poser(root, root), root, { r: [0, 0.2, 0.7] });
    const from = new THREE.Vector3().setFromMatrixPosition(all.upperarmr.matrixWorld);
    const to = new THREE.Vector3().setFromMatrixPosition(all.handr.matrixWorld).sub(from).divideScalar(len);
    const turned = to.applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.8);
    expect(turned.distanceTo(new THREE.Vector3(0, 0.2, 0.7))).toBeLessThan(1e-6);
  });

  it('takes hold of a long thing with the other hand, wherever along it that’ll reach', () => {
    const { root, all } = figure();
    const at = (n: string) => new THREE.Vector3().setFromMatrixPosition(all[n].matrixWorld);
    let last = -Infinity;
    for (const grip of [-0.6, 0.2, 0.9]) {
      const poser = new Poser(root, root);
      put(poser, root, { r: [0.3, -0.4, 0.45], rt: [0.3, 0.9, 0.2], both: 1, grip });
      root.updateWorldMatrix(true, true);
      // (How far the left fist is off the line through the right one, in the way that points.)
      const way = new THREE.Vector3(0, 1, 0).applyQuaternion(all.handslotr.getWorldQuaternion(new THREE.Quaternion()));
      const off = at('handslotl').sub(at('handslotr'));
      expect(off.clone().addScaledVector(way, -off.dot(way)).length()).toBeLessThan(4 * 0.05);
      // (Further along when that's asked, as far as the arm goes.)
      expect(off.dot(way)).toBeGreaterThan(last + 0.1);
      last = off.dot(way);
      poser.undo();
    }
  });

  // (A duelist stands side-on: put there from the way the feet are, it was out by the hip with the elbow the wrong way about.)
  it('has a hand behind the back behind it however the trunk is turned, and that elbow out to the side', () => {
    for (const hip of [0, 0.5, 0.9]) {
      const { root, all } = figure();
      // (The clip under it turns the trunk too, on the run.)
      all.chest.rotation.y += hip - 0.4;
      put(new Poser(root, root), root, { hip, twist: 0.3, l: [0.03, -0.6, -0.56], back: 1 });
      const at = (n: string) => new THREE.Vector3().setFromMatrixPosition(all[n].matrixWorld);
      const across = at('upperarml').sub(at('upperarmr')).normalize();
      const behind = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), across);
      const [hand, elbow] = [at('handl'), at('lowerarml')].map((v) => v.sub(at('upperarml')));
      expect(hand.dot(behind)).toBeGreaterThan(0.2);
      expect(hand.dot(across)).toBeLessThan(0.1);
      expect(elbow.dot(across)).toBeGreaterThan(0.2);
    }
  });

  // (Working all of them out again for every bone turned was a sixth of the frame, with nine great kings about.)
  it('does not ask for everything above a bone each time it turns one', () => {
    const { root } = figure();
    const poser = new Poser(root, root);
    const asked = jest.spyOn(root, 'updateWorldMatrix');
    poser.apply({ ...REST, ...STANCES[0] });
    expect(asked.mock.calls.length).toBeLessThanOrEqual(2);
  });

  // (Made for shorter legs, a hammer brought down went in to the end of its shaft; and whoever fell on an axe had it through the floor.)
  it('keeps what’s in the hand out of the ground, whichever way it’s pointed and wherever he’s been lifted to', () => {
    for (const [wide, long] of [[0.02, 3.4], [1.1, 3]])
      for (const raised of [0, 0.9]) {
        const { root, all } = figure();
        const thing = new THREE.Mesh(new THREE.BoxGeometry(wide, long, 0.05));
        thing.geometry.translate(0, long / 2 - 0.2, 0);
        all.handslotr.children[0].add(thing);
        const poser = new Poser(root, root);
        for (const rt of [[0, -1, 0], [0.2, -0.8, 0.6], [0, -0.3, 1]] as [number, number, number][]) {
          poser.raised = raised;
          put(poser, root, { drop: 0.1, r: [-0.2, -0.3, 0.9], rt });
          thing.updateWorldMatrix(true, false);
          const p = thing.geometry.attributes.position;
          let low = Infinity;
          for (let n = 0; n < p.count; n++) low = Math.min(low, new THREE.Vector3().fromBufferAttribute(p, n).applyMatrix4(thing.matrixWorld).y);
          expect(low).toBeGreaterThan(1 - raised - 4 * 0.06);
          poser.undo();
        }
      }
  });

  // (A foot picked up higher in its stride by so much of the leg: with a leg twice as long, that was up to the hip.)
  it('picks a foot up no nearer its hip than a knee folds', () => {
    const { root, all } = figure();
    const long = 4 * (all.lowerlegr.position.length() + all.footr.position.length());
    all.upperlegr.rotation.x = 0.9;
    all.lowerlegr.rotation.x = -1.7;
    const poser = new Poser(root, root);
    const apart = () => new THREE.Vector3().setFromMatrixPosition(all.upperlegr.matrixWorld).distanceTo(new THREE.Vector3().setFromMatrixPosition(all.footr.matrixWorld)) / long;
    let was = Infinity;
    for (const rh of [0.05, 0.2, 0.5, 1]) {
      put(poser, root, { drop: 0, walk: 1, rs: 1, ls: 1, rh });
      expect(apart()).toBeGreaterThan(0.48);
      expect(apart()).toBeLessThan(was);
      was = apart();
      poser.undo();
    }
  });

  // (A script's lunge: one foot set down a little further out than his leg is long, and then a little further yet.)
  it('gets down to a foot a long way off, but never sits down on the ground for it', () => {
    const { root, all } = figure();
    const poser = new Poser(root, root);
    const up = (o: THREE.Object3D) => (new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).y - root.position.y) / 4;
    let was = 0;
    for (let k = 0; k <= 40; k++) {
      put(poser, root, { drop: 0.2, rf: [-0.2, 0, 0.5 + 0.02 * k], lf: [0.2, 0, -0.3] });
      const now = up(all.hips);
      expect(now).toBeGreaterThan(0.15);
      if (k) expect(Math.abs(now - was)).toBeLessThan(0.08);
      was = now;
      poser.undo();
    }
  });
});

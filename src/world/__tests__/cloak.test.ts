import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { hangCloak } from '../cloak';

/** A plain figure, facing +z, and a sheet of a cape hung down his back. */
function figure(extra?: THREE.Object3D, quiver?: THREE.Mesh) {
  const root = new THREE.Group();
  const add = (name: string, to: THREE.Object3D, x: number, y: number, z = 0) => {
    const o = new THREE.Group();
    o.name = name;
    o.position.set(x, y, z);
    to.add(o);
    return o;
  };
  const hips = add('hips', root, 0, 0.8);
  const chest = add('chest', hips, 0, 0.45);
  const legs = (['l', 'r'] as const).map((s) => {
    const up = add('upperleg' + s, hips, s === 'l' ? 0.14 : -0.14, -0.05);
    const low = add('lowerleg' + s, up, 0, -0.36);
    add('foot' + s, low, 0, -0.34);
    return up;
  });
  if (extra) chest.add(extra);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.05, 4, 6).translate(0, -0.35, -0.26), new THREE.MeshBasicMaterial());
  cloth.name = 'X_Cape';
  chest.add(cloth);
  const cloak = hangCloak(cloth, chest, root, root, 0.3, quiver)!;
  cloth.removeFromParent();
  chest.add(cloak.mesh);
  const at = (r: number, c: number) => new THREE.Vector3(...(cloak.points.slice((r * 5 + c) * 3, (r * 5 + c) * 3 + 3) as unknown as [number, number, number]));
  return { root, chest, legs, cloak, at };
}
type Fig = ReturnType<typeof figure>;
/** The same with a quiver on his back, over the cape, as far down as his waist. */
function quivered() {
  const quiver = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.1).translate(0, -0.2, -0.32));
  return { ...figure(quiver, quiver), quiver };
}
/** Run him on for `secs`, his shoulders and his legs going with each stride. */
function run(f: Fig, secs: number, speed: number, each?: (t: number) => void) {
  for (let t = 0; t < secs; t += 1 / 60) {
    const s = Math.sin(t * 15);
    f.root.position.z += speed / 60;
    f.chest.rotation.set(speed ? 0.35 : 0, speed ? s * 0.45 : 0, 0);
    f.legs.forEach((l, i) => (l.rotation.x = speed ? (i ? s : -s) * 0.9 : 0));
    f.cloak.update(1 / 60);
    each?.(t);
  }
}
const longest = (f: Fig) => {
  let most = 0;
  for (let r = 0; r + 1 < 8; r++) for (let c = 0; c < 5; c++) most = Math.max(most, f.at(r, c).distanceTo(f.at(r + 1, c)));
  return most;
};

describe('a cape', () => {
  it('hangs straight down behind him as he stands', () => {
    const f = figure();
    run(f, 1.5, 0);
    const [top, hem] = [f.at(0, 2), f.at(7, 2)];
    expect(top.y - hem.y).toBeGreaterThan(0.95);
    expect(hem.z).toBeLessThan(-0.15);
    expect(hem.z).toBeGreaterThan(-0.45);
  });

  it('streams out behind as he runs, without swinging side to side with his shoulders, and settles when he stops', () => {
    const f = figure();
    run(f, 1.5, 0);
    const still = f.at(0, 2).z - f.at(7, 2).z;
    run(f, 1, 7);
    let [left, right, trail, n] = [9, -9, 0, 0];
    run(f, 1, 7, () => {
      const x = f.at(7, 2).x;
      left = Math.min(left, x);
      right = Math.max(right, x);
      trail += f.at(0, 2).z - f.at(7, 2).z;
      n++;
    });
    expect(trail / n).toBeGreaterThan(still + 0.25);
    // (A stiff cape on those shoulders swings its hem 0.4 and more.)
    expect(right - left).toBeLessThan(0.2);
    run(f, 1.5, 0);
    expect(Math.abs(f.at(0, 2).z - f.at(7, 2).z - still)).toBeLessThan(0.08);
  });

  it('hangs outside of a hand he has behind his back, however it’s bent from the arm', () => {
    const f = figure();
    // (His left: the elbow out, the forearm in across his back, and the fist turned straight out behind him.)
    let at: THREE.Object3D = f.chest;
    for (const [name, x, y, z] of [['upperarml', 0.2, 0, 0], ['lowerarml', 0.18, -0.16, -0.16], ['wristl', -0.23, -0.24, -0.15], ['handslotl', -0.1, 0, -0.14]] as const) {
      const o = new THREE.Group();
      o.name = name;
      o.position.set(x, y, z);
      at.add(o);
      at = o;
    }
    const cloth = f.cloak.mesh.clone() as THREE.Mesh;
    f.cloak.mesh.removeFromParent();
    f.chest.add(cloth);
    const cloak = hangCloak(cloth, f.chest, f.root, f.root, 0.3)!;
    cloak.tuck = 1;
    for (let i = 0; i < 90; i++) cloak.update(1 / 60);
    const fist = new THREE.Vector3().setFromMatrixPosition(at.matrixWorld);
    let near = 0;
    for (let i = 0; i < cloak.points.length; i += 3)
      if (Math.hypot(cloak.points[i] - fist.x, cloak.points[i + 1] - fist.y) < 0.11) {
        near++;
        expect(fist.z - cloak.points[i + 2]).toBeGreaterThan(0.12);
      }
    expect(near).toBeGreaterThan(0);
  });

  it('never stretches out of shape, whatever he does', () => {
    const f = figure();
    run(f, 0.5, 7);
    f.root.rotation.y = Math.PI;
    run(f, 0.1, -7, () => expect(longest(f)).toBeLessThan(0.23));
    f.root.position.set(80, 12, -40);
    f.cloak.update(1 / 60);
    expect(longest(f)).toBeLessThan(0.23);
    f.cloak.update(0);
    f.cloak.update(0.5);
    expect(f.cloak.points.every(Number.isFinite)).toBe(true);
    expect(f.at(7, 2).distanceTo(f.root.position)).toBeLessThan(2);
  });

  it('is drawn over whatever’s just under it, seen from behind, and nowhere else in the picture for it', () => {
    const f = figure();
    f.root.position.set(4, 0, -3);
    run(f, 0.5, 0);
    const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    const see = (z: number) => drawn(f, z);
    const drawn = (f: Fig, z: number, mesh = f.cloak.mesh) => {
      cam.position.copy(f.root.position).add(new THREE.Vector3(0.4, 2, z));
      cam.lookAt(f.root.position);
      cam.updateMatrixWorld(true);
      const was = mesh.matrixWorld.clone();
      const p = new THREE.Vector3(0.2, -0.4, -0.26);
      const [a, b] = [p.clone().applyMatrix4(was), new THREE.Vector3()];
      mesh.onBeforeRender(null as never, null as never, cam, mesh.geometry, mesh.material as THREE.Material, null as never);
      b.copy(p).applyMatrix4(mesh.matrixWorld);
      mesh.onAfterRender(null as never, null as never, cam, mesh.geometry, mesh.material as THREE.Material, null as never);
      expect(mesh.matrixWorld.equals(was)).toBe(true);
      const nearer = a.distanceTo(cam.position) - b.distanceTo(cam.position);
      expect(a.project(cam).setZ(0).distanceTo(b.project(cam).setZ(0))).toBeLessThan(1e-5);
      return nearer;
    };
    expect(see(-5)).toBeGreaterThan(0.025);
    expect(see(-5)).toBeLessThan(0.045);
    expect(see(5)).toBeCloseTo(0, 6);
    // (But not over a hand he has out on that side of it.)
    const hand = new THREE.Group();
    hand.name = 'handslotl';
    hand.add(new THREE.Group());
    hand.position.set(0.1, -0.4, 0);
    const g = figure(hand);
    run(g, 0.5, 0);
    expect(drawn(g, -5)).toBeGreaterThan(0.025);
    hand.position.z = -0.5;
    run(g, 0.1, 0);
    expect(drawn(g, -5)).toBeCloseTo(0, 6);
    // (Nor over a quiver: that's slung over the cape, and it's what comes nearer.)
    const w = quivered();
    const quiver = w.quiver;
    run(w, 0.5, 0);
    expect(drawn(w, -5)).toBeCloseTo(0, 6);
    expect(drawn(w, -5, quiver)).toBeGreaterThan(0.06);
    expect(drawn(w, 5, quiver)).toBeCloseTo(0, 6);
  });

  it('is held to his back by a quiver, and goes on flying below it', () => {
    const [plain, w] = [figure(), quivered()].map((f) => {
      let [high, low] = [0, 0];
      run(f, 1, 0);
      for (let t = 0; t < 40; t++) {
        f.root.position.z += 0.12;
        f.cloak.update(1 / 60);
        high = Math.max(high, f.root.position.z - f.at(2, 2).z);
        low = Math.max(low, f.root.position.z - f.at(6, 2).z);
      }
      return { high, low };
    });
    expect(plain.high).toBeGreaterThan(0.31);
    expect(w.high).toBeLessThan(0.3);
    expect(w.low).toBeGreaterThan(0.35);
    // (And goes round with his chest, as the quiver does, when he turns at the waist.)
    const t = quivered();
    run(t, 0.5, 0);
    const lies = t.chest.worldToLocal(t.at(2, 4));
    t.chest.rotation.y = 1.1;
    for (let i = 0; i < 20; i++) t.cloak.update(1 / 60);
    expect(t.chest.worldToLocal(t.at(2, 4)).distanceTo(lies)).toBeLessThan(0.01);
  });

  it('leaves every bone of him where he is, and none of them where he was', () => {
    const f = figure();
    const eye = new THREE.Group();
    f.chest.add(eye);
    run(f, 0.1, 0);
    f.root.position.set(30, 0, -20);
    f.cloak.update(1 / 60);
    f.root.traverse((o) => {
      if (o !== f.cloak.mesh) expect(new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).distanceTo(f.root.position)).toBeLessThan(3);
    });
  });

  it('stays behind his legs, and off the ground when he kneels', () => {
    const f = figure();
    run(f, 0.5, 0);
    f.legs[0].rotation.x = 0.8;
    for (let i = 0; i < 60; i++) f.cloak.update(1 / 60);
    const knee = new THREE.Vector3().setFromMatrixPosition(f.legs[0].children[0].matrixWorld);
    for (let r = 4; r < 8; r++) for (let c = 2; c < 5; c++) if (f.at(r, c).distanceTo(knee) < 0.6 && Math.abs(f.at(r, c).x - knee.x) < 0.06 && Math.abs(f.at(r, c).y - knee.y) < 0.06) expect(f.at(r, c).z).toBeLessThan(knee.z - 0.1);
    f.root.getObjectByName('hips')!.position.y = 0.35;
    f.legs.forEach((l) => (l.rotation.x = -1.5));
    for (let i = 0; i < 90; i++) f.cloak.update(1 / 60);
    for (let c = 0; c < 5; c++) expect(f.at(7, c).y).toBeGreaterThan(-0.4);
    expect(f.cloak.points.every(Number.isFinite)).toBe(true);
  });
});

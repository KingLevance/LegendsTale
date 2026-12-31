/* The front of a foot. The clips have a boot all of a piece: when the heel came up its toes went down through the ground, by as
   much as they stick out past the ball. A foot bends there. So as the heel comes up over a foot that's on the ground its toes stay
   lying on it, and once it's off the ground they come back in line. Two turns a figure, for whoever's near enough to have his feet
   looked at. */
import * as THREE from 'three';

const q = new THREE.Quaternion();
const d = new THREE.Vector3();
const e = new THREE.Vector3();
/** How far a figure's feet go on past the balls of them, as it stands. */
export function tipOf(scene: THREE.Object3D): number {
  scene.updateMatrixWorld(true);
  let far = 0;
  scene.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh) return;
    const { position: pos, skinIndex: si, skinWeight: sw } = m.geometry.attributes;
    const { bones, boneInverses } = m.skeleton;
    for (const s of ['l', 'r']) {
      const [foot, toes] = ['foot', 'toes'].map((n) => bones.findIndex((b) => b.name === n + s));
      if (foot < 0 || toes < 0) continue;
      const ball = d.setFromMatrixPosition(bones[toes].matrixWorld).clone();
      const ahead = ball.clone().sub(e.setFromMatrixPosition(bones[foot].matrixWorld)).setY(0).normalize();
      const at = [foot, toes].map((j) => new THREE.Matrix4().multiplyMatrices(bones[j].matrixWorld, boneInverses[j]).multiply(m.bindMatrix));
      for (let i = 0; i < pos.count; i++) {
        const j = si.getComponent(i, 0);
        if ((j !== foot && j !== toes) || sw.getComponent(i, 0) < 0.6) continue;
        far = Math.max(far, d.fromBufferAttribute(pos, i).applyMatrix4(at[j === foot ? 0 : 1]).sub(ball).dot(ahead));
      }
    }
  });
  return far * 0.95;
}

/** As far as they'll go up (radians). */
const MOST = 1.15;

interface Toes {
  chain: THREE.Object3D[];
  toes: THREE.Object3D;
  /** How they lie, stood flat; and across them, as the foot has it. */
  lie: THREE.Quaternion;
  across: THREE.Vector3;
  /** How steeply the ball is under the ankle, then (radians). */
  steep: number;
}

/** A figure's toes, set by how its feet have been put; or let go, if he's off the ground. (Asked for of a figure as it was made;
    `low`: how high the balls of its feet are, stood flat; `tip`: how far its toes go past them.) */
export function toesOf(body: THREE.Object3D, low: number, tip: number): ((own: number) => void) | null {
  // (Some come down to a point: they've none.)
  if (!(tip > 0.005)) return null;
  const hips = body.getObjectByName('hips');
  const feet: Toes[] = [];
  let long = 1;
  for (const s of ['l', 'r']) {
    const chain = [hips, ...['upperleg', 'lowerleg', 'foot'].map((n) => body.getObjectByName(n + s))] as THREE.Object3D[];
    const toes = body.getObjectByName(`toes${s}`);
    if (!toes || chain.some((o) => !o)) return null;
    q.identity();
    for (const o of chain) q.multiply(o.quaternion);
    d.copy(toes.position).applyQuaternion(q);
    long = chain[2].position.length() + chain[3].position.length();
    feet.push({ chain, toes, lie: toes.quaternion.clone(), across: new THREE.Vector3(d.z, 0, -d.x).normalize().applyQuaternion(q.invert()), steep: Math.atan2(-d.y, Math.hypot(d.x, d.z)) });
  }
  let loose = true;
  const clear = 0.09 * long;
  return (own) => {
    if (own <= 0) {
      if (!loose) for (const f of feet) f.toes.quaternion.copy(f.lie);
      loose = true;
      return;
    }
    loose = false;
    for (const f of feet) {
      q.identity();
      let at = -low;
      for (const o of f.chain) {
        at += e.copy(o.position).applyQuaternion(q).y;
        q.multiply(o.quaternion);
      }
      d.copy(f.toes.position).applyQuaternion(q);
      // (Told by the way the foot points, along the ground: it may be tipped past straight down.)
      e.copy(f.across).applyQuaternion(q);
      const heel = Math.atan2(-d.y, (d.z * e.x - d.x * e.z) / Math.max(0.2, Math.hypot(e.x, e.z))) - f.steep;
      // (Bent till the ends of them are on it; and till they're well clear of it, once he's picked it up.)
      const bend = heel <= 0 ? 0 : Math.min(MOST, Math.max(0, heel - Math.asin(Math.min(1, Math.max(0, at + d.y - clear) / tip))));
      f.toes.quaternion.setFromAxisAngle(f.across, -bend * own).multiply(f.lie);
    }
  };
}

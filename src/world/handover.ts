import * as THREE from 'three';

/* A blow in a cinematic: how it follows on the last, and how it's got through in the time there is.

   From one clip to the next, for the whole of him, and at once: a blow on top of a blow. Two clips mixed go from the one to the other by
   whichever way's the shorter, joint by joint; and where they're all but opposite, an arm back over the shoulder and an arm across, which is
   the shorter changes as they play: half-way over, the arm was on the other side of him, between one frame and the next. So it's the
   difference between the two that's kept, as it was when he went over, and that dies away: there's only the one way about it, and it's all
   the new clip's from the start.

   And a clip got through in a fifth of the time it was made for has the blow itself, that was the quick of it, gone by between two frames:
   he's drawn back, and then he's done. So its time's told again, by how far his limbs go and not by the clock: as much of it in one frame
   as in the next. */

const [Q, NONE] = [new THREE.Quaternion(), new THREE.Quaternion()];
const smooth = (k: number) => k * k * (3 - 2 * k);
/** How long he's about it: a little, and so much more for a half turn of a joint (seconds). */
const LEAST = 0.09;
const TURN = 0.08;

export class Handover {
  /** What the clips have of each bone; what was seen of it; and what's between them. */
  private clean: THREE.Quaternion[];
  private seen: THREE.Quaternion[];
  private off: THREE.Quaternion[];
  private at = { clean: new THREE.Vector3(), seen: new THREE.Vector3(), off: new THREE.Vector3() };
  private asked = 0;
  private live = false;
  private t = 0;
  private of = 1;
  constructor(
    private bones: THREE.Object3D[],
    private hips: THREE.Object3D | undefined,
  ) {
    [this.clean, this.seen, this.off] = [0, 1, 2].map(() => bones.map(() => new THREE.Quaternion()));
  }
  /** Something else from here, that's to be `long` in all. */
  ask(long: number) {
    this.asked = long;
  }
  /** Nothing between them any more: he's somebody else from here. */
  drop() {
    if (this.live) {
      this.bones.forEach((b, i) => b.quaternion.copy(this.clean[i]));
      this.hips?.position.copy(this.at.clean);
    }
    this.live = false;
    this.asked = 0;
  }
  /** Before the clips have moved on. (They don't put back what they haven't changed.) */
  before() {
    if (!this.live && !this.asked) return;
    this.bones.forEach((b, i) => {
      this.seen[i].copy(b.quaternion);
      if (this.live) b.quaternion.copy(this.clean[i]);
    });
    if (!this.hips) return;
    this.at.seen.copy(this.hips.position);
    if (this.live) this.hips.position.copy(this.at.clean);
  }
  /** ...and after. */
  after(dt: number) {
    const { at, hips } = this;
    if (this.asked) {
      let most = 0;
      this.bones.forEach((b, i) => {
        const o = this.off[i].copy(b.quaternion).invert().premultiply(this.seen[i]);
        if (o.w < 0) o.set(-o.x, -o.y, -o.z, -o.w);
        most = Math.max(most, o.angleTo(NONE));
      });
      if (hips) at.off.subVectors(at.seen, hips.position);
      this.of = Math.min(LEAST + (TURN * most) / Math.PI, Math.max(0.06, this.asked * 0.7));
      this.asked = this.t = 0;
      this.live = true;
    }
    if (!this.live) return;
    this.t += dt;
    const k = 1 - smooth(Math.min(1, this.t / this.of));
    if (k <= 0) {
      this.live = false;
      return;
    }
    this.bones.forEach((b, i) => {
      this.clean[i].copy(b.quaternion);
      b.quaternion.premultiply(Q.slerpQuaternions(NONE, this.off[i], k));
    });
    if (!hips) return;
    at.clean.copy(hips.position);
    hips.position.addScaledVector(at.off, k);
  }
}

/** What moves an arm from the ground up, and a leg: a joint's turn adds to all of those under it. */
const CHAINS = ['r', 'l'].flatMap((s) => [
  ['root', 'hips', 'spine', 'chest', `upperarm${s}`, `lowerarm${s}`],
  ['root', 'hips', `upperleg${s}`, `lowerleg${s}`],
]);
const STEPS = 48;
const told = new WeakMap<THREE.AnimationClip, Float32Array>();
/** How far into a clip it is (0..1) at each of so many even shares of all the moving there is in it. (`rest`: the other half of him, if
    that's a clip of its own.) */
export function evenly(clip: THREE.AnimationClip, rest?: THREE.AnimationClip): Float32Array {
  const had = told.get(clip);
  if (had) return had;
  const gone = CHAINS.map(() => new Float32Array(STEPS + 1));
  const [a, b] = [new THREE.Quaternion(), new THREE.Quaternion()];
  for (const track of rest ? [...clip.tracks, ...rest.tracks] : clip.tracks) {
    const [bone, what] = track.name.split('.');
    if (what !== 'quaternion') continue;
    const inIt = CHAINS.flatMap((c, i) => (c.includes(bone) ? [i] : []));
    if (!inIt.length) continue;
    const read = new THREE.QuaternionLinearInterpolant(track.times, track.values, 4, new Float32Array(4));
    a.fromArray(read.evaluate(0) as Float32Array);
    for (let k = 1; k <= STEPS; k++) {
      b.fromArray(read.evaluate((k / STEPS) * clip.duration) as Float32Array);
      const by = a.angleTo(b);
      for (const i of inIt) gone[i][k] += by;
      a.copy(b);
    }
  }
  // (Whichever goes furthest, moment by moment; and a little of the clock left in it, or he'd never be seen to stop.)
  const sum = new Float32Array(STEPS + 1);
  for (let k = 1; k <= STEPS; k++) sum[k] = sum[k - 1] + Math.max(...gone.map((g) => g[k]));
  const all = sum[STEPS] || 1;
  for (let k = 0; k <= STEPS; k++) sum[k] = 0.85 * (sum[STEPS] ? sum[k] / all : k / STEPS) + (0.15 * k) / STEPS;
  const out = new Float32Array(STEPS + 1);
  for (let j = 1, k = 0; j <= STEPS; j++) {
    const at = j / STEPS;
    while (k < STEPS && sum[k + 1] < at) k++;
    out[j] = k >= STEPS ? 1 : (k + (at - sum[k]) / Math.max(1e-6, sum[k + 1] - sum[k])) / STEPS;
  }
  told.set(clip, out);
  return out;
}
/** Where that has it, `u` of the way through the time it's given. */
export function evened(way: Float32Array, u: number): number {
  const at = Math.min(1, Math.max(0, u)) * STEPS;
  const k = Math.min(STEPS - 1, Math.floor(at));
  return way[k] + (way[k + 1] - way[k]) * (at - k);
}

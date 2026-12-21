/* What the clips leave out. The shared clips are made pose to pose, and played as they are every figure moves like a
   puppet: it turns on the spot in a frame, leans into nothing, its arms snap from one pose to the next, it breathes not
   at all, and a blow that lands on it is only another clip. Here, after the clips have set the bones each frame:
   - the arms, the chest and the head trail a little behind where the clip has them, so a turn or a swing drags them
     after it and they settle (follow-through, for nothing);
   - the whole figure leans: forward as it runs and as it speeds up, back as it pulls up, and into a turn;
   - a spring in the spine takes knocks: rocked back by a blow, drawn back before a swing of its own and thrown forward
     through it, jolted by a cast going off; it overshoots and settles;
   - standing, it breathes, and its weight sways a little, never two the same. */
import * as THREE from 'three';

const q1 = new THREE.Quaternion();
const q2 = new THREE.Quaternion();
const q3 = new THREE.Quaternion();
const e1 = new THREE.Euler();

interface Trail {
  bone: THREE.Object3D;
  shown: THREE.Quaternion;
  /** How quickly it catches up (a second's share, as a rate: higher is stiffer). */
  rate: number;
  fresh: boolean;
}

/** A damped spring, about rest. */
class Spring {
  x = 0;
  v = 0;
  constructor(
    private k: number,
    private damp: number,
  ) {}
  step(dt: number) {
    // (In small steps: a big frame would otherwise throw it.)
    for (let left = dt; left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      this.v += (-this.k * this.x - this.damp * this.v) * h;
      this.x += this.v * h;
    }
  }
}

export class Loose {
  private trails: Trail[] = [];
  private spine?: THREE.Object3D;
  private chest?: THREE.Object3D;
  private head?: THREE.Object3D;
  /** What the clip had each of those three at, and what was left there: if no clip has moved one since, it's put back
      before it's turned again (or the turns would pile up). */
  private kept: { bone: THREE.Object3D; clip: THREE.Quaternion; left: THREE.Quaternion }[] = [];
  private t: number;
  private seed: number;
  // How it's moving (from where its root goes), smoothed.
  private last = new THREE.Vector3();
  private lastYaw = 0;
  private known = false;
  private vx = 0;
  private vz = 0;
  private turn = 0;
  private fwdAcc = 0;
  private pitch = 0;
  private roll = 0;
  /** The spine's spring: forward (+) and back (-); and side to side. */
  private bend = new Spring(70, 9);
  private sway = new Spring(60, 8);
  /** The trunk turning about its own upright: wound up against a slice, then whipped through it. */
  private twist = new Spring(55, 7.5);
  /** 1 while a blow or a cast plays (the limbs then go where the clip has them at once: trailing, a quick swing would
      never get out to its full reach), easing back to 0 after. */
  private acting = 0;
  /** A push still to come (a swing's drive, timed to land with its blow). */
  private due: { at: number; k: number; turn: number }[] = [];

  constructor(
    private body: THREE.Object3D,
    seed = 0,
  ) {
    const b = (n: string) => body.getObjectByName(n) ?? undefined;
    this.spine = b('spine');
    this.chest = b('chest');
    this.head = b('head');
    for (const bone of [this.spine, this.chest, this.head]) if (bone) this.kept.push({ bone, clip: bone.quaternion.clone(), left: bone.quaternion.clone() });
    this.seed = seed;
    this.t = (seed * 7.31) % 50;
    // (The far end of a limb trails more than the near: a shoulder follows quickly, the forearm and hand lag.)
    const trail = (n: string, rate: number) => {
      const bone = b(n);
      if (bone) this.trails.push({ bone, shown: new THREE.Quaternion(), rate, fresh: true });
    };
    trail('chest', 26);
    trail('head', 13);
    for (const s of ['l', 'r']) {
      trail(`upperarm${s}`, 24);
      trail(`lowerarm${s}`, 17);
      trail(`hand${s}`, 20);
    }
  }

  /** A knock to the spine: `k` > 0 throws it forward, < 0 back; `side` > 0 to its right. */
  jolt(k: number, side = 0) {
    this.bend.v += k * 9;
    this.sway.v += side * 9;
  }

  /** A blow of its own, landing `windup` seconds from now: drawn back meanwhile, then driven through. */
  swing(windup: number, k = 1, turn = 0) {
    this.bend.v -= Math.min(1, windup * 3) * 2.2 * k;
    // (`turn`: across which way, + from its right to its left; wound up the other way first.)
    this.twist.v -= turn * Math.min(1, windup * 3) * 4;
    this.due.push({ at: windup, k: 1.3 * k, turn });
  }

  /** As if it had always stood here (after a jump across the field: no lean from it). */
  settle() {
    this.known = false;
  }

  /** After the clips have posed it. `root`: what carries the figure about (its place and facing); `still`: held in a
      pose (lying down, a scripted hold), when it shouldn't lean or breathe. */
  update(dt: number, root: THREE.Object3D, still = false, busy = false) {
    if (dt <= 0) return;
    this.t += dt;
    for (const kp of this.kept) {
      if (kp.bone.quaternion.equals(kp.left)) kp.bone.quaternion.copy(kp.clip);
      else kp.clip.copy(kp.bone.quaternion);
    }
    const scale = root.scale.y || 1;
    // How it's moving.
    const yaw = root.rotation.y;
    if (!this.known) {
      this.last.copy(root.position);
      this.lastYaw = yaw;
      this.known = true;
      for (const tr of this.trails) tr.fresh = true;
    }
    const dx = (root.position.x - this.last.x) / scale;
    const dz = (root.position.z - this.last.z) / scale;
    let dyaw = yaw - this.lastYaw;
    dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
    this.last.copy(root.position);
    this.lastYaw = yaw;
    // (A jump to somewhere else altogether, or a snap round, isn't movement.)
    const jumped = dx * dx + dz * dz > 4 || Math.abs(dyaw) > 1.2;
    const k = 1 - Math.exp(-10 * dt);
    if (!jumped) {
      const nvx = dx / dt;
      const nvz = dz / dt;
      const sin = Math.sin(yaw);
      const cos = Math.cos(yaw);
      const before = this.vx * sin + this.vz * cos;
      this.vx += (nvx - this.vx) * k;
      this.vz += (nvz - this.vz) * k;
      const fwd = this.vx * sin + this.vz * cos;
      this.fwdAcc += ((fwd - before) / dt - this.fwdAcc) * k;
      this.turn += (dyaw / dt - this.turn) * k;
    }
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const fwd = this.vx * sin + this.vz * cos;
    const speed = Math.hypot(this.vx, this.vz);
    // Leaning: into the run and into the turn, and against a sudden stop.
    // (The run clip leans already: only a touch more for speed, the rest for a change of pace.)
    const wantPitch = still ? 0 : clamp(0.005 * fwd + 0.012 * this.fwdAcc, -0.1, 0.1);
    const wantRoll = still ? 0 : clamp(-0.022 * this.turn * Math.min(speed, 8), -0.2, 0.2);
    const kl = 1 - Math.exp(-7 * dt);
    this.pitch += (wantPitch - this.pitch) * kl;
    this.roll += (wantRoll - this.roll) * kl;
    this.body.rotation.set(this.pitch, 0, this.roll);

    // Pushes falling due.
    for (let i = this.due.length - 1; i >= 0; i--) {
      const d = this.due[i];
      d.at -= dt;
      if (d.at <= 0) {
        this.bend.v += d.k * 9;
        this.twist.v += d.turn * 13;
        this.due.splice(i, 1);
      }
    }
    // (A turn swings the chest round a touch after the hips.)
    this.sway.v += -this.turn * Math.min(speed, 6) * 0.05 * dt * 9;
    this.bend.step(dt);
    this.sway.step(dt);
    this.twist.step(dt);
    this.twist.x = clamp(this.twist.x, -0.7, 0.7);
    this.acting += ((busy ? 1 : 0) - this.acting) * (1 - Math.exp(-(busy ? 30 : 3) * dt));
    this.bend.x = clamp(this.bend.x, -0.5, 0.5);
    this.sway.x = clamp(this.sway.x, -0.4, 0.4);

    // The trailing bones: shown a little behind where the clip has put them.
    for (const tr of this.trails) {
      if (tr.fresh) {
        tr.shown.copy(tr.bone.quaternion);
        tr.fresh = false;
        continue;
      }
      tr.shown.slerp(tr.bone.quaternion, 1 - Math.exp(-tr.rate * (1 + 9 * this.acting) * dt));
      tr.bone.quaternion.copy(tr.shown);
    }

    // The spring and the breath, on top: bent at the spine and again at the chest, in the body's own terms.
    const idle = still ? 0 : Math.max(0, 1 - speed / 2);
    const breath = Math.sin(this.t * (1.9 + 0.3 * frac(this.seed * 0.37)));
    const shift = Math.sin(this.t * 0.55 + this.seed);
    if (this.spine) turnIn(this.body, this.spine, this.bend.x * 0.55, 0.05 * shift * idle * 0.3 + this.twist.x * 0.55, this.sway.x * 0.5 + 0.025 * shift * idle);
    if (this.chest) turnIn(this.body, this.chest, this.bend.x * 0.45 + 0.03 * breath * idle, this.twist.x * 0.45, this.sway.x * 0.4);
    // (The head keeps level against the lean and the knock, as heads do.)
    if (this.head) turnIn(this.body, this.head, -this.bend.x * 0.4 - this.pitch * 0.6 - 0.015 * breath * idle, 0.04 * Math.sin(this.t * 0.37 + this.seed * 3) * idle, -this.roll * 0.5);
    for (const kp of this.kept) kp.left.copy(kp.bone.quaternion);
  }
}

/** Turn a bone by these angles (pitch forward about the body's x, yaw about its y, roll about its z), as the body sees
    them, whatever way the bone itself happens to lie. */
function turnIn(body: THREE.Object3D, bone: THREE.Object3D, pitch: number, yaw: number, roll: number) {
  if (Math.abs(pitch) + Math.abs(yaw) + Math.abs(roll) < 1e-4) return;
  // The bone's parent as the body sees it.
  q1.identity();
  for (let o = bone.parent; o && o !== body; o = o.parent) q1.premultiply(o.quaternion);
  q2.setFromEuler(e1.set(pitch, yaw, roll, 'YXZ'));
  // parent⁻¹ · turn · parent · local
  bone.quaternion.premultiply(q3.copy(q1).invert().multiply(q2).multiply(q1));
}

function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v;
}

function frac(v: number) {
  return v - Math.floor(v);
}

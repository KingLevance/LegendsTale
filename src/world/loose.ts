/* What the clips leave out. The shared clips are made pose to pose, and played as they are every figure moves like a
   puppet: it turns on the spot in a frame, leans into nothing, its arms snap from one pose to the next, it breathes not
   at all, and a blow that lands on it is only another clip. Here, after the clips have set the bones each frame:
   - the arms, the chest and the head trail a little behind where the clip has them, so a swing drags them after it;
   - and they've a weight of their own, whatever the clip says: setting off leaves the arms behind, pulling up throws them
     on ahead, a turn flings them out, a landing drops them; the forearm goes after the upper arm, and past where it was
     going, and settles. The head's the first round a turn, and the shoulders are the last;
   - the whole figure leans: forward as it runs and as it speeds up, back as it pulls up, and into a turn;
   - a spring in the spine takes knocks: rocked back by a blow, drawn back before a swing of its own and thrown forward
     through it, jolted by a cast going off; it overshoots and settles;
   - standing, it breathes, and it's always on one leg or the other: the hips go over, the free knee gives, the spine comes
     back the other way over them, and the head after that. Never two the same. */
import * as THREE from 'three';
import type { Three } from './stance';

const q1 = new THREE.Quaternion();
const q2 = new THREE.Quaternion();
const q3 = new THREE.Quaternion();
const e1 = new THREE.Euler();
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const v4 = new THREE.Vector3();
const v5 = new THREE.Vector3();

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

/** As quick as a back gives (radians a second). */
const GIVES = 8;

export class Loose {
  private trails: Trail[] = [];
  private spine?: THREE.Object3D;
  private chest?: THREE.Object3D;
  private head?: THREE.Object3D;
  private hips?: THREE.Object3D;
  private arms: { up: THREE.Object3D; fore: THREE.Object3D; side: number }[] = [];
  private legs: { up: THREE.Object3D; low: THREE.Object3D; foot: THREE.Object3D; at: THREE.Vector3; lay: THREE.Quaternion }[] = [];
  /** How long a leg is (as the hips' own place is measured). */
  private long = 0;
  /** What the clip had each bone that's turned here at: put back before the clips next run (one that hasn't changed writes
      nothing, and the turns would pile up). */
  private kept: { bone: THREE.Object3D; clip: THREE.Quaternion }[] = [];
  private hipsAt = new THREE.Vector3();
  private on = false;
  private t: number;
  private seed: number;
  // How it's moving (from where its root goes), smoothed.
  private last = new THREE.Vector3();
  private lastYaw = 0;
  private known = false;
  /** Whether it's known how it was going, too. */
  private going = true;
  /** How far round his head's gone ahead of him, into a turn. */
  private leads = 0;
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
  /** The arms' own weight: thrown ahead (+) or left behind (-), to its left (+), up (+), and round with a turn (its left arm
      ahead, +); and the forearms, after them. */
  private ahead = new Spring(62, 6.2);
  private across = new Spring(58, 6);
  private rise = new Spring(70, 6.8);
  private round = new Spring(52, 5.6);
  private after = new Spring(95, 7.5);
  private afterRound = new Spring(85, 7);
  /** The same for a hand that's been put somewhere (see poser.ts), in arm's lengths: left, up, ahead; the right, the left. */
  readonly flung: [Three, Three] = [[0, 0, 0], [0, 0, 0]];
  /** How far round something else has him (radians), and how much of his size: he's whirled up out of the light when he changes
      shape, and that isn't him turning on his heel. (Taken for it, it threw his arms out as he landed.) */
  readonly spun = { by: 0, size: 1 };
  private vy = 0;
  private stood = 0;
  /** Where it's got to in going from one leg to the other (a turn of it is there and back); and how long before it next does. */
  private sways: number;
  private keeps = 0;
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
    this.hips = b('hips');
    for (const [s, side] of [['r', -1], ['l', 1]] as const) {
      const [up, fore] = [b(`upperarm${s}`), b(`lowerarm${s}`)];
      if (up && fore) this.arms.push({ up, fore, side });
      const [thigh, low, foot] = [b(`upperleg${s}`), b(`lowerleg${s}`), b(`foot${s}`)];
      if (thigh && low && foot) this.legs.push({ up: thigh, low, foot, at: new THREE.Vector3(), lay: new THREE.Quaternion() });
    }
    if (this.legs[0]) this.long = this.legs[0].low.position.length() + this.legs[0].foot.position.length();
    for (const bone of [this.hips, this.spine, this.chest, this.head, ...this.arms.flatMap((a) => [a.up, a.fore]), ...this.legs.flatMap((l) => [l.up, l.low, l.foot])]) if (bone) this.kept.push({ bone, clip: bone.quaternion.clone() });
    this.seed = seed;
    this.t = (seed * 7.31) % 50;
    this.sways = this.t + seed * 1.7;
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
    // (However hard, a back's only so quick to give: past this it was bent one frame and hadn't been the last.)
    this.bend.v = clamp(this.bend.v + k * 9, -GIVES, GIVES);
    this.sway.v = clamp(this.sway.v + side * 9, -GIVES, GIVES);
  }

  /** A blow of its own, landing `windup` seconds from now: drawn back meanwhile, then driven through. */
  swing(windup: number, k = 1, turn = 0) {
    this.bend.v -= Math.min(1, windup * 3) * 2.2 * k;
    // (`turn`: across which way, + from its right to its left; wound up the other way first.)
    this.twist.v -= turn * Math.min(1, windup * 3) * 4;
    this.due.push({ at: windup, k: 1.3 * k, turn });
  }

  /** As if it had always been here, and been going as it's going (after a jump across the field, or it's somebody else: no lean from it). */
  settle() {
    this.known = false;
    this.going = false;
    this.pitch = this.roll = this.fwdAcc = this.vy = this.leads = 0;
    for (const s of [this.bend, this.sway, this.twist, this.ahead, this.across, this.rise, this.round, this.after, this.afterRound]) s.x = s.v = 0;
    this.due.length = 0;
  }

  /** Before the clips next run: back as they left it. */
  undo() {
    if (!this.on) return;
    this.on = false;
    for (const kp of this.kept) kp.bone.quaternion.copy(kp.clip);
    this.hips?.position.copy(this.hipsAt);
  }

  /** After the clips have posed it. `root`: what carries the figure about (its place and facing); `still`: held in a
      pose (lying down, a scripted hold), when it shouldn't lean or breathe; `stands`: it's on its own two feet; `both`: both its hands are on the one thing, and mustn't come off it. */
  update(dt: number, root: THREE.Object3D, still = false, busy = false, stands = true, both = false) {
    if (dt <= 0) return;
    this.t += dt;
    this.on = true;
    for (const kp of this.kept) kp.clip.copy(kp.bone.quaternion);
    if (this.hips) this.hipsAt.copy(this.hips.position);
    const scale = root.scale.y / this.spun.size || 1;
    // How it's moving.
    const yaw = root.rotation.y - this.spun.by;
    const { known } = this;
    if (!known) {
      this.last.copy(root.position);
      this.lastYaw = yaw;
      this.known = true;
      for (const tr of this.trails) tr.fresh = true;
    }
    const dx = (root.position.x - this.last.x) / scale;
    const dz = (root.position.z - this.last.z) / scale;
    let dyaw = yaw - this.lastYaw;
    dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
    const dy = (root.position.y - this.last.y) / scale;
    this.last.copy(root.position);
    this.lastYaw = yaw;
    // (A jump to somewhere else altogether, or a snap round, isn't movement.)
    const jumped = dx * dx + dz * dz > 4 || Math.abs(dyaw) > 1.2;
    const k = 1 - Math.exp(-10 * dt);
    if (!this.going) [this.vx, this.vz, this.turn] = jumped ? [0, 0, 0] : [dx / dt, dz / dt, dyaw / dt];
    this.going ||= known;
    if (!jumped) {
      const nvx = dx / dt;
      const nvz = dz / dt;
      const sin = Math.sin(yaw);
      const cos = Math.cos(yaw);
      const before = this.vx * sin + this.vz * cos;
      const wasX = this.vx;
      const wasZ = this.vz;
      const wasTurn = this.turn;
      const wasY = this.vy;
      this.vx += (nvx - this.vx) * k;
      this.vz += (nvz - this.vz) * k;
      const fwd = this.vx * sin + this.vz * cos;
      this.fwdAcc += ((fwd - before) / dt - this.fwdAcc) * k;
      this.turn += (dyaw / dt - this.turn) * k;
      this.vy += (clamp(dy / dt, -14, 14) - this.vy) * (1 - Math.exp(-22 * dt));
      // Whatever its speed's changed by, the arms haven't heard of it yet.
      const gx = this.vx - wasX;
      const gz = this.vz - wasZ;
      this.ahead.v -= (gx * sin + gz * cos) * 0.62;
      this.across.v -= (gx * cos - gz * sin) * 0.5;
      this.round.v += (this.turn - wasTurn) * 0.62;
      this.rise.v -= (this.vy - wasY) * 0.4;
      this.twist.v -= (this.turn - wasTurn) * 0.22;
    } else this.vy = 0;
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
    for (const s of [this.ahead, this.across, this.rise, this.round]) {
      s.step(dt);
      s.x = clamp(s.x, -0.85, 0.85);
    }
    // (The forearms are hung on the upper arms, and go after them.)
    this.after.v += this.ahead.v * 7 * dt;
    this.afterRound.v += this.round.v * 7 * dt;
    this.after.step(dt);
    this.afterRound.step(dt);
    this.bend.x = clamp(this.bend.x, -0.34, 0.45);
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
    // (Its weight's on one leg a while, and then quite quickly on the other. The hips go first.)
    this.stood += ((stands && !still && speed < 0.35 && Math.abs(this.vy) < 0.6 ? 1 : 0) - this.stood) * (1 - Math.exp(-(busy ? 9 : 4) * dt));
    const st = this.stood * (1 - 0.7 * this.acting);
    // (It comes to a stand on one leg, and is a good while on that before it thinks of the other: nobody pulls up and shifts about.)
    if (this.stood < 0.08) {
      this.sways = (Math.round(this.sways / Math.PI - 0.5) + 0.5) * Math.PI;
      this.keeps = 2.6 + 1.8 * frac(this.seed * 5.3);
    } else if (this.keeps > 0) this.keeps -= dt;
    else this.sways += dt * (0.78 + 0.22 * frac(this.seed * 0.71));
    const w0 = this.weight(0);
    const w1 = this.weight(0.17);
    const w2 = this.weight(0.36);
    if (this.hips && st > 0.01) this.settleOn(w0 * st);
    const { hips, spine, chest, head, body } = this;
    // (How whatever each of them hangs from lies, worked out as it's come to, and not from the ground up for every one.)
    const low = hips ? inParent(body, hips, LOW).multiply(hips.quaternion) : LOW.identity();
    if (spine) turned(spine, over(body, spine, hips, low, WAIST), this.bend.x * 0.55, this.twist.x * 0.55 - 0.07 * w1 * st, this.sway.x * 0.5 - (0.032 * w0 + 0.016 * w1) * st);
    const waist = spine ? WAIST.multiply(spine.quaternion) : low;
    if (chest) turned(chest, over(body, chest, spine, waist, TRUNK), this.bend.x * 0.45 + 0.035 * breath * idle, this.twist.x * 0.45 - 0.045 * w2 * st, this.sway.x * 0.4 - 0.01 * w2 * st);
    const trunk = chest ? TRUNK.multiply(chest.quaternion) : waist;
    // (The head keeps level against the lean and the knock, as heads do; and goes round a turn ahead of the rest.)
    // (Quickly, but not between one frame and the next.)
    this.leads += ((still ? 0 : clamp(this.turn * 0.055, -0.34, 0.34)) - this.leads) * (1 - Math.exp(-16 * dt));
    const leads = this.leads * (1 - 0.6 * this.acting);
    if (head) turned(head, over(body, head, chest, trunk, ARM), -this.bend.x * 0.4 - this.pitch * 0.6 - 0.015 * breath * idle - this.ahead.x * 0.12, 0.09 * Math.sin(this.t * 0.37 + this.seed * 3) * idle + leads + 0.1 * w2 * st, -this.roll * 0.5 + 0.075 * w2 * st);

    // The arms, by their own weight.
    const free = still ? 0 : (1 - 0.75 * this.acting) * (both ? 0.3 : 1);
    const wide = Math.min(0.4, Math.abs(this.round.x) * 0.45 + Math.max(0, this.rise.x) * 0.7) * free;
    const breathes = 0.03 * breath * idle * free;
    for (const { up, fore, side } of this.arms) {
      const on = (this.ahead.x + (both ? 0 : side * this.round.x) - side * 0.05 * w1 * st) * free;
      const aside = this.across.x * free + side * (wide + breathes);
      // (It hangs, so what turns the trunk forward turns it back.)
      turned(up, over(body, up, chest, trunk, ARM), -on, 0, aside);
      // (An elbow only goes the one way.)
      const bent = Math.max(-0.12, (this.after.x + (both ? 0 : side * this.afterRound.x)) * free * 1.1 + 0.45 * wide);
      turned(fore, over(body, fore, up, ARM.multiply(up.quaternion), ARM), -bent, 0, 0);
      const f = this.flung[side < 0 ? 0 : 1];
      f[0] = aside * 0.6;
      f[1] = clamp(this.rise.x, -0.3, 0.4) * 0.45 * free + breathes * 0.5;
      f[2] = (on + 0.5 * bent) * 0.55;
    }
  }

  /** Which leg it's on (+: its left), so much of the way behind. */
  private weight(late: number) {
    const s = Math.sin(this.sways - late);
    // (Nothing like as evenly as a pendulum.)
    const k = s * 2.6 + 0.5 * Math.sin(0.55 * (this.sways - late) + this.seed);
    return k / Math.sqrt(1 + k * k);
  }

  /** The hips over on to one leg, the feet staying exactly where they are: the legs lean with them, and the knee it's not on
      bends as that hip drops. (All of it as the hips' own parent has it.) */
  private settleOn(w: number) {
    const { hips, body, long } = this;
    if (!hips || !long || this.legs.length < 2) return;
    for (const l of this.legs) {
      l.lay.copy(hips.quaternion).multiply(l.up.quaternion);
      l.at.copy(l.up.position).applyQuaternion(hips.quaternion).add(hips.position);
      l.at.add(v1.copy(l.low.position).applyQuaternion(l.lay));
      l.lay.multiply(l.low.quaternion);
      l.at.add(v1.copy(l.foot.position).applyQuaternion(l.lay));
      l.lay.multiply(l.foot.quaternion);
    }
    // (Not far: a fifth of the way to being over that foot, or so. Any more, and both legs slant the one way with the rest leaning
    // off the top.)
    const under = inParent(body, hips, q1);
    hips.position.add(v1.set(Math.min(0.046 * long, 0.215 * Math.abs(this.legs[0].up.position.x)) * w, 0, 0).applyQuaternion(q3.copy(under).invert()));
    const rises = v5.set(0, 1, 0).applyQuaternion(q3);
    turned(hips, under, 0, 0.05 * w, 0.022 * w);
    // How high he's stood is for the leg with his weight on it, which is all but straight; so long as the other still reaches.
    let stood = Infinity;
    for (const l of this.legs) {
      const to = v1.copy(l.up.position).applyQuaternion(hips.quaternion).add(hips.position).sub(l.at);
      const a = l.low.position.length();
      const b = l.foot.position.length();
      const was = Math.acos(clamp(l.low.position.dot(v2.copy(l.foot.position).applyQuaternion(l.low.quaternion)) / (a * b), -1, 1));
      const on = l.up.position.x * w > 0;
      const bent = on ? was + (Math.min(was, 0.12) - was) * Math.min(1, Math.abs(w) * 1.5) : Math.min(was, 0.07);
      const high = to.dot(rises);
      const aside = Math.max(0, to.lengthSq() - high * high);
      stood = Math.min(stood, Math.sqrt(Math.max(0, a * a + b * b + 2 * a * b * Math.cos(bent) - aside)) - high);
    }
    hips.position.addScaledVector(rises, stood * Math.min(1, Math.abs(w) * 4));
    for (const { up, low, foot, at, lay } of this.legs) {
      // To the foot, from where the hip is now; and how far that is the way the leg lies.
      const to = v1.copy(up.position).applyQuaternion(hips.quaternion).add(hips.position).sub(at).negate();
      const thigh = low.position;
      const shin = v2.copy(foot.position).applyQuaternion(low.quaternion);
      const a = thigh.length();
      const b = shin.length();
      const far = clamp(to.length(), Math.abs(a - b) * 1.02, (a + b) * 0.999);
      const was = Math.acos(clamp(thigh.dot(shin) / (a * b), -1, 1));
      const want = Math.acos(clamp((far * far - a * a - b * b) / (2 * a * b), -1, 1));
      // (The knee bends the way it's bent; or forward, if it isn't.)
      const axis = v3.crossVectors(thigh, shin);
      if (was < 0.06) axis.copy(v4.set(1, 0, 0).applyQuaternion(q2.copy(hips.quaternion).multiply(up.quaternion).invert()));
      low.quaternion.premultiply(q3.setFromAxisAngle(axis.normalize(), want - was));
      // The whole leg, swung to it.
      const lies = v2.copy(foot.position).applyQuaternion(low.quaternion).add(thigh).applyQuaternion(q2.copy(hips.quaternion).multiply(up.quaternion)).normalize();
      q3.setFromUnitVectors(lies, to.normalize());
      up.quaternion.copy(q1.copy(hips.quaternion).invert().multiply(q3).multiply(q2));
      // And the foot as flat as it was.
      foot.quaternion.copy(q1.copy(hips.quaternion).multiply(up.quaternion).multiply(low.quaternion).invert().multiply(lay));
    }
  }
}

const [LOW, WAIST, TRUNK, ARM] = [0, 1, 2, 3].map(() => new THREE.Quaternion());
/** How the thing a bone hangs from lies, as the body sees it. */
function inParent(body: THREE.Object3D, bone: THREE.Object3D, out: THREE.Quaternion) {
  out.identity();
  for (let o = bone.parent; o && o !== body; o = o.parent) out.premultiply(o.quaternion);
  return out;
}
/** ...where it's (most likely) that one, which lies as `lies`. */
const over = (body: THREE.Object3D, bone: THREE.Object3D, from: THREE.Object3D | undefined, lies: THREE.Quaternion, out: THREE.Quaternion) =>
  bone.parent === from ? out.copy(lies) : inParent(body, bone, out);

/** Turn a bone by these angles (pitch forward about the body's x, yaw about its y, roll about its z), as the body sees
    them, whatever way the bone itself happens to lie. `under`: how what it hangs from does. */
function turned(bone: THREE.Object3D, under: THREE.Quaternion, pitch: number, yaw: number, roll: number) {
  if (Math.abs(pitch) + Math.abs(yaw) + Math.abs(roll) < 1e-4) return;
  q2.setFromEuler(e1.set(pitch, yaw, roll, 'YXZ'));
  // parent⁻¹ · turn · parent · local
  bone.quaternion.premultiply(q3.copy(under).invert().multiply(q2).multiply(under));
}

function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v;
}

function frac(v: number) {
  return v - Math.floor(v);
}

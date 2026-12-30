/* Where a figure's feet are, as against where the pose of the moment would have them. A pose has its feet so far from the hips, and
   the hips go where he goes: so from one pose to the next, or as he starts, or turns about where he stands, both feet used to slide
   over the ground to wherever they were wanted, like a chessman's. Nobody's do. A foot with weight on it stays where it is, and when
   it's wanted somewhere else it's picked up and put there.

   That's all this keeps: for each foot, whether it's down, and where; and if it's on its way, how far it's got. Only sums, and only
   for whoever's near enough to see it done. (Along the ground, in the world; how high it is and how it's tilted is still the pose's.) */

/** Where the pose has a foot: the ball of it on the ground, the way it points, and whether it's meant to be down. */
export interface Want {
  x: number;
  z: number;
  yaw: number;
  down: boolean;
}
export interface Mood {
  /** On his way somewhere: the stride picks his feet up for him. */
  going: boolean;
  /** ...at a run, when he's clear off the ground between one foot and the other. */
  runs?: boolean;
  /** In the middle of a blow, or a dodge: his feet have to be quick. */
  quick: boolean;
  /** Off his feet altogether, or carried: they're wherever the pose has them. */
  off: boolean;
}

const FREE = 0;
const DOWN = 1;
const STEP = 2;
/** How far a foot may be from where it's wanted before it's worth moving (leg's lengths; radians). */
const NEAR = 0.14;
const FACES = 0.28;
/** ...and just as he comes to a stand: he gets them right then, and not when he's been stood there a second. */
const NEAR_FIRST = 0.05;
const FACES_FIRST = 0.14;
const FIRST = 0.42;
const FAR_GOING = 0.34;
const FACES_GOING = 0.6;

const round = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

class Foot {
  state = FREE;
  /** How far it is from where it's wanted, just now; and how high it's picked up on the way. */
  x = 0;
  z = 0;
  yaw = 0;
  lift = 0;
  /** How far up on the ball of it he's had to go to leave it there (radians): it comes down off that by degrees. */
  roll = 0;
  /** Where it's down. */
  private px = 0;
  private pz = 0;
  private pa = 0;
  /** ...or, being moved, how far off it was when it was picked up; and how long that's been, of how long. */
  private sx = 0;
  private sz = 0;
  private sa = 0;
  private t = 0;
  private of = 1;

  clear(w: Want) {
    this.x = this.z = this.yaw = this.lift = this.roll = 0;
    this.put(w);
  }
  /** Down, where it is. */
  private put(w: Want) {
    this.state = w.down ? DOWN : FREE;
    [this.px, this.pz, this.pa] = [w.x + this.x, w.z + this.z, w.yaw + this.yaw];
  }
  /** Up off it: he's gone on further than he can leave it behind. */
  go() {
    if (this.state === DOWN) this.step(0.12);
  }
  private step(of: number) {
    this.state = STEP;
    this.t = 0;
    this.of = of;
    [this.sx, this.sz, this.sa] = [this.x, this.z, this.yaw];
  }
  /** Whether it's a foot he could stand on while the other's moved: down, or all but. */
  get holds() {
    return this.state === DOWN || (this.state === STEP && this.t > 0.8 * this.of);
  }
  /** `rests`: how long he's been stood there. */
  update(dt: number, long: number, w: Want, m: Mood, other: Foot, landed: boolean, rests: number) {
    this.roll *= Math.exp(-14 * dt);
    if (this.state !== FREE && !w.down) this.state = FREE;
    if (this.state === FREE) {
      const k = Math.exp(-(m.quick ? 20 : 13) * dt);
      this.x *= k;
      this.z *= k;
      this.yaw *= k;
      this.lift *= k;
      if (w.down) this.put(w);
      return;
    }
    if (this.state === DOWN) {
      this.lift = 0;
      this.x = this.px - w.x;
      this.z = this.pz - w.z;
      this.yaw = round(this.pa - w.yaw);
      const far = Math.hypot(this.x, this.z) / long;
      const first = rests < FIRST;
      const near = m.going ? FAR_GOING : first ? NEAR_FIRST : NEAR;
      const faces = m.going ? FACES_GOING : first ? FACES_FIRST : FACES;
      if (far < near && Math.abs(this.yaw) < faces) return;
      // (One at a time, unless there's no waiting for it.)
      const pressed = far >= (m.going ? 0.8 : 0.24) || Math.abs(this.yaw) >= (m.going ? 1.2 : 0.48);
      if (!other.holds && !(pressed && (m.going || m.quick || landed))) return;
      this.step(m.quick ? 0.11 : m.going || landed ? 0.13 : pressed ? 0.15 : 0.19 - 0.04 * Math.min(1, far));
    }
    this.t += dt;
    const u = Math.min(1, this.t / this.of);
    const left = 1 - u * u * (3 - 2 * u);
    this.x = this.sx * left;
    this.z = this.sz * left;
    this.yaw = this.sa * left;
    this.lift = Math.sin(Math.PI * u) * Math.min(0.13, 0.045 + 0.2 * (Math.hypot(this.sx, this.sz) / long) + 0.02 * Math.abs(this.sa));
    if (u >= 1) {
      this.lift = 0;
      this.put(w);
    }
  }
}

export class Footing {
  feet = [new Foot(), new Foot()];
  /** How far his legs are his own to stand on, and not the pose's (0 to 1: off his feet, they're the pose's). */
  own = 0;
  /** How long since he was off them. */
  private stood = 1;
  private fresh = true;
  /** How long since he was last on his way anywhere, or at anything. */
  private rests = 1;
  /** Off them, the last time he was looked at. */
  private lost = false;
  private x = 0;
  private z = 0;
  /** Not to be gone by any more: he's somewhere else, or it's a while since he was looked at. */
  forget() {
    this.fresh = true;
    this.lost = false;
  }
  /** `x`, `z`: where he is; `long`: his leg. After it, each of `feet` says how far from where it's wanted it is. */
  update(dt: number, x: number, z: number, long: number, wants: readonly Want[], m: Mood) {
    // (Put down somewhere else altogether: he didn't walk there.)
    const went = Math.hypot(x - this.x, z - this.z);
    const jumped = went > Math.max(1.2, 45 * dt);
    // (Or running on the spot, to have his picture taken: there the ground goes by under him.)
    const off = m.off || jumped || (m.going && dt > 0 && went < 0.12 * dt);
    [this.x, this.z] = [x, z];
    this.own = this.fresh && !this.lost ? (m.off ? 0 : 1) : Math.max(0, Math.min(1, this.own + (m.off ? -7 : 9) * dt));
    this.lost = off;
    this.stood = off ? 0 : this.stood + dt;
    if (this.fresh || off) {
      this.fresh = off && !jumped;
      for (let i = 0; i < 2; i++) this.feet[i].clear(wants[i]);
      return;
    }
    if (dt <= 0) return;
    this.rests = m.going || m.quick ? 0 : this.rests + dt;
    // (He's come down as he could, and gets them under him at once.)
    const landed = this.stood < 0.5;
    for (let i = 0; i < 2; i++) this.feet[i].update(dt, long, wants[i], m, this.feet[1 - i], landed, this.rests);
  }
}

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
  /** How far up off it it's got it (leg's lengths). */
  high: number;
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
  /** Which way he's facing. */
  faces?: number;
  /** A foot let go of is gone on with from where it was, and not from where it'd have been had he not just turned. */
  eases?: boolean;
}

/** The ground, where it isn't flat: how high it is, and how it runs there (its rise per unit along x and along z). */
export interface Land {
  heightAt(x: number, z: number): number;
  slopeAt?(x: number, z: number, out: [number, number]): [number, number];
}

/** As steep as the ground can run away from under him before he's off it (its fall by its run). */
const DOWNHILL = 1;
/** How much lower he's to be drawn than he's reckoned to be, running down a hill. He's reckoned to fall after it, from nothing again each
    time he touches: so he went down in hops, a foot off the ground, with his legs running under him. Off the edge of something he's off
    it, and falls. (It's only how he's drawn: every fight's reckoned as it was.) */
export class Downhill {
  private by = 0;
  private y = NaN;
  /** `y`: how high he's reckoned to be, over `ground`; `far`: how far along he's gone; `on`: whether he's on his feet, and not jumping. */
  update(dt: number, y: number, ground: number, far: number, on: boolean): number {
    const kept = on && y >= ground && (y - ground < 0.01 || this.y - ground <= DOWNHILL * far + 0.01);
    this.by = kept ? y - ground : this.by * Math.exp(-14 * dt);
    this.y = y - this.by;
    return this.by;
  }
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

/** Slid along faster than this without running (leg's lengths a second; and yards, for the short in the leg), or spun round further than this at a go (radians), he's being
    thrown about: there's no stepping after that, and a foot that tried went to and fro like a sewing machine's. */
const SWEPT = 6;
const FLUNG = 7;
const SPUN = 3.5;
/** Round by more than this in one frame (radians), he's been put there. (He's a third of the way round to anything in one, himself.) */
const PUT = 1.6;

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
  /** How far its height's its own, and not the pose's: that may still have it up in the air (0 to 1). And how level it's come. */
  sits = 0;
  level = 0;
  /** Put down to stop himself on: it stays there, whatever his stride would have had it do next. */
  kept = false;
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
  /** Coming down out of the air, and not up off the ground first. */
  private falls = 0;
  /** Where it's got to over the ground; and whether that's over the place. */
  private over = false;
  private tx = 0;
  private tz = 0;
  private ta = 0;

  clear(w: Want) {
    this.x = this.z = this.yaw = this.lift = this.roll = this.sits = this.level = 0;
    this.kept = false;
    this.put(w);
  }
  /** Come down off the air: it's where it was hanging, and not where he'd like to be stood. */
  drop(w: Want, x: number, z: number, yaw: number) {
    this.x = x;
    this.z = z;
    this.yaw = round(yaw);
    this.put(w);
  }
  /** Swept off the ground: it's the pose's again, but not between one frame and the next. */
  loosen(dt: number, w: Want) {
    const k = Math.exp(-20 * dt);
    this.x *= k;
    this.z *= k;
    this.yaw *= k;
    this.lift *= k;
    this.roll *= k;
    this.sits *= k;
    this.level *= k;
    this.kept = false;
    this.put(w);
  }
  /** Down, where it is. */
  private put(w: Want) {
    this.state = w.down || this.kept ? DOWN : FREE;
    this.px = w.x + this.x;
    this.pz = w.z + this.z;
    this.pa = w.yaw + this.yaw;
  }
  /** Up off it: he's gone on further than he can leave it behind. */
  go() {
    if (this.state === DOWN && !this.kept) this.step(0.12);
  }
  private step(of: number) {
    this.state = STEP;
    this.t = 0;
    this.over = false;
    this.of = of;
    this.falls = 0;
    this.sx = this.x;
    this.sz = this.z;
    this.sa = this.yaw;
    this.tx = this.px;
    this.tz = this.pz;
    this.ta = this.pa;
  }
  /** Caught in the air as he stops: it's brought down to where he'll want it from where it is, over the ground and not along it. */
  land(w: Want, of: number) {
    if (w.down || (this.kept && this.state !== FREE)) return;
    this.kept = true;
    this.put(w);
    this.step(of);
    this.falls = Math.max(1e-3, w.high * (1 - this.sits) + this.lift);
    this.sits = 1;
  }
  /** The one he stops himself on: down where it is, or down next. */
  brace(w: Want) {
    this.land(w, 0.1);
    this.kept = true;
  }
  /** On his way again after all. */
  unbrace() {
    this.kept = false;
  }
  /** Whether it's a foot he could stand on while the other's moved: down, or all but. */
  get holds() {
    return this.state === DOWN || (this.state === STEP && this.t > 0.92 * this.of);
  }
  /** `rests`: how long he's been stood there. */
  update(dt: number, long: number, w: Want, m: Mood, other: Foot, landed: boolean, rests: number) {
    this.roll *= Math.exp(-14 * dt);
    if (m.quick || (!m.going && rests >= FIRST)) this.kept = false;
    // (Setting off: at a walk one's not picked up till the other's down, wherever in his stride he came in.)
    const waits = this.state === DOWN && !w.down && m.going && !m.runs && !m.quick && !other.holds && other.state === STEP;
    if (waits) this.sits = 1;
    if (this.state !== FREE && !w.down && !this.kept && !waits && !(this.state === STEP && rests < FIRST)) {
      if (m.eases && this.state === DOWN && Math.hypot(this.px - w.x, this.pz - w.z) < 1.4 * long) {
        this.x = this.px - w.x;
        this.z = this.pz - w.z;
        this.yaw = round(this.pa - w.yaw);
      }
      this.state = FREE;
    }
    if (this.state === FREE) {
      const k = Math.exp(-(m.quick ? 20 : 13) * dt);
      this.x *= k;
      this.z *= k;
      this.yaw *= k;
      this.lift *= k;
      this.sits *= k;
      this.level *= k;
      if (w.down) this.put(w);
      return;
    }
    if (this.state === DOWN) {
      this.lift = 0;
      // (Once the pose has it down as well, that's where it is.)
      if (w.down) this.sits = this.level = 0;
      this.x = this.px - w.x;
      this.z = this.pz - w.z;
      this.yaw = round(this.pa - w.yaw);
      const far = Math.hypot(this.x, this.z) / long;
      const first = rests < FIRST;
      const near = m.going ? FAR_GOING : first ? NEAR_FIRST : NEAR;
      const faces = m.going ? FACES_GOING : first ? FACES_FIRST : FACES;
      if (far < near && Math.abs(this.yaw) < faces) return;
      // (The one he's pulling up on stays under him till he has.)
      if (this.kept && m.going && far < 0.9) return;
      // (One at a time, unless there's no waiting for it.)
      const pressed = far >= (m.going ? 0.8 : 0.24) || Math.abs(this.yaw) >= (m.going ? 1.2 : 0.48);
      if (!other.holds && !(pressed && (m.going || m.quick || landed))) return;
      this.step(m.quick ? 0.11 : m.going || landed ? 0.13 : pressed ? 0.15 : 0.19 - 0.04 * Math.min(1, far));
    }
    this.t += dt;
    if (!m.going) {
      // (From where it was in the world: he may not have done settling into how he'll stand.)
      this.sx = this.px - w.x;
      this.sz = this.pz - w.z;
    }
    const u = Math.min(1, this.t / this.of);
    // (Up before it's along, and along before it's down.)
    const k = Math.min(1, Math.max(0, this.falls ? u / 0.75 : (u - 0.14) / 0.72));
    const left = 1 - k * k * (3 - 2 * k);
    if (k < 1 || (m.going && !this.falls) || !this.over) {
      this.over = k >= 1;
      this.x = this.sx * left;
      this.z = this.sz * left;
      this.yaw = this.sa * left;
      this.tx = w.x + this.x;
      this.tz = w.z + this.z;
      this.ta = w.yaw + this.yaw;
    } else {
      // (Straight down from there, whatever he's thinking of doing next.)
      this.x = this.tx - w.x;
      this.z = this.tz - w.z;
      this.yaw = round(this.ta - w.yaw);
    }
    const far = Math.hypot(this.sx, this.sz) / long;
    const d = Math.max(0, (u - 0.3) / 0.7);
    const down = d * d * (3 - 2 * d);
    if (this.falls) this.level = Math.max(this.level, down);
    // (Picked up so far, and what he's doing with it has it up some of that already: both together, he'd be high-stepping.)
    const up = Math.min(0.16, (this.falls ? 0.05 : 0.1) + 0.15 * far + 0.02 * Math.abs(this.sa)) - w.high * (1 - this.sits);
    this.lift = this.falls * (1 - down) + 4 * u * (1 - u) * Math.max(0, up);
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
  /** How fast he was going, the last time he was looked at; and whether he's been seen to be stopping. */
  private fast = 0;
  private braced = false;
  /** ...and for how long since he's gone on at the one speed. */
  private steady = 0;
  /** Which way he was facing, and how far round he's been lately. */
  private faced = 0;
  private spun = 0;
  /** Where each foot was from him, last he was off them: along, across, and the way it pointed. */
  private hung = [0, 0, 0, 0, 0, 0];
  /** Not to be gone by any more: he's somewhere else, or it's a while since he was looked at. */
  forget() {
    this.fresh = true;
    this.lost = false;
  }
  /** `x`, `z`: where he is; `long`: his leg. After it, each of `feet` says how far from where it's wanted it is. */
  update(dt: number, x: number, z: number, long: number, wants: readonly Want[], m: Mood) {
    // (Put down somewhere else altogether: he didn't walk there.)
    const went = Math.hypot(x - this.x, z - this.z);
    // (Or turned right about in the one frame, by a script: nor did he step round.)
    const faces = m.faces ?? 0;
    const turned = Math.abs(round(faces - this.faced));
    const jumped = went > Math.max(1.2, 45 * dt) || (!this.fresh && turned > PUT);
    // (Or running on the spot, to have his picture taken: there the ground goes by under him.)
    this.spun = this.fresh && !this.lost ? 0 : this.spun * Math.exp(-6 * dt) + turned;
    this.faced = faces;
    const swept = m.off || (!m.going && dt > 0 && (went > Math.max(SWEPT * long, FLUNG) * dt || this.spun > SPUN));
    const off = swept || jumped || (m.going && dt > 0 && went < 0.12 * dt);
    // (Pulled up: nobody who's been told to stop hangs in the air till he has. He gets a foot down to do it with: whichever's on the
    // ground, or else the one that's furthest on.)
    // (Put down somewhere else, that's not how fast he was going: he'd have been pulling up from it the frame after.)
    const fast = dt > 0 && !jumped ? went / dt : this.fast;
    const brakes = m.going && !jumped && fast < this.fast * (1 - 8 * dt);
    const dx = x - this.x;
    const dz = z - this.z;
    // (Slowed, and not stopped: he's walking on, and wants that foot back. It was only to be had by going faster, and whoever strolled about the
    // town at the one pace was left dragging it behind her for good.)
    this.steady = fast > this.fast * (1 - 2 * dt) ? this.steady + dt : 0;
    if (fast > this.fast * (1 + dt) || this.steady > 0.09) this.braced = false;
    this.fast = fast;
    this.x = x;
    this.z = z;
    this.own = this.fresh && !this.lost ? (swept ? 0 : 1) : Math.max(0, Math.min(1, this.own + (swept ? -7 : 9) * dt));
    const lands = this.lost && !off;
    this.lost = off;
    this.stood = off ? 0 : this.stood + dt;
    if (off || (this.fresh && !lands)) {
      this.fresh = off && !jumped;
      this.rests = 0;
      for (let i = 0; i < 2; i++) {
        const w = wants[i];
        const f = this.feet[i];
        if (swept && !jumped && this.own > 0) f.loosen(dt, w);
        else f.clear(w);
        this.hung[i * 3] = w.x + f.x - x;
        this.hung[i * 3 + 1] = w.z + f.z - z;
        this.hung[i * 3 + 2] = w.yaw + f.yaw;
      }
      return;
    }
    if (dt <= 0) return;
    this.fresh = false;
    if (lands) for (let i = 0; i < 2; i++) this.feet[i].drop(wants[i], this.hung[i * 3] + x - wants[i].x, this.hung[i * 3 + 1] + z - wants[i].z, this.hung[i * 3 + 2] - wants[i].yaw);
    if (m.going && brakes && !this.braced) {
      this.braced = true;
      const on = (i: number) => (this.feet[i].holds && wants[i].down ? 1e3 : 0) + (wants[i].x - x) * dx + (wants[i].z - z) * dz;
      const i = on(0) > on(1) ? 0 : 1;
      this.feet[i].brace(wants[i]);
    } else if (m.going && !this.braced) for (let i = 0; i < 2; i++) this.feet[i].unbrace();
    if (!this.rests && !m.going && !m.quick) for (let i = 0; i < 2; i++) this.feet[i].land(wants[i], this.feet[1 - i].holds ? 0.18 : 0.12);
    this.rests = m.going || m.quick ? 0 : this.rests + dt;
    // (He's come down as he could, and gets them under him at once.)
    const landed = this.stood < 0.5;
    for (let i = 0; i < 2; i++) this.feet[i].update(dt, long, wants[i], m, this.feet[1 - i], landed, this.rests);
  }
}

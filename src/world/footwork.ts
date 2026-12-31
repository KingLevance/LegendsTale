/* What a body does between one way of going and the next. The clips have a run, a stand and a man in the air; nothing has the
   moment he stops, and he went from the one to the other like a lamp being switched. Here:
   - pulling up out of a run, a foot goes out in front and he sits back over it, then steps up level;
   - turned right about at speed, he drops onto the outside foot and drives off it;
   - off the ground he goes up off a straight leg with the other knee ahead of him, tucks them at the top and reaches for the
     ground coming down (running, it's a stride through the air); and he comes down into his knees, the further he's fallen the
     deeper;
   - turned on the spot, he picks up his feet to do it;
   - and dashing, he's stretched out along the way he's going.
   It's only ever laid over how he moves: how fast he stops, turns and lands is the sim's, and the moment he's off again he's let
   go of. No more than a few sums a frame, and nothing at all when there's none of it. */
import { between, blank, REST, type Stance, type Three, toward } from './stance';

/** How he's going just now, his own way round. */
export interface Going {
  /** Metres a second: ahead, to his left, and up. */
  ahead: number;
  left: number;
  up: number;
  ground: boolean;
  /** Radians a second, to his left. */
  turning: number;
}
type P = Partial<Stance>;
type Line = [at: number, pose: P][];

/** The other way about. */
const mirrored = (p: P): P => {
  const o: P = { ...p };
  const x = (v?: Three): Three | undefined => v && [-v[0], v[1], v[2]];
  if (p.hip) o.hip = -p.hip;
  if (p.twist) o.twist = -p.twist;
  if (p.tip) o.tip = -p.tip;
  if (p.look) o.look = -p.look;
  [o.rf, o.lf] = [x(p.lf) ?? REST.rf, x(p.rf) ?? REST.lf];
  [o.r, o.l] = [x(p.l) ?? REST.r, x(p.r) ?? REST.l];
  [o.rb, o.lb] = [p.lb ?? 0, p.rb ?? 0];
  return o;
};
const both = (l: Line): [Line, Line] => [l, l.map(([t, p]) => [t, mirrored(p)])];

/** (The left foot out in front. The arms go up and out for balance, whichever have nothing in them.) */
const HELD: P = { drop: 0.19, hip: -0.1, lean: -0.16, twist: 0.12, nod: 0.06, lf: [0.26, 0, 0.56], rf: [-0.3, 0, -0.3], lb: -0.22, rb: 0.5, l: [0.62, -0.5, 0.32], r: [-0.62, -0.62, -0.12] };
const SITS: P = { drop: 0.15, hip: -0.06, lean: 0.13, twist: 0.04, nod: 0, lf: [0.27, 0, 0.44], rf: [-0.31, 0, -0.26], rb: 0.3, l: [0.5, -0.74, 0.2], r: [-0.5, -0.74, 0.1] };
const RISES: P = { drop: 0.06, hip: 0, lean: 0.03, lf: [0.3, 0, 0.22], rf: [-0.31, 0, -0.02], rb: 0.05, l: [0.36, -0.88, 0.12], r: [-0.36, -0.88, 0.12] };
const LEVEL: P = { drop: 0.02, lf: [0.31, 0, 0.05], rf: [-0.31, 0, 0], l: [0.32, -0.9, 0.1], r: [-0.32, -0.9, 0.1] };
const STOPS = both([[0, HELD], [0.09, HELD], [0.18, SITS], [0.28, RISES], [0.36, LEVEL]]);

/** Down off the left foot, out wide, the other driving away behind him. */
const PLANTS: P = { drop: 0.32, hip: 0.1, lean: 0.36, tip: -0.12, nod: -0.24, lf: [0.42, 0, 0.36], rf: [-0.24, 0, -0.62], rb: 0.85, l: [0.5, -0.5, -0.4], r: [-0.4, -0.4, 0.5] };
const DRIVES: P = { drop: 0.21, hip: -0.1, lean: 0.4, nod: -0.26, lf: [0.26, 0, -0.4], rf: [-0.22, 0.24, 0.44], lb: 0.9, l: [0.36, -0.4, 0.5], r: [-0.42, -0.5, -0.4] };
const TURNS = both([[0, PLANTS], [0.05, PLANTS], [0.16, DRIVES]]);

/** Down: into his knees, his arms still up; the weight on through him; and up again. */
const LANDS: P = { drop: 0.34, lean: 0.24, nod: -0.12, lf: [0.36, 0, 0.18], rf: [-0.36, 0, -0.14], rb: 0.4, l: [0.6, -0.55, 0.2], r: [-0.6, -0.55, 0.2] };
const SINKS: P = { drop: 0.44, lean: 0.36, nod: -0.18, lf: [0.36, 0, 0.18], rf: [-0.36, 0, -0.14], rb: 0.5, l: [0.44, -0.74, 0.34], r: [-0.44, -0.74, 0.34] };
const COMES_DOWN: Line = [[0, LANDS], [0.05, SINKS], [0.1, SINKS], [0.21, RISES], [0.29, LEVEL]];

/** In the air: the legs from the hip. Going up, over the top, and coming down; standing, and at a run. */
const UP: P = { hang: 1, lean: 0.1, nod: -0.16, lf: [0.17, -0.46, 0.46], rf: [-0.15, -0.98, -0.2], lb: 0.5, rb: 1.1 };
const TOP: P = { hang: 1, lean: 0.24, nod: 0.02, lf: [0.23, -0.44, 0.36], rf: [-0.23, -0.52, 0.02], lb: 0.5, rb: 0.75 };
const FALL: P = { hang: 1, lean: 0.05, nod: 0.16, lf: [0.23, -0.9, 0.18], rf: [-0.23, -0.95, -0.02], lb: 0.15, rb: 0.3 };
const LEAPS: P = { hang: 1, hip: -0.1, lean: 0.18, nod: -0.16, lf: [0.14, -0.62, 0.62], rf: [-0.13, -0.74, -0.66], lb: 0.1, rb: 1 };
const STRIDES: P = { hang: 1, hip: -0.06, lean: 0.12, nod: -0.06, lf: [0.15, -0.66, 0.58], rf: [-0.15, -0.7, -0.58], lb: 0.05, rb: 1.05 };
const REACHES: P = { hang: 1, hip: 0, lean: 0.1, nod: 0.08, lf: [0.18, -0.92, 0.36], rf: [-0.18, -0.74, -0.42], lb: -0.12, rb: 0.9 };
const AIR = [UP, TOP, FALL].map((p) => blank(p));
const AIR_RUN = [LEAPS, STRIDES, REACHES].map((p) => blank(p));
const AIR_RUN2 = [LEAPS, STRIDES, REACHES].map((p) => blank(mirrored(p)));

/** Stretched out along a dash: ahead, back, and to his left (his right's the same, the other way about). */
const ALONG = blank({ drop: 0.28, hip: -0.1, lean: 0.72, nod: -0.52, lf: [0.16, 0.08, 0.6], rf: [-0.16, 0.3, -0.84], lb: 0, rb: 1.1, l: [0.42, -0.34, -0.78], r: [-0.42, -0.3, -0.8], rt: [-0.3, -0.12, -0.92] });
const AWAY = blank({ drop: 0.34, lean: 0.24, nod: -0.16, lf: [0.26, 0.04, 0.72], rf: [-0.26, 0, -0.5], lb: -0.3, rb: 0.6, l: [0.5, -0.2, 0.72], r: [-0.5, -0.3, 0.66], rt: [-0.2, 0.3, 0.9] });
const ASIDE_P: P = { drop: 0.34, lean: 0.2, tip: -0.44, look: 0.2, lf: [0.62, 0, 0.12], rf: [-0.72, 0.16, -0.12], rb: 0.7, l: [0.5, -0.5, 0.3], r: [-0.86, 0.02, 0.1], rt: [-0.7, 0.2, 0.6] };
const ASIDE = [blank(ASIDE_P), blank({ ...mirrored(ASIDE_P), rt: [-0.7, 0.2, 0.6] })];
/** The end of one straight ahead: the leg he drove off comes through under him, and he's running. */
const THROUGH = blank({ drop: 0.2, hip: 0.02, lean: 0.5, nod: -0.36, lf: [0.15, 0, -0.12], rf: [-0.15, 0.24, 0.1], lb: 0.3, rb: 0.6, l: [0.4, -0.62, 0.2], r: [-0.42, -0.6, -0.36], rt: [-0.3, 0.1, 0.9] });
const lunge = blank();
/** How a body with no way of its own is held through a dash: `ahead` and `left`, which way that goes; `k`, how far through it is
    (0..1). (Good till it's next asked.) */
export function lunging(ahead: number, left: number, k: number): Stance {
  if (Math.abs(ahead) < Math.abs(left) * 0.8) return ASIDE[left > 0 ? 0 : 1];
  return ahead > 0 ? toward(lunge, ALONG, THROUGH, soft((k - 0.45) / 0.6)) : AWAY;
}
/** ...and where in his stride that leaves him, in whole strides on from the left foot's furthest forward. */
export const LEAVES = 0.3;

const soft = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
/** Fast enough for any of it to matter. */
const FAST = 4;

export class Footwork {
  /** What he's in the middle of, how far into it, how much of him it has, and whether it's to be let go of. */
  private line: Line | null = null;
  private ready = new Map<Line, Stance[]>();
  private t = 0;
  private share = 0;
  private want = 0;
  private air = 0;
  private airborne = false;
  private fell = 0;
  /** How fast he was going up when he was last off the ground (down, he's still reaching for it as his knees take over). */
  private rising = 0;
  private running = 0;
  private side = 1;
  private step = 0;
  private shuffle = 0;
  /** How fast he was going a moment ago, and which way that was. */
  private was = 0;
  private ax = 0;
  private az = 0;
  private since = 9;
  private readonly at = blank();
  /** Just now: a foot's been driven into the ground (0..1), for the dust. Read, and put back to nothing, by whoever wants it. */
  dug = 0;

  /** `lead`: which foot's in front (1: the left); `free`: nothing else has his legs; `yaw`: the way he's facing. */
  update(dt: number, g: Going, lead: number, free: boolean, yaw: number) {
    if (dt <= 0) return;
    this.t += dt;
    this.since += dt;
    const speed = Math.hypot(g.ahead, g.left);
    // The way he's going, whichever way he's facing.
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    const vx = g.ahead * sin + g.left * cos;
    const vz = g.ahead * cos - g.left * sin;
    if (!g.ground) {
      if (!this.airborne) {
        this.running = speed > FAST ? 1 : 0;
        this.side = lead;
        this.line = null;
      }
      this.fell = Math.min(this.fell, g.up);
      this.rising = g.up;
    } else if (this.airborne) {
      // (Off again at once, it's only a dip in his stride.)
      const hard = Math.min(1, Math.max(0, (-this.fell - 3) / 11));
      this.begin(COMES_DOWN, 0.45 + 0.55 * hard);
      this.dug = Math.max(this.dug, hard);
      this.fell = 0;
    } else if (free && this.since > 0.25) {
      if (this.was > FAST && speed < this.was * 0.45) {
        this.begin(STOPS[lead > 0 ? 0 : 1], Math.min(1, this.was / 8));
        this.dug = Math.max(this.dug, Math.min(1, this.was / 9) * 0.7);
      } else if (this.was > FAST && speed > FAST * 0.5 && (vx * this.ax + vz * this.az) / (speed * this.was) < -0.2) {
        this.begin(TURNS[lead > 0 ? 0 : 1], Math.min(1, this.was / 8));
        this.dug = Math.max(this.dug, Math.min(1, this.was / 9));
      }
    }
    this.airborne = !g.ground;
    // (Remembered for a moment: he stops in less than a tenth of a second, and it's what he was doing before it that counts.)
    const keep = Math.exp(-9 * dt);
    if (speed >= this.was * keep) {
      this.was = speed;
      this.ax = vx;
      this.az = vz;
    } else this.was *= keep;
    // Going again, he's let go of what he was stopping for; and landed at a run, he goes on running.
    const moving = speed > 1.5;
    const over = !this.line || this.t > this.line[this.line.length - 1][0];
    const turning = this.line === TURNS[0] || this.line === TURNS[1];
    const to = !free || over || !g.ground ? 0 : turning ? this.want * 0.8 : moving ? 0 : this.want;
    this.share += (to - this.share) * (1 - Math.exp(-(to > this.share ? 34 : moving ? 16 : 15) * dt));
    this.air += ((free && !g.ground ? 1 : 0) - this.air) * (1 - Math.exp(-(g.ground ? 30 : 12) * dt));
    // Round on the spot: a step to every so much of it.
    const spin = free && g.ground && speed < 0.6 ? Math.min(1, Math.max(0, (Math.abs(g.turning) - 0.7) / 2)) : 0;
    this.shuffle += (spin - this.shuffle) * (1 - Math.exp(-(spin > this.shuffle ? 20 : 8) * dt));
    this.step += Math.min(16, Math.abs(g.turning) * 3.4) * dt * (this.shuffle > 0.02 ? 1 : 0);
    // Down in his knees for a moment, if he lands and runs on.
    this.dip += ((this.line === COMES_DOWN && this.t < 0.09 && moving && g.ground ? this.want * 0.3 : 0) - this.dip) * (1 - Math.exp(-(this.t < 0.09 ? 40 : 11) * dt));
  }
  private dip = 0;

  private begin(line: Line, want: number) {
    this.line = line;
    this.t = 0;
    this.want = want;
    this.since = 0;
  }

  /** Let go of all of it (carried off somewhere, or in a script's hands). */
  settle() {
    this.line = null;
    this.share = this.air = this.shuffle = this.dip = this.was = this.fell = 0;
    this.airborne = false;
  }

  /** Laid over the stance he's in (written over), if there's any of it. `r`, `l`: which arms are free to go out for balance;
      `steps`: he picks his own feet up and puts them down as he's wanted to (see plant.ts), and needn't be told. */
  lay(s: Stance, r: boolean, l: boolean, steps = false): boolean {
    if (this.air < 0.004 && this.share < 0.004 && this.shuffle < 0.004 && this.dip < 0.004) return false;
    if (this.shuffle > 0.004 || this.dip > 0.004) {
      const k = steps ? 0 : soft(this.shuffle) * 0.2;
      s.rh += Math.max(0, Math.sin(this.step)) * k;
      s.lh += Math.max(0, -Math.sin(this.step)) * k;
      s.sink += this.dip + 0.035 * soft(this.shuffle);
      s.lean += this.dip * 0.5;
      s.nod -= this.dip * 0.4;
    }
    if (this.line && this.share > 0.004) {
      const L = this.line;
      let made = this.ready.get(L);
      if (!made) this.ready.set(L, (made = L.map(([, p]) => blank(p))));
      let i = 0;
      while (i < L.length - 1 && this.t >= L[i + 1][0]) i++;
      const n = Math.min(L.length - 1, i + 1);
      const k = n > i ? soft((this.t - L[i][0]) / (L[n][0] - L[i][0])) : 0;
      this.wear(s, made[i], made[n], k, soft(this.share), r, l);
    }
    if (this.air > 0.004) {
      const set = this.running ? (this.side > 0 ? AIR_RUN : AIR_RUN2) : AIR;
      // (From how fast he's rising: straight up off the leg, over, and down.)
      const u = Math.max(-1, Math.min(1, this.rising / 6.5));
      this.wear(s, set[1], u > 0 ? set[0] : set[2], soft(Math.abs(u)), soft(this.air), false, false);
    }
    return true;
  }

  /** `by` of a pose `k` of the way from one to another, legs and trunk, and whichever arms are free. */
  private wear(s: Stance, a: Stance, b: Stance, k: number, by: number, r: boolean, l: boolean) {
    const m = (x: number, y: number) => x + (y - x) * k;
    // (Over legs that are the clip's, the legs are to be all this pose's own by as much; over some other stance's, a mix.)
    const rest = (1 - by) * (1 - s.walk);
    const legs = by / (by + rest);
    s.drop = s.drop + (m(a.drop, b.drop) - s.drop) * legs;
    s.hang = s.hang + (m(a.hang, b.hang) - s.hang) * legs;
    s.hip = s.hip * (1 - by) + m(a.hip, b.hip) * by;
    for (const f of ['rf', 'lf'] as const) for (let i = 0; i < 3; i++) s[f][i] += (m(a[f][i], b[f][i]) - s[f][i]) * legs;
    s.rb += (m(a.rb, b.rb) - s.rb) * legs;
    s.lb += (m(a.lb, b.lb) - s.lb) * legs;
    s.walk *= 1 - by;
    s.lean += (m(a.lean, b.lean)) * by;
    s.twist += m(a.twist, b.twist) * by;
    s.tip += m(a.tip, b.tip) * by;
    s.nod += m(a.nod, b.nod) * by;
    for (const h of ['r', 'l'] as const) {
      if (!(h === 'r' ? r : l)) continue;
      const own = h === 'r' ? 'rs' : 'ls';
      const part = by * 0.75;
      const q = part / (part + (1 - part) * (1 - s[own]));
      for (let i = 0; i < 3; i++) s[h][i] += (m(a[h][i], b[h][i]) - s[h][i]) * q;
      s[own] *= 1 - part;
    }
  }

  /** Every pose there is, for looking over. */
  static all(): [string, Stance][] {
    const of = (n: string, l: Line): [string, Stance][] => l.map(([t, p]) => [`${n}@${t}`, blank(p)]);
    return [...of('stops', STOPS[0]), ...of('stops2', STOPS[1]), ...of('turns', TURNS[0]), ...of('turns2', TURNS[1]), ...of('lands', COMES_DOWN), ...[...AIR, ...AIR_RUN, ...AIR_RUN2, ALONG, AWAY, ...ASIDE].map((s, i): [string, Stance] => [`air${i}`, between(s, s, 0)])];
  }
}

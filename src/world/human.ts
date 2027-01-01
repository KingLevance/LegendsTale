/* Performances: standing, walking, running, leaping and the sword, as somebody acted them, for a body made with a man's own
   build (see MADE_WHOLE in characters.ts). Everything else here was made for figures a head and a half high, whose backs
   hardly bend and whose elbows needn't: on a grown man it's a puppet's. They come in the model's own file, already fitted to
   its bones, and go on last of all over whatever the rest has made of him; whatever there's no performance of is left as it was. */
import * as THREE from 'three';

const ARMS = { l: ['upperarml', 'lowerarml', 'wristl', 'handl'], r: ['upperarmr', 'lowerarmr', 'wristr', 'handr'] };
const TRUNK = ['hips', 'spine', 'chest', 'head', 'upperlegl', 'lowerlegl', 'footl', 'toesl', 'upperlegr', 'lowerlegr', 'footr', 'toesr'];
/** How far one stride goes (his own measure, hips and all), and how fast it's gone at as it was acted. */
const GAIT = { Walk: { time: 1.333, pace: 1.28 }, Jog: { time: 0.933, pace: 7.8 }, Sprint: { time: 0.667, pace: 11.8 } };
/** Which performance each blow is, and when in it that lands. */
const BLOWS: Record<string, [string, number]> = { sword0: ['SwordA', 0.23], sword1: ['SwordB', 0.25], sword2: ['SwordC', 0.63] };
/** Where somebody who acted one held still at the end of it, for the look of it: he's straight on through it. */
const HELD: Record<string, [from: number, to: number]> = { SwordB: [0.4, 0.72] };
/** How long he stays on his guard after one. */
const GUARD = 3;

interface Take {
  long: number;
  of: Map<string, (t: number) => ArrayLike<number>>;
}
export interface Doing {
  speed: number;
  air: boolean;
  /** In the middle of this blow, so far into it, and this long to where it lands. */
  cut: { name: string; t: number; hit: number } | null;
  /** Nothing else has hold of him: not a cast, a fall, a cutscene, or going sideways. */
  free: boolean;
  /** What he's got hold of is held its own way, in this hand. */
  keeps: { l: boolean; r: boolean };
  armed: boolean;
  /** Radians a second, to his left. */
  turning: number;
}

const smooth = (k: number) => {
  const q = Math.min(1, Math.max(0, k));
  return q * q * (3 - 2 * q);
};
const through = (name: string, t: number) => {
  const h = HELD[name];
  // (Three times as quick, so it's a settling and not a stop.)
  return !h || t < h[0] ? t : t < h[0] + (h[1] - h[0]) / 3 ? h[0] + (t - h[0]) * 3 : t + ((h[1] - h[0]) * 2) / 3;
};
const e = new THREE.Euler();
const a = new THREE.Quaternion();
const c = new THREE.Quaternion();
const b = new THREE.Quaternion();
const p = new THREE.Vector3();

export class Human {
  private takes = new Map<string, Take>();
  private bones: { o: THREE.Object3D; was: THREE.Quaternion; from: THREE.Quaternion; now: THREE.Quaternion; arm?: 'l' | 'r'; share: number }[] = [];
  private slots: { o: THREE.Object3D; was: THREE.Quaternion; rest: THREE.Quaternion; arm: 'l' | 'r' }[] = [];
  private hips: THREE.Object3D;
  private root: THREE.Object3D;
  private spine?: THREE.Object3D;
  private chest?: THREE.Object3D;
  private head?: THREE.Object3D;
  private hipsWas = new THREE.Vector3();
  private hipsFrom = new THREE.Vector3();
  private hipsNow = new THREE.Vector3();
  private on = false;
  private shown = 0;
  private key = '';
  private age = 1;
  private fade = 0.2;
  private step = 0;
  private clock = 0;
  private guard = 0;
  private landed = 9;
  private wasUp = false;
  private speed = 0;
  constructor(body: THREE.Object3D, clips: THREE.AnimationClip[]) {
    for (const c of clips) {
      const of = new Map<string, (t: number) => ArrayLike<number>>();
      for (const t of c.tracks) {
        const i = (t as unknown as { createInterpolant: () => { evaluate: (t: number) => ArrayLike<number> } }).createInterpolant();
        of.set(t.name, (x) => i.evaluate(x));
      }
      this.takes.set(c.name, { long: c.duration, of });
    }
    const add = (n: string, arm?: 'l' | 'r') => {
      const o = body.getObjectByName(n);
      if (o) this.bones.push({ o, was: o.quaternion.clone(), from: o.quaternion.clone(), now: o.quaternion.clone(), arm, share: 1 });
    };
    TRUNK.forEach((n) => add(n));
    for (const s of ['l', 'r'] as const) {
      ARMS[s].forEach((n) => add(n, s));
      const o = body.getObjectByName('handslot' + s);
      if (o) this.slots.push({ o, was: o.quaternion.clone(), rest: o.quaternion.clone(), arm: s });
    }
    this.hips = body.getObjectByName('hips')!;
    this.root = body;
    [this.spine, this.chest, this.head] = ['spine', 'chest', 'head'].map((n) => body.getObjectByName(n));
  }
  undo() {
    if (!this.on) return;
    this.on = false;
    for (const x of this.bones) x.o.quaternion.copy(x.was);
    for (const x of this.slots) x.o.quaternion.copy(x.was);
    this.hips.position.copy(this.hipsWas);
  }
  /** Some of this one and some of that, each so far through. */
  private mix(parts: [name: string, t: number, k: number][]) {
    let sum = 0;
    this.hipsNow.set(0, 0, 0);
    for (const [name, t, k] of parts) {
      if (k <= 0) continue;
      const take = this.takes.get(name);
      if (!take) continue;
      sum += k;
      const at = take.of.get('hips.position')?.(t);
      if (at) this.hipsNow.addScaledVector(p.set(at[0], at[1], at[2]), k);
      for (const x of this.bones) {
        const v = take.of.get(`${x.o.name}.quaternion`)?.(t);
        // (A hand lies along its wrist.)
        if (v) b.set(v[0], v[1], v[2], v[3]);
        else b.identity();
        if (sum === k) x.now.copy(b);
        else x.now.slerp(b, k / sum);
      }
    }
    if (sum > 0) this.hipsNow.multiplyScalar(1 / sum);
  }
  /** His legs going on under a blow, and the blow from the waist up: as it has him turned, whichever way the hips go under it. */
  private over(go: () => void) {
    const top = this.bones.map((x) => x.now.clone());
    const at = (n: string) => this.bones.findIndex((x) => x.o.name === n);
    go();
    const [hips, spine] = [at('hips'), at('spine')];
    const turned = a.copy(this.bones[hips].now).invert().multiply(top[hips]).multiply(top[spine]);
    this.bones.forEach((x, i) => {
      if (i === spine) x.now.copy(turned);
      else if (x.arm || x.o.name === 'chest' || x.o.name === 'head') x.now.copy(top[i]);
    });
  }
  /** Walking, jogging, running, and anything between. */
  private go(dt: number) {
    const v = this.speed;
    const jog = smooth((v - 2.5) / 2.2);
    const run = smooth((v - 7.4) / 2.2);
    const of = (g: { time: number; pace: number }) => g.time * g.pace;
    const long = (of(GAIT.Walk) * (1 - jog) + of(GAIT.Jog) * jog) * (1 - run) + of(GAIT.Sprint) * run;
    const time = (GAIT.Walk.time * (1 - jog) + GAIT.Jog.time * jog) * (1 - run) + GAIT.Sprint.time * run;
    // (As much quicker or slower as the ground wants, and no more than legs will stand.)
    this.step = (this.step + Math.min(1.6, Math.max(0.6, (v / long) * time)) * (dt / time)) % 1;
    this.mix([['Walk', this.step * GAIT.Walk.time, (1 - jog) * (1 - run)], ['Jog', this.step * GAIT.Jog.time, jog * (1 - run)], ['Sprint', this.step * GAIT.Sprint.time, run]]);
  }
  /** `scale`: how big he's made, for how much ground there is in a stride. */
  update(dt: number, d: Doing, scale: number) {
    this.clock += dt;
    this.guard = Math.max(0, this.guard - dt);
    this.landed += dt;
    this.speed += (d.speed / scale - this.speed) * Math.min(1, dt * 12);
    if (this.wasUp && !d.air) this.landed = 0;
    this.wasUp = d.air;
    const blow = d.cut ? BLOWS[d.cut.name] : undefined;
    const has = blow ? true : d.free;
    this.shown += Math.max(-dt * 9, Math.min(dt * 7, (has ? 1 : 0) - this.shown));
    let key = 'stand';
    let fade = 0.28;
    const v = this.speed;
    if (blow && d.cut) {
      key = d.cut.name;
      fade = 0.07;
      this.guard = GUARD;
      const take = this.takes.get(blow[0]);
      const t = d.cut.t < d.cut.hit ? (d.cut.t / Math.max(0.01, d.cut.hit)) * blow[1] : through(blow[0], blow[1] + d.cut.t - d.cut.hit);
      this.mix([[blow[0], Math.min(take?.long ?? 0, t), 1]]);
      if (v > 0.6) this.over(() => this.go(dt));
    } else if (d.air) {
      key = 'air';
      fade = 0.16;
      this.mix([['Aloft', this.clock % 2.5, 1]]);
    } else if (v > 0.35) {
      key = 'go';
      fade = this.landed < 0.1 ? 0.12 : 0.24;
      this.go(dt);
    } else if (this.landed < 0.5) {
      key = 'land';
      fade = 0.08;
      // (Down into his knees and up again: no more than the one beat.)
      this.mix([['Land', 0.08 + this.landed * 1.9, 0.65], ['Idle', this.clock % 2.5, 0.35]]);
    } else if (d.armed && this.guard > 0) {
      key = 'guard';
      fade = 0.35;
      this.mix([['Armed', this.clock % 1.667, 0.55], ['Idle', this.clock % 2.5, 0.45]]);
    } else this.mix([['Idle', this.clock % 2.5, 1]]);
    if (key !== this.key) {
      if (this.key) {
        // (On from wherever he'd got to.)
        this.hipsFrom.copy(this.last);
        for (const x of this.bones) x.from.copy(this.lay.get(x.o.name) ?? x.o.quaternion);
      }
      this.age = this.key ? 0 : 1;
      this.fade = fade;
      if (this.key !== 'go' && key === 'go') this.step = 0;
      this.key = key;
    }
    this.age = Math.min(1, this.age + dt / this.fade);
    const in_ = smooth(this.age);
    const w = smooth(this.shown);
    this.on = true;
    this.hipsWas.copy(this.hips.position);
    for (const x of this.bones) {
      x.was.copy(x.o.quaternion);
      const keep = x.arm && d.keeps[x.arm] && !blow;
      x.share += Math.max(-dt * 6, Math.min(dt * 6, (keep ? 0 : 1) - x.share));
      a.copy(x.from).slerp(x.now, in_);
      const l = this.lay.get(x.o.name);
      if (l) l.copy(a);
      else this.lay.set(x.o.name, a.clone());
      x.o.quaternion.slerp(a, w * smooth(x.share));
    }
    for (const x of this.slots) {
      x.was.copy(x.o.quaternion);
      if (!d.keeps[x.arm] || blow) x.o.quaternion.slerp(x.rest, w);
    }
    this.last.copy(this.hipsFrom).lerp(this.hipsNow, in_);
    this.hips.position.lerp(this.last, w);
    this.into += (Math.max(-0.26, Math.min(0.26, d.turning * v * 0.012)) - this.into) * Math.min(1, dt * 7);
    if (w > 0.01) this.alive(dt, blow ? 0.6 : key === 'go' ? 0.3 : 0.15, key === 'stand' || key === 'guard' ? 1 : 0, w);
  }
  private still = 0;
  /** Over into a turn. */
  private into = 0;
  private eyes = 0;
  /** What's never acted twice the same: breath, his weight going from one leg to the other, a look about him. And he's his eyes on
   *  what he's fighting, however far down a blow takes the rest of him (`up`: how much of the way back up to it). */
  private alive(dt: number, up: number, still: number, w: number) {
    this.still += (still - this.still) * Math.min(1, dt * 3);
    this.eyes += (up - this.eyes) * Math.min(1, dt * 10);
    const [t, k] = [this.clock, this.still * w];
    const turn = (o: THREE.Object3D | undefined, x: number, y: number, z: number) => o?.quaternion.multiply(b.setFromEuler(e.set(x * k, y * k, z * k)));
    const sway = Math.sin(t * 0.83) * 0.6 + Math.sin(t * 0.37 + 1) * 0.4;
    const breath = Math.sin(t * 1.9);
    turn(this.spine, 0.012 * breath, 0.03 * sway, 0.03 * sway);
    this.spine?.quaternion.multiply(b.setFromEuler(e.set(0, 0, -this.into * w)));
    turn(this.chest, -0.03 * breath, 0.02 * sway, -0.02 * sway);
    const look = smooth(Math.sin(t * 0.61) * 1.6 + 0.5) + smooth(Math.sin(t * 0.43 + 2) * 1.6 + 0.5) - 1;
    turn(this.head, 0.03 * Math.sin(t * 0.7), 0.2 * look, 0.03 * sway);
    if (!this.head || !this.root) return;
    // (Level, and the way he's facing.)
    this.head.parent!.updateWorldMatrix(true, false);
    this.head.parent!.getWorldQuaternion(a).invert().multiply(this.root.getWorldQuaternion(c));
    this.head.quaternion.slerp(a, this.eyes * w);
  }
  private last = new THREE.Vector3();
  private lay = new Map<string, THREE.Quaternion>();
}

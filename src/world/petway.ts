/* How the pets move: numbers only, nothing drawn. A pet's pose is so much of a turn at each of its bones and so far of a
   shift at each of its feet, added up from what it's doing: standing about, going along at some speed, and at most one
   thing besides (an act). petbones.ts bends the body to it.
     Turns are the animal's own: x, nose down; y, to its left; z, its left side up. Lengths are its own height. */
import type { PetAge, PetKind } from '../engine/pets';

export type Turn = [x: number, y: number, z: number];
export interface PetPose {
  /** Its whole body, off where it stands. */
  up: number;
  ahead: number;
  hips: Turn;
  spine: Turn;
  chest: Turn;
  neck: Turn;
  head: Turn;
  /** Its tail: at the root, and what each length of it adds. */
  tail: Turn;
  curl: Turn;
  /** Ears back (0..1), or pricked (less). */
  ears: number;
  /** Each foot, off where it stands: to its left, up, ahead; and the toe, down. */
  fl: Turn;
  fr: Turn;
  hl: Turn;
  hr: Turn;
  toe: [fl: number, fr: number, hl: number, hr: number];
  /** Two-legged ones': wings (root, then tip; the left: the right's its mirror), arms (upper, fore), legs (upper, lower). */
  wing: Turn;
  tip: Turn;
  armL: Turn;
  foreL: Turn;
  armR: Turn;
  foreR: Turn;
  legL: Turn;
  shinL: Turn;
  legR: Turn;
  shinR: Turn;
}
const TURNS = ['hips', 'spine', 'chest', 'neck', 'head', 'tail', 'curl', 'fl', 'fr', 'hl', 'hr', 'wing', 'tip', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR'] as const;
export const atRest = (): PetPose => {
  const p = { up: 0, ahead: 0, ears: 0, toe: [0, 0, 0, 0] } as unknown as PetPose;
  for (const k of TURNS) p[k] = [0, 0, 0];
  return p;
};
function clear(p: PetPose) {
  p.up = p.ahead = p.ears = 0;
  p.toe.fill(0);
  for (const k of TURNS) p[k].fill(0);
}

export type Build = 'walks' | 'owl' | 'fairy' | 'ray';
export const BUILD: Record<PetKind, Build> = { emberbear: 'walks', rimehare: 'walks', slatepangolin: 'walks', umbercat: 'walks', dawnfawn: 'walks', starowl: 'owl', windsprite: 'fairy', skyray: 'ray' };

/** How each goes on its feet. `walk`: how far a round of its legs takes it (its own heights); `roll`: how much its body goes
    from side to side; `lift`: how high it picks up its feet; `bounds`: from what speed (heights a second) it goes at a bound;
    `spring`: how much its back bends then; `leg`: how far a foot can go from under it. */
interface Going {
  walk: number;
  roll: number;
  lift: number;
  bounds: number;
  spring: number;
  leg: number;
}
const GOING: Partial<Record<PetKind, Going>> = {
  emberbear: { walk: 0.62, roll: 0.09, lift: 0.07, bounds: 2.6, spring: 0.7, leg: 0.36 },
  rimehare: { walk: 0.5, roll: 0, lift: 0.1, bounds: 0, spring: 1.15, leg: 0.34 },
  slatepangolin: { walk: 0.6, roll: 0.13, lift: 0.06, bounds: 4.2, spring: 0.35, leg: 0.34 },
  umbercat: { walk: 0.62, roll: 0.04, lift: 0.06, bounds: 2.8, spring: 1, leg: 0.4 },
  dawnfawn: { walk: 0.66, roll: 0.03, lift: 0.1, bounds: 2.6, spring: 0.6, leg: 0.36 },
};

const TAU = Math.PI * 2;
const sin = Math.sin;
export const ease = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
/** Up over `a` seconds, there till `b` before `end`, and down again. */
const hold = (t: number, end: number, a = 0.35, b = 0.4) => ease(t / a) * ease((end - t) / b);
const fract = (x: number) => x - Math.floor(x);
const add = (a: Turn, x: number, y = 0, z = 0) => {
  a[0] += x;
  a[1] += y;
  a[2] += z;
};

// ------------------------------------------------------------------------------------------------------------- what it does

/** What a pet may be doing, besides going along: how long it takes (or for ever, till it's told otherwise). */
export const ACTS = {
  /** Sits, and stays so; lies down; and curls up asleep. */
  sit: Infinity,
  lie: Infinity,
  sleep: Infinity,
  /** Of itself, when there's nothing on. */
  shake: 1.1,
  stretch: 2.4,
  sniff: 2.6,
  scratch: 2.2,
  roll: 2.6,
  /** With you: wanting it, and having it; its brow to yours; given something to eat; glad to see you. */
  nudge: 1.5,
  petted: 3.6,
  bow: 3.4,
  eat: 1.8,
  joy: 1.2,
  /** Fighting: a blow; something greater; struck; and knocked out. */
  strike: 0.7,
  call: 1.3,
  hurt: 0.4,
  faint: Infinity,
} as const;
export type ActId = keyof typeof ACTS;

function sits(p: PetPose, k: number, kind: PetKind) {
  const a = kind === 'dawnfawn' ? 0.5 : kind === 'slatepangolin' ? 0.42 : 0.62;
  p.up -= 0.2 * k;
  p.ahead -= 0.03 * k;
  add(p.hips, -a * k);
  add(p.spine, 0.12 * k);
  add(p.neck, 0.18 * k);
  add(p.head, a * 0.55 * k);
  add(p.tail, 0.7 * k);
  for (const f of [p.hl, p.hr]) f[2] += 0.09 * k;
  p.hl[0] += 0.03 * k;
  p.hr[0] -= 0.03 * k;
}
function lies(p: PetPose, k: number, low: number) {
  p.up -= low * k;
  for (const f of [p.fl, p.fr]) f[2] += 0.13 * k;
  for (const f of [p.hl, p.hr]) f[2] += 0.12 * k;
  p.hl[0] += 0.05 * k;
  p.hr[0] -= 0.05 * k;
  add(p.tail, 0.3 * k);
}
/** How far its belly is off the ground: how far down there is to lie. */
const LOW: Partial<Record<PetKind, number>> = { emberbear: 0.22, rimehare: 0.16, slatepangolin: 0.2, umbercat: 0.24, dawnfawn: 0.24 };

function walksDoes(p: PetPose, kind: PetKind, id: ActId, t: number, clock: number) {
  const end = ACTS[id];
  const low = LOW[kind] ?? 0.2;
  const wag = sin(clock * 11);
  switch (id) {
    case 'sit':
      return sits(p, ease(t / 0.6), kind);
    case 'lie': {
      const k = ease(t / 0.9);
      lies(p, k, low);
      add(p.neck, 0.1 * k);
      return;
    }
    case 'sleep': {
      const k = ease(t / 1.4);
      lies(p, k, low);
      add(p.spine, 0, 0.35 * k, 0.05 * k);
      add(p.chest, 0, 0.4 * k);
      add(p.neck, 0.5 * k, 0.5 * k);
      add(p.head, 0.25 * k, 0.35 * k, 0.2 * k);
      add(p.tail, 0.3 * k, 0.7 * k);
      add(p.curl, 0, 0.5 * k);
      p.ears += 0.6 * k;
      p.up += 0.006 * sin(clock * 1.3) * k;
      return;
    }
    case 'shake': {
      // From its nose back, each part a little after the last.
      const at = (late: number) => {
        const k = (t - late) / (end - 0.25);
        return k <= 0 || k >= 1 ? 0 : sin(k * TAU * 5) * sin(Math.PI * k);
      };
      add(p.head, 0.12 * hold(t, end, 0.15, 0.2), 0, at(0) * 0.5);
      add(p.neck, 0, 0, at(0.03) * 0.25);
      add(p.chest, 0, 0, at(0.09) * 0.2);
      add(p.spine, 0, 0, at(0.15) * 0.2);
      add(p.hips, 0, 0, at(0.21) * 0.12);
      add(p.tail, 0, at(0.25) * 0.7);
      p.ears += at(0) * 0.5;
      return;
    }
    case 'stretch': {
      // Down in front, its behind in the air; then the other way about.
      const a = hold(t, 1.5, 0.45, 0.4);
      const b = hold(Math.max(0, t - 1.35), 1.05, 0.35, 0.4);
      p.up -= 0.05 * a;
      add(p.hips, 0.32 * a - 0.12 * b);
      add(p.neck, -0.35 * a - 0.15 * b);
      add(p.head, -0.15 * a - 0.2 * b);
      add(p.tail, -0.5 * a);
      for (const f of [p.fl, p.fr]) f[2] += 0.16 * a - 0.04 * b;
      for (const f of [p.hl, p.hr]) f[2] -= 0.1 * b;
      p.ahead -= 0.04 * a - 0.05 * b;
      return;
    }
    case 'sniff': {
      const k = hold(t, end, 0.5, 0.5);
      add(p.chest, 0.12 * k);
      add(p.neck, 0.62 * k, 0.28 * sin(t * 1.9) * k);
      add(p.head, 0.22 * k + 0.035 * sin(t * 24) * k * (sin(t * 3.1) > 0 ? 1 : 0));
      p.up -= 0.02 * k;
      return;
    }
    case 'scratch': {
      // Sat down to it, a hind foot up behind its ear.
      const k = hold(t, end, 0.5, 0.45);
      sits(p, k, kind);
      add(p.hips, 0, 0, 0.12 * k);
      add(p.neck, 0.1 * k, 0.45 * k);
      add(p.head, 0.15 * k, 0.1 * k, 0.45 * k);
      p.hl[1] += (0.26 + 0.045 * sin(t * 34)) * k;
      p.hl[2] += (0.2 + 0.03 * sin(t * 34 + 1)) * k;
      p.toe[2] += 0.6 * k;
      return;
    }
    case 'roll': {
      // Over on its side, and wriggling.
      const k = hold(t, end, 0.6, 0.6);
      lies(p, k, low * 0.7);
      add(p.hips, 0, 0, 1.25 * k + 0.12 * sin(t * 9) * k);
      add(p.spine, 0, 0.14 * sin(t * 9) * k);
      add(p.neck, -0.3 * k, 0.2 * sin(t * 9 + 1) * k, 0.2 * k);
      for (const [i, f] of [p.fl, p.hl].entries()) f[1] += (0.2 + 0.05 * sin(t * 9 + i * 2)) * k;
      return;
    }
    case 'nudge': {
      // Its head put to you, and pushed: twice.
      const k = hold(t, end, 0.3, 0.3);
      const push = Math.max(0, sin((t - 0.25) * 6)) * k;
      add(p.neck, 0.18 * k - 0.1 * push);
      add(p.head, 0.45 * k - 0.35 * push, 0, 0.18 * sin(t * 3) * k);
      p.ahead += 0.09 * push;
      add(p.hips, -0.04 * push);
      p.ears += 0.7 * k;
      add(p.tail, -0.2 * k, 0.35 * wag * k);
      return;
    }
    case 'petted': {
      // Leant into the hand; and by the end of it, sat down.
      const k = hold(t, end, 0.4, 0.5);
      const s = hold(Math.max(0, t - 0.9), end - 0.9, 0.7, 0.5);
      if (kind !== 'dawnfawn') sits(p, s * (kind === 'slatepangolin' ? 0.5 : 0.9), kind);
      const into = sin(t * 2.6);
      add(p.hips, 0, 0, 0.05 * into * k);
      add(p.neck, -0.12 * k, 0.12 * into * k);
      add(p.head, -0.16 * k, 0.1 * into * k, (0.24 + 0.1 * into) * k);
      p.ears += 0.9 * k;
      add(p.tail, -0.15 * k, (kind === 'umbercat' ? 0.25 * sin(t * 3) : 0.45 * wag) * k);
      if (kind === 'rimehare') p.hl[1] += Math.max(0, sin(t * 26)) * 0.05 * s;
      return;
    }
    case 'bow': {
      // Down on one knee to it, all but; and its brow held there.
      const k = hold(t, end, 0.8, 0.7);
      add(p.hips, 0.1 * k);
      p.up -= 0.03 * k;
      add(p.neck, 0.55 * k);
      add(p.head, 0.42 * k);
      p.fr[1] += 0.05 * k;
      p.fr[2] -= 0.06 * k;
      p.toe[1] += 0.9 * k;
      p.ears += 0.3 * k;
      return;
    }
    case 'eat': {
      const k = hold(t, end, 0.3, 0.35);
      add(p.neck, 0.55 * k);
      add(p.head, 0.3 * k + 0.12 * sin(t * 20) * k);
      add(p.tail, 0, 0.4 * wag * k);
      p.ears += 0.2 * k;
      return;
    }
    case 'joy': {
      // Off all four feet, twice, and its whole back end wagging.
      const h = Math.abs(sin((t / end) * TAU));
      const k = hold(t, end, 0.1, 0.15);
      p.up += 0.17 * h * k;
      for (const f of [p.fl, p.fr, p.hl, p.hr]) f[1] += 0.17 * h * k;
      add(p.hips, -0.12 * h * k, 0.12 * sin(t * 13) * k);
      add(p.neck, -0.25 * k);
      add(p.tail, -0.4 * k, 0.6 * wag * k);
      return;
    }
    case 'strike': {
      // Back on its haunches; and all of it through its forefeet.
      const back = ease(t / 0.2) * ease((0.3 - t) / 0.1);
      const on = ease((t - 0.2) / 0.1) * ease((end - t) / 0.34);
      p.ahead += -0.09 * back + 0.2 * on;
      p.up += -0.07 * back + 0.02 * on;
      add(p.hips, -0.3 * back + 0.16 * on);
      add(p.spine, 0.3 * back - 0.2 * on);
      add(p.neck, -0.3 * back + 0.25 * on);
      add(p.head, 0.2 * back - 0.25 * on);
      p.fl[1] += 0.2 * back;
      p.fl[2] += 0.1 * back + 0.16 * on;
      p.fr[1] += 0.12 * back;
      p.fr[2] += 0.12 * on;
      p.ears += back + on;
      return;
    }
    case 'call': {
      // Up on its hind legs, its head flung back; and down.
      const up = ease(t / 0.35) * ease((0.95 - t) / 0.16);
      const down = ease((t - 0.8) / 0.12) * ease((end - t) / 0.3);
      const rear = kind === 'slatepangolin' ? 0.55 : 0.85;
      add(p.hips, -rear * up + 0.1 * down);
      p.up += (kind === 'dawnfawn' ? 0.02 : 0) * up - 0.07 * down;
      p.ahead -= 0.05 * up;
      add(p.neck, 0.1 * up + 0.2 * down);
      add(p.head, -0.2 * up);
      for (const [i, f] of [p.fl, p.fr].entries()) {
        f[1] += (0.36 * rear + 0.03 * sin(t * 15 + i * 3)) * up;
        f[2] += 0.02 * up;
      }
      p.toe[0] += up;
      p.toe[1] += up;
      p.ears += up;
      return;
    }
    case 'hurt': {
      const k = ease(t / 0.06) * ease((end - t) / 0.3);
      p.ahead -= 0.06 * k;
      p.up -= 0.05 * k;
      add(p.spine, 0.14 * k);
      add(p.neck, -0.3 * k, 0.25 * k);
      add(p.head, 0.2 * k, 0, 0.2 * k);
      p.ears += k;
      return;
    }
    case 'faint': {
      const k = ease(t / 0.55);
      lies(p, k, low);
      add(p.hips, 0, 0, 0.35 * k);
      add(p.neck, 0.45 * k, 0.15 * k);
      add(p.head, 0.15 * k, 0, 0.3 * k);
      p.ears += k;
    }
  }
}

function owlDoes(p: PetPose, id: ActId, t: number, clock: number) {
  const end = ACTS[id];
  switch (id) {
    case 'sit':
    case 'lie':
    case 'sleep': {
      const k = ease(t / 0.9);
      p.up -= 0.08 * k;
      if (id !== 'sleep') return;
      add(p.head, 0.35 * k, 0, 0.08 * sin(clock * 0.9) * k);
      return;
    }
    case 'shake':
    case 'stretch': {
      // Ruffled up, and settled; or its wings out, one and then all.
      const k = hold(t, end, 0.25, 0.4);
      const r = id === 'shake' ? sin(t * 30) * k : 0;
      add(p.chest, 0, r * 0.12);
      add(p.head, 0, -r * 0.25);
      add(p.wing, 0, 0, (id === 'shake' ? 0.25 + 0.2 * r : 1) * k);
      add(p.tip, 0, 0, (id === 'shake' ? 0.1 : 1.1) * k);
      return;
    }
    case 'scratch':
    case 'sniff':
    case 'roll': {
      // Its head right round, a stop at a time; and tipped over, to see if that helps.
      const stop = (a: number) => ease((t - a) / 0.16);
      const back = ease((end - t) / 0.3);
      add(p.head, 0, (0.9 * stop(0.1) + 1.1 * stop(0.7) - 2.6 * stop(1.35)) * back, 0.55 * stop(1.7) * back);
      return;
    }
    case 'nudge':
    case 'petted':
    case 'bow': {
      const k = hold(t, end, 0.4, 0.5);
      add(p.head, -0.22 * k, 0.15 * sin(t * 2.4) * k, (0.35 + 0.12 * sin(t * 2.4)) * k);
      add(p.chest, -0.08 * k);
      p.up -= 0.04 * k;
      add(p.wing, 0, 0, 0.08 * sin(t * 5) * k);
      return;
    }
    case 'eat':
      add(p.chest, 0.35 * hold(t, end, 0.3, 0.3));
      add(p.head, (0.5 + 0.3 * sin(t * 18)) * hold(t, end, 0.3, 0.3));
      return;
    case 'joy':
    case 'call': {
      const k = hold(t, end, 0.2, 0.3);
      add(p.wing, 0, 0, (0.9 + 0.5 * sin(t * 17)) * k);
      add(p.tip, 0, 0, (0.9 + 0.35 * sin(t * 17 - 0.8)) * k);
      add(p.head, -0.25 * k);
      p.up += 0.12 * Math.abs(sin((t / end) * TAU)) * k;
      return;
    }
    case 'strike': {
      const back = ease(t / 0.2) * ease((0.32 - t) / 0.1);
      const on = ease((t - 0.2) / 0.1) * ease((end - t) / 0.3);
      add(p.wing, 0, 0.5 * on, 1.1 * back + 0.1 * on);
      add(p.tip, 0, 0, back + 0.5 * on);
      add(p.hips, -0.3 * back + 0.35 * on);
      for (const l of [p.legL, p.legR]) add(l, -1 * on);
      p.ahead += 0.25 * on;
      return;
    }
    case 'hurt': {
      const k = ease(t / 0.06) * ease((end - t) / 0.3);
      add(p.hips, -0.3 * k, 0, 0.2 * k);
      add(p.wing, 0, 0, 0.6 * k);
      return;
    }
    case 'faint': {
      const k = ease(t / 0.6);
      add(p.hips, 0.9 * k);
      p.up -= 0.12 * k;
      add(p.head, 0.3 * k, 0.3 * k);
    }
  }
}

function fairyDoes(p: PetPose, id: ActId, t: number, clock: number) {
  const end = ACTS[id];
  const k = end === Infinity ? ease(t / 0.8) : hold(t, end, 0.3, 0.4);
  switch (id) {
    case 'sit':
    case 'lie':
    case 'sleep':
      // Sat on nothing at all, her knees up.
      for (const l of [p.legL, p.legR]) add(l, -1.3 * k);
      for (const l of [p.shinL, p.shinR]) add(l, 1.2 * k);
      add(p.armL, -0.3 * k, 0.4 * k);
      add(p.armR, -0.3 * k, -0.4 * k);
      if (id === 'sleep') add(p.head, 0.4 * k, 0, 0.12 * sin(clock) * k);
      return;
    case 'nudge':
    case 'joy':
      // Waving, or clapping her hands.
      if (id === 'nudge') {
        add(p.armL, 0, 0, 1.5 * k);
        add(p.foreL, 0, 0, (0.5 + 0.55 * sin(t * 13)) * k);
        add(p.head, 0, 0, -0.18 * k);
      } else {
        const c = 0.9 + 0.35 * sin(t * 20);
        add(p.armL, -0.6 * k, -c * k);
        add(p.armR, -0.6 * k, c * k);
        p.up += 0.08 * Math.abs(sin(t * 8)) * k;
      }
      return;
    case 'petted':
    case 'bow':
      add(p.chest, 0.3 * k);
      add(p.head, 0.18 * k, 0, 0.12 * sin(t * 3) * k);
      add(p.armL, 0.3 * k, 0, 0.35 * k);
      add(p.armR, 0.3 * k, 0, -0.35 * k);
      for (const [l, s, a] of [[p.legL, p.shinL, 0.15], [p.legR, p.shinR, 0.5]] as const) {
        add(l, a * k);
        add(s, a * 1.4 * k);
      }
      return;
    case 'eat':
      add(p.armL, -1 * k, -0.9 * k);
      add(p.foreL, -0.5 * k, -0.6 * k);
      add(p.armR, -1 * k, 0.9 * k);
      add(p.foreR, -0.5 * k, 0.6 * k);
      add(p.head, (0.2 + 0.07 * sin(t * 18)) * k);
      return;
    case 'strike': {
      const back = ease(t / 0.2) * ease((0.32 - t) / 0.1);
      const on = ease((t - 0.2) / 0.1) * ease((end - t) / 0.3);
      add(p.chest, 0, -0.5 * back + 0.5 * on);
      add(p.armR, 0, -0.8 * back + 1.5 * on, 0.3 * back);
      add(p.hips, 0.2 * on);
      return;
    }
    case 'call':
      add(p.armL, 0, 0, 1.3 * k);
      add(p.armR, 0, 0, -1.3 * k);
      add(p.head, -0.35 * k);
      add(p.chest, -0.15 * k);
      p.up += 0.2 * k;
      return;
    case 'hurt':
      add(p.hips, -0.3 * k);
      add(p.head, 0.3 * k);
      return;
    case 'faint':
      add(p.hips, 1.1 * k);
      add(p.head, 0.3 * k);
      p.up -= 0.1 * k;
      return;
    default: {
      // Turning on her toes (the rest of the turn's in petbones.ts), her arms out.
      add(p.armL, 0, 0, 0.7 * k);
      add(p.armR, 0, 0, -0.7 * k);
      add(p.head, -0.15 * k, 0, 0.15 * k);
    }
  }
}

// ----------------------------------------------------------------------------------------------------------------- going along

/** A foot at `u` of its round, down for `down` of it: how far ahead of where it stands (rounds of `stride`), and how high. */
function footfall(u: number, down: number): [z: number, up: number, toe: number] {
  if (u < down) return [down * (0.5 - u / down), 0, 0];
  const k = (u - down) / (1 - down);
  const s = k * k * (3 - 2 * k);
  return [down * (s * 1.1 - 0.5 - 0.1 * k * k * k), sin(Math.PI * k), Math.cos(Math.PI * k)];
}

export interface PetMoves {
  clock: number;
  /** How far round its legs are, how fast it's going (its own heights a second), and round to its left (radians a second). */
  phase: number;
  speed: number;
  turning: number;
  /** Off the ground (0..1): for what flies when it pleases. */
  aloft: number;
  /** Looking to its left, and down (radians). */
  look: number;
  nod: number;
  act: ActId | null;
  t: number;
}

/** How far a round of its legs takes it at that speed. */
export function strideOf(kind: PetKind, speed: number): number {
  const g = GOING[kind];
  if (!g) return 1;
  const b = bounding(kind, speed);
  return g.walk * (1 + 0.35 * Math.min(1, speed / 2.5)) * (1 - b) + Math.max(1.05, speed / 3.6) * b;
}
function bounding(kind: PetKind, speed: number) {
  const g = GOING[kind]!;
  return g.bounds ? ease((speed - g.bounds) / 0.9) : 1;
}

export function petPose(kind: PetKind, age: PetAge, m: PetMoves, p: PetPose): PetPose {
  clear(p);
  const { clock, speed } = m;
  const c = clock;
  const young = age === 'baby' ? 1 : age === 'teen' ? 0.4 : 0;
  const breath = sin(c * (1.9 + young));
  const going = ease(speed / 0.6);
  const build = BUILD[kind];
  // Looked round with its neck, then its head; and never past what a neck will do.
  const most = build === 'owl' ? 2.4 : 1.15;
  const look = Math.max(-most, Math.min(most, m.look));
  if (build === 'walks') {
    const g = GOING[kind]!;
    const b = bounding(kind, speed) * going;
    const w = (1 - bounding(kind, speed)) * going;
    const turn = m.phase * TAU;
    const stride = strideOf(kind, speed);
    // Standing: breath, its weight from foot to foot, and its tail.
    const idle = 1 - going;
    p.up += 0.004 * breath;
    add(p.chest, 0.012 * breath);
    add(p.hips, 0, 0, 0.012 * sin(c * 0.6) * idle);
    add(p.head, 0.02 * sin(c * 0.9) * idle, 0.03 * sin(c * 0.47) * idle);
    add(p.tail, 0, (kind === 'umbercat' ? 0.22 : 0.1) * sin(c * 1.6));
    add(p.curl, 0, (kind === 'umbercat' ? 0.2 : 0.05) * sin(c * 1.6 - 0.8));
    p.ears += 0.25 * Math.max(0, sin(c * 0.7 + 1) - 0.9) * 10 * idle;
    // Walking: it rolls over each foot, and nods to it.
    const roll = g.roll * (1 + young);
    p.up += w * 0.012 * sin(turn * 2);
    add(p.hips, 0, w * 0.07 * sin(turn), w * roll * sin(turn));
    add(p.chest, 0, -w * 0.09 * sin(turn), -w * roll * 0.5 * sin(turn));
    add(p.neck, w * 0.045 * sin(turn * 2 + 1));
    add(p.tail, 0, w * 0.16 * sin(turn - 1));
    add(p.curl, 0, w * 0.12 * sin(turn - 1.9));
    // Bounding: gathered up under itself, and flung out long.
    const s = g.spring * b;
    p.up += b * (0.05 + 0.03 * young + (kind === 'rimehare' ? 0.05 : 0)) * (1 + sin(turn + 2.2));
    add(p.hips, -0.24 * s * sin(turn + 1.4));
    add(p.spine, 0.36 * s * sin(turn + 1.4));
    add(p.chest, 0.1 * s * sin(turn + 0.8));
    add(p.neck, -0.2 * s * sin(turn + 0.95) - 0.05 * b);
    add(p.head, -0.06 * s * sin(turn + 0.5));
    add(p.tail, 0.2 * s * sin(turn - 0.8) - 0.1 * b);
    add(p.curl, 0.12 * s * sin(turn - 1.6));
    p.ears += b * (0.55 + 0.2 * sin(turn));
    // Into a turn, all along it.
    const bend = Math.max(-0.5, Math.min(0.5, m.turning * 0.11)) * (0.4 + 0.6 * going);
    add(p.hips, 0, -bend * 0.35, -bend * 0.2 * going);
    add(p.spine, 0, bend * 0.3);
    add(p.chest, 0, bend * 0.3);
    add(p.neck, 0, bend * 0.4);
    add(p.tail, 0, bend * 0.8);
    // Its feet. (At a walk one after another, round by the outside; at a bound the hind two, and then the fore.)
    const reach = g.leg * 1.15;
    const walkDown = Math.min(0.64, reach / stride);
    const boundDown = Math.min(0.42, (reach * 1.05) / stride);
    const feet = [[p.fl, 0.25, 0.5], [p.fr, 0.75, 0.6], [p.hl, 0, 0], [p.hr, 0.5, kind === 'rimehare' ? 0.02 : 0.1]] as const;
    // (Turning on the spot, it steps.)
    const spun = ease((Math.abs(m.turning) - 0.6) / 1.2) * idle;
    feet.forEach(([f, atWalk, atBound], i) => {
      const [wz, wu, wt] = footfall(fract(m.phase + atWalk), walkDown);
      const [bz, bu, bt] = footfall(fract(m.phase + atBound), boundDown);
      f[2] += (w * wz + b * bz) * stride;
      f[1] += w * wu * g.lift + b * bu * (0.13 + 0.05 * g.spring) + spun * Math.max(0, sin((c * 1.9 + atWalk) * TAU)) * 0.05;
      p.toe[i] += w * wu * wt * 0.7 + b * bu * bt * 1.1;
    });
    add(p.neck, m.nod * 0.5, look * 0.5);
    add(p.head, m.nod * 0.5, look * 0.5, look * 0.08);
    if (m.act) walksDoes(p, kind, m.act, m.t, c);
  } else if (build === 'owl') {
    const f = m.aloft;
    const beat = c * (11 - 3 * (age === 'adult' ? 1 : 0) + 4 * young);
    p.up += 0.004 * breath + 0.05 * f * sin(beat + 1.2);
    // Folded, stood; and in the air, all of each stroke through the shoulder, and the tip after it. Now and then it only glides.
    const glide = ease((sin(c * 0.8) - 0.55) / 0.2) * ease((speed - 1) / 1.5);
    const stroke = 1 - glide;
    add(p.wing, 0, 0.55 * (1 - f), -0.28 * (1 - f) + f * (0.35 + 0.75 * sin(beat) * stroke));
    add(p.tip, 0, 0.3 * (1 - f), 0.1 * (1 - f) + f * (0.95 + 0.45 * sin(beat - 0.9) * stroke));
    const lean = f * Math.min(0.75, 0.15 + speed * 0.14);
    add(p.hips, lean, 0, -f * Math.max(-0.6, Math.min(0.6, m.turning * 0.2)));
    add(p.head, -lean * 0.8);
    for (const l of [p.legL, p.legR]) add(l, 0.7 * f);
    add(p.tail, -0.2 * f + 0.06 * sin(c * 1.4) * (1 - f));
    // (On foot it's a hop.)
    const hop = going * (1 - f);
    p.up += hop * 0.09 * Math.abs(sin(m.phase * Math.PI * 2));
    // What it looks at, it looks at all at once.
    const stop = Math.floor(c / 2.7);
    const glance = m.act || Math.abs(look) > 0.05 || f > 0.5 ? 0 : [0, 0.7, 0, -0.9, 0.3, 0, -0.4][stop % 7] * ease((c / 2.7 - stop) * 14) + [-0.4, 0, 0.7, 0, -0.9, 0.3, 0][stop % 7] * (1 - ease((c / 2.7 - stop) * 14));
    add(p.head, m.nod, look + glance, glance * 0.15);
    if (m.act) owlDoes(p, m.act, m.t, c);
  } else if (build === 'fairy') {
    p.up += 0.035 * sin(c * 1.9);
    const lean = Math.min(0.85, speed * 0.2);
    add(p.hips, lean, 0, -Math.max(-0.5, Math.min(0.5, m.turning * 0.16)));
    add(p.chest, -lean * 0.15 + 0.02 * breath);
    add(p.head, -lean * 0.7 + m.nod, look, 0.05 * sin(c * 0.8));
    const [a, d] = [0.12 * sin(c * 1.4), 0.12 * sin(c * 1.4 + 1.1)];
    add(p.armL, 0.7 * lean, 0, -0.25 + a - 0.3 * lean);
    add(p.armR, 0.7 * lean, 0, 0.25 - d + 0.3 * lean);
    add(p.foreL, -0.1, -0.15, 0.1 * d);
    add(p.foreR, -0.1, 0.15, -0.1 * a);
    // Her legs only hang, and trail: one a little drawn up.
    add(p.legL, -0.12 + 0.07 * sin(c * 1.9 - 0.6) + lean * 0.25);
    add(p.shinL, 0.25 + 0.08 * sin(c * 1.9 - 1.2));
    add(p.legR, 0.1 + 0.07 * sin(c * 1.9 - 0.9) + lean * 0.35);
    add(p.shinR, 0.5 + 0.1 * sin(c * 1.9 - 1.6));
    if (m.act) fairyDoes(p, m.act, m.t, c);
  } else {
    // The ray: only how it lies in the air. (Its wings go by themselves: see petlook.ts.)
    p.up += 0.03 * sin(c * 1.5);
    add(p.hips, 0.06 * sin(c * 1.5 + 1) + 0.05 * Math.min(3, speed) + m.nod * 0.4, 0, -Math.max(-0.8, Math.min(0.8, m.turning * 0.28)));
    if (m.act === 'roll' || m.act === 'joy') add(p.hips, 0, 0, TAU * ease(m.t / ACTS[m.act]));
    else if (m.act === 'petted') add(p.hips, 0, 0, 0.5 * hold(m.t, ACTS.petted));
    else if (m.act === 'strike') add(p.hips, -0.5 * hold(m.t, 0.35, 0.15, 0.15) + 0.4 * hold(Math.max(0, m.t - 0.25), 0.45, 0.1, 0.3));
    else if (m.act === 'call') add(p.hips, -0.6 * hold(m.t, ACTS.call));
    else if (m.act === 'hurt') add(p.hips, 0, 0, 0.5 * hold(m.t, ACTS.hurt, 0.08, 0.3));
    else if (m.act === 'faint' || m.act === 'lie' || m.act === 'sit' || m.act === 'sleep') p.up -= 0.1 * ease(m.t / 0.8);
  }
  return p;
}

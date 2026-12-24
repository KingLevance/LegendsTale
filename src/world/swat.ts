/* Somebody with locusts all over him: arms going, this side and that, ducking and twisting to see where they are. (Laid
   over his legs, which stagger about as the sim has them.) */
import { whim } from './locusts';
import { REST, type Stance, type Three } from './stance';

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: Three, b: Three, k: number): Three => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

/** Ways to swat, for the right arm (the left's are these turned about): from, and to. */
const WAYS: [Three, Three][] = [
  // Over the head, back and forth.
  [[-0.55, 0.7, 0.15], [0.12, 0.78, 0.42]],
  // Batting them off the face.
  [[-0.62, 0.3, 0.45], [0.02, 0.32, 0.72]],
  // Flung wide.
  [[-0.9, 0.12, 0.2], [-0.35, 0.1, 0.78]],
  // Slapping at the ribs on the other side.
  [[-0.5, 0.05, 0.62], [0.3, -0.42, 0.5]],
];
/** Seconds of one way before he tries another. */
const TURN = 0.95;

/** How `uid` stands at `t`; `k`: how far into it he is (0..1, as they come and go). */
export function swatting(t: number, uid: number, k: number): Stance {
  const at = t + whim(uid, 1) * 7;
  const turn = Math.floor(at / TURN);
  const into = Math.min(1, (at / TURN - turn) * 5);
  const pace = 13 + 4 * whim(uid, 2);
  const arm = (side: 1 | -1): Three => {
    const way = (n: number): Three => {
      const [a, b] = WAYS[Math.floor(whim(uid + (side > 0 ? 500 : 0), n) * WAYS.length) % WAYS.length];
      const v = mix3(a, b, 0.5 + 0.5 * Math.sin(at * pace + (side > 0 ? 2.1 : 0)));
      return side > 0 ? [-v[0], v[1], v[2]] : v;
    };
    return mix3(way(turn - 1), way(turn), into);
  };
  const sway = Math.sin(at * 5.3);
  const duck = 0.5 + 0.5 * Math.sin(at * 2.9 + 1);
  return {
    ...REST,
    drop: 0,
    walk: 1,
    rs: 1 - k,
    ls: 1 - k,
    r: arm(-1),
    l: arm(1),
    lean: (0.06 + 0.3 * duck) * k,
    twist: 0.42 * sway * k,
    tip: 0.16 * Math.sin(at * 3.7) * k,
    look: 0.75 * Math.sin(at * 6.1 + 2) * k,
    nod: (0.28 * Math.sin(at * 4.3) - 0.05) * k,
  };
}

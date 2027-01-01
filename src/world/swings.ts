/* Every weapon's own way of being swung (the sword's and the ring's are in cuts.ts, with how one's read).

   The clips swing the arms, all at one weight: a hammer a man can hardly lift went round like a fly-swat, over feet that never
   moved. Here what a thing weighs is in how it's moved. Something heavy's got going from the legs: the hips turn, the trunk
   after them, the hands after that, and the head of it last of all, still behind him when his hands are already past; it comes
   through all at once, stops dead or drags him round after it, and has to be got under control again before he can stand up.
   Something light's gone before you've seen it start, and the hand's back.

   `hit` is when the blow lands: the moment its script does its harm (arms.ts and the rest), and nothing here may move that.
   Each blow of a chain begins where the one before it was left. */
import type { Cut } from './cuts';
import type { Stance, Three } from './stance';

type Kind = 'hammer' | 'axe' | 'scythe' | 'flail' | 'spear' | 'daggers' | 'fans' | 'gauntlets' | 'chains' | 'drum' | 'mirror' | 'strings' | 'talismans' | 'cannon' | 'bow' | 'staff';
type Way = 'heavy' | 'air' | 'dash' | 'charge';
export type Swing = `${Exclude<Kind, 'staff' | 'gauntlets'>}${0 | 1 | 2}` | `gauntlets${0 | 1 | 2 | 3}` | `${Way}.${Exclude<Kind, 'staff'> | 'grimoire'}` | 'dash.staff' | 'page' | 'fan' | 'storm';
type P = Partial<Stance>;

/** How he's bent: hips down by, hips turned, trunk turned, trunk bent. (His eyes stay on them, however he's turned.) */
const bent = (drop: number, hip: number, twist: number, lean: number, more: P = {}): P => ({ drop, hip, twist, lean, look: Math.max(-1.1, Math.min(1.1, -0.8 * (twist + hip))), ...more });
// Feet. (`rb`, `lb`: up on the ball of it.)
const SQUARE: P = { rf: [-0.34, 0, -0.06], lf: [0.32, 0, 0.12] };
const LEFT: P = { rf: [-0.36, 0, -0.42], lf: [0.3, 0, 0.4], rb: 0.45 };
const LEFT_DEEP: P = { rf: [-0.38, 0, -0.62], lf: [0.32, 0, 0.52], rb: 0.7 };
const RIGHT: P = { rf: [-0.3, 0, 0.42], lf: [0.36, 0, -0.4], lb: 0.45 };
const RIGHT_DEEP: P = { rf: [-0.32, 0, 0.55], lf: [0.38, 0, -0.6], lb: 0.7 };
const WIDE: P = { rf: [-0.5, 0, -0.08], lf: [0.5, 0, 0.12] };
/** His weight back on the right foot, the left hardly touching. */
const BACK: P = { rf: [-0.38, 0, -0.36], lf: [0.26, 0, 0.34], lb: 0.35 };
/** The right hand, and the way what's in it points. */
const hold = (r: Three, rt: Three): P => ({ r, rt });

const unit = (v: Three): Three => {
  const n = Math.hypot(...v) || 1;
  return [v[0] / n, v[1] / n, v[2] / n];
};
/** Something with an edge: at each place on its way, turned so that the edge goes first. */
function keen(line: Cut['line']): Cut['line'] {
  let last: Three = [0, 0, 0];
  const done: Cut['line'] = [];
  line.forEach(([t, p], i) => {
    // (Stayed at, it's the one place, by where he came to it from and where he's off to.)
    if (i && p === line[i - 1][1]) return done.push([t, done[i - 1][1]]);
    let on = i + 1;
    while (on < line.length - 1 && line[on][1] === p) on++;
    const at = (n: number) => line[Math.min(line.length - 1, Math.max(0, n))][1];
    const [a, b] = [at(i - 1), at(on)];
    const [h, w] = [unit(p.rt ?? [0, 1, 0]), [0, 1, 2]];
    const d = w.map((k) => 1.6 * (unit(b.rt ?? h)[k] - unit(a.rt ?? h)[k]) + ((b.r ?? h)[k] - (a.r ?? h)[k])) as Three;
    const along = d[0] * h[0] + d[1] * h[1] + d[2] * h[2];
    const e = w.map((k) => d[k] - along * h[k]) as Three;
    if (Math.hypot(...e) > 0.25) last = unit(e);
    return done.push([t, { rk: last, ...p }]);
  });
  return done;
}

// ---------------------------------------------------------------------------------------------------------------------
// The hammer. All of it's at the far end.

const H: P = { both: 1, grip: -0.62 };
/** Got up onto the shoulder and over, bent back under it. */
const H_UP: P = { ...H, grip: -0.5, ...bent(0.16, -0.28, -0.6, 0.02, BACK), ...hold([-0.42, 0.05, 0.12], [-0.42, 0.62, -0.66]) };
const H_TOP: P = { ...H, grip: -0.3, ...bent(0.04, -0.2, -0.3, -0.24, { ...LEFT, rb: 0.2, lf: [0.28, 0.16, 0.46] }), ...hold([-0.14, 0.88, 0.08], [-0.1, 0.2, -0.97]) };
const H_OVER: P = { ...H, ...bent(0.2, 0, 0, 0.2, LEFT), ...hold([0.02, 0.62, 0.68], [0, 0.86, -0.5]) };
const H_DOWN: P = { ...H, ...bent(0.42, 0.12, 0.12, 0.62, LEFT_DEEP), ...hold([0.1, -0.22, 0.92], [0, -0.42, 0.9]) };
const H_DEEP: P = { ...H, ...bent(0.52, 0.12, 0.14, 0.78, LEFT_DEEP), ...hold([0.1, -0.44, 0.8], [0, -0.5, 0.86]) };
const H_JUMPS: P = { ...H, ...bent(0.4, 0.1, 0.1, 0.56, LEFT_DEEP), ...hold([0.08, -0.24, 0.84], [0, -0.22, 0.97]) };
const H_LIES: P = { ...H, ...bent(0.44, 0.08, 0.1, 0.62, LEFT_DEEP), ...hold([0.08, -0.4, 0.78], [0, -0.46, 0.88]) };
/** Dragged back round behind him, along the ground; and hauled through, him leaning away from it. */
const H_DRAG: P = { ...H, ...bent(0.4, -0.45, -0.85, 0.34, BACK), ...hold([-0.72, -0.5, 0.02], [-0.6, -0.3, -0.74]) };
const H_HAUL: P = { ...H, ...bent(0.36, 0.05, -0.35, 0.14, WIDE), ...hold([-0.7, -0.26, 0.55], [-0.94, -0.08, -0.3]) };
const H_SWEEP: P = { ...H, ...bent(0.34, 0.3, 0.2, 0.02, RIGHT), ...hold([-0.18, -0.12, 0.95], [-0.34, 0.02, 0.94]) };
const H_CARRY: P = { ...H, grip: -0.4, ...bent(0.3, 0.45, 0.7, -0.06, RIGHT), tip: 0.16, ...hold([0.42, 0.04, 0.74], [0.7, 0.26, 0.66]) };
const H_ROUND: P = { ...H, grip: -0.4, ...bent(0.26, 0.5, 0.8, -0.06, RIGHT), tip: 0.16, ...hold([0.62, 0.28, -0.3], [-0.55, 0.5, -0.66]) };
const H_HELD: P = { ...H, grip: -0.4, ...bent(0.36, 0.46, 0.72, 0.1, { ...WIDE, lb: 0.2 }), tip: 0.08, ...hold([0.62, 0.14, -0.2], [-0.5, 0.24, -0.82]) };
/** Up off the ground with it, and everything he has brought down. */
const H_CROUCH: P = { ...H, grip: -0.4, ...bent(0.56, 0.26, 0.5, 0.4, { ...SQUARE, rb: 0.5, lb: 0.5 }), ...hold([0.5, 0.2, 0.24], [-0.2, 0.2, -0.96]) };
const H_LEAP: P = { ...H, grip: -0.3, ...bent(-0.5, 0, -0.1, -0.26, { rf: [-0.3, 0.5, -0.5], lf: [0.26, 0.7, 0.1], rb: 0.7, lb: 0.4 }), ...hold([-0.06, 0.9, 0.12], [0.05, 0.3, -0.95]) };
const H_HANG: P = { ...H, grip: -0.3, ...bent(-0.56, 0, -0.1, -0.34, { rf: [-0.3, 0.55, -0.6], lf: [0.26, 0.85, 0.16], rb: 0.8, lb: 0.4 }), ...hold([-0.06, 0.9, 0.06], [0, 0.12, -0.99]) };
const H_FALLS: P = { ...H, ...bent(-0.1, 0, 0, 0.3, { rf: [-0.36, 0.25, -0.4], lf: [0.32, 0.3, 0.35], rb: 0.5 }), ...hold([0.04, 0.6, 0.7], [0, 0.7, 0.3]) };
const H_SMASH: P = { ...H, ...bent(0.62, 0.05, 0.05, 0.86, WIDE), rf: [-0.46, 0, -0.34], lf: [0.44, 0, 0.36], rb: 0.5, ...hold([0.1, -0.4, 0.84], [0, -0.5, 0.86]) };
const H_SHAKES: P = { ...H_SMASH, drop: 0.52, lean: 0.7, r: [0.1, -0.32, 0.86], rt: [0, -0.36, 0.93] };

// ---------------------------------------------------------------------------------------------------------------------
// The axe: as heavy near enough, with an edge to it, so it goes through where the hammer stops.

const A: P = { both: 1, grip: -0.46 };
const A_BACK: P = { ...A, ...bent(0.26, -0.42, -0.9, 0.1, BACK), ...hold([-0.8, 0, -0.06], [-0.72, 0.22, -0.66]) };
const A_PULL: P = { ...A, ...bent(0.34, 0.06, -0.42, 0.18, WIDE), ...hold([-0.72, 0, 0.58], [-0.92, 0.1, -0.38]) };
const A_BITE: P = { ...A, ...bent(0.36, 0.3, 0.16, 0.14, RIGHT), ...hold([-0.12, -0.08, 0.96], [-0.24, 0, 0.97]) };
const A_THRU: P = { ...A, grip: -0.4, ...bent(0.3, 0.46, 0.7, 0.02, RIGHT), tip: 0.12, ...hold([0.44, 0.04, 0.74], [0.76, 0.24, 0.6]) };
const A_PAST: P = { ...A, grip: -0.4, ...bent(0.24, 0.5, 0.8, -0.02, RIGHT), tip: 0.14, ...hold([0.62, 0.3, -0.3], [-0.5, 0.56, -0.66]) };
/** From there up over the top, letting the weight of it do the work. */
const A_HIGH: P = { ...A, grip: -0.34, ...bent(0.02, 0.1, 0.2, -0.24, { ...RIGHT, lf: [0.32, 0.1, 0.1], lb: 0.3 }), ...hold([-0.06, 0.9, 0.1], [0.1, 0.3, -0.95]) };
const A_FALL: P = { ...A, ...bent(0.18, 0.05, 0.05, 0.24, LEFT), ...hold([0.04, 0.6, 0.72], [0, 0.88, -0.2]) };
const A_CHOP: P = { ...A, grip: -0.36, ...bent(0.44, 0.1, 0.1, 0.52, LEFT_DEEP), ...hold([0.1, -0.16, 0.92], [-0.22, -0.36, 0.91]) };
const A_STUCK: P = { ...A, grip: -0.36, ...bent(0.5, 0.1, 0.12, 0.58, LEFT_DEEP), ...hold([0.14, -0.3, 0.88], [-0.3, -0.48, 0.82]) };
const A_WRENCH: P = { ...A, grip: -0.36, ...bent(0.36, 0.2, 0.3, 0.3, LEFT), ...hold([0.2, -0.24, 0.86], [0.02, -0.24, 0.97]) };
/** Right round, out at the end of his arms: away to the right, as the ice goes. */
const A_WIND: P = { ...A, ...bent(0.36, 0.4, 0.95, 0.14, { ...WIDE, rb: 0.3 }), ...hold([0.7, -0.1, 0.36], [0.72, 0.02, -0.7]) };
const A_WHEEL: P = { ...A, ...bent(0.42, 0.1, 0.35, 0.06, WIDE), tip: 0.1, ...hold([0.42, -0.02, 0.86], [0.7, 0, 0.7]) };
const A_FLUNG: P = { ...A, ...bent(0.4, -0.2, -0.3, 0.1, WIDE), ...hold([-0.55, 0.02, 0.8], [-0.62, 0.05, 0.78]) };
const A_DONE: P = { ...A, ...bent(0.4, -0.4, -0.74, 0.12, BACK), ...hold([-0.8, 0.02, 0.2], [-0.76, 0.16, -0.62]) };
const A_SMASH: P = { ...A_STUCK, ...bent(0.62, 0.05, 0.05, 0.66), rf: [-0.44, 0, -0.4], lf: [0.42, 0, 0.42], rb: 0.6 };

// ---------------------------------------------------------------------------------------------------------------------
// The scythe: long, and lighter than it looks. Mowing: it never stops, it only turns round.

const S: P = { both: 1, grip: -0.6 };
const S_OPEN: P = { ...S, ...bent(0.24, -0.36, -0.95, 0.14, BACK), ...hold([-0.78, -0.06, 0], [-0.86, 0.12, -0.5]) };
const S_PULL: P = { ...S, ...bent(0.32, 0, -0.36, 0.2, LEFT), ...hold([-0.72, -0.1, 0.6], [-0.92, 0.04, 0.38]) };
const S_REAP: P = { ...S, ...bent(0.36, 0.26, 0.2, 0.2, LEFT), ...hold([-0.06, -0.14, 0.95], [-0.05, 0, 1]) };
const S_THRU: P = { ...S, grip: -0.4, ...bent(0.32, 0.36, 0.7, 0.12, LEFT), ...hold([0.44, 0, 0.76], [0.8, 0.18, 0.57]) };
const S_SHUT: P = { ...S, grip: -0.28, ...bent(0.24, 0.42, 0.8, 0.04, { ...LEFT, rb: 0.7 }), ...hold([0.64, 0.22, -0.2], [-0.45, 0.45, -0.77]) };
const S_BACK1: P = { ...S, ...bent(0.32, 0.1, 0.5, 0.18, WIDE), ...hold([0.52, 0.02, 0.76], [0.96, 0.12, 0.24]) };
const S_BACK2: P = { ...S, ...bent(0.34, -0.22, -0.1, 0.14, RIGHT), ...hold([-0.14, 0, 0.97], [0.05, 0.08, 1]) };
const S_BACK3: P = { ...S, ...bent(0.28, -0.4, -0.72, 0.06, RIGHT), ...hold([-0.74, 0.12, 0.56], [-0.88, 0.2, 0.42]) };
const S_WHEEL: P = { ...S, ...bent(0.42, 0, -0.1, 0.16, WIDE), ...hold([-0.6, -0.08, 0.76], [-0.76, 0, 0.65]) };
const S_HOOK0: P = { ...S, ...bent(0, -0.1, -0.3, -0.26, { ...LEFT, lf: [0.28, 0.14, 0.4] }), ...hold([-0.2, 0.82, -0.05], [-0.2, 0.5, -0.84]) };
const S_HOOK1: P = { ...S, ...bent(0.46, 0.1, 0.1, 0.66, LEFT_DEEP), ...hold([0.08, -0.2, 0.92], [0, -0.3, 0.95]) };
const S_HOOK2: P = { ...S, ...bent(0.52, 0.05, 0, 0.6, LEFT_DEEP), ...hold([0, -0.46, 0.68], [0, -0.42, 0.9]) };

// ---------------------------------------------------------------------------------------------------------------------
// The flail: one hand, and the other for balance. The hand goes first and the ball comes after (it's put where it is by the
// blow's own script), so the hand's always a little ahead of it, and hauled on when it gets to the end of its chain.

const F0: P = { ...bent(0.26, -0.3, -0.9, 0.06, BACK), ...hold([-0.86, 0.02, -0.12], [-0.84, 0.3, -0.45]), l: [0.2, -0.2, 0.75] };
const F1: P = { ...bent(0.32, 0.15, -0.1, 0.14, LEFT), ...hold([-0.6, 0.06, 0.78], [-0.4, 0.2, 0.9]), l: [0.6, -0.3, 0.2] };
const F2: P = { ...bent(0.32, 0.34, 0.6, 0.1, LEFT), ...hold([0.36, 0.02, 0.9], [0.8, 0.12, 0.6]), l: [0.7, -0.25, -0.4] };
const F3: P = { ...bent(0.26, 0.42, 0.86, 0, LEFT), tip: 0.16, ...hold([0.76, 0.12, 0.3], [0.78, 0.3, -0.55]), l: [0.62, -0.3, -0.6] };
const F4: P = { ...bent(0.32, 0.1, 0.4, 0.14, WIDE), ...hold([0.4, 0.06, 0.86], [0.7, 0.2, 0.68]), l: [0.6, -0.4, 0] };
const F5: P = { ...bent(0.32, -0.26, -0.5, 0.1, RIGHT), ...hold([-0.6, 0.06, 0.76], [-0.66, 0.16, 0.74]), l: [0.4, -0.3, 0.6] };
const F6: P = { ...bent(0.26, -0.36, -0.95, 0, RIGHT), tip: -0.12, ...hold([-0.96, 0.16, 0.02], [-0.84, 0.35, -0.4]), l: [0.2, -0.25, 0.75] };
const F_UP: P = { ...bent(-0.02, -0.1, -0.25, -0.3, { ...LEFT, rb: 0.5, lf: [0.28, 0.14, 0.42] }), ...hold([-0.25, 0.92, -0.05], [-0.1, 0.55, -0.82]), l: [0.35, 0.3, 0.75] };
const F_OVER: P = { ...bent(0.16, 0.05, 0.1, 0.2, LEFT), ...hold([-0.1, 0.66, 0.68], [0, 0.6, 0.8]), l: [0.6, -0.1, 0.4] };
const F_SLAM: P = { ...bent(0.5, 0.15, 0.3, 0.74, LEFT_DEEP), ...hold([0.1, -0.3, 0.88], [0.05, -0.2, 0.97]), l: [0.75, -0.1, -0.45] };
const F_HAUL0: P = { ...bent(0.42, 0.05, 0.1, 0.4, LEFT_DEEP), ...hold([0, -0.2, 0.92], [0, 0.05, 1]), l: [0.6, -0.3, -0.2] };
const F_HAUL1: P = { ...bent(0.36, -0.36, -0.8, -0.12, BACK), ...hold([-0.72, -0.2, -0.1], [-0.2, 0.4, 0.9]), l: [0.3, -0.1, 0.8] };
/** Whirled over his head, in time with the ball. */
const F_WHIRL: P = { ...bent(0.2, -0.1, -0.2, -0.06, WIDE), ...hold([-0.28, 0.88, 0.1], [-0.1, 0.94, 0.1]), l: [0.62, -0.1, 0.35] };

// ---------------------------------------------------------------------------------------------------------------------
// The spear: from the back foot, straight through the hips. (`thrust`: it runs on forward through the hands.)

const L: P = { both: 1, grip: 0.78 };
const L_SET: P = { ...L, ...bent(0.3, -0.35, -0.72, 0.08, BACK), ...hold([-0.5, -0.36, -0.32], [0.16, 0.08, 0.98]) };
const L_OUT: P = { ...L, ...bent(0.44, 0.2, 0.42, 0.34, LEFT_DEEP), ...hold([-0.08, -0.12, 0.94], [-0.03, 0.02, 1]) };
const L_SET2: P = { ...L, ...bent(0.3, -0.3, -0.62, 0, BACK), ...hold([-0.62, 0.02, -0.28], [0.18, 0.02, 0.98]) };
const L_OUT2: P = { ...L, ...bent(0.38, 0.24, 0.5, 0.3, LEFT_DEEP), ...hold([-0.02, 0.06, 0.96], [-0.04, -0.12, 0.99]) };
const L_BACK: P = { ...L, ...bent(0.28, -0.16, -0.4, 0.1, LEFT), ...hold([-0.46, -0.34, 0.08], [0.08, 0.16, 0.98]) };
/** (Drawn in past his ribs, and not through them.) */
const L_IN: P = { ...L, ...bent(0.36, 0.02, 0, 0.2, LEFT_DEEP), ...hold([-0.42, -0.26, 0.56], [0.06, 0.1, 0.99]) };
const L_WIND: P = { ...L, grip: 0.5, ...bent(0.34, -0.42, -1, 0.12, BACK), ...hold([-0.78, -0.1, -0.12], [-0.86, 0.02, -0.5]) };
const L_ARC1: P = { ...L, grip: -0.5, ...bent(0.4, 0.05, -0.2, 0.2, WIDE), ...hold([-0.55, -0.04, 0.8], [-0.72, 0, 0.7]) };
const L_ARC2: P = { ...L, grip: -0.5, ...bent(0.4, 0.3, 0.45, 0.16, RIGHT), ...hold([0.2, 0, 0.94], [0.5, 0.02, 0.86]) };
const L_ARC3: P = { ...L, grip: -0.5, ...bent(0.34, 0.45, 1.08, 0.06, RIGHT), ...hold([0.74, 0.04, 0.4], [0.94, 0.12, -0.3]) };
/** (Arms as long as some have, it goes on by and out behind him, and both hands with it.) */
const L_ARC4: P = { ...L, grip: -0.4, ...bent(0.34, 0.45, 0.78, 0.06, RIGHT), ...hold([0.64, 0.14, -0.1], [-0.1, 0.34, -0.94]) };
const L_RAISED: P = { ...L, ...bent(0.02, -0.1, -0.4, -0.2, {}), rf: [-0.28, -0.62, -0.36], lf: [0.24, -0.42, 0.16], hang: 1, ...hold([-0.4, 0.78, -0.1], [0.12, -0.72, 0.68]) };
const L_PINNED: P = { ...L, grip: 0.36, ...bent(0.52, 0.12, 0.2, 0.28, { rf: [-0.42, 0, -0.46], lf: [0.4, 0, 0.4], rb: 0.7 }), ...hold([0.02, 0.42, 0.84], [0.02, -0.82, 0.57]) };

// ---------------------------------------------------------------------------------------------------------------------
// Knives: no weight at all. All in the wrists and the feet, and never still.

const D_OPEN: P = { ...bent(0.3, -0.1, -0.3, 0.2, BACK), r: [-0.72, 0.2, 0.3], rt: [-0.6, 0.7, 0.1], l: [0.6, 0.25, 0.42], lt: [0.7, 0.66, 0.1] };
const D_CROSS: P = { ...bent(0.38, 0.12, 0.1, 0.34, LEFT), r: [0.3, -0.12, 0.86], rt: [0.7, -0.3, 0.6], l: [-0.3, -0.04, 0.86], lt: [-0.75, -0.3, 0.55] };
const D_APART: P = { ...bent(0.36, 0.2, 0.22, 0.3, LEFT), r: [0.5, -0.5, 0.42], rt: [0.8, -0.5, -0.2], l: [-0.36, -0.42, 0.55], lt: [-0.8, -0.5, 0.1] };
const D_COCK: P = { ...bent(0.36, -0.1, -0.1, 0.06, BACK), r: [-0.52, -0.3, -0.16], rt: [0.1, 0.1, 1], l: [0.52, -0.26, -0.12], lt: [-0.1, 0.1, 1] };
const D_FANGS: P = { ...bent(0.42, 0, 0, 0.42, RIGHT_DEEP), r: [0.02, 0.02, 0.96], rt: [0.12, 0, 1], l: [-0.02, -0.06, 0.96], lt: [-0.12, 0, 1] };
const D_HIGH: P = { ...bent(-0.24, 0, 0, -0.22, { rf: [-0.28, 0.4, -0.36], lf: [0.26, 0.55, 0.1], rb: 0.6 }), r: [-0.3, 0.84, 0.1], rt: [0.1, 0.5, 0.8], l: [0.3, 0.84, 0.1], lt: [-0.1, 0.5, 0.8] };
const D_DOWN: P = { ...bent(0.56, 0, 0, 0.7, LEFT_DEEP), r: [0, -0.32, 0.88], rt: [0.1, -0.7, 0.6], l: [0, -0.3, 0.88], lt: [-0.1, -0.7, 0.6] };
const D_CROUCH: P = { ...bent(0.5, -0.2, -0.3, 0.44, LEFT_DEEP), r: [-0.62, -0.4, -0.1], rt: [-0.6, 0.1, -0.7], l: [0.5, -0.2, 0.5], lt: [-0.3, 0.3, 0.9] };
/** The storm of cuts: one hand and the other, high and low, all across the front of him. */
const D_R1: P = { ...bent(0.36, 0.2, 0.55, 0.3, LEFT), r: [0.36, -0.1, 0.86], rt: [0.8, 0.1, 0.5], l: [0.62, 0.1, 0.1], lt: [0.7, 0.7, 0] };
const D_L1: P = { ...bent(0.38, -0.2, -0.55, 0.32, RIGHT), r: [-0.62, 0.3, 0.2], rt: [-0.6, 0.8, 0], l: [-0.36, -0.06, 0.86], lt: [-0.8, 0, 0.55] };
const D_R2: P = { ...bent(0.4, 0.2, 0.5, 0.36, LEFT), r: [0.3, -0.42, 0.78], rt: [0.7, -0.4, 0.5], l: [0.66, 0.2, 0.2], lt: [0.6, 0.76, 0.1] };
const D_L2: P = { ...bent(0.36, -0.2, -0.5, 0.26, RIGHT), r: [-0.7, -0.1, 0.1], rt: [-0.8, 0.3, 0], l: [-0.2, 0.34, 0.86], lt: [-0.5, 0.7, 0.5] };
const D_COILED: P = { ...bent(0.52, -0.3, -0.75, 0.42, LEFT_DEEP), r: [-0.6, -0.24, -0.36], rt: [-0.3, 0, -0.9], l: [-0.14, -0.1, 0.7], lt: [-0.9, 0.1, 0.3] };
const D_ENDS: P = { ...bent(0.42, 0.1, 0.2, 0.34, LEFT_DEEP), r: [0.76, -0.24, 0.24], rt: [0.8, -0.1, -0.5], l: [0.8, -0.1, -0.26], lt: [0.8, 0.2, -0.5] };

// ---------------------------------------------------------------------------------------------------------------------
// Fans: a dance, near enough. Each sweep's drawn from the back foot out to the fingertips, and the other hand answers it.

const N0: P = { ...bent(0.2, -0.28, -0.75, 0, BACK), r: [-0.72, 0.1, -0.1], rt: [-0.6, 0.6, -0.5], rk: [0.6, 0, -0.8], l: [0.16, -0.16, 0.78], lt: [-0.2, 0.9, 0.3], lk: [0.95, 0, 0.2] };
const N1: P = { ...bent(0.28, 0.1, 0.1, 0.12, LEFT), r: [-0.2, 0.05, 0.97], rt: [-0.3, 0.3, 0.9], rk: [0.95, 0.05, 0.3], l: [0.6, -0.1, 0.2], lt: [0.6, 0.7, 0.2], lk: [-0.3, 0, 0.9] };
const N2: P = { ...bent(0.24, 0.32, 0.72, 0.04, LEFT), r: [0.62, -0.16, 0.62], rt: [0.95, 0.1, 0.2], rk: [0.2, 0.1, -0.95], l: [0.76, -0.1, -0.34], lt: [0.9, 0.3, -0.3], lk: [-0.3, 0, 0.9] };
const N3: P = { ...bent(0.26, 0, -0.1, 0.1, RIGHT), r: [0.2, -0.3, 0.6], rt: [0.5, 0.7, 0.2], rk: [0.7, 0, 0.6], l: [0.2, 0.05, 0.97], lt: [0.3, 0.3, 0.9], lk: [-0.95, 0.05, 0.3] };
const N4: P = { ...bent(0.2, -0.34, -0.75, 0, RIGHT), r: [-0.6, -0.2, -0.3], rt: [-0.7, 0.6, -0.2], rk: [0.4, 0, 0.9], l: [-0.4, 0.42, 0.72], lt: [-0.5, 0.8, 0.2], lk: [-0.6, 0, -0.7] };
const N_LOW: P = { ...bent(0.46, -0.3, -0.7, 0.3, { ...WIDE, rb: 0.4 }), r: [-0.6, -0.5, -0.3], rt: [-0.7, -0.2, -0.6], rk: [0.5, 0.2, -0.8], l: [-0.1, -0.5, 0.62], lt: [-0.8, -0.1, 0.5], lk: [0.4, 0, 0.9] };
const N_RISE: P = { ...bent(-0.02, 0.15, 0.35, -0.24, { ...SQUARE, rb: 0.6, lb: 0.6 }), r: [-0.3, 0.86, 0.36], rt: [-0.4, 0.9, 0.1], rk: [0.3, 0.3, 0.9], l: [0.36, 0.86, 0.3], lt: [0.4, 0.9, 0.1], lk: [-0.3, 0.3, 0.9] };
const N_WIDE: P = { ...bent(0.2, 0.05, 0.1, -0.04, WIDE), r: [-0.92, 0.2, 0.1], rt: [-0.8, 0.6, 0], rk: [0, 0, 1], l: [0.92, 0.2, 0.1], lt: [0.8, 0.6, 0], lk: [0, 0, 1] };
const N_DOWN: P = { ...bent(0.12, 0, 0, 0.5, {}), rf: [-0.3, -0.72, -0.4], lf: [0.28, -0.5, -0.05], hang: 1, r: [-0.36, -0.6, 0.62], rt: [-0.3, -0.5, 0.8], rk: [0.2, -0.8, -0.4], l: [0.36, -0.6, 0.62], lt: [0.3, -0.5, 0.8], lk: [-0.2, -0.8, -0.4] };
const N_ALOFT: P = { ...N_DOWN, ...bent(0, 0, 0, -0.2, {}), r: [-0.4, 0.84, 0.2], rt: [-0.4, 0.9, -0.1], l: [0.4, 0.84, 0.2], lt: [0.4, 0.9, -0.1] };

// ---------------------------------------------------------------------------------------------------------------------
// Fists of stone. A straight right from the back heel, a left off the front foot, a hook, and a kick.

const G_UP: P = { r: [-0.3, -0.12, 0.52], l: [0.22, -0.06, 0.62] };
const G0A: P = { ...bent(0.24, -0.3, -0.62, 0.12, LEFT), r: [-0.46, -0.24, 0.06], l: [0.1, -0.02, 0.7] };
const G0B: P = { ...bent(0.34, 0.32, 0.72, 0.34, LEFT_DEEP), r: [0.08, 0.04, 0.99], l: [0.34, -0.24, 0.3] };
const G1B: P = { ...bent(0.32, -0.3, -0.6, 0.3, RIGHT), r: [-0.4, -0.2, 0.26], l: [-0.06, 0.04, 0.99] };
/** (With legs as long as some have, he'd be stepping through himself: it's the same foot ahead, and he drives off the back one.) */
const G1M: P = { ...bent(0.38, -0.24, -0.5, 0.36, LEFT_DEEP), r: [-0.42, -0.14, 0.24], l: [-0.06, 0.04, 0.99] };
/** Straight out from the shoulder, on somebody whose arms are long enough that it can be seen that they aren't: the fist goes where the
    nose points, and comes back the way it went. The last of them has all of him behind it. */
const G0M: P = { ...G0B, twist: 0.6, r: [-0.14, 0.05, 0.99] };
/** Back from a blow, his hands up before him again: up out of the lunge too, and his feet drawn in under him for the next. */
const back = (from: P, twist: number, drop = 0.2): P => ({ ...from, ...G_UP, ...LEFT, twist, drop, lean: 0.16 });
/** (Of the same bodies.) As fists are turned: palms down and knuckles first where they land, and a little in toward each other on guard. */
const fists = (line: [number, P][]): [number, P][] =>
  line.map(([at, p]) => {
    const on = (out: Three, x: number): [Three, Three] => {
      const d = Math.hypot(...out);
      const [y, z] = [out[1] / d, out[2] / d];
      // (Over his head, it's the backs of them that are behind him.)
      if (y > 0.8) return [[x * 0.2, 0.1, -1], [0, x, 0]];
      if (y < -0.45 && d > 0.75) return [[x * 0.1, z, -y], [0, x * y, x * z]];
      return [d > 0.85 && z > 0.8 ? [x * 0.1, 1, 0] : [x * 0.5, 0.86, 0], [0, 0, x]];
    };
    const [[rt, rk], [lt, lk]] = [on(p.r ?? [-0.3, -0.12, 0.52], 1), on(p.l ?? [0.22, -0.06, 0.62], -1)];
    return [at, { ...p, rt, rk, lt, lk }];
  });
const G2W: P = { ...bent(0.36, -0.4, -0.74, 0.14, LEFT), r: [-0.52, -0.2, -0.02], l: [0.12, 0, 0.72] };
const G2M: P = { ...bent(0.5, 0.36, 0.66, 0.46, LEFT_DEEP), r: [-0.12, 0.1, 0.99], l: [0.36, -0.3, 0.16] };
const G2D: P = { ...bent(0.4, 0.2, 0.34, 0.26, LEFT_DEEP), ...G_UP };
const G2A: P = { ...bent(0.38, -0.42, -0.85, 0.12, WIDE), r: [-0.86, -0.12, 0.1], l: [0.16, 0, 0.6] };
const G2B: P = { ...bent(0.38, 0.36, 0.6, 0.18, { ...LEFT, rb: 0.9 }), r: [-0.1, 0.08, 0.86], l: [0.3, -0.12, 0.42] };
const G2C: P = { ...bent(0.32, 0.45, 1, 0.14, { ...LEFT, rb: 0.9 }), r: [0.62, 0.04, 0.56], l: [0.32, -0.2, 0.36] };
const G3A: P = { ...bent(0.16, 0.2, 0.3, -0.05, {}), rf: [-0.18, 0.46, 0.3], lf: [0.12, 0, -0.06], rb: 0.6, lb: 0.1, r: [-0.4, -0.3, 0.4], l: [0.3, -0.1, 0.56] };
const G3B: P = { ...bent(0.12, 0.3, 0.2, -0.42, {}), nod: 0.2, rf: [-0.08, 0.92, 1.05], lf: [0.12, 0, -0.1], rb: -0.5, lb: 0.35, r: [-0.72, -0.46, -0.3], l: [0.72, -0.3, 0.24] };
const G3C: P = { ...bent(0.36, 0.1, 0.1, 0.2, RIGHT_DEEP), ...G_UP };
const G_WIND: P = { ...bent(0.46, -0.45, -0.78, 0.14, BACK), r: [-0.6, -0.3, -0.32], l: [0.1, 0.02, 0.78] };
const G_DRIVE: P = { ...bent(0.5, 0.4, 0.72, 0.5, LEFT_DEEP), r: [0.12, 0.02, 0.99], l: [0.5, -0.4, -0.2] };
const G_DROVE: P = { ...G_DRIVE, twist: 0.62, r: [-0.12, 0.06, 0.99], l: [0.46, -0.44, -0.06] };
const G_OVER: P = { ...bent(0, 0, -0.1, -0.3, {}), rf: [-0.3, -0.5, -0.4], lf: [0.28, -0.42, 0.1], hang: 1, r: [-0.14, 0.86, 0.06], l: [0.14, 0.86, 0.06] };
const G_POUND: P = { ...bent(0.66, 0, 0, 0.84, WIDE), rf: [-0.42, 0, -0.4], lf: [0.42, 0, 0.36], rb: 0.7, r: [-0.06, -0.6, 0.72], l: [0.06, -0.6, 0.72] };
/** Behind his shoulder. */
const G_BARGE: P = { ...bent(0.46, 0.4, 0.7, 0.44, RIGHT_DEEP), tip: 0.2, r: [-0.1, -0.42, 0.56], l: [0.42, -0.4, -0.2] };

// ---------------------------------------------------------------------------------------------------------------------
// Chains: thrown from the hip as a whip is, the hand snapped back just before it lands.

const C0A: P = { ...bent(0.24, -0.3, -0.75, -0.04, BACK), r: [-0.6, 0.5, -0.4], l: [0.24, -0.2, 0.7] };
const C0B: P = { ...bent(0.34, 0.2, 0.4, 0.34, LEFT_DEEP), r: [-0.1, 0.1, 0.98], l: [0.6, -0.3, -0.1] };
const C0C: P = { ...bent(0.3, 0.05, 0.1, 0.14, LEFT), r: [-0.16, -0.2, 0.66], l: [0.6, 0.3, -0.3] };
const C1A: P = { ...bent(0.24, 0.26, 0.7, -0.04, LEFT), r: [-0.4, -0.3, 0.5], l: [0.62, 0.5, -0.4] };
const C1B: P = { ...bent(0.34, -0.22, -0.4, 0.34, RIGHT_DEEP), r: [-0.6, -0.3, -0.1], l: [0.1, 0.1, 0.98] };
const C1C: P = { ...bent(0.3, -0.05, -0.1, 0.14, RIGHT), r: [-0.6, -0.2, -0.1], l: [0.16, -0.2, 0.66] };
const C2A: P = { ...bent(0.36, -0.45, -1, 0.1, WIDE), r: [-0.88, 0.1, -0.2], l: [-0.3, 0.05, 0.72] };
const C2B: P = { ...bent(0.42, 0.1, 0.1, 0.24, WIDE), r: [-0.3, 0.05, 0.94], l: [0.3, 0, 0.94] };
const C2C: P = { ...bent(0.36, 0.46, 0.84, 0.1, WIDE), r: [0.7, 0, 0.5], l: [0.86, 0.02, -0.3] };
const C_HAUL: P = { ...bent(0.52, 0.1, 0.4, -0.2, { rf: [-0.4, 0, 0.42], lf: [0.4, 0, -0.42] }), r: [0.02, -0.3, 0.4], l: [0.4, -0.34, 0.32] };
const C_HIGH: P = { ...bent(0.04, 0, 0, -0.3, { ...SQUARE, rb: 0.4, lb: 0.4 }), r: [-0.2, 0.9, -0.2], l: [0.2, 0.9, -0.2] };
const C_LASH: P = { ...bent(0.52, 0, 0, 0.72, LEFT_DEEP), r: [-0.1, -0.3, 0.92], l: [0.1, -0.3, 0.92] };

// ---------------------------------------------------------------------------------------------------------------------
// The drum: a big slow stroke from the shoulder, the skin throwing the stick straight back up. (It's hung at his waist: his hands
// come down to just over it, and the sticks to the middle of the skin.)

const M_UP_R: P = { ...bent(0.12, -0.12, -0.3, -0.08, SQUARE), r: [-0.32, 0.66, 0.34], rt: [0.1, 0.8, -0.5], l: [0.2, -0.2, 0.6], lt: [-0.4, 0.42, 0.7] };
const M_HIT_R: P = { ...bent(0.3, 0.1, 0.16, 0.24, SQUARE), r: [-0.14, -0.3, 0.56], rt: [0.66, -0.36, 0.5], l: [0.2, -0.16, 0.58], lt: [-0.4, 0.6, 0.6] };
const M_UP: P = { ...bent(0.06, 0, 0, -0.2, { ...WIDE, rb: 0.3, lb: 0.3 }), r: [-0.34, 0.8, 0.2], rt: [0.1, 0.7, -0.6], l: [0.34, 0.8, 0.2], lt: [-0.1, 0.7, -0.6] };
const M_HIT: P = { ...bent(0.4, 0, 0, 0.36, WIDE), r: [-0.14, -0.28, 0.56], rt: [0.66, -0.36, 0.5], l: [0.14, -0.28, 0.56], lt: [-0.66, -0.36, 0.5] };
const M_OFF: P = { ...bent(0.26, 0, 0, 0.1, WIDE), r: [-0.2, -0.16, 0.64], rt: [0.3, 0.6, 0.7], l: [0.2, -0.16, 0.64], lt: [-0.3, 0.6, 0.7] };

// ---------------------------------------------------------------------------------------------------------------------
// The mirror: a shield, and his whole weight behind it.

const R0: P = { ...bent(0.32, 0.25, 0.5, 0.06, LEFT), l: [0.2, -0.28, 0.4], lt: [-0.05, 0.98, 0.1], lk: [0.97, 0.08, 0.05], r: [-0.4, -0.3, 0.4] };
const R1: P = { ...bent(0.42, -0.3, -0.42, 0.34, LEFT_DEEP), l: [0.02, -0.08, 0.96], lt: [-0.05, 0.98, -0.1], lk: [0.97, 0.08, 0.05], r: [-0.6, -0.4, -0.2] };
const R2: P = { ...bent(0.3, 0.3, 0.7, 0.02, WIDE), l: [0.62, -0.1, 0.2], lt: [0, 0.98, 0.1], lk: [0.6, 0, -0.8], r: [-0.3, -0.3, 0.5] };
const R3: P = { ...bent(0.38, -0.3, -0.5, 0.2, LEFT), l: [-0.24, -0.04, 0.9], lt: [-0.05, 0.98, 0.1], lk: [0.9, 0, 0.4], r: [-0.66, -0.3, -0.1] };
const R_HIDE: P = { ...bent(0.5, 0.1, 0.2, 0.2, LEFT_DEEP), l: [0, -0.2, 0.62], lt: [0, 0.98, 0.16], lk: [0.98, 0, 0.05], r: [0.12, -0.3, 0.6] };
const R_HIGH: P = { ...bent(0.06, 0.05, 0.1, -0.2, SQUARE), l: [-0.1, 0.62, 0.62], lt: [0, 0.8, -0.6], lk: [0.98, 0, 0], r: [-0.12, 0.6, 0.6] };
const R_SLAM: P = { ...bent(0.62, 0, 0, 0.7, LEFT_DEEP), l: [-0.04, -0.4, 0.82], lt: [0, 0.6, 0.8], lk: [0.98, 0, 0], r: [-0.06, -0.4, 0.8] };

// ---------------------------------------------------------------------------------------------------------------------
// Strings: nothing in his hands but how he moves them. Up on his toes, wrists leading, the fingers after.

const T0A: P = { ...bent(0.14, -0.2, -0.5, -0.04, BACK), r: [-0.5, 0.5, 0.16], rt: [0.9, 0.3, 0.1], l: [0.2, -0.3, 0.7], lt: [-0.96, 0, 0.1] };
const T0B: P = { ...bent(0.28, 0.2, 0.42, 0.24, LEFT), r: [0.26, -0.34, 0.84], rt: [0.9, -0.4, 0.2], l: [0.5, 0, 0.5], lt: [-0.9, 0.3, 0.1] };
const T1A: P = { ...bent(0.12, 0, 0, -0.14, { ...SQUARE, rb: 0.3, lb: 0.3 }), r: [-0.46, 0.4, 0.66], rt: [0.9, 0.3, 0.2], l: [0.46, 0.4, 0.66], lt: [-0.9, 0.3, 0.2] };
const T1B: P = { ...bent(0.34, 0, 0, 0.14, LEFT), r: [0.2, -0.24, 0.6], rt: [0.9, -0.3, 0.3], l: [-0.2, -0.16, 0.66], lt: [-0.9, -0.3, 0.3] };
const T2A: P = { ...bent(0.36, 0, 0, 0.4, WIDE), r: [-0.3, -0.5, 0.7], rt: [0.96, -0.1, 0.1], l: [0.3, -0.5, 0.7], lt: [-0.96, -0.1, 0.1] };
const T2B: P = { ...bent(-0.02, 0, 0, -0.28, { ...SQUARE, rb: 0.6, lb: 0.6 }), r: [-0.42, 0.82, 0.3], rt: [0.8, 0.6, 0], l: [0.42, 0.82, 0.3], lt: [-0.8, 0.6, 0] };
const T_REST: P = { ...bent(0.12, 0, 0, 0.02, SQUARE), r: [-0.3, -0.3, 0.68], rt: [0.96, 0, 0.1], l: [0.3, -0.26, 0.7], lt: [-0.96, 0, 0.1] };

// ---------------------------------------------------------------------------------------------------------------------
// What a clip has the arms do well enough: the rest of him, put behind it. (Paper thrown, a shell let go, an arrow, a staff.)

const O: P = { rs: 1, ls: 1 };
/** Paper: a hand of it dealt off across him, backhanded; thrown past his ear; and brought right down. */
const O_CROSS: P = { ...bent(0.22, 0.2, 0.4, 0.06, BACK), r: [0.32, 0.06, 0.6], rt: [0.35, 0.9, 0.1], l: [0.4, -0.5, 0.4] };
const O_DEALT: P = { ...bent(0.3, -0.14, -0.26, 0.24, LEFT), r: [-0.24, 0.08, 0.95], rt: [-0.3, 0.5, 0.8], l: [0.5, -0.4, 0.3] };
const O_OPEN: P = { ...bent(0.24, -0.22, -0.46, 0.1, LEFT), r: [-0.72, 0.06, 0.6], rt: [-0.75, 0.5, 0.4], l: [0.44, -0.46, 0.44] };
const O_BACK: P = { ...bent(0.2, -0.26, -0.5, -0.08, BACK), r: [-0.62, 0.38, -0.08], rt: [-0.1, 0.96, -0.24], l: [0.16, -0.04, 0.82] };
const O_THRU: P = { ...bent(0.3, 0.2, 0.34, 0.26, LEFT), r: [-0.06, 0.1, 0.97], rt: [0.1, 0.45, 0.88], l: [0.56, -0.36, -0.1] };
const O_AFTER: P = { ...bent(0.26, 0.22, 0.44, 0.16, LEFT), r: [0.3, -0.16, 0.84], rt: [0.6, 0.3, 0.74], l: [0.56, -0.4, -0.14] };
const O_HIGH: P = { ...bent(0.12, -0.2, -0.4, -0.2, BACK), r: [-0.36, 0.82, 0.02], rt: [-0.1, 0.9, -0.4], l: [0.2, 0.2, 0.84] };
const O_DEEP: P = { ...bent(0.44, 0.22, 0.32, 0.4, LEFT_DEEP), r: [-0.02, -0.06, 0.97], rt: [0.1, 0.2, 0.97], l: [0.58, -0.26, -0.3] };
const O_LOW: P = { ...bent(0.4, 0.22, 0.4, 0.3, LEFT_DEEP), r: [0.2, -0.34, 0.84], rt: [0.5, -0.1, 0.86], l: [0.58, -0.34, -0.2] };
/** Two fingers up before his face, and the paper held off in the other hand till it's all lit. */
const O_SIGN: P = { ...bent(0.36, -0.24, -0.4, 0.02, BACK), r: [-0.72, 0.2, 0.24], rt: [-0.3, 0.94, 0.1], l: [-0.16, 0.06, 0.5], lt: [0, 1, 0.1] };
/** Set for the kick of it; and driven back on his heels by it. */
const K_SET: P = { ...O, ...bent(0.3, -0.12, -0.12, 0.16, LEFT), l: [-0.5, 0.08, 0.6], ls: 0 };
const K_KICK: P = { ...O, ...bent(0.4, -0.2, -0.3, -0.24, { rf: [-0.4, 0, -0.62], lf: [0.32, 0.06, 0.28], lb: -0.25 }), l: [-0.45, 0.16, 0.56], ls: 0 };
const K_EASE: P = { ...O, ...bent(0.24, -0.1, -0.12, 0.06, { rf: [-0.38, 0, -0.5], lf: [0.3, 0, 0.3] }), l: [-0.48, 0.1, 0.58], ls: 0 };
/** The bow: side-on to them, that arm straight out at them and the bow upright in it; the string back to his jaw; and let go, the hand
    going on back past his ear. (A clip had his arms here. It was made for somebody else, and he shot at his own feet.) */
// (`lt`: out of the palm, which is the way the bow's own up is as it's hung there; it stands along his thumb.)
const SIDE: P = { rf: [-0.34, 0, -0.38], lf: [0.26, 0, 0.42] };
const B: P = { ...bent(0.22, -0.5, -0.56, 0, SIDE), look: 1, l: [0.02, 0.06, 0.97], lt: [-1, 0, 0], lk: [0, 0, -1] };
const B_NOCK: P = { ...B, ...hold([0.22, 0.02, 0.74], [0, 1, 0]) };
const B_DRAW: P = { ...B, tip: 0.04, ...hold([-0.07, 0.08, 0.37], [0, 1, 0]) };
const B_LOOSE: P = { ...B, lean: -0.05, ...hold([-0.34, 0.2, 0.02], [-0.2, 0.9, -0.3]) };
const B_LOWERS: P = { ...B, twist: -0.4, look: 0.8, l: [0.1, -0.16, 0.9], ...hold([-0.38, -0.3, 0.26], [0, 0.9, 0.4]) };

// ---------------------------------------------------------------------------------------------------------------------
// The grimoire: open over his left hand the whole time (scene.ts has it there), and the right goes to the page for what it
// throws. There was only the one arm in it, and the rest of him stood and read.

/** (Under the book, and it's out of the way of the other arm.) */
const Q_L: Three = [0.46, -0.5, 0.6];
const Q_TURNS: P = { ...bent(0.2, 0.2, 0.34, 0.1, BACK), l: [0.3, -0.42, 0.66], r: [0.3, -0.12, 0.66], rt: [0.3, 0.9, 0.3], nod: 0.12 };
const Q_FLICK: P = { ...bent(0.28, -0.14, -0.26, 0.24, LEFT), l: Q_L, r: [-0.26, 0.1, 0.95], rt: [-0.2, 0.96, 0.2], rp: 0.5 };
const Q_AFTER: P = { ...bent(0.22, -0.2, -0.4, 0.08, LEFT), l: Q_L, r: [-0.62, 0.02, 0.68], rt: [-0.3, 0.94, 0.1], rp: 0.35 };
/** Three of them, dealt right across. */
const Q_DEALT: P = { ...bent(0.36, -0.24, -0.5, 0.3, LEFT_DEEP), l: [0.5, -0.44, 0.56], r: [-0.66, 0.14, 0.72], rt: [-0.4, 0.9, 0], rp: 0.6 };
const Q_WIDE: P = { ...bent(0.32, -0.3, -0.66, 0.14, LEFT_DEEP), l: [0.54, -0.4, 0.5], r: [-0.92, 0.16, 0.28], rt: [-0.3, 0.9, -0.3], rp: 0.5 };
/** Stooped over it; and the whole book flung open, and all that's in it out. */
const Q_STOOP: P = { ...bent(0.42, 0.06, 0.14, 0.4, { ...SQUARE, rb: 0.3, lb: 0.3 }), l: [0.26, -0.5, 0.62], r: [0.12, -0.36, 0.68], rt: [0.5, 0.8, 0.3] };
const Q_BURST: P = { ...bent(0.02, 0, 0, -0.2, { ...SQUARE, rb: 0.5, lb: 0.5 }), l: [0.62, 0.02, 0.6], r: [-0.76, 0.56, 0.24], rt: [-0.3, 0.9, 0.1], rp: 0.6 };
const Q_SETTLE: P = { ...bent(0.14, -0.06, -0.1, -0.08, SQUARE), l: [0.56, -0.2, 0.62], r: [-0.74, 0.3, 0.42], rt: [-0.3, 0.9, 0.1], rp: 0.5 };
/** His hand held over the page while it fills; and driven out at them from behind it, and kept there while they fly. */
const Q_GATHER: P = { ...bent(0.38, -0.3, -0.5, 0.02, BACK), l: [0.3, -0.24, 0.72], r: [-0.44, 0.2, 0.3], rt: [0.3, 0.94, 0.1], rp: 0.4, nod: 0.08 };
const Q_LOOSE: P = { ...bent(0.44, 0.24, 0.42, 0.36, LEFT_DEEP), l: [0.52, -0.42, 0.5], r: [0, 0.08, 0.97], rt: [0.1, 0.98, 0], rp: 1 };
const Q_POURS: P = { ...bent(0.4, 0.16, 0.26, 0.2, LEFT_DEEP), l: [0.5, -0.44, 0.54], r: [-0.14, 0.14, 0.92], rt: [0.05, 0.99, 0], rp: 1 };
/** Off the ground: an arm up for them, and brought down. */
const Q_ALOFT: P = { ...bent(0, -0.1, -0.24, -0.2, {}), rf: [-0.28, -0.6, -0.34], lf: [0.26, -0.44, 0.18], hang: 1, l: [0.46, -0.3, 0.64], r: [-0.34, 0.88, 0.12], rt: [0.1, 0.5, -0.8], rp: 0.4 };
const Q_RAINS: P = { ...bent(0.1, 0.12, 0.26, 0.4, {}), rf: [-0.28, -0.72, -0.42], lf: [0.26, -0.5, 0], hang: 1, l: [0.56, -0.34, 0.5], r: [-0.06, -0.3, 0.9], rt: [0.1, 0.5, 0.8], rp: 0.9 };
/** Clapped shut on them. */
const Q_OPENS: P = { ...bent(0.36, 0, 0, 0.08, LEFT), l: [0.84, 0.06, 0.44], r: [-0.84, 0.06, 0.44], rt: [-0.2, 0.98, 0], lt: [0.2, 0.98, 0] };
const Q_CLAPS: P = { ...bent(0.44, 0, 0, 0.36, LEFT_DEEP), l: [-0.24, -0.02, 0.9], r: [0.24, -0.02, 0.9], rt: [0, 0.96, 0.28], lt: [0, 0.96, 0.28] };

/** The same blow, struck at the end of a dash: low out of it, and up. */
const past = (p: P, drop = 0.44): P => ({ ...p, drop, lean: (p.lean ?? 0) + 0.12 });

const over = (hit: number, line: Cut['line'], off: number): Cut => ({ line, hit, off, over: true });

export const SWINGS: Record<Swing, Cut> = {
  hammer0: { line: [[0, H_UP], [0.06, H_UP], [0.17, H_TOP], [0.225, H_TOP], [0.265, H_OVER], [0.3, H_DOWN], [0.35, H_DEEP], [0.43, H_JUMPS], [0.54, H_LIES], [0.7, H_LIES]], hit: 0.3, off: 0.66, ease: 0.34 },
  hammer1: { line: [[0, H_LIES], [0.02, H_LIES], [0.11, H_DRAG], [0.14, H_DRAG], [0.185, H_HAUL], [0.22, H_SWEEP], [0.27, H_CARRY], [0.36, H_ROUND], [0.52, H_HELD], [0.72, H_HELD]], hit: 0.22, off: 0.64, ease: 0.34 },
  hammer2: { line: [[0, H_HELD], [0.04, H_HELD], [0.13, H_CROUCH], [0.25, H_LEAP], [0.34, H_HANG], [0.385, H_FALLS], [0.42, H_SMASH], [0.52, H_SHAKES], [0.64, H_SMASH], [1, H_SMASH]], made: [[0, H_HELD], [0.03, H_HELD], [0.12, H_CROUCH], [0.23, H_LEAP], [0.29, H_HANG], [0.365, H_FALLS], [0.42, H_SMASH], [0.52, H_SHAKES], [0.64, H_SMASH], [1, H_SMASH]], hit: 0.42, off: 0.92, ease: 0.4 },
  'charge.hammer': { line: [[0, H_UP], [0.14, H_UP], [0.4, H_TOP]], hit: 0.4 },
  'heavy.hammer': { line: [[0, H_TOP], [0.08, H_TOP], [0.125, H_OVER], [0.16, H_SMASH], [0.27, H_SHAKES], [0.4, H_SMASH], [0.9, H_SMASH]], hit: 0.16, off: 0.72, ease: 0.4 },
  'air.hammer': { line: [[0, H_UP], [0.09, H_HANG], [0.11, H_HANG], [0.155, H_FALLS], [0.2, H_SMASH], [0.32, H_SHAKES], [0.44, H_SMASH], [0.9, H_SMASH]], hit: 0.2, off: 0.74, ease: 0.4 },
  'dash.hammer': { line: [[0, past(H_DRAG)], [0.04, past(H_DRAG)], [0.1, past(H_HAUL)], [0.14, past(H_SWEEP)], [0.19, H_CARRY], [0.28, H_ROUND], [0.44, H_HELD], [0.7, H_HELD]], hit: 0.14, off: 0.56, ease: 0.34 },

  axe0: { line: keen([[0, A_BACK], [0.14, A_BACK], [0.2, A_PULL], [0.24, A_BITE], [0.29, A_THRU], [0.38, A_PAST], [0.62, A_PAST]]), hit: 0.24, off: 0.56, ease: 0.32 },
  axe1: { line: keen([[0, A_PAST], [0.04, A_PAST], [0.17, A_HIGH], [0.2, A_HIGH], [0.245, A_FALL], [0.28, A_CHOP], [0.34, A_STUCK], [0.46, A_STUCK], [0.6, A_WRENCH], [0.8, A_WRENCH]]), hit: 0.28, off: 0.62, ease: 0.32 },
  axe2: { line: keen([[0, A_WRENCH], [0.12, A_WIND], [0.2, A_WIND], [0.3, A_WHEEL], [0.44, A_WHEEL], [0.52, A_FLUNG], [0.62, A_DONE], [0.9, A_DONE]]), hit: 0.42, off: 0.8, ease: 0.36, round: [0.16, 0.54, -1] },
  'charge.axe': { line: keen([[0, A_BACK], [0.12, A_BACK], [0.4, A_HIGH]]), hit: 0.4 },
  'heavy.axe': { line: keen([[0, A_HIGH], [0.08, A_HIGH], [0.125, A_FALL], [0.16, A_SMASH], [0.4, A_SMASH], [0.56, A_WRENCH], [0.9, A_WRENCH]]), hit: 0.16, off: 0.66, ease: 0.36 },
  'air.axe': { line: keen([[0, A_BACK], [0.09, { ...A_HIGH, ...feet(H_HANG) }], [0.11, { ...A_HIGH, ...feet(H_HANG) }], [0.155, { ...A_FALL, ...feet(H_FALLS) }], [0.2, A_SMASH], [0.44, A_SMASH], [0.8, A_SMASH]]), hit: 0.2, off: 0.66, ease: 0.36 },
  'dash.axe': { line: keen([[0, past(A_BACK)], [0.04, past(A_BACK)], [0.09, past(A_PULL)], [0.13, past(A_BITE)], [0.18, A_THRU], [0.27, A_PAST], [0.6, A_PAST]]), hit: 0.13, off: 0.48, ease: 0.32 },

  scythe0: { line: keen([[0, S_OPEN], [0.07, S_OPEN], [0.12, S_PULL], [0.16, S_REAP], [0.21, S_THRU], [0.31, S_SHUT], [0.52, S_SHUT]]), hit: 0.16, off: 0.46, ease: 0.28 },
  scythe1: { line: keen([[0, S_SHUT], [0.07, S_SHUT], [0.12, S_BACK1], [0.16, S_BACK2], [0.21, S_BACK3], [0.31, S_OPEN], [0.52, S_OPEN]]), hit: 0.16, off: 0.46, ease: 0.28 },
  scythe2: { line: keen([[0, S_OPEN], [0.08, S_OPEN], [0.16, S_WHEEL], [0.36, S_WHEEL], [0.42, S_REAP], [0.48, S_THRU], [0.6, S_SHUT], [0.8, S_SHUT]]), hit: 0.24, off: 0.72, ease: 0.3, round: [0.06, 0.44] },
  'charge.scythe': { line: keen([[0, S_BACK2], [0.14, S_BACK3], [0.34, S_OPEN]]), hit: 0.34 },
  'heavy.scythe': { line: keen([[0, S_OPEN], [0.05, S_OPEN], [0.13, S_WHEEL], [0.32, S_WHEEL], [0.38, S_REAP], [0.44, S_THRU], [0.56, S_SHUT], [0.8, S_SHUT]]), hit: 0.2, off: 0.66, ease: 0.3, round: [0.03, 0.4] },
  'air.scythe': { line: keen([[0, S_OPEN], [0.1, { ...S_HOOK0, ...feet(H_HANG) }], [0.14, { ...S_HOOK0, ...feet(H_HANG) }], [0.2, S_HOOK1], [0.3, S_HOOK2], [0.7, S_HOOK2]]), hit: 0.2, off: 0.6, ease: 0.3 },
  'dash.scythe': { line: keen([[0, past(S_OPEN)], [0.03, past(S_OPEN)], [0.07, past(S_PULL)], [0.1, past(S_REAP)], [0.15, S_THRU], [0.25, S_SHUT], [0.5, S_SHUT]]), hit: 0.1, off: 0.42, ease: 0.28 },

  flail0: { line: [[0, F0], [0.08, F0], [0.17, F1], [0.23, F2], [0.33, F3], [0.56, F3]], hit: 0.23, off: 0.5, ease: 0.3 },
  flail1: { line: [[0, F3], [0.08, F3], [0.17, F4], [0.23, F5], [0.33, F6], [0.56, F6]], hit: 0.23, off: 0.5, ease: 0.3 },
  flail2: { line: [[0, F6], [0.05, F6], [0.17, F_UP], [0.23, F_UP], [0.3, F_OVER], [0.36, F_SLAM], [0.54, F_SLAM], [0.66, F_HAUL0], [0.8, F_HAUL1], [1, F_HAUL1]], hit: 0.36, off: 0.94, ease: 0.34 },
  'charge.flail': { line: [[0, F0], [0.24, F_WHIRL]], hit: 0.24 },
  'heavy.flail': { line: [[0, F_WHIRL], [0.05, F0], [0.12, F1], [0.2, F_OVER], [0.28, F_HAUL0], [0.44, F_HAUL0], [0.62, F_HAUL1], [0.86, F_HAUL1], [1.1, F_HAUL1]], hit: 0.2, off: 0.98, ease: 0.34 },
  'air.flail': { line: [[0, F0], [0.1, { ...F_UP, ...feet(H_HANG) }], [0.14, { ...F_UP, ...feet(H_HANG) }], [0.2, F_SLAM], [0.4, F_SLAM], [0.56, F_HAUL0], [0.72, F_HAUL1], [0.9, F_HAUL1]], hit: 0.2, off: 0.8, ease: 0.34 },
  'dash.flail': { line: [[0, past(F0)], [0.03, past(F0)], [0.09, past(F1)], [0.13, past(F2)], [0.22, F3], [0.5, F3]], hit: 0.13, off: 0.44, ease: 0.3 },

  spear0: { line: [[0, L_SET], [0.05, L_SET], [0.12, L_OUT], [0.2, L_OUT], [0.32, L_BACK], [0.45, L_BACK]], made: [[0, L_SET], [0.05, L_SET], [0.12, L_OUT], [0.2, L_OUT], [0.26, L_IN], [0.32, L_BACK], [0.45, L_BACK]], hit: 0.12, off: 0.36, thrust: [0.05, 0.13, 0.2, 0.34] },
  spear1: { line: [[0, L_SET2], [0.05, L_SET2], [0.12, L_OUT2], [0.2, L_OUT2], [0.32, L_BACK], [0.45, L_BACK]], made: [[0, L_SET2], [0.05, L_SET2], [0.12, L_OUT2], [0.2, L_OUT2], [0.26, L_IN], [0.32, L_BACK], [0.45, L_BACK]], hit: 0.12, off: 0.36, thrust: [0.05, 0.13, 0.2, 0.34] },
  spear2: { line: keen([[0, L_WIND], [0.09, L_WIND], [0.15, L_ARC1], [0.2, L_ARC2], [0.29, L_ARC3], [0.6, L_ARC3]]), made: keen([[0, L_WIND], [0.09, L_WIND], [0.15, L_ARC1], [0.2, L_ARC2], [0.29, L_ARC4], [0.6, L_ARC4]]), hit: 0.2, off: 0.48, ease: 0.26 },
  'charge.spear': { line: [[0, L_BACK], [0.32, past(L_SET, 0.44)]], hit: 0.32 },
  'heavy.spear': { line: [[0, past(L_SET, 0.44)], [0.03, past(L_SET, 0.44)], [0.1, past(L_OUT, 0.54)], [0.3, past(L_OUT, 0.54)], [0.48, L_BACK], [0.7, L_BACK]], made: [[0, past(L_SET, 0.44)], [0.03, past(L_SET, 0.44)], [0.1, past(L_OUT, 0.54)], [0.3, past(L_OUT, 0.54)], [0.39, L_IN], [0.48, L_BACK], [0.7, L_BACK]], hit: 0.1, off: 0.54, ease: 0.28, thrust: [0.03, 0.11, 0.3, 0.5] },
  'air.spear': { line: [[0, L_RAISED], [0.13, L_RAISED], [0.2, L_PINNED], [0.42, L_PINNED], [0.7, L_PINNED]], hit: 0.2, off: 0.54, ease: 0.3 },
  'dash.spear': { line: [[0, past(L_SET, 0.4)], [0.03, past(L_SET, 0.4)], [0.1, past(L_OUT, 0.5)], [0.26, past(L_OUT, 0.5)], [0.4, L_BACK], [0.5, L_BACK]], made: [[0, past(L_SET, 0.4)], [0.03, past(L_SET, 0.4)], [0.1, past(L_OUT, 0.5)], [0.26, past(L_OUT, 0.5)], [0.33, L_IN], [0.4, L_BACK], [0.5, L_BACK]], hit: 0.1, off: 0.4, ease: 0.24, thrust: [0.02, 0.1, 0.24, 0.4] },

  daggers0: { line: [[0, D_OPEN], [0.03, D_OPEN], [0.07, D_CROSS], [0.12, D_APART], [0.3, D_APART]], hit: 0.07, off: 0.22, ease: 0.16 },
  daggers1: { line: [[0, D_COCK], [0.02, D_COCK], [0.07, D_FANGS], [0.13, D_FANGS], [0.22, D_COCK], [0.3, D_COCK]], hit: 0.07, off: 0.22, ease: 0.16 },
  daggers2: { line: [[0, D_HIGH], [0.06, D_HIGH], [0.12, D_DOWN], [0.26, D_DOWN], [0.4, D_CROUCH], [0.5, D_CROUCH]], hit: 0.12, off: 0.4, ease: 0.2 },
  'charge.daggers': { line: [[0, D_OPEN], [0.24, D_COILED]], hit: 0.24 },
  'heavy.daggers': { line: [[0, D_COILED], [0.05, D_R1], [0.115, D_L1], [0.18, D_R2], [0.245, D_L2], [0.31, D_R1], [0.375, D_L1], [0.44, D_R2], [0.5, D_L2], [0.56, D_OPEN], [0.65, D_HIGH], [0.72, D_DOWN], [0.84, D_DOWN], [0.96, D_CROUCH]], hit: 0.05, off: 0.84, ease: 0.2 },
  'air.daggers': { line: [[0, D_OPEN], [0.1, D_HIGH], [0.14, D_HIGH], [0.2, past(D_DOWN, 0.64)], [0.42, past(D_DOWN, 0.64)], [0.56, D_CROUCH], [0.7, D_CROUCH]], hit: 0.2, off: 0.56 },
  'dash.daggers': { line: [[0, D_COILED], [0.04, D_COILED], [0.1, past(D_APART, 0.48)], [0.17, D_ENDS], [0.4, D_ENDS]], hit: 0.1, off: 0.34 },

  fans0: { line: [[0, N0], [0.04, N0], [0.1, N1], [0.2, N2], [0.36, N2]], hit: 0.1, off: 0.32, ease: 0.24 },
  fans1: { line: [[0, N2], [0.04, N2], [0.1, N3], [0.2, N4], [0.36, N4]], hit: 0.1, off: 0.32, ease: 0.24 },
  fans2: { line: [[0, N_LOW], [0.05, N_LOW], [0.15, N_WIDE], [0.34, N_WIDE], [0.46, N_RISE], [0.62, N_RISE]], hit: 0.15, off: 0.54, ease: 0.28, round: [0.04, 0.42] },
  'charge.fans': { line: [[0, N1], [0.3, past(N0, 0.4)]], hit: 0.3 },
  'heavy.fans': { line: [[0, past(N0, 0.4)], [0.06, past(N0, 0.4)], [0.14, past(N1, 0.4)], [0.26, N2], [0.36, N_WIDE], [0.56, N_WIDE]], hit: 0.14, off: 0.46, ease: 0.28 },
  'air.fans': { line: [[0, N_ALOFT], [0.08, N_ALOFT], [0.16, N_DOWN], [0.34, N_DOWN], [0.5, N_DOWN]], hit: 0.16, off: 0.42, ease: 0.28 },
  'dash.fans': { line: [[0, N_LOW], [0.02, N_LOW], [0.08, past(N_WIDE, 0.36)], [0.24, past(N_WIDE, 0.36)], [0.34, N2], [0.46, N2]], hit: 0.08, off: 0.38, ease: 0.24, round: [0.01, 0.3] },

  gauntlets0: { line: [[0, G0A], [0.03, G0A], [0.08, G0B], [0.13, G0B], [0.24, { ...G0B, ...G_UP, twist: 0.4 }], [0.3, { ...G0B, ...G_UP, twist: 0.4 }]], made: [[0, G0A], [0.03, G0A], [0.08, G0M], [0.12, G0M], [0.24, back(G0M, 0.34)], [0.3, back(G0M, 0.34)]], hit: 0.08, off: 0.24, ease: 0.18 },
  gauntlets1: { line: [[0, G0B], [0.025, { ...G0B, ...G_UP }], [0.08, G1B], [0.13, G1B], [0.24, { ...G1B, ...G_UP, twist: -0.4 }], [0.3, { ...G1B, ...G_UP, twist: -0.4 }]], made: [[0, back(G0M, 0.5)], [0.025, back(G0M, 0.5)], [0.08, G1M], [0.13, G1M], [0.24, back(G1M, -0.3)], [0.3, back(G1M, -0.3)]], hit: 0.08, off: 0.24, ease: 0.18 },
  gauntlets2: { line: [[0, G2A], [0.045, G2A], [0.1, G2B], [0.16, G2C], [0.3, G2C]], made: [[0, G2W], [0.04, G2W], [0.1, G2M], [0.16, G2M], [0.3, G2D], [0.38, G2D]], hit: 0.1, off: 0.26, ease: 0.2 },
  gauntlets3: { line: [[0, G2C], [0.07, G3A], [0.14, G3B], [0.24, G3B], [0.36, G3C], [0.5, G3C]], hit: 0.14, off: 0.42, ease: 0.22 },
  'charge.gauntlets': { line: [[0, G0A], [0.32, G_WIND]], hit: 0.32 },
  'heavy.gauntlets': { line: [[0, G_WIND], [0.05, G_WIND], [0.12, G_DRIVE], [0.34, G_DRIVE], [0.5, { ...G_DRIVE, ...G_UP, twist: 0.5, drop: 0.36 }], [0.6, { ...G_DRIVE, ...G_UP, twist: 0.5, drop: 0.36 }]], made: [[0, G_WIND], [0.05, G_WIND], [0.12, G_DROVE], [0.26, G_DROVE], [0.46, { ...G_DROVE, ...G_UP, twist: 0.4, drop: 0.36 }], [0.6, { ...G_DROVE, ...G_UP, twist: 0.4, drop: 0.36 }]], hit: 0.12, off: 0.48, ease: 0.24 },
  'air.gauntlets': { line: [[0, G_OVER], [0.14, G_OVER], [0.2, G_POUND], [0.4, G_POUND], [0.7, G_POUND]], hit: 0.2, off: 0.54, ease: 0.3 },
  'dash.gauntlets': { line: [[0, G_WIND], [0.03, G_WIND], [0.12, G_BARGE], [0.28, G_BARGE], [0.4, { ...G_BARGE, ...G_UP }]], hit: 0.12, off: 0.32, ease: 0.22 },

  chains0: { line: [[0, C0A], [0.05, C0A], [0.115, C0B], [0.14, C0B], [0.22, C0C], [0.4, C0C]], hit: 0.14, off: 0.34, ease: 0.22 },
  chains1: { line: [[0, C1A], [0.05, C1A], [0.115, C1B], [0.14, C1B], [0.22, C1C], [0.4, C1C]], hit: 0.14, off: 0.34, ease: 0.22 },
  chains2: { line: [[0, C2A], [0.08, C2A], [0.2, C2B], [0.3, C2C], [0.38, C2C], [0.5, C_HAUL], [0.7, C_HAUL]], hit: 0.2, off: 0.58, ease: 0.26 },
  'charge.chains': { line: [[0, C0A], [0.3, C_HIGH]], hit: 0.3 },
  'heavy.chains': { line: [[0, C_HIGH], [0.1, C_HIGH], [0.2, C_LASH], [0.34, C_LASH], [0.44, C_HAUL], [0.56, C_HAUL], [0.8, C_HAUL]], hit: 0.2, off: 0.68, ease: 0.28 },
  'air.chains': { line: [[0, { ...C_HIGH, ...feet(H_HANG) }], [0.14, { ...C_HIGH, ...feet(H_HANG) }], [0.2, C_LASH], [0.5, C_LASH], [0.7, C_LASH]], hit: 0.2, off: 0.54, ease: 0.28 },
  'dash.chains': { line: [[0, past(C2A)], [0.03, past(C2A)], [0.12, past(C2B)], [0.24, C2C], [0.45, C2C]], hit: 0.12, off: 0.36, ease: 0.24, round: [0.02, 0.26] },

  drum0: { line: [[0, M_UP_R], [0.06, M_UP_R], [0.12, M_HIT_R], [0.2, M_OFF], [0.38, M_OFF]], hit: 0.12, off: 0.32 },
  drum1: { line: [[0, M_OFF], [0.06, M_UP], [0.12, M_HIT], [0.2, M_OFF], [0.38, M_OFF]], hit: 0.12, off: 0.32 },
  drum2: { line: [[0, M_OFF], [0.12, { ...M_UP, drop: -0.14, rf: [-0.4, 0.2, -0.1], lf: [0.4, 0.2, 0.1] }], [0.2, { ...M_UP, drop: -0.14, rf: [-0.4, 0.2, -0.1], lf: [0.4, 0.2, 0.1] }], [0.26, past(M_HIT, 0.5)], [0.36, M_OFF], [0.6, M_OFF]], hit: 0.26, off: 0.5, ease: 0.26 },
  'charge.drum': { line: [[0, M_OFF], [0.3, M_UP]], hit: 0.3 },
  'heavy.drum': { line: [[0, M_UP], [0.06, M_UP], [0.12, past(M_HIT, 0.54)], [0.24, M_OFF], [0.6, M_OFF]], hit: 0.12, off: 0.46, ease: 0.28 },
  'air.drum': { line: [[0, { ...M_UP, ...feet(H_HANG) }], [0.14, { ...M_UP, ...feet(H_HANG) }], [0.2, past(M_HIT, 0.58)], [0.34, past(M_OFF, 0.4)], [0.6, past(M_OFF, 0.4)]], hit: 0.2, off: 0.48, ease: 0.28 },
  'dash.drum': { line: [[0, past(M_UP, 0.3)], [0.04, past(M_UP, 0.3)], [0.1, past(M_HIT, 0.44)], [0.2, M_OFF], [0.4, M_OFF]], hit: 0.1, off: 0.32 },

  mirror0: { line: [[0, R0], [0.05, R0], [0.12, R1], [0.22, R1], [0.36, R0]], hit: 0.12, off: 0.3, ease: 0.22 },
  mirror1: { line: [[0, R2], [0.05, R2], [0.12, R3], [0.22, R3], [0.36, R0]], hit: 0.12, off: 0.3, ease: 0.22 },
  mirror2: { line: [[0, R_HIDE], [0.08, R_HIDE], [0.16, { ...R1, drop: 0.36 }], [0.5, { ...R1, drop: 0.36 }], [0.7, R0]], hit: 0.16, off: 0.6, ease: 0.26 },
  'charge.mirror': { line: [[0, R0], [0.2, R_HIDE]], hit: 0.2 },
  'heavy.mirror': { line: [[0, R_HIDE], [0.02, R_HIDE], [0.08, R1], [0.5, R1], [0.62, past(R1, 0.5)], [0.75, R0], [0.9, R0]], hit: 0.08, off: 0.76, ease: 0.26 },
  'air.mirror': { line: [[0, { ...R_HIGH, ...feet(H_HANG) }], [0.13, { ...R_HIGH, ...feet(H_HANG) }], [0.2, R_SLAM], [0.4, R_SLAM], [0.6, R_SLAM]], hit: 0.2, off: 0.48, ease: 0.28 },
  'dash.mirror': { line: [[0, past(R0)], [0.03, past(R0)], [0.1, past(R1, 0.5)], [0.24, past(R1, 0.5)], [0.4, R0]], hit: 0.1, off: 0.32, ease: 0.24 },

  strings0: { line: [[0, T0A], [0.05, T0A], [0.13, T0B], [0.24, T0B], [0.36, T_REST]], hit: 0.13, off: 0.34, ease: 0.24 },
  strings1: { line: [[0, T1A], [0.06, T1A], [0.14, T1B], [0.26, T1B], [0.4, T_REST]], hit: 0.14, off: 0.36, ease: 0.24 },
  strings2: { line: [[0, T2A], [0.08, T2A], [0.16, T2B], [0.4, T2B], [0.5, T1B], [0.62, T1B]], hit: 0.16, off: 0.56, ease: 0.26 },
  'charge.strings': { line: [[0, T_REST], [0.35, T1A]], hit: 0.35 },
  'heavy.strings': { line: [[0, T1A], [0.08, T1A], [0.2, T1B], [0.34, past(T1B, 0.44)], [0.6, past(T1B, 0.44)]], hit: 0.2, off: 0.5, ease: 0.28 },
  'air.strings': { line: [[0, { ...T2B, ...feet(H_HANG) }], [0.06, { ...T2B, ...feet(H_HANG) }], [0.14, { ...T2A, rf: [-0.3, -0.72, -0.4], lf: [0.28, -0.5, -0.05], hang: 1 }], [0.5, { ...T2A, rf: [-0.3, -0.72, -0.4], lf: [0.28, -0.5, -0.05], hang: 1 }]], hit: 0.14, off: 0.42, ease: 0.28 },
  'dash.strings': { line: [[0, past(T1A, 0.36)], [0.03, past(T1A, 0.36)], [0.12, past(T1B, 0.44)], [0.26, past(T1B, 0.44)], [0.4, T_REST]], hit: 0.12, off: 0.34, ease: 0.24, round: [0.02, 0.28] },

  talismans0: { line: [[0, O_CROSS], [0.05, O_CROSS], [0.12, O_DEALT], [0.21, O_OPEN], [0.4, O_OPEN]], hit: 0.12, off: 0.32 },
  talismans1: { line: [[0, O_BACK], [0.05, O_BACK], [0.12, O_THRU], [0.21, O_AFTER], [0.4, O_AFTER]], hit: 0.12, off: 0.32 },
  talismans2: { line: [[0, O_HIGH], [0.045, O_HIGH], [0.12, O_DEEP], [0.24, O_LOW], [0.5, O_LOW]], hit: 0.12, off: 0.42, ease: 0.24 },
  'charge.talismans': { line: [[0, O_BACK], [0.3, O_SIGN]], hit: 0.3 },
  'heavy.talismans': { line: [[0, O_SIGN], [0.04, O_SIGN], [0.12, O_DEEP], [0.24, O_LOW], [0.5, O_LOW]], hit: 0.12, off: 0.4, ease: 0.24 },
  'air.talismans': { line: [[0, { ...O_HIGH, hang: 1, ...feet(L_RAISED) }], [0.05, { ...O_HIGH, hang: 1, ...feet(L_RAISED) }], [0.12, { ...O_DEEP, ...feet(N_DOWN) }], [0.4, { ...O_LOW, ...feet(N_DOWN) }]], hit: 0.12, off: 0.32 },
  'dash.talismans': { line: [[0, past(O_CROSS, 0.36)], [0.03, past(O_CROSS, 0.36)], [0.1, past(O_DEALT, 0.44)], [0.19, past(O_OPEN, 0.4)], [0.4, O_OPEN]], hit: 0.1, off: 0.32 },

  cannon0: over(0.14, [[0, K_SET], [0.13, K_SET], [0.19, K_KICK], [0.42, K_EASE], [0.6, K_EASE]], 0.5),
  cannon1: over(0.14, [[0, K_SET], [0.13, K_SET], [0.19, K_KICK], [0.42, K_EASE], [0.6, K_EASE]], 0.5),
  cannon2: over(0.32, [[0, K_SET], [0.16, past(K_SET, 0.44)], [0.31, past(K_SET, 0.44)], [0.38, past(K_KICK, 0.5)], [0.68, K_EASE], [0.9, K_EASE]], 0.74),
  'charge.cannon': { line: [[0, K_SET], [0.3, past(K_SET, 0.46)]], hit: 0.3, over: true },
  'heavy.cannon': over(0.02, [[0, past(K_SET, 0.46)], [0.08, past(K_KICK, 0.52)], [0.7, past(K_KICK, 0.52)], [0.9, K_EASE], [1.1, K_EASE]], 0.94),
  'air.cannon': over(0.02, [[0, { ...K_SET, hang: 1, ...feet(L_RAISED) }], [0.08, { ...K_KICK, hang: 1, rf: [-0.3, -0.72, 0.1], lf: [0.28, -0.6, 0.4] }], [0.4, { ...K_KICK, hang: 1, rf: [-0.3, -0.72, 0.1], lf: [0.28, -0.6, 0.4] }]], 0.3),
  'dash.cannon': over(0.02, [[0, past(K_SET, 0.4)], [0.09, past(K_KICK, 0.5)], [0.26, past(K_KICK, 0.5)], [0.45, K_EASE]], 0.36),

  bow0: { line: [[0, B_NOCK], [0.03, B_NOCK], [0.12, B_DRAW], [0.14, B_DRAW], [0.2, B_LOOSE], [0.32, B_LOOSE], [0.45, B_LOWERS]], hit: 0.14, off: 0.36 },
  bow1: { line: [[0, B_NOCK], [0.03, B_NOCK], [0.12, B_DRAW], [0.14, B_DRAW], [0.2, B_LOOSE], [0.32, B_LOOSE], [0.45, B_LOWERS]], hit: 0.14, off: 0.36 },
  bow2: { line: [[0, B_NOCK], [0.04, B_NOCK], [0.16, past(B_DRAW, 0.4)], [0.18, past(B_DRAW, 0.4)], [0.25, past(B_LOOSE, 0.38)], [0.4, past(B_LOOSE, 0.38)], [0.55, B_LOWERS]], hit: 0.18, off: 0.46, ease: 0.24 },
  'charge.bow': { line: [[0, B_NOCK], [0.06, B_NOCK], [0.4, { ...B_DRAW, drop: 0.38, lean: -0.06 }]], hit: 0.4 },
  'heavy.bow': { line: [[0, { ...B_DRAW, drop: 0.38, lean: -0.06 }], [0.02, { ...B_DRAW, drop: 0.38, lean: -0.06 }], [0.08, { ...B_LOOSE, drop: 0.34, lean: -0.16 }], [0.34, { ...B_LOOSE, drop: 0.3, lean: -0.1 }], [0.6, B_LOWERS]], hit: 0.02, off: 0.46, ease: 0.26 },
  'air.bow': { line: [[0, { ...B_NOCK, ...feet(L_RAISED) }], [0.03, { ...B_NOCK, ...feet(L_RAISED) }], [0.12, { ...B_DRAW, ...feet(L_RAISED) }], [0.14, { ...B_DRAW, ...feet(L_RAISED) }], [0.2, { ...B_LOOSE, ...feet(L_RAISED) }], [0.5, { ...B_LOOSE, ...feet(L_RAISED) }]], hit: 0.14, off: 0.4 },
  'dash.bow': { line: [[0, { ...B_DRAW, drop: 0.48, rb: 0.8 }], [0.02, { ...B_DRAW, drop: 0.48, rb: 0.8 }], [0.08, { ...B_LOOSE, drop: 0.46, rb: 0.8 }], [0.24, { ...B_LOOSE, drop: 0.44, rb: 0.8 }], [0.4, B_LOWERS]], hit: 0.02, off: 0.32 },

  // (A page goes the moment it's asked for, as what a staff fires does: see casts.ts. The rest are when arms2.ts has them.)
  page: { line: [[0, Q_TURNS], [0.075, Q_FLICK], [0.17, Q_AFTER], [0.4, Q_AFTER]], hit: 0.07, off: 0.26, ease: 0.24 },
  fan: { line: [[0, Q_TURNS], [0.08, Q_DEALT], [0.18, Q_WIDE], [0.44, Q_WIDE]], hit: 0.08, off: 0.32, ease: 0.26 },
  storm: { line: [[0, Q_STOOP], [0.03, Q_STOOP], [0.12, Q_BURST], [0.3, Q_SETTLE], [0.6, Q_SETTLE]], hit: 0.12, off: 0.46, ease: 0.3 },
  'charge.grimoire': { line: [[0, Q_TURNS], [0.3, Q_GATHER]], hit: 0.3 },
  'heavy.grimoire': { line: [[0, Q_GATHER], [0.03, Q_GATHER], [0.12, Q_LOOSE], [0.3, Q_POURS], [0.76, Q_POURS], [0.9, Q_POURS]], hit: 0.12, off: 0.74, ease: 0.3 },
  'air.grimoire': { line: [[0, Q_ALOFT], [0.08, Q_ALOFT], [0.18, Q_RAINS], [0.5, Q_RAINS], [0.6, Q_RAINS]], hit: 0.18, off: 0.46, ease: 0.28 },
  'dash.grimoire': { line: [[0, Q_OPENS], [0.05, Q_OPENS], [0.14, Q_CLAPS], [0.3, Q_CLAPS], [0.44, Q_CLAPS]], hit: 0.14, off: 0.32, ease: 0.24 },

  'dash.staff': { line: [[0, past(S_OPEN)], [0.02, past(S_OPEN)], [0.06, past(S_PULL)], [0.14, past(S_WHEEL)], [0.24, S_REAP], [0.32, S_THRU], [0.45, S_THRU]], hit: 0.06, off: 0.36, ease: 0.24, round: [0.01, 0.28] },
};
// (Every blow of those fists, for anybody made whole.)
for (const [name, c] of Object.entries(SWINGS) as [string, Cut][]) if (name.includes('gauntlets')) c.made = fists((c.made ?? c.line) as [number, P][]);
/** Only where the feet are. */
function feet(p: P): P {
  return { drop: p.drop, rf: p.rf, lf: p.lf, rb: p.rb ?? 0, lb: p.lb ?? 0, hang: p.hang ?? 0 };
}

/* How the colossus bends, seen from its side: at the hips and up its spine, its head held up a little, its hips sinking
   back over bent knees. The figure is posed by these numbers (see makeColossus) and a script stands someone on its head
   by them (see colossus in moves5.ts), so the two never part. All in its own size: one unit tall, feet at 0, facing +z. */

/** How far each part turns forward at a full bend (radians, each on top of the one below), and how the hips move. */
const TURN = { hips: 0.15, back: 0.15, neck: -0.3 };
const HIPS = { down: 0.09, back: 0.07 };
/** Its joints as modelled, up the middle: how high, and how far forward. */
const JOINTS = [
  { y: 0.538, z: -0.001 }, // hips
  { y: 0.613, z: -0.019 },
  { y: 0.688, z: -0.037 },
  { y: 0.766, z: -0.055 },
  { y: 0.823, z: -0.069 }, // neck
];
/** Its skull: the middle of it, and how round (what stands on it stands on the top of that, however it nods). */
const SKULL = { y: 0.9, z: 0.1, r: 0.09 };
export const CROWN_Z = SKULL.z;

/** The turn of each joint for a bend of `b` (1: right down over a blow; below 0: reared back), and the hips' shift. */
export const colossusBend = (b: number) => ({
  hips: TURN.hips * b,
  back: TURN.back * b,
  neck: TURN.neck * b,
  y: -HIPS.down * Math.abs(b),
  z: -HIPS.back * b,
});

/** Where a point of it is once bent: on its head, or on its chest. */
export function colossusAt(b: number, y: number, z: number, on: 'head' | 'chest' = 'head') {
  const p = colossusBend(b);
  let ang = p.hips;
  let py = JOINTS[0].y + p.y;
  let pz = JOINTS[0].z + p.z;
  const last = on === 'head' ? 4 : 3;
  const step = (dy: number, dz: number) => {
    pz += dz * Math.cos(ang) + dy * Math.sin(ang);
    py += dy * Math.cos(ang) - dz * Math.sin(ang);
  };
  for (let i = 1; i <= last; i++) {
    step(JOINTS[i].y - JOINTS[i - 1].y, JOINTS[i].z - JOINTS[i - 1].z);
    ang += i === 4 ? p.neck : p.back;
  }
  step(y - JOINTS[last].y, z - JOINTS[last].z);
  return { y: py, z: pz };
}

/** The top of its head once bent: where feet go. */
export function colossusCrown(b: number) {
  const c = colossusAt(b, SKULL.y, SKULL.z);
  return { y: c.y + SKULL.r, z: c.z };
}

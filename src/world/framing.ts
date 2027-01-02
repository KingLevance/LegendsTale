/* How close a picture of somebody's taken (see portrait.ts): near enough to see their face, and no nearer than takes in all of their
   head, whatever's on it. */
/** What the lens is on: that far up from the neck. */
export const MIDDLE = 0.12;
/** What's shown, in their own size from the neck: as far down as this, and across at the least and the most (half of it). */
const CHEST = 0.26;
const LEAST = 0.32;
const MOST = 1;
/** Further out to the side than this is wings, and they can go out of the picture. */
const WINGS = 0.66;

/** Where the picture's to be, from the tiny one: its middle and half its width, in their own size from the neck. */
export function framed(tiny: Uint8Array, n: number, reach: number, round: boolean, span = WINGS, above = 0.05): { x: number; y: number; r: number } {
  const at = (i: number) => ((i + 0.5) / n) * 2 * reach - reach;
  // (Only the two ends of each row are wanted.)
  const dots: [number, number][] = [];
  let [left, right] = [0, 0];
  for (let j = 0; j < n; j++) {
    const y = at(j) + MIDDLE;
    if (y < above) continue;
    let [a, b] = [Infinity, -Infinity];
    for (let i = 0; i < n; i++) {
      const x = at(i);
      if (tiny[(j * n + i) * 4 + 3] < 40 || Math.abs(x) > span) continue;
      a = Math.min(a, x);
      b = Math.max(b, x);
    }
    if (a > b) continue;
    dots.push([a, y], [b, y]);
    left = Math.min(left, Math.max(a, -0.52));
    right = Math.max(right, Math.min(b, 0.52));
  }
  const x = (left + right) / 2;
  const [room, over] = round ? [0.79, 0.79] : [0.93, 0.94];
  let r = LEAST;
  for (; r < MOST; r += 0.01) {
    const y = r - CHEST;
    if (dots.every(([a, b]) => (round ? Math.hypot(a - x, Math.max(0, b - y)) < room * r : Math.abs(a - x) < room * r && b - y < over * r))) break;
  }
  return { x, y: r - CHEST, r };
}

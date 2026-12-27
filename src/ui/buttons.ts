/* Where the buttons are drawn over the fight. There are two ways to have the right thumb's: as they've always been, with
   the lock-on, the heavy blow and the special move fanned out beyond the spells; or all of them on the one ring round the
   staff, those three on the side of it the spells don't use. (Chosen on the title screen: see layout.ts.) */

export type ButtonId = 'cast' | 'spell0' | 'spell1' | 'spell2' | 'blink' | 'jump' | 'special' | 'target' | 'heavy';
export interface Btn {
  id: ButtonId;
  x: number;
  y: number;
  r: number;
}
export type ButtonLayout = 'standard' | 'ring';
export interface Edges {
  left: number;
  right: number;
  bottom: number;
}

/** The ring the spells sit on: how far out from the staff's centre. */
export const RING = 98;
/** The three that aren't spells, on the ring: how big, how near the side of the screen they may come, and how near the
    foot of it. (Further off there, for what's drawn round them: the ring itself, a controller's mark at the corner of one,
    the glow at the exam; and a phone's screen is rounded off just there.) */
const SMALL = 26;
const EDGE = 6;
const FOOT = 14;
/** Round from the left, over the top (degrees): the special next to the spells, where a slide off the staff finds it; the
    heavy, which is held, out at the side; and the lock-on, only ever tapped, at the foot. */
const ROUND = { special: 134, heavy: 178, target: 222 };
const rad = (deg: number) => (deg * Math.PI) / 180;

/** The staff's centre. */
export function staffAt(layout: ButtonLayout, width: number, height: number, edge: Edges): { x: number; y: number } {
  const x = width - edge.right - 78;
  const y = height - edge.bottom - 74;
  if (layout === 'standard') return { x, y };
  // (Far enough in for the whole of the ring to be on the screen.)
  return { x: Math.min(x, width - EDGE - SMALL - RING), y: Math.min(y, height - FOOT - SMALL + Math.sin(rad(ROUND.target)) * RING) };
}

/** The staff button sits under the right thumb, with the spells fanned around it; jump and dash sit at the left edge,
    by the left thumb. (The staff's always the first.) */
export function layoutButtons(layout: ButtonLayout, width: number, height: number, edge: Edges): Btn[] {
  const lx = edge.left + 50;
  const { x: ax, y: ay } = staffAt(layout, width, height, edge);
  const fan = (deg: number, dist: number) => ({ x: ax - Math.cos(rad(deg)) * dist, y: ay - Math.sin(rad(deg)) * dist });
  const ring = layout === 'ring';
  return [
    { id: 'cast', x: ax, y: ay, r: 44 },
    { id: 'spell0', ...fan(-8, 96), r: 30 },
    { id: 'spell1', ...fan(40, 100), r: 30 },
    { id: 'spell2', ...fan(88, 96), r: 30 },
    { id: 'target', ...(ring ? fan(ROUND.target, RING) : fan(24, 182)), r: ring ? SMALL : 27 },
    { id: 'special', ...(ring ? fan(ROUND.special, RING) : fan(78, 196)), r: ring ? SMALL : 34 },
    { id: 'heavy', ...(ring ? fan(ROUND.heavy, RING) : fan(50, 174)), r: ring ? SMALL : 29 },
    { id: 'jump', x: lx, y: height * 0.54, r: 30 },
    { id: 'blink', x: lx, y: Math.min(height - edge.bottom - 44, height * 0.54 + 92), r: 30 },
  ];
}

/** How far outside a button a thumb can land and still have pressed it (the special move's is a longer reach, and there's
    nothing past it): whichever it's nearest the rim of, if it's anywhere near two. */
const REACH = 14;
const REACH_SPECIAL = 24;
export function buttonAt(buttons: Btn[], x: number, y: number): Btn | null {
  let best: Btn | null = null;
  let least = Infinity;
  for (const b of buttons) {
    const off = Math.hypot(b.x - x, b.y - y) - b.r;
    if (off < (b.id === 'special' ? REACH_SPECIAL : REACH) && off < least) [best, least] = [b, off];
  }
  return best;
}

/** The next spell to come on to the wheel, waiting faintly at the end of the spells' part of the ring: at the top of it;
    or, that being taken, at the foot (and it's the spell from the other way that comes on there). */
export const PEEK: Record<ButtonLayout, { deg: number; next: 0 | 1 }> = { standard: { deg: 128, next: 1 }, ring: { deg: -52, next: 0 } };
/** The part of the ring a swipe can start on to turn the wheel (degrees). */
export const TURNS: Record<ButtonLayout, [number, number]> = { standard: [-45, 130], ring: [-85, 110] };
/** How much of the screen's right side they take up along its foot. */
export const footOf = (layout: ButtonLayout, width: number, height: number, edge: Edges) => width - staffAt(layout, width, height, edge).x + 137;

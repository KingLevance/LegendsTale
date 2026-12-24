/* Going about a window with a controller: everything that can be pressed says so here (ui/Press.tsx), and one of them at a
   time is the one that's picked. Layer 0 is what lies over the world (its corner buttons); anything above it is a window,
   and only what's in the topmost can be gone to. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Spot {
  id: number;
  layer: number;
  /** Picked first, if nothing has been yet; and what the button for "back" presses. */
  first: boolean;
  back: boolean;
  press(): void;
  measure(then: (r: Rect) => void): void;
  /** Bring it into sight, if it's in something that scrolls; and scroll that by hand. */
  show?(r: Rect): void;
  scroll?(by: number): void;
}

const spots = new Map<number, Spot>();
const told = new Set<() => void>();
let picked: number | null = null;
/** Going about what lies over the world, though there's no window open. */
let over = false;
let on = false;

const tell = () => told.forEach((f) => f());
export const watchFocus = (f: () => void) => {
  told.add(f);
  return () => void told.delete(f);
};
/** The one that's picked (nothing, while there's no controller in hand). */
export const pickedSpot = () => (on ? picked : null);

const top = () => {
  let n = 0;
  for (const s of spots.values()) n = Math.max(n, s.layer);
  return n;
};
const here = () => {
  const n = top();
  return [...spots.values()].filter((s) => s.layer === n);
};
/** Is the controller going about a window (or the corner buttons), and not the world? */
export const inWindow = () => top() > 0 || (over && spots.size > 0);

export function addSpot(s: Spot) {
  spots.set(s.id, s);
  return () => {
    spots.delete(s.id);
    if (picked === s.id) picked = null;
  };
}

/** From one to the next, that way: the nearest of those that lie that way, going by how far off the straight they are too. */
export function nextTo(from: Rect, all: { id: number; r: Rect }[], dx: number, dy: number): number | null {
  let best: number | null = null;
  let least = Infinity;
  for (const { id, r } of all) {
    // (Edge to edge the way it's going; and how far apart they are across it, nothing if they overlap.)
    const gap = (a0: number, a1: number, b0: number, b1: number) => Math.max(0, b0 - a1, a0 - b1);
    const middle = dx ? (r.x + r.w / 2 - from.x - from.w / 2) * dx : (r.y + r.h / 2 - from.y - from.h / 2) * dy;
    if (middle < 4) continue;
    const along = dx ? Math.max(0, dx > 0 ? r.x - from.x - from.w : from.x - r.x - r.w) : Math.max(0, dy > 0 ? r.y - from.y - from.h : from.y - r.y - r.h);
    const across = dx ? gap(from.y, from.y + from.h, r.y, r.y + r.h) : gap(from.x, from.x + from.w, r.x, r.x + r.w);
    const off = dx ? Math.abs(r.y + r.h / 2 - from.y - from.h / 2) : Math.abs(r.x + r.w / 2 - from.x - from.w / 2);
    const score = along + across * 3 + off * 0.3 + middle * 0.05;
    if (score < least) [least, best] = [score, id];
  }
  return best;
}

function pick(id: number | null) {
  if (picked === id) return;
  picked = id;
  tell();
}

/** There's a controller in hand (or not): something's always picked in a window while there is. */
export function settle(active: boolean) {
  if (active !== on) {
    on = active;
    tell();
  }
  if (!on) return;
  if (!inWindow()) return pick(null);
  const all = here();
  const now = picked === null ? undefined : spots.get(picked);
  if (now && all.includes(now)) return;
  pick((all.find((s) => s.first) ?? all.find((s) => !s.back) ?? all[0])?.id ?? null);
}

export function go(dx: number, dy: number) {
  const all = here();
  const now = picked === null ? undefined : spots.get(picked);
  if (!now) return;
  const rects: { id: number; r: Rect }[] = [];
  let from: Rect | null = null;
  let left = all.length;
  const done = () => {
    if (!from) return;
    const id = nextTo(from, rects, dx, dy);
    if (id === null) return void now.scroll?.(dy * 90);
    pick(id);
    spots.get(id)?.show?.(rects.find((r) => r.id === id)!.r);
  };
  for (const s of all)
    s.measure((r) => {
      if (s === now) from = r;
      else if (r.w > 0) rects.push({ id: s.id, r });
      if (--left === 0) done();
    });
}

export function pressPicked() {
  const s = picked === null ? undefined : spots.get(picked);
  // (Out of the corner buttons, and back to the world or on to what it opened.)
  if (top() === 0) over = false;
  s?.press();
}
/** Out of it. Returns false if there's no way back but on. */
export function goBack(): boolean {
  if (top() === 0) {
    over = false;
    tell();
    return true;
  }
  const s = here().find((x) => x.back);
  s?.press();
  return !!s;
}
export function scrollBy(by: number) {
  const s = (picked === null ? undefined : spots.get(picked)) ?? here()[0];
  (s?.scroll ?? here().find((x) => x.scroll)?.scroll)?.(by);
}
/** In among the corner buttons, or out. */
export function overWorld(to: boolean) {
  over = to;
  if (!to) pick(null);
}
export const isOver = () => over && top() === 0;

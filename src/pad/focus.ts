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
  /** What it scrolls in, if it does. */
  roll?: Roll;
}
/** Something that scrolls. */
export interface Roll {
  /** Bring this into sight (`quick`: at once, with another coming right behind it). */
  show(r: Rect, quick?: boolean): void;
  by(n: number): void;
  /** Where it is on the screen, as last seen; and how much more of it there is, up and down. */
  box(): Rect | null;
  more(): [number, number];
}
/** Pages of a window, or ways of picking out what's in it: gone through with the shoulder buttons. */
export type Turn = 'pages' | 'filters';

const spots = new Map<number, Spot>();
const told = new Set<() => void>();
let picked: number | null = null;
/** Going about what lies over the world, though there's no window open. */
let over = false;
let on = false;
/** Where the picked one was, so that if it goes, the nearest to it is next (or, just turned to a new page, the first). */
let last: { layer: number; r: Rect; roll?: Roll } | null = null;
let turned = 0;
const turns: { layer: number; kind: Turn; by(n: number): void }[] = [];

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
  // (The new page has come: to the head of it.)
  if (turned) picked = null;
  return () => {
    spots.delete(s.id);
    if (picked === s.id) picked = null;
  };
}

/** What scrolls in the window on top: with nothing in it to press, it's gone through all the same. */
const rolls: { layer: number; roll: Roll }[] = [];
export function addRoll(layer: number, roll: Roll) {
  const t = { layer, roll };
  rolls.push(t);
  return () => void rolls.splice(rolls.indexOf(t), 1);
}
const rollHere = () => here().find((x) => x.roll)?.roll ?? rolls.findLast((q) => q.layer === top())?.roll;
export function addTurn(layer: number, kind: Turn, by: (n: number) => void) {
  const t = { layer, kind, by };
  turns.push(t);
  return () => void turns.splice(turns.indexOf(t), 1);
}
/** On to the next page (or back). False if there are none to turn. */
export function turn(kind: Turn, n: number): boolean {
  const n0 = top();
  const t = turns.findLast((q) => q.layer === n0 && q.kind === kind);
  if (!t) return false;
  turned = 20;
  t.by(n);
  return true;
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

/** Scrolled out of sight, or nearly. */
function hidden(r: Rect, roll: Roll): boolean {
  const b = roll.box();
  const middle = r.y + r.h / 2;
  return !!b && (middle < b.y || middle > b.y + b.h);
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
  if (now && all.includes(now)) return void (turned = Math.max(0, turned - 1));
  const was = last;
  last = null;
  if (turned) {
    turned = 0;
    const s = all.find((q) => q.roll);
    if (s) return pick(s.id);
  } else if (was && was.layer === top()) {
    // (What was picked has gone: the nearest to where it was.)
    let least = Infinity;
    let near: number | null = null;
    const beside = was.roll ? all.filter((s) => s.roll === was.roll) : [];
    for (const s of beside.length ? beside : all)
      s.measure((r) => {
        const d = r.w > 0 && !(s.roll && hidden(r, s.roll)) ? Math.hypot(r.x + r.w / 2 - was.r.x - was.r.w / 2, r.y + r.h / 2 - was.r.y - was.r.h / 2) : Infinity;
        if (d < least) [least, near] = [d, s.id];
      });
    if (near !== null) return pick(near);
  }
  pick((all.find((s) => s.first) ?? all.find((s) => !s.back) ?? all[0])?.id ?? null);
}

/** How a direction that's held over goes on, the `n`th time it goes again: how long till the next (seconds), and how many
    at a stride. It gathers speed, so that the foot of a long list is never far. */
export const goingOn = (n: number) => ({ wait: Math.max(0.05, 0.13 * 0.86 ** n), leap: n < 7 ? 1 : n < 14 ? 2 : 3 });

/** On to the next, that way (or, down a list, `leap` of them at once). */
export function go(dx: number, dy: number, leap = 1) {
  const all = here();
  const now = picked === null ? undefined : spots.get(picked);
  if (!now) return;
  const rects: { id: number; r: Rect; roll?: Roll }[] = [];
  let from: Rect | null = null;
  let left = all.length;
  const done = () => {
    if (!from) return;
    const f = from as Rect;
    const mine = now.roll;
    const find = (id: number) => rects.find((r) => r.id === id)!;
    const to = (id: number) => {
      const it = find(id);
      last = { layer: now.layer, r: it.r, roll: it.roll };
      pick(id);
      it.roll?.show(it.r, leap > 1);
    };
    if (mine) {
      const inside = rects.filter((q) => q.roll === mine);
      // (It's been scrolled away from: on from what can be seen, not from back there.)
      if (hidden(f, mine)) {
        const seen = inside.filter((q) => !hidden(q.r, mine));
        const up = f.y < mine.box()!.y;
        if (seen.length) return to(seen.reduce((a, b) => ((up ? b.r.y < a.r.y : b.r.y > a.r.y) ? b : a)).id);
      }
      // Everything it scrolls with first, however far to the side: only from the end of it does it go on out. Sideways,
      // only along the same row.
      let id = nextTo(f, dx ? inside.filter((q) => q.r.y < f.y + f.h && q.r.y + q.r.h > f.y) : inside, dx, dy);
      // (More than one at a time only ever down the list: it stops at the foot of it.)
      for (let n = 1; dy && n < leap && id !== null; n++) id = nextTo(find(id).r, inside, dx, dy) ?? id;
      if (id !== null) return to(id);
      const [above, below] = mine.more();
      if (dy && (dy < 0 ? above : below) > 4) return mine.by(dy * 110);
    }
    // (What's scrolled out of sight in something else can't be gone to from here.)
    const rest = rects.filter((q) => q.roll !== mine || !mine).filter((q) => !q.roll || !hidden(q.r, q.roll));
    // (Sideways off a list, it's what's beside it that's wanted, however far up that starts: and then what's level with it,
    // before anything over or under.)
    const beside = dx && mine ? nextTo(f, rest.filter((q) => q.roll), dx, dy) ?? nextTo(f, rest.filter((q) => q.r.y < f.y + f.h && q.r.y + q.r.h > f.y), dx, dy) : null;
    const id = beside ?? nextTo(f, rest, dx, dy);
    if (id !== null) return to(id);
    // (Nowhere to go: but there may be more to read.)
    if (dy && !mine) rollHere()?.by(dy * 110);
  };
  for (const s of all)
    s.measure((r) => {
      if (s === now) from = r;
      else if (r.w > 0) rects.push({ id: s.id, r, roll: s.roll });
      if (--left === 0) done();
    });
}

export function pressPicked() {
  const s = picked === null ? undefined : spots.get(picked);
  // (Out of the corner buttons, and back to the world or on to what it opened.)
  if (top() === 0) over = false;
  if (s && top() > 0) s.measure((r) => (last = { layer: s.layer, r, roll: s.roll }));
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
  const s = picked === null ? undefined : spots.get(picked);
  (s?.roll ?? rollHere())?.by(by);
}
/** In among the corner buttons, or out. */
export function overWorld(to: boolean) {
  over = to;
  if (!to) pick(null);
}
export const isOver = () => over && top() === 0;

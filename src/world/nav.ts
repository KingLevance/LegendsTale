/* How an army finds its way: over the bridge rather than into the river, through the gate, or the breach that's just
   been blown beside it. The field is a grid of three-metre squares, each with a cost (deep water and steep banks are slow
   going, what stands there can't be crossed at all), and for each place that anybody is making for there's a map of how
   far every square is from it: a soldier only ever looks at the squares round him and takes the nearer one. Those maps
   are shared, kept, and worked out a little at a time, so a hundred soldiers cost next to nothing to guide. */
import type { Arena } from './arena';

const CELL = 3;
/** Squares to work through in a step, all told, and how many finished maps to keep. */
const BUDGET = 500;
const KEEP = 20;
const BUCKETS = 64;
const FAR = 65535;

interface Field {
  key: number;
  goal: number;
  dist: Uint16Array;
  /** Still being worked out: the squares to do next, by how far off they are. */
  open: number[][] | null;
  at: number;
  left: number;
  used: number;
  stale: boolean;
  /** What it was before it was begun again, to go by in the meantime. */
  old?: Uint16Array;
}

export class Nav {
  private w: number;
  private d: number;
  /** What it costs to cross each square (0: can't be). */
  private cost: Uint8Array;
  private fields = new Map<number, Field>();
  private clock = 0;
  private seen = 0;

  constructor(private arena: Arena) {
    this.w = Math.ceil((arena.halfX * 2) / CELL);
    this.d = Math.ceil((arena.halfZ * 2) / CELL);
    this.cost = new Uint8Array(this.w * this.d);
    this.survey(0, 0, 1e9);
    this.seen = arena.felled ?? 0;
  }

  private survey(x: number, z: number, r: number) {
    const { arena, w, d } = this;
    const i0 = Math.max(0, Math.floor((x - r + arena.halfX) / CELL));
    const i1 = Math.min(w - 1, Math.floor((x + r + arena.halfX) / CELL));
    const j0 = Math.max(0, Math.floor((z - r + arena.halfZ) / CELL));
    const j1 = Math.min(d - 1, Math.floor((z + r + arena.halfZ) / CELL));
    const s: [number, number] = [0, 0];
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const cx = (i + 0.5) * CELL - arena.halfX;
        const cz = (j + 0.5) * CELL - arena.halfZ;
        const h = arena.heightAt(cx, cz);
        arena.slopeAt?.(cx, cz, s);
        const steep = Math.hypot(s[0], s[1]);
        this.cost[j * w + i] = h < -0.5 ? 5 : h < -0.05 ? 3 : steep > 0.9 ? 4 : steep > 0.5 ? 2 : 1;
      }
    for (const o of arena.obstacles) {
      if (o.broken || Math.abs(o.x - x) > r + o.r + 2 || Math.abs(o.z - z) > r + o.r + 2) continue;
      const m = o.r + 0.55;
      const a = Math.max(i0, Math.floor((o.x - m - 1 + arena.halfX) / CELL));
      const b = Math.min(i1, Math.floor((o.x + m + 1 + arena.halfX) / CELL));
      const c = Math.max(j0, Math.floor((o.z - m - 1 + arena.halfZ) / CELL));
      const e = Math.min(j1, Math.floor((o.z + m + 1 + arena.halfZ) / CELL));
      for (let j = c; j <= e; j++)
        for (let i = a; i <= b; i++) {
          const q = Math.hypot((i + 0.5) * CELL - arena.halfX - o.x, (j + 0.5) * CELL - arena.halfZ - o.z);
          const n = j * w + i;
          if (q < m) this.cost[n] = 0;
          else if (q < m + 1 && this.cost[n]) this.cost[n] = Math.min(6, this.cost[n] + 1);
        }
    }
  }

  private cell(x: number, z: number): number {
    const i = Math.min(this.w - 1, Math.max(0, Math.floor((x + this.arena.halfX) / CELL)));
    const j = Math.min(this.d - 1, Math.max(0, Math.floor((z + this.arena.halfZ) / CELL)));
    return j * this.w + i;
  }

  /** The nearest square to a spot that can be stood in. */
  private footing(x: number, z: number): number {
    const n = this.cell(x, z);
    if (this.cost[n]) return n;
    const i0 = n % this.w;
    const j0 = Math.floor(n / this.w);
    for (let r = 1; r < 6; r++) {
      let best = -1;
      let bd = Infinity;
      for (let j = Math.max(0, j0 - r); j <= Math.min(this.d - 1, j0 + r); j++)
        for (let i = Math.max(0, i0 - r); i <= Math.min(this.w - 1, i0 + r); i++) {
          const q = (i - i0) ** 2 + (j - j0) ** 2;
          if (this.cost[j * this.w + i] && q < bd) (bd = q), (best = j * this.w + i);
        }
      if (best >= 0) return best;
    }
    return n;
  }

  /** Can you go straight there: nothing in the way, and no water worth going round? */
  clear(x0: number, z0: number, x1: number, z1: number): boolean {
    const d = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.ceil(d / 1.6);
    // (The squares at either end are where they're standing: never mind those.)
    for (let i = 1; i < n; i++) {
      const c = this.cost[this.cell(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n)];
      if (c === 0 || c === 5) return false;
    }
    return true;
  }

  private begin(f: Field) {
    if (!f.open) f.old = f.dist;
    f.dist = new Uint16Array(this.w * this.d).fill(FAR);
    f.open = Array.from({ length: BUCKETS }, () => []);
    f.dist[f.goal] = 0;
    f.open[0].push(f.goal);
    f.at = 0;
    f.left = 1;
    f.stale = false;
  }

  /** Once a step: note what's come down since the last, and work on the maps that aren't finished. */
  step() {
    this.clock++;
    const { arena } = this;
    if ((arena.felled ?? 0) !== this.seen) {
      this.seen = arena.felled ?? 0;
      for (const q of arena.gaps ?? []) this.survey(q.x, q.z, q.r + 3);
      arena.gaps = [];
      for (const f of this.fields.values()) f.stale = true;
    }
    let budget = BUDGET;
    for (const f of this.fields.values()) {
      if (!f.open && f.stale && this.clock - f.used < 40) this.begin(f);
      if (!f.open) continue;
      budget = this.spread(f, budget);
      if (budget <= 0) break;
    }
  }

  private spread(f: Field, budget: number): number {
    const { w, d, cost } = this;
    const { dist } = f;
    const open = f.open!;
    while (f.left > 0 && budget > 0) {
      const b = open[f.at % BUCKETS];
      if (!b.length) {
        f.at++;
        continue;
      }
      const n = b.pop()!;
      f.left--;
      if (dist[n] !== f.at) continue; // (reached a shorter way since)
      budget--;
      const i = n % w;
      const j = (n - i) / w;
      for (let k = 0; k < 8; k++) {
        const ii = i + DX[k];
        const jj = j + DZ[k];
        if (ii < 0 || jj < 0 || ii >= w || jj >= d) continue;
        const m = jj * w + ii;
        const c = cost[m];
        // (Not cutting a corner between two things that stand touching.)
        if (!c || (k > 3 && (!cost[j * w + ii] || !cost[jj * w + i]))) continue;
        const to = f.at + (k > 3 ? 7 : 5) * c;
        if (to >= dist[m] || to >= FAR) continue;
        dist[m] = to;
        open[to % BUCKETS].push(m);
        f.left++;
      }
    }
    if (f.left <= 0) {
      f.open = null;
      f.old = undefined;
    }
    return budget;
  }

  /** From (x, z), where to walk next on the way to (gx, gz): a spot a few metres on, or null if there's no telling yet
      (then it's as well to go straight). */
  next(x: number, z: number, gx: number, gz: number, out: { x: number; z: number }): boolean {
    // (Near enough the same place is the same place: everyone after it goes by one map.)
    const q = 8;
    const qx = Math.round((gx + 200) / q);
    const qz = Math.round((gz + 200) / q);
    const key = (qx << 9) | qz;
    let f = this.fields.get(key);
    if (!f) {
      if (this.fields.size >= KEEP) {
        let oldest: Field | null = null;
        for (const o of this.fields.values()) if (!oldest || o.used < oldest.used) oldest = o;
        if (oldest && this.clock - oldest.used < 30) return false;
        if (oldest) this.fields.delete(oldest.key);
      }
      f = { key, goal: this.footing(qx * q - 200, qz * q - 200), dist: EMPTY, open: null, at: 0, left: 0, used: this.clock, stale: false };
      this.fields.set(key, f);
      this.begin(f);
      f.old = undefined;
    }
    f.used = this.clock;
    const { w, d } = this;
    let n = this.cell(x, z);
    // (While it's being worked out again after a wall's come down, the old one will do.)
    const dist = f.open && f.old && f.old.length ? f.old : f.dist;
    if (dist[n] === FAR) {
      if (f.open) return false;
      n = this.footing(x, z);
      if (dist[n] === FAR) return false;
    }
    let steps = 0;
    for (; steps < 3; steps++) {
      const i = n % w;
      const j = (n - i) / w;
      let best = n;
      for (let k = 0; k < 8; k++) {
        const ii = i + DX[k];
        const jj = j + DZ[k];
        if (ii < 0 || jj < 0 || ii >= w || jj >= d) continue;
        if (k > 3 && (!this.cost[j * w + ii] || !this.cost[jj * w + i])) continue;
        const m = jj * w + ii;
        if (dist[m] < dist[best]) best = m;
      }
      if (best === n) break;
      n = best;
    }
    if (steps === 0) return false;
    out.x = ((n % w) + 0.5) * CELL - this.arena.halfX;
    out.z = (Math.floor(n / w) + 0.5) * CELL - this.arena.halfZ;
    return true;
  }
}

const DX = [1, -1, 0, 0, 1, 1, -1, -1];
const DZ = [0, 0, 1, -1, 1, -1, 1, -1];
const EMPTY = new Uint16Array(0);

/* The shade that lies on the ground round the foot of whatever stands on it: what makes a house sit in the grass and not
   on top of it. It's one picture of the whole field from above, half a metre to the dot, that the ground's own paint looks
   up once (see terrain.ts): no pass of its own, and nothing to draw. Each model has a small picture of the shade it
   throws, worked out beforehand by scripts/shade-places.mjs; they're laid down here where the models stand, one over
   another. When something comes down its shade goes with it, and what's left of it has a shade of its own. */
import * as THREE from 'three';
import type { Obstacle } from './arena';

/** Dots to the metre. */
export const DOTS = 2;

/** The shade one thing throws on the ground round it, seen from above, in its own units: how much of the sky it hides there
    (0 to 255), row by row, over the square of ground from (x0, z0) to (x1, z1). */
export interface Shade {
  box: [number, number, number, number];
  n: number;
  a: Uint8Array;
}
/** ...and where it stands, how big, and turned how far. */
export interface Foot {
  shade: Shade;
  x: number;
  z: number;
  rot: number;
  k: number;
  /** What it is, if it can come down; and whether this is the shade of what's left when it has. */
  o?: Obstacle;
  wreck?: boolean;
}

/** As it's kept in the file: a letter for each dot, from '0' up, sixty-four deep. */
export function readShade(s: { box: number[]; n: number; a: string }): Shade {
  const a = new Uint8Array(s.a.length);
  for (let i = 0; i < a.length; i++) a[i] = Math.round(((s.a.charCodeAt(i) - 48) / 63) * 255);
  return { box: s.box as Shade['box'], n: s.n, a };
}

const PLAIN = 16;
/** Something with no picture of its own: a block or (`round`) a drum, so far across each way and so tall. */
export function plainShade(hx: number, hz: number, tall: number, round = false): Shade {
  const m = Math.min(tall, 0.7 * Math.max(hx, hz) + 0.3 * tall) + 0.3;
  const box: Shade['box'] = [-hx - m, -hz - m, hx + m, hz + m];
  const a = new Uint8Array(PLAIN * PLAIN);
  for (let j = 0; j < PLAIN; j++)
    for (let i = 0; i < PLAIN; i++) {
      const x = box[0] + ((i + 0.5) / PLAIN) * (box[2] - box[0]);
      const z = box[1] + ((j + 0.5) / PLAIN) * (box[3] - box[1]);
      const d = round ? Math.hypot(x, z) - hx : Math.hypot(Math.max(0, Math.abs(x) - hx), Math.max(0, Math.abs(z) - hz));
      const rim = Math.min(1, Math.min(i, j, PLAIN - 1 - i, PLAIN - 1 - j) / 2.5);
      // (Half the sky is gone right up against a wall, and less the further off it is for its height.)
      a[j * PLAIN + i] = 255 * rim * (d <= 0 ? 0.9 : 0.5 * (1 - d / Math.hypot(d, tall)) * (Math.max(hx, hz) / (Math.max(hx, hz) + 0.4 * d)));
    }
  return { box, n: PLAIN, a };
}

/** A piece of the ground. */
export interface Patch {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}
const both = (a: Patch | null, b: Patch): Patch => (a ? { x0: Math.min(a.x0, b.x0), z0: Math.min(a.z0, b.z0), x1: Math.max(a.x1, b.x1), z1: Math.max(a.z1, b.z1) } : { x0: b.x0, z0: b.z0, x1: b.x1, z1: b.z1 });

export class Contact {
  readonly w: number;
  readonly d: number;
  readonly tex: THREE.DataTexture;
  private data: Uint8Array;
  private feet: (Foot & Patch)[] = [];
  /** What can come down, as it was when last looked at. */
  private stood = new Map<Obstacle, boolean>();
  private raised = 0;

  constructor(private halfX: number, private halfZ: number) {
    const w = (this.w = Math.round(halfX * 2 * DOTS));
    const d = (this.d = Math.round(halfZ * 2 * DOTS));
    // (Four numbers a dot where one would do: a texture of single bytes isn't read alike by every phone.)
    this.data = new Uint8Array(w * d * 4);
    this.tex = new THREE.DataTexture(this.data as Uint8Array<ArrayBuffer>, w, d, THREE.RGBAFormat);
    this.tex.magFilter = this.tex.minFilter = THREE.LinearFilter;
    this.tex.needsUpdate = true;
  }

  /** Lay the shade of all these. */
  stand(feet: Foot[]) {
    for (const f of feet) this.add(f);
    this.lay({ x0: -this.halfX, z0: -this.halfZ, x1: this.halfX, z1: this.halfZ });
  }

  private add(f: Foot) {
    const [c, s] = [Math.cos(f.rot) * f.k, Math.sin(f.rot) * f.k];
    const { box } = f.shade;
    const [mx, mz] = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
    const [hx, hz] = [(box[2] - box[0]) / 2, (box[3] - box[1]) / 2];
    const x = f.x + c * mx + s * mz;
    const z = f.z - s * mx + c * mz;
    const ex = Math.abs(c) * hx + Math.abs(s) * hz;
    const ez = Math.abs(s) * hx + Math.abs(c) * hz;
    const foot = { ...f, x0: x - ex, z0: z - ez, x1: x + ex, z1: z + ez };
    this.feet.push(foot);
    if (f.o) this.stood.set(f.o, !f.o.broken);
    return foot;
  }

  /** Look over what can come down (now and then): whatever's fallen, or stood up again, has its ground shaded afresh; so has what's
      been called up out of the ground, and what's sunk back. Returns the ground that's changed, or null. */
  update(obstacles: readonly Obstacle[]): Patch | null {
    let at: Patch | null = null;
    let raised = 0;
    for (const o of obstacles) {
      if (o.raised) {
        raised++;
        if (!this.stood.has(o)) at = both(at, this.add(roundFoot(o)));
      }
      const was = this.stood.get(o);
      if (was === undefined || was === !o.broken) continue;
      this.stood.set(o, !o.broken);
      for (const f of this.feet) if (f.o === o) at = both(at, f);
    }
    if (raised < this.raised) {
      // (One of those that were called up isn't there at all now.)
      const here = new Set(obstacles);
      for (const f of this.feet) {
        if (!f.o?.raised || here.has(f.o)) continue;
        at = both(at, f);
        this.stood.delete(f.o);
      }
      this.feet = this.feet.filter((f) => !f.o?.raised || here.has(f.o));
    }
    this.raised = raised;
    if (at) this.lay(at);
    return at;
  }

  /** The ground's been blown out from under whatever small things lay here (see `dig` in scenery.ts): their shade's gone with them. */
  dig(x: number, z: number, r: number) {
    const gone = (f: Foot) => !f.o && Math.hypot(f.x - x, f.z - z) < r + 0.5;
    const at = this.feet.reduce<Patch | null>((p, f) => (gone(f) ? both(p, f) : p), null);
    if (!at) return;
    this.feet = this.feet.filter((f) => !gone(f));
    this.lay(at);
  }

  /** The shade over a piece of the ground, again, from everything that stands on it or near. */
  private lay({ x0, z0, x1, z1 }: Patch) {
    const { w, d, halfX, halfZ, data } = this;
    const i0 = Math.max(0, Math.floor((x0 + halfX) * DOTS));
    const i1 = Math.min(w, Math.ceil((x1 + halfX) * DOTS));
    const j0 = Math.max(0, Math.floor((z0 + halfZ) * DOTS));
    const j1 = Math.min(d, Math.ceil((z1 + halfZ) * DOTS));
    if (i1 <= i0 || j1 <= j0) return;
    const across = i1 - i0;
    /** How much of the sky's still to be seen. */
    const open = new Float32Array(across * (j1 - j0)).fill(1);
    for (const f of this.feet) {
      if (f.o && !f.o.broken === !!f.wreck) continue;
      const a0 = Math.max(i0, Math.ceil((f.x0 + halfX) * DOTS - 0.5));
      const a1 = Math.min(i1, Math.ceil((f.x1 + halfX) * DOTS - 0.5));
      const b0 = Math.max(j0, Math.ceil((f.z0 + halfZ) * DOTS - 0.5));
      const b1 = Math.min(j1, Math.ceil((f.z1 + halfZ) * DOTS - 0.5));
      const { box, n, a } = f.shade;
      const [c, s] = [Math.cos(f.rot) / f.k, Math.sin(f.rot) / f.k];
      const [box0, box1] = box;
      const [su, sv] = [n / (box[2] - box[0]), n / (box[3] - box[1])];
      for (let j = b0; j < b1; j++) {
        const dz = (j + 0.5) / DOTS - halfZ - f.z;
        const [ud, vd] = [s * dz, c * dz];
        for (let i = a0; i < a1; i++) {
          const dx = (i + 0.5) / DOTS - halfX - f.x;
          const u = (c * dx - ud - box0) * su - 0.5;
          const v = (s * dx + vd - box1) * sv - 0.5;
          if (u < 0 || v < 0 || u >= n - 1 || v >= n - 1) continue;
          const p = u | 0;
          const q = v | 0;
          const fu = u - p;
          const fv = v - q;
          const at = q * n + p;
          const k = (a[at] * (1 - fu) + a[at + 1] * fu) * (1 - fv) + (a[at + n] * (1 - fu) + a[at + n + 1] * fu) * fv;
          open[(j - j0) * across + i - i0] *= 1 - k / 255;
        }
      }
    }
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) data[(j * w + i) * 4] = Math.round(255 * (1 - open[(j - j0) * across + i - i0]));
    this.tex.needsUpdate = true;
  }

  /** How much of the sky's hidden from the ground there (0 to 1). */
  at(x: number, z: number): number {
    const i = Math.floor((x + this.halfX) * DOTS);
    const j = Math.floor((z + this.halfZ) * DOTS);
    return i < 0 || j < 0 || i >= this.w || j >= this.d ? 0 : this.data[(j * this.w + i) * 4] / 255;
  }

  dispose() {
    this.tex.dispose();
  }
}

/** What stands about that isn't one of the scenery's own models: as round as the ground it takes up. */
export const roundFoot = (o: Obstacle): Foot => ({ shade: plainShade(o.r * 0.85, o.r * 0.85, o.h, true), x: o.x, z: o.z, rot: 0, k: 1, o });

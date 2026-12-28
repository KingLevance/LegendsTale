/* The frost the hare leaves on the ground. It isn't something she carries about under her: where she comes down the ground
   ices over and cracks, from under her feet outward, and that stays where it was made, lying on whatever's there, while
   she goes on; and in a while it closes up again and is gone. Small ones where she lands, running; a wider one, that
   creeps out under her wherever she stops; and a great one when she thumps.
     All of them are one mesh and one draw: so many squares, each bent over the ground when it's laid, and a picture of the
   cracks that's worked out once. */
import * as THREE from 'three';
import { NOISE } from './noise';
import { THUMPS } from './pet';

// --------------------------------------------------------------------------------------------------------- how ice cracks

/** One straight bit of a crack: from, to (-1..1), how wide at each end, and how far along from the middle each end is. */
type Bit = readonly [x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, s0: number, s1: number];

/** The finest there are, half across. */
const HAIR = 0.0052;

function dice(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Cracks: straight bits with a kink between, that run out from the middle, fork, and thin to nothing; and across from one to
    the next, a few times over, so that there are plates of ice between them, small near the middle and bigger further out. */
export function cracks(seed = 250): Bit[] {
  const r = dice(seed);
  const out: Bit[] = [];
  const run = (x: number, y: number, way: number, long: number, wide: number, from: number, forks: number) => {
    const path: [number, number, number][] = [[x, y, from]];
    let [at, side] = [0, r() < 0.5 ? -1 : 1];
    let next = long * (0.2 + 0.2 * r());
    // (Never so fine that the picture of it would break up into beads.)
    const w = (s: number) => Math.max(HAIR, wide * Math.pow(Math.max(0, 1 - s / long), 0.6));
    while (at < long) {
      const step = Math.min(long - at + 0.001, 0.07 + 0.11 * r());
      // (It kinks this way and that, and always comes back to the way it was going.)
      const turn = way + (r() - 0.5) * 0.85;
      const [nx, ny] = [x + Math.cos(turn) * step, y + Math.sin(turn) * step];
      if (Math.hypot(nx, ny) > 0.94) break;
      out.push([x, y, nx, ny, w(at), w(at + step), from + at, from + at + step]);
      [x, y, at] = [nx, ny, at + step];
      path.push([x, y, from + at]);
      if (forks > 0 && at > next && at < long * 0.86) {
        run(x, y, way + side * (0.45 + 0.35 * r()), (long - at) * (0.55 + 0.35 * r()), w(at) * 0.7, from + at, forks - 1);
        side = -side;
        next = at + long * (0.16 + 0.16 * r());
      }
    }
    return path;
  };
  const N = 8;
  const arms: [number, number, number][][] = [];
  const first = r() * 6.283;
  for (let i = 0; i < N; i++) {
    const a = first + ((i + (r() - 0.5) * 0.9) / N) * 6.283;
    arms.push(run(0, 0, a, i % 2 ? 0.5 + 0.25 * r() : 0.82 + 0.16 * r(), i % 2 ? 0.005 : 0.0085, 0, 2));
  }
  /** Where an arm's got to, that far out. */
  const upto = (arm: [number, number, number][], d: number) => {
    const k = arm.findIndex((q) => Math.hypot(q[0], q[1]) >= d);
    if (k < 1) return null;
    const [p, q] = [arm[k - 1], arm[k]];
    const [m, n] = [Math.hypot(p[0], p[1]), Math.hypot(q[0], q[1])];
    const f = (d - m) / (n - m || 1);
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f] as const;
  };
  // (Slantwise, each at its own distance: rings of them would be a spider's web.)
  for (let i = 0; i < N; i++) for (let d = 0.1 + 0.12 * r(); d < 0.62; d += 0.13 + 0.2 * r()) {
    const lean = (r() < 0.5 ? -1 : 1) * (0.03 + 0.13 * r());
    const [p, q] = [upto(arms[i], d - lean), upto(arms[(i + 1) % N], d + lean)];
    if (!p || !q) continue;
    const s = Math.max(p[2], q[2]) + 0.04;
    const f = 0.25 + 0.5 * r();
    const bow = 0.9 + 0.26 * r();
    const [mx, my] = [(p[0] + (q[0] - p[0]) * f) * bow, (p[1] + (q[1] - p[1]) * f) * bow];
    out.push([p[0], p[1], mx, my, HAIR, HAIR, s, s + 0.04], [mx, my, q[0], q[1], HAIR, HAIR, s + 0.04, s]);
  }
  return out;
}

const PIX = 256;
/** How far from a crack the picture still knows how far off it is. */
const NEAR = 0.05;
let made: THREE.DataTexture | null = null;
/** The picture of them: how near a crack (red: a half at its edge, so it's sharp however near you look), and how far along
    from the middle that crack is there (green), for them to run out by; and the plates between them (blue: nothing where it
    isn't shut in by them all round), each catching the light its own way. */
function picture(): THREE.DataTexture {
  if (made) return made;
  const best = new Float32Array(PIX * PIX).fill(NEAR);
  const data = new Uint8Array(PIX * PIX * 4);
  const px = (v: number) => (v * 0.5 + 0.5) * PIX - 0.5;
  for (const [x0, y0, x1, y1, w0, w1, s0, s1] of cracks()) {
    const over = NEAR + Math.max(w0, w1);
    const [dx, dy] = [x1 - x0, y1 - y0];
    const dd = dx * dx + dy * dy || 1e-6;
    const [i0, i1] = [Math.max(0, Math.ceil(px(Math.min(x0, x1) - over))), Math.min(PIX - 1, Math.floor(px(Math.max(x0, x1) + over)))];
    const [j0, j1] = [Math.max(0, Math.ceil(px(Math.min(y0, y1) - over))), Math.min(PIX - 1, Math.floor(px(Math.max(y0, y1) + over)))];
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const ex = ((i + 0.5) / PIX) * 2 - 1 - x0;
        const ey = ((j + 0.5) / PIX) * 2 - 1 - y0;
        const k = Math.max(0, Math.min(1, (ex * dx + ey * dy) / dd));
        const d = Math.sqrt((ex - dx * k) ** 2 + (ey - dy * k) ** 2) - (w0 + (w1 - w0) * k);
        const o = j * PIX + i;
        if (d >= best[o]) continue;
        best[o] = d;
        data[o * 4 + 1] = Math.min(255, (s0 + (s1 - s0) * k) * 200);
      }
  }
  for (let o = 0; o < best.length; o++) {
    data[o * 4] = 255 * Math.max(0, Math.min(1, 0.5 - (0.5 * best[o]) / NEAR));
    data[o * 4 + 3] = 255;
  }
  // Each plate, filled in from the first bit of it come across, and the next another shade. (What's reached from the corner
  // is outside them all.)
  const seen = new Uint8Array(PIX * PIX);
  const todo: number[] = [];
  const r = dice(5);
  let shade = 0;
  const into = (o: number) => {
    if (seen[o] || best[o] < 0.004) return;
    seen[o] = 1;
    data[o * 4 + 2] = shade;
    todo.push(o);
  };
  for (let from = 0; from < best.length; from++) {
    into(from);
    while (todo.length) {
      const o = todo.pop()!;
      const i = o % PIX;
      if (i > 0) into(o - 1);
      if (i < PIX - 1) into(o + 1);
      if (o >= PIX) into(o - PIX);
      if (o < PIX * (PIX - 1)) into(o + PIX);
    }
    if (from === 0 || seen[from]) shade = 90 + 165 * r();
  }
  made = new THREE.DataTexture(data, PIX, PIX, THREE.RGBAFormat);
  made.magFilter = THREE.LinearFilter;
  made.minFilter = THREE.LinearMipmapLinearFilter;
  made.generateMipmaps = true;
  made.needsUpdate = true;
  return made;
}

// ------------------------------------------------------------------------------------------------------------- where it lies

/** So many small ones at once, and one great; and how many pieces each is in, across. */
const SMALL = 8;
const CELLS = 6;
const CELLS_GREAT = 18;
const ALL = SMALL + 1;
/** Clear of the ground by this. */
const CLEAR = 0.035;
/** A great one's this long after she's begun to thump (see 'pet.thump'). */
const THUMP_AT = 0.3;

interface Patch {
  x: number;
  z: number;
  r: number;
  turn: number;
  flip: number;
  /** How old it is (less than 0: not begun; Infinity: nothing there), how fast it runs out, and how far. */
  age: number;
  quick: number;
  reach: number;
  /** How far it's melted (0..1), and how long that takes, once it's begun. */
  melt: number;
  melts: number;
  /** How the ground lay when it was laid. */
  lay: number;
  verts: number;
  cells: number;
}

/** What she's up to. */
export interface Tread {
  x: number;
  z: number;
  speed: number;
  /** How far round her legs are: she comes down at every whole one. */
  phase: number;
  /** How long till she can thump again: she just has, when that's gone up. */
  great: number;
  /** Not on the ground (or it's under water): there's nothing to freeze. */
  off?: boolean;
}

export class PetFrost {
  readonly mesh: THREE.Mesh;
  private patches: Patch[] = [];
  private at: THREE.BufferAttribute;
  private how = Array.from({ length: ALL }, () => new THREE.Vector4());
  private own: Record<string, THREE.IUniform>;
  private under: Patch | null = null;
  private last = 0;
  private great = Infinity;
  private turns = 0;
  private n = 0;

  /** `size`: how big she is; `age`: 0 to 2. */
  constructor(private size: number, private age: number) {
    const count = SMALL * (CELLS + 1) ** 2 + (CELLS_GREAT + 1) ** 2;
    const [pos, uv, which] = [new Float32Array(count * 3), new Float32Array(count * 2), new Float32Array(count)];
    const ix: number[] = [];
    for (let k = 0, o = 0; k < ALL; k++) {
      const n = k < SMALL ? CELLS : CELLS_GREAT;
      this.patches.push({ x: 0, z: 0, r: 1, turn: 0, flip: 1, age: Infinity, quick: 1, reach: 1, melt: 1, melts: 1, lay: 0, verts: o, cells: n });
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++, o++) {
        uv.set([(i / n) * 2 - 1, (j / n) * 2 - 1], o * 2);
        which[o] = k;
        // (Cut from corner to corner as the ground is.)
        if (i < n && j < n) ix.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', (this.at = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)));
    g.setAttribute('aOn', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('aWhich', new THREE.BufferAttribute(which, 1));
    g.setIndex(ix);
    this.own = { uMap: { value: picture() }, uHow: { value: this.how }, uT: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.own,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      vertexShader: `
attribute vec2 aOn;
attribute float aWhich;
uniform vec4 uHow[${ALL}];
varying vec2 vP;
varying vec4 vHow;
void main() {
  vHow = uHow[int(aWhich + 0.5)];
  vP = aOn;
  gl_Position = vHow.x <= 0.0 || vHow.y >= 1.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
      // `vHow`: how far the cracks have run, how far it's melted, how much of it there is, and how wide of the great one's.
      fragmentShader: `
varying vec2 vP;
varying vec4 vHow;
uniform sampler2D uMap;
uniform float uT;
${NOISE}
void main() {
  float l = length(vP);
  if (l > 1.0) discard;
  float run = vHow.x, melt = vHow.y;
  vec3 c = texture2D(uMap, vP * 0.5 + 0.5).rgb;
  float along = c.g * 1.275;
  // The crack closes up as it goes.
  float near = c.r - 0.04 * melt;
  float there = smoothstep(run, run - 0.1, along);
  float soft = max(fwidth(c.r) * 0.7, 0.02);
  float line = smoothstep(0.51 - 1.4 * soft, 0.51 + 0.5 * soft, near) * there;
  float deep = smoothstep(0.05, 0.5, near) * there;
  // The ice: the plates, each as it lies; and round them, frost, grown out over the ground in a ragged edge.
  float n = noise(vP * 6.0 + vHow.w, 256.0) * 0.6 + noise(vP * 17.0 + vHow.w, 256.0) * 0.4;
  float out_ = min(run, 1.0) * (1.0 - 0.3 * melt);
  float ice = smoothstep(out_, out_ * 0.45, l + (n - 0.5) * 0.45);
  float plate = c.b * smoothstep(out_, out_ * 0.3, l);
  // Light goes out along them as they're made, and after that a little of it, now and then.
  float lit = exp(-abs(along - run) * 14.0) * step(run, 1.15);
  float again = fract(uT * 0.16 + vHow.w) * 2.4;
  lit += 0.55 * exp(-abs(along - again) * 9.0) * smoothstep(1.3, 0.6, again) * smoothstep(0.0, 0.15, again) * step(1.15, run);
  // Blue in the ice, bluer in the cracks, and white where they catch the light.
  vec3 col = mix(vec3(0.24, 0.6, 0.86), vec3(0.62, 0.89, 1.0), plate * plate);
  col = mix(col, vec3(0.03, 0.31, 0.66), deep * 0.8);
  col = mix(col, vec3(0.82, 0.97, 1.0), line);
  float a = max(ice * (0.17 + 0.34 * n) + plate * 0.4, max(deep * 0.45, line * 0.9));
  float here = smoothstep(1.0, 0.8, l) * (1.0 - melt) * vHow.z;
  a = min(1.0, a + lit * deep * 0.3) * here;
  // (And a little light of their own, or there'd be no blue to them in the shade.)
  gl_FragColor = vec4(col + vec3(0.03, 0.12, 0.24) * (deep + 1.6 * lit * deep) * here / max(a, 0.05), a);
  #include <colorspace_fragment>
}`,
    });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    // (Over the scorch marks and the puddles, under all that's in the air.)
    this.mesh.renderOrder = 1.5;
  }

  /** Bent over the ground as it lies. */
  private drape(q: Patch, ground: (x: number, z: number) => number) {
    const n = q.cells;
    const [c, s] = [Math.cos(q.turn) * q.r, Math.sin(q.turn) * q.r];
    for (let j = 0, o = q.verts; j <= n; j++) for (let i = 0; i <= n; i++, o++) {
      const [u, v] = [((i / n) * 2 - 1) * q.flip, (j / n) * 2 - 1];
      const [x, z] = [q.x + u * c - v * s, q.z + u * s + v * c];
      this.at.setXYZ(o, x, ground(x, z) + CLEAR, z);
    }
    this.at.needsUpdate = true;
    q.lay = this.lies(q, ground);
  }
  private lies(q: Patch, ground: (x: number, z: number) => number) {
    const r = q.r * 0.55;
    return ground(q.x, q.z) + 1.3 * ground(q.x + r, q.z) + 1.7 * ground(q.x - r, q.z) + 0.7 * ground(q.x, q.z + r) + 1.1 * ground(q.x, q.z - r);
  }

  private lay(x: number, z: number, r: number, o: { great?: boolean; quick: number; reach: number; melts: number; wait?: number }, ground: (x: number, z: number) => number): Patch {
    // (Whichever's furthest gone.)
    let q = this.patches[SMALL];
    if (!o.great) {
      q = this.patches[0];
      for (let i = 1; i < SMALL; i++) if (this.patches[i] !== this.under && (q === this.under || this.patches[i].melt > q.melt)) q = this.patches[i];
    }
    this.n++;
    Object.assign(q, { x, z, r, turn: (this.n * 2.4) % 6.283, flip: this.n % 2 ? 1 : -1, age: -(o.wait ?? 0), quick: o.quick, reach: o.reach, melt: 0, melts: o.melts });
    this.drape(q, ground);
    return q;
  }

  /** Every frame. (Null: she isn't there to be seen, nor's it.) */
  update(dt: number, m: Tread | null, ground: (x: number, z: number) => number) {
    this.own.uT.value += dt;
    const s = this.size;
    if (m) {
      const landed = Math.floor(m.phase) !== this.last;
      this.last = Math.floor(m.phase);
      const stood = !m.off && m.speed < 0.35;
      if (m.great > this.great + 1 && !m.off) this.lay(m.x, m.z, THUMPS[this.age] * 0.9, { great: true, quick: 4.5, reach: 1.3, melts: 1.1, wait: THUMP_AT }, ground);
      this.great = m.great;
      // She's gone from it.
      if (this.under && (m.off || Math.hypot(m.x - this.under.x, m.z - this.under.z) > 0.5 * s)) this.under = null;
      if (stood && !this.under) this.under = this.lay(m.x, m.z, s * 1.12, { quick: 0.9, reach: 1.3, melts: 2.2 }, ground);
      else if (landed && !m.off && !stood && !this.under) this.lay(m.x, m.z, s * (0.48 + 0.06 * (this.n % 3)), { quick: 5, reach: 1.3, melts: 1.3 }, ground);
    } else this.under = null;
    let any = false;
    this.patches.forEach((q, i) => {
      if (q.melt < 1) {
        q.age += dt;
        // (Under her, it stays; the great one, as long as her spires do; the rest, till they've run out.)
        if (q !== this.under && q.age > (i === SMALL ? 1.3 : 0.45)) q.melt = Math.min(1, q.melt + dt / q.melts);
        any = true;
      }
      const run = q.age <= 0 || q.melt >= 1 ? 0 : q.reach * (1 - Math.exp(-q.quick * q.age));
      this.how[i].set(run, q.melt, 0.72 + 0.14 * this.age, i * 0.37);
    });
    // One of them a frame: is the ground still where it was?
    const q = this.patches[(this.turns = (this.turns + 1) % ALL)];
    if (q.melt < 1 && Math.abs(this.lies(q, ground) - q.lay) > 0.05) this.drape(q, ground);
    this.mesh.visible = any && !!m;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

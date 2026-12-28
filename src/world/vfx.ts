/* Spell effects: glowing particles (sparks, embers, frost glitter, smoke), jagged lightning, and shock rings. One pool
   of particles drawn in a single call; the scene emits into it from what the sim's missiles and bursts are doing. */
import * as THREE from 'three';
import { GLOW_PASS, GLOW_SHRINK } from './post';

const MAX = 900;

/** A soft round dot, bright in the middle. */
function dotTexture(): THREE.DataTexture {
  const n = 32;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const d = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
      const a = Math.max(0, 1 - d);
      const v = Math.round(255 * Math.pow(a, 1.6));
      data.set([255, 255, 255, v], (y * n + x) * 4);
    }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export interface Emit {
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  /** Random spread added to the velocity, each way. */
  spread?: number;
  life: number;
  size: number;
  /** Size at the end, as a share of the start (default 0.2: shrinks away). */
  grow?: number;
  color: THREE.Color | string;
  /** Fades toward this colour over its life (embers going dark). */
  fadeTo?: THREE.Color | string;
  alpha?: number;
  gravity?: number;
  drag?: number;
  /** Additive (glows) or not (smoke, dust). */
  glow?: boolean;
}

export class Particles {
  readonly points: THREE.Points;
  readonly smoke: THREE.Points;
  private sets: ParticleSet[];
  private color = new THREE.Color();
  private fade = new THREE.Color();

  constructor() {
    const tex = dotTexture();
    const glowSet = new ParticleSet(tex, true);
    const smokeSet = new ParticleSet(tex, false);
    this.points = glowSet.points;
    this.smoke = smokeSet.points;
    this.sets = [glowSet, smokeSet];
  }

  /** Pixels per unit size at distance 1 (set when the view's size changes). */
  setScale(pixelsHigh: number, fov: number) {
    const s = pixelsHigh / (2 * Math.tan((fov * Math.PI) / 360));
    for (const set of this.sets) set.mat.uniforms.uScale.value = s;
  }

  emit(e: Emit, count = 1) {
    const set = this.sets[e.glow === false ? 1 : 0];
    this.color.set(e.color);
    this.fade.set(e.fadeTo ?? e.color);
    const sp = e.spread ?? 0;
    for (let n = 0; n < count; n++) {
      const i = set.take();
      const o = i * 3;
      set.pos[o] = e.x;
      set.pos[o + 1] = e.y;
      set.pos[o + 2] = e.z;
      set.vel[o] = (e.vx ?? 0) + (Math.random() * 2 - 1) * sp;
      set.vel[o + 1] = (e.vy ?? 0) + (Math.random() * 2 - 1) * sp;
      set.vel[o + 2] = (e.vz ?? 0) + (Math.random() * 2 - 1) * sp;
      set.c0[o] = this.color.r;
      set.c0[o + 1] = this.color.g;
      set.c0[o + 2] = this.color.b;
      set.c1[o] = this.fade.r;
      set.c1[o + 1] = this.fade.g;
      set.c1[o + 2] = this.fade.b;
      const life = e.life * (0.75 + Math.random() * 0.5);
      set.life[i] = life;
      set.maxLife[i] = life;
      set.size0[i] = e.size * (0.8 + Math.random() * 0.4);
      set.grow[i] = e.grow ?? 0.2;
      set.alpha0[i] = e.alpha ?? 1;
      set.gravity[i] = e.gravity ?? 0;
      set.drag[i] = e.drag ?? 0;
    }
  }

  /** A burst outward from a point. */
  burst(x: number, y: number, z: number, count: number, speed: number, e: Omit<Emit, 'x' | 'y' | 'z'>) {
    for (let n = 0; n < count; n++) {
      // A random direction, a little upward.
      const u = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(1 - u * u);
      const s = speed * (0.4 + Math.random() * 0.6);
      this.emit({ ...e, x, y, z, vx: Math.cos(a) * r * s, vy: Math.abs(u) * s * 0.8 + speed * 0.15, vz: Math.sin(a) * r * s });
    }
  }

  /** A ring flung outward along the ground. */
  ring(x: number, y: number, z: number, count: number, speed: number, e: Omit<Emit, 'x' | 'y' | 'z'>) {
    for (let n = 0; n < count; n++) {
      const a = (n / count) * Math.PI * 2 + Math.random() * 0.2;
      this.emit({ ...e, x, y, z, vx: Math.cos(a) * speed, vy: (e.vy ?? 0) + Math.random() * 0.6, vz: Math.sin(a) * speed });
    }
  }

  update(dt: number) {
    for (const set of this.sets) set.update(dt);
  }

  dispose() {
    for (const set of this.sets) {
      set.points.geometry.dispose();
      set.mat.dispose();
    }
  }
}

class ParticleSet {
  readonly points: THREE.Points;
  readonly mat: THREE.ShaderMaterial;
  pos = new Float32Array(MAX * 3);
  vel = new Float32Array(MAX * 3);
  c0 = new Float32Array(MAX * 3);
  c1 = new Float32Array(MAX * 3);
  life = new Float32Array(MAX);
  maxLife = new Float32Array(MAX);
  size0 = new Float32Array(MAX);
  grow = new Float32Array(MAX);
  alpha0 = new Float32Array(MAX);
  gravity = new Float32Array(MAX);
  drag = new Float32Array(MAX);
  private next = 0;
  private colorOut = new Float32Array(MAX * 4);
  private sizeOut = new Float32Array(MAX);
  private posOut = new Float32Array(MAX * 3);
  private geo: THREE.BufferGeometry;

  constructor(tex: THREE.Texture, additive: boolean) {
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.posOut, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('tint', new THREE.BufferAttribute(this.colorOut, 4).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('size', new THREE.BufferAttribute(this.sizeOut, 1).setUsage(THREE.DynamicDrawUsage));
    this.geo.setDrawRange(0, 0);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: tex }, uScale: { value: 600 }, uGlowPass: GLOW_PASS, uGlowShrink: GLOW_SHRINK },
      vertexShader: `
        attribute float size;
        attribute vec4 tint;
        uniform float uScale;
        uniform float uGlowPass;
        uniform float uGlowShrink;
        varying vec4 vTint;
        void main() {
          vTint = tint;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          // (In the glow, drawn smaller than the screen, a point shrinks with it.)
          float k = mix(1.0, uGlowShrink, uGlowPass);
          gl_PointSize = clamp(size * uScale * k / max(0.1, -mv.z), 0.0, 256.0 * k);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform sampler2D map;
        uniform float uGlowPass;
        varying vec4 vTint;
        void main() {
          float a = texture2D(map, gl_PointCoord).a * vTint.a;
          a *= mix(1.0, a * a, uGlowPass);
          if (a < 0.01) discard;
          gl_FragColor = vec4(vTint.rgb, a);
        }`,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = additive ? 3 : 2;
  }

  take(): number {
    // The next free one, else the oldest-started.
    for (let k = 0; k < MAX; k++) {
      const i = (this.next + k) % MAX;
      if (this.life[i] <= 0) {
        this.next = (i + 1) % MAX;
        return i;
      }
    }
    const i = this.next;
    this.next = (i + 1) % MAX;
    return i;
  }

  update(dt: number) {
    let n = 0;
    const { pos, vel, posOut, colorOut, sizeOut } = this;
    for (let i = 0; i < MAX; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      if (this.life[i] <= 0) continue;
      const o = i * 3;
      const k = Math.max(0, 1 - this.drag[i] * dt);
      vel[o] *= k;
      vel[o + 1] = vel[o + 1] * k - this.gravity[i] * dt;
      vel[o + 2] *= k;
      pos[o] += vel[o] * dt;
      pos[o + 1] += vel[o + 1] * dt;
      pos[o + 2] += vel[o + 2] * dt;
      const t = 1 - this.life[i] / this.maxLife[i];
      posOut[n * 3] = pos[o];
      posOut[n * 3 + 1] = pos[o + 1];
      posOut[n * 3 + 2] = pos[o + 2];
      colorOut[n * 4] = this.c0[o] + (this.c1[o] - this.c0[o]) * t;
      colorOut[n * 4 + 1] = this.c0[o + 1] + (this.c1[o + 1] - this.c0[o + 1]) * t;
      colorOut[n * 4 + 2] = this.c0[o + 2] + (this.c1[o + 2] - this.c0[o + 2]) * t;
      // Pops in, then fades out.
      colorOut[n * 4 + 3] = this.alpha0[i] * Math.min(1, t * 8) * (1 - t * t);
      sizeOut[n] = this.size0[i] * (1 + (this.grow[i] - 1) * t);
      n++;
    }
    this.geo.setDrawRange(0, n);
    for (const name of ['position', 'tint', 'size']) {
      const a = this.geo.getAttribute(name) as THREE.BufferAttribute;
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * a.itemSize);
      a.needsUpdate = true;
    }
  }
}

/** Lightning: a forked channel between two points. The main channel is midpoint-displaced sideways (never along its
    length), so it reads as one crooked line, not a scribble; two or three thinner forks split off it and die out. Each
    channel is one ribbon turned to the eye, white-hot down the middle and its glow dying away to nothing on either side.
    Its lengths are mitred into each other where it bends (so each is told where the ones before and after it go): there's
    no end of one to be seen, nor two of them laid over each other. A sky full of it is a single draw call. */
/** How far out its glow goes, in half-widths of the bright part of it. */
const HALO = 7;
/** Numbers to a length of it. */
const ROW = 17;
const BOLT_VERT = `
attribute vec3 aBefore, aFrom, aTo, aAfter, aGlow;
attribute vec2 aWide;
varying vec3 vGlow;
varying float vOff;
void main() {
  vec3 p0 = (modelViewMatrix * vec4(aBefore, 1.0)).xyz, p1 = (modelViewMatrix * vec4(aFrom, 1.0)).xyz;
  vec3 p2 = (modelViewMatrix * vec4(aTo, 1.0)).xyz, p3 = (modelViewMatrix * vec4(aAfter, 1.0)).xyz;
  bool end = position.y > 0.5;
  vec3 at = end ? p2 : p1;
  vec3 own = cross(p2 - p1, at), next = end ? cross(p3 - p2, at) : cross(p1 - p0, at);
  own = length(own) > 1e-6 ? normalize(own) : vec3(1.0, 0.0, 0.0);
  next = length(next) > 1e-6 ? normalize(next) : own;
  // (Round a hairpin it isn't let run out to a spike.)
  vec3 mid = own + next;
  mid = length(mid) > 0.3 ? normalize(mid) : own;
  float out1 = min(1.7, 1.0 / max(0.1, dot(mid, own)));
  // (Never finer than can be drawn, or far off it breaks up into dashes.)
  float w = end ? aWide.y : aWide.x;
  float wide = max(w, 0.0017 * -at.z / projectionMatrix[1][1]);
  vOff = position.x;
  vGlow = aGlow;
  gl_Position = projectionMatrix * vec4(at + mid * out1 * position.x * wide * ${HALO.toFixed(1)}, 1.0);
}`;
const BOLT_FRAG = `
varying vec3 vGlow;
varying float vOff;
void main() {
  float y = abs(vOff) * ${HALO.toFixed(1)};
  float core = 1.0 - smoothstep(0.45, 1.25, y);
  float out1 = 1.0 - abs(vOff);
  float strong = max(vGlow.r, max(vGlow.g, vGlow.b));
  vec3 c = vGlow * (0.95 * out1 * out1 * out1 + 0.5 * exp(-y * 1.1)) + mix(vGlow, vec3(strong), 0.75) * 1.3 * core;
  gl_FragColor = vec4(c, 1.0);
}`;

export class Bolts {
  readonly group = new THREE.Group();
  private mesh: THREE.Mesh;
  private used = 0;
  private geo = new THREE.InstancedBufferGeometry();
  private mat = new THREE.ShaderMaterial({ vertexShader: BOLT_VERT, fragmentShader: BOLT_FRAG, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  /** For each length of it: where the one before starts, its own two ends, where the one after stops; how wide at either end; its colour. */
  private data: THREE.InstancedInterleavedBuffer;
  private tints = new Map<string, THREE.Color>();
  private pts: number[] = [];
  private tmp: number[] = [];

  constructor(private size = 8192) {
    const { geo } = this;
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    this.data = new THREE.InstancedInterleavedBuffer(new Float32Array(size * ROW), ROW, 1);
    this.data.setUsage(THREE.DynamicDrawUsage);
    let at = 0;
    for (const [name, n] of [['aBefore', 3], ['aFrom', 3], ['aTo', 3], ['aAfter', 3], ['aWide', 2], ['aGlow', 3]] as const) {
      geo.setAttribute(name, new THREE.InterleavedBufferAttribute(this.data, n, at));
      at += n;
    }
    geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.visible = false;
    this.group.add(this.mesh);
  }

  begin() {
    this.used = 0;
  }

  /** The same way, with its corners cut off (`times` over): it's crooked, but it's never a row of straight sticks. */
  private rounded(p: readonly number[], closed: boolean, times: number) {
    let from = p.slice();
    for (let l = 0; l < times; l++) {
      const out: number[] = [];
      const n = from.length / 3 - 1;
      if (!closed) out.push(from[0], from[1], from[2]);
      for (let i = 0; i < n; i++) {
        const o = i * 3;
        // (The very ends of it stay where they are.)
        for (const k of [0.25, 0.75]) if (closed || (i || k > 0.5) && (i < n - 1 || k < 0.5) || n === 1) for (let q = 0; q < 3; q++) out.push(from[o + q] + (from[o + 3 + q] - from[o + q]) * k);
      }
      if (closed) out.push(out[0], out[1], out[2]);
      else out.push(from[n * 3], from[n * 3 + 1], from[n * 3 + 2]);
      from = out;
    }
    return from;
  }

  /** The whole of a channel, point by point: drawn out fine where it ends (`from` and `to`: how wide it is at either end of it, a share of `w`). */
  private ribbon(p: number[], w: number, from: number, to: number, glow: THREE.Color, f: number, dim: number, closed = false) {
    const n = p.length / 3 - 1;
    const a = this.data.array as Float32Array;
    // (Up to its full width over the first of it, and down again over the last.)
    const wide = (i: number) => w * (from + (to - from) * (i / n)) * (closed ? 1 : i === 0 ? 0.55 : i === n ? 0.3 : 1);
    for (let i = 0; i < n && this.used < this.size; i++) {
      let o = this.used++ * ROW;
      for (const k of [i > 0 ? i - 1 : closed ? n - 1 : 0, i, i + 1, i + 2 > n ? (closed ? 1 : n) : i + 2]) {
        a[o++] = p[k * 3];
        a[o++] = p[k * 3 + 1];
        a[o++] = p[k * 3 + 2];
      }
      a[o++] = wide(i);
      a[o++] = wide(i + 1);
      const bright = f * (1 - dim * (i / n));
      a[o++] = glow.r * bright;
      a[o++] = glow.g * bright;
      a[o++] = glow.b * bright;
    }
  }

  /** Fill this.pts with a crooked path from a to b: midpoint displacement, sideways only, halving each level. */
  private path(x: number, y: number, z: number, x2: number, y2: number, z2: number, levels: number, rough: number, rnd: () => number) {
    let pts = this.pts;
    pts.length = 0;
    pts.push(x, y, z, x2, y2, z2);
    const dx = x2 - x, dy = y2 - y, dz = z2 - z;
    const len = Math.hypot(dx, dy, dz) || 1;
    const ux = dx / len, uy = dy / len, uz = dz / len;
    // Two sideways axes.
    let px = -uz, py = 0, pz = ux;
    if (Math.abs(uy) > 0.9) { px = 1; py = 0; pz = 0; }
    const pl = Math.hypot(px, py, pz) || 1;
    px /= pl; py /= pl; pz /= pl;
    const qx = uy * pz - uz * py, qy = uz * px - ux * pz, qz = ux * py - uy * px;
    let amp = len * rough;
    for (let l = 0; l < levels; l++) {
      const out = this.tmp;
      out.length = 0;
      for (let i = 0; i + 3 < pts.length; i += 3) {
        out.push(pts[i], pts[i + 1], pts[i + 2]);
        const r1 = rnd() * amp, r2 = rnd() * amp;
        out.push((pts[i] + pts[i + 3]) / 2 + px * r1 + qx * r2, (pts[i + 1] + pts[i + 4]) / 2 + py * r1 + qy * r2, (pts[i + 2] + pts[i + 5]) / 2 + pz * r1 + qz * r2);
      }
      out.push(pts[pts.length - 3], pts[pts.length - 2], pts[pts.length - 1]);
      this.tmp = pts;
      this.pts = pts = out;
      amp *= 0.5;
    }
    return pts;
  }

  /** One forked bolt from (x,y,z) to (x2,y2,z2). `seed` picks the shape; change it to re-strike. */
  draw(x: number, y: number, z: number, x2: number, y2: number, z2: number, color: string, width: number, seed: number, fade: number) {
    let s = seed;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return (s / 2147483647) * 2 - 1;
    };
    let glow = this.tints.get(color);
    if (!glow) this.tints.set(color, (glow = new THREE.Color(color)));
    const f = Math.max(0, Math.min(1, fade));
    if (f <= 0.01) return;
    const len = Math.hypot(x2 - x, y2 - y, z2 - z);
    const w = Math.max(0.018, width * 0.45);
    const levels = len > 24 ? 6 : len > 12 ? 5 : len > 6 ? 4 : len > 2 ? 3 : 2;
    const main = this.path(x, y, z, x2, y2, z2, levels, 0.16, rnd).slice();
    const count = main.length / 3;
    this.ribbon(this.rounded(main, false, 1), w * 0.5, 1, 1, glow, f, 0);
    // Forks: off a point on the main channel, out at an angle, a third to half as long, thinner and dimmer.
    if (len < 1.5) return;
    const forks = 1 + Math.floor((rnd() * 0.5 + 0.5) * 2.5);
    for (let k = 0; k < forks; k++) {
      const at = 1 + Math.floor((rnd() * 0.5 + 0.5) * (count - 3));
      const ox = main[at * 3], oy = main[at * 3 + 1], oz = main[at * 3 + 2];
      const fl = len * (0.22 + 0.2 * (rnd() * 0.5 + 0.5));
      const dirx = (x2 - x) / len + rnd() * 0.9, diry = (y2 - y) / len + rnd() * 0.9, dirz = (z2 - z) / len + rnd() * 0.9;
      const dl = Math.hypot(dirx, diry, dirz) || 1;
      const br = this.path(ox, oy, oz, ox + (dirx / dl) * fl, oy + (diry / dl) * fl, oz + (dirz / dl) * fl, 3, 0.2, rnd);
      this.ribbon(this.rounded(br, false, 1), w * 0.5, 0.65, 0.2, glow, f * 0.75, 0.55);
    }
  }

  /** One unbroken channel of it by way of all of `p` (x, y, z, x, y, z...), round and back to the first of them if it's `closed`: it whips round
   *  each as it comes to it, there's never a corner, and here and there it forks on the way it was going. `end`: how wide and how bright it is
   *  by the last of it, a share of what it is at the first. `rough`: how crooked. */
  vein(p: readonly number[], closed: boolean, color: string, width: number, seed: number, fade: number, rough: number, end: number, forks: number) {
    const n = p.length / 3;
    const f = Math.max(0, Math.min(1, fade));
    if (n < 2 || f <= 0.01) return;
    let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return (s / 2147483647) * 2 - 1;
    };
    let glow = this.tints.get(color);
    if (!glow) this.tints.set(color, (glow = new THREE.Color(color)));
    const w = Math.max(0.018, width * 0.45) * 0.5;
    const at = (i: number, k: number) => p[(closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))) * 3 + k];
    const far = (i: number) => Math.hypot(at(i + 1, 0) - at(i, 0), at(i + 1, 1) - at(i, 1), at(i + 1, 2) - at(i, 2));
    // How it's going as it passes each of them: never so fast that it swings out wide of the next.
    const go = (i: number, out: number[]) => {
      const [x, y, z] = [at(i + 1, 0) - at(i - 1, 0), at(i + 1, 1) - at(i - 1, 1), at(i + 1, 2) - at(i - 1, 2)];
      const l = Math.hypot(x, y, z) || 1;
      const k = Math.min(0.5, (1.1 * Math.min(far(i - 1) || far(i), far(i) || far(i - 1))) / l);
      out[0] = x * k;
      out[1] = y * k;
      out[2] = z * k;
    };
    const legs = closed ? n : n - 1;
    const line: number[] = [];
    const branches: number[] = [];
    const a = [0, 0, 0];
    const b = [0, 0, 0];
    for (let i = 0; i < legs; i++) {
      go(i, a);
      go(i + 1, b);
      const long = far(i);
      const many = 8;
      const bend = long * rough;
      for (let j = 0; j < many; j++) {
        const k = j / many;
        const [k2, k3] = [k * k, k * k * k];
        const [h0, h1, h2, h3] = [2 * k3 - 3 * k2 + 1, k3 - 2 * k2 + k, 3 * k2 - 2 * k3, k3 - k2];
        for (let q = 0; q < 3; q++) line.push(h0 * at(i, q) + h1 * a[q] + h2 * at(i + 1, q) + h3 * b[q] + (j ? rnd() * bend * (j % 3 ? 0.5 : 1) : rnd() * bend * 0.3));
      }
      if (i && rnd() * 0.5 + 0.5 < forks) branches.push(line.length - many * 3 + 3 * Math.floor((rnd() * 0.5 + 0.5) * 6), long * (0.3 + 0.25 * (rnd() * 0.5 + 0.5)));
    }
    if (closed) line.push(line[0], line[1], line[2]);
    else line.push(at(n - 1, 0), at(n - 1, 1), at(n - 1, 2));
    const all = line.length / 3 - 1;
    this.ribbon(this.rounded(line, closed, 2), w, 1, end, glow, f, 1 - end, closed);
    for (let i = 0; i < branches.length; i += 2) {
      // (On the way it was going, and off to one side.)
      const o = branches[i];
      const l = branches[i + 1];
      const [x, y, z] = [line[o], line[o + 1], line[o + 2]];
      const q = Math.max(0, o - 6);
      const [dx, dy, dz] = [x - line[q], y - line[q + 1], z - line[q + 2]];
      const d = Math.hypot(dx, dy, dz) || 1;
      const [ex, ey, ez] = [dx / d + rnd() * 0.75, dy / d + rnd() * 0.75, dz / d + rnd() * 0.75];
      const e = Math.hypot(ex, ey, ez) || 1;
      const lit = 1 - (1 - end) * (o / 3 / all);
      const br = this.path(x, y, z, x + (ex / e) * l, y + (ey / e) * l, z + (ez / e) * l, 3, 0.18, rnd);
      this.ribbon(this.rounded(br, false, 2), w * lit, 0.6, 0.15, glow, f * lit * 0.8, 0.7);
    }
  }

  end() {
    this.mesh.visible = this.used > 0;
    this.geo.instanceCount = this.used;
    if (!this.used) return;
    this.data.clearUpdateRanges();
    this.data.addUpdateRange(0, this.used * ROW);
    this.data.needsUpdate = true;
  }

  dispose() {
    this.geo.dispose();
    this.mat.dispose();
  }
}

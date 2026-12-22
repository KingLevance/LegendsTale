/* The look of the hexagon shields (see lattice.ts): yours, plate or ball, and the enemy mages'. Every hexagon is a piece of
   its own, so a plate gathers out of the air, rings outward from a blow, cracks cell by cell, and flies apart; and all of
   them, everybody's, are drawn in one go. */
import * as THREE from 'three';
import { BALL, BALL_UP, Lattice, LATTICE_TIME, PLATE_OUT, Screen, SCREEN_BACK, screenUp } from './lattice';
import type { Sim } from './sim';

const MAX = 560;
const TAU = Math.PI * 2;
const R3 = Math.sqrt(3);
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** A number of its own for each hexagon, the same every frame. */
const rnd = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Out fast, a touch past, and back. */
const snap = (k: number) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;

/** The cells of a plate: where each sits (in cells' own size), how far from its middle, and its number. */
interface Cell {
  x: number;
  y: number;
  d: number;
  n: number;
  /** Set a little off the rest: one of those that hang loose about its edge. */
  loose: boolean;
}
function comb(rings: number, keep: number, stray: number): Cell[] {
  const out: Cell[] = [];
  let n = 0;
  for (let q = -rings - 1; q <= rings + 1; q++)
    for (let r = -rings - 1; r <= rings + 1; r++) {
      const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
      n++;
      if (ring > rings + 1) continue;
      const loose = ring === rings + 1;
      if (ring === rings && rnd(n * 3.1) > keep) continue;
      if (loose && rnd(n * 5.7) > stray) continue;
      const x = 1.5 * q;
      const y = R3 * (r + q / 2);
      out.push({ x, y, d: Math.hypot(x, y), n, loose });
    }
  return out;
}
const PLATE = comb(3, 0.62, 0.22);
const SCREEN = comb(2, 0.6, 0.16);
const CELL = 0.225;

/** The ball: hexagons (and, where they must, a dozen near enough) over a sphere: the corners of a finely cut
    twenty-sided figure, each turned to sit against its neighbours. */
interface Facet {
  n: THREE.Vector3;
  /** Along one of its own corners. */
  u: THREE.Vector3;
  s: number;
}
function facets(): Facet[] {
  const pos = new THREE.IcosahedronGeometry(1, 3).attributes.position;
  const pts: THREE.Vector3[] = [];
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    if (!pts.some((p) => p.distanceToSquared(v) < 1e-4)) pts.push(v.clone());
  }
  return pts.map((n) => {
    const near = pts.filter((p) => p !== n).sort((a, b) => a.distanceToSquared(n) - b.distanceToSquared(n)).slice(0, 5);
    const gap = near.reduce((s, p) => s + p.distanceTo(n), 0) / near.length;
    // (A hexagon's corners lie halfway round between its neighbours.)
    const u = near[0].clone().addScaledVector(n, -near[0].dot(n)).normalize().applyAxisAngle(n, Math.PI / 6);
    return { n, u, s: gap / R3 };
  });
}

const material = () =>
  new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute vec4 iA; attribute vec3 iT;
      varying vec2 vP; varying vec4 vA; varying vec3 vT; varying float vF; varying vec3 vW; varying float vNear;
      void main() {
        vec4 w = instanceMatrix * vec4(position, 1.0);
        vec4 mv = modelViewMatrix * w;
        vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * vec3(0.0, 0.0, 1.0));
        vF = 1.0 - abs(dot(n, normalize(-mv.xyz)));
        // (Right up against the lens it thins away, not to fill the view.)
        vNear = smoothstep(0.7, 2.6, length(mv.xyz));
        vP = position.xy; vA = iA; vT = iT; vW = w.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vP; varying vec4 vA; varying vec3 vT; varying float vF; varying vec3 vW; varying float vNear;
      float crack(vec2 p, float s) {
        // Three jagged lines out from a point somewhere inside it.
        vec2 q = p - 0.35 * vec2(sin(s * 41.0), cos(s * 67.0));
        float r = length(q);
        float a = atan(q.y, q.x) + 0.35 * sin(r * 13.0 + s * 30.0) + s * 6.28;
        return 1.0 - smoothstep(0.015, 0.05, abs(sin(a * 1.5)) * r);
      }
      void main() {
        vec2 p = abs(vP);
        float d = max(p.y, p.x * 0.866 + p.y * 0.5) / 0.866;
        float line = smoothstep(0.86, 0.93, d) * (1.0 - 0.35 * smoothstep(0.97, 1.0, d));
        float glow = vA.x; float seed = vA.z;
        // A sheen that slides with the eye and the hour: blue, violet, a little green.
        float ph = seed * 1.7 + vF * 2.6 + (vW.x + vW.y * 1.4 + vW.z) * 0.55 + uTime * 0.7;
        vec3 sheen = mix(vec3(0.16, 0.42, 1.0), vec3(0.52, 0.24, 1.0), 0.5 + 0.5 * sin(ph));
        sheen = mix(sheen, vec3(0.2, 1.0, 0.66), 0.55 * smoothstep(0.45, 1.0, sin(ph * 0.73 + 1.9)));
        sheen = mix(sheen, vT, 0.45);
        float inner = 0.13 + 0.4 * pow(d, 4.0) + 0.3 * vF * vF;
        float cr = vA.y > 0.02 ? crack(vP, seed) * step(fract(seed * 7.31) * 0.85, vA.y) : 0.0;
        vec3 edge = mix(vT, vec3(1.0), 0.62);
        vec3 col = sheen * inner * (0.75 + 1.7 * glow) + edge * line * (0.85 + 1.1 * glow) + vec3(1.0) * cr * 0.9 + vT * glow * 0.32;
        float cover = clamp(inner * 0.5 + line * 0.75 + cr * 0.8 + glow * 0.22, 0.0, 1.0);
        gl_FragColor = vec4(col, cover) * vA.w * (0.12 + 0.88 * vNear);
      }`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });

const MINE = new THREE.Color('#8fe6ff');
const THEIRS = new THREE.Color('#ff8fae');

export class LatticeView {
  readonly mesh: THREE.InstancedMesh;
  private mat = material();
  private a = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
  private t = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3);
  private n = 0;
  private ball: Facet[] | null = null;
  private clock = 0;

  constructor() {
    const geo = new THREE.CircleGeometry(1, 6);
    geo.setAttribute('iA', this.a);
    geo.setAttribute('iT', this.t);
    this.a.setUsage(THREE.DynamicDrawUsage);
    this.t.setUsage(THREE.DynamicDrawUsage);
    this.mesh = new THREE.InstancedMesh(geo, this.mat, MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.count = 0;
    this.mesh.visible = false;
  }

  /** One hexagon: its middle, the way it faces (nx,ny,nz: of length 1), the way one corner points (roughly), its size,
      and how lit, cracked and solid it is. */
  private put(x: number, y: number, z: number, nx: number, ny: number, nz: number, ux: number, uy: number, uz: number, s: number, glow: number, crack: number, seed: number, alpha: number, tint: THREE.Color) {
    if (this.n >= MAX || alpha < 0.01 || s < 0.004) return;
    const i = this.n++;
    // (The corner's way squared up to the face's.)
    const k = ux * nx + uy * ny + uz * nz;
    ux -= nx * k;
    uy -= ny * k;
    uz -= nz * k;
    const l = Math.hypot(ux, uy, uz) || 1;
    ux /= l;
    uy /= l;
    uz /= l;
    const m = this.mesh.instanceMatrix.array as Float32Array;
    const o = i * 16;
    m[o] = ux * s;
    m[o + 1] = uy * s;
    m[o + 2] = uz * s;
    m[o + 3] = 0;
    m[o + 4] = (ny * uz - nz * uy) * s;
    m[o + 5] = (nz * ux - nx * uz) * s;
    m[o + 6] = (nx * uy - ny * ux) * s;
    m[o + 7] = 0;
    m[o + 8] = nx * s;
    m[o + 9] = ny * s;
    m[o + 10] = nz * s;
    m[o + 11] = 0;
    m[o + 12] = x;
    m[o + 13] = y;
    m[o + 14] = z;
    m[o + 15] = 1;
    const a = this.a.array as Float32Array;
    a[i * 4] = glow;
    a[i * 4 + 1] = crack;
    a[i * 4 + 2] = seed;
    a[i * 4 + 3] = alpha;
    const t = this.t.array as Float32Array;
    t[i * 3] = tint.r;
    t[i * 3 + 1] = tint.g;
    t[i * 3 + 2] = tint.b;
  }

  /** A plate standing `out` from (x,y,z), turned to `yaw`: `age` since it came, `hit` since it was struck (and how hard),
      `gone` since it broke (< 0: it hasn't; `thrown`: as shards at whoever struck), `fade` how far it has melted away. */
  private plate(cells: Cell[], x: number, y: number, z: number, yaw: number, out: number, cell: number, key: number, o: { age: number; hit: number; force: number; crack: number; gone: number; thrown?: boolean; fade: number; alpha: number; tint: THREE.Color }) {
    for (const c of cells) {
      const r1 = rnd(c.n + key);
      const r2 = rnd(c.n * 1.7 + key + 3);
      const r3 = rnd(c.n * 2.3 + key + 7);
      const a = yaw + (c.x * cell) / out;
      const pitch = (c.y * cell) / out;
      const cp = Math.cos(pitch);
      let nx = Math.sin(a) * cp;
      let ny = Math.sin(pitch);
      let nz = Math.cos(a) * cp;
      const come = clamp01((o.age - c.d * 0.022 - r1 * 0.05) / 0.16);
      if (come <= 0) continue;
      const k = snap(come);
      // Rings going out from where it was struck; each cell pushed in as they pass.
      const w = c.d - o.hit * 15;
      const ring = o.hit < 0.7 ? Math.exp(-w * w * 0.35) * (1 - o.hit / 0.7) * (0.45 + 0.55 * o.force) : 0;
      let far = out + (1 - k) * (0.8 + r2) + (c.loose ? 0.16 + 0.05 * Math.sin(this.clock * 2 + r1 * 9) : 0) - ring * 0.13;
      let s = cell * 0.97 * (c.loose ? 0.7 : 1) * (0.35 + 0.65 * k);
      let alpha = o.alpha * come * (c.loose ? 0.75 : 1);
      let glow = ring * 1.3 + (1 - come) * 0.8 + 0.5 * Math.max(0, 1 - o.age / 0.35);
      let dx = 0;
      let dy = 0;
      let dz = 0;
      if (o.fade > 0) {
        // Its time is up: cell by cell from the edge in, they lift off and go out.
        const f = clamp01(o.fade * 1.8 - (1 - c.d / 6) * 0.8 * (0.6 + 0.4 * r1));
        far += f * 0.5;
        dy += f * 0.35;
        s *= 1 - 0.6 * f;
        alpha *= 1 - f;
      }
      if (o.gone >= 0) {
        const t = o.gone;
        const v = o.thrown ? 13 + r1 * 9 : 1.5 + r1 * 4;
        const side = (r2 - 0.5) * (o.thrown ? 3 : 7);
        dx = nx * v * t + Math.cos(a) * side * t;
        dz = nz * v * t - Math.sin(a) * side * t;
        dy += (o.thrown ? 0 : 1.5 + r3 * 3) * t - (o.thrown ? 0 : 7 * t * t) + ny * v * t;
        s *= 1 - 0.55 * clamp01(t / 0.7);
        alpha *= clamp01((0.75 - t) / 0.35);
        glow += Math.max(0, 1.2 - t * 5);
        // (Tumbling.)
        const spin = t * (6 + r3 * 14);
        const tx = Math.sin(spin + r1 * TAU);
        const ty = Math.cos(spin * 0.8 + r2 * TAU);
        const q = Math.min(1, t * 6);
        nx = nx * (1 - q) + tx * q;
        ny = ny * (1 - q) + ty * q;
        nz = nz * (1 - q) + 0.35 * q;
        const l = Math.hypot(nx, ny, nz) || 1;
        nx /= l;
        ny /= l;
        nz /= l;
      }
      this.put(x + Math.sin(a) * cp * far + dx, y + Math.sin(pitch) * far + dy, z + Math.cos(a) * cp * far + dz, nx, ny, nz, Math.cos(a), 0, -Math.sin(a), s, glow, o.crack, r3, alpha, o.tint);
    }
  }

  private shell(l: Lattice, now: number, x: number, y: number, z: number, yaw: number, faint: number) {
    const cells = (this.ball ??= facets());
    const gone = l.over !== undefined && l.broken ? now - l.over : -1;
    const shut = l.over !== undefined ? (l.broken ? 1 : 0) : l.shut;
    if (shut <= 0 || gone > 0.9) return;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    cells.forEach((c, i) => {
      const r1 = rnd(i);
      const r2 = rnd(i * 1.7 + 3);
      // It closes from the front round to the back.
      const from = Math.acos(Math.max(-1, Math.min(1, c.n.x * fx + c.n.z * fz))) / Math.PI;
      const come = clamp01((shut - from * 0.62 - r1 * 0.08) / 0.28);
      if (come <= 0) return;
      let glow = (1 - come) * 0.9;
      let push = 0;
      for (const q of l.knocks) {
        const t = now - q.at;
        if (t > 1.1) continue;
        const w = (Math.acos(Math.max(-1, Math.min(1, (c.n.x * Math.sin(q.yaw) + c.n.z * Math.cos(q.yaw)) * 0.985 + c.n.y * 0.17))) - t * 3.4) * 4.2;
        const g = Math.exp(-w * w) * (1 - t / 1.1) * (0.4 + 0.6 * q.force);
        glow += g * 1.4;
        push += g * 0.22;
      }
      const wave = 0.5 + 0.5 * Math.sin(now * 1.6 + c.n.y * 5 + r1 * 1.5);
      let far = BALL + (1 - snap(come)) * (1 + r2) - push;
      let s = c.s * BALL * 0.965 * (0.3 + 0.7 * come);
      // (Nearly out of mana, it gutters.)
      let alpha = come * (0.5 + 0.18 * wave) * (faint > 0 ? 1 - faint * 0.7 * (Math.sin(now * 31 + r1 * 20) > 0 ? 1 : 0) : 1);
      let nx = c.n.x;
      let ny = c.n.y;
      let nz = c.n.z;
      let dy = 0;
      if (gone >= 0) {
        far += gone * (2 + r1 * 4);
        dy = (r2 * 2.5 - 7 * gone) * gone;
        s *= 1 - 0.5 * gone;
        alpha = clamp01((0.9 - gone) / 0.5) * 0.9;
        glow = Math.max(0, 1 - gone * 4);
        const q = Math.min(1, gone * 4);
        nx = nx * (1 - q) + Math.sin(gone * 9 + r1 * TAU) * q;
        ny = ny * (1 - q) + Math.cos(gone * 8 + r2 * TAU) * q;
        nz = nz * (1 - q) + 0.4 * q;
        const k = Math.hypot(nx, ny, nz) || 1;
        nx /= k;
        ny /= k;
        nz /= k;
      }
      this.put(x + c.n.x * far, y + c.n.y * far + dy, z + c.n.z * far, nx, ny, nz, c.u.x, c.u.y, c.u.z, s, glow, faint, r2, alpha, MINE);
    });
  }

  private mine(l: Lattice, sim: Sim) {
    const p = sim.player;
    const now = sim.time;
    const age = now - l.cast;
    const over = l.over !== undefined ? now - l.over : 0;
    const x = p.x;
    const y = p.y + 1.2;
    const z = p.z;
    this.shell(l, now, x, p.y + BALL_UP, z, p.yaw, l.held && p.mana < 25 ? 1 - p.mana / 25 : 0);
    for (const q of l.plates) {
      const since = now - q.hit;
      const gone = q.broke >= 0 ? now - q.broke : -1;
      if (gone > 0.75 || since > 2) continue;
      this.plate(PLATE, x, y, z, q.yaw, PLATE_OUT, CELL, Math.round(q.born * 60) % 997, { age: now - q.born, hit: since, force: q.force, crack: 1 - q.hp / q.max, gone, thrown: q.thrown, fade: clamp01(Math.max((since - 1.4) / 0.6, over / 0.4)), alpha: 1 - 0.7 * l.shut, tint: MINE });
    }
    // One great hexagon before the hand as it's cast, which comes apart into the small ones that keep watch round you
    // (fewer as its time runs out).
    if (age < 0.5) {
      const k = clamp01(age / 0.14);
      const go = clamp01((age - 0.26) / 0.24);
      const fx = Math.sin(p.yaw);
      const fz = Math.cos(p.yaw);
      this.put(x + fx * 0.95, y + 0.45, z + fz * 0.95, fx, 0, fz, Math.cos(p.yaw), 0, -Math.sin(p.yaw), 0.62 * snap(k) * (1 + go * 0.5), 0.9 * (1 - k) + 0.6 * go, 0, 0.3, k * (1 - go), MINE);
    }
    const watch = Math.ceil((6 * Math.max(0, l.left)) / LATTICE_TIME);
    const up = clamp01((age - 0.2) / 0.3) * (1 - l.shut) * (1 - clamp01(over * 3));
    if (up > 0)
      for (let i = 0; i < watch; i++) {
        const a = (i / 6) * TAU + now * 0.9;
        const r = 0.95 * (0.3 + 0.7 * snap(up));
        const last = i === watch - 1 ? clamp01(((6 * l.left) / LATTICE_TIME - i) * 3) : 1;
        this.put(x + Math.sin(a) * r, y + 0.15 + 0.45 * Math.sin(now * 1.7 + i * 2.1), z + Math.cos(a) * r, Math.sin(a), 0.15, Math.cos(a), Math.cos(a), 0, -Math.sin(a), 0.12, 0.35, 0, i * 0.16, up * last * 0.95, MINE);
      }
  }

  private theirs(s: Screen, now: number, x: number, y: number, z: number, scale: number, key: number) {
    const gone = now - s.broke;
    const up = screenUp(s, now);
    if (!up && gone > 0.75) return;
    this.plate(SCREEN, x, y + 1.15 * scale, z, s.yaw, 1.05 * scale, 0.21 * scale, key % 997, { age: up ? now - Math.max(s.back, s.broke + SCREEN_BACK) : 9, hit: now - s.hit, force: s.force, crack: up ? 1 - s.hp / s.max : 1, gone: up ? -1 : gone, fade: 0, alpha: 0.62, tint: THEIRS });
  }

  update(sim: Sim, cam: THREE.Vector3, hidden: boolean) {
    this.n = 0;
    this.clock = sim.time;
    if (!hidden) {
      const l = sim.player.lattice;
      if (l) this.mine(l, sim);
      for (const u of sim.units) {
        if (!u.screen || u.state === 'dead' || u.down > 0 || u.air > 0.5) continue;
        const d = Math.hypot(u.x - cam.x, u.z - cam.z);
        if (d < 42) this.theirs(u.screen, sim.time, u.x, u.y, u.z, u.def.scale, u.uid);
      }
    }
    this.mesh.visible = this.n > 0;
    this.mesh.count = this.n;
    if (!this.n) return;
    this.mat.uniforms.uTime.value = sim.time;
    this.mesh.instanceMatrix.needsUpdate = this.a.needsUpdate = this.t.needsUpdate = true;
  }
}

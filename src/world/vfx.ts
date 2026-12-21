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

/** Lightning: a forked channel of soft glowing tubes between two points. The main channel is midpoint-displaced
    sideways (never along its length), so it reads as one crooked line, not a scribble; two or three thinner forks
    split off it and die out. Each piece is an instance of two tubes, a thin white-hot core and a wide soft glow whose
    edges fade with the view angle, so a sky full of lightning is still two draw calls. */
const WHITE = new THREE.Color('#ffffff');
const BOLT_VERT = `
varying vec3 vColor;
varying float vEdge;
void main() {
  vec4 p = vec4(position, 1.0);
  vec3 nr = normal;
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  nr = mat3(instanceMatrix) * nr;
  #endif
  vColor = vec3(1.0);
  #ifdef USE_INSTANCING_COLOR
  vColor = instanceColor;
  #endif
  vec4 mv = modelViewMatrix * p;
  vec3 n = normalize(normalMatrix * nr);
  vEdge = abs(dot(n, normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
}`;
const BOLT_FRAG = `
uniform float uPow;
varying vec3 vColor;
varying float vEdge;
void main() {
  gl_FragColor = vec4(vColor * pow(vEdge, uPow), 1.0);
}`;

export class Bolts {
  readonly group = new THREE.Group();
  private core: THREE.InstancedMesh;
  private halo: THREE.InstancedMesh;
  private used = 0;
  private size: number;
  private geo = new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1, true).rotateX(Math.PI / 2);
  private coreMat = new THREE.ShaderMaterial({ vertexShader: BOLT_VERT, fragmentShader: BOLT_FRAG, uniforms: { uPow: { value: 0.6 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  private haloMat = new THREE.ShaderMaterial({ vertexShader: BOLT_VERT, fragmentShader: BOLT_FRAG, uniforms: { uPow: { value: 2.2 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private at = new THREE.Object3D();
  private tint = new THREE.Color();
  private tints = new Map<string, THREE.Color>();
  private pts: number[] = [];
  private tmp: number[] = [];

  constructor(size = 1400) {
    this.size = size;
    const make = (mat: THREE.Material) => {
      const m = new THREE.InstancedMesh(this.geo, mat, size);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.renderOrder = 4;
      m.count = 0;
      m.setColorAt(0, this.tint.set('#ffffff'));
      m.instanceColor!.setUsage(THREE.DynamicDrawUsage);
      return m;
    };
    this.core = make(this.coreMat);
    this.halo = make(this.haloMat);
    this.group.add(this.halo, this.core);
  }

  begin() {
    this.used = 0;
  }

  private seg(ax: number, ay: number, az: number, bx: number, by: number, bz: number, w: number, glow: THREE.Color, f: number) {
    if (this.used >= this.size) return;
    const n = this.used++;
    this.a.set(ax, ay, az);
    this.b.set(bx, by, bz);
    const d = this.a.distanceTo(this.b);
    const at = this.at;
    at.position.copy(this.a).add(this.b).multiplyScalar(0.5);
    at.lookAt(this.b);
    at.scale.set(w, w, d + w * 0.3);
    at.updateMatrix();
    this.core.setMatrixAt(n, at.matrix);
    // The core is white-hot with a breath of the colour.
    this.core.setColorAt(n, this.tint.copy(glow).lerp(WHITE, 0.75).multiplyScalar(1.3 * f));
    at.scale.set(w * 7, w * 7, d + w * 3);
    at.updateMatrix();
    this.halo.setMatrixAt(n, at.matrix);
    this.halo.setColorAt(n, this.tint.copy(glow).multiplyScalar(0.7 * f));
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
    const levels = len > 6 ? 4 : len > 2 ? 3 : 2;
    const main = this.path(x, y, z, x2, y2, z2, levels, 0.16, rnd).slice();
    const count = main.length / 3;
    for (let i = 0; i + 3 < main.length; i += 3) this.seg(main[i], main[i + 1], main[i + 2], main[i + 3], main[i + 4], main[i + 5], w, glow, f);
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
      const nb = br.length / 3 - 1;
      for (let i = 0, j = 0; i + 3 < br.length; i += 3, j++) {
        const taper = 1 - j / nb;
        this.seg(br[i], br[i + 1], br[i + 2], br[i + 3], br[i + 4], br[i + 5], w * (0.25 + 0.4 * taper), glow, f * (0.35 + 0.4 * taper));
      }
    }
  }

  end() {
    for (const m of [this.core, this.halo]) {
      m.count = this.used;
      m.visible = this.used > 0;
      if (!this.used) continue;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
  }

  dispose() {
    this.geo.dispose();
    this.coreMat.dispose();
    this.haloMat.dispose();
    this.core.dispose();
    this.halo.dispose();
  }
}

/* Spell effects: glowing particles (sparks, embers, frost glitter, smoke), jagged lightning, and shock rings. One pool
   of particles drawn in a single call; the scene emits into it from what the sim's missiles and bursts are doing. */
import * as THREE from 'three';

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
      uniforms: { map: { value: tex }, uScale: { value: 600 } },
      vertexShader: `
        attribute float size;
        attribute vec4 tint;
        uniform float uScale;
        varying vec4 vTint;
        void main() {
          vTint = tint;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(size * uScale / max(0.1, -mv.z), 0.0, 256.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `
        uniform sampler2D map;
        varying vec4 vTint;
        void main() {
          float a = texture2D(map, gl_PointCoord).a * vTint.a;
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

/** Lightning: a chain of thin bright boxes between two points, kinked at random and re-kinked every few frames. Every
    piece of every bolt is one instance of two meshes (the white core, the coloured glow round it), so a sky full of
    lightning is two draw calls, not two for every piece. */
export class Bolts {
  readonly group = new THREE.Group();
  private core: THREE.InstancedMesh;
  private halo: THREE.InstancedMesh;
  private used = 0;
  private size: number;
  private geo = new THREE.BoxGeometry(1, 1, 1);
  private mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  private a = new THREE.Vector3();
  private b = new THREE.Vector3();
  private at = new THREE.Object3D();
  private tint = new THREE.Color();
  private tints = new Map<string, THREE.Color>();

  constructor(size = 320) {
    this.size = size;
    const make = () => {
      const m = new THREE.InstancedMesh(this.geo, this.mat, size);
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.frustumCulled = false;
      m.renderOrder = 4;
      m.count = 0;
      // (Each piece's colour, faded by hand: the light is added to what's behind it, so darker is fainter.)
      m.setColorAt(0, this.tint.set('#ffffff'));
      m.instanceColor!.setUsage(THREE.DynamicDrawUsage);
      return m;
    };
    this.core = make();
    this.halo = make();
    this.group.add(this.core, this.halo);
  }

  begin() {
    this.used = 0;
  }

  /** One crooked bolt from (x,y,z) to (x2,y2,z2). `seed` picks the kinks; change it to re-kink. */
  draw(x: number, y: number, z: number, x2: number, y2: number, z2: number, color: string, width: number, seed: number, fade: number) {
    const segs = 7;
    let px = x;
    let py = y;
    let pz = z;
    const len = Math.hypot(x2 - x, y2 - y, z2 - z);
    const jag = Math.min(1.4, len * 0.09);
    let s = seed;
    const rnd = () => {
      s = (s * 16807) % 2147483647;
      return (s / 2147483647) * 2 - 1;
    };
    let glow = this.tints.get(color);
    if (!glow) this.tints.set(color, (glow = new THREE.Color(color)));
    const f = Math.max(0, Math.min(1, fade));
    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      const off = i === segs ? 0 : jag;
      const nx = x + (x2 - x) * t + rnd() * off;
      const ny = y + (y2 - y) * t + rnd() * off;
      const nz = z + (z2 - z) * t + rnd() * off;
      if (this.used >= this.size) return;
      const n = this.used++;
      this.a.set(px, py, pz);
      this.b.set(nx, ny, nz);
      const d = this.a.distanceTo(this.b);
      const at = this.at;
      at.position.copy(this.a).add(this.b).multiplyScalar(0.5);
      at.lookAt(this.b);
      at.scale.set(width, width, d + width * 0.5);
      at.updateMatrix();
      this.core.setMatrixAt(n, at.matrix);
      this.core.setColorAt(n, this.tint.setScalar(f));
      at.scale.set(width * 4, width * 4, d + width * 2);
      at.updateMatrix();
      this.halo.setMatrixAt(n, at.matrix);
      this.halo.setColorAt(n, this.tint.copy(glow).multiplyScalar(0.55 * f));
      px = nx;
      py = ny;
      pz = nz;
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
    this.mat.dispose();
    this.core.dispose();
    this.halo.dispose();
  }
}

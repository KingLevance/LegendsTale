/* Cover breaking up. The sim says how hurt each tree, rock or wall is and when it breaks; this shows it: a shudder and
   flying chips when hit, then trees and pillars topple over and sink away, and stone and crystal burst into chunks that
   bounce and roll. Big blasts leave scorch marks on the ground. Cover right in front of the camera shrinks out of the
   way, so a tree behind you never fills the view. */
import * as THREE from 'three';
import type { Arena, Obstacle } from './arena';
import { Cover, paint, pebble } from './art';
import type { Particles } from './vfx';

const MAX_CHUNKS = 260;
const MAX_SCORCH = 18;
const TOPPLE = new Set<Obstacle['kind']>(['tree', 'pillar', 'cactus']);
const FALL_TIME = 0.9;
const LIE_TIME = 5;
const SINK_TIME = 1.5;

interface CoverState {
  o: Obstacle;
  hp: number;
  /** Seconds left of the shudder after a hit. */
  shake: number;
  /** Scene time it broke (-1 while standing). */
  brokeAt: number;
  landed: boolean;
  gone: boolean;
  /** 0 standing as usual .. 1 shrunk away, because it's between the camera and you. */
  ghost: number;
}

interface Chunk {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  axis: THREE.Vector3;
  angle: number;
  spin: number;
  size: number;
  life: number;
  maxLife: number;
}

/** A dark smudge, darkest in the middle, for scorch marks. */
function scorchTexture(): THREE.DataTexture {
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = (x + 0.5) / n - 0.5;
      const dy = (y + 0.5) / n - 0.5;
      const a = Math.atan2(dy, dx);
      // A ragged edge, so it doesn't look like a stamped circle.
      const edge = 0.42 + 0.05 * Math.sin(a * 5) + 0.03 * Math.sin(a * 11 + 1);
      const d = Math.hypot(dx, dy) / edge;
      const v = Math.max(0, 1 - d * d);
      data.set([30, 24, 22, Math.round(200 * v)], (y * n + x) * 4);
    }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

export class Rubble {
  readonly group = new THREE.Group();
  private states: CoverState[] = [];
  private chunks: Chunk[] = [];
  private chunkMesh: THREE.InstancedMesh;
  private scorches: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; age: number }[] = [];
  private nextScorch = 0;
  private m = new THREE.Matrix4();
  private m2 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3();
  private axis = new THREE.Vector3();
  private color = new THREE.Color();
  private scorchTex = scorchTexture();
  private scorchGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

  constructor(
    private cover: Cover,
    private arena: Arena,
    private particles: Particles,
  ) {
    for (const o of arena.obstacles) if (o.maxHp !== undefined) this.states.push({ o, hp: o.hp ?? o.maxHp, shake: 0, brokeAt: -1, landed: false, gone: false, ghost: 0 });
    this.chunkMesh = new THREE.InstancedMesh(pebble(0.5), paint('#ffffff'), MAX_CHUNKS);
    this.chunkMesh.castShadow = true;
    this.chunkMesh.frustumCulled = false;
    this.chunkMesh.count = 0;
    for (let i = 0; i < MAX_CHUNKS; i++) this.chunkMesh.setColorAt(i, this.color.set('#ffffff'));
    this.group.add(this.chunkMesh);
    for (let i = 0; i < MAX_SCORCH; i++) {
      const mat = new THREE.MeshBasicMaterial({ map: this.scorchTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const mesh = new THREE.Mesh(this.scorchGeo, mat);
      mesh.visible = false;
      mesh.renderOrder = 1;
      this.scorches.push({ mesh, mat, age: 99 });
      this.group.add(mesh);
    }
  }

  /** A burn on the ground where a blast went off, tilted to lie on the slope. */
  scorch(x: number, z: number, radius: number) {
    const sc = this.scorches[this.nextScorch];
    this.nextScorch = (this.nextScorch + 1) % MAX_SCORCH;
    const h = this.arena.heightAt;
    const e = 0.5;
    const n = this.v.set(h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e)).normalize();
    sc.mesh.quaternion.setFromUnitVectors(this.s.set(0, 1, 0), n);
    sc.mesh.rotateY(Math.random() * Math.PI * 2);
    sc.mesh.position.set(x, h(x, z) + 0.06, z);
    sc.mesh.scale.setScalar(radius * 2.2);
    sc.mesh.visible = true;
    sc.age = 0;
  }

  /** `wide`: in a special move's cutaway, cover right up to (and round) what the camera looks at steps aside too. */
  update(dt: number, clock: number, near: { x: number; z: number }, shake: (amount: number) => void, eye?: { x: number; z: number }, wide = false) {
    const ex = eye ? near.x - eye.x : 0;
    const ez = eye ? near.z - eye.z : 0;
    const el = Math.hypot(ex, ez) || 1;
    for (const st of this.states) {
      const o = st.o;
      if (st.gone) continue;
      // In the camera's way: close to it, or between it and you, not far out in front.
      let ghost = 0;
      if (eye) {
        const ox = o.x - eye.x;
        const oz = o.z - eye.z;
        const reach = (o.kind === 'tree' ? 1.5 * o.s : o.r) + 0.6;
        const along = (ox * ex + oz * ez) / el;
        const side = Math.abs(ox * ez - oz * ex) / el;
        // Tall things (trees, pillars) anywhere close to the camera loom over the view; low rocks and walls only matter in line.
        const close = Math.hypot(ox, oz) < reach + (o.h >= 2.5 ? 3 : 0.8);
        if (close || (along > -reach && along < (wide ? el + reach : Math.min(el - 1.2, 8)) && side < reach + 0.6)) ghost = 1;
      }
      const was = st.ghost;
      st.ghost += (ghost - st.ghost) * Math.min(1, dt * 10);
      if (st.ghost < 0.01 && ghost === 0) st.ghost = 0;
      const hp = o.hp ?? 0;
      if (hp < st.hp) {
        // Hit: a shudder, and chips flying off.
        const lost = st.hp - hp;
        st.hp = hp;
        st.shake = 0.35;
        const cols = this.cover.colors.get(o) ?? ['#999999'];
        const y = this.arena.heightAt(o.x, o.z) + Math.min(o.h, 2.5) * 0.6;
        this.particles.burst(o.x, y, o.z, Math.min(12, 3 + Math.round(lost / 12)), 5, { life: 0.6, size: 0.22, color: cols[cols.length - 1], gravity: 14, drag: 1, glow: false });
      }
      if (o.broken && st.brokeAt < 0) this.breakApart(st, clock, near, shake);
      if (st.shake > 0 || st.brokeAt >= 0 || st.ghost > 0 || was > 0) this.pose(st, dt, clock);
    }
    this.stepChunks(dt);
    for (const sc of this.scorches) {
      if (!sc.mesh.visible) continue;
      sc.age += dt;
      sc.mat.opacity = Math.max(0, Math.min(1, (16 - sc.age) / 4));
      if (sc.age > 16) sc.mesh.visible = false;
    }
  }

  private breakApart(st: CoverState, clock: number, near: { x: number; z: number }, shake: (amount: number) => void) {
    const o = st.o;
    st.brokeAt = clock;
    const cols = this.cover.colors.get(o) ?? ['#999999'];
    const g = this.arena.heightAt(o.x, o.z);
    const close = Math.hypot(o.x - near.x, o.z - near.z) < 25;
    if (TOPPLE.has(o.kind)) {
      // It tips over (see pose); a crack of splinters at the base as it goes.
      this.particles.burst(o.x, g + 0.6, o.z, 14, 4, { life: 0.7, size: 0.25, color: cols[0], gravity: 12, drag: 1, glow: false });
      return;
    }
    // Stone and crystal burst into chunks.
    this.hide(o);
    st.gone = true;
    const n = Math.round(Math.min(26, 8 + o.r * 7));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 3 + Math.random() * 6;
      this.addChunk(
        o.x + Math.cos(a) * o.r * 0.5,
        g + Math.random() * Math.max(0.6, o.h * 0.8),
        o.z + Math.sin(a) * o.r * 0.5,
        Math.cos(a) * sp,
        4 + Math.random() * 7,
        Math.sin(a) * sp,
        (0.35 + Math.random() * 0.5) * Math.min(1.6, o.s * (o.kind === 'wall' ? 1.2 : 1)),
        cols[i % cols.length],
      );
    }
    const crystal = o.kind === 'crystal';
    this.particles.burst(o.x, g + 0.8, o.z, crystal ? 30 : 16, crystal ? 8 : 3, crystal ? { life: 0.9, size: 0.4, color: '#ffffff', fadeTo: cols[0], drag: 2 } : { life: 1.6, size: 1.6 * o.s, grow: 2.2, color: '#d9d2c4', alpha: 0.5, gravity: -0.8, drag: 2, glow: false });
    if (close) shake(0.12);
  }

  /** Where each piece of an obstacle is now: shuddering, falling, lying, or sinking out of sight. */
  private pose(st: CoverState, dt: number, clock: number) {
    const o = st.o;
    const parts = this.cover.parts.get(o);
    if (!parts) return;
    st.shake = Math.max(0, st.shake - dt);
    const g = this.arena.heightAt(o.x, o.z);
    const dir = o.fallYaw ?? 0;
    const dx = Math.sin(dir);
    const dz = Math.cos(dir);
    let angle = 0;
    let sink = 0;
    if (st.brokeAt >= 0) {
      const t = clock - st.brokeAt;
      // Slow to start, quick at the end, with a small bounce on landing.
      angle = t < FALL_TIME ? (Math.PI / 2) * 0.94 * Math.pow(t / FALL_TIME, 2.2) : (Math.PI / 2) * (0.94 - 0.05 * Math.exp(-(t - FALL_TIME) * 9) * Math.sin((t - FALL_TIME) * 22));
      if (t >= FALL_TIME && !st.landed) {
        st.landed = true;
        this.landed(o, g, dx, dz);
      }
      if (t > FALL_TIME + LIE_TIME) sink = (t - FALL_TIME - LIE_TIME) / SINK_TIME;
      if (sink >= 1) {
        this.hide(o);
        st.gone = true;
        return;
      }
    } else {
      // A shudder: a quick small rock back and forth.
      angle = Math.sin(st.shake * 60) * st.shake * 0.12;
    }
    // Turn about the foot, towards the fall: about the level axis across it.
    this.axis.set(dz, 0, -dx).normalize();
    this.q.setFromAxisAngle(this.axis, angle);
    const k = Math.max(0.001, 1 - st.ghost);
    this.m2.compose(this.v.set(o.x, g - sink * (o.h + 1.5), o.z), this.q, this.s.set(k, k, k));
    this.m.makeTranslation(-o.x, -g, -o.z);
    this.m2.multiply(this.m);
    for (const p of parts) {
      this.m.copy(this.m2).multiply(p.base);
      p.mesh.setMatrixAt(p.index, this.m);
      p.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  /** A toppled tree hits the ground: leaves and dust. */
  private landed(o: Obstacle, g: number, dx: number, dz: number) {
    const cols = this.cover.colors.get(o) ?? ['#999999'];
    const reach = o.h * 0.75;
    const x = o.x + dx * reach;
    const z = o.z + dz * reach;
    const y = this.arena.heightAt(x, z) + 0.6;
    this.particles.burst(x, y, z, 22, 4, { life: 1.2, size: 0.32, color: cols[cols.length - 1], gravity: 5, drag: 2, glow: false });
    this.particles.burst(x, y, z, 8, 2, { life: 1.6, size: 1.6, grow: 2, color: '#d9d2c4', alpha: 0.4, gravity: -0.6, drag: 2, glow: false });
    void g;
  }

  private hide(o: Obstacle) {
    for (const p of this.cover.parts.get(o) ?? []) {
      p.mesh.setMatrixAt(p.index, this.m.makeScale(0, 0, 0));
      p.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private addChunk(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, color: string) {
    let i = this.chunks.length;
    if (i >= MAX_CHUNKS) {
      // Reuse the oldest.
      i = 0;
      for (let k = 1; k < this.chunks.length; k++) if (this.chunks[k].life < this.chunks[i].life) i = k;
    }
    const life = 4 + Math.random() * 2;
    const c: Chunk = { x, y, z, vx, vy, vz, axis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), angle: 0, spin: 4 + Math.random() * 8, size, life, maxLife: life };
    this.chunks[i] = c;
    this.chunkMesh.setColorAt(i, this.color.set(color));
    if (this.chunkMesh.instanceColor) this.chunkMesh.instanceColor.needsUpdate = true;
  }

  private stepChunks(dt: number) {
    const h = this.arena.heightAt;
    let n = 0;
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      c.life -= dt;
      c.vy -= 22 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      const floor = h(c.x, c.z) + c.size * 0.35;
      if (c.y < floor) {
        // Bounce, losing most of the speed, and roll to a stop.
        c.y = floor;
        c.vy = Math.abs(c.vy) > 2 ? -c.vy * 0.35 : 0;
        c.vx *= 0.6;
        c.vz *= 0.6;
        c.spin *= 0.6;
      }
      c.angle += c.spin * dt;
      // Shrinks away at the end.
      const k = c.life <= 0 ? 0 : Math.min(1, c.life / 0.8) * c.size;
      this.q.setFromAxisAngle(c.axis, c.angle);
      this.m.compose(this.v.set(c.x, c.y, c.z), this.q, this.s.set(k, k * 0.8, k));
      this.chunkMesh.setMatrixAt(i, this.m);
      if (c.life > 0) n = i + 1;
    }
    // Drop the finished ones off the end.
    while (this.chunks.length && this.chunks[this.chunks.length - 1].life <= 0) this.chunks.pop();
    this.chunkMesh.count = Math.max(n, this.chunks.length);
    this.chunkMesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.scorchTex.dispose();
    this.scorchGeo.dispose();
    this.chunkMesh.geometry.dispose();
    (this.chunkMesh.material as THREE.Material).dispose();
    this.scorches.forEach((s) => s.mat.dispose());
  }
}

/* Cover breaking up. The sim says how hurt each tree, rock or wall is and when it breaks; this shows it: a shudder and
   flying chips when hit, then trees and pillars topple over (a tree's leaves scatter as it lands), and stone and
   crystal burst into chunks that bounce and roll. Big blasts leave scorch marks on the ground. None of it is tidied
   away: the trunks, the rubble and the burns lie where they fell until the fight is over, so a field that's been
   fought over looks it. (Only the oldest give way, once there are more than the phone should draw.) Cover right in
   front of the camera shrinks out of the way, so a tree behind you never fills the view. */
import * as THREE from 'three';
import { Arena, Obstacle, TOPPLES } from './arena';
import { Cover, paint, pebble } from './art';
import type { Particles } from './vfx';

const MAX_CHUNKS = 320;
const MAX_SCORCH = 28;
/** What sinks into its own dust, and leaves a ruin. */
const SINKS = new Set<Obstacle['kind']>(['building', 'rampart']);
const FALL_TIME = 0.9;
const SINK_TIME = 1.15;
/** How long a felled tree's leaves take to scatter once it's down, and how long after landing it's left to lie. */
const BARE_TIME = 0.7;
const SETTLE_TIME = 1.2;

/** ...and how long what's put back takes to stand up again. */
const RISE_TIME = 1.7;

interface CoverState {
  o: Obstacle;
  hp: number;
  /** Seconds left of the shudder after a hit. */
  shake: number;
  /** Scene time it broke (-1 while standing). */
  brokeAt: number;
  landed: boolean;
  /** Burst into chunks: nothing of it left to draw. */
  gone: boolean;
  /** Fallen and still: it lies as it is from now on. */
  settled: boolean;
  /** 0 standing as usual .. 1 thinned (or shrunk) away, because it's between the camera and you. */
  ghost: number;
  /** Dust still to come up from where it's going down; how scorched it is; and until its next lick of flame. */
  puff: number;
  char: number;
  lick: number;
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
  /** Come to rest: it stays where it is. */
  still: boolean;
  /** How much of it's shown (0..1): what's lying right up against a cut's camera gets out of the way. */
  shown: number;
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
  private lane: { x: number; z: number; r: number; nx: number; nz: number } | null = null;
  private nextChunk = 0;
  private scorches: THREE.InstancedMesh;
  private nextScorch = 0;
  private scorchMat: THREE.MeshBasicMaterial;
  private m = new THREE.Matrix4();
  private m2 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private q2 = new THREE.Quaternion();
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
    // (What can't be broken but stands tall, a crag or a tent, is here only to step out of a special move's shots.)
    for (const o of arena.obstacles) if (!o.of && (o.maxHp !== undefined || o.h >= 2.5)) this.states.push({ o, hp: o.hp ?? o.maxHp ?? 0, shake: 0, brokeAt: -1, landed: false, gone: false, settled: false, ghost: 0, puff: 0, char: 0, lick: 0 });
    // (Rubble stays for the whole fight, so each piece is a plain one: a few dozen triangles, and no shadow of its own.)
    this.chunkMesh = new THREE.InstancedMesh(pebble(0.5, 1), paint('#ffffff'), MAX_CHUNKS);
    this.chunkMesh.receiveShadow = true;
    this.chunkMesh.frustumCulled = false;
    this.chunkMesh.count = 0;
    for (let i = 0; i < MAX_CHUNKS; i++) this.chunkMesh.setColorAt(i, this.color.set('#ffffff'));
    this.group.add(this.chunkMesh);
    // The burns: all of them one drawing.
    this.scorchMat = new THREE.MeshBasicMaterial({ map: this.scorchTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.scorches = new THREE.InstancedMesh(this.scorchGeo, this.scorchMat, MAX_SCORCH);
    this.scorches.count = 0;
    this.scorches.frustumCulled = false;
    this.scorches.renderOrder = 1;
    this.group.add(this.scorches);
  }

  /** A burn on the ground where a blast went off, tilted to lie on the slope. */
  scorch(x: number, z: number, radius: number) {
    const i = this.nextScorch;
    this.nextScorch = (i + 1) % MAX_SCORCH;
    const h = this.arena.heightAt;
    const e = 0.5;
    const n = this.v.set(h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e)).normalize();
    this.q.setFromUnitVectors(this.s.set(0, 1, 0), n);
    this.q.multiply(this.q2.setFromAxisAngle(this.s, Math.random() * Math.PI * 2));
    const size = radius * 2.2;
    this.scorches.setMatrixAt(i, this.m.compose(this.v.set(x, h(x, z) + 0.06, z), this.q, this.s.set(size, 1, size)));
    this.scorches.count = Math.max(this.scorches.count, i + 1);
    this.scorches.instanceMatrix.needsUpdate = true;
  }

  /** It's all put back (see `rebuild` in sim.ts): what's down stands up again out of the ground, and the pieces of it and
      the burns are gone. */
  private rebuild(clock: number) {
    for (const st of this.states) {
      if (st.brokeAt < 0 && st.hp === (st.o.hp ?? 0)) continue;
      if (st.brokeAt >= 0) this.rising.set(st, clock);
      const charred = st.char > 0;
      Object.assign(st, { hp: st.o.hp ?? 0, shake: 0, brokeAt: -1, landed: false, gone: false, settled: false, puff: 0, char: 0, lick: 0 });
      const p = this.cover.wrecks?.get(st.o);
      if (p) {
        p.mesh.setMatrixAt(p.index, this.m.makeScale(0, 0, 0));
        p.mesh.instanceMatrix.needsUpdate = true;
      }
      if (charred) for (const q of this.cover.parts.get(st.o) ?? []) q.mesh.setTint?.(q.index, this.color.setScalar(1));
    }
    this.chunks.length = 0;
    this.chunkMesh.count = 0;
    this.nextChunk = 0;
    this.scorches.count = 0;
    this.nextScorch = 0;
  }
  private rebuilt = 0;
  /** What's on its way up again, and since when. */
  private rising = new Map<CoverState, number>();

  /** `wide`: in a special move's cutaway, cover right up to (and round) what the camera looks at steps aside too. */
  update(dt: number, clock: number, near: { x: number; z: number }, shake: (amount: number) => void, eye?: { x: number; y: number; z: number }, wide = false) {
    const ex = eye ? near.x - eye.x : 0;
    const ez = eye ? near.z - eye.z : 0;
    const el = Math.hypot(ex, ez) || 1;
    if ((this.arena.rebuilt ?? 0) !== this.rebuilt) {
      this.rebuilt = this.arena.rebuilt ?? 0;
      this.rebuild(clock);
    }
    for (const st of this.states) {
      const o = st.o;
      if (st.gone) continue;
      // In the camera's way: close to it, or between it and you, not far out in front.
      let ghost = 0;
      if (eye && !st.settled && (wide || o.maxHp !== undefined)) {
        const ox = o.x - eye.x;
        const oz = o.z - eye.z;
        const reach = (o.kind === 'tree' ? 1.5 * o.s : o.r) + 0.6;
        const along = (ox * ex + oz * ez) / el;
        const side = Math.abs(ox * ez - oz * ex) / el;
        // Tall things (trees, pillars) anywhere close to the camera loom over the view; low rocks and walls only matter in line.
        const close = Math.hypot(ox, oz) < reach + (o.r > 2 ? 1 : o.h >= 2.5 ? 3 : 0.8);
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
      if (o.fire || st.char > 0) this.burn(st, dt, near);
      if (st.puff > 0) this.sinking(st, dt);
      // (What burst has nothing left to place: placed again, it would stand there whole, as if it had never broken.)
      if (!st.gone && (st.shake > 0 || (st.brokeAt >= 0 && !st.settled) || st.ghost > 0 || was > 0)) this.pose(st, dt, clock);
      const since = this.rising.get(st);
      if (since !== undefined) {
        const k = Math.min(1, (clock - since) / RISE_TIME);
        this.pose(st, dt, clock, st.o.h * 1.05 * (1 - k) ** 2);
        if (k >= 1) this.rising.delete(st);
      }
    }
    this.stepChunks(dt, wide ? eye : undefined, near);
  }

  private breakApart(st: CoverState, clock: number, near: { x: number; z: number }, shake: (amount: number) => void) {
    const o = st.o;
    st.brokeAt = clock;
    const cols = this.cover.colors.get(o) ?? ['#999999'];
    const g = this.arena.heightAt(o.x, o.z);
    const close = Math.hypot(o.x - near.x, o.z - near.z) < 25;
    // (How big a thing it is, for its dust and its din: a barrel 1, a church 3 or so.)
    const big = Math.min(3.4, Math.max(1, o.r));
    if (o.kind === 'building' && !o.blown) {
      // It goes down into its own dust: see pose. Pieces fly from its corners as it starts.
      st.puff = SINK_TIME + 0.5;
      this.fling(o, g, cols, 10, 0.8);
      if (close) shake(0.35);
      return;
    }
    if (TOPPLES.has(o.kind) && !o.blown) {
      // It tips over (see pose); a crack of splinters at the base as it goes.
      this.particles.burst(o.x, g + 0.6, o.z, 14, 4, { life: 0.7, size: 0.25, color: cols[0], gravity: 12, drag: 1, glow: false });
      if (big > 1.5) this.particles.burst(o.x, g + 0.8, o.z, 9, 4, { life: 1.6, size: 2.2, grow: 2.4, color: '#cfc6b6', alpha: 0.5, gravity: -0.6, drag: 2, glow: false });
      return;
    }
    // Stone and crystal burst into chunks (and so does anything a crater is blown under: thrown further, and higher).
    this.shatter(st, g, cols, o.blown ? 1.9 : 1);
    const crystal = o.kind === 'crystal';
    this.particles.burst(o.x, g + 0.8, o.z, crystal ? 30 : 16, crystal ? 8 : 3, crystal ? { life: 0.9, size: 0.4, color: '#ffffff', fadeTo: cols[0], drag: 2 } : { life: 1.6, size: 1.6 * o.s, grow: 2.2, color: '#d9d2c4', alpha: 0.5, gravity: -0.8, drag: 2, glow: false });
    if (close) shake(0.12 * big);
    if (SINKS.has(o.kind)) this.wreck(o);
  }

  /** The heap that's left. */
  private wreck(o: Obstacle, k = 1) {
    const p = this.cover.wrecks?.get(o);
    if (!p) return;
    // (On the ground as it now lies: a crater may have been dug there since.)
    this.m.copy(p.base).scale(this.s.set(1, Math.max(0.001, k), 1));
    this.m.elements[13] = Math.min(this.m.elements[13], this.arena.heightAt(o.x, o.z) - 0.1);
    p.mesh.setMatrixAt(p.index, this.m);
    p.mesh.instanceMatrix.needsUpdate = true;
  }

  /** Pieces thrown off something that's still standing (or going down). */
  private fling(o: Obstacle, g: number, cols: string[], n: number, hard: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (3 + Math.random() * 5) * hard;
      this.addChunk(o.x + Math.cos(a) * o.r * 0.9, g + Math.random() * o.h * 0.7, o.z + Math.sin(a) * o.r * 0.9, Math.cos(a) * sp, (3 + Math.random() * 6) * hard, Math.sin(a) * sp, 0.3 + Math.random() * 0.6, cols[i % cols.length]);
    }
  }

  /** A building going down: dust rolls out from all round its foot. */
  private sinking(st: CoverState, dt: number) {
    const o = st.o;
    const was = st.puff;
    st.puff = Math.max(0, st.puff - dt);
    if (Math.floor(was * 12) === Math.floor(st.puff * 12)) return;
    const a = Math.random() * Math.PI * 2;
    const g = this.arena.heightAt(o.x, o.z);
    for (const t of [a, a + 2.1, a + 4.2]) this.particles.burst(o.x + Math.cos(t) * o.r * 0.9, g + 0.8, o.z + Math.sin(t) * o.r * 0.9, 2, 3.5, { life: 2.2, size: 2 + o.r * 0.35, grow: 2, color: '#d3c9b8', alpha: 0.55, gravity: -0.7, drag: 1.6, glow: false });
  }

  /** On fire: flames up its height and smoke off the top, blackening as it goes. */
  private burn(st: CoverState, dt: number, near: { x: number; z: number }) {
    const o = st.o;
    if (!o.fire) return;
    const d = Math.hypot(o.x - near.x, o.z - near.z);
    if (st.char < 1) {
      st.char = Math.min(1, st.char + dt * 0.12);
      this.color.setScalar(1 - 0.72 * st.char);
      for (const p of this.cover.parts.get(o) ?? []) p.mesh.setTint?.(p.index, this.color);
    }
    st.lick -= dt;
    if (st.lick > 0 || d > 62) return;
    st.lick = d < 25 ? 0.08 : 0.2;
    const g = this.arena.heightAt(o.x, o.z);
    const tall = st.brokeAt >= 0 ? 0.8 : Math.min(o.h, 9);
    const a = Math.random() * Math.PI * 2;
    const r = Math.min(3.4, o.kind === 'tree' ? 0.5 + Math.random() * 1.2 : o.r * 0.85);
    const y = Math.random();
    this.particles.burst(o.x + Math.cos(a) * r, g + 0.3 + y * tall * 0.8, o.z + Math.sin(a) * r, 2, 0.8, { life: 0.7, size: 0.9 + Math.min(1.4, o.r * 0.35), color: '#ffb347', fadeTo: '#ff3a12', gravity: -5, drag: 1 });
    if (Math.random() < 0.4) this.particles.burst(o.x, g + tall * 0.9 + 0.6, o.z, 1, 0.6, { life: 3, size: 1.6 + Math.min(2, o.r * 0.4), grow: 2.6, color: '#3a3438', alpha: 0.42, gravity: -3.2, drag: 0.6, glow: false });
  }

  /** Nothing of it is left but pieces, flying. */
  private shatter(st: CoverState, g: number, cols: string[], hard: number) {
    const o = st.o;
    this.hide(o);
    st.gone = true;
    const n = Math.round(Math.min(30, 8 + o.r * 7));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (3 + Math.random() * 6) * hard;
      this.addChunk(
        o.x + Math.cos(a) * o.r * 0.5,
        g + Math.random() * Math.max(0.6, o.h * 0.8),
        o.z + Math.sin(a) * o.r * 0.5,
        Math.cos(a) * sp,
        (4 + Math.random() * 7) * hard,
        Math.sin(a) * sp,
        (0.35 + Math.random() * 0.5) * Math.min(1.6, o.s * (o.kind === 'wall' || o.kind === 'rampart' ? 1.3 : 1)),
        cols[i % cols.length],
      );
    }
  }

  /** A crater has been blown here (the ground is already dug): clods of earth go up out of it, what had fallen there
      goes to pieces, the rubble lying in it is thrown out again, and the burns that were on that ground go with it.
      `cut`: only a stretch of a cut along the ground: a few clods, and what's falling now is let fall.
      `way`: rings of steps, which somebody's about to walk up out of, the way they came: nothing's left lying in it. */
  dig(x: number, z: number, r: number, earth: string, cut = false, way?: number) {
    const tidy = way !== undefined;
    this.lane = null;
    if (tidy) this.sweep(x, z, r, way);
    const h = this.arena.heightAt;
    for (const st of this.states) {
      const o = st.o;
      if (st.gone || st.brokeAt < 0 || (cut && !st.settled) || Math.hypot(o.x - x, o.z - z) > r + o.r) continue;
      this.shatter(st, h(o.x, o.z), this.cover.colors.get(o) ?? ['#999999'], cut || tidy ? 0.7 : 1.9);
    }
    // (A cut only stirs what's lying there; a blast throws it.)
    const stir = cut ? 0.35 : 1;
    for (const c of this.chunks) {
      const d = Math.hypot(c.x - x, c.z - z);
      if (!c.still || d > r * 1.2) continue;
      const k = (4 + Math.random() * 7) * stir;
      c.still = false;
      c.vx = ((c.x - x) / (d || 1)) * k;
      c.vz = ((c.z - z) / (d || 1)) * k;
      c.vy = (7 + Math.random() * 9) * stir;
      c.spin = 4 + Math.random() * 8;
    }
    let cleared = false;
    for (let i = 0; i < this.scorches.count; i++) {
      this.scorches.getMatrixAt(i, this.m);
      if (Math.hypot(this.m.elements[12] - x, this.m.elements[14] - z) > r * 1.3) continue;
      this.scorches.setMatrixAt(i, this.m.makeScale(0, 0, 0));
      cleared = true;
    }
    if (cleared) this.scorches.instanceMatrix.needsUpdate = true;
    const n = tidy ? 0 : cut ? 4 : Math.round(Math.min(24, 6 + r * 1.5));
    const dark = '#' + this.color.set(earth).multiplyScalar(0.6).getHexString();
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const from = Math.random() * r * 0.6;
      const sp = 3 + Math.random() * (4 + r * 0.9);
      this.addChunk(x + Math.cos(a) * from, h(x + Math.cos(a) * from, z + Math.sin(a) * from) + 0.4, z + Math.sin(a) * from, Math.cos(a) * sp, (9 + Math.random() * (6 + r)) * (cut ? 0.6 : 1), Math.sin(a) * sp, (0.3 + Math.random() * 0.6) * Math.min(1.7, 0.6 + r * 0.08), i % 3 ? dark : earth);
    }
    this.particles.burst(x, h(x, z) + 1, z, cut ? 3 : 12, r * 0.9, { life: 1.9, size: Math.min(7, r * 0.55), grow: 2.2, color: '#b8ab98', alpha: 0.42, gravity: -0.5, drag: 2, glow: false });
  }

  /** Where each piece of an obstacle is now: shuddering, falling, or lying where it fell. */
  private pose(st: CoverState, dt: number, clock: number, sunk = 0) {
    const o = st.o;
    const parts = this.cover.parts.get(o);
    if (!parts) return;
    st.shake = Math.max(0, st.shake - dt);
    const g = this.arena.heightAt(o.x, o.z);
    const dir = o.fallYaw ?? 0;
    const dx = Math.sin(dir);
    const dz = Math.cos(dir);
    let angle = 0;
    let bare = 0;
    let down = sunk;
    if (st.brokeAt >= 0 && o.kind === 'building') {
      // Straight down, faster and faster, lurching a little to one side; what's left of it comes up out of the dust.
      const t = Math.min(1, (clock - st.brokeAt) / SINK_TIME);
      down = t * t * o.h * 1.08;
      angle = t * 0.16;
      this.wreck(o, Math.min(1, t * 1.3));
      if (t >= 1) {
        st.gone = true;
        this.hide(o);
        return;
      }
    } else if (st.brokeAt >= 0) {
      const t = clock - st.brokeAt;
      // Slow to start, quick at the end, with a small bounce on landing.
      angle = t < FALL_TIME ? (Math.PI / 2) * 0.94 * Math.pow(t / FALL_TIME, 2.2) : (Math.PI / 2) * (0.94 - 0.05 * Math.exp(-(t - FALL_TIME) * 9) * Math.sin((t - FALL_TIME) * 22));
      if (t >= FALL_TIME && !st.landed) {
        st.landed = true;
        this.landed(o, g, dx, dz);
      }
      // A tree's leaves scatter as it lands: what lies there after is the bare trunk.
      if (o.kind === 'tree') bare = Math.min(1, Math.max(0, (t - FALL_TIME) / BARE_TIME));
      if (t > FALL_TIME + SETTLE_TIME && st.ghost === 0) st.settled = true;
    } else {
      // A shudder: a quick small rock back and forth.
      angle = Math.sin(st.shake * 60) * st.shake * 0.12;
    }
    // Turn about the foot, towards the fall: about the level axis across it.
    this.axis.set(dz, 0, -dx).normalize();
    this.q.setFromAxisAngle(this.axis, angle);
    const dots = !!parts[0]?.mesh.setFade;
    const k = dots ? 1 : Math.max(0.001, 1 - st.ghost);
    this.m2.compose(this.v.set(o.x, g - down, o.z), this.q, this.s.set(k, k, k));
    this.m.makeTranslation(-o.x, -g, -o.z);
    this.m2.multiply(this.m);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      this.m.copy(this.m2).multiply(p.base);
      // (A tree's first piece is its trunk; the rest are its leaves.)
      if (bare > 0 && i > 0) this.m.scale(this.s.setScalar(Math.max(0, 1 - bare)));
      p.mesh.setMatrixAt(p.index, this.m);
      p.mesh.setFade?.(p.index, st.ghost * 0.86);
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
    // (A tower comes down along its whole length, and its stones roll on.)
    if (o.kind === 'keep') for (let i = 1; i <= 4; i++) this.particles.burst(o.x + dx * o.h * i * 0.22, g + 0.6, o.z + dz * o.h * i * 0.22, 4, 4, { life: 2, size: 2.6, grow: 2.2, color: '#d3c9b8', alpha: 0.5, gravity: -0.7, drag: 1.8, glow: false });
    if (o.kind === 'keep') this.fling({ ...o, x, z }, g, cols, 9, 1);
  }

  private hide(o: Obstacle) {
    for (const p of this.cover.parts.get(o) ?? []) {
      p.mesh.setMatrixAt(p.index, this.m.makeScale(0, 0, 0));
      p.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private addChunk(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number, color: string) {
    // (Once there are as many as may lie about, a new one takes the oldest one's place.)
    let i = this.chunks.length;
    if (i >= MAX_CHUNKS) {
      i = this.nextChunk;
      this.nextChunk = (i + 1) % MAX_CHUNKS;
    }
    this.chunks[i] = { x, y, z, vx, vy, vz, axis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), angle: 0, spin: 4 + Math.random() * 8, size, still: false, shown: 1 };
    this.chunkMesh.setColorAt(i, this.color.set(color));
    if (this.chunkMesh.instanceColor) this.chunkMesh.instanceColor.needsUpdate = true;
  }

  /** Somebody's about to walk out of there, `r` and a bit from (x,z), with their back to `way`: nothing's to be left lying in it.
      `clear`: nor any heap of what's come down, as near as that. (Gone altogether: it's done in a flash of light.) */
  sweep(x: number, z: number, r: number, way: number, clear = 0) {
    if (clear) for (const st of this.states) {
      if (st.gone || !st.o.broken || Math.hypot(st.o.x - x, st.o.z - z) > clear + st.o.r) continue;
      this.hide(st.o);
      this.wreck(st.o, 0);
      Object.assign(st, { gone: true, settled: true, brokeAt: Math.max(0, st.brokeAt) });
    }
    this.lane = { x, z, r: r + 6.5, nx: Math.sin(way), nz: Math.cos(way) };
    for (const c of this.chunks) if (this.inLane(c)) c.still = false;
  }

  /** Which side of the way out a piece lies on, if it's in it (0: it isn't). */
  private inLane(c: Chunk): number {
    const w = this.lane;
    if (!w) return 0;
    const [dx, dz] = [c.x - w.x, c.z - w.z];
    const along = -(dx * w.nx + dz * w.nz);
    const e = dx * w.nz - dz * w.nx;
    return along < -4.5 || along > w.r || Math.abs(e) > 2.4 + c.size * 0.5 ? 0 : e < 0 ? -1 : 1;
  }

  private lay(c: Chunk, i: number) {
    const s = Math.max(0.001, c.size * c.shown);
    this.q.setFromAxisAngle(c.axis, c.angle);
    this.m.compose(this.v.set(c.x, c.y, c.z), this.q, this.s.set(s, s * 0.8, s));
    this.chunkMesh.setMatrixAt(i, this.m);
  }

  private stepChunks(dt: number, eye?: { x: number; y: number; z: number }, at?: { x: number; z: number }) {
    const h = this.arena.heightAt;
    let moved = false;
    for (let i = 0; i < this.chunks.length; i++) {
      const c = this.chunks[i];
      const d = eye ? Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z) - c.size : 9;
      let shown = d >= 3.4 ? 1 : d <= 1.7 ? 0 : (d - 1.7) / 1.7;
      // (And one that's come to lie between it and what it's looking at, if there's enough of it to hide anybody.)
      if (eye && at && c.still && c.size > 0.5) {
        const [vx, vz] = [at.x - eye.x, at.z - eye.z];
        const far = Math.hypot(vx, vz) || 1;
        const along = ((c.x - eye.x) * vx + (c.z - eye.z) * vz) / far;
        const off = Math.abs((c.x - eye.x) * vz - (c.z - eye.z) * vx) / far - c.size;
        if (along > 0 && along < Math.min(9, far * 0.75)) shown = Math.min(shown, Math.max(0, Math.min(1, (off - 0.2) / 1.2)));
      }
      if (c.still) {
        if (shown === c.shown) continue;
        c.shown = shown;
        moved = true;
        this.lay(c, i);
        continue;
      }
      c.shown = shown;
      moved = true;
      c.vy -= 22 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      const floor = h(c.x, c.z) + c.size * 0.3;
      if (c.y < floor) {
        // Bounce, losing most of the speed, and roll to a stop: and there it lies.
        c.y = floor;
        c.vy = Math.abs(c.vy) > 2 ? -c.vy * 0.35 : 0;
        c.vx *= 0.6;
        c.vz *= 0.6;
        c.spin *= 0.6;
        const side = this.inLane(c);
        if (side && this.lane) {
          c.vx += side * this.lane.nz * 3;
          c.vz -= side * this.lane.nx * 3;
          c.spin = 5;
        } else if (c.vy === 0 && Math.abs(c.vx) + Math.abs(c.vz) < 0.25) c.still = true;
      }
      c.angle += c.spin * dt;
      this.lay(c, i);
    }
    this.chunkMesh.count = this.chunks.length;
    if (moved) this.chunkMesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.scorchTex.dispose();
    this.scorchGeo.dispose();
    this.chunkMesh.geometry.dispose();
    (this.chunkMesh.material as THREE.Material).dispose();
    this.scorchMat.dispose();
  }
}

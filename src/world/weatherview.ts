/* How the weather a mage has called looks (what it's worth is in engine/weather.ts): rain round the lens and where it lands, or
   heat coming up off the ground; and what's to be done to the light for it. The ground itself, wet or baked, is painted in
   snow.ts, and so is the snow, which lies as Whiteout's does. */
import * as THREE from 'three';
import { reachOf, type Weather, type WeatherId } from '../engine/weather';
import type { CutProp } from './cutaway';
import type { Look } from './props2';
import { downpour } from './props23';
import { weathered } from './snow';
import type { Particles } from './vfx';

/** Drops seen landing at once, and how long each takes over it. */
const SPLASHES = 130;
const SPLASH = 0.26;
/** The light: how far it goes down, toward what; and how hot it is. */
const LIGHT: Record<WeatherId, { k: number; tint: string; hot: number }> = {
  downpour: { k: 0.5, tint: '#46586e', hot: 0 },
  snowstorm: { k: 0.24, tint: '#c3d0e0', hot: 0 },
  drought: { k: 0, tint: '#ffcf8a', hot: 1 },
};

/** A drop landing: a little crown of water, five thin points of it leaning out. */
function crown() {
  const at: number[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const [x, z] = [Math.cos(a), Math.sin(a)];
    at.push(x * 0.6 - z * 0.13, 0, z * 0.6 + x * 0.13, x * 0.6 + z * 0.13, 0, z * 0.6 - x * 0.13, x * 1.2, 1, z * 1.2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  return g;
}
const m = new THREE.Matrix4();
const p = new THREE.Vector3();
const s = new THREE.Vector3();
const q = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

export class WeatherView {
  readonly group = new THREE.Group();
  private rain: Look | null = null;
  private drops: THREE.InstancedMesh | null = null;
  private lands = new Float32Array(SPLASHES * 5);
  private is: WeatherId | null = null;
  private k = 0;
  private from = { x: 0, z: 0, out: 0 };
  private motes = 0;
  /** What the light's to do for it. */
  readonly light = { k: 0, tint: '#000000', hot: 0 };

  /** (`hidden`: the picture's somewhere else altogether just now.) */
  update(w: Weather | undefined, dt: number, clock: number, eye: THREE.Vector3, at: { x: number; z: number }, heightAt: (x: number, z: number) => number, particles: Particles, hidden: boolean) {
    // (One goes before the next comes: whatever was here fades first.)
    const same = w && w.id === this.is;
    this.k = Math.min(1, Math.max(0, this.k + (same ? dt / 1.1 : -dt / (w ? 0.5 : 2.2))));
    if (w && !same && this.k <= 0) this.is = w.id;
    if (w && same) Object.assign(this.from, { x: w.x, z: w.z, out: reachOf(w) });
    else this.from.out += 30 * dt;
    if (this.k <= 0 && !w) this.is = null;
    const { is, light } = this;
    const k = is && !hidden ? this.k * this.k * (3 - 2 * this.k) : 0;
    light.k = k && is ? LIGHT[is].k * k : 0;
    light.hot = k && is ? LIGHT[is].hot * k : 0;
    if (is) light.tint = LIGHT[is].tint;
    weathered(this.from.x, this.from.z, this.from.out, clock, is === 'downpour' ? this.k : 0, is === 'drought' ? this.k : 0);
    const wet = is === 'downpour' ? k : 0;
    this.group.visible = wet > 0.01;
    if (wet > 0.01) this.pour(wet, clock, eye, at, heightAt);
    // Snow off the ground, going by with the wind.
    if (is === 'snowstorm' && k > 0.3 && dt > 0 && (this.motes += dt) > 0.1) {
      this.motes = 0;
      const [x, z] = [at.x - 9 + (Math.random() - 0.4) * 16, at.z - 4 + (Math.random() - 0.5) * 20];
      particles.emit({ x, y: heightAt(x, z) + 0.5 + Math.random() * 1.6, z, vx: 10, vy: 0.3, vz: 5, spread: 1.5, life: 1.6, size: 1.7, grow: 2, color: '#f4faff', fadeTo: '#dcebf8', alpha: 0.26, drag: 0.3, glow: false });
    }
    // Heat: what there is of it to be seen, coming up off the ground, and dust going by.
    if (is === 'drought' && k > 0.3 && dt > 0 && (this.motes += dt) > 0.07) {
      this.motes = 0;
      const a = Math.random() * Math.PI * 2;
      const far = 3 + Math.random() * 15;
      const [x, z] = [at.x + Math.sin(a) * far, at.z + Math.cos(a) * far];
      const y = heightAt(x, z);
      if (Math.random() < 0.55) particles.emit({ x, y: y + 0.2, z, vx: 0.6, vy: 1.3, spread: 0.5, life: 1.8, size: 0.11, color: '#ffd27a', fadeTo: '#ff7a1e', gravity: -0.6, drag: 0.6 });
      else particles.emit({ x, y: y + 0.4, z, vx: 1.6, vy: 0.25, spread: 0.6, life: 2.2, size: 1.5, grow: 1.9, color: '#e8c48a', fadeTo: '#d9b27a', alpha: 0.2, drag: 0.4, glow: false });
    }
  }

  private pour(k: number, clock: number, eye: THREE.Vector3, at: { x: number; z: number }, heightAt: (x: number, z: number) => number) {
    if (!this.rain) {
      this.rain = downpour(1100, 0.021, 2.3);
      this.drops = new THREE.InstancedMesh(crown(), new THREE.MeshBasicMaterial({ color: '#cfe6f5', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }), SPLASHES);
      this.drops.frustumCulled = false;
      this.group.add(this.rain.obj, this.drops);
      this.lands.fill(-9);
    }
    this.rain.pose({ x: at.x, y: Math.min(heightAt(at.x, at.z), heightAt(eye.x, eye.z)) - 0.5, z: at.z, a: k } as CutProp, clock % 600, null!, null!);
    const { lands } = this;
    for (let i = 0; i < SPLASHES; i++) {
      const o = i * 5;
      let t = (clock - lands[o]) / SPLASH;
      if (t < 0 || t >= 1) {
        // (Where you're looking from, and round you: nobody counts them.)
        const a = Math.random() * Math.PI * 2;
        const r = 1.5 + Math.random() ** 0.7 * 15;
        const x = at.x + Math.sin(a) * r;
        const z = at.z + Math.cos(a) * r;
        lands.set([clock - (t >= 1 && t < 3 ? 0 : Math.random() * SPLASH), x, heightAt(x, z), z, 0.6 + Math.random() * 0.7], o);
        t = Math.max(0, (clock - lands[o]) / SPLASH);
      }
      const big = lands[o + 4] * k;
      this.drops!.setMatrixAt(i, m.compose(p.set(lands[o + 1], lands[o + 2] + 0.02, lands[o + 3]), q.setFromAxisAngle(UP, i), s.set(0.02 + 0.09 * t * big, 0.13 * big * 4 * t * (1 - t), 0.02 + 0.09 * t * big)));
    }
    this.drops!.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    // (The numbers are everyone's: no other place is to be left wet, or dry.)
    weathered(0, 0, 0, 0, 0, 0);
    this.group.traverse((o) => {
      const mesh = o as THREE.Mesh;
      mesh.geometry?.dispose();
      (mesh.material as THREE.Material | undefined)?.dispose();
    });
  }
}

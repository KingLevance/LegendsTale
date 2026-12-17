/* Battlefield mist: soft banks of it drifting low over the ground round you, on top of the haze (the scene's fog) that
   swallows the far side of the field. Each bank is a camera-facing card with a cloudy picture made here in code. Banks
   that drift too far from you come back in on the other side, so there's always mist about wherever you go; those close
   to the camera thin out, so it never hides the fight in front of you. */
import * as THREE from 'three';

const BANKS = 34;
/** Banks live between these distances from you (metres). */
const INNER = 6;
const OUTER = 54;
const WIND = { x: 0.7, z: 0.35 };

/** A soft, lumpy cloud: a few overlapping blobs, fading to nothing at the edges. */
function cloudTexture(): THREE.DataTexture {
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  const blobs = [
    [0.5, 0.55, 0.36],
    [0.32, 0.6, 0.24],
    [0.68, 0.6, 0.26],
    [0.42, 0.42, 0.22],
    [0.6, 0.44, 0.2],
  ];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;
      let a = 0;
      for (const [bx, by, r] of blobs) {
        const d = Math.hypot(u - bx, (v - by) * 1.3) / r;
        a = Math.max(a, d < 1 ? (1 - d * d) * (1 - d * d) : 0);
      }
      // A little grain, so it reads as vapour rather than a smooth disc.
      a *= 0.82 + 0.18 * Math.sin(u * 37 + Math.sin(v * 23) * 2) * Math.cos(v * 29 - u * 11);
      const i = (y * n + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(Math.max(0, Math.min(1, a)) * 255);
    }
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

interface Bank {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  x: number;
  z: number;
  w: number;
  h: number;
  alpha: number;
  phase: number;
}

export class Mist {
  readonly group = new THREE.Group();
  private texture = cloudTexture();
  private banks: Bank[] = [];
  private color: THREE.Color;
  private placed = false;
  private seed = 1;

  constructor(color: THREE.ColorRepresentation) {
    this.color = new THREE.Color(color);
    for (let i = 0; i < BANKS; i++) {
      const mat = new THREE.SpriteMaterial({ map: this.texture, color: this.color, transparent: true, depthWrite: false, opacity: 0 });
      const sprite = new THREE.Sprite(mat);
      sprite.renderOrder = 2;
      this.group.add(sprite);
      this.banks.push({ sprite, mat, x: 0, z: 0, w: 16 + this.random() * 14, h: 6 + this.random() * 4, alpha: 0.6 + this.random() * 0.3, phase: this.random() * 6 });
    }
  }

  private random() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  /** Scatter a bank somewhere in the ring round (x, z); `far` puts it out at the rim (coming back in on the wind). */
  private place(b: Bank, x: number, z: number, far: boolean) {
    const a = far ? Math.atan2(-WIND.z, -WIND.x) + (this.random() - 0.5) * 2.4 : this.random() * Math.PI * 2;
    const r = far ? OUTER * (0.85 + this.random() * 0.15) : INNER + 8 + Math.sqrt(this.random()) * (OUTER - INNER - 8);
    b.x = x + Math.cos(a) * r;
    b.z = z + Math.sin(a) * r;
  }

  /** `dark`: how far a special move has put the lights out (the mist goes dim with the rest of the world). */
  update(dt: number, focus: THREE.Vector3, eye: THREE.Vector3, heightAt: (x: number, z: number) => number, dark: number, clock: number) {
    if (!this.placed) {
      for (const b of this.banks) this.place(b, focus.x, focus.z, false);
      this.placed = true;
    }
    const shade = 1 - 0.85 * dark;
    for (const b of this.banks) {
      b.x += WIND.x * dt;
      b.z += WIND.z * dt;
      if (Math.hypot(b.x - focus.x, b.z - focus.z) > OUTER) this.place(b, focus.x, focus.z, true);
      const swell = 1 + Math.sin(clock * 0.3 + b.phase) * 0.08;
      b.sprite.scale.set(b.w * swell, b.h * swell, 1);
      b.sprite.position.set(b.x, heightAt(b.x, b.z) + b.h * 0.32, b.z);
      // Thin to nothing near the camera (it never comes between you and the fight), and fade in at the rim.
      const near = Math.hypot(b.x - eye.x, b.z - eye.z);
      const fromFocus = Math.hypot(b.x - focus.x, b.z - focus.z);
      const k = Math.min(1, Math.max(0, (near - INNER) / 12)) * Math.min(1, Math.max(0, (OUTER - fromFocus) / 10));
      b.mat.opacity = b.alpha * k;
      b.mat.color.copy(this.color).multiplyScalar(shade);
      b.sprite.visible = b.mat.opacity > 0.01;
    }
  }

  dispose() {
    this.texture.dispose();
    for (const b of this.banks) b.mat.dispose();
  }
}

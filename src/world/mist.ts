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
  /** All the banks drawn at once: one card each, turned to the camera, with a thickness of its own. */
  private mesh: THREE.InstancedMesh;
  private mat: THREE.MeshBasicMaterial;
  private alphas: THREE.InstancedBufferAttribute;
  private m = new THREE.Matrix4();
  private at = new THREE.Vector3();
  private size = new THREE.Vector3();
  /** How many of the banks are out (fewer on a phone that's struggling: each is a screenful of see-through cloud). */
  private count = BANKS;

  constructor(color: THREE.ColorRepresentation) {
    this.color = new THREE.Color(color);
    for (let i = 0; i < BANKS; i++) this.banks.push({ x: 0, z: 0, w: 16 + this.random() * 14, h: 6 + this.random() * 4, alpha: 0.6 + this.random() * 0.3, phase: this.random() * 6 });
    const geo = new THREE.PlaneGeometry(1, 1);
    this.alphas = new THREE.InstancedBufferAttribute(new Float32Array(BANKS), 1);
    this.alphas.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aAlpha', this.alphas);
    this.mat = new THREE.MeshBasicMaterial({ map: this.texture, color: this.color, transparent: true, depthWrite: false });
    this.mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float aAlpha;\nvarying float vAlpha;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlpha = aAlpha;');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlpha;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vAlpha;');
    };
    this.mat.customProgramCacheKey = () => 'legendstale-mist';
    this.mesh = new THREE.InstancedMesh(geo, this.mat, BANKS);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.count = 0;
    this.group.add(this.mesh);
  }

  private random() {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  /** How much of the mist is out, 0..1. */
  setDensity(k: number) {
    this.count = Math.max(6, Math.min(BANKS, Math.round(BANKS * k)));
  }

  /** Scatter a bank somewhere in the ring round (x, z); `far` puts it out at the rim (coming back in on the wind). */
  private place(b: Bank, x: number, z: number, far: boolean) {
    const a = far ? Math.atan2(-WIND.z, -WIND.x) + (this.random() - 0.5) * 2.4 : this.random() * Math.PI * 2;
    const r = far ? OUTER * (0.85 + this.random() * 0.15) : INNER + 8 + Math.sqrt(this.random()) * (OUTER - INNER - 8);
    b.x = x + Math.cos(a) * r;
    b.z = z + Math.sin(a) * r;
  }

  /** `facing`: the camera's turn (each card faces it). `dark`: how far a special move has put the lights out (the mist
      goes dim with the rest of the world). */
  update(dt: number, focus: THREE.Vector3, eye: THREE.Vector3, facing: THREE.Quaternion, heightAt: (x: number, z: number) => number, dark: number, clock: number) {
    if (!this.placed) {
      for (const b of this.banks) this.place(b, focus.x, focus.z, false);
      this.placed = true;
    }
    this.mat.color.copy(this.color).multiplyScalar(1 - 0.85 * dark);
    let n = 0;
    for (let i = 0; i < this.count; i++) {
      const b = this.banks[i];
      b.x += WIND.x * dt;
      b.z += WIND.z * dt;
      if (Math.hypot(b.x - focus.x, b.z - focus.z) > OUTER) this.place(b, focus.x, focus.z, true);
      // Thin to nothing near the camera (it never comes between you and the fight), and fade in at the rim.
      const near = Math.hypot(b.x - eye.x, b.z - eye.z);
      const fromFocus = Math.hypot(b.x - focus.x, b.z - focus.z);
      const k = Math.min(1, Math.max(0, (near - INNER) / 12)) * Math.min(1, Math.max(0, (OUTER - fromFocus) / 10));
      const alpha = b.alpha * k;
      if (alpha <= 0.01) continue;
      const swell = 1 + Math.sin(clock * 0.3 + b.phase) * 0.08;
      this.mesh.setMatrixAt(n, this.m.compose(this.at.set(b.x, heightAt(b.x, b.z) + b.h * 0.32, b.z), facing, this.size.set(b.w * swell, b.h * swell, 1)));
      this.alphas.setX(n++, alpha);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.alphas.needsUpdate = true;
  }

  dispose() {
    this.texture.dispose();
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}

// ---------------------------------------------------------------------------------------------------------------

/** A sheet of cloud that tiles: lumps and gaps of vapour, made from waves that repeat exactly across the picture. */
function deckTexture(seed: number): THREE.DataTexture {
  const n = 128;
  const data = new Uint8Array(n * n * 4);
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const waves = Array.from({ length: 14 }, (_, i) => {
    const f = 1 + Math.floor(i / 3);
    return { kx: Math.round((r() * 2 - 1) * f * 2), ky: Math.round((r() * 2 - 1) * f * 2) || 1, p: r() * Math.PI * 2, a: 1 / f };
  });
  const total = waves.reduce((t, w) => t + w.a, 0);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x / n;
      const v = y / n;
      let h = 0;
      for (const w of waves) h += Math.sin((w.kx * u + w.ky * v) * Math.PI * 2 + w.p) * w.a;
      h /= total;
      const a = Math.max(0, Math.min(1, 0.62 + h * 1.9));
      const i = (y * n + x) * 4;
      // (A touch darker in the thin places, so the sheet has some shape to it.)
      const shade = Math.round(196 + 59 * a);
      data[i] = data[i + 1] = data[i + 2] = shade;
      data[i + 3] = Math.round(a * 255);
    }
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Cloud deck layers: height above the ground (m), and how far round the texture repeats. */
const DECK_LAYERS = [
  { y: 22, repeat: 11, drift: 0.004 },
  { y: 27, repeat: 7, drift: -0.003 },
];
/** The opening you fall through: clear inside HOLE, full cloud by HOLE_EDGE; the sheet reaches out to DECK_REACH. */
const HOLE = 15;
const HOLE_EDGE = 36;
export const DECK_REACH = 330;
const PUFFS = 14;

/** Falling in from the sky, you come down through a hole in a deck of cloud that hides the edges of the field (and
    the sea round it): a couple of sheets of it out to the horizon, and billows round the rim of the hole so it has
    some body seen from the side. */
export class CloudDeck {
  readonly group = new THREE.Group();
  private layers: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; tex: THREE.DataTexture; y: number; drift: number }[] = [];
  private puffTex = cloudTexture();
  private puffs: { sprite: THREE.Sprite; mat: THREE.SpriteMaterial; a: number; r: number; y: number; w: number; phase: number }[] = [];

  constructor(color: THREE.ColorRepresentation) {
    const c = new THREE.Color(color);
    DECK_LAYERS.forEach((l, i) => {
      const geo = new THREE.RingGeometry(HOLE * 0.6, DECK_REACH, 72, 10);
      // Fade the sheet in from the rim of the hole (per vertex), so the opening is soft.
      const pos = geo.getAttribute('position');
      const colors = new Float32Array(pos.count * 4);
      for (let j = 0; j < pos.count; j++) {
        const d = Math.hypot(pos.getX(j), pos.getY(j));
        const k = Math.max(0, Math.min(1, (d - HOLE) / (HOLE_EDGE - HOLE)));
        colors[j * 4] = colors[j * 4 + 1] = colors[j * 4 + 2] = 1;
        colors[j * 4 + 3] = k * k * (3 - 2 * k);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 4));
      const tex = deckTexture(7 + i * 31);
      tex.repeat.set(l.repeat, l.repeat);
      // (A flat sheet, so it's drawn once, not its back and then its front: that has its shader worked out twice a frame.)
      const mat = new THREE.MeshBasicMaterial({ map: tex, color: c, vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true, opacity: 0 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.renderOrder = 3;
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.layers.push({ mesh, mat, tex, y: l.y, drift: l.drift });
    });
    for (let i = 0; i < PUFFS; i++) {
      const mat = new THREE.SpriteMaterial({ map: this.puffTex, color: c, transparent: true, depthWrite: false, fog: false, opacity: 0 });
      const sprite = new THREE.Sprite(mat);
      sprite.renderOrder = 3;
      this.group.add(sprite);
      const a = (i / PUFFS) * Math.PI * 2 + Math.sin(i * 7.1) * 0.2;
      this.puffs.push({ sprite, mat, a, r: HOLE_EDGE - 4 + Math.abs(Math.sin(i * 3.7)) * 14, y: 21 + Math.abs(Math.sin(i * 5.3)) * 9, w: 20 + Math.abs(Math.sin(i * 2.9)) * 12, phase: i * 1.3 });
    }
    this.group.visible = false;
  }

  /** `k`: how much of it there is (0 none, 1 all); centred on (x, z), over ground at `ground`. */
  update(dt: number, k: number, x: number, z: number, ground: number, clock: number) {
    this.group.visible = k > 0.01;
    if (!this.group.visible) return;
    for (const l of this.layers) {
      l.mesh.position.set(x, ground + l.y, z);
      l.tex.offset.x += l.drift * dt;
      l.tex.offset.y += l.drift * 0.6 * dt;
      l.mat.opacity = 0.95 * k;
    }
    for (const p of this.puffs) {
      const swell = 1 + Math.sin(clock * 0.25 + p.phase) * 0.06;
      p.sprite.position.set(x + Math.cos(p.a) * p.r, ground + p.y, z + Math.sin(p.a) * p.r);
      p.sprite.scale.set(p.w * swell, p.w * 0.55 * swell, 1);
      p.mat.opacity = 0.9 * k;
    }
  }

  dispose() {
    this.puffTex.dispose();
    for (const l of this.layers) {
      l.tex.dispose();
      l.mat.dispose();
      l.mesh.geometry.dispose();
    }
    for (const p of this.puffs) p.mat.dispose();
  }
}

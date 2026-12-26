/* Pell's feather, drawn: a stick with a hook on it, with a ring on the grass to come and stand in; the white feather, going
   up out of your hand on to the hook; the ring filling while you keep still beside it, and once it's settled, a thread of light away over the hills to wherever it's all going. */
import * as THREE from 'three';
import type { Glow } from './lighting';
import { type FeatherPost, HANGS } from './featherpost';

const TALL = 3.5;
const OUT = 0.62;
const STRING = 0.75;
const RING = 2.4;
const GOLD = '#ffe08a';
/** How far off the thread goes. */
const FAR = 130;
/** (Bigger than a feather is, so it can be seen what it's doing.) */
const BIG = 1.55;

function feather(): THREE.BufferGeometry {
  // Hung by the quill: a leaf of a thing, bowed a little, with a few splits in it.
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0.03, -0.22);
  s.bezierCurveTo(0.24, -0.34, 0.27, -0.7, 0.2, -0.86);
  s.lineTo(0.13, -0.84);
  s.lineTo(0.17, -0.98);
  s.bezierCurveTo(0.12, -1.14, 0.03, -1.24, -0.04, -1.3);
  s.bezierCurveTo(-0.16, -1.1, -0.2, -0.95, -0.2, -0.8);
  s.lineTo(-0.11, -0.76);
  s.lineTo(-0.21, -0.64);
  s.bezierCurveTo(-0.22, -0.48, -0.14, -0.32, -0.03, -0.22);
  const g = new THREE.ShapeGeometry(s, 8);
  const at = g.getAttribute('position');
  for (let i = 0; i < at.count; i++) at.setZ(i, 0.16 * at.getY(i) ** 2 - 0.8 * at.getX(i) ** 2);
  g.computeVertexNormals();
  return g;
}

export class FeatherView {
  private hung = new THREE.Group();
  private ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private thread: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;

  constructor(scene: THREE.Object3D, f: FeatherPost, ground: number) {
    const all = new THREE.Group();
    all.position.set(f.x, ground, f.z);
    const wood = new THREE.MeshPhongMaterial({ color: '#8a5f3a', flatShading: true });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, TALL + 0.5, 7).translate(0, TALL / 2 - 0.25, 0), wood);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, OUT + 0.3, 6).rotateZ(Math.PI / 2).translate(OUT / 2 - 0.05, TALL - 0.08, 0), wood);
    // (What it's to go on, left open at the top: there's nothing there till you've put it there.)
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.028, 6, 14, Math.PI * 1.5).rotateZ(Math.PI * 0.75).translate(OUT, TALL - 0.2, 0), new THREE.MeshPhongMaterial({ color: '#e8b64a', emissive: '#7a5210' }));
    pole.castShadow = arm.castShadow = true;
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, STRING, 4).translate(0, -STRING / 2, 0), new THREE.MeshBasicMaterial({ color: '#efe2c4' }));
    const quill = new THREE.Mesh(feather().scale(BIG, BIG, BIG).translate(0, -STRING, 0), new THREE.MeshPhongMaterial({ color: '#ffffff', emissive: '#c9b98a', emissiveIntensity: 0.55, side: THREE.DoubleSide }));
    this.hung.add(string, quill);
    this.hung.position.set(OUT, TALL - 0.1, 0);
    this.hung.rotation.order = 'YXZ';
    const lit = { color: GOLD, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false } as const;
    this.ring = new THREE.Mesh(new THREE.RingGeometry(RING - 0.16, RING, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...lit, opacity: 0.7 }));
    this.ring.position.y = 0.16;
    // The thread: a flat ribbon stood on edge, up off the feather and out over everything.
    const dx = Math.sin(f.yaw);
    const dz = Math.cos(f.yaw);
    const pts: number[] = [];
    const at: number[] = [];
    const N = 40;
    for (let i = 0; i <= N; i++) {
      const k = i / N;
      const d = FAR * k * k;
      const y = TALL - 0.2 + 15 * k - 5 * k * k;
      const w = 0.05 + 0.5 * k;
      pts.push(OUT + dx * d, y - w, dz * d, OUT + dx * d, y + w, dz * d);
      if (i) at.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    }
    const ribbon = new THREE.BufferGeometry();
    ribbon.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    ribbon.setIndex(at);
    // (Laid over what's behind it and not added to it: against a bright sky that came out white.)
    this.thread = new THREE.Mesh(ribbon, new THREE.MeshBasicMaterial({ ...lit, color: '#ffc83a', blending: THREE.NormalBlending, opacity: 0 }));
    this.thread.frustumCulled = false;
    all.add(pole, arm, hook, this.hung, this.ring, this.thread);
    scene.add(all);
  }

  update(f: FeatherPost, dt: number, clock: number, glows: Glow[]) {
    // Out of your hand, and up on to the hook.
    this.hung.visible = f.up >= 0;
    const t = Math.min(1, Math.max(0, f.up) / HANGS);
    const rise = t * t * (3 - 2 * t);
    const [hx, hz] = f.from ? [f.from.x - f.x, f.from.z - f.z] : [0, 0];
    this.hung.position.set(hx + (OUT - hx) * rise, 2.2 + (TALL - 0.1 - 2.2) * rise + 0.5 * Math.sin(Math.PI * rise), hz * (1 - rise));
    this.hung.scale.setScalar(0.55 + 0.45 * rise);
    const pulled = f.read < 0 ? 0 : Math.min(1, f.read / 0.7);
    // Round and round, and to and fro, less and less; and then straight out.
    const loose = (1 - f.k) ** 1.5;
    const out = pulled * pulled * (3 - 2 * pulled);
    this.hung.rotation.y = f.yaw + loose * Math.sin(clock * 1.7) * 2.4 + out * 0.05 * Math.sin(clock * 9);
    this.hung.rotation.x = -(loose * (0.35 + 0.3 * Math.sin(clock * 3.1)) + out * (1.2 + 0.05 * Math.sin(clock * 13)));
    // (Turned on its string to show its face, or from the side there'd be nothing of it to see.)
    this.hung.children[1].rotation.y = 0.5 * Math.sin(clock * 2.3) * loose + out * 1.1;
    this.ring.visible = f.read < 1;
    this.ring.scale.setScalar(1 - 0.72 * f.k);
    this.ring.material.opacity = (0.45 + 0.2 * Math.sin(clock * 4) + 0.3 * f.k) * (1 - pulled);
    this.thread.visible = f.read >= 0;
    if (f.read >= 0) {
      this.thread.geometry.setDrawRange(0, Math.floor(40 * Math.min(1, f.read / 0.9)) * 6);
      this.thread.material.opacity = 0.75 * Math.max(0.35, 1 - Math.max(0, f.read - 3) / 6);
    }
    glows.push({ x: f.x + 0.6, y: this.hung.parent!.position.y + 2, z: f.z, color: GOLD, power: (f.up < 0 ? 3 : 5) + 8 * out, reach: 8 });
  }
}

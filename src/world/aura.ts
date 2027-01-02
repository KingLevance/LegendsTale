/* What hangs about the forms from the King's Stair, that no other form has: ice turning in the air round the Cold Warden,
   the crowns that What Ate Karrow swallowed still trailing after it, the nine lights at the Old King's back, the
   stars your own echo leaves behind, and the nine broken crowns that go round behind What Scared the King. One mesh each at the most, drawn in one go, and the rest out of the sparks there
   already are (see vfx.ts). Whoever wears one says where they are; this never moves them. */
import * as THREE from 'three';
import type { Seat } from './surface';
import type { OutfitId } from '../engine/types';
import { paint } from './art';
import { crownGeometry } from './characters';
import type { Particles } from './vfx';
import { isTrying } from './newlook';

export type AuraForm = 'coldwarden' | 'karrow' | 'oldking' | 'starself' | 'kingsfear';
export const hasAura = (id: OutfitId | null | undefined): id is AuraForm => id === 'coldwarden' || id === 'karrow' || id === 'oldking' || id === 'starself' || id === 'kingsfear';

/** How much bigger than an ordinary mage each of them stands. (Not so much that a saddle or a close-up is wrong for them.) */
export const AURA_SIZE: Partial<Record<AuraForm, number>> = { coldwarden: 1.1, karrow: 1.07, oldking: 1.06, kingsfear: 1.12 };

/** What each throws off its hands with a spell or a blow. */
const HANDS: Record<AuraForm, { color: string; fadeTo: string }> = {
  coldwarden: { color: '#ffffff', fadeTo: '#4ec8ff' },
  karrow: { color: '#e9b8ff', fadeTo: '#5a12a8' },
  oldking: { color: '#fff6d8', fadeTo: '#ffb52e' },
  starself: { color: '#ffffff', fadeTo: '#7f8cff' },
  kingsfear: { color: '#fff3c0', fadeTo: '#ff5a10' },
};

export interface AuraFrame {
  dt: number;
  clock: number;
  /** Where they are drawn, and facing. */
  root: THREE.Object3D;
  yaw: number;
  speed: number;
  onGround: boolean;
  dashing: boolean;
  /** Whether there's any of it to be seen at all: not lying down, or fallen, or on a journey. */
  shown: boolean;
  /** In a special move, whose own lights come first, and whose camera may be a foot from their nose. */
  cut: boolean;
  /** How high the ground is, here or there. */
  ground?: (x: number, z: number) => number;
  /** The crowns coming over from whoever had them last (0 to 1: how far), who was standing there. */
  from?: { x: number; y: number; z: number; k: number };
}

const at = new THREE.Vector3();
const head = new THREE.Vector3();
const m = new THREE.Matrix4();
const q = new THREE.Quaternion();
const e = new THREE.Euler();
const s = new THREE.Vector3();
const tint = new THREE.Color();
/** So many this frame, of something that comes at `rate` a second. */
const due = (rate: number, dt: number) => Math.floor(rate * dt + Math.random());

/** The bones your echo is picked out along, as it's left behind: joints, and what's halfway between them. */
const FIGURE: [string, string][] = [
  ['head', 'chest'], ['chest', 'hips'], ['upperarml', 'lowerarml'], ['lowerarml', 'handl'], ['upperarmr', 'lowerarmr'], ['lowerarmr', 'handr'],
  ['upperlegl', 'lowerlegl'], ['lowerlegl', 'footl'], ['upperlegr', 'lowerlegr'], ['lowerlegr', 'footr'],
];

const UP = new THREE.Vector3(0, 1, 0);
/** A round shade, dark in the middle and gone by the edge. */
function underneath(): THREE.Mesh {
  const g = new THREE.RingGeometry(0, 1, 28, 7).rotateX(-Math.PI / 2);
  const p = g.getAttribute('position');
  const c: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const k = 1 - Math.min(1, Math.hypot(p.getX(i), p.getZ(i)));
    c.push(0.03, 0.08, 0.16, k * k * (3 - 2 * k));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
  const shade = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  shade.frustumCulled = false;
  return shade;
}

/** What's under anybody who floats: a soft round shade, that says how far up they are. */
export class Shade {
  readonly mesh = underneath();
  private seen = 0;
  /** (`wide`: how far across it is, from the middle.) */
  constructor(private wide: number) {}

  /** Laid on the ground below, whichever way that slopes; smaller and fainter the higher up they are. */
  update(f: AuraFrame) {
    const { x, y, z } = f.root.position;
    const ground = f.ground;
    this.seen = f.cut || !f.shown ? 0 : this.seen + (1 - this.seen) * Math.min(1, 9 * f.dt);
    this.mesh.visible = !!ground && this.seen > 0.02;
    if (!ground) return;
    const g = ground(x, z);
    // (Stood on something that isn't the ground, it's on that.)
    const up = f.onGround ? 0 : Math.max(0, y - g);
    this.mesh.position.set(x, y - up + 0.05, z);
    at.set(ground(x - 0.5, z) - ground(x + 0.5, z), 1, ground(x, z - 0.5) - ground(x, z + 0.5)).normalize();
    this.mesh.quaternion.setFromUnitVectors(UP, at);
    this.mesh.scale.setScalar(this.wide / (1 + up * 0.12));
    (this.mesh.material as THREE.MeshBasicMaterial).opacity = (this.seen * 0.62) / (1 + up * 0.4);
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

export class Aura {
  /** (In the world, not on the figure, so none of it leans or sways with them.) */
  readonly mesh: THREE.InstancedMesh | null = null;
  private seen = 0;
  private stepped = 0;
  private left = 0;
  private flare = 0;
  /** What burns in the face of it, and the ring the crowns go round on. */
  private eyes: THREE.Group | null = null;
  private ring: THREE.Mesh | null = null;
  private bones = new Map<string, THREE.Object3D | null>();

  constructor(readonly form: AuraForm) {
    const n = form === 'coldwarden' ? 7 : form === 'karrow' ? 5 : form === 'oldking' || form === 'kingsfear' ? 9 : 0;
    if (!n) return;
    if (form === 'coldwarden') this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0).scale(0.34, 1, 0.24), paint('#a9e6ff', { emissive: '#1f86d8', emissiveIntensity: 0.55, shininess: 90, specular: '#ffffff', flatShading: true }), n);
    else if (form === 'karrow') this.mesh = new THREE.InstancedMesh(crownGeometry(), paint('#f0c23c', { emissive: '#6a3a00', emissiveIntensity: 0.4, shininess: 70, side: THREE.DoubleSide }), n);
    else if (form === 'kingsfear') {
      this.mesh = new THREE.InstancedMesh(brokenCrown(), paint('#ffc93f', { emissive: '#a24a00', emissiveIntensity: 0.55, shininess: 90, specular: '#fff0c0', side: THREE.DoubleSide, flatShading: true }), n);
      this.ring = new THREE.Mesh(brokenRing(), new THREE.MeshBasicMaterial({ color: '#ff8a1e', transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      this.ring.frustumCulled = false;
      this.mesh.add(this.ring);
      this.eyes = new THREE.Group();
      const eye = new THREE.SphereGeometry(0.066, 8, 6).scale(1.45, 0.66, 0.6);
      const lit = new THREE.MeshBasicMaterial({ color: '#ffd257', toneMapped: false });
      for (const side of [-1, 1]) {
        const m = new THREE.Mesh(eye, lit);
        m.position.x = side * 0.2;
        m.rotation.z = side * 0.38;
        this.eyes.add(m);
      }
    }
    // (Laid over what's behind as well as added to it: only added, against a bright sky they were white, not gold.)
    else this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0).scale(0.17, 1, 0.1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false }), n);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    if (form === 'oldking') for (let i = 0; i < n; i++) this.mesh.setColorAt(i, tint.set('#ffc34a'));
  }

  /** They've been made afresh (another hat, another weapon): their bones are new ones. */
  moved() {
    this.bones.clear();
    this.eyes?.removeFromParent();
  }

  private bone(root: THREE.Object3D, name: string): THREE.Object3D | null {
    let b = this.bones.get(name);
    if (b === undefined) this.bones.set(name, (b = root.getObjectByName(name) ?? null));
    return b;
  }

  /** A spell thrown or a blow struck: it shows at the hands. */
  cast(root: THREE.Object3D, P: Particles) {
    this.flare = 1;
    const c = HANDS[this.form];
    for (const name of ['handr', 'handl']) {
      const hand = this.bone(root, name);
      if (!hand) continue;
      hand.getWorldPosition(at);
      P.burst(at.x, at.y, at.z, 9, 2.6, { life: 0.45, size: 0.24, color: c.color, fadeTo: c.fadeTo, drag: 4, gravity: this.form === 'coldwarden' ? 5 : 0 });
      P.emit({ x: at.x, y: at.y, z: at.z, life: 0.22, size: 0.9, grow: 1.5, color: c.fadeTo, alpha: 0.5 });
    }
  }

  update(f: AuraFrame, P: Particles) {
    const { dt, clock: t, root, yaw } = f;
    this.seen += ((f.shown && !f.cut ? 1 : 0) - this.seen) * Math.min(1, 9 * dt);
    // (Gone at once from a close-up, and when they are.)
    if (f.cut || !f.shown) this.seen = Math.min(this.seen, f.cut ? 0 : 0.3);
    this.flare = Math.max(0, this.flare - dt * 2.2);
    const { x, y, z } = root.position;
    const hb = this.bone(root, 'head');
    if (hb) hb.getWorldPosition(head);
    else head.set(x, y + 1.6, z);
    if (this.eyes && !this.eyes.parent && hb) {
      // (On one of the new bodies, whose head's a good deal smaller for its bone: where its own were.)
      const own = hb.getObjectByName('eyel')?.position;
      if (isTrying() && own && own.x < 0.15) this.eyes.position.set(0, own.y, own.z), this.eyes.scale.setScalar(own.x / 0.2);
      else this.eyes.position.set(0, 0.3, 0.43), this.eyes.scale.setScalar(1);
      hb.add(this.eyes);
    }
    if (this.mesh) {
      this.mesh.visible = this.seen > 0.02;
      if (this.mesh.visible) this.place(t, x, y, z, yaw, f.from);
    }
    if (!f.shown || dt <= 0) return;
    const some = f.cut ? 0.25 : 1;
    if (this.form === 'coldwarden') this.cold(f, P, some);
    else if (this.form === 'karrow') this.hungry(P, dt, some, x, y, z);
    else if (this.form === 'oldking') this.royal(f, P, some);
    else if (this.form === 'kingsfear') this.dreadful(f, P, some);
    else this.starry(f, P, some);
  }

  private place(t: number, x: number, y: number, z: number, yaw: number, from?: AuraFrame['from']) {
    const mesh = this.mesh!;
    const n = mesh.count;
    const k = this.seen;
    for (let i = 0; i < n; i++) {
      const part = i / n;
      if (this.form === 'coldwarden') {
        // Seven splinters going round at the shoulders, points down, no two at a height; thrown wider by a blow.
        const a = t * 0.7 + part * Math.PI * 2;
        const r = 1.12 + 0.12 * Math.sin(t * 1.3 + i * 2.1) + this.flare * 0.35;
        at.set(x + Math.sin(a) * r, y + 1.75 + 0.42 * Math.sin(i * 2.4) + 0.08 * Math.sin(t * 2 + i), z + Math.cos(a) * r);
        q.setFromEuler(e.set(0.25 * Math.sin(t + i), a + t * 0.9, 0.2));
        const big = (0.13 + 0.06 * ((i * 7) % 3)) * k;
        s.setScalar(big * 1.25);
      } else if (this.form === 'karrow') {
        // Other people's crowns, going round over its horns, where it can keep an eye on them (and you can see past them).
        const a = -t * 0.45 + part * Math.PI * 2;
        const r = 0.64;
        at.set(x + Math.sin(a) * r, y + 2.26 + 0.05 * Math.sin(t * 1.4 + i * 3), z + Math.cos(a) * r);
        q.setFromEuler(e.set(0.22 * Math.sin(t * 0.6 + i), t * 0.8 + i, 0.22 * Math.cos(t * 0.5 + i * 2)));
        s.setScalar(0.25 * k);
      } else if (this.form === 'kingsfear') {
        // All nine of his, in a wheel as tall as you are, going round behind your back: slowly, and never quite level.
        const a = t * 0.16 + part * Math.PI * 2;
        const r = WHEEL + 0.05 * Math.sin(t * 0.9 + i * 1.9) + this.flare * 0.34;
        const ox = Math.sin(a) * r;
        const fx = Math.sin(yaw);
        const fz = Math.cos(yaw);
        const back = 0.62 + 0.06 * Math.sin(t * 1.1 + i * 2.3);
        at.set(x - fx * back + fz * ox, y + 1.55 + Math.cos(a) * r, z - fz * back - fx * ox);
        q.setFromEuler(e.set(0, yaw, 0, 'YXZ')).multiply(turn.setFromAxisAngle(FORWARD, -a)).multiply(tilt.setFromEuler(e.set(0.42 + 0.12 * Math.sin(t * 0.7 + i * 2.7), i * 2.4 + t * 0.25, 0.1 * Math.sin(i * 4.1), 'XYZ')));
        let big = 0.36 * (0.92 + 0.16 * ((i * 5) % 4) / 3 + 0.12 * this.flare) * k;
        if (from) {
          // (One after another, over the top, from where they were.)
          const kk = Math.min(1, Math.max(0, from.k * 1.9 - part * 0.9));
          const go = kk * kk * (3 - 2 * kk);
          const b = part * Math.PI * 2 + t;
          at.set(from.x + Math.sin(b) * 1.5, from.y + 0.7 + 2.4 * Math.min(1, from.k * 6) * (0.6 + 0.4 * Math.sin(i * 2.2)), from.z + Math.cos(b) * 1.5).lerp(s.set(x - fx * back + fz * ox, y + 1.55 + Math.cos(a) * r, z - fz * back - fx * ox), go);
          at.y += Math.sin(Math.PI * go) * 3.2;
          big = 0.36 * k * (1 + 0.6 * Math.sin(Math.PI * go));
        }
        s.setScalar(big);
      } else {
        // Nine of them, one for each king, stood in a ring behind the head, and turning about as fast as a clock's hand.
        const a = t * 0.12 + part * Math.PI * 2;
        const back = 0.34;
        const r = 0.72 + this.flare * 0.1;
        const ox = Math.sin(a) * r;
        const fx = Math.sin(yaw);
        const fz = Math.cos(yaw);
        at.set(head.x - fx * back + fz * ox, head.y + 0.28 + Math.cos(a) * r, head.z - fz * back - fx * ox);
        q.setFromEuler(e.set(0, yaw, 0, 'YXZ')).multiply(turn.setFromAxisAngle(FORWARD, -a));
        // (And one after another, round and round, each of them's the bright one.)
        const lit = Math.max(0, Math.cos(t * 0.9 - part * Math.PI * 2)) ** 6;
        s.setScalar((0.28 + 0.05 * lit + 0.07 * this.flare) * k);
        mesh.setColorAt(i, tint.set('#ff9000').lerp(PALE, 0.02 + 0.75 * lit + 0.2 * this.flare));
      }
      mesh.setMatrixAt(i, m.compose(at, q, s));
      e.order = 'XYZ';
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (this.ring) {
      this.ring.visible = !from || from.k > 0.75;
      this.ring.position.set(x - Math.sin(yaw) * 0.62, y + 1.55, z - Math.cos(yaw) * 0.62);
      this.ring.rotation.set(0, yaw, -t * 0.16, 'YXZ');
      this.ring.scale.setScalar(k * (1 + this.flare * 0.25));
      (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.55 + 0.2 * Math.sin(t * 2.1) + 0.25 * this.flare;
    }
    if (mesh.instanceColor && this.form === 'oldking') mesh.instanceColor.needsUpdate = true;
  }

  /** Cold coming off the shoulders and running down to the ground, and frost on what they pass over. */
  private cold(f: AuraFrame, P: Particles, some: number) {
    const { x, y, z } = f.root.position;
    for (let n = due(9 * some, f.dt); n > 0; n--) {
      const a = Math.random() * Math.PI * 2;
      P.emit({ x: x + Math.sin(a) * 0.5, y: y + 1.85, z: z + Math.cos(a) * 0.5, vx: Math.sin(a) * 0.5, vy: -1.1, vz: Math.cos(a) * 0.5, spread: 0.15, life: 1.2, size: 0.75, grow: 1.7, color: '#dff5ff', alpha: 0.13, drag: 0.6, glow: false });
    }
    for (let n = due(7 * some, f.dt); n > 0; n--) P.emit({ x: x + (Math.random() - 0.5) * 1.5, y: y + 0.4 + Math.random() * 1.7, z: z + (Math.random() - 0.5) * 1.5, vy: -0.35, spread: 0.2, life: 1, size: 0.1, color: '#ffffff', fadeTo: '#6fd2ff', alpha: 0.9 });
    if (f.onGround && f.speed > 1.5) for (let n = due(26 * some, f.dt); n > 0; n--) P.emit({ x: x + (Math.random() - 0.5) * 0.8, y: y + 0.07, z: z + (Math.random() - 0.5) * 0.8, vy: 0.25, spread: 0.2, life: 0.9, size: 0.26, grow: 0.5, color: '#e8f9ff', fadeTo: '#58c4ff', alpha: 0.75, drag: 2 });
  }

  /** Dark coming off it like smoke, and whatever light there is about being drawn in. */
  private hungry(P: Particles, dt: number, some: number, x: number, y: number, z: number) {
    for (let n = due(13 * some, dt); n > 0; n--) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.4 + Math.random() * 0.4;
      // (About its feet: any higher and it's all you can see.)
      P.emit({ x: x + Math.sin(a) * r, y: y + 0.05 + Math.random() * 0.2, z: z + Math.cos(a) * r, vy: 0.2, spread: 0.25, life: 1, size: 0.5, grow: 1.4, color: '#3c1660', fadeTo: '#0c0414', alpha: 0.4, drag: 0.4, glow: false });
    }
    for (let n = due(16 * some, dt); n > 0; n--) {
      const a = Math.random() * Math.PI * 2;
      const r = 1.7 + Math.random() * 0.5;
      const up = Math.random() * 2;
      const life = 0.6;
      P.emit({ x: x + Math.sin(a) * r, y: y + up, z: z + Math.cos(a) * r, vx: (-Math.sin(a) * r) / life, vy: (1.25 - up) / life, vz: (-Math.cos(a) * r) / life, life, size: 0.17, grow: 0.3, color: '#f0c8ff', fadeTo: '#7a1ed2', alpha: 0.85 });
    }
  }

  /** Gold in the air about him, and a ring of it wherever he puts a foot down. */
  private royal(f: AuraFrame, P: Particles, some: number) {
    const { x, y, z } = f.root.position;
    for (let n = due(9 * some, f.dt); n > 0; n--) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.45 + Math.random() * 0.5;
      P.emit({ x: x + Math.sin(a) * r, y: y + 0.1 + Math.random() * 1.2, z: z + Math.cos(a) * r, vy: 0.7, spread: 0.12, life: 1.1, size: 0.14, color: '#fff3c4', fadeTo: '#ff9d2e', alpha: 0.9, drag: 0.4 });
    }
    this.stepped += f.onGround ? f.speed * f.dt : 0;
    if (this.stepped > 2.1 && !f.cut) {
      this.stepped = 0;
      P.ring(x, y + 0.07, z, 14, 2.4, { life: 0.5, size: 0.18, color: '#fff0b8', fadeTo: '#ffab2e', drag: 3.5, vy: -0.25 });
    }
  }

  /** Stars about you; and when you run, wherever you just were is still there for a moment, picked out in them. */
  private starry(f: AuraFrame, P: Particles, some: number) {
    const { x, y, z } = f.root.position;
    for (let n = due(8 * some, f.dt); n > 0; n--) P.emit({ x: x + (Math.random() - 0.5) * 1.3, y: y + 0.2 + Math.random() * 1.9, z: z + (Math.random() - 0.5) * 1.3, vy: 0.2, spread: 0.1, life: 1.1, size: 0.13, color: '#ffffff', fadeTo: '#8d9bff', alpha: 0.95 });
    this.left -= f.dt;
    if (f.cut || this.left > 0 || (f.speed < 4 && !f.dashing)) return;
    this.left = f.dashing ? 0.045 : 0.15;
    for (const [a, b] of FIGURE) {
      const from = this.bone(f.root, a);
      const to = this.bone(f.root, b);
      if (!from || !to) continue;
      from.getWorldPosition(at);
      to.getWorldPosition(head);
      P.emit({ x: at.x, y: at.y, z: at.z, life: 0.85, size: 0.27, grow: 0.35, color: '#ffffff', fadeTo: '#6f7dff', alpha: 0.95 });
      at.lerp(head, 0.5);
      P.emit({ x: at.x, y: at.y, z: at.z, life: 0.7, size: 0.55, grow: 0.6, color: '#7f8cff', fadeTo: '#3a3fd0', alpha: 0.3 });
    }
  }

  /** Dark pouring off the back of them and along the ground, sparks going up through it, and a black footprint with fire
      in it. */
  private dreadful(f: AuraFrame, P: Particles, some: number) {
    const { x, y, z } = f.root.position;
    const bx = -Math.sin(f.yaw);
    const bz = -Math.cos(f.yaw);
    for (let n = due(15 * some, f.dt); n > 0; n--) {
      const o = (Math.random() - 0.5) * 0.9;
      P.emit({ x: x + bx * 0.3 - bz * o, y: y + 0.25 + Math.random() * 1.2, z: z + bz * 0.3 + bx * o, vx: bx * 0.5, vy: -0.25, vz: bz * 0.5, spread: 0.2, life: 1.2, size: 0.62, grow: 1.9, color: '#170d1c', fadeTo: '#060308', alpha: 0.42, drag: 0.5, glow: false });
    }
    for (let n = due(30 * some, f.dt); n > 0; n--) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.35 + Math.random() * 0.75;
      P.emit({ x: x + Math.sin(a) * r, y: y + 0.1 + Math.random() * 0.7, z: z + Math.cos(a) * r, vy: 1.5, spread: 0.2, life: 1.3, size: 0.2, color: '#ffe9a0', fadeTo: '#ff3b08', alpha: 0.95, drag: 0.3 });
    }
    this.stepped += f.onGround ? f.speed * f.dt : 0;
    if (this.stepped > 1.9 && !f.cut) {
      this.stepped = 0;
      P.ring(x, y + 0.06, z, 12, 2.1, { life: 0.55, size: 0.24, color: '#ffc84a', fadeTo: '#d8300a', drag: 3.5, vy: -0.25 });
      P.ring(x, y + 0.1, z, 7, 1.2, { life: 0.9, size: 0.6, grow: 1.6, color: '#170d1c', fadeTo: '#060308', alpha: 0.45, drag: 2.5, vy: -0.2, glow: false });
    }
  }

  dispose() {
    this.eyes?.removeFromParent();
    this.ring?.geometry.dispose();
    (this.ring?.material as THREE.Material | undefined)?.dispose();
    this.mesh?.geometry.dispose();
    (this.mesh?.material as THREE.Material | undefined)?.dispose();
    this.mesh?.dispose();
  }
}

const FORWARD = new THREE.Vector3(0, 0, 1);
const PALE = new THREE.Color('#fff2c8');
const turn = new THREE.Quaternion();
const tilt = new THREE.Quaternion();
/** How far out the crowns go round. */
const WHEEL = 1.42;

/** A crown with a piece out of it: whatever of a whole one isn't in the gap, and the two ends of the break bent out. */
function brokenCrown(): THREE.BufferGeometry {
  const whole = crownGeometry();
  const p = whole.attributes.position as THREE.BufferAttribute;
  const n = whole.attributes.normal as THREE.BufferAttribute;
  const pos: number[] = [];
  const nor: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3;
    const cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    const cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3;
    const a = Math.atan2(cx, cz);
    if (Math.abs(a) < 0.52 + 0.9 * (cy + 0.08)) continue;
    // (Bent, the more the nearer to the break.)
    const bend = 1 + 0.32 * Math.max(0, 1.5 - Math.abs(a)) ** 2;
    for (let k = i; k < i + 3; k++) {
      pos.push(p.getX(k) * bend, p.getY(k) + 0.05 * (bend - 1), p.getZ(k) * bend);
      nor.push(n.getX(k), n.getY(k), n.getZ(k));
    }
  }
  whole.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
/** The ring they're on: thin, and broken in nine places, between one crown and the next. */
function brokenRing(): THREE.BufferGeometry {
  const pos: number[] = [];
  const tube = new THREE.TorusGeometry(WHEEL, 0.017, 4, 126).toNonIndexed();
  const p = tube.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i += 3) {
    const a = Math.atan2(p.getX(i), p.getY(i));
    const near = Math.abs((((a / (Math.PI * 2)) * 9 + 9.5) % 1) - 0.5) * 2;
    if (near < 0.42) continue;
    for (let k = i; k < i + 3; k++) pos.push(p.getX(k), p.getY(k), p.getZ(k));
  }
  tube.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** The time, for the stars in whoever's made of them (one clock for them all). */
export const STARS_TIME = { value: 0 };
/** Make a figure's paint into night sky: its own colours only just showing, stars in the dark of it, and a bright edge. The
    stars keep to the sky, not to the cloth, so as they move they're seen through, like a hole cut in the evening. */
export function starlit(mat: THREE.Material) {
  if (mat.userData.starlit) return;
  mat.userData.starlit = true;
  const was = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    was.call(mat, shader, renderer);
    shader.uniforms.uStars = STARS_TIME;
    shader.fragmentShader = `uniform float uStars;
float starAt(vec2 p, float size) {
  vec2 c = floor(p);
  vec3 h = fract(sin(vec3(dot(c, vec2(12.99, 78.23)), dot(c, vec2(39.35, 11.14)), dot(c, vec2(73.16, 52.24)))) * vec3(437.58, 224.61, 615.27));
  float d = length(fract(p) - 0.25 - 0.5 * h.xy);
  return step(0.6, h.z) * smoothstep(size, size * 0.25, d) * (0.6 + 0.4 * sin(uStars * (1.0 + 3.0 * h.x) + h.y * 40.0));
}
` + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `{
  float edge = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.2);
  vec2 sky = vViewPosition.xy / vViewPosition.z;
  float lum = clamp(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), 0.0, 1.0);
  vec3 dark = mix(vec3(0.018, 0.02, 0.09), vec3(0.1, 0.06, 0.32), clamp(0.5 + 0.5 * normal.y, 0.0, 1.0)) + diffuseColor.rgb * 0.2 + vec3(0.1, 0.12, 0.34) * lum;
  float stars = starAt(sky * 62.0, 0.2) + 0.7 * starAt(sky * 118.0 + 7.3, 0.24);
  outgoingLight = dark + vec3(0.9, 0.94, 1.0) * stars + vec3(0.36, 0.48, 1.0) * edge * 0.95 + totalEmissiveRadiance;
}
#include <opaque_fragment>`,
    );
  };
  mat.customProgramCacheKey = () => `${key}-starlit`;
  mat.needsUpdate = true;
}
/** What an enchanted form has on it (see engine/enchant.ts): how much, and of what color. */
export interface Enchantment {
  color: string;
  n: 1 | 2 | 3;
}
/** Light round the edge of whoever's enchanted, in the color of what's in them; and by the third time there's some of it
    running up through them as well. (One program for all of them: which color, and how much, is told it.) */
export const enchantPaint = ({ color, n }: Enchantment) => (mat: THREE.Material) => {
  if (mat.userData.enchant) return;
  mat.userData.enchant = true;
  const was = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  const uGlow = { value: new THREE.Color(color) };
  const uHow = { value: new THREE.Vector3([0.68, 0.86, 1][n - 1], [2.8, 2.4, 2.1][n - 1], [0, 0.16, 0.42][n - 1]) };
  mat.onBeforeCompile = (shader, renderer) => {
    was.call(mat, shader, renderer);
    Object.assign(shader.uniforms, { uStars: STARS_TIME, uGlow, uHow });
    shader.vertexShader = 'varying vec3 vMade;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vMade = position;');
    shader.fragmentShader = 'uniform float uStars;\nuniform vec3 uGlow;\nuniform vec3 uHow;\nvarying vec3 vMade;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `{
  float edge = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), uHow.y) * uHow.x * (0.88 + 0.12 * sin(uStars * 2.2));
  vec3 p = vMade * 3.1;
  float run = sin(p.y * 1.6 - uStars * 1.7 + 1.4 * sin(p.x * 1.3 + uStars * 0.4) + 1.1 * sin(p.z * 1.7));
  float band = smoothstep(0.86, 1.0, run) * uHow.z;
  float on = clamp(edge * 1.25 + band, 0.0, 1.0);
  outgoingLight = mix(outgoingLight, uGlow * 1.15, on * 0.8) + uGlow * on * 0.35;
}
#include <opaque_fragment>`,
    );
  };
  mat.customProgramCacheKey = () => `${key}-enchant`;
  mat.needsUpdate = true;
};
/** ...and what comes off them, a frame's worth. */
export function shedGlow({ color, n }: Enchantment, f: AuraFrame, P: Particles) {
  if (!f.shown || f.dt <= 0) return;
  const some = f.cut ? 0.3 : 1;
  const { x, y, z } = f.root.position;
  for (let i = due([5, 10, 17][n - 1] * some, f.dt); i > 0; i--) {
    const a = Math.random() * Math.PI * 2;
    const r = 0.45 + Math.random() * 0.4;
    P.emit({ x: x + Math.sin(a) * r, y: y + 0.15 + Math.random() * 1.5, z: z + Math.cos(a) * r, vy: 0.6 + Math.random() * 0.5, spread: 0.18, life: 1.1, size: 0.13 + 0.03 * n, color: i % 3 ? color : '#ffffff', fadeTo: color });
  }
  if (n > 1) for (let i = due((n > 2 ? 7 : 3) * some, f.dt); i > 0; i--) P.emit({ x: x + (Math.random() - 0.5) * 0.7, y: y + 0.4 + Math.random() * 1.2, z: z + (Math.random() - 0.5) * 0.7, vy: 0.35, spread: 0.1, life: 0.8, size: 0.85, grow: 1.4, color, fadeTo: color, alpha: 0.13 });
}
/** Just done: for whoever's stood in front of Bim. */
export function enchantBurst({ color, n }: Enchantment, x: number, y: number, z: number, P: Particles) {
  P.emit({ x, y: y + 1, z, life: 0.3, size: 3 + n, grow: 0.3, color: '#ffffff', fadeTo: color, alpha: 0.7 });
  for (let i = 0; i < n; i++) P.ring(x, y + 0.15 + i * 0.7, z, 20, 3 + i, { life: 0.7, size: 0.26, color: '#ffffff', fadeTo: color, drag: 2.4 });
  P.burst(x, y + 1, z, 16 + 8 * n, 4.5, { life: 0.8, size: 0.24, color: '#ffffff', fadeTo: color, gravity: -1.5, drag: 2.5 });
}
/** Make a figure's paint into what the King used to see: as black as the inside of a chimney, with fire showing through the
    cracks in it. The cracks stay where they are on the body (they go by how it was made, before it's posed), and the fire
    runs up through them. */
export function dreaded(mat: THREE.Material) {
  if (mat.userData.dreaded) return;
  mat.userData.dreaded = true;
  (mat.userData.seat as Seat | undefined)?.eyes.value.set(0, 0, 0, 0); // (nothing looks back out of it)
  const was = mat.onBeforeCompile;
  const key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (shader, renderer) => {
    was.call(mat, shader, renderer);
    shader.uniforms.uStars = STARS_TIME;
    shader.vertexShader = 'varying vec3 vMade;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vMade = position;');
    shader.fragmentShader = 'uniform float uStars;\nvarying vec3 vMade;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `{
  float face = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
  float edge = pow(1.0 - face, 5.0);
  float lum = clamp(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), 0.0, 1.0);
  vec3 p = vMade * 2.9;
  p += 0.55 * sin(p.yzx * 1.7 + 1.3) + 0.3 * sin(p.zxy * 3.9);
  float vein = min(abs(sin(p.x + sin(p.y * 1.3))), min(abs(sin(p.y * 1.1 + 2.0 * sin(p.z * 0.8))) , abs(sin(p.z * 1.2 + sin(p.x * 1.6) + 1.0))) + 0.05);
  float run = 0.55 + 0.45 * sin(vMade.y * 5.0 - uStars * 2.4 + 2.0 * sin(p.x * 0.6));
  float hot = smoothstep(0.06, 0.0, vein) * run;
  float haze = smoothstep(0.26, 0.0, vein) * run;
  vec3 black = vec3(0.008, 0.005, 0.013) + vec3(0.05, 0.03, 0.065) * lum * clamp(0.35 + 0.65 * normal.y, 0.0, 1.0) + outgoingLight * 0.02;
  outgoingLight = black + vec3(1.0, 0.74, 0.26) * hot * 1.35 + vec3(0.85, 0.16, 0.02) * haze * 0.38 + vec3(1.0, 0.36, 0.06) * edge * 0.5 + totalEmissiveRadiance;
}
#include <opaque_fragment>`,
    );
  };
  mat.customProgramCacheKey = () => `${key}-dreaded`;
  mat.needsUpdate = true;
}

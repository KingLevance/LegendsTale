/* What hangs about the forms from the King's Stair, that no other form has: ice turning in the air round the Cold Warden,
   the crowns that What Ate Karrow swallowed still trailing after it, the nine lights at the Old King's back, and the
   stars your own echo leaves behind. One mesh each at the most, drawn in one go, and the rest out of the sparks there
   already are (see vfx.ts). Whoever wears one says where they are; this never moves them. */
import * as THREE from 'three';
import type { OutfitId } from '../engine/types';
import { paint } from './art';
import { crownGeometry } from './characters';
import type { Particles } from './vfx';

export type AuraForm = 'coldwarden' | 'karrow' | 'oldking' | 'starself';
export const hasAura = (id: OutfitId | null | undefined): id is AuraForm => id === 'coldwarden' || id === 'karrow' || id === 'oldking' || id === 'starself';

/** How much bigger than an ordinary mage each of them stands. (Not so much that a saddle or a close-up is wrong for them.) */
export const AURA_SIZE: Partial<Record<AuraForm, number>> = { coldwarden: 1.1, karrow: 1.07, oldking: 1.06 };

/** What each throws off its hands with a spell or a blow. */
const HANDS: Record<AuraForm, { color: string; fadeTo: string }> = {
  coldwarden: { color: '#ffffff', fadeTo: '#4ec8ff' },
  karrow: { color: '#e9b8ff', fadeTo: '#5a12a8' },
  oldking: { color: '#fff6d8', fadeTo: '#ffb52e' },
  starself: { color: '#ffffff', fadeTo: '#7f8cff' },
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

export class Aura {
  /** (In the world, not on the figure, so none of it leans or sways with them.) */
  readonly mesh: THREE.InstancedMesh | null = null;
  private seen = 0;
  private stepped = 0;
  private left = 0;
  private flare = 0;
  private bones = new Map<string, THREE.Object3D | null>();

  constructor(readonly form: AuraForm) {
    const n = form === 'coldwarden' ? 7 : form === 'karrow' ? 5 : form === 'oldking' ? 9 : 0;
    if (!n) return;
    if (form === 'coldwarden') this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0).scale(0.34, 1, 0.24), paint('#a9e6ff', { emissive: '#1f86d8', emissiveIntensity: 0.55, shininess: 90, specular: '#ffffff', flatShading: true }), n);
    else if (form === 'karrow') this.mesh = new THREE.InstancedMesh(crownGeometry(), paint('#f0c23c', { emissive: '#6a3a00', emissiveIntensity: 0.4, shininess: 70, side: THREE.DoubleSide }), n);
    // (Laid over what's behind as well as added to it: only added, against a bright sky they were white, not gold.)
    else this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0).scale(0.17, 1, 0.1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, toneMapped: false }), n);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    if (form === 'oldking') for (let i = 0; i < n; i++) this.mesh.setColorAt(i, tint.set('#ffc34a'));
  }

  /** They've been made afresh (another hat, another weapon): their bones are new ones. */
  moved() {
    this.bones.clear();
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
    if (this.mesh) {
      this.mesh.visible = this.seen > 0.02;
      if (this.mesh.visible) this.place(t, x, y, z, yaw);
    }
    if (!f.shown || dt <= 0) return;
    const some = f.cut ? 0.25 : 1;
    if (this.form === 'coldwarden') this.cold(f, P, some);
    else if (this.form === 'karrow') this.hungry(P, dt, some, x, y, z);
    else if (this.form === 'oldking') this.royal(f, P, some);
    else this.starry(f, P, some);
  }

  private place(t: number, x: number, y: number, z: number, yaw: number) {
    const mesh = this.mesh!;
    const n = mesh.count;
    const k = this.seen;
    for (let i = 0; i < n; i++) {
      const part = i / n;
      if (this.form === 'coldwarden') {
        // Seven splinters going round at the shoulders, points down, no two at a height; thrown wider by a blow.
        const a = t * 0.7 + part * Math.PI * 2;
        const r = 1.12 + 0.12 * Math.sin(t * 1.3 + i * 2.1) + this.flare * 0.35;
        at.set(x + Math.sin(a) * r, y + 1.35 + 0.42 * Math.sin(i * 2.4) + 0.08 * Math.sin(t * 2 + i), z + Math.cos(a) * r);
        q.setFromEuler(e.set(0.25 * Math.sin(t + i), a + t * 0.9, 0.2));
        const big = (0.13 + 0.06 * ((i * 7) % 3)) * k;
        s.setScalar(big * 1.25);
      } else if (this.form === 'karrow') {
        // Other people's crowns, tipping over and over as they come along behind.
        const a = -t * 0.45 + part * Math.PI * 2;
        const r = 1.34 + 0.12 * Math.sin(t * 0.8 + i * 1.7);
        at.set(x + Math.sin(a) * r, y + 1.15 + 0.6 * Math.sin(i * 2.2 + 0.4) + 0.1 * Math.sin(t * 1.4 + i * 3), z + Math.cos(a) * r);
        q.setFromEuler(e.set(0.5 * Math.sin(t * 0.6 + i), t * 0.8 + i, 0.6 * Math.cos(t * 0.5 + i * 2)));
        s.setScalar(0.27 * k);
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
    if (mesh.instanceColor && this.form === 'oldking') mesh.instanceColor.needsUpdate = true;
  }

  /** Cold coming off the shoulders and running down to the ground, and frost where they tread. */
  private cold(f: AuraFrame, P: Particles, some: number) {
    const { x, y, z } = f.root.position;
    for (let n = due(9 * some, f.dt); n > 0; n--) {
      const a = Math.random() * Math.PI * 2;
      P.emit({ x: x + Math.sin(a) * 0.5, y: y + 1.45, z: z + Math.cos(a) * 0.5, vx: Math.sin(a) * 0.5, vy: -0.9, vz: Math.cos(a) * 0.5, spread: 0.15, life: 1.2, size: 0.75, grow: 1.7, color: '#dff5ff', alpha: 0.13, drag: 0.6, glow: false });
    }
    for (let n = due(7 * some, f.dt); n > 0; n--) P.emit({ x: x + (Math.random() - 0.5) * 1.5, y: y + 0.4 + Math.random() * 1.7, z: z + (Math.random() - 0.5) * 1.5, vy: -0.35, spread: 0.2, life: 1, size: 0.1, color: '#ffffff', fadeTo: '#6fd2ff', alpha: 0.9 });
    if (f.onGround && f.speed > 1.5) for (let n = due(26 * some, f.dt); n > 0; n--) P.emit({ x: x + (Math.random() - 0.5) * 0.8, y: y + 0.07, z: z + (Math.random() - 0.5) * 0.8, vy: 0.25, spread: 0.2, life: 0.9, size: 0.26, grow: 0.5, color: '#e8f9ff', fadeTo: '#58c4ff', alpha: 0.75, drag: 2 });
  }

  /** Dark coming off it like smoke, and whatever light there is about being drawn in. */
  private hungry(P: Particles, dt: number, some: number, x: number, y: number, z: number) {
    for (let n = due(13 * some, dt); n > 0; n--) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.3 + Math.random() * 0.35;
      P.emit({ x: x + Math.sin(a) * r, y: y + 0.2 + Math.random() * 1.5, z: z + Math.cos(a) * r, vy: 0.75, spread: 0.2, life: 1, size: 0.62, grow: 1.5, color: '#2a1040', fadeTo: '#0c0414', alpha: 0.42, drag: 0.4, glow: false });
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

  dispose() {
    this.mesh?.geometry.dispose();
    (this.mesh?.material as THREE.Material | undefined)?.dispose();
    this.mesh?.dispose();
  }
}

const FORWARD = new THREE.Vector3(0, 0, 1);
const PALE = new THREE.Color('#fff2c8');
const turn = new THREE.Quaternion();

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

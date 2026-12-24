/* The hero's gear beyond the staff: a grimoire that floats at your side, the mana sword's hilt and blade (and the light
   trail a swing leaves), the paper pages a grimoire throws, and the swirling face of a portal. */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, portalMaterial } from './art';

const part = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
};
const additive = (color: THREE.ColorRepresentation, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });

// ---------------------------------------------------------------------------------------------------------------
// The grimoire: two halves hinged at the spine (which runs along z), a page that turns, and two rune rings beneath.

export interface Book {
  group: THREE.Group;
  left: THREE.Group;
  right: THREE.Group;
  page: THREE.Mesh;
  rings: THREE.Mesh[];
  ringMat: THREE.MeshBasicMaterial;
  jewel: THREE.Mesh;
  /** 0 shut .. 1 wide open. */
  setOpen(open: number, flip: number): void;
}

export function makeBook(cover: string, trim: string, glow: string): Book {
  const group = new THREE.Group();
  const coverMat = paint(cover, { shininess: 26 });
  const trimMat = paint(trim, { shininess: 60, specular: '#3a3a3a' });
  const paper = paint('#fff4d6', { shininess: 6 });
  const ink = new THREE.MeshBasicMaterial({ color: '#5a4a3a' });
  const halfOf = (side: 1 | -1) => {
    const g = new THREE.Group();
    g.add(part(new RoundedBoxGeometry(0.52, 0.05, 0.7, 2, 0.02), coverMat, side * 0.26, -0.02, 0));
    g.add(part(new RoundedBoxGeometry(0.47, 0.06, 0.62, 2, 0.02), paper, side * 0.245, 0.03, 0));
    for (let i = 0; i < 5; i++) g.add(part(new THREE.BoxGeometry(0.3 - (i % 2) * 0.08, 0.005, 0.025), ink, side * (0.25 - (i % 2) * 0.03), 0.063, -0.2 + i * 0.1));
    for (const z of [-0.33, 0.33]) g.add(part(new THREE.BoxGeometry(0.1, 0.07, 0.1), trimMat, side * 0.48, -0.01, z));
    return g;
  };
  const right = halfOf(1);
  const left = halfOf(-1);
  group.add(right, left);
  const spine = part(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 12).rotateX(Math.PI / 2), coverMat, 0, -0.02, 0);
  group.add(spine);
  // A jewel on the front cover (the outside of the right half).
  const jewel = part(new THREE.OctahedronGeometry(0.075, 0), new THREE.MeshBasicMaterial({ color: glow }), 0.26, -0.065, 0);
  right.add(jewel);
  const page = part(new THREE.PlaneGeometry(0.46, 0.6).rotateX(-Math.PI / 2).translate(0.235, 0, 0), paper);
  page.position.y = 0.07;
  (page.material as THREE.MeshPhongMaterial).side = THREE.DoubleSide;
  group.add(page);
  const ringMat = additive(glow, 0.7);
  const rings = [0.42, 0.3].map((r, i) => {
    const m = part(new THREE.TorusGeometry(r, 0.018, 6, 40).rotateX(Math.PI / 2), ringMat, 0, -0.32 - i * 0.08, 0);
    group.add(m);
    return m;
  });
  for (const o of [right, left, spine, jewel, page]) o.castShadow = true;
  group.traverse((o) => ((o as THREE.Mesh).castShadow = (o as THREE.Mesh).isMesh && (o as THREE.Mesh).material !== ringMat));
  const setOpen = (open: number, flip: number) => {
    // Shut, both halves stand up against each other; open, they lie nearly flat in a shallow V.
    const a = Math.PI / 2 - open * (Math.PI / 2 - 0.2);
    right.rotation.z = a;
    left.rotation.z = -a;
    page.rotation.z = a + flip * (Math.PI - 2 * a);
    page.visible = open > 0.3;
  };
  setOpen(0, 0);
  return { group, left, right, page, rings, ringMat, jewel, setOpen };
}

// ---------------------------------------------------------------------------------------------------------------
// The mana sword: a hilt built along +y from the grip (as the other weapons are), and a blade of light above it that
// grows out of the emitter when lit.

export const BLADE_LENGTH = 1.75;

/** The Sword of Nine Kings, made of steel and always there: royal blue down the middle of a long gilded blade, a crown for
    its guard, and nine names up it that light (`names`, the first king's nearest the hand). Its grip's at the origin. */
export function kingSword(color: string): { solid: THREE.Mesh[]; names: THREE.Mesh[] } {
  const gold = paint('#e6b84a', { shininess: 130, specular: '#8a7038' });
  const steel = paint('#f1ead6', { shininess: 140, specular: '#8a8672' });
  const blue = paint('#2546b8', { shininess: 80, specular: '#5a78e0' });
  const L = BLADE_LENGTH + 0.1;
  const outline = new THREE.Shape();
  outline.moveTo(-0.085, 0);
  outline.lineTo(-0.115, 0.1);
  outline.lineTo(-0.082, 0.24);
  outline.lineTo(-0.076, L - 0.3);
  outline.lineTo(0, L);
  outline.lineTo(0.076, L - 0.3);
  outline.lineTo(0.082, 0.24);
  outline.lineTo(0.115, 0.1);
  outline.lineTo(0.085, 0);
  const slab = (d: number) => new THREE.ExtrudeGeometry(outline, { depth: d, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.014, bevelSegments: 1 }).translate(0, 0.25, -d / 2);
  const guard: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.075, 0.06, 0.09, 12).translate(0, 0.21, 0)];
  // (A crown, lying along the guard: five points up to either side of the blade.)
  guard.push(new THREE.BoxGeometry(0.56, 0.055, 0.1).translate(0, 0.21, 0));
  for (const s of [-1, 1]) {
    [0.14, 0.205, 0.27].forEach((x, i) => guard.push(new THREE.ConeGeometry(0.032, 0.1 + 0.03 * i, 6).translate(s * x, 0.27 + 0.015 * i, 0)));
    guard.push(new THREE.SphereGeometry(0.045, 10, 8).translate(s * 0.29, 0.21, 0));
  }
  guard.push(new THREE.SphereGeometry(0.062, 12, 9).translate(0, -0.19, 0));
  const solid = [
    part(mergeGeometries(guard.map((g) => (g.index ? g.toNonIndexed() : g)))!, gold),
    part(new THREE.CylinderGeometry(0.042, 0.046, 0.34, 12).translate(0, 0.02, 0), blue),
    part(slab(0.03), steel),
    part(new THREE.BoxGeometry(0.062, L - 0.42, 0.066).translate(0, 0.25 + (L - 0.42) / 2 + 0.06, 0), blue),
  ];
  const lit = new THREE.MeshBasicMaterial({ color });
  const names = Array.from({ length: 9 }, (_, i) => part(new THREE.OctahedronGeometry(0.03).scale(0.85, 1.7, 1.5), lit, 0, 0.42 + i * ((L - 0.56) / 8), 0));
  return { solid, names };
}

export function makeHilt(color: string, demon = false, crown = false): { hilt: THREE.Group; blade: THREE.Group; names?: THREE.Mesh[] } {
  if (crown) {
    const hilt = new THREE.Group();
    const { solid, names } = kingSword(color);
    hilt.add(...solid, ...names);
    for (const o of solid) o.castShadow = true;
    const blade = new THREE.Group();
    blade.position.y = 0.25;
    const sheen = part(new THREE.CylinderGeometry(0.06, 0.15, BLADE_LENGTH + 0.16, 12, 1, true).translate(0, BLADE_LENGTH / 2 + 0.06, 0), additive(color, 0.4));
    sheen.renderOrder = 4;
    blade.add(sheen);
    blade.scale.set(1, 0.001, 1);
    blade.visible = false;
    hilt.add(blade);
    hilt.rotation.z = 1.25;
    hilt.name = 'kinghilt';
    return { hilt, blade, names };
  }
  const hilt = new THREE.Group();
  // (A demon's: blackened iron, a blade black at its heart, and teeth of red crystal down its edge.)
  const metal = demon ? paint('#3a2a30', { shininess: 70, specular: '#5a3038' }) : paint('#c9ced8', { shininess: 90, specular: '#5a5a5a' });
  const dark = paint(demon ? '#14080c' : '#2c2a36', { shininess: 30 });
  hilt.add(part(new THREE.CylinderGeometry(0.05, 0.055, 0.34, 14), dark, 0, 0.02, 0));
  for (const y of [-0.08, 0.04]) hilt.add(part(new THREE.TorusGeometry(0.056, 0.012, 6, 16).rotateX(Math.PI / 2), metal, 0, y, 0));
  hilt.add(part(new THREE.CylinderGeometry(0.068, 0.058, 0.11, 14), metal, 0, 0.2, 0));
  hilt.add(part(new THREE.SphereGeometry(0.05, 12, 8), metal, 0, -0.16, 0));
  const gem = part(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color }), 0.06, 0.2, 0);
  hilt.add(gem);
  hilt.traverse((o) => ((o as THREE.Mesh).castShadow = (o as THREE.Mesh).isMesh));
  // The blade: a white-hot core in a coloured glow, each with a rounded tip. Scaled along y to ignite.
  const blade = new THREE.Group();
  blade.position.y = 0.25;
  const core = new THREE.MeshBasicMaterial({ color: demon ? '#1a0207' : '#ffffff' });
  const aura = additive(color, demon ? 0.7 : 0.55);
  if (demon) {
    const tooth = new THREE.ConeGeometry(0.045, 0.2, 4);
    const teeth: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 6; i++) {
      const y = BLADE_LENGTH * (0.16 + i * 0.13);
      teeth.push(tooth.clone().rotateZ(-0.9).translate(0.09, y, 0));
    }
    const edge = part(mergeGeometries(teeth)!, additive('#ff6a74', 0.9));
    edge.renderOrder = 4;
    blade.add(edge);
  }
  blade.add(part(new THREE.CylinderGeometry(0.032, 0.036, BLADE_LENGTH, 10).translate(0, BLADE_LENGTH / 2, 0), core));
  blade.add(part(new THREE.SphereGeometry(0.032, 10, 6), core, 0, BLADE_LENGTH, 0));
  const outer = part(new THREE.CylinderGeometry(0.1, 0.11, BLADE_LENGTH + 0.06, 12, 1, true).translate(0, BLADE_LENGTH / 2, 0), aura);
  outer.renderOrder = 4;
  blade.add(outer);
  const cap = part(new THREE.SphereGeometry(0.105, 12, 8), aura, 0, BLADE_LENGTH + 0.02, 0);
  cap.renderOrder = 4;
  blade.add(cap);
  blade.scale.set(1, 0.001, 1);
  blade.visible = false;
  hilt.add(blade);
  // Held in a relaxed low guard: angled forward and out from the fist, not straight down into the ground.
  hilt.rotation.z = 1.25;
  hilt.name = 'hilt';
  return { hilt, blade };
}

/** The ribbon of light a swing leaves: where the blade has been for the last moment, thinning out behind it. A cut goes
    half round you in two or three frames, so the places between them are filled in along the curve it went by. */
const TRAIL_LIFE = 0.17;
const TRAIL_FILL = 6;
export class SwingTrail {
  readonly mesh: THREE.Mesh;
  private pos: Float32Array;
  private col: Float32Array;
  private age: Float32Array;
  private lit: Float32Array;
  private color = new THREE.Color();
  private core = new THREE.Color();
  /** Where it was the last two times. */
  private was: Float32Array[] = [];

  constructor(
    color: string,
    private n = 72,
  ) {
    const n3 = n * 3 * 3;
    this.pos = new Float32Array(n3);
    this.col = new Float32Array(n3);
    this.age = new Float32Array(n).fill(9);
    this.lit = new Float32Array(n);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    // (Three to each place: the hilt end, most of the way along, and the point. It's brightest along the edge.)
    const index: number[] = [];
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < 2; k++) {
        const a = i * 3 + k;
        index.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
      }
    geo.setIndex(index);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.visible = false;
    this.color.set(color);
    this.core.set(color).lerp(new THREE.Color('#ffffff'), 0.7);
  }

  private add(at: ArrayLike<number>, age: number, lit: number) {
    const { pos, n } = this;
    pos.copyWithin(9, 0, (n - 1) * 9);
    this.age.copyWithin(1, 0, n - 1);
    this.lit.copyWithin(1, 0, n - 1);
    for (let c = 0; c < 3; c++) {
      pos[c] = at[c];
      pos[c + 3] = at[c] + (at[c + 3] - at[c]) * 0.72;
      pos[c + 6] = at[c + 3];
    }
    this.age[0] = age;
    this.lit[0] = lit;
  }

  /** Add where the blade is now, `dt` since the last. (Not for a blade that's only being carried about: `on`.) */
  push(base: THREE.Vector3, tip: THREE.Vector3, on: number, dt: number) {
    if (dt <= 1e-4) return;
    const { col, n, was } = this;
    const now = Float32Array.of(base.x, base.y, base.z, tip.x, tip.y, tip.z);
    for (let i = 0; i < n; i++) this.age[i] += dt;
    const p1 = was[0];
    // (By how fast the point's going: it lights as the blow comes round, and not while it's drawn back.)
    const far = p1 ? Math.hypot(now[3] - p1[3], now[4] - p1[4], now[5] - p1[5]) : 0;
    const lit = far > 6 ? 0 : on * Math.min(1, Math.max(0, (far / dt - 9) / 16));
    if (p1 && lit > 0) {
      // (The first of it: whatever the blade was doing before this isn't part of the curve.)
      const p0 = (this.lit[0] > 0 && was[1]) || p1;
      // (Begun from here, dark: not run on from wherever the last one ended.)
      if (!(this.lit[0] > 0)) this.add(p1, dt, 0);
      const at = new Float32Array(6);
      for (let f = 1; f <= TRAIL_FILL; f++) {
        const k = f / TRAIL_FILL;
        const [k2, k3] = [k * k, k * k * k];
        for (let c = 0; c < 6; c++) {
          const m0 = (now[c] - p0[c]) / 2;
          const m1 = 2 * (now[c] - p1[c]) - m0;
          at[c] = (2 * k3 - 3 * k2 + 1) * p1[c] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * now[c] + (k3 - k2) * m1;
        }
        this.add(at, dt * (1 - k), lit);
      }
    } else if (this.lit[0] > 0) this.add(now, 0, 0);
    this.was = [now, p1 ?? now];
    let any = false;
    for (let i = 0; i < n; i++) {
      const f = Math.max(0, 1 - this.age[i] / TRAIL_LIFE) * this.lit[i];
      if (f > 0) any = true;
      for (let k = 0; k < 3; k++) {
        const o = (i * 3 + k) * 3;
        const w = f * (k === 0 ? 0 : k === 1 ? 0.38 * f : 1);
        const c = k === 2 ? this.core : this.color;
        col[o] = c.r * w;
        col[o + 1] = c.g * w;
        col[o + 2] = c.b * w;
      }
    }
    this.mesh.visible = any;
    if (!any) return;
    this.mesh.geometry.attributes.position.needsUpdate = true;
    this.mesh.geometry.attributes.color.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Pages in flight.

export const PAGE_GEOMETRY = new THREE.PlaneGeometry(0.75, 1);
export const pageMaterial = () => new THREE.MeshBasicMaterial({ color: '#fff4d6', side: THREE.DoubleSide });

/** A portal torn open in the sky: a glowing ring around a spiral face, lying flat and facing down. */
export function makeSkyPortal(color: string): { group: THREE.Group; face: THREE.ShaderMaterial; ring: THREE.MeshBasicMaterial } {
  const group = new THREE.Group();
  const face = portalMaterial(color, '#fff6ff');
  const disc = part(new THREE.CircleGeometry(3, 48).rotateX(Math.PI / 2), face);
  disc.renderOrder = 2;
  const ring = additive(color, 0.95);
  const rim = part(new THREE.TorusGeometry(3.05, 0.22, 10, 56).rotateX(Math.PI / 2), ring);
  const outer = part(new THREE.TorusGeometry(3.6, 0.06, 6, 56).rotateX(Math.PI / 2), additive('#ffffff', 0.5));
  group.add(disc, rim, outer);
  return { group, face, ring };
}

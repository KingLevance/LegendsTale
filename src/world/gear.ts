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

export function makeHilt(color: string, demon = false): { hilt: THREE.Group; blade: THREE.Group; core: THREE.MeshBasicMaterial; aura: THREE.MeshBasicMaterial } {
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
  return { hilt, blade, core, aura };
}

/** The ribbon of light a swing leaves: the last few positions of the blade's base and tip, fading out behind it. */
export class SwingTrail {
  readonly mesh: THREE.Mesh;
  private pos: Float32Array;
  private col: Float32Array;
  private n: number;
  private color = new THREE.Color();
  private filled = 0;

  constructor(color: string, samples = 12) {
    this.n = samples;
    this.pos = new Float32Array(samples * 2 * 3);
    this.col = new Float32Array(samples * 2 * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const index: number[] = [];
    for (let i = 0; i < samples - 1; i++) {
      const a = i * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setIndex(index);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.visible = false;
    this.color.set(color);
  }

  /** Add where the blade is now, at this brightness (0 lets the trail die away). */
  push(base: THREE.Vector3, tip: THREE.Vector3, strength: number) {
    const { pos, col, n } = this;
    pos.copyWithin(6, 0, (n - 1) * 6);
    pos[0] = base.x;
    pos[1] = base.y;
    pos[2] = base.z;
    pos[3] = tip.x;
    pos[4] = tip.y;
    pos[5] = tip.z;
    this.filled = strength > 0 ? Math.min(n, this.filled + 1) : 0;
    for (let i = 0; i < n; i++) {
      // Brightest at the newest sample and towards the tip.
      const f = i < this.filled ? strength * (1 - i / n) : 0;
      for (let k = 0; k < 2; k++) {
        const o = (i * 2 + k) * 3;
        const w = f * (k ? 1 : 0.15);
        col[o] = this.color.r * w;
        col[o + 1] = this.color.g * w;
        col[o + 2] = this.color.b * w;
      }
    }
    const geo = this.mesh.geometry;
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    this.mesh.visible = this.filled > 1;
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

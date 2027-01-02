/* The staffs, each made as its maker (and its element) would have it, along +y from where the hand closes: a wand of
   turned wood, a gnarled oak branch grown round its orb, an iron rod with a brazier for a head, a storm's tuning fork,
   an archmage's crescent of silver with ice afloat in it, and a pillar of living rock with a coal burning in its head.
   Everything of one colour is joined into one piece, so a staff costs a handful of draws. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { StaffId } from '../engine/types';
import { paint } from './art';
import { clearingLight } from './clearing';
import { isTrying } from './newlook';

export interface MadeStaff {
  g: THREE.Group;
  tip: THREE.Mesh;
  halo: THREE.Mesh;
  /** What turns, or floats, about its head: each about its own y, this fast. */
  spin: { o: THREE.Object3D; rate: number; bob?: number }[];
}

/** What it sheds as it's carried: how many motes a second, which way they go and how big. */
export const STAFF_SPILL: Partial<Record<StaffId, { rate: number; vy: number; size: number; life: number; spread: number; alpha?: number }>> = {
  emberrod: { rate: 34, vy: 1.7, size: 0.34, life: 0.5, spread: 0.35 },
  stormcaller: { rate: 16, vy: 0.2, size: 0.16, life: 0.2, spread: 2.6 },
  archstaff: { rate: 14, vy: -0.9, size: 0.17, life: 1.1, spread: 0.4 },
  stoneheart: { rate: 12, vy: 1.2, size: 0.2, life: 0.7, spread: 0.3 },
};

const mats = new Map<string, THREE.MeshPhongMaterial>();
function mat(color: string, shininess = 40, glow = 0): THREE.MeshPhongMaterial {
  const key = `${color}:${shininess}:${glow}`;
  let m = mats.get(key);
  if (!m) mats.set(key, (m = paint(color, { shininess, specular: shininess > 90 ? '#6a6a6a' : '#1a1a1a', ...(glow ? { emissive: color, emissiveIntensity: glow } : {}) })));
  return m;
}
const made = new Map<string, THREE.BufferGeometry>();
/** Several shapes joined into one (made once). */
function join(key: string, parts: () => THREE.BufferGeometry[]): THREE.BufferGeometry {
  let g = made.get(key);
  if (!g) {
    g = mergeGeometries(
      parts().map((p) => {
        const q = p.index ? p.toNonIndexed() : p;
        for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal') q.deleteAttribute(n);
        return q;
      }),
    )!;
    made.set(key, g);
  }
  return g;
}
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = true;
  return o;
};
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** A branch: a tube along a line of points, narrowing toward its end. */
function branch(pts: THREE.Vector3[], r0: number, r1: number, sides = 7, steps = 18): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts);
  const g = new THREE.TubeGeometry(curve, steps, 1, sides, false);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const c = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) {
    curve.getPointAt(i / steps, c);
    const r = r0 + (r1 - r0) * (i / steps);
    for (let j = 0; j <= sides; j++) {
      const n = i * (sides + 1) + j;
      pos.setXYZ(n, c.x + (pos.getX(n) - c.x) * r, c.y + (pos.getY(n) - c.y) * r, c.z + (pos.getZ(n) - c.z) * r);
    }
  }
  g.computeVertexNormals();
  return g;
}
const ring = (r: number, t: number, y: number, sides = 20) => new THREE.TorusGeometry(r, t, 8, sides).rotateX(Math.PI / 2).translate(0, y, 0);
const rod = (r0: number, r1: number, from: number, to: number, sides = 12) => new THREE.CylinderGeometry(r1, r0, to - from, sides).translate(0, (from + to) / 2, 0);
/** A lump of rough stone. */
function rock(r: number, sx: number, sy: number, sz: number, seed: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(r, 1).toNonIndexed();
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const k = 0.86 + 0.28 * Math.abs(Math.sin(x * 31 + y * 57 + z * 43 + seed * 7.3));
    p.setXYZ(i, x * k * sx, y * k * sy, z * k * sz);
  }
  g.computeVertexNormals();
  return g;
}

/** The light in its head: a ball (or a crystal) of its colour, and the haze round it. */
function light(color: string, y: number, r: number, crystal = false) {
  const tip = new THREE.Mesh(
    crystal
      ? join(`crystal${r}`, () => [new THREE.ConeGeometry(r * 0.72, r * 1.9, 6).translate(0, r * 0.95, 0), new THREE.ConeGeometry(r * 0.72, r * 1.2, 6).rotateX(Math.PI).translate(0, -r * 0.6, 0)])
      : join(`ball${r}`, () => [new THREE.SphereGeometry(r, 20, 14)]),
    new THREE.MeshBasicMaterial({ color }),
  );
  tip.position.y = y;
  const halo = new THREE.Mesh(join(`halo${r}`, () => [new THREE.SphereGeometry(r * 1.5, 18, 12)]), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.y = y;
  if (isTrying()) for (const m of [tip, halo]) clearingLight(m.material);
  return { tip, halo };
}

export function makeStaff(id: StaffId, color: string): MadeStaff {
  const g = new THREE.Group();
  const spin: MadeStaff['spin'] = [];
  const add = (key: string, m: THREE.Material, parts: () => THREE.BufferGeometry[]) => {
    const o = mesh(join(`${id}:${key}`, parts), m);
    g.add(o);
    return o;
  };
  let l: ReturnType<typeof light>;
  switch (id) {
    case 'wand':
      // Turned wood, a hand and a half long, a star in its tip.
      add('wood', mat('#6b4226', 60), () => [rod(0.045, 0.028, 0.1, 1.02), rod(0.06, 0.06, -0.26, 0.1, 14), new THREE.SphereGeometry(0.085, 12, 9).translate(0, -0.29, 0)]);
      add('brass', mat('#ffd24a', 110), () => [ring(0.062, 0.02, 0.12), ring(0.06, 0.016, -0.2), ring(0.045, 0.015, 0.55), rod(0.03, 0.07, 0.98, 1.08)]);
      l = light(color, 1.17, 0.12);
      break;
    case 'emberrod':
      // Black iron, and a brazier's basket of claws about a live flame.
      add('iron', mat('#3b3338', 90), () => [
        rod(0.075, 0.06, -0.65, 1.8, 8),
        new THREE.ConeGeometry(0.09, 0.3, 8).rotateX(Math.PI).translate(0, -0.78, 0),
        rod(0.07, 0.24, 1.8, 2.0, 8),
        ...[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          const p = (r: number, y: number) => v(Math.sin(a) * r, y, Math.cos(a) * r);
          return branch([p(0.2, 1.95), p(0.38, 2.15), p(0.36, 2.42), p(0.17, 2.68)], 0.05, 0.012, 6, 10);
        }),
      ]);
      add('copper', mat('#d2632c', 110), () => [ring(0.1, 0.035, 1.72), ring(0.255, 0.03, 2.0), ring(0.08, 0.028, 0.3), ring(0.08, 0.028, -0.3)]);
      add('ember', mat('#ff6a1c', 20, 1.2), () => [0, 1, 2].map((i) => new THREE.BoxGeometry(0.03, 0.3, 0.16).rotateY((i / 3) * Math.PI).translate(0, 1.35, 0)));
      l = light(color, 2.28, 0.21);
      break;
    case 'stormcaller':
      // A tuning fork for the sky: two tines swept like horns, and the charge between them.
      add('steel', mat('#5a6f9c', 120), () => [
        rod(0.07, 0.06, -0.65, 1.75, 10),
        new THREE.OctahedronGeometry(0.15).translate(0, -0.72, 0),
        ...[-1, 1].map((s) => branch([v(0, 1.68, 0), v(s * 0.3, 1.85, 0), v(s * 0.42, 2.2, 0), v(s * 0.2, 2.55, 0), v(s * 0.34, 2.98, 0)], 0.085, 0.012, 7, 16)),
        ...[-1, 1].map((s) => new THREE.ConeGeometry(0.055, 0.42, 5).rotateZ(-s * 2.1).translate(s * 0.55, 2.08, 0)),
      ]);
      add('gold', mat('#ffd24a', 110), () => [ring(0.1, 0.035, 1.66), ring(0.09, 0.03, 1.5), ring(0.08, 0.025, 0.25), ring(0.08, 0.025, -0.3), new THREE.SphereGeometry(0.11, 12, 8).translate(0, 1.74, 0)]);
      l = light(color, 2.2, 0.17);
      {
        // Two hoops turning about the charge, one inside the other.
        const hoops = new THREE.Group();
        const a = mesh(join('storm:hoop', () => [new THREE.TorusGeometry(0.27, 0.014, 6, 28)]), mat('#ffe14d', 90, 0.8));
        const b = a.clone();
        b.rotation.set(Math.PI / 2, 0.5, 0);
        hoops.add(a, b);
        hoops.position.y = 2.2;
        g.add(hoops);
        spin.push({ o: hoops, rate: 4 });
      }
      break;
    case 'archstaff':
      // Pale silver, wound with gold; a crescent moon for its head, and in the moon a spar of ice, turning.
      add('silver', mat('#e8eef8', 120), () => {
        const moon = new THREE.Shape();
        moon.absarc(0, 0, 0.52, -Math.PI * 1.32, Math.PI * 0.32, false);
        moon.absarc(0, 0.13, 0.4, Math.PI * 0.27, -Math.PI * 1.27, true);
        return [
          rod(0.075, 0.055, -0.65, 1.82, 12),
          new THREE.ConeGeometry(0.075, 0.32, 10).rotateX(Math.PI).translate(0, -0.8, 0),
          new THREE.ExtrudeGeometry(moon, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: 2, curveSegments: 22 }).translate(0, 2.36, -0.025),
        ];
      });
      add('gold', mat('#ffd24a', 110), () => {
        const wind = Array.from({ length: 15 }, (_, i) => v(Math.sin(i * 0.9) * 0.075, 0.55 + i * 0.08, Math.cos(i * 0.9) * 0.075));
        return [branch(wind, 0.018, 0.018, 5, 60), ring(0.09, 0.035, 1.8), ring(0.09, 0.03, 0.35), ring(0.085, 0.03, -0.35), new THREE.OctahedronGeometry(0.09).translate(0, 1.97, 0.09), new THREE.SphereGeometry(0.05, 8, 6).translate(0.33, 2.79, 0), new THREE.SphereGeometry(0.05, 8, 6).translate(-0.33, 2.79, 0)];
      });
      l = light(color, 2.5, 0.2, true);
      {
        const bits = new THREE.Group();
        const chip = join('arch:chip', () => [0, 1, 2, 3].map((i) => new THREE.OctahedronGeometry(0.055).scale(0.7, 1.6, 0.7).translate(Math.sin((i * Math.PI) / 2) * 0.68, (i % 2) * 0.16 - 0.08, Math.cos((i * Math.PI) / 2) * 0.68)));
        bits.add(mesh(chip, mat('#bfeaff', 120, 0.7)));
        bits.position.y = 2.42;
        g.add(bits);
        spin.push({ o: bits, rate: 1.1, bob: 0.06 }, { o: l.tip, rate: 1.6 });
      }
      break;
    case 'stoneheart':
      // Living rock, stacked and split, the heat showing in its seams; three slabs closed about a coal.
      add('rock', mat('#7d756c', 12), () => [
        ...[-0.5, -0.12, 0.26, 0.64, 1.02, 1.4].map((y, i) => rock(0.13, 0.95 - (i % 2) * 0.15, 1.65, 0.95 - ((i + 1) % 2) * 0.12, i)),
        rock(0.24, 1.15, 0.7, 1.15, 9).translate(0, 1.72, 0),
      ].map((r, i) => (i < 6 ? r.translate(0, -0.5 + i * 0.38, 0) : r)));
      add('slabs', mat('#5f584f', 12), () =>
        [0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2 + 0.4;
          return rock(0.26, 0.75, 1.55, 0.42, 20 + i).rotateX(0.2).translate(0, 0, 0.34).rotateY(a).translate(0, 2.2, 0);
        }),
      );
      add('seams', mat('#ff7a26', 10, 1.5), () => [rod(0.075, 0.075, -0.6, 1.7, 7), new THREE.SphereGeometry(0.16, 10, 8).translate(0, 1.95, 0)]);
      add('moss', mat('#6f9a3a', 10), () => [rock(0.1, 1.2, 0.5, 1.1, 31).translate(0.1, 1.86, 0.12), rock(0.07, 1.1, 0.6, 1.1, 32).translate(-0.08, 0.5, 0.08)]);
      l = light(color, 2.26, 0.2);
      break;
    default:
      // The oak battle-staff: a branch just as it grew, its last fingers closed round the orb, a leaf or two still on.
      add('oak', mat('#7a4f2c', 25), () => [
        branch([v(0.03, -0.65, 0), v(-0.03, -0.1, 0.03), v(0.04, 0.5, -0.02), v(-0.03, 1.1, 0.03), v(0, 1.75, 0)], 0.075, 0.11, 8, 26),
        ...[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + 0.3;
          const p = (r: number, y: number, t = 0) => v(Math.sin(a + t) * r, y, Math.cos(a + t) * r);
          return branch([p(0.02, 1.68), p(0.24, 1.95, 0.2), p(0.32, 2.25, 0.55), p(0.2, 2.56, 0.95), p(0.26 + (i % 2) * 0.12, 2.76 + (i % 2) * 0.12, 1.2)], 0.075, 0.018, 6, 14);
        }),
        branch([v(0.0, 1.2, 0), v(0.16, 1.38, 0.05), v(0.2, 1.58, 0.02)], 0.045, 0.01, 6, 8),
        rock(0.1, 1, 0.7, 1, 3).translate(-0.03, 0.62, 0.04),
      ]);
      add('leaves', mat('#6fae3c', 20), () => [[0.24, 1.62, 0.02, 0.5], [0.13, 1.6, 0.08, -0.7], [0.34, 2.84, 0.05, 0.9], [-0.3, 2.86, -0.1, -0.6]].map(([x, y, z, t]) => new THREE.SphereGeometry(0.1, 7, 5).scale(0.65, 1.25, 0.18).rotateZ(-t).translate(x, y, z)));
      add('wrap', mat('#a63a24', 15), () => [-0.16, -0.07, 0.02, 0.11, 0.2].map((y) => ring(0.082, 0.032, y, 12)));
      l = light(color, 2.2, 0.21);
  }
  g.add(l.tip, l.halo);
  // (A flat head is turned to show its face to whoever its bearer faces.)
  if (id === 'stormcaller' || id === 'archstaff') g.rotation.y = 1.25;
  return { g, tip: l.tip, halo: l.halo, spin };
}

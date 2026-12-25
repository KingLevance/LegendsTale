/* The two weapons won on the King's Stair, as they look in the hand: the Tenth Step, a glaive with ten steps cut up the back
   of its blade, and the Long Shadow, a black scythe with a sundial where the blade meets the shaft. Each is built along +y
   from the grip, to the size of the weapons pack's own spear and scythe, which are what the clips were made for. (What each
   does besides cut is in stairblows.ts.) */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './art';
import { STEPS } from './stairfall';

const flat = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);
const joined = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts.map(flat))!;
const ring = (y: number, r: number, thick = 0.018) => new THREE.TorusGeometry(r, thick, 8, 18).rotateX(Math.PI / 2).translate(0, y, 0);
const rod = (r0: number, r1: number, from: number, to: number, sides = 12) => new THREE.CylinderGeometry(r1, r0, to - from, sides).translate(0, (from + to) / 2, 0);
const box = (w: number, h: number, d: number, x: number, y: number, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

/** A piece's paint and its shape are worked out once, whoever holds it. */
const made = new Map<string, { geo: THREE.BufferGeometry; mat: THREE.Material }>();
function part(key: string, geo: () => THREE.BufferGeometry, mat: () => THREE.Material): THREE.Mesh {
  let m = made.get(key);
  if (!m) made.set(key, (m = { geo: geo(), mat: mat() }));
  const o = new THREE.Mesh(m.geo, m.mat);
  o.castShadow = true;
  return o;
}
/** (Its glow's turned up when it rings with the spells carried: see `resonate` in scene.ts.) */
const ringing = (m: THREE.MeshPhongMaterial, glow: string) => {
  m.emissive.set(glow);
  m.emissiveIntensity = 0.14;
  m.userData.resonant = true;
  return m;
};

// ---------------------------------------------------------------------------------------------------------------------

/** Where the back of the glaive's blade is at each step: out from the shaft, and up. */
const TREAD = (i: number): [number, number] => [0.17 - 0.026 * i, 1.72 + 0.098 * i];

export interface Glaive {
  g: THREE.Group;
  /** The lights on its steps, all one piece: `litSteps` says how many of them show. */
  steps: THREE.Mesh;
}

export function tenthStep(blade: string, trim: string): Glaive {
  const g = new THREE.Group();
  const stone = part('glaive:stone', () => joined([rod(0.046, 0.042, -1.06, 1.42, 10), box(0.2, 0.07, 0.15, 0, 1.45), box(0.16, 0.07, 0.12, 0, 1.52), box(0.12, 0.07, 0.1, 0, 1.59)]), () => paint('#e6dcc6', { shininess: 40, specular: '#55503f' }));
  const brass = part(
    'glaive:brass',
    () =>
      joined([
        new THREE.ConeGeometry(0.06, 0.2, 8).rotateX(Math.PI).translate(0, -1.16, 0),
        ring(-1.05, 0.055, 0.022),
        ring(1.39, 0.06, 0.024),
        ...[-0.62, -0.2, 0.22, 0.64, 1.02].map((y) => ring(y, 0.047, 0.014)),
        // (The treads, one to a step.)
        ...Array.from({ length: STEPS }, (_, i) => box(0.075, 0.02, 0.075, TREAD(i)[0] - 0.022, TREAD(i)[1] + 0.008)),
      ]),
    () => paint(trim, { shininess: 130, specular: '#8a7038' }),
  );
  const steel = part(
    `glaive:blade:${blade}`,
    () => {
      const s = new THREE.Shape();
      s.moveTo(-0.06, 1.6);
      s.lineTo(0.17, 1.62);
      for (let i = 0; i < STEPS; i++) {
        const [x, y] = TREAD(i);
        s.lineTo(x, y);
        s.lineTo(x - 0.026, y);
      }
      s.quadraticCurveTo(-0.1, 2.78, -0.2, 2.84);
      s.quadraticCurveTo(-0.26, 2.5, -0.3, 2.2);
      s.quadraticCurveTo(-0.33, 1.9, -0.2, 1.76);
      s.quadraticCurveTo(-0.13, 1.68, -0.06, 1.6);
      return new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.02, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -0.015);
    },
    () => ringing(paint('#dfeaf6', { shininess: 150, specular: '#9fb4cc' }), '#7fb6ff'),
  );
  // The echo in it: a pale line that follows its edge, a little way in.
  const echo = part(
    `glaive:echo:${blade}`,
    () => {
      const line = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.12, 1.78, 0), new THREE.Vector3(-0.21, 2.02, 0), new THREE.Vector3(-0.2, 2.35, 0), new THREE.Vector3(-0.165, 2.66, 0)]);
      return new THREE.TubeGeometry(line, 18, 0.018, 5).scale(1, 1, 2.35);
    },
    () => new THREE.MeshBasicMaterial({ color: blade }),
  );
  echo.castShadow = false;
  const lights = made.get('glaive:lights') ?? {
    geo: joined(Array.from({ length: STEPS }, (_, i) => box(0.09, 0.034, 0.094, TREAD(i)[0] - 0.02, TREAD(i)[1] + 0.012))),
    mat: new THREE.MeshBasicMaterial({ color: '#fff6cf' }),
  };
  made.set('glaive:lights', lights);
  // (How many are lit is each glaive's own, though their shape's shared.)
  const own = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(lights.geo.attributes)) own.setAttribute(name, a);
  const steps = new THREE.Mesh(own, lights.mat);
  litSteps(steps, 0);
  g.add(stone, brass, steel, echo, steps);
  return { g, steps };
}

/** Light the first `n` steps, from the shaft up. */
export function litSteps(steps: THREE.Mesh, n: number) {
  const each = steps.geometry.attributes.position.count / STEPS;
  const count = Math.max(0, Math.min(STEPS, n)) * each;
  steps.visible = count > 0;
  if (steps.geometry.drawRange.count !== count) steps.geometry.setDrawRange(0, count);
}

// ---------------------------------------------------------------------------------------------------------------------

/** Where along the scythe's edge its dusk smokes off it (see Character.aura). */
export const DUSK_AT = [[-0.35, 1.36], [-0.7, 1.32], [-1.05, 1.16], [-1.36, 0.94], [-1.62, 0.68], [0.05, 1.0], [0.02, 0.3]];

export function longShadow(edge: string, trim: string): THREE.Group {
  const g = new THREE.Group();
  const wood = part(
    'dusk:wood',
    () => joined([new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-1.06, -0.4, 0.3, 0.95, 1.5].map((y, i) => new THREE.Vector3([0.0, 0.025, 0, 0.012, -0.02][i], y, 0))), 26, 0.046, 9)]),
    () => paint('#2b2433', { shininess: 50, specular: '#3a3348' }),
  );
  const bronze = part(
    'dusk:bronze',
    () => {
      const parts: THREE.BufferGeometry[] = [new THREE.ConeGeometry(0.055, 0.24, 8).rotateX(Math.PI).translate(0, -1.15, 0), ring(-1.02, 0.056, 0.02), ring(0.98, 0.055, 0.02), ...[-0.16, -0.08, 0, 0.08, 0.16].map((y) => ring(y + 0.1, 0.048, 0.016))];
      // The dial, and its hours cut round the rim; and the fin that throws the shadow, on either face.
      parts.push(new THREE.CylinderGeometry(0.19, 0.19, 0.09, 24).rotateX(Math.PI / 2).translate(-0.02, 1.42, 0));
      for (const s of [-1, 1]) {
        parts.push(new THREE.TorusGeometry(0.185, 0.022, 6, 28).translate(-0.02, 1.42, s * 0.045));
        const fin = new THREE.Shape();
        fin.moveTo(0, -0.13);
        fin.lineTo(0, 0.14);
        fin.lineTo(0.13, -0.13);
        parts.push(new THREE.ExtrudeGeometry(fin, { depth: 0.02, bevelEnabled: false }).translate(0, 0, -0.01).rotateY((-s * Math.PI) / 2).translate(-0.02, 1.42, s * 0.045));
      }
      return joined(parts);
    },
    () => paint(trim, { shininess: 110, specular: '#7a5c30' }),
  );
  // (Its back's one long curve from the dial to the point; its edge another, closing on it.)
  const back = [new THREE.Vector2(0.12, 1.5), new THREE.Vector2(-0.4, 1.86), new THREE.Vector2(-1.35, 1.58), new THREE.Vector2(-1.8, 0.46)] as const;
  const inside = [new THREE.Vector2(-1.8, 0.46), new THREE.Vector2(-1.24, 1.14), new THREE.Vector2(-0.62, 1.32), new THREE.Vector2(-0.06, 1.24)] as const;
  const black = part(
    'dusk:blade',
    () => {
      const s = new THREE.Shape();
      s.moveTo(back[0].x, back[0].y);
      s.bezierCurveTo(back[1].x, back[1].y, back[2].x, back[2].y, back[3].x, back[3].y);
      s.bezierCurveTo(inside[1].x, inside[1].y, inside[2].x, inside[2].y, inside[3].x, inside[3].y);
      // (And a short hook the other side, to balance it.)
      s.lineTo(0.1, 1.3);
      s.quadraticCurveTo(0.26, 1.3, 0.36, 1.18);
      s.quadraticCurveTo(0.32, 1.46, 0.12, 1.5);
      return new THREE.ExtrudeGeometry(s, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.022, bevelSegments: 1, curveSegments: 18 }).translate(0, 0, -0.013);
    },
    () => ringing(paint('#0f0b15', { shininess: 90, specular: '#4a3a5c' }), '#2c1450'),
  );
  // The last of the light, along the edge of it: broad by the dial, gone to nothing at the point.
  const last = part(
    `dusk:edge:${edge}`,
    () => {
      const N = 22;
      const curve = new THREE.CubicBezierCurve(...inside);
      const s = new THREE.Shape();
      const at = Array.from({ length: N + 1 }, (_, i) => curve.getPoint(i / N));
      s.moveTo(at[0].x, at[0].y);
      for (const p of at) s.lineTo(p.x + 0.012, p.y - 0.026);
      for (let i = N; i >= 0; i--) s.lineTo(at[i].x - 0.01 * (i / N), at[i].y + 0.012 + 0.036 * (i / N));
      return new THREE.ExtrudeGeometry(s, { depth: 0.074, bevelEnabled: false }).translate(0, 0, -0.037);
    },
    () => new THREE.MeshBasicMaterial({ color: edge }),
  );
  last.castShadow = false;
  g.add(wood, bronze, black, last);
  return g;
}

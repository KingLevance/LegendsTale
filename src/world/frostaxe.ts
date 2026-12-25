/* Winterkeep, the Clans' axe, as it looks in the hand: black ice on an ash haft, with the names of those who lay down beside it
   cut in the cheek of the blade. Built along +y from the grip, its edge toward -x, to the size of the weapons pack's own great
   hammer, which is what the clips were made for. (What it does is in axeblows.ts; its special move, winterkeeps.ts.) */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './art';

const flat = (g: THREE.BufferGeometry) => {
  const o = g.index ? g.toNonIndexed() : g;
  o.computeVertexNormals();
  return o;
};
const joined = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts.map(flat))!;
const ring = (y: number, r: number, thick = 0.018) => new THREE.TorusGeometry(r, thick, 6, 14).rotateX(Math.PI / 2).translate(0, y, 0);
const V = (x: number, y: number) => new THREE.Vector2(x, y);

/** The whole length of it, butt to tip, and where along that the hand is. */
export const AXE_LONG = 2.86;
export const AXE_GRIP = 1.02;

/** Its edge: from the point of the beard, out round the belly of it, up to the horn. */
const EDGE = new THREE.CubicBezierCurve(V(-0.5, 0.55), V(-1.06, 0.92), V(-1.08, 1.5), V(-0.42, 1.94));
const blade = () => {
  const s = new THREE.Shape();
  s.moveTo(-0.02, 1.02);
  s.quadraticCurveTo(-0.34, 0.98, EDGE.v0.x, EDGE.v0.y);
  s.bezierCurveTo(EDGE.v1.x, EDGE.v1.y, EDGE.v2.x, EDGE.v2.y, EDGE.v3.x, EDGE.v3.y);
  s.quadraticCurveTo(-0.3, 1.58, -0.02, 1.52);
  return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 1, curveSegments: 9 }).translate(0, 0, -0.025);
};
/** A point of ice, growing out of (x, y) that way. */
const shard = (x: number, y: number, z: number, long: number, wide: number, tip: number, lean = 0) => new THREE.ConeGeometry(wide, long, 5).translate(0, long / 2, 0).rotateX(lean).rotateZ(tip).translate(x, y, z);
const crystals = () => [shard(0.03, 1.3, 0, 0.56, 0.12, -1.5), shard(0.03, 1.42, 0.03, 0.4, 0.09, -0.95, 0.25), shard(0.03, 1.17, -0.03, 0.36, 0.09, -2.1, -0.25), shard(0, 1.5, 0, 0.36, 0.09, -0.1)];
const haft = () => new THREE.CylinderGeometry(0.043, 0.05, 2.5, 9).translate(0, 0.3, 0);
const iron = () => [ring(-0.94, 0.056, 0.026), ring(0.96, 0.056, 0.026), ring(1.56, 0.056, 0.022), new THREE.CylinderGeometry(0.085, 0.085, 0.6, 8).translate(0, 1.27, 0), new THREE.ConeGeometry(0.05, 0.14, 8).rotateX(Math.PI).translate(0, -1.0, 0)];

const made = new Map<string, { geo: THREE.BufferGeometry; mat: THREE.Material }>();
function part(key: string, geo: () => THREE.BufferGeometry, mat: () => THREE.Material): THREE.Mesh {
  let m = made.get(key);
  if (!m) made.set(key, (m = { geo: geo(), mat: mat() }));
  const o = new THREE.Mesh(m.geo, m.mat);
  o.castShadow = true;
  return o;
}

/** Where the cold comes off it (see Character.aura). */
export const COLD_AT = [[-0.62, 0.72], [-0.82, 1.0], [-0.86, 1.3], [-0.74, 1.6], [-0.5, 1.84], [0.4, 1.3]];

export function frostAxe(edge: string, trim: string): THREE.Group {
  const g = new THREE.Group();
  const wood = part('axe:haft', () => joined([haft()]), () => paint('#cbb795', { shininess: 24 }));
  // (Leather where it's held; and a strip of somebody's plaid, knotted under the head.)
  const hide = part('axe:hide', () => joined([new THREE.CylinderGeometry(0.056, 0.058, 0.5, 9).translate(0, 0, 0), new THREE.CylinderGeometry(0.056, 0.056, 0.3, 9).translate(0, 0.66, 0), ...[-0.16, 0, 0.16].map((y) => ring(y, 0.056, 0.012))]), () => paint('#5a3a28', { shininess: 14 }));
  const cloth = part('axe:cloth', () => joined([ring(0.88, 0.062, 0.034), new THREE.BoxGeometry(0.09, 0.42, 0.02).rotateZ(0.16).translate(0.09, 0.68, 0.05), new THREE.BoxGeometry(0.08, 0.32, 0.02).rotateZ(-0.05).translate(0.05, 0.72, 0.075)]), () => paint(trim, { shininess: 6 }));
  const metal = part('axe:iron', () => joined(iron()), () => paint('#3a4048', { shininess: 90, specular: '#6a7480' }));
  const black = part('axe:blade', () => joined([blade()]), () => {
    const m = paint('#14283c', { shininess: 160, specular: '#9fd8ff', flatShading: true });
    m.emissive.set('#0b3f66');
    m.emissiveIntensity = 0.4;
    m.userData.resonant = true;
    return m;
  });
  const ice = part('axe:ice', () => joined(crystals()), () => paint('#a8e2ff', { shininess: 160, specular: '#ffffff', flatShading: true, emissive: '#2f8fc8', emissiveIntensity: 0.35 }));
  const lit = part(
    `axe:edge:${edge}`,
    () => {
      const s = new THREE.Shape();
      const N = 16;
      const at = Array.from({ length: N + 1 }, (_, i) => EDGE.getPoint(i / N));
      s.moveTo(at[0].x, at[0].y);
      for (const p of at) s.lineTo(p.x - 0.035, p.y);
      for (let i = N; i >= 0; i--) s.lineTo(at[i].x + 0.075 * Math.sin((Math.PI * i) / N), at[i].y);
      const names: THREE.BufferGeometry[] = [];
      // (The names: four rows of small cuts on either cheek.)
      for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) names.push(new THREE.BoxGeometry(0.014, 0.036 + 0.02 * ((i * 5 + r * 3) % 3), 0.128).translate(-0.17 - r * 0.115, 1.06 + i * 0.072 + 0.01 * r, 0));
      return joined([new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false }).translate(0, 0, -0.045), ...names]);
    },
    () => new THREE.MeshBasicMaterial({ color: edge }),
  );
  lit.castShadow = false;
  g.add(wood, hide, cloth, metal, black, ice, lit);
  return g;
}

/** All of it in one plain piece, for when it's made of nothing but ice and as big as a hill. */
let whole: THREE.BufferGeometry | null = null;
export const axeWhole = () => (whole ??= joined([haft(), ...iron(), blade(), ...crystals()].map((g) => { g.deleteAttribute('uv'); return g; })));

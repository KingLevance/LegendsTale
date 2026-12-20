// Shapes for living things in the great moves: bodies swept smooth along a spine (one surface, not a string of
// balls), and feathers of flame (soft leaves of light, hot at the quill, fading and flickering out at the tip).

import * as THREE from 'three';

const UP = new THREE.Vector3(0, 1, 0);
const t1 = new THREE.Vector3();
const n1 = new THREE.Vector3();
const b1 = new THREE.Vector3();
const p1 = new THREE.Vector3();

/** A tube swept along a spine, `rings` round it and `sides` across, re-laid each frame with `set`. Its ends are closed
    by drawing the first and last rings down to a point. */
export class Tube {
  readonly geo = new THREE.BufferGeometry();
  private readonly pos: Float32Array;
  private readonly nor: Float32Array;
  constructor(
    readonly rings: number,
    readonly sides: number,
  ) {
    const n = rings * (sides + 1);
    this.pos = new Float32Array(n * 3);
    this.nor = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    const idx: number[] = [];
    for (let i = 0; i < rings; i++)
      for (let j = 0; j <= sides; j++) {
        uv[(i * (sides + 1) + j) * 2] = j / sides;
        uv[(i * (sides + 1) + j) * 2 + 1] = i / (rings - 1);
        if (i < rings - 1 && j < sides) {
          const a = i * (sides + 1) + j;
          const b = a + sides + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.geo.setIndex(idx);
  }
  /** Lay it along `pts` (one a ring), `radius(i)` thick at each, flattened to `flat` of that up and down. */
  set(pts: THREE.Vector3[], radius: (i: number) => number, flat = 1) {
    const { rings, sides, pos, nor } = this;
    for (let i = 0; i < rings; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(rings - 1, i + 1)];
      t1.subVectors(b, a);
      if (t1.lengthSq() < 1e-10) t1.set(0, 0, 1);
      t1.normalize();
      // (Its "up" is the world's, as near as its own way lets it be: so a back stays a back and a belly a belly.)
      n1.copy(UP).addScaledVector(t1, -t1.y);
      if (n1.lengthSq() < 1e-4) n1.set(1, 0, 0);
      n1.normalize();
      b1.crossVectors(t1, n1);
      const r = i === 0 || i === rings - 1 ? 0 : radius(i);
      for (let j = 0; j <= sides; j++) {
        const ang = (j / sides) * Math.PI * 2;
        const cs = Math.cos(ang);
        const sn = Math.sin(ang);
        const k = (i * (sides + 1) + j) * 3;
        p1.copy(pts[i]).addScaledVector(n1, cs * r * flat).addScaledVector(b1, sn * r);
        pos[k] = p1.x;
        pos[k + 1] = p1.y;
        pos[k + 2] = p1.z;
        // (The normal of an ellipse, near enough: out across it, leaning the way the shell does.)
        const nx = n1.x * cs / flat + b1.x * sn;
        const ny = n1.y * cs / flat + b1.y * sn;
        const nz = n1.z * cs / flat + b1.z * sn;
        const l = Math.hypot(nx, ny, nz) || 1;
        nor[k] = i === 0 ? -t1.x : i === rings - 1 ? t1.x : nx / l;
        nor[k + 1] = i === 0 ? -t1.y : i === rings - 1 ? t1.y : ny / l;
        nor[k + 2] = i === 0 ? -t1.z : i === rings - 1 ? t1.z : nz / l;
      }
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.normal.needsUpdate = true;
    this.geo.computeBoundingSphere();
  }
}

/** A still body swept once: through the points of `spine` (smoothly, `rings` rings in all), `radii` thick at each of
    them, `flat` of that up and down. */
export function sweptGeometry(spine: [number, number, number][], radii: number[], rings = 32, sides = 12, flat = 1) {
  const curve = new THREE.CatmullRomCurve3(spine.map((p) => new THREE.Vector3(...p)));
  const pts = curve.getSpacedPoints(rings - 1);
  const tube = new Tube(rings, sides);
  tube.set(
    pts,
    (i) => {
      const u = (i / (rings - 1)) * (radii.length - 1);
      const a = Math.floor(u);
      const f = u - a;
      const s = f * f * (3 - 2 * f);
      return radii[a] + (radii[Math.min(radii.length - 1, a + 1)] - radii[a]) * s;
    },
    flat,
  );
  const geo = tube.geo.clone();
  return geo;
}

/** A feather (or a tongue of flame), 1 long up +y from its quill, `width` across at its widest, bowed a little toward
    +z. `heat` runs 0 at the quill to 1 at its tip, `edge` 0 down its middle to 1 at its sides. */
export function leafGeometry(width = 0.26, rows = 10, bow = 0.12) {
  const pos: number[] = [];
  const heat: number[] = [];
  const edge: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= rows; i++) {
    const y = i / rows;
    const w = width * 0.5 * Math.sin(Math.PI * Math.pow(y, 0.7)) + (i === 0 ? width * 0.08 : 0);
    const z = bow * y * y;
    for (const s of [-1, 0, 1]) {
      pos.push(s * w, y, z - Math.abs(s) * bow * 0.25);
      heat.push(y);
      edge.push(Math.abs(s));
    }
    if (i < rows) {
      const a = i * 3;
      idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('heat', new THREE.Float32BufferAttribute(heat, 1));
  geo.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

const FEATHER_VERT = `
attribute float heat;
attribute float edge;
varying float vHeat;
varying float vEdge;
varying float vSeed;
void main() {
  vHeat = heat;
  vEdge = edge;
  vec4 p = vec4(position, 1.0);
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  vSeed = dot(instanceMatrix[3].xyz, vec3(1.7, 3.1, 2.3));
  #else
  vSeed = 0.0;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * p;
}`;
const FEATHER_FRAG = `
uniform vec3 uHot;
uniform vec3 uTint;
uniform float uAlpha;
uniform float uTime;
varying float vHeat;
varying float vEdge;
varying float vSeed;
void main() {
  float flick = sin(vHeat * 9.0 - uTime * 11.0 + vSeed) * 0.5 + sin(vHeat * 23.0 - uTime * 17.0 + vSeed * 1.7) * 0.25;
  float tip = 1.0 - smoothstep(0.5, 1.0, vHeat + 0.12 * flick);
  float side = 1.0 - smoothstep(0.35, 1.0, vEdge + 0.15 * flick * vHeat);
  vec3 col = mix(uHot, uTint, smoothstep(0.05, 0.75, vHeat + 0.25 * vEdge));
  col = mix(col, uHot * 1.2, (1.0 - vEdge) * (1.0 - vHeat) * 0.6);
  gl_FragColor = vec4(col * 1.25, uAlpha * tip * side);
}`;

/** What feathers of flame are drawn with: hot (`hot`) at the quill and down the middle, `tint` toward the tip. */
export function featherMat(additive = false) {
  return new THREE.ShaderMaterial({
    uniforms: { uHot: { value: new THREE.Color('#fff4c0') }, uTint: { value: new THREE.Color('#ff6a1a') }, uAlpha: { value: 1 }, uTime: { value: 0 } },
    vertexShader: FEATHER_VERT,
    fragmentShader: FEATHER_FRAG,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    fog: false,
  });
}
export function setFeather(m: THREE.ShaderMaterial, hot: THREE.ColorRepresentation, tint: THREE.ColorRepresentation, alpha: number, t: number) {
  (m.uniforms.uHot.value as THREE.Color).set(hot);
  (m.uniforms.uTint.value as THREE.Color).set(tint);
  m.uniforms.uAlpha.value = alpha;
  m.uniforms.uTime.value = t;
}

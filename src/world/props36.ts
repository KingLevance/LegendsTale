// What a weapon's special move and a great spell of its own school are made of together (see duets.ts): a dragon cut out of card, and
// letters of it (happilynever.ts); a globe of snow (littlesnow.ts); a paper screen lit from behind (shadowplay.ts); a herd of stone
// (runninghills.ts); a hole with no bottom (bottomless.ts); and a ballroom made of storm (stormwaltz.ts). See cutaway.ts for what
// the numbers mean. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import { ground, type PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { chance, LAID, screen } from './props7';
import { CROSS, HANDS, loosed, puppetAt, PUPPETS, SNAKES, snakesAt, WINGS, wingsAt } from './shadowhands';

export function lookFor36(kind: PropKind): Look | null {
  if (kind === 'paperdragon') return paperdragon();
  if (kind === 'paperfire') return paperfire();
  if (kind === 'cardletter') return cardletter();
  if (kind === 'snowglobe') return snowglobe();
  if (kind === 'shadowscreen') return shadowscreen();
  if (kind === 'herd') return herd();
  if (kind === 'well') return well();
  if (kind === 'ballroom') return ballroom();
  return null;
}

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const q1 = new THREE.Quaternion();
const m4 = new THREE.Matrix4();
const UP = new THREE.Vector3(0, 1, 0);

/** Several shapes made one, each its own colour (kept as it's seen on the screen); `more`: a number for each point of it besides. */
type Part = { g: THREE.BufferGeometry; c: string; more?: (p: THREE.Vector3) => number };
function bake(parts: Part[]): THREE.BufferGeometry {
  const at: number[] = [];
  const nm: number[] = [];
  const col: number[] = [];
  const own: number[] = [];
  for (const { g, c, more } of parts) {
    const s = g.index ? g.toNonIndexed() : g;
    s.computeVertexNormals();
    const [p, n] = [s.getAttribute('position'), s.getAttribute('normal')];
    const k = new THREE.Color(c).convertLinearToSRGB();
    for (let i = 0; i < p.count; i++) {
      at.push(p.getX(i), p.getY(i), p.getZ(i));
      nm.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(k.r, k.g, k.b);
      own.push(more ? more(v1.set(p.getX(i), p.getY(i), p.getZ(i))) : 0);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nm, 3));
  out.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3));
  out.setAttribute('aOwn', new THREE.Float32BufferAttribute(own, 1));
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// Card.

/** Coloured card, a white edge to it, lit from over your shoulder; and burning from the top down. */
const cardMat = () =>
  new THREE.ShaderMaterial({
    fog: false,
    side: THREE.DoubleSide,
    uniforms: { uBurn: { value: 0 }, uGlow: { value: 0 }, uTall: { value: new THREE.Vector2(0, 1) }, uT: { value: 0 }, uWave: { value: 0 } },
    vertexShader: `
attribute vec3 aCol;
attribute float aOwn;
varying vec3 vC, vN, vV, vP, vW;
varying float vO;
uniform float uT, uWave;
void main() {
  vC = aCol; vO = aOwn; vP = position;
  vec3 q = position;
  q.xy += uWave * q.z * vec2(sin(q.z * 9.0 - uT * 17.0 + aOwn * 20.0), cos(q.z * 11.0 - uT * 21.0 + aOwn * 20.0)) * 0.07;
  vec4 w = modelMatrix * vec4(q, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = cameraPosition - w.xyz;
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
varying vec3 vC, vN, vV, vP, vW;
varying float vO;
uniform float uBurn, uGlow;
uniform vec2 uTall;
${NOISE}
void main() {
  vec3 n = normalize(vN);
  if (dot(n, vV) < 0.0) n = -n;
  float day = 0.55 + 0.5 * max(0.0, dot(n, normalize(vec3(0.45, 0.6, 0.55))));
  float grain = noise(vP.xy * 38.0 + vP.z * 23.0, 4096.0) * 0.6 + noise(vP.yx * 90.0 + vP.z * 40.0, 4096.0) * 0.4;
  vec3 col = vC * (0.86 + 0.2 * grain) * day;
  // Where it's been folded, it's worn.
  col = mix(col, vec3(0.98, 0.93, 0.84) * day, smoothstep(0.8, 1.0, vO) * 0.75);
  float high = clamp((vW.y - uTall.x) / max(0.01, uTall.y), 0.0, 1.0);
  float eat = noise(vP.xy * 9.0 + vP.z * 7.0, 4096.0) * 0.4 + (1.0 - high) * 0.6;
  float left = eat - uBurn * 1.08 + 0.03;
  if (uBurn > 0.0 && left < 0.0) discard;
  float at = step(0.0001, uBurn);
  col = mix(col, col * vec3(0.16, 0.08, 0.06), at * (1.0 - smoothstep(0.02, 0.17, left)));
  col += at * (vec3(1.0, 0.5, 0.1) * exp(-left * 24.0) * 1.5 + vec3(1.0, 0.9, 0.6) * exp(-left * 80.0));
  col += vec3(1.0, 0.62, 0.22) * uGlow;
  gl_FragColor = vec4(col, 1.0);
}`,
  });

const shape = (pts: [number, number][]) => new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
/** The outline pushed out a little from its middle, to lie behind it: the white edge left by the scissors. */
const wider = (pts: [number, number][], k: number): [number, number][] => {
  const [cx, cy] = pts.reduce(([a, b], [x, y]) => [a + x / pts.length, b + y / pts.length], [0, 0]);
  return pts.map(([x, y]) => {
    const l = Math.hypot(x - cx, y - cy) || 1;
    return [x + ((x - cx) / l) * k, y + ((y - cy) / l) * k];
  });
};
const cut = (pts: [number, number][], c: string, z = 0, edge = 0.012): Part[] => [
  { g: shape(pts).translate(0, 0, z + (z < 0 ? -0.003 : 0.003)), c },
  ...(edge ? [{ g: shape(pts).translate(0, 0, z - 0.003), c }, { g: shape(wider(pts, edge)).translate(0, 0, z), c: '#fff3dc' }] : []),
];

/** The dragon: a neck folded like a fan, a head in two leaves with a jaw that hangs from it, wings pleated along their ribs. It looks
 *  along +z, and is one tall. */
function paperdragon(): Look {
  const RED = '#c4331f';
  const DEEP = '#8f1f1c';
  const GOLD = '#f4b63c';
  const CREAM = '#ffe6b0';
  const mat = cardMat();
  const g = new THREE.Group();
  const add = (to: THREE.Object3D, geo: THREE.BufferGeometry) => {
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    to.add(m);
    return m;
  };
  // The neck: leaves of it, each a kite, standing one behind another along where it goes.
  const LEAVES = 15;
  const leaf = (i: number) => {
    const s = 1 - 0.55 * (i / (LEAVES - 1));
    const p: [number, number][] = [[0, 0.15 * s], [0.055 * s, 0.075 * s], [0.12 * s, 0.02 * s], [0.085 * s, -0.085 * s], [0, -0.13 * s], [-0.085 * s, -0.085 * s], [-0.12 * s, 0.02 * s], [-0.055 * s, 0.075 * s]];
    const belly: [number, number][] = [[-0.055 * s, -0.05 * s], [0.055 * s, -0.05 * s], [0, -0.118 * s]];
    const crest: [number, number][] = [[-0.028 * s, 0.1 * s], [0.028 * s, 0.1 * s], [0, 0.235 * s]];
    return bake([...cut(p, i % 2 ? DEEP : RED, 0), ...cut(belly, CREAM, 0.006, 0), ...cut(crest, GOLD, 0.004, 0.006)]);
  };
  const neck = Array.from({ length: LEAVES }, (_, i) => add(g, leaf(i)));
  // The head: a leaf to either side, meeting at the snout.
  const head = new THREE.Group();
  g.add(head);
  const side: [number, number][] = [[-0.1, 0.0], [-0.13, 0.09], [-0.07, 0.115], [-0.16, 0.2], [-0.03, 0.14], [0.03, 0.135], [0.13, 0.085], [0.22, 0.085], [0.262, 0.05], [0.25, 0.012], [0.21, 0.02], [0.195, -0.022], [0.17, 0.016], [0.14, 0.014], [0.125, -0.02], [0.1, 0.01], [0.0, -0.02]];
  const eyeball: [number, number][] = [[0.015, 0.075], [0.06, 0.1], [0.085, 0.07], [0.05, 0.06]];
  const pupil: [number, number][] = [[0.045, 0.066], [0.056, 0.092], [0.066, 0.068]];
  const nose: [number, number][] = [[0.205, 0.05], [0.225, 0.064], [0.237, 0.052]];
  for (const s of [-1, 1]) {
    const m = add(head, bake([...cut(side, RED, 0), ...cut(eyeball, '#fff7c8', 0.006, 0.004), ...cut(pupil, '#1a0a08', 0.009, 0), ...cut(nose, '#4a0f10', 0.006, 0)]));
    // (Its x along the snout.)
    m.rotation.y = -Math.PI / 2 + s * 0.24;
    m.position.set(0.052 * s, 0, 0);
    if (s < 0) m.scale.z = -1;
  }
  const brow = add(head, bake(cut([[-0.09, -0.08], [0.09, -0.08], [0.05, 0.1], [0, 0.13], [-0.05, 0.1]], DEEP, 0)));
  brow.rotation.x = Math.PI / 2 - 0.12;
  brow.position.set(0, 0.112, 0.03);
  const horns = [-1, 1].map((s) => {
    const m = add(head, bake(cut([[-0.02, 0], [0.02, 0], [0.035, 0.12], [0.012, 0.21], [0.004, 0.11]], GOLD, 0)));
    m.position.set(0.05 * s, 0.1, -0.05);
    m.rotation.set(-0.85, 0, -0.35 * s);
    m.scale.x = s;
    return m;
  });
  void horns;
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.005, -0.06);
  head.add(jaw);
  const chin: [number, number][] = [[-0.02, 0.0], [0.05, -0.035], [0.2, -0.045], [0.265, -0.012], [0.25, 0.022], [0.225, -0.004], [0.2, 0.026], [0.18, -0.002], [0.1, 0.0]];
  for (const s of [-1, 1]) {
    const m = add(jaw, bake(cut(chin, DEEP, 0)));
    m.rotation.y = -Math.PI / 2 + s * 0.2;
    m.position.x = 0.045 * s;
    if (s < 0) m.scale.z = -1;
  }
  const tongue = add(jaw, bake(cut([[-0.025, 0], [0.025, 0], [0.018, 0.16], [0.04, 0.23], [0, 0.185], [-0.04, 0.23], [-0.018, 0.16]], '#ff8b3a', 0)));
  tongue.rotation.x = Math.PI / 2 - 0.05;
  tongue.position.set(0, 0.0, 0.03);
  // A wing: seven ribs, card between them folded up and down.
  const RIBS = 7;
  const wing = (s: 1 | -1) => {
    const pts: { x: number; y: number }[] = [];
    for (let i = 0; i < RIBS; i++) {
      const a = 1.35 - (i / (RIBS - 1)) * 1.75;
      const l = 0.95 - 0.3 * (i / (RIBS - 1)) + 0.05 * Math.sin(i * 2.2);
      pts.push({ x: Math.cos(a) * l * s, y: Math.sin(a) * l });
    }
    const parts: Part[] = [];
    for (let i = 0; i < RIBS - 1; i++) {
      const [p, q] = [pts[i], pts[i + 1]];
      const mid = { x: ((p.x + q.x) / 2) * 0.8, y: ((p.y + q.y) / 2) * 0.8 };
      const [zi, zj] = [i % 2 ? 0.05 : -0.05, i % 2 ? -0.05 : 0.05];
      const tri = (a: number[], b: number[], c: number[], col: string) => {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3));
        parts.push({ g: geo, c: col, more: (v) => (Math.hypot(v.x, v.y) > 0.6 ? 0.55 : 0) });
      };
      tri([0, 0, 0], [p.x, p.y, zi], [mid.x, mid.y, 0], i % 2 ? GOLD : '#e8862e');
      tri([0, 0, 0], [mid.x, mid.y, 0], [q.x, q.y, zj], i % 2 ? '#e8862e' : GOLD);
      parts.push({ g: new THREE.CylinderGeometry(0.004, 0.012, Math.hypot(p.x, p.y), 5).translate(0, Math.hypot(p.x, p.y) / 2, 0).rotateZ(-Math.atan2(p.x, p.y)).translate(0, 0, zi * 0.5), c: DEEP });
    }
    return bake(parts);
  };
  const wings = ([-1, 1] as const).map((s) => {
    const hinge = new THREE.Group();
    hinge.position.set(0.05 * s, 0.26, -0.06);
    g.add(hinge);
    add(hinge, wing(s));
    return hinge;
  });
  const chest = add(g, bake([...cut([[-0.2, 0], [0.2, 0], [0.17, 0.2], [0.09, 0.37], [0, 0.42], [-0.09, 0.37], [-0.17, 0.2]], RED, 0), ...cut([[-0.09, 0], [0.09, 0], [0.075, 0.2], [0, 0.34], [-0.075, 0.2]], CREAM, 0.012, 0)]));
  const curve = (u: number, h: number, sway: number, reach: number, out: THREE.Vector3) => {
    // (Up out of the chest and over: an S of a neck; folded away, all of it's down on the page.)
    const y = 0.24 + 0.66 * u * (1 - 0.32 * u * reach) + 0.09 * Math.sin(u * 5.6);
    const z = -0.05 + 0.2 * Math.sin(u * 3.4) * (1 - u * 0.3) + (0.24 + 0.4 * reach) * u * u;
    return out.set(sway * u * u * 0.5, y * h, z * (0.35 + 0.65 * h));
  };
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.h > 0.02 && pr.k < 0.995;
      g.position.set(pr.x, pr.y, pr.z);
      g.rotation.set(0, Math.atan2(pr.nx, pr.nz), 0);
      g.scale.setScalar(pr.r);
      const h = pr.h;
      neck.forEach((m, i) => {
        const u = i / (LEAVES - 1);
        curve(u, h, pr.m, pr.ty, m.position);
        curve(Math.min(1.05, u + 0.05), h, pr.m, pr.ty, v2).sub(m.position).normalize();
        m.quaternion.setFromUnitVectors(v3.set(0, 0, 1), v2);
        // (Rattling, as card does.)
        m.rotateZ(0.04 * Math.sin(t * 9 + i * 1.3) * h);
      });
      curve(1, h, pr.m, pr.ty, head.position);
      head.position.y += 0.02;
      head.scale.setScalar(0.35 + 1.05 * h);
      head.rotation.set(0.12 + pr.ny + (1 - h) * 1.2, pr.m * 0.7, 0.05 * Math.sin(t * 3.1) * h);
      jaw.rotation.x = 0.1 + 0.75 * pr.tx;
      wings.forEach((w, i) => {
        const s = i ? 1 : -1;
        const flap = pr.tz * 0.35 * Math.sin(t * 7);
        w.rotation.set(0, -s * (0.25 + (1 - h) * 1.25 + flap), s * (1 - h) * -0.9);
        w.scale.setScalar(0.2 + 0.8 * h);
      });
      chest.rotation.x = (1 - h) * -1.4;
      const u = mat.uniforms;
      u.uBurn.value = pr.k;
      u.uGlow.value = Math.max(0, pr.a - 1);
      u.uTall.value.set(pr.y, pr.r);
    },
  };
}

/** Its breath, as somebody with scissors would have it: tongues of red card, orange over them, yellow over those, let out along +z. */
function paperfire(): Look {
  const mat = cardMat();
  const tongue = (l: number, w: number, c: string, seed: number, roll: number) => {
    const pts: [number, number][] = [[0, -0.02], [0.18, -0.07 * w], [0.3, -0.15 * w], [0.37, -0.1 * w]];
    const [N, half_] = [5, [] as [number, number][]];
    for (let i = 0; i < N; i++) {
      const x = 0.42 + (0.58 * i) / N;
      const y = 0.24 * w * Math.sin(Math.min(1, x * 1.25) * Math.PI * 0.62);
      half_.push([x + 0.03, y * (0.75 + 0.3 * chance(i, seed))], [x + 0.16 + 0.07 * chance(i, seed + 1), y * (1.05 + 0.4 * chance(i, seed + 2))], [x + 0.09, y * 0.55]);
    }
    for (const [x, y] of half_) pts.push([x, -y]);
    pts.push([1.12, 0]);
    for (const [x, y] of [...half_].reverse()) pts.push([x, y * 0.92]);
    pts.push([0.37, 0.1 * w], [0.3, 0.15 * w], [0.18, 0.07 * w], [0, 0.02]);
    return cut(pts.map(([x, y]) => [x * l, y * l]), c, 0).map((p) => ({ ...p, g: p.g.rotateY(-Math.PI / 2).rotateZ(roll), more: () => 0.05 * seed }));
  };
  const m = new THREE.Mesh(bake([0, 1.05, 2.1].flatMap((r, i) => [...tongue(1, 1, i === 1 ? '#e2492a' : '#c8301f', 2 + i, r), ...tongue(0.84, 0.72, '#f5912c', 5 + i, r + 0.35), ...tongue(0.62, 0.5, '#ffd85a', 8 + i, r + 0.7)])), mat);
  m.frustumCulled = false;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.h > 0.02 && pr.k < 0.99;
      m.position.set(pr.x, pr.y, pr.z);
      m.quaternion.setFromUnitVectors(v1.set(0, 0, 1), v2.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).normalize());
      const l = v2.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).length();
      m.scale.set(l * pr.r, l * pr.r, l * pr.h);
      const u = mat.uniforms;
      u.uBurn.value = pr.k;
      u.uGlow.value = 0.12;
      u.uT.value = t;
      u.uWave.value = 1;
      u.uTall.value.set(Math.min(pr.y, pr.ty) - l * 0.2, l * 0.6);
    },
  };
}

/** T, H, E, N, D: of card as thick as a door, one tall. */
const LETTERS = (() => {
  const bar = (x: number, y: number, w: number, h: number) => new THREE.BoxGeometry(w, h, 0.2).translate(x, y, 0);
  const slant = (() => {
    const s = new THREE.Shape([new THREE.Vector2(-0.33, 1), new THREE.Vector2(-0.13, 1), new THREE.Vector2(0.33, 0), new THREE.Vector2(0.13, 0)]);
    return new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }).translate(0, 0, -0.1);
  })();
  const bow = (() => {
    const s = new THREE.Shape();
    s.moveTo(-0.33, 0);
    s.lineTo(0.02, 0);
    s.absarc(0.02, 0.5, 0.5, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(-0.33, 1);
    s.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-0.12, 0.2);
    hole.lineTo(-0.12, 0.8);
    hole.lineTo(0.02, 0.8);
    hole.absarc(0.02, 0.5, 0.3, Math.PI / 2, -Math.PI / 2, true);
    hole.closePath();
    s.holes.push(hole);
    return new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false, curveSegments: 14 }).translate(-0.05, 0, -0.1);
  })();
  const C = ['#d83a24', '#f0a62c', '#2f8f86', '#d83a24', '#f0a62c'];
  const all: THREE.BufferGeometry[][] = [
    [bar(0, 0.9, 0.78, 0.2), bar(0, 0.4, 0.21, 0.8)],
    [bar(-0.24, 0.5, 0.2, 1), bar(0.24, 0.5, 0.2, 1), bar(0, 0.52, 0.3, 0.19)],
    [bar(-0.21, 0.5, 0.2, 1), bar(0.09, 0.9, 0.42, 0.2), bar(0.05, 0.52, 0.34, 0.18), bar(0.09, 0.1, 0.42, 0.2)],
    [bar(-0.28, 0.5, 0.19, 1), bar(0.28, 0.5, 0.19, 1), slant],
    [bow],
  ];
  return all.map((gs, i) => bake(gs.map((g) => ({ g, c: C[i], more: (p) => (Math.abs(p.z) < 0.085 ? 1 : 0) }))));
})();
function cardletter(): Look {
  const mat = cardMat();
  const g = new THREE.Group();
  const all = LETTERS.map((geo) => {
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    g.add(m);
    return m;
  });
  return {
    obj: g,
    pose(pr) {
      g.visible = pr.a > 0.01 && pr.k < 0.995;
      all.forEach((m, i) => (m.visible = i === Math.round(pr.m)));
      g.position.set(pr.x, pr.y, pr.z);
      g.rotation.set(pr.h, Math.atan2(pr.nx, pr.nz), pr.ny, 'YXZ');
      g.scale.setScalar(pr.r);
      const u = mat.uniforms;
      u.uBurn.value = pr.k;
      u.uTall.value.set(pr.y, pr.r);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// A globe of snow.

/** How high its snow lies (in its own radii, from its middle), at so far out. (littlesnow.ts stands people on it.) */
function snowglobe(): Look {
  const g = new THREE.Group();
  const solid = new THREE.ShaderMaterial({
    fog: false,
    uniforms: { uLit: { value: 1 }, uSide: { value: new THREE.Vector3(0.4, 0.8, 0.4) } },
    vertexShader: `
attribute vec3 aCol;
attribute float aOwn;
varying vec3 vC, vN, vV, vP;
varying float vO;
void main() {
  vC = aCol; vO = aOwn; vP = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
varying vec3 vC, vN, vV, vP;
varying float vO;
uniform float uLit;
uniform vec3 uSide;
${NOISE}
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  if (dot(n, v) < 0.0) n = -n;
  float day = 0.5 + 0.5 * dot(n, normalize(uSide));
  float rim = pow(1.0 - max(0.0, dot(n, v)), 3.0);
  vec3 col = vC;
  // 1: snow. 2: wood. 3: a lit window.
  if (vO > 0.5 && vO < 1.5) {
    float soft = noise(vP.xz * 5.0, 4096.0) * 0.5 + noise(vP.xz * 13.0, 4096.0) * 0.3;
    col = mix(vec3(0.44, 0.58, 0.86), vec3(0.95, 0.98, 1.0), clamp(day * 0.95 + soft * 0.3, 0.0, 1.0));
    col += step(0.985, hash(floor(vP.xz * 190.0))) * 0.35;
    // (The windows' light, on the snow in front of them.)
    col += vec3(0.6, 0.32, 0.08) * exp(-length(vP.xz - vec2(-0.3, 0.12)) * 7.0) * 1.1;
  } else if (vO > 1.5 && vO < 2.5) {
    float ring = noise(vec2(vP.y * 60.0, atan(vP.x, vP.z) * 2.0), 4096.0);
    col = vC * (0.45 + 0.75 * day) * (0.8 + 0.3 * ring) + vec3(0.9, 0.75, 0.6) * pow(max(0.0, dot(reflect(-v, n), normalize(uSide))), 22.0) * 0.6;
  } else if (vO > 2.5) col = vec3(1.0, 0.8, 0.4) * 1.15;
  else col = vC * (0.5 + 0.7 * day);
  col = col * (0.35 + 0.65 * uLit) + rim * vec3(0.25, 0.4, 0.6) * 0.35;
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const snowAt = (x: number, z: number) => -0.42 + 0.035 * Math.sin(x * 4.3 + 1) * Math.cos(z * 3.7) + 0.06 * Math.max(0, x * x + z * z - 0.2);
  const floor = (() => {
    const parts: Part[] = [];
    const f = new THREE.CircleGeometry(0.905, 40, 0, Math.PI * 2).rotateX(-Math.PI / 2);
    const rings: number[] = [];
    const idx: number[] = [];
    const [N, M] = [9, 40];
    for (let j = 0; j <= N; j++) for (let i = 0; i < M; i++) {
      const [r, a] = [(j / N) * 0.9, (i / M) * Math.PI * 2];
      const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
      rings.push(x, j === N ? snowAt(x, z) - 0.02 : snowAt(x, z), z);
      if (j < N) idx.push(j * M + i, (j + 1) * M + i, j * M + ((i + 1) % M), j * M + ((i + 1) % M), (j + 1) * M + i, (j + 1) * M + ((i + 1) % M));
    }
    f.dispose();
    const land = new THREE.BufferGeometry();
    land.setAttribute('position', new THREE.Float32BufferAttribute(rings, 3));
    land.setIndex(idx);
    parts.push({ g: land, c: '#ffffff', more: () => 1 });
    // Pines, snow on their shoulders, about the edge of it; and a house with somebody home.
    for (let i = 0; i < 11; i++) {
      const a = i * 0.571 + 0.9 + 0.2 * chance(i, 1);
      const r = 0.58 + 0.17 * chance(i, 2);
      const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
      const s = 0.2 + 0.17 * chance(i, 3);
      const y = snowAt(x, z) - 0.02;
      for (let k = 0; k < 3; k++) {
        const w = s * (0.34 - 0.085 * k);
        parts.push({ g: new THREE.ConeGeometry(w, s * 0.5, 7).translate(x, y + s * (0.32 + 0.27 * k), z), c: ['#1d4a45', '#22574d', '#2a6656'][k] });
        parts.push({ g: new THREE.ConeGeometry(w * 0.72, s * 0.3, 7).translate(x, y + s * (0.435 + 0.27 * k), z), c: '#eef6ff', more: () => 1 });
      }
    }
    const [hx, hz] = [-0.38, 0.02];
    const hy = snowAt(hx, hz) - 0.02;
    const roof = new THREE.CylinderGeometry(0.155, 0.155, 0.27, 3, 1).rotateZ(Math.PI / 2).rotateX(Math.PI);
    parts.push({ g: new THREE.BoxGeometry(0.22, 0.15, 0.18).translate(hx, hy + 0.075, hz), c: '#8a4b33' });
    parts.push({ g: roof.clone().rotateX(-Math.PI / 2).scale(1, 0.72, 1).translate(hx, hy + 0.2, hz), c: '#f4f9ff', more: () => 1 });
    parts.push({ g: new THREE.BoxGeometry(0.045, 0.12, 0.045).translate(hx - 0.06, hy + 0.27, hz - 0.03), c: '#6a4a44' });
    for (const [dx, dz, w, d] of [[0.055, 0.092, 0.045, 0.004], [-0.055, 0.092, 0.045, 0.004], [0.112, 0.0, 0.004, 0.05]]) parts.push({ g: new THREE.BoxGeometry(w, 0.05, d).translate(hx + dx, hy + 0.085, hz + dz), c: '#ffd070', more: () => 3 });
    return bake(parts);
  })();
  const base = bake([
    { g: new THREE.LatheGeometry([[0, -1.12], [0.86, -1.12], [0.9, -1.06], [0.86, -1.0], [0.78, -0.95], [0.82, -0.82], [0.76, -0.68], [0.7, -0.62], [0.7, -0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 48), c: '#6b3a24', more: () => 2 },
    { g: new THREE.LatheGeometry([[0.785, -0.7], [0.8, -0.69], [0.8, -0.65], [0.76, -0.64]].map(([x, y]) => new THREE.Vector2(x, y)), 48), c: '#d9b45a', more: () => 2 },
  ]);
  const inside = new THREE.Mesh(floor, solid);
  const foot = new THREE.Mesh(base, solid);
  // The glass.
  const glass = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uCrack: { value: 0 }, uLit: { value: 1 }, uA: { value: 1 }, uIn: { value: 0 } },
    vertexShader: `
varying vec3 vN, vV, vP;
void main() {
  vP = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * position);
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
varying vec3 vN, vV, vP;
uniform float uCrack, uLit, uA, uIn;
${NOISE}
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  float face = abs(dot(n, v));
  float rim = pow(1.0 - face, 2.6);
  vec3 r = reflect(-v, n);
  // A window with four panes, bent round it; and its own ghost low on the other side.
  vec2 w = vec2(dot(r, normalize(vec3(0.7, 0.0, -0.7))), r.y);
  vec2 q = (w - vec2(0.32, 0.55)) / vec2(0.26, 0.2);
  float pane = step(abs(q.x), 1.0) * step(abs(q.y), 1.0) * step(0.09, abs(q.x)) * step(0.1, abs(q.y));
  float sheen = pow(max(0.0, dot(r, normalize(vec3(-0.5, -0.45, 0.6)))), 26.0) * 0.5;
  float cr = 0.0;
  if (uCrack > 0.0) {
    vec2 a = vec2(atan(vP.x, vP.z), vP.y);
    float ray = abs(fract(a.x * 2.2 + 0.35 * noise(a * vec2(2.0, 7.0) + 9.0, 4096.0)) - 0.5);
    float hoop = abs(fract(a.y * 4.0 + 0.6 * noise(a * 4.0 + 3.0, 4096.0)) - 0.5);
    cr = max(1.0 - smoothstep(0.0, 0.035, ray), 1.0 - smoothstep(0.0, 0.03, hoop)) * step(-0.75 + (1.0 - uCrack) * 1.8, -vP.y + 0.3);
  }
  vec3 col = vec3(0.6, 0.82, 1.0) * rim * 0.9 + vec3(1.0, 0.98, 0.94) * (pane * 0.42 * (1.0 - uIn) + sheen) + vec3(0.9, 0.97, 1.0) * cr * 0.8;
  float al = clamp(rim * 0.6 + pane * 0.25 * (1.0 - uIn) + cr * 0.7 + 0.03, 0.0, 1.0);
  gl_FragColor = vec4(col * uA, al * uA);
}`,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), glass);
  ball.renderOrder = 9;
  // The snow in it.
  const FLAKES = 420;
  const flakes = { uT: { value: 0 }, uWild: { value: 0 }, uFall: { value: 0 }, uA: { value: 1 }, uPx: { value: 1 } };
  const snow = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      ...LAID,
      uniforms: flakes,
      vertexShader: `
uniform float uT, uWild, uFall;
attribute vec4 aAt;
varying vec2 vQ;
varying float vLit;
void main() {
  // Wild: round and round the glass, every way; let be: down, turning, till it lies.
  float a = aAt.x * 6.2832 + uT * (1.5 + 3.5 * aAt.z) * uWild + uT * 0.35 * (aAt.w - 0.5);
  float hi = fract(aAt.y + uT * (0.35 + 0.5 * aAt.w) * uWild * (aAt.z > 0.5 ? 1.0 : -1.0) - uFall * (0.6 + 0.5 * aAt.z));
  float y = mix(-0.4, 0.93, hi);
  float r = sqrt(max(0.0, 0.95 - y * y)) * pow(aAt.w, mix(0.55, 0.25, uWild));
  vec3 p = vec3(sin(a) * r, y + 0.05 * sin(uT * 2.0 + aAt.x * 40.0) * (1.0 - uWild), cos(a) * r);
  vec4 c = modelMatrix * vec4(p, 1.0);
  float size = length(modelMatrix[0].xyz) * (0.008 + 0.011 * aAt.z);
  vec4 e = viewMatrix * c;
  e.xy += position.xy * size * 2.0;
  vQ = position.xy * 2.0;
  vLit = 0.6 + 0.4 * aAt.y;
  gl_Position = projectionMatrix * e;
}`,
      fragmentShader: `
varying vec2 vQ;
varying float vLit;
uniform float uA;
void main() {
  float k = 1.0 - smoothstep(0.35, 1.0, length(vQ));
  if (k < 0.02) discard;
  gl_FragColor = vec4(vec3(0.93, 0.97, 1.0) * vLit * k * uA, k * 0.85 * uA);
}`,
    }),
    FLAKES,
  );
  const at = new Float32Array(FLAKES * 4);
  for (let i = 0; i < FLAKES * 4; i++) at[i] = chance(i, 9);
  snow.geometry.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
  snow.renderOrder = 8;
  for (const m of [inside, foot, ball, snow]) {
    m.frustumCulled = false;
    g.add(m);
  }
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01;
      g.position.set(pr.x, pr.y, pr.z);
      v1.set(pr.nx, pr.ny, pr.nz).normalize();
      g.quaternion.setFromUnitVectors(UP, v1).multiply(q1.setFromAxisAngle(UP, pr.ty));
      g.scale.setScalar(pr.r);
      foot.visible = pr.tx < 0.5;
      glass.uniforms.uCrack.value = pr.m;
      glass.uniforms.uA.value = pr.a;
      glass.uniforms.uIn.value = pr.tx;
      solid.uniforms.uLit.value = pr.h;
      flakes.uT.value = t;
      flakes.uWild.value = pr.k;
      flakes.uFall.value = pr.tz;
      flakes.uA.value = pr.a;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// A screen with a lamp behind it.

/** Paper on two rollers, lit through; the shadows of two hands on it (shadowhands.ts says what they're doing); and everything
 *  that stands in front of it black against it. */
function shadowscreen(): Look {
  const g = new THREE.Group();
  const own = {
    uT: { value: 0 },
    uOut: { value: 0 },
    uRip: { value: 0 },
    uLamp: { value: 1 },
    uWide: { value: 2 },
    uS1: { value: Array.from({ length: SNAKES }, () => new THREE.Vector4()) },
    uS2: { value: Array.from({ length: SNAKES }, () => new THREE.Vector4()) },
    uW: { value: Array.from({ length: WINGS }, () => new THREE.Vector4()) },
    uBird: { value: 0 },
    uHung: { value: Array.from({ length: PUPPETS }, () => new THREE.Vector3()) },
    uLoose: { value: 1 },
  };
  const WIDE = 2.6; // (over how tall it is)
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDE, 1).translate(0, 0.5, 0),
    new THREE.ShaderMaterial({
      fog: false,
      side: THREE.DoubleSide,
      uniforms: own,
      vertexShader: `varying vec2 vQ; void main() { vQ = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
varying vec2 vQ;
uniform float uT, uOut, uRip, uLamp, uBird, uLoose;
uniform vec3 uHung[${PUPPETS}];
uniform vec4 uS1[${SNAKES}], uS2[${SNAKES}], uW[${WINGS}];
${NOISE}
${HANDS}
void main() {
  // (Let down from the top.)
  float foot = 1.0 - uOut;
  if (vQ.y < foot) discard;
  float rod = step(vQ.y, foot + 0.022) + step(0.972, vQ.y);
  // Torn from the middle, up and down, its edges curling.
  float ragged = 0.05 * (noise(vec2(vQ.y * 14.0, 3.0), 4096.0) - 0.5) + 0.02 * (noise(vec2(vQ.y * 60.0, 9.0), 4096.0) - 0.5);
  float gap = uRip * (0.12 + 0.9 * uRip) * (1.0 - 0.35 * abs(vQ.y - 0.4));
  float tear = abs(vQ.x + ragged) - gap;
  if (uRip > 0.0 && tear < 0.0) discard;
  vec2 lamp = vec2(0.03 * sin(uT * 2.3), 0.34);
  float flick = 1.0 + 0.045 * sin(uT * 13.0) + 0.035 * sin(uT * 31.0 + 1.0) + 0.03 * sin(uT * 7.1);
  float d = length((vQ - lamp) * vec2(0.78, 1.0));
  float lit = (1.12 * exp(-d * d * 2.6) + 0.35 * exp(-d * 1.4)) * flick * uLamp;
  float fibre = noise(vQ * vec2(26.0, 240.0), 4096.0) * 0.5 + noise(vQ * vec2(210.0, 34.0), 4096.0) * 0.5;
  float blot = noise(vQ * 5.0, 4096.0);
  // The paper's in lengths, pasted edge over edge.
  float seam = 1.0 - smoothstep(0.0, 0.006, abs(fract(vQ.x * 2.3 + 0.5) - 0.5) / 2.3);
  vec3 col = mix(vec3(0.5, 0.13, 0.025), vec3(1.0, 0.66, 0.26), clamp(lit * 1.15, 0.0, 1.0));
  col = mix(col, vec3(1.0, 0.93, 0.7), smoothstep(0.8, 1.45, lit));
  col *= (0.3 + 0.8 * min(1.0, lit)) * (0.86 + 0.16 * fibre + 0.08 * blot) * (1.0 - 0.22 * seam);
  float dark1 = hands(vQ, d);
  // The strings, from the crosses to each pair of hands: and drawn up, let go.
  if (uLoose < 1.0) {
    float s = 9.0;
    for (int i = 0; i < ${PUPPETS}; i++) if (uHung[i].z > 0.0) for (int k = 0; k < 2; k++) {
      float way = k > 0 ? 1.0 : -1.0;
      vec2 a = vec2(way * ${CROSS.x} + uHung[i].x * 0.2, ${CROSS.y} + uLoose * 0.4);
      s = min(s, cap(vQ, a, mix(vec2(uHung[i].x + way * 0.25 * uHung[i].z, uHung[i].y + uHung[i].z), a, uLoose), 0.0016, 0.0016));
    }
    dark1 = max(dark1, 0.85 * (1.0 - smoothstep(-0.0006, 0.0014, s)));
  }
  col *= mix(vec3(1.0), vec3(0.055, 0.02, 0.012), dark1);
  col = mix(col, vec3(0.09, 0.035, 0.02), clamp(rod, 0.0, 1.0));
  if (uRip > 0.0) col = mix(vec3(1.0, 0.95, 0.8), col, smoothstep(0.0, 0.05, tear));
  gl_FragColor = vec4(col, 1.0);
}`,
    }),
  );
  // (Whatever's nearer than this is behind it, as far as the lens is told; and that's what it's drawn on.)
  const black = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDE * 4, 6),
    new THREE.ShaderMaterial({ fog: false, transparent: true, depthWrite: false, depthFunc: THREE.GreaterDepth, side: THREE.DoubleSide, uniforms: own, vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragmentShader: `uniform float uLamp, uRip; void main() { gl_FragColor = vec4(0.045, 0.014, 0.01, clamp(uLamp * 1.2, 0.0, 1.0) * (1.0 - uRip)); }` }),
  );
  black.position.z = 0.003;
  black.renderOrder = 30;
  paper.frustumCulled = black.frustumCulled = false;
  g.add(paper, black);
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01;
      g.position.set(pr.x, pr.y, pr.z);
      g.rotation.set(0, Math.atan2(pr.nx, pr.nz), 0);
      g.scale.setScalar(pr.r);
      own.uT.value = t;
      own.uOut.value = pr.h;
      own.uRip.value = pr.m;
      own.uLamp.value = pr.a;
      black.visible = pr.ny > 0.5;
      snakesAt(pr.k, own.uS1.value, own.uS2.value);
      own.uBird.value = wingsAt(pr.k, own.uW.value);
      // (`tx`: how many there are on strings; `ty`: how big the first of them is.)
      own.uLoose.value = loosed(pr.k);
      own.uHung.value.forEach((h, i) => {
        const q = puppetAt(i, Math.max(1, pr.tx), pr.k);
        h.set(q.x, q.y, i < pr.tx ? 0.118 * (i ? 1 : pr.ty) : 0);
      });
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// A herd of stone.

/** How many of them there may be in one herd. */
const HERD = 18;
/** A bull of rock, one to the shoulder, going along +z. `aOwn`: which leg it's part of (1 to 4, and how far down it), 0 the body,
 *  5 the head, 6 its eyes. */
const BULL = (() => {
  const lump = (w: number, h: number, l: number, x: number, y: number, z: number, seed: number, detail = 1) => {
    const g = new THREE.IcosahedronGeometry(1, detail);
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      // (Pushed about by where it is, so what meets still meets.)
      const [a, b, c] = [p.getX(i), p.getY(i), p.getZ(i)];
      const k = 0.91 + 0.18 * chance(Math.round(a * 50) + Math.round(b * 50) * 7 + Math.round(c * 50) * 13, seed);
      p.setXYZ(i, a * w * k + x, b * h * k + y, c * l * k + z);
    }
    return g;
  };
  const ROCK = '#7c716a';
  const DARK = '#5d544f';
  const parts: Part[] = [
    { g: lump(0.34, 0.36, 0.5, 0, 0.86, 0.22, 1, 2), c: ROCK },
    { g: lump(0.27, 0.27, 0.46, 0, 0.78, -0.36, 2, 2), c: ROCK },
    { g: lump(0.24, 0.24, 0.34, 0, 1.12, 0.24, 3), c: DARK },
    // (Grass still on its back.)
    { g: lump(0.24, 0.06, 0.32, 0, 1.33, 0.2, 4), c: '#5c8a34' },
    { g: lump(0.2, 0.05, 0.4, 0, 1.03, -0.34, 5), c: '#6a9a3a' },
    { g: lump(0.2, 0.2, 0.24, 0, 0.86, 0.8, 6, 2), c: DARK, more: () => 5 },
    { g: lump(0.125, 0.125, 0.2, 0, 0.72, 1.02, 7, 2), c: '#8f847b', more: () => 5 },
    { g: lump(0.13, 0.08, 0.06, 0, 0.7, 1.18, 10), c: '#3d3733', more: () => 5 },
    { g: lump(0.09, 0.2, 0.09, 0, 0.56, 0.84, 8), c: '#4c4440', more: () => 5 },
    { g: lump(0.03, 0.26, 0.03, 0, 0.72, -0.86, 9), c: DARK },
    { g: lump(0.06, 0.1, 0.06, 0, 0.44, -0.9, 11), c: '#3d3733' },
  ];
  for (const s of [-1, 1]) {
    // Horns: out, forward, and up; a length at a time, each narrower.
    const HORN = [[0.12, 0.98, 0.78, 0.085], [0.32, 1.0, 0.82, 0.075], [0.47, 1.04, 0.94, 0.055], [0.52, 1.16, 1.06, 0.034], [0.49, 1.3, 1.12, 0.006]];
    for (let k = 0; k < HORN.length - 1; k++) {
      const [a, b] = [new THREE.Vector3(s * HORN[k][0], HORN[k][1], HORN[k][2]), new THREE.Vector3(s * HORN[k + 1][0], HORN[k + 1][1], HORN[k + 1][2])];
      const l = a.distanceTo(b);
      const g = new THREE.CylinderGeometry(HORN[k + 1][3], HORN[k][3], l * 1.04, 7).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, b.clone().sub(a).divideScalar(l))).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      parts.push({ g, c: k > 2 ? '#f6ecd8' : k ? '#d9cdb8' : '#a89a86', more: () => 5 });
    }
    parts.push({ g: lump(0.09, 0.05, 0.05, s * 0.24, 0.88, 0.7, 31), c: ROCK, more: () => 5 });
    parts.push({ g: lump(0.045, 0.035, 0.05, s * 0.165, 0.88, 0.96, 30, 1), c: '#ffb347', more: () => 6 });
    for (const [z, leg] of [[0.42, s < 0 ? 1 : 2], [-0.6, s < 0 ? 3 : 4]] as const) {
      const own = (v: THREE.Vector3) => leg + Math.min(0.95, Math.max(0, (0.72 - v.y) / 0.76));
      parts.push({ g: lump(0.13, 0.24, 0.16, s * 0.2, 0.55, z, 40 + leg), c: ROCK, more: own });
      parts.push({ g: lump(0.075, 0.22, 0.085, s * 0.2, 0.24, z + (z < 0 ? -0.03 : 0.02), 50 + leg), c: DARK, more: own });
      parts.push({ g: lump(0.1, 0.06, 0.12, s * 0.2, 0.05, z + 0.02, 60 + leg), c: '#3d3733', more: own });
    }
  }
  return bake(parts);
})();
function herd(): Look {
  const own = { uHot: { value: 0 }, uC: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({
    fog: false,
    uniforms: own,
    vertexShader: `
attribute vec3 aCol;
attribute float aOwn;
attribute vec4 aRun;
varying vec3 vC, vN, vV, vP;
varying float vEye, vSeed;
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
void main() {
  vC = aCol; vP = position; vSeed = aRun.w;
  vec3 p = position, n = normal;
  // aRun: how far through its stride; how hard it's running; how far its head's down.
  float ph = aRun.x * 6.2832, go = aRun.y;
  float leg = floor(aOwn + 0.001);
  vEye = step(5.5, aOwn);
  if (leg > 0.5 && leg < 4.5) {
    float down = aOwn - leg;
    float fore = step(leg, 2.5);
    // (Two and two, near enough: a gallop.)
    float a = sin(ph + (fore > 0.5 ? 0.0 : 2.6) + (mod(leg, 2.0) > 0.5 ? 0.0 : 0.55)) * 0.85 * go;
    float bend = max(0.0, cos(ph + (fore > 0.5 ? 0.0 : 2.6) + (mod(leg, 2.0) > 0.5 ? 0.0 : 0.55))) * 1.1 * go;
    float z0 = fore > 0.5 ? 0.42 : -0.6;
    p.yz = turn(-a) * (p.yz - vec2(0.72, z0)) + vec2(0.72, z0);
    n.yz = turn(-a) * n.yz;
    // (And the lower half of it folded up behind.)
    p.z -= bend * max(0.0, down - 0.45) * 0.42;
    p.y += bend * max(0.0, down - 0.45) * 0.36;
  }
  if (leg > 4.5) {
    float b = aRun.z + 0.1 * go * sin(ph + 0.8);
    p.yz = turn(b) * (p.yz - vec2(0.9, 0.5)) + vec2(0.9, 0.5);
    n.yz = turn(b) * n.yz;
  }
  float pitch = 0.11 * go * sin(ph + 1.9);
  p.yz = turn(pitch) * (p.yz - vec2(0.7, 0.0)) + vec2(0.7, 0.0);
  p.y += 0.11 * go * abs(sin(ph * 0.5 + 0.4)) ;
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
  vN = normalize(mat3(instanceMatrix) * n);
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
varying vec3 vC, vN, vV, vP;
varying float vEye, vSeed;
uniform float uHot;
uniform vec3 uC;
${NOISE}
void main() {
  vec3 n = normalize(vN), v = normalize(vV);
  float day = 0.42 + 0.68 * max(0.0, dot(n, normalize(vec3(0.45, 0.75, 0.35))));
  float grain = noise(vP.xy * 13.0 + vP.z * 9.0, 4096.0) * 0.5 + noise(vP.zy * 31.0 + vP.x * 20.0, 4096.0) * 0.5;
  vec3 col = vC * (0.72 + 0.5 * grain) * day * (0.86 + 0.28 * vSeed);
  float rim = pow(1.0 - max(0.0, dot(n, v)), 3.0);
  col += vec3(0.9, 0.6, 0.3) * rim * 0.28;
  // The fire in it, in the cracks.
  float cr = (1.0 - smoothstep(0.0, 0.022, abs(noise(vP.xy * 5.0 + vP.z * 6.0 + vSeed * 9.0, 4096.0) - 0.5))) * smoothstep(0.45, 0.7, noise(vP.zy * 3.0 + 7.0 + vP.x, 4096.0));
  col += uC * cr * uHot * 1.5;
  col = mix(col, uC * 1.35 + 0.25, vEye);
  gl_FragColor = vec4(col, 1.0);
}`,
  });
  const geo = BULL.clone();
  const run = new THREE.InstancedBufferAttribute(new Float32Array(HERD * 4), 4);
  run.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aRun', run);
  const mesh = new THREE.InstancedMesh(geo, mat, HERD);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  return {
    obj: mesh,
    pose(pr) {
      mesh.visible = pr.a > 0.01;
      const n = Math.max(1, Math.min(HERD, Math.round(pr.h)));
      mesh.count = n;
      const yaw = Math.atan2(pr.nx, pr.nz);
      const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
      for (let i = 0; i < n; i++) {
        // (The first in front; the rest in a wedge behind, none level with another.)
        const row = i ? Math.floor((Math.sqrt(8 * i + 1) - 1) / 2) : 0;
        const col = i - (row * (row + 1)) / 2;
        const side = i ? (col - row / 2) * pr.tx + (chance(i, 71) - 0.5) * pr.tx * 0.35 : 0;
        const back = i ? row * pr.tx * 0.95 + (chance(i, 72) - 0.5) * 1.6 : 0;
        const [x, z] = [pr.x + fz * side - fx * back, pr.z - fx * side - fz * back];
        const s = pr.r * (i ? 0.78 + 0.4 * chance(i, 73) : 1);
        // (Up out of the ground, back first.)
        const rise = Math.min(1, Math.max(0, pr.ny * (i ? 1.35 : 1) - (i ? 0.35 * chance(i, 74) : 0)));
        const y = (n === 1 ? pr.y : ground(x, z)) - (1 - rise) * 1.28 * s;
        const slope = n === 1 ? pr.tz : Math.atan2(ground(x + fx * s * 0.6, z + fz * s * 0.6) - ground(x - fx * s * 0.6, z - fz * s * 0.6), 1.2 * s);
        q1.setFromEuler(new THREE.Euler(-slope, yaw + (1 - rise) * (chance(i, 75) - 0.5), 0, 'YXZ'));
        m4.compose(v1.set(x, y, z), q1, v2.setScalar(s));
        mesh.setMatrixAt(i, m4);
        run.setXYZW(i, pr.k * (i ? 0.92 + 0.16 * chance(i, 76) : 1) + chance(i, 77) * (i ? 1 : 0), pr.ty, (1 - rise) * 0.9 + pr.m, chance(i, 78));
      }
      mesh.instanceMatrix.needsUpdate = true;
      run.needsUpdate = true;
      own.uHot.value = pr.a - 0.5;
      screen(own.uC, pr.color);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// A hole with no bottom.

/** Nothing to see: a disc that hides what's drawn later behind it (the river, which would else lie on top). */
function unseen(r: number) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }));
  m.renderOrder = 1;
  m.frustumCulled = false;
  return m;
}

/** A hole lying flat (or hung flat overhead), and what's seen down it: this same place, over and over, a ring round each, for ever. */
function well(): Look {
  const own = { uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Color() }, uFast: { value: 0 }, uWay: { value: 1 }, uEye: { value: new THREE.Vector3() }, uDeep: { value: 4 }, uShift: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
varying vec2 vQ;
varying vec3 vL;
uniform vec3 uEye;
void main() {
  vQ = position.xz;
  vL = position - uEye;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `
varying vec2 vQ;
varying vec3 vL;
uniform float uT, uA, uFast, uWay, uDeep, uShift;
uniform vec3 uC;
${NOISE}
void main() {
  float r = length(vQ);
  if (r > 1.5) discard;
  float an = atan(vQ.x, vQ.y);
  float lip = 0.93 + 0.03 * noise(vec2(an * 5.0 + 20.0, uT * 1.7), 4096.0);
  // Outside: its light on what it's in.
  float glow = exp(-max(0.0, r - 1.0) * 7.0) * step(lip, r);
  // Inside: a shaft, its wall that place from the ground up to the sky, over and over.
  vec3 d = normalize(vL);
  float dy = max(0.04, abs(d.y));
  vec2 dir = d.xz / dy;
  float a = dot(dir, dir), b = dot(vQ, dir), c = dot(vQ, vQ) - 0.93;
  float s = (-b + sqrt(max(0.0, b * b - a * c))) / max(0.0001, a);
  s = min(s, 90.0);
  vec2 hit = vQ + dir * s;
  float round1 = atan(hit.x, hit.y);
  float down = s / uDeep + uShift;
  float n1 = floor(down), f = fract(down);
  // (Down the hole you go from its sky to its ground.)
  float up2 = 1.0 - f;
  float hill = 0.2 + 0.11 * sin(round1 * 3.0 + 1.0) + 0.06 * sin(round1 * 7.0 + 4.0) + 0.03 * noise(vec2(round1 * 16.0 + 60.0, 2.0), 4096.0);
  vec3 sky = mix(vec3(0.98, 0.72, 0.42), vec3(0.1, 0.16, 0.42), smoothstep(0.12, 0.95, up2));
  float stars = step(0.988, hash(floor(vec2(round1 * 40.0, up2 * 60.0)))) * smoothstep(0.5, 0.9, up2);
  vec3 land = mix(vec3(0.05, 0.13, 0.12), vec3(0.16, 0.3, 0.16), up2 / max(0.05, hill));
  vec3 col = mix(land, sky + stars, smoothstep(hill, hill + 0.012, up2));
  float hoop = exp(-min(f, 1.0 - f) * 26.0);
  col = mix(col, uC * 1.25 + 0.2, hoop);
  // Going fast enough, it's all one light.
  float smear = noise(vec2(round1 * 22.0 + 90.0, down * 0.8 - uT * 6.0), 4096.0);
  col = mix(col, uC * (0.5 + smear) + smear * smear * 0.9, uFast);
  float far = exp(-s * 0.035);
  col = mix(mix(vec3(0.02, 0.03, 0.09), uC + 0.4, 0.25 + 0.75 * uFast), col, far);
  float in1 = 1.0 - smoothstep(lip - 0.012, lip, r);
  float edge = exp(-abs(r - lip) * 34.0);
  vec3 outc = uC * glow * 0.8;
  vec3 all = col * in1 + (uC * 1.1 + 0.55) * edge;
  float al = max(in1, edge);
  gl_FragColor = vec4((all + outc) * uA, max(al, glow * 0.35) * uA);
}`,
  });
  mat.side = THREE.DoubleSide;
  const m = new THREE.Mesh(new THREE.CircleGeometry(1.5, 64).rotateX(-Math.PI / 2), mat);
  m.frustumCulled = false;
  m.renderOrder = -3;
  const under = unseen(0.95);
  m.add(under);
  return {
    obj: m,
    pose(pr, t, camera) {
      m.visible = pr.a > 0.01 && pr.r > 0.02;
      m.position.set(pr.x, pr.y, pr.z);
      m.scale.set(pr.r, pr.r, pr.r);
      under.visible = pr.a > 0.9;
      under.position.y = (camera.position.y > pr.y ? -0.04 : 0.04) / pr.r;
      own.uEye.value.copy(camera.position).sub(m.position).divideScalar(pr.r);
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uFast.value = pr.k;
      own.uDeep.value = pr.h / pr.r;
      own.uShift.value = pr.m;
      screen(own.uC, pr.color);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// A ballroom in the eye of a storm.

/** The wall of the storm, going round, cut by the wind into arches with the night in them; and a floor of cloud polished till it
 *  shines. */
function ballroom(): Look {
  const g = new THREE.Group();
  const own = { uT: { value: 0 }, uA: { value: 1 }, uTurn: { value: 0 }, uWild: { value: 0 }, uC: { value: new THREE.Color() }, uTall: { value: 1 }, uBeat: { value: 0 } };
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 72, 12, true).translate(0, 0.5, 0),
    new THREE.ShaderMaterial({
      ...LAID,
      side: THREE.BackSide,
      uniforms: own,
      vertexShader: `
uniform float uWild, uT;
varying vec2 vQ;
void main() {
  float a = atan(position.x, position.z);
  vQ = vec2(a / 6.2831853, position.y);
  vec3 p = position;
  p.xz *= 1.0 + 0.38 * pow(position.y, 2.0) + 0.02 * sin(a * 5.0 + uT * 2.0) * uWild;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`,
      fragmentShader: `
varying vec2 vQ;
uniform float uT, uA, uTurn, uWild, uBeat;
uniform vec3 uC;
${NOISE}
float cloud(vec2 p) { return noise(p, 12.0) * 0.5 + noise(p * 2.0 + 5.0, 24.0) * 0.28 + noise(p * 4.0 + 9.0, 48.0) * 0.14 + noise(p * 8.0, 96.0) * 0.08; }
void main() {
  float u = vQ.x + uTurn, y = vQ.y;
  // The storm itself, streaming round.
  float c1 = cloud(vec2(fract(vQ.x + uTurn * 1.0) * 12.0, y * 5.0 + uT * 0.05));
  float c2 = cloud(vec2(fract(vQ.x + uTurn * 1.6 + y * 0.12) * 12.0, y * 13.0 - uT * 0.2));
  float c = c1 * 0.6 + c2 * 0.4;
  // Arches in it: twelve, going round with it, and a gallery of smaller ones over them.
  float wob = 0.05 * (c2 - 0.5);
  vec2 q = vec2((fract(u * 12.0) - 0.5) / 0.37 + wob * 2.0, (y - 0.03) / 0.3 + wob);
  float arch = q.y < 0.62 ? 1.0 - abs(q.x) : 1.0 - length(vec2(q.x, (q.y - 0.62) / 0.38));
  arch = q.y < 0.0 ? -1.0 : arch;
  vec2 q2 = vec2((fract(u * 24.0) - 0.5) / 0.34 + wob * 2.0, (y - 0.42) / 0.13 + wob);
  float small = q2.y < 0.5 ? 1.0 - abs(q2.x) : 1.0 - length(vec2(q2.x, (q2.y - 0.5) / 0.5));
  small = q2.y < 0.0 ? -1.0 : small;
  float open = max(arch, small) * (1.0 - uWild) - uWild * 0.3;
  float in1 = smoothstep(0.0, 0.07, open);
  float trim = exp(-abs(open - 0.02) * 22.0) * (1.0 - uWild);
  vec3 night = mix(vec3(0.17, 0.3, 0.42), vec3(0.03, 0.05, 0.13), smoothstep(0.0, 0.4, y));
  night += step(0.993, hash(floor(vec2(u * 700.0, y * 160.0)))) * 0.9;
  night += vec3(0.75, 0.9, 0.95) * exp(-abs(y - 0.055 - 0.02 * sin(u * 75.0)) * 60.0) * 0.12;
  vec3 pale = mix(vec3(0.1, 0.17, 0.24), vec3(0.62, 0.78, 0.8), smoothstep(0.25, 0.75, c));
  pale = mix(pale, uC, 0.16 + 0.22 * c1);
  // (Pillars of it, between: rounder, and lit from the floor.)
  float pil = pow(abs(cos(u * 12.0 * 3.14159265)), 2.0) * (1.0 - uWild);
  pale *= 0.72 + 0.4 * (1.0 - pil) + 0.35 * exp(-y * 9.0);
  vec3 col = mix(pale, night, in1) + (uC * 0.6 + 0.5) * trim * (0.4 + 0.5 * uBeat);
  // Cornices.
  col += (uC * 0.4 + 0.35) * (exp(-abs(y - 0.37 + wob * 0.2) * 150.0) + exp(-abs(y - 0.585 + wob * 0.2) * 150.0)) * (1.0 - uWild) * 0.8;
  float al = uA * (1.0 - smoothstep(0.62, 1.0, y + 0.12 * (c - 0.5)));
  gl_FragColor = vec4(col * al, al);
}`,
    }),
  );
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      ...LAID,
      uniforms: own,
      vertexShader: `varying vec2 vQ; varying vec3 vV; void main() { vQ = position.xz; vec4 w = modelMatrix * vec4(position, 1.0); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
varying vec2 vQ;
varying vec3 vV;
uniform float uT, uA, uTurn, uWild, uBeat;
uniform vec3 uC;
${NOISE}
void main() {
  float r = length(vQ), a = atan(vQ.x, vQ.y) / 6.2831853;
  float swirl = a + uTurn * 0.6 + 0.55 * log(r + 0.08) * (0.6 + uWild);
  // Boards of cloud, laid in a spiral: light and dark.
  float b = fract(swirl * 16.0);
  float tile = smoothstep(0.02, 0.06, b) * (1.0 - smoothstep(0.52, 0.56, b));
  float c = noise(vec2(fract(swirl) * 32.0, r * 13.0), 32.0) * 0.6 + noise(vQ * 26.0, 4096.0) * 0.4;
  vec3 col = mix(vec3(0.1, 0.18, 0.25), vec3(0.42, 0.6, 0.64), tile * 0.75 + 0.2 * c);
  // A star let into the middle of it; rings at the edge.
  float star = abs(sin(a * 6.2831853 * 4.0)) * 0.13 + 0.07;
  col = mix(col, uC * 0.8 + 0.3, (1.0 - smoothstep(star, star + 0.012, r)) * 0.85);
  col += (uC * 0.5 + 0.4) * (exp(-abs(r - 0.25) * 130.0) + exp(-abs(r - 0.86) * 120.0) + exp(-abs(r - 0.83) * 160.0)) * 0.7;
  // Polished: more of the light the flatter it's seen.
  float flat1 = pow(1.0 - clamp(normalize(vV).y, 0.0, 1.0), 3.0);
  col += (uC * 0.35 + vec3(0.35, 0.42, 0.45)) * flat1 * (0.35 + 0.4 * c);
  col *= 0.72 + 0.28 * c + 0.3 * uBeat * exp(-r * 2.0);
  float al = uA * (1.0 - smoothstep(0.93, 1.0, r));
  gl_FragColor = vec4(col * al, al);
}`,
    }),
  );
  floor.renderOrder = -4;
  const under = unseen(0.94);
  under.position.y = -0.04;
  floor.add(under);
  wall.renderOrder = -5;
  wall.frustumCulled = floor.frustumCulled = false;
  g.add(wall, floor);
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01;
      g.position.set(pr.x, pr.y, pr.z);
      wall.scale.set(pr.r, pr.h, pr.r);
      floor.scale.set(pr.r * 1.02, 1, pr.r * 1.02);
      floor.visible = pr.ny < 0.5;
      under.visible = pr.a > 0.9;
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uTurn.value = pr.m;
      own.uWild.value = pr.k;
      own.uBeat.value = pr.nx;
      screen(own.uC, pr.color);
    },
  };
}

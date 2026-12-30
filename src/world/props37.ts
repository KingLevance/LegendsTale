/* What Choir of Blades (bladechoir.ts) is made of: a storm with one hole in it, that turns to gold; a ring of spun light, and
   hundreds of them, tier on tier; a sword of glass out of every one; what they are on the way down, and stood in the ground, and
   when they're dust. (When and where is bladeway.ts. See cutaway.ts for what each kind's numbers mean.) Hundreds of anything are
   one draw. (These shaders write the screen's own colours.) */
import * as THREE from 'three';
import { FALLEN, lot, RINGS, upAt } from './bladeway';
import { ground, type PropKind } from './cutaway';
import { NOISE, NOISE_SLOPE } from './noise';
import type { Look } from './props2';
import { LAID } from './props7';

export const lookFor37 = (kind: PropKind): Look | null =>
  kind === 'choirsky' ? choirsky() : kind === 'choir' ? choir() : kind === 'songring' ? songring() : kind === 'glassblade' ? glassblade() : kind === 'bladerain' ? bladerain() : kind === 'bladestream' ? bladestream() : kind === 'golddust' ? golddust() : null;

const TAU = Math.PI * 2;
const f1 = (n: number) => n.toFixed(4);
/** Nothing of it is ever past the furthest the lens sees. */
const NEVER_PAST = 'gl_Position.z = min(gl_Position.z, gl_Position.w * 0.9998);';

// ------------------------------------------------------------------------------------------------------------------ the sky

function choirsky(): Look {
  const own = { uT: { value: 0 }, uA: { value: 0 }, uHole: { value: new THREE.Vector3(0, 1, 0) }, uOpen: { value: 0 }, uGold: { value: 0 }, uHigh: { value: 0 }, uFwd: { value: new THREE.Vector2(0, 1) }, uDay: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.BackSide,
    uniforms: own,
    vertexShader: `
varying vec3 vD;
void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 40.0, 1.0); gl_Position.z = gl_Position.w * 0.99995; }`,
    fragmentShader: `
varying vec3 vD;
uniform float uT, uA, uOpen, uGold, uHigh, uDay;
uniform vec3 uHole;
uniform vec2 uFwd;
${NOISE}
${NOISE_SLOPE}
void main() {
  vec3 d = normalize(vD);
  float a = acos(clamp(dot(d, uHole), -1.0, 1.0));
  // A roof of cloud over it, and (from up there) a floor of it under.
  float over = step(0.0, d.y);
  float flat1 = abs(d.y) + mix(0.3, 0.2, over);
  vec2 q = d.xz / flat1 * mix(2.1, 1.5, over) + vec2(uT * 0.02 + 40.0, 70.0 * over + 40.0);
  // (Pulled about by itself, so it's heaped and not only mottled.)
  vec2 bend = vec2(noise(q * 0.9 + 7.0, 4096.0), noise(q * 0.9 + 51.0, 4096.0)) - 0.5;
  vec3 n1 = noiseSlope(q + bend * 1.5, 4096.0);
  vec3 n2 = noiseSlope(q * 2.3 + bend * 2.6 + 11.0, 4096.0);
  float n3 = noise(q * 5.6 + bend * 4.0 - uT * 0.03, 4096.0);
  float n4 = noise(q * 13.0 + n2.x * 2.0, 4096.0);
  float n5 = noise(q * 31.0 - n2.yz, 4096.0);
  float thick = 0.42 * n1.x + 0.27 * n2.x + 0.17 * n3 + 0.09 * n4 + 0.05 * n5;
  // Which way each heap of it's turned, and so whether the light's on it.
  vec2 to = normalize(uHole.xz / (abs(uHole.y) + 0.3) - d.xz / flat1 + 0.0001);
  float lit = clamp(0.5 - 0.55 * dot(n1.yz + 0.9 * n2.yz, to) + 1.1 * (n3 - 0.5) + 0.6 * (n4 - 0.5) + 0.35 * (n5 - 0.5), 0.0, 1.0);
  float near1 = exp(-a * 1.5);
  vec3 storm = mix(vec3(0.045, 0.06, 0.085), vec3(0.33, 0.38, 0.44), lit * (0.25 + 0.95 * near1) * smoothstep(0.2, 0.7, thick + 0.25));
  storm += vec3(0.1, 0.12, 0.14) * near1;
  float ahead = 0.5 + 0.5 * dot(normalize(d.xz + 0.0001), uFwd);
  float rim1 = exp(-abs(d.y - 0.12) * 3.2);
  vec3 gold = mix(vec3(0.2, 0.115, 0.045), vec3(0.8, 0.55, 0.23), clamp(0.04 + 0.6 * lit * smoothstep(0.15, 0.75, thick + 0.2) + 0.34 * rim1 * ahead, 0.0, 1.0));
  gold = mix(gold, vec3(0.27, 0.24, 0.23) * (0.5 + 0.9 * lit), (1.0 - over) * smoothstep(0.02, 0.5, -d.y) * 0.85);
  vec3 c = mix(storm, gold, uGold);
  // The hole: ragged, white behind, and silver along every edge that's near it.
  if (uOpen > 0.001) {
    float rim = uOpen * (0.45 + 1.0 * n1.x + 0.5 * (n2.x - 0.5) + 0.26 * (n3 - 0.5)) - a;
    vec3 white = mix(vec3(0.8, 0.87, 0.95), vec3(1.0, 0.86, 0.6), uGold) * (0.72 + 0.28 * smoothstep(0.0, 0.16, rim) + 0.12 * (n3 - 0.5));
    c += mix(vec3(0.55, 0.62, 0.7), vec3(0.7, 0.52, 0.25), uGold) * exp(-max(0.0, -rim) * 8.5) * (0.3 + 0.9 * lit) * min(1.0, uOpen * 5.0);
    // (It's behind all this: there's cloud going by in front of it, thin enough to be lit through, and more toward the edge.)
    vec2 w = q * 1.7 + vec2(uT * 0.055, -uT * 0.02);
    float wisp = 0.55 * noise(w + bend, 4096.0) + 0.3 * noise(w * 2.6 + n2.yz, 4096.0) + 0.15 * noise(w * 7.0 + n1.yz, 4096.0);
    float veil = smoothstep(0.4, 0.68, wisp + 0.16 * (1.0 - smoothstep(0.0, 0.2, rim)));
    vec3 through1 = mix(vec3(0.36, 0.42, 0.5), vec3(0.66, 0.45, 0.2), uGold) * (0.7 + 0.6 * lit);
    white = mix(white, through1, 0.82 * veil);
    c = mix(c, white, smoothstep(-0.05, 0.06, rim + 0.05 * (n4 - 0.5)));
    // (And its light, let down out of it in shafts.)
    vec3 side = normalize(cross(uHole, vec3(0.0, 1.0, 0.0001)));
    vec2 p = vec2(dot(d, side), dot(d, cross(side, uHole)));
    float down = max(0.0, -p.y);
    float fan = p.x / (0.35 * uOpen + 0.55 * down + 0.02);
    float shafts = smoothstep(1.25, 0.2, abs(fan)) * (0.25 + 0.75 * noise(vec2(fan * 5.0 + 60.0, uT * 0.12), 4096.0)) * smoothstep(0.0, 0.18, down) * exp(-down * 1.5) * step(0.0, dot(d, uHole));
    c += mix(vec3(0.42, 0.48, 0.55), vec3(0.65, 0.48, 0.22), uGold) * shafts * min(1.0, uOpen * 4.0) * 0.8;
  }
  // The haze at the edge of the world.
  c = mix(c, mix(vec3(0.17, 0.2, 0.245), vec3(0.86, 0.65, 0.35), uGold), exp(-abs(d.y) * mix(9.0, 5.5, uHigh)) * mix(0.85, 0.46, uGold));
  // Day come back: the cloud goes from round the hole outward, thin places first.
  float left = 1.0;
  if (uDay > 0.0) left = 1.0 - smoothstep(0.0, 0.55, uDay * 4.2 - a - 1.1 * (thick - 0.45) * 2.0);
  gl_FragColor = vec4(min(c, vec3(1.0)) * uA * left, uA * left);
}`,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), mat);
  ball.frustumCulled = false;
  ball.renderOrder = -9;
  // (From up there, the cloud under them's between them and the town: the same picture, on a floor.)
  const under = mat.clone();
  under.uniforms = own;
  under.side = THREE.DoubleSide;
  under.depthWrite = true; // (or the sea, which is drawn later, comes through it)
  under.vertexShader = `
varying vec3 vD;
void main() { vec4 w = modelMatrix * vec4(position, 1.0); vD = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; if (gl_Position.w > 0.0) ${NEVER_PAST} }`;
  // (Small pieces of it near, and larger far off.)
  const flat = new THREE.RingGeometry(0.001, 1, 36, 14).rotateX(-Math.PI / 2);
  const fp = flat.getAttribute('position');
  for (let i = 0; i < fp.count; i++) {
    const k = 600 * Math.hypot(fp.getX(i), fp.getZ(i)) ** 1.6;
    fp.setXYZ(i, fp.getX(i) * k, 0, fp.getZ(i) * k);
  }
  const floor = new THREE.Mesh(flat, under);
  floor.frustumCulled = false;
  floor.renderOrder = -8;
  const g = new THREE.Group();
  g.add(ball, floor);
  return {
    obj: g,
    pose(pr, t, camera) {
      ball.visible = pr.a > 0.01;
      floor.visible = ball.visible && pr.m > 0.5;
      floor.position.set(camera.position.x, pr.y, camera.position.z);
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      // (Which way it is, and not where: the cloud's no nearer for going toward it.)
      own.uHole.value.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).normalize();
      own.uOpen.value = pr.h;
      own.uGold.value = pr.k;
      own.uHigh.value = pr.m;
      own.uDay.value = pr.ny;
      own.uFwd.value.set(pr.nx, pr.nz).normalize();
    },
  };
}

// ------------------------------------------------------------------------------------------------------------- a ring of light

/** The skins of one ring, one over another: `position` is (how far round, how far out, which skin). They're dished, so it has a
    depth to it seen from the side, and the threads in one cross those in the next. */
function ringShape(round: number, out: number, skins = 3) {
  const at: number[] = [];
  const index: number[] = [];
  for (let s = 0; s < skins; s++) {
    const base = at.length / 3;
    for (let i = 0; i <= out; i++) for (let j = 0; j <= round; j++) at.push(j / round, i / out, s);
    for (let i = 0; i < out; i++)
      for (let j = 0; j < round; j++) {
        const p = base + i * (round + 1) + j;
        index.push(p, p + 1, p + round + 1, p + 1, p + round + 2, p + round + 1);
      }
  }
  return { at: new THREE.Float32BufferAttribute(at, 3), index };
}
/** Where a point of it is (about its middle, its face down along -y), `open` of the way open: a slit first, like an eye. */
const RING_AT = `
varying vec3 vP;
varying float vOwn, vOpen;
vec3 ringAt(vec3 p, float open, float own) {
  float a = p.x * 6.2831853, r = mix(0.05, 1.32, p.y);
  vP = vec3(a, r, p.z);
  vOwn = own;
  vOpen = open;
  float dish = 0.2 * exp(-pow((r - 0.86) / 0.24, 2.0)) - 0.34 * exp(-r * r * 9.0) + 0.05 * sin(a * 2.0 + own * 6.0 + p.z * 2.0) * r;
  float wide = smoothstep(0.0, 0.7, open);
  return vec3(cos(a) * r * wide, (dish + (p.z - 1.0) * 0.1 * (0.4 + r)) * wide, sin(a) * r * smoothstep(0.15, 1.0, open));
}`;
const RING_LIGHT = `
varying vec3 vP;
varying float vOwn, vOpen;
uniform float uT;
// Threads of it wound round and round, none of them quite a circle, each thick on one side and gone on the other.
vec4 ringLight(float px) {
  float a = vP.x, r = vP.y, s = vP.z, ph = vOwn * 6.28 + s * 2.1;
  float turn = uT * (0.8 - 0.2 * s) + ph;
  float line = 0.0, glow = 0.0;
  for (int j = 0; j < 5; j++) {
    float n = float(j);
    float way = a - turn * (1.0 + 0.16 * (4.0 - n));
    float at = 0.26 + 0.17 * n + 0.028 * s + 0.06 * sin(way + n * 1.9 + ph) + 0.022 * sin(a * 3.0 - turn * 0.6 + n);
    float w = 0.011 + 0.016 * (0.5 + 0.5 * sin(way * 2.0 + n * 2.3)) + px;
    float on = 0.18 + 0.82 * pow(0.5 + 0.5 * sin(way + n * 2.6 + s), 1.6);
    float e = (r - at) / w;
    line += exp(-e * e) * on * (0.011 / (0.011 + px * 0.55)) * (n > 2.5 ? 1.25 : 0.8);
    glow += exp(-abs(r - at) * 11.0) * on;
  }
  // The rim, where it's brightest; and what's stretched across the middle of it.
  float rim = exp(-pow((r - 0.97) / (0.035 + px), 2.0)) * (0.55 + 0.45 * sin(a * 2.0 - turn * 1.4));
  float film = (1.0 - smoothstep(0.7, 1.05, r)) * 0.07;
  float out1 = 1.0 - smoothstep(1.02, 1.32, r);
  float fresh = 1.0 + 1.6 * (1.0 - smoothstep(0.2, 1.0, vOpen));
  float hot = clamp((line * 0.75 + rim * 0.9) * fresh, 0.0, 1.6);
  vec3 c = mix(vec3(0.78, 0.42, 0.08), vec3(1.0, 0.82, 0.42), clamp(hot * 1.7, 0.0, 1.0));
  c = mix(c, vec3(1.0, 0.95, 0.78), smoothstep(0.45, 1.05, hot));
  float al = clamp(hot * 0.95 + (glow * 0.055 + film) * fresh, 0.0, 1.0) * out1;
  return vec4(c, al);
}`;

function songring(): Look {
  const shape = ringShape(128, 14);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', shape.at);
  geo.setIndex(shape.index);
  const own = { uT: { value: 0 }, uA: { value: 1 }, uOpen: { value: 0 }, uHush: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
uniform float uOpen;
${RING_AT}
void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(ringAt(position, uOpen, 0.37), 1.0); }`,
    fragmentShader: `
uniform float uA;
${RING_LIGHT}
void main() {
  vec4 c = ringLight(0.002);
  c.a *= uA;
  // (More light than paint: what's behind it shows through.)
  gl_FragColor = vec4(c.rgb * c.a, c.a * 0.85);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  const UP1 = new THREE.Vector3(0, 1, 0);
  const n = new THREE.Vector3();
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01 && pr.h > 0.005;
      own.uT.value = (t * 1.6) % 1000;
      own.uA.value = pr.a;
      own.uOpen.value = pr.h;
      mesh.position.set(pr.x, pr.y, pr.z);
      mesh.quaternion.setFromUnitVectors(UP1, n.set(pr.nx, pr.ny, pr.nz).normalize());
      mesh.scale.setScalar(pr.r);
    },
  };
}

// --------------------------------------------------------------------------------------------------------- a sword of glass

/** How much of its length is blade, and where the hand would go. */
const BLADE = 0.715;
const WIDE = 0.05;
/** One sword, its point at nought and its pommel at 1 along +y, its flat to +z: a blade ground to a ridge either side of a broad
    fuller, a guard like the arms of a lyre, a bound grip, and a bell for a pommel. `aIs` is (how far across the blade, how far up
    it, what it is: 0 the blade, 1 the fittings, 2 the grip). `fine`: 2, for the one that's
    seen close to; 1, for those that stand about; 0, for the ones that are only ever a long way off. */
function swordShape(how: 0 | 1 | 2) {
  const fine = how === 2;
  const at: number[] = [];
  const nor: number[] = [];
  const is: number[] = [];
  const [a, b, c, n] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  type P = [number, number, number, number]; // (x, y, z, across)
  const tri = (p: P, q: P, r: P, what: number) => {
    n.crossVectors(b.set(q[0], q[1], q[2]).sub(a.set(p[0], p[1], p[2])), c.set(r[0], r[1], r[2]).sub(a)).normalize();
    for (const v of [p, q, r]) {
      at.push(v[0], v[1], v[2]);
      nor.push(n.x, n.y, n.z);
      is.push(v[3], v[1], what);
    }
  };
  const quad = (p: P, q: P, r: P, s: P, what: number) => {
    tri(p, q, r, what);
    tri(p, r, s, what);
  };
  // The blade: narrow at the waist, a little broader a third of the way from its point, and flared where it meets the guard.
  const ys = fine ? [0, 0.012, 0.03, 0.055, 0.085, 0.12, 0.17, 0.24, 0.33, 0.43, 0.53, 0.61, 0.67, 0.7, BLADE] : how ? [0, 0.035, 0.08, 0.14, 0.24, 0.5, 0.66, BLADE] : [0, 0.06, 0.17, 0.5, BLADE];
  const half = (y: number) => WIDE * Math.min(1, (y / 0.17) ** 0.8) * (1 - 0.2 * Math.sin(Math.PI * Math.min(1, Math.max(0, (y - 0.16) / 0.52)))) * (y > 0.67 ? 1 + 0.35 * ((y - 0.67) / 0.045) ** 1.5 : 1);
  const across = (y: number): P[] => {
    const w = half(y);
    const t = 0.0125 * Math.min(1, (y / 0.1) ** 0.7);
    // (Edge, ridge, the floor of the fuller, ridge, edge; and round the back.)
    return [[w, y, 0, 1], [w * 0.46, y, t, 0.46], [w * 0.2, y, t * 0.5, 0.2], [-w * 0.2, y, t * 0.5, -0.2], [-w * 0.46, y, t, -0.46], [-w, y, 0, -1], [-w * 0.46, y, -t, -0.46], [-w * 0.2, y, -t * 0.5, -0.2], [w * 0.2, y, -t * 0.5, 0.2], [w * 0.46, y, -t, 0.46]];
  };
  for (let i = 0; i + 1 < ys.length; i++) {
    const [lo, hi] = [across(ys[i]), across(ys[i + 1])];
    for (let j = 0; j < 10; j++) quad(lo[(j + 1) % 10], lo[j], hi[j], hi[(j + 1) % 10], 0);
  }
  const lay = (g: THREE.BufferGeometry, what: number) => {
    const flat = g.index ? g.toNonIndexed() : g;
    const [p, m] = [flat.getAttribute('position'), flat.getAttribute('normal')];
    for (let i = 0; i < p.count; i++) {
      at.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(m.getX(i), m.getY(i), m.getZ(i));
      is.push(0, p.getY(i), what);
    }
    g.dispose();
  };
  // The guard: out, down toward the point, and curled back at the ends.
  const [long, about] = fine ? [28, 8] : how ? [9, 4] : [5, 3];
  for (const s of [1, -1]) {
    const v = (x: number, y: number, z = 0) => new THREE.Vector3(s * x, y, z);
    const arm = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(0, BLADE + 0.014), v(0.05, BLADE + 0.02), v(0.105, BLADE + 0.004), v(0.13, BLADE - 0.04), v(0.115, BLADE - 0.082), v(0.09, BLADE - 0.086), v(0.086, BLADE - 0.066)]), long, 0.0105, about, false);
    // (Thick at the middle, and fine where it ends.)
    const p = arm.getAttribute('position');
    const uv = arm.getAttribute('uv');
    const mid = arm.parameters.path;
    for (let i = 0; i < p.count; i++) {
      const o = mid.getPointAt(uv.getX(i));
      const k = 1.35 - 0.95 * uv.getX(i);
      p.setXYZ(i, o.x + (p.getX(i) - o.x) * k, o.y + (p.getY(i) - o.y) * k, o.z + (p.getZ(i) - o.z) * k * 1.25);
    }
    lay(arm, 1);
  }
  const lathe = (rs: [number, number][], what: number, n1 = fine ? 20 : how ? 6 : 4) => lay(new THREE.LatheGeometry(rs.map(([r, y]) => new THREE.Vector2(r, y)), n1), what);
  lathe([[0, BLADE - 0.012], [0.026, BLADE - 0.004], [0.031, BLADE + 0.014], [0.026, BLADE + 0.034], [0.014, BLADE + 0.042]], 1);
  lathe(fine ? [[0.0135, BLADE + 0.04], [0.0165, BLADE + 0.09], [0.015, BLADE + 0.15], [0.0125, 0.91]] : [[0.014, BLADE + 0.04], [0.0165, BLADE + 0.1], [0.0125, 0.91]], 2);
  // (The bell: shoulders, waist, and a lip.)
  lathe(fine ? [[0.0125, 0.905], [0.019, 0.912], [0.0165, 0.925], [0.02, 0.945], [0.026, 0.965], [0.0375, 0.985], [0.04, 0.993], [0.034, 0.996], [0.02, 0.985], [0, 0.98]] : [[0.0125, 0.905], [0.018, 0.93], [0.025, 0.962], [0.04, 0.99], [0, 0.985]], 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aIs', new THREE.Float32BufferAttribute(is, 3));
  return g;
}
const plain: THREE.BufferGeometry[] = [];
/** The plain ones, for the hundreds. */
const manySwords = (how: 0 | 1) => {
  const one = (plain[how] ??= swordShape(how));
  const g = new THREE.InstancedBufferGeometry();
  for (const k of ['position', 'normal', 'aIs']) g.setAttribute(k, one.getAttribute(k));
  return g;
};

/** Glass with the light in it: clear in the middle of a face, bright along every edge and wherever it turns away, the sky's colour
    below and gold run down into it from the hilt. `lamp`: how much of its own light it has. */
const GLASS = `
varying vec3 vN, vV, vIs;
varying float vOf;
vec4 glass(float lamp, float gild, float t) {
  vec3 N = normalize(vN), V = normalize(vV);
  if (dot(N, V) < 0.0) N = -N;
  float f = dot(N, V);
  float turned = pow(1.0 - f, 2.2);
  vec3 R = reflect(-V, N);
  float sky = smoothstep(-0.35, 0.9, R.y);
  float across = abs(vIs.x), up1 = vIs.y;
  vec3 warm = vec3(1.0, 0.78, 0.38), pale = vec3(1.0, 0.98, 0.93);
  if (vIs.z > 0.5) {
    // The fittings: gold, still half light. (And the grip bound in wire.)
    float wire = vIs.z > 1.5 ? 0.55 + 0.45 * sin(up1 * 420.0) : 1.0;
    vec3 g = mix(vec3(0.42, 0.2, 0.04), vec3(1.0, 0.85, 0.5), clamp(sky * 0.8 + 0.3 * f, 0.0, 1.0)) * (0.72 + 0.28 * wire);
    g += pale * (pow(max(0.0, R.y), 10.0) * 0.55 + turned * 0.4) + warm * lamp * 0.3;
    return vec4(min(g, vec3(1.0)), 0.96);
  }
  // (What's behind a face, thrown about inside it.)
  float in1 = noise(vec2(vIs.x * 3.0 + R.x * 2.2 + vOf * 30.0 + 40.0, up1 * 15.0 + R.z * 1.7 + 60.0), 4096.0);
  float in2 = noise(vec2(vIs.x * 7.0 - R.z * 2.0 + 90.0, up1 * 44.0 + R.x * 3.0 + vOf * 9.0 + 20.0), 4096.0);
  float caught = smoothstep(0.55, 0.85, in1 * 0.65 + in2 * 0.35);
  float edge = smoothstep(0.86, 0.985, across);
  float ridge = 1.0 - smoothstep(0.0, 0.07, abs(across - 0.46));
  // (Every face of it's turned to something different: that's what makes it glass and not a light.)
  float side = 0.5 + 0.5 * dot(N, normalize(vec3(0.55, 0.25, 0.8)));
  vec3 c = mix(vec3(0.13, 0.19, 0.3), vec3(0.74, 0.85, 0.96), clamp(0.02 + 0.62 * sky * side + 0.5 * caught * side, 0.0, 1.0));
  float hilt = smoothstep(0.25, 0.75, up1);
  c = mix(c, warm * (0.55 + 0.45 * side), (0.12 + 0.4 * gild) * (0.25 + 0.75 * hilt));
  float line = clamp(edge * 0.95 + ridge * 0.5 + turned * 0.35, 0.0, 1.0);
  c = mix(c, pale, line) + mix(pale, warm, 0.65) * lamp * (0.1 + 0.32 * (1.0 - across) * (0.5 + 0.8 * caught));
  float al = 0.5 + 0.16 * sky + 0.4 * line + 0.3 * caught + 0.3 * lamp;
  return vec4(min(c, vec3(1.0)), clamp(al, 0.0, 1.0));
}`;
/** Gone to gold dust, from its edges in and from the pommel down: `k` of it (0..1). */
const TO_DUST = `
vec4 toDust(vec4 c, float k, float grain) {
  if (k <= 0.0) return c;
  float left = 1.25 - k * 1.7 + 0.42 * grain - 0.35 * vIs.y;
  if (left < 0.0) discard;
  float burn = 1.0 - smoothstep(0.0, 0.28, left);
  return vec4(mix(c.rgb, vec3(1.0, 0.72, 0.24) + 0.3 * burn, burn), max(c.a, burn));
}`;

/** One of them, as big as you like. (`h`: how much of it's come through; `k`: dust; `m`: its own light.) */
function glassblade(): Look {
  const geo = swordShape(2);
  const own = { uT: { value: 0 }, uA: { value: 1 }, uOut: { value: 1 }, uGone: { value: 0 }, uLamp: { value: 0 }, uFloor: { value: -1e6 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    depthWrite: true,
    side: THREE.FrontSide,
    uniforms: own,
    vertexShader: `
attribute vec3 aIs;
varying vec3 vN, vV, vIs, vAt;
varying float vOf;
void main() {
  vIs = aIs;
  vOf = 0.4;
  vAt = position;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
  ${NEVER_PAST}
}`,
    fragmentShader: `
varying vec3 vAt;
uniform float uT, uA, uOut, uGone, uLamp;
${NOISE}
${GLASS}
${TO_DUST}
void main() {
  if (vIs.y > uOut) discard;
  vec4 c = glass(uLamp, 0.35, uT);
  if (vIs.z < 0.5) {
    // Five lines ruled the length of the blade, and a tune on them, with a light going along it.
    float x = vAt.x / ${f1(WIDE)};
    float on = smoothstep(0.1, 0.17, vIs.y) * (1.0 - smoothstep(0.64, 0.69, vIs.y));
    float row = x / 0.075;
    float px = fwidth(row) + 0.001;
    float near1 = abs(fract(row + 0.5) - 0.5);
    float line = (1.0 - smoothstep(0.045, 0.045 + px, near1)) * step(abs(row), 2.2) * min(1.0, 0.35 / px);
    vec2 cell = vec2(vIs.y * 34.0, 0.0);
    float i = floor(cell.x), h = hash(vec2(i, 5.0));
    float sits = floor(h * 9.0) * 0.5 - 2.0;
    vec2 to = vec2((fract(cell.x) - 0.5) / 34.0 / ${f1(WIDE)} , x - sits * 0.075);
    float note = (1.0 - smoothstep(0.032, 0.045, length(to * vec2(0.8, 1.0)))) * step(0.24, h);
    float stem = (1.0 - smoothstep(0.005, 0.012, abs(to.x - 0.034))) * step(0.0, to.y * (sits > 0.0 ? -1.0 : 1.0)) * step(abs(to.y), 0.21) * step(0.24, h);
    float song = 0.5 + 0.9 * pow(0.5 + 0.5 * sin(vIs.y * 13.0 - uT * 4.0), 5.0);
    float mark = clamp(line * 0.5 + note + stem * 0.8, 0.0, 1.0) * on;
    c.rgb = mix(c.rgb, vec3(1.0, 0.66, 0.2) * (0.75 + 0.55 * song), mark * 0.85);
    c.a = max(c.a, mark * 0.95);
  }
  // (Still hot where it's coming out of the ring.)
  float lip = uOut < 0.999 ? exp(-(uOut - vIs.y) * 34.0) : 0.0;
  c.rgb += vec3(1.0, 0.7, 0.28) * lip * 0.9;
  c.a = max(c.a, lip * 0.9);
  c = toDust(c, uGone, 0.6 * noise(vAt.xy * vec2(70.0, 46.0) + 30.0, 4096.0) + 0.4 * noise(vAt.xy * 190.0 + 70.0, 4096.0));
  gl_FragColor = vec4(min(c.rgb, vec3(1.0)) * c.a * uA, c.a * uA);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  const [ax, ay, az] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const turn = new THREE.Matrix4();
  return {
    obj: mesh,
    pose(pr, t) {
      mesh.visible = pr.a > 0.01 && pr.h > 0.002;
      if (!mesh.visible) return;
      ay.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      const long = Math.max(0.01, ay.length());
      ay.divideScalar(long);
      ax.crossVectors(ay, az.set(pr.nx, pr.ny, pr.nz)).normalize();
      az.crossVectors(ax, ay);
      mesh.position.set(pr.x, pr.y, pr.z);
      mesh.quaternion.setFromRotationMatrix(turn.makeBasis(ax, ay, az));
      mesh.scale.set(long * pr.r, long, long * pr.r);
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      own.uOut.value = pr.h;
      own.uGone.value = pr.k;
      own.uLamp.value = pr.m;
    },
  };
}

// ------------------------------------------------------------------------------------------------- all of the rings, and theirs

/** How long a sword is to the ring it's out of. */
const TO_RING = 1.75;

function choir(): Look {
  const n = RINGS.length;
  const at = new Float32Array(n * 4);
  const how = new Float32Array(n * 2);
  RINGS.forEach((o, i) => {
    at.set([o.x, o.y, o.z, o.r], i * 4);
    how.set([o.at, lot(i, 9)], i * 2);
  });
  const aAt = new THREE.InstancedBufferAttribute(at, 4);
  const aHow = new THREE.InstancedBufferAttribute(how, 2);
  const own = { uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector2(0, 1) }, uOpen: { value: 0 }, uOut: { value: 0 }, uGo: { value: 0 }, uPx: { value: 0.002 }, uGold: { value: 1 } };
  const PLACED = `
attribute vec4 aAt;
attribute vec2 aHow;
uniform vec3 uC;
uniform vec2 uFwd;
uniform float uT, uOpen, uOut, uGo, uPx;
varying float vFar;
vec3 out1(vec3 p) { return vec3(uFwd.y * p.x + uFwd.x * p.z, p.y, -uFwd.x * p.x + uFwd.y * p.z); }`;
  // (Far off, they're in the haze, and it's the sky's colour.)
  const HAZE = `
varying float vFar;
uniform float uGold;
vec4 hazed(vec4 c) { float k = 1.0 - exp(-max(0.0, vFar - 26.0) / 105.0); return vec4(mix(c.rgb, mix(vec3(0.42, 0.36, 0.3), vec3(0.9, 0.68, 0.38), uGold), k * 0.6), c.a * (1.0 - 0.3 * k)); }`;
  const shape = ringShape(20, 3, 2);
  const rings = new THREE.InstancedBufferGeometry();
  rings.setAttribute('position', shape.at);
  rings.setIndex(shape.index);
  rings.setAttribute('aAt', aAt);
  rings.setAttribute('aHow', aHow);
  rings.instanceCount = n;
  const ringMat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
${PLACED}
${RING_AT}
varying float vPx;
void main() {
  float open = clamp((uOpen * 1.16 - aHow.x) / 0.16, 0.0, 1.0);
  // (Let go of, it goes back in on itself.)
  float shut = clamp(uGo * 1.5 - 0.35 - 0.5 * aHow.y, 0.0, 1.0);
  vec3 p = ringAt(position, open * (1.0 - shut), aHow.y);
  float a = aHow.y * 40.0;
  p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
  // (None of them lies quite flat; and they're never quite still.)
  p.y += p.x * 0.16 * sin(a * 3.0) + p.z * 0.16 * cos(a * 5.0);
  vec3 w = uC + out1(aAt.xyz + p * aAt.w + vec3(0.0, 0.25 * sin(uT * 0.7 + a), 0.0));
  if (open <= 0.0 || shut >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vFar = length(w - cameraPosition);
  vPx = uPx * vFar / aAt.w * 0.8;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  ${NEVER_PAST}
}`,
    fragmentShader: `
uniform float uA;
varying float vPx;
${HAZE}
${RING_LIGHT}
void main() {
  vec4 c = hazed(ringLight(vPx));
  c.a *= uA;
  if (c.a < 0.004) discard;
  gl_FragColor = vec4(c.rgb * c.a, c.a * 0.92);
}`,
  });
  const ringMesh = new THREE.Mesh(rings, ringMat);
  ringMesh.frustumCulled = false;
  ringMesh.renderOrder = 1;
  const swords = manySwords(0);
  swords.setAttribute('aAt', aAt);
  swords.setAttribute('aHow', aHow);
  swords.instanceCount = n;
  const swordMat = new THREE.ShaderMaterial({
    ...LAID,
    depthWrite: true,
    side: THREE.FrontSide,
    uniforms: own,
    vertexShader: `
${PLACED}
attribute vec3 aIs;
varying vec3 vN, vV, vIs;
varying float vOf, vRing, vGo;
void main() {
  float when = 0.55 * aHow.y;
  float out2 = clamp((uOut * 1.55 - when) / 1.0, 0.0, 1.0);
  out2 = 1.0 - (1.0 - out2) * (1.0 - out2);
  if (out2 <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float L = aAt.w * ${f1(TO_RING)};
  float go = max(0.0, uGo - 0.22 * aHow.y);
  float fell = 150.0 * go * go;
  vGo = min(1.0, go * 4.0);
  vec3 p = position;
  // (Never finer than can be seen.)
  vec3 mid = uC + out1(aAt.xyz);
  vFar = length(mid - cameraPosition);
  float fat = max(1.0, uPx * vFar * 1.5 / (L * ${f1(WIDE)}));
  p.xz *= fat;
  float a = aHow.y * 31.0;
  mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a));
  p.xz = r * p.xz;
  vec3 nn = normal;
  nn.xz = r * nn.xz;
  // (Going fast, it's drawn out behind.)
  p.y += 1.6 * vGo * max(0.0, p.y - 0.7) * min(3.0, go * 9.0);
  vRing = (p.y - out2) * L;
  vec3 w = uC + out1(aAt.xyz + vec3(p.x * L, p.y * L - out2 * L * 1.04 - fell + 0.25 * sin(uT * 0.7 + aHow.y * 40.0), p.z * L));
  vN = out1(nn);
  vV = cameraPosition - w;
  vIs = aIs;
  vOf = aHow.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  ${NEVER_PAST}
}`,
    fragmentShader: `
uniform float uA, uT;
varying float vRing, vGo;
${NOISE}
${HAZE}
${GLASS}
void main() {
  if (vRing > 0.0 && vGo <= 0.0) discard;
  vec4 c = glass(0.5 + 0.5 * vGo, 0.2 + 0.5 * vGo, uT);
  c.rgb += vec3(1.0, 0.75, 0.35) * exp(vRing * 1.6) * (1.0 - vGo);
  c = hazed(vec4(min(c.rgb, vec3(1.0)), c.a));
  gl_FragColor = vec4(c.rgb * c.a * uA, c.a * uA);
}`,
  });
  const swordMesh = new THREE.Mesh(swords, swordMat);
  swordMesh.frustumCulled = false;
  swordMesh.renderOrder = 2;
  const g = new THREE.Group();
  g.add(ringMesh, swordMesh);
  return {
    obj: g,
    pose(pr, t, camera) {
      ringMesh.visible = pr.a > 0.01 && pr.h > 0.001 && pr.m < 1.1;
      swordMesh.visible = pr.a > 0.01 && pr.k > 0.001 && pr.m < 1.6;
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      own.uC.value.set(pr.x, pr.y, pr.z);
      own.uFwd.value.set(pr.nx, pr.nz).normalize();
      own.uOpen.value = pr.h;
      own.uOut.value = pr.k;
      own.uGo.value = pr.m;
      own.uGold.value = pr.ny;
      own.uPx.value = pixel(camera);
    },
  };
}
/** How wide a point on the screen is, a metre off. (By 400 of them down it: a phone has more, but the eye hasn't.) */
const pixel = (camera: THREE.Camera) => Math.tan((((camera as THREE.PerspectiveCamera).fov ?? 60) * Math.PI) / 360) / 260;

// ------------------------------------------------------------------------------------------------------- down, and in the ground

/** How fast they come, and from how long before they land they're seen. */
const FAST = 78;
function bladerain(): Look {
  const n = FALLEN.length;
  const place = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const how = new Float32Array(n * 4);
  FALLEN.forEach((f, i) => how.set([f.at, f.tall, f.tip, f.ring + 0.98 * lot(i, 41)], i * 4));
  const aHow = new THREE.InstancedBufferAttribute(how, 4);
  const own = { uT: { value: 0 }, uA: { value: 1 }, uH: { value: 0 }, uWay: { value: new THREE.Vector3(0, 1, 0) }, uUp: { value: new Array(7).fill(0) as number[] }, uLamp: { value: 0 }, uPx: { value: 0.002 }, uFwd: { value: new THREE.Vector2(0, 1) } };
  const swords = manySwords(1);
  swords.setAttribute('aPlace', place);
  swords.setAttribute('aHow', aHow);
  swords.instanceCount = n;
  const GONE = 'float gone = clamp(uUp[int(aHow.w)] * 1.35 - 0.35 * fract(aHow.w), 0.0, 1.0);';
  const swordMat = new THREE.ShaderMaterial({
    ...LAID,
    depthWrite: true,
    side: THREE.FrontSide,
    uniforms: own,
    vertexShader: `
attribute vec4 aPlace, aHow;
attribute vec3 aIs;
uniform float uH, uPx, uUp[7];
uniform vec3 uWay;
varying vec3 vN, vV, vIs, vAt;
varying float vOf, vGone, vNew;
void main() {
  float since = uH - aHow.x;
  ${GONE}
  if (since < -0.7 || gone >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float L = aHow.y, own = fract(aHow.w);
  vec3 p = position, nn = normal;
  // (It stands there shaking, a moment.)
  float hum = since > 0.0 ? 0.13 * exp(-since * 6.0) * sin(since * 52.0) : 0.0;
  float tip = (since > 0.0 ? aHow.z : 0.0) + hum * p.y;
  p.yz = vec2(p.y * cos(tip) - p.z * sin(tip), p.y * sin(tip) + p.z * cos(tip));
  nn.yz = vec2(nn.y * cos(tip) - nn.z * sin(tip), nn.y * sin(tip) + nn.z * cos(tip));
  float a = aPlace.w;
  mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a));
  p.xz = r * p.xz;
  nn.xz = r * nn.xz;
  // A quarter of it's in the ground.
  vec3 w = aPlace.xyz + p * L + vec3(0.0, -0.2 * L, 0.0) + uWay * max(0.0, -since) * ${f1(FAST)};
  vN = nn;
  vV = cameraPosition - w;
  vIs = aIs;
  vAt = position;
  vOf = own;
  vGone = gone;
  vNew = since < 0.0 ? 1.0 : exp(-since * 2.2);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  ${NEVER_PAST}
}`,
    fragmentShader: `
uniform float uA, uT, uLamp;
varying vec3 vAt;
varying float vGone, vNew;
${NOISE}
${GLASS}
${TO_DUST}
void main() {
  vec4 c = glass(clamp(uLamp + 0.45 * vNew, 0.0, 1.0), 0.45, uT);
  // (Lit where it goes in.)
  c.rgb += vec3(1.0, 0.7, 0.28) * exp(-max(0.0, vAt.y - 0.2) * 14.0) * (0.35 + 0.6 * vNew);
  c = toDust(vec4(min(c.rgb, vec3(1.0)), c.a), vGone, noise(vAt.xy * vec2(60.0, 40.0) + vOf * 90.0, 4096.0));
  gl_FragColor = vec4(c.rgb * c.a * uA, c.a * uA);
}`,
  });
  const swordMesh = new THREE.Mesh(swords, swordMat);
  swordMesh.frustumCulled = false;
  swordMesh.renderOrder = 3;
  // What each leaves on the air behind it, as it comes and for a moment after.
  const strip = new THREE.PlaneGeometry(2, 1, 1, 6).translate(0, 0.5, 0);
  const tails = new THREE.InstancedBufferGeometry();
  tails.setAttribute('position', strip.getAttribute('position'));
  tails.setIndex(strip.index);
  tails.setAttribute('aPlace', place);
  tails.setAttribute('aHow', aHow);
  tails.instanceCount = n;
  const tailMat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
attribute vec4 aPlace, aHow;
uniform float uH, uPx;
uniform vec3 uWay;
varying vec2 vUv;
varying float vLeft;
void main() {
  float since = uH - aHow.x;
  vLeft = since < 0.0 ? 1.0 : 1.0 - since / 0.42;
  if (since < -0.7 || vLeft <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vUv = position.xy;
  float drawn = 21.0 + 8.0 * fract(aHow.w);
  vec3 head = aPlace.xyz + uWay * max(0.0, -since) * ${f1(FAST)} + vec3(0.0, 0.3 * aHow.y, 0.0);
  vec3 w = head + uWay * position.y * drawn;
  vec3 to = cameraPosition - w;
  float wide = max(0.26 * vLeft, uPx * length(to) * 1.4);
  w += normalize(cross(uWay, to)) * position.x * wide;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  ${NEVER_PAST}
}`,
    fragmentShader: `
uniform float uA;
varying vec2 vUv;
varying float vLeft;
void main() {
  float x = abs(vUv.x);
  float k = (1.0 - smoothstep(0.0, 1.0, x)) * pow(1.0 - vUv.y, 1.7) * smoothstep(0.0, 0.03, vUv.y) * vLeft;
  vec3 c = mix(vec3(1.0, 0.66, 0.2), vec3(1.0, 0.97, 0.86), (1.0 - x) * (1.0 - vUv.y));
  gl_FragColor = vec4(c * k * uA, k * 0.6 * uA);
}`,
  });
  const tailMesh = new THREE.Mesh(tails, tailMat);
  tailMesh.frustumCulled = false;
  tailMesh.renderOrder = 4;
  const g = new THREE.Group();
  g.add(swordMesh, tailMesh);
  const was = new THREE.Vector3(NaN, 0, 0);
  return {
    obj: g,
    pose(pr, t, camera) {
      swordMesh.visible = pr.a > 0.01;
      tailMesh.visible = pr.a > 0.01 && pr.k <= 0;
      if (!swordMesh.visible) {
        was.x = NaN;
        return;
      }
      // (Where the ground is under each: once, as they're sent.)
      if (was.x !== pr.x || was.z !== pr.z) {
        was.set(pr.x, 0, pr.z);
        FALLEN.forEach((f, i) => {
          const x = pr.x + f.x;
          const z = pr.z + f.z;
          place.setXYZW(i, x, ground(x, z), z, f.yaw);
        });
        place.needsUpdate = true;
      }
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      own.uH.value = pr.h;
      own.uWay.value.set(pr.nx, pr.ny, pr.nz).normalize();
      // (`k`: seconds since they began to go up again, the outermost first.)
      for (let i = 0; i < 7; i++) own.uUp.value[i] = Math.min(1, Math.max(0, (pr.k - upAt(i)) / 0.5));
      own.uLamp.value = pr.m;
      own.uPx.value = pixel(camera);
    },
  };
}

/** Swords going by all round, along the way from (x,y,z) to (tx,ty,tz): `r` out from that at the widest, none nearer it than `k`. */
const STREAM = 150;
function bladestream(): Look {
  const swords = manySwords(1);
  const how = new Float32Array(STREAM * 4);
  for (let i = 0; i < STREAM; i++) how.set([lot(i, 51) * TAU, Math.sqrt(lot(i, 52)), lot(i, 53), 0.75 + 0.5 * lot(i, 54)], i * 4);
  const aHow = new THREE.InstancedBufferAttribute(how, 4);
  swords.setAttribute('aHow', aHow);
  swords.instanceCount = STREAM;
  const own = { uT: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Vector3() }, uX: { value: new THREE.Vector3() }, uY: { value: new THREE.Vector3() }, uZ: { value: new THREE.Vector3() }, uLong: { value: 1 }, uR: { value: 1 }, uIn: { value: 0 }, uH: { value: 0 }, uPx: { value: 0.002 } };
  const WAY = `
attribute vec4 aHow;
uniform vec3 uC, uX, uY, uZ;
uniform float uLong, uR, uIn, uH, uPx;
// (Closing on the line of it as they go: they're all for the same place.)
vec3 seat(out float on) {
  on = fract(aHow.z + uH * aHow.w);
  float r = mix(uIn, uR, aHow.y) * (1.0 - 0.62 * on);
  return uC + uX * cos(aHow.x) * r + uZ * sin(aHow.x) * r + uY * on * uLong;
}`;
  const swordMat = new THREE.ShaderMaterial({
    ...LAID,
    depthWrite: true,
    side: THREE.FrontSide,
    uniforms: own,
    vertexShader: `
${WAY}
attribute vec3 aIs;
varying vec3 vN, vV, vIs;
varying float vOf, vOn;
void main() {
  vec3 at = seat(vOn);
  float L = 4.6 * aHow.w, a = aHow.x * 5.0;
  vec3 p = position, nn = normal;
  mat2 r = mat2(cos(a), -sin(a), sin(a), cos(a));
  p.xz = r * p.xz * max(1.0, uPx * length(at - cameraPosition) * 1.3 / (L * ${f1(WIDE)}));
  nn.xz = r * nn.xz;
  vec3 w = at + (uX * p.x - uY * p.y + uZ * p.z) * L;
  vN = uX * nn.x - uY * nn.y + uZ * nn.z;
  vV = cameraPosition - w;
  vIs = aIs;
  vOf = aHow.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  ${NEVER_PAST}
}`,
    fragmentShader: `
uniform float uA, uT;
varying float vOn;
${NOISE}
${GLASS}
void main() {
  vec4 c = glass(0.75, 0.7, uT);
  float k = uA * smoothstep(0.0, 0.06, vOn) * (1.0 - smoothstep(0.9, 1.0, vOn));
  if (k < 0.02) discard;
  gl_FragColor = vec4(c.rgb * c.a * k, c.a * k);
}`,
  });
  // (Turned over, end for end, they'd show their insides: the other side of each.)
  swordMat.side = THREE.BackSide;
  const swordMesh = new THREE.Mesh(swords, swordMat);
  swordMesh.frustumCulled = false;
  swordMesh.renderOrder = 3;
  const strip = new THREE.PlaneGeometry(2, 1, 1, 8).translate(0, 0.5, 0);
  const tails = new THREE.InstancedBufferGeometry();
  tails.setAttribute('position', strip.getAttribute('position'));
  tails.setIndex(strip.index);
  tails.setAttribute('aHow', aHow);
  tails.instanceCount = STREAM;
  const tailMat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
${WAY}
varying vec2 vUv;
varying float vOn;
void main() {
  vec3 at = seat(vOn) - uY * 2.0;
  vUv = position.xy;
  vec3 w = at - uY * position.y * 24.0 * aHow.w;
  vec3 to = cameraPosition - w;
  w += normalize(cross(uY, to)) * position.x * max(0.2, uPx * length(to) * 1.5);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
  ${NEVER_PAST}
}`,
    fragmentShader: `
uniform float uA;
varying vec2 vUv;
varying float vOn;
void main() {
  float x = abs(vUv.x);
  float k = (1.0 - smoothstep(0.0, 1.0, x)) * pow(1.0 - vUv.y, 1.5) * smoothstep(0.0, 0.05, vUv.y) * smoothstep(0.0, 0.06, vOn) * (1.0 - smoothstep(0.9, 1.0, vOn)) * uA * 0.8;
  vec3 c = mix(vec3(1.0, 0.64, 0.19), vec3(1.0, 0.96, 0.84), (1.0 - x) * (1.0 - vUv.y));
  gl_FragColor = vec4(c * k, k * 0.35);
}`,
  });
  const tailMesh = new THREE.Mesh(tails, tailMat);
  tailMesh.frustumCulled = false;
  tailMesh.renderOrder = 4;
  const g = new THREE.Group();
  g.add(swordMesh, tailMesh);
  const aside1 = new THREE.Vector3();
  return {
    obj: g,
    pose(pr, t, camera) {
      swordMesh.visible = tailMesh.visible = pr.a > 0.01;
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      own.uC.value.set(pr.x, pr.y, pr.z);
      const y = own.uY.value.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      own.uLong.value = Math.max(0.01, y.length());
      y.normalize();
      own.uX.value.crossVectors(y, aside1.set(pr.nx, 0, pr.nz)).normalize();
      own.uZ.value.crossVectors(own.uX.value, y);
      own.uR.value = pr.r;
      own.uIn.value = pr.k;
      own.uH.value = pr.h;
      own.uPx.value = pixel(camera);
    },
  };
}

// ------------------------------------------------------------------------------------------------------------------ gold dust

/** `m` 0: up out of every sword round (x,y,z), and together along the last of them, from (tx,ty,tz) toward (nx,ny,nz), `r` long:
    `h` seconds since it began. `m` 1: off that one, from its point at (x,y,z) to its pommel at (tx,ty,tz), and away on a wind
    blowing (nx,ny,nz), `r` across it. */
const MOTES = 2600;
function golddust(): Look {
  const geo = new THREE.InstancedBufferGeometry();
  const card = new THREE.PlaneGeometry(2, 2);
  geo.setAttribute('position', card.getAttribute('position'));
  geo.setIndex(card.index);
  const place = new THREE.InstancedBufferAttribute(new Float32Array(MOTES * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const how = new Float32Array(MOTES * 4);
  for (let i = 0; i < MOTES; i++) how.set([lot(i, 61), lot(i, 62), lot(i, 63), lot(i, 64)], i * 4);
  geo.setAttribute('aPlace', place);
  geo.setAttribute('aHow', new THREE.InstancedBufferAttribute(how, 4));
  geo.instanceCount = MOTES;
  const own = { uT: { value: 0 }, uA: { value: 1 }, uH: { value: 0 }, uOff: { value: 0 }, uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uWay: { value: new THREE.Vector3() }, uR: { value: 1 }, uPx: { value: 0.002 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
attribute vec4 aPlace, aHow;
uniform float uT, uH, uOff, uR, uPx;
uniform vec3 uFrom, uTo, uWay;
varying vec2 vUv;
varying float vLit, vHot;
void main() {
  vUv = position.xy;
  vec3 w;
  float size;
  if (uOff < 0.5) {
    // Up from where it stood, turning; and in, to its own place in the one that's being made.
    float k = clamp((uH - aPlace.w - 0.2 * aHow.x) / (0.75 + 0.25 * aHow.y), 0.0, 1.0);
    float in1 = k * k * (3.0 - 2.0 * k);
    vec3 to = uTo + uWay * uR * (0.02 + 0.96 * aHow.z) + (aHow.xyz - 0.5) * 1.4;
    float a = aHow.y * 6.28 + k * 5.0;
    vec3 mid = vec3(aPlace.x, aPlace.y + 14.0 * k, aPlace.z);
    w = mix(mid, to, in1 * in1) + vec3(cos(a), 0.0, sin(a)) * 5.0 * k * (1.0 - in1);
    vLit = smoothstep(0.0, 0.06, k) * (1.0 - smoothstep(0.93, 1.0, k) * 0.6);
    size = 0.19 + 0.3 * aHow.w;
    vHot = in1;
  } else {
    // Off the edge of it, the pommel first, and gone on the wind.
    float t = uH - 0.75 * (1.0 - aHow.z) - 0.4 * aHow.x;
    float k = clamp(t / (1.5 + 1.1 * aHow.y), 0.0, 1.0);
    vec3 at = mix(uFrom, uTo, aHow.z) + (aHow.wxy - 0.5) * uR;
    float drift = t * (1.0 + 2.0 * aHow.w);
    w = at + uWay * drift * (0.6 + 1.2 * k) + vec3(sin(t * 2.6 + aHow.x * 30.0), 0.9 * t + sin(t * 3.4 + aHow.y * 20.0), cos(t * 2.2 + aHow.z * 40.0)) * (0.25 + 0.9 * k);
    vLit = step(0.0, t) * (1.0 - k) * (0.7 + 0.3 * sin(uT * 9.0 + aHow.x * 50.0));
    size = (0.16 + 0.26 * aHow.w) * (1.0 - 0.5 * k);
    vHot = 1.0 - k;
  }
  if (vLit <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec4 v = viewMatrix * vec4(w, 1.0);
  v.xy += position.xy * max(size, uPx * -v.z * 1.6);
  gl_Position = projectionMatrix * v;
  ${NEVER_PAST}
}`,
    fragmentShader: `
varying vec2 vUv;
varying float vLit, vHot;
uniform float uA;
void main() {
  float d = length(vUv);
  if (d > 1.0) discard;
  float core = 1.0 - smoothstep(0.0, 0.42, d);
  float k = (core + 0.4 * (1.0 - d) * (1.0 - d)) * vLit * uA;
  vec3 c = mix(vec3(1.0, 0.55, 0.12), vec3(1.0, 0.9, 0.62), clamp(core * 0.7 + 0.3 * vHot, 0.0, 1.0));
  gl_FragColor = vec4(c * k, k * 0.8);
}`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  const was = new THREE.Vector3(NaN, 0, 0);
  return {
    obj: mesh,
    pose(pr, t, camera) {
      mesh.visible = pr.a > 0.01;
      if (!mesh.visible) return;
      if (pr.m < 0.5 && (was.x !== pr.x || was.z !== pr.z)) {
        was.set(pr.x, 0, pr.z);
        for (let i = 0; i < MOTES; i++) {
          const f = FALLEN[i % FALLEN.length];
          const [x, z] = [pr.x + f.x, pr.z + f.z];
          place.setXYZW(i, x, ground(x, z) + f.tall * 0.8 * lot(i, 65), z, upAt(f.ring));
        }
        place.needsUpdate = true;
      }
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      own.uH.value = pr.h;
      own.uOff.value = pr.m;
      own.uFrom.value.set(pr.x, pr.y, pr.z);
      own.uTo.value.set(pr.tx, pr.ty, pr.tz);
      own.uWay.value.set(pr.nx, pr.ny, pr.nz);
      own.uR.value = pr.r;
      own.uPx.value = pixel(camera);
    },
  };
}

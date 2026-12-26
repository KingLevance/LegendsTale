/* A portal: a hole torn in the air, its edge burning, with somewhere else on the other side of it. The same one does
   for Magacia's gate, the tear in the sky over a fight, and those the arrivals (arrivals.ts) stand up in a field or
   open under it. One flat card, all of it worked out by the shader; the light through it is looked along from where the
   lens is, so it's a place with a depth to it, not a picture on a disc. */

import * as THREE from 'three';
import type { Look } from './props2';

/** The guild's own colour: every portal's is this one inside, whatever burns round it. */
export const GUILD = '#8f5cff';
/** How far past the edge the card goes (the edge is at 1): the fire off it, and the ring of marks. */
const WIDE = 1.75;

/** What's seen through one: the sky at its top and foot, the land; `towers`: Magacia's, against it. */
export interface Vista {
  high: string;
  low: string;
  land: string;
  towers: boolean;
}
/** Magacia at dusk, as it's seen from a battlefield. */
export const HOME: Vista = { high: '#3b2a92', low: '#ffb27c', land: '#2a1a4c', towers: true };

export interface PortalSet {
  x: number;
  y: number;
  z: number;
  /** The way it faces. */
  nx: number;
  ny: number;
  nz: number;
  r: number;
  /** How far it has opened (0..1: a crack, then a slit, then round), how hard it's working, how solid it is. */
  open: number;
  power: number;
  a?: number;
  /** What burns round the edge of it, and how it's seen through (0: a long tunnel of light; 1: clear to the other end). */
  color: THREE.ColorRepresentation;
  clear?: number;
  vista?: Vista;
  /** Its ring of marks (0..1). */
  marks?: number;
}

let noise: THREE.DataTexture | null = null;
/** Soft noise that joins up at its edges, 64 across: read by the shader in place of working it out. */
function noiseMap(): THREE.DataTexture {
  if (noise) return noise;
  const N = 64;
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sum = new Float32Array(N * N);
  for (const [cells, share] of [[8, 0.55], [16, 0.3], [32, 0.15]]) {
    const g = Float32Array.from({ length: cells * cells }, rand);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const [u, v] = [(x / N) * cells, (y / N) * cells];
        const [i, j] = [Math.floor(u), Math.floor(v)];
        const [fx, fy] = [u - i, v - j].map((k) => k * k * (3 - 2 * k));
        const at = (a: number, b: number) => g[((j + b) % cells) * cells + ((i + a) % cells)];
        sum[y * N + x] += share * ((at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy);
      }
  }
  // (Spread out over the whole range: summed, it bunches in the middle.)
  const data = new Uint8Array(N * N * 4);
  sum.forEach((v, i) => data.fill(Math.round(255 * Math.min(1, Math.max(0, (v - 0.5) * 1.7 + 0.5))), i * 4, i * 4 + 4));
  noise = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.magFilter = noise.minFilter = THREE.LinearFilter;
  noise.needsUpdate = true;
  return noise;
}

const vertexShader = `varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const fragmentShader = `
  varying vec2 vP;
  uniform sampler2D uNoise;
  uniform vec3 uEye, uFire, uGuild, uHigh, uLow, uLand;
  uniform float uTime, uOpen, uPower, uA, uClear, uTowers, uMarks;
  const float TAU = 6.2831853;
  float n(vec2 p) { return texture2D(uNoise, p).r; }
  // One tower of the city: a shaft with a pointed roof. (1: it's there.)
  float tower(vec2 g, float x, float w, float h) {
    float s = step(abs(g.x - x), w) * step(g.y, h);
    float k = (g.y - h) / (w * 4.2);
    return max(s, step(0.0, k) * step(abs(g.x - x), w * 1.5 * (1.0 - k)));
  }
  float hash(float n) { return fract(sin(n * 12.9898 + 4.1) * 43758.5453); }
  float stroke(vec2 p, vec2 a, vec2 b) { vec2 e = b - a; return length(p - a - e * clamp(dot(p - a, e) / dot(e, e), 0.0, 1.0)); }
  // One of the marks round it, in a box from -1 to 1: how far from its nearest line. A stave, and what's crossed on it.
  float rune(vec2 p, float h) {
    float side = hash(h + 9.0) < 0.5 ? -1.0 : 1.0;
    float d = stroke(p, vec2(0.0, -0.85), vec2(0.0, 0.85));
    if (hash(h) < 0.5) d = min(d, abs(length(p - vec2(0.0, 0.3)) - 0.42));
    else d = min(d, min(stroke(p, vec2(0.0, 0.8), vec2(0.6 * side, 0.25)), stroke(p, vec2(0.6 * side, 0.25), vec2(0.0, -0.1))));
    if (hash(h + 3.0) < 0.6) d = min(d, stroke(p, vec2(-0.6, -0.35 - 0.3 * side), vec2(0.6, -0.35 + 0.3 * side)));
    else d = min(d, stroke(p, vec2(-0.45, -0.8), vec2(0.45, -0.8)));
    if (hash(h + 6.0) < 0.4) d = min(d, length(p - vec2(-0.7 * side, 0.45)) - 0.08);
    return d;
  }
  void main() {
    // It opens as a crack, up and down first and then out.
    vec2 q = vP / vec2(mix(0.03, 1.0, smoothstep(0.2, 1.0, uOpen)), mix(0.2, 1.0, smoothstep(0.0, 0.6, uOpen)));
    float r = length(q);
    float a = atan(q.y, q.x) / TAU;
    float w = n(vec2(a * 2.0, uTime * 0.05)) * 0.6 + n(vec2(a * 5.0, 0.4 - uTime * 0.13)) * 0.4 - 0.5;
    float e = 1.0 + w * 0.2;
    float d = r / e - 1.0;

    // Along the line of sight, into it.
    vec3 dir = normalize(vec3(vP - uEye.xy, -abs(uEye.z)));
    dir.z = min(dir.z, -0.16);
    float turn = (0.35 + uPower) * smoothstep(0.35, 1.0, r);
    float bend = 0.5 * smoothstep(0.7, 1.0, r);
    vec2 v = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * vP;

    // A tunnel of light, a little wider than the way in: where the line of sight meets its wall.
    float A = max(dot(dir.xy, dir.xy), 1e-4);
    float B = dot(v, dir.xy);
    float C = dot(v, v) - 1.7;
    float t = (-B + sqrt(max(0.0, B * B - A * C))) / A;
    vec2 wall = v + dir.xy * t;
    float deep = t * -dir.z;
    float ang = atan(wall.y, wall.x) / TAU + deep * 0.05 - uTime * 0.04;
    float run = uTime * (0.35 + 0.9 * uPower);
    float f = 0.6 * n(vec2(ang * 3.0, deep * 0.05 - run * 0.35)) + 0.4 * n(vec2(ang * 7.0, deep * 0.11 - run * 0.7));
    float lines = smoothstep(0.62, 0.95, n(vec2(ang * 13.0, deep * 0.02 - run * 0.9)));
    vec3 tunnel = mix(uGuild * 0.16, uGuild, smoothstep(0.3, 0.72, f));
    tunnel = mix(tunnel, uFire, 0.65 * smoothstep(0.62, 0.86, f)) + (uGuild * 0.4 + 0.5) * lines * 0.55;
    float far = 1.0 - exp(-deep * 0.13);
    tunnel = mix(tunnel, vec3(1.0, 0.96, 1.0), far * far * (0.55 + 0.4 * uPower));

    // Or the place at the other end: its sky, its hills, its towers, each further off than the last.
    // (Up and down it's let off lightly, or from a height there'd be nothing in it but the ground.)
    vec2 see = dir.xy / -dir.z * vec2(1.0, 0.35);
    vec2 o = mat2(cos(bend), sin(bend), -sin(bend), cos(bend)) * vP;
    vec2 sky = o + see * 14.0;
    vec2 hill = o + see * 7.0;
    vec2 town = o + see * 3.5;
    vec3 place = mix(uLow, uHigh, smoothstep(-0.35, 1.5, sky.y));
    float puff = n(sky * vec2(0.09, 0.24) + vec2(uTime * 0.006, 0.0));
    place = mix(place, mix(uLow, vec3(1.0), 0.45), 0.6 * smoothstep(0.52, 0.8, puff));
    place += (uLow * 0.5 + 0.5) * 0.7 * exp(-3.0 * length(sky - vec2(1.1, 0.15)));
    float ridge = -0.45 + 0.7 * n(vec2(hill.x * 0.05 + 0.2, 0.3));
    place = mix(place, mix(uLand, uLow, 0.35), smoothstep(0.015, -0.015, hill.y - ridge));
    float close = -0.75 + 0.4 * n(vec2(town.x * 0.07, 0.7));
    vec2 g = town - vec2(0.0, -0.7);
    float roofs = max(max(tower(g, -0.05, 0.13, 0.95), tower(g, 0.3, 0.09, 0.68)), max(tower(g, -0.42, 0.1, 0.6), max(tower(g, 0.68, 0.12, 0.36), tower(g, -0.8, 0.13, 0.3))));
    float built = uTowers * roofs;
    place = mix(place, uLand, max(step(town.y, close), built));
    vec2 pane = fract(g * vec2(11.0, 7.0));
    float lamp = built * step(0.58, n(floor(g * vec2(11.0, 7.0)) * 0.173)) * step(0.3, pane.x) * step(pane.x, 0.65) * step(0.3, pane.y) * step(pane.y, 0.75);
    place += vec3(1.0, 0.78, 0.36) * lamp;
    // (The light of the edge comes in over it, and it's drawn round there.)
    float clear = uClear * (1.0 - smoothstep(0.55, 0.98, r / e + w * 0.4));
    vec3 inside = mix(tunnel, place, clear);
    inside *= 1.0 - 0.45 * smoothstep(0.35, 0.0, -d) * (1.0 - smoothstep(0.1, 0.0, -d));

    // The edge: a white-hot line, the glow of it, and fire licking off it, round and out.
    float line = exp(-abs(d) * 30.0);
    float glow = exp(-abs(d) * 8.0);
    float lick = n(vec2(a * 6.0 + d * 0.25, d * 0.55 - uTime * 0.42)) * 0.6 + n(vec2(a * 14.0 - d * 0.4, d * 1.1 - uTime * 0.7)) * 0.4;
    float reach = (0.42 + 0.35 * uPower);
    float tongue = d > 0.0 ? smoothstep(0.0, 0.34, lick - d / reach - 0.2) * smoothstep(reach * 1.6, 0.0, d) : 0.0;
    vec3 edge = vec3(1.0, 0.97, 0.94) * line * 1.5 + mix(uFire, vec3(1.0), 0.15) * glow * 0.85 + mix(uFire, uGuild, clamp(d * 2.2, 0.0, 1.0)) * tongue * 1.1;

    // The ring of marks round it, turning.
    float R = length(vP);
    float px = fwidth(R);
    float s = (atan(vP.y, vP.x) / TAU + uTime * 0.012) * 40.0;
    float mark = 0.0;
    if (abs(R - 1.49) < 0.1) mark = smoothstep(0.13 + px * 16.0, 0.13 - px * 6.0, rune(vec2((fract(s) - 0.5) * 0.234, R - 1.49) / 0.066, floor(mod(s, 40.0))));
    float hoop = smoothstep(0.006 + px, 0.004, abs(R - 1.38)) + smoothstep(0.009 + px, 0.006, abs(R - 1.6));
    edge += (uFire * 0.6 + 0.4) * (mark + hoop) * uMarks * smoothstep(0.7, 1.0, uOpen) * 0.85;

    float m = smoothstep(0.015, -0.015, d);
    float lit = max(edge.r, max(edge.g, edge.b));
    float fade = smoothstep(${WIDE.toFixed(2)}, ${(WIDE - 0.12).toFixed(2)}, max(R, max(abs(vP.x), abs(vP.y))));
    // (Light, mostly: but some body to it, or it's lost against a bright sky.)
    gl_FragColor = vec4(inside * m + edge * fade, m + (1.0 - m) * min(0.8, lit * 0.75) * fade) * uA;
  }`;

const CARD = new THREE.PlaneGeometry(WIDE * 2, WIDE * 2);
const SHARD = new THREE.OctahedronGeometry(1, 0).scale(0.4, 1, 0.4);
const SHARDS = 14;
const Z = new THREE.Vector3(0, 0, 1);
const UP = new THREE.Vector3(0, 1, 0);

export class Portal {
  readonly obj = new THREE.Group();
  private mat = new THREE.ShaderMaterial({
    uniforms: {
      uNoise: { value: noiseMap() },
      uEye: { value: new THREE.Vector3(0, 0, 8) },
      uFire: { value: new THREE.Color() },
      uGuild: { value: new THREE.Color(GUILD) },
      uHigh: { value: new THREE.Color() },
      uLow: { value: new THREE.Color() },
      uLand: { value: new THREE.Color() },
      uTime: { value: 0 },
      uOpen: { value: 0 },
      uPower: { value: 0 },
      uA: { value: 1 },
      uClear: { value: 0 },
      uTowers: { value: 0 },
      uMarks: { value: 1 },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  /** Splinters of what it broke through, hanging round it. */
  private bits = new THREE.InstancedMesh(SHARD, new THREE.MeshPhongMaterial({ color: '#d9c8ff', emissive: GUILD, emissiveIntensity: 0.7, shininess: 120, flatShading: true, fog: false }), SHARDS);
  private card = new THREE.Mesh(CARD, this.mat);
  private n = new THREE.Vector3();
  private side = new THREE.Vector3();
  private m = new THREE.Matrix4();
  private at = new THREE.Vector3();
  private turn = new THREE.Quaternion();
  private spin = new THREE.Euler();
  private size = new THREE.Vector3();

  constructor(private shards = true) {
    this.card.renderOrder = 3;
    this.bits.frustumCulled = false;
    this.bits.visible = shards;
    this.obj.add(this.card, this.bits);
  }

  show(o: PortalSet, t: number, camera: THREE.Camera) {
    const g = this.obj;
    const u = this.mat.uniforms;
    g.position.set(o.x, o.y, o.z);
    this.n.set(o.nx, o.ny, o.nz).normalize();
    // (Lying flat, its top is wherever; stood up, it's up.)
    if (Math.abs(this.n.y) > 0.98) g.quaternion.setFromUnitVectors(Z, this.n);
    else {
      this.side.crossVectors(UP, this.n).normalize();
      this.at.crossVectors(this.n, this.side);
      g.quaternion.setFromRotationMatrix(this.m.makeBasis(this.side, this.at, this.n));
    }
    g.scale.setScalar(Math.max(0.001, o.r));
    g.updateMatrixWorld(true);
    (u.uEye.value as THREE.Vector3).setFromMatrixPosition(camera.matrixWorld);
    g.worldToLocal(u.uEye.value as THREE.Vector3);
    (u.uFire.value as THREE.Color).set(o.color);
    const v = o.vista ?? HOME;
    (u.uHigh.value as THREE.Color).set(v.high);
    (u.uLow.value as THREE.Color).set(v.low);
    (u.uLand.value as THREE.Color).set(v.land);
    u.uTowers.value = v.towers ? 1 : 0;
    u.uTime.value = t;
    u.uOpen.value = o.open;
    u.uPower.value = o.power;
    u.uA.value = o.a ?? 1;
    u.uClear.value = o.clear ?? 0;
    u.uMarks.value = o.marks ?? 1;
    if (!this.shards) return;
    const k = Math.min(1, o.open * 1.15) * Math.min(1, (o.a ?? 1) * 2);
    for (let i = 0; i < SHARDS; i++) {
      const a = i * 2.39996 + t * (0.12 + 0.1 * ((i * 0.37) % 1)) * (1 + 1.5 * o.power);
      const r = 1.12 + 0.42 * ((i * 0.618) % 1) + 0.03 * Math.sin(t * 1.3 + i);
      this.at.set(Math.cos(a) * r * k, Math.sin(a) * r * k, 0.05 + 0.3 * (((i * 0.71) % 1) - 0.35));
      this.turn.setFromEuler(this.spin.set(t * 0.7 + i, t * 0.5 + i * 2, a));
      this.size.setScalar(k * (0.035 + 0.05 * ((i * 0.29) % 1)));
      this.bits.setMatrixAt(i, this.m.compose(this.at, this.turn, this.size));
    }
    this.bits.instanceMatrix.needsUpdate = true;
  }
}

/** One in a script (see 'portal' in cutaway.ts): facing (tx,ty,tz), `h` open, `k` how hard it works, `m` how clear. */
export function lookForPortal(): Look {
  const p = new Portal();
  return {
    obj: p.obj,
    pose(pr, t, camera) {
      p.show({ x: pr.x, y: pr.y, z: pr.z, nx: pr.tx - pr.x, ny: pr.ty - pr.y, nz: pr.tz - pr.z, r: pr.r, open: pr.h, power: pr.k, a: pr.a, color: pr.color, clear: pr.m }, t, camera);
    },
  };
}

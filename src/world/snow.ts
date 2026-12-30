/* Snow lying on whatever faces the sky: the ground, roofs, trees, hats and shoulders. Every solid thing's paint asks the
   same few numbers where it's reached and how deep (see `snowy`), so a whole field whitens for nothing but those; and with
   none lying it's one test and no more. Also the flakes coming down round the lens. What it's doing is in snowfield.ts. */
import * as THREE from 'three';
import { type Snow, TRACKS } from './snowfield';

/** Its middle (x, z), how far out it's reached, how deep; and how far it heaps the ground up. */
const uSnow = { value: new THREE.Vector4(0, 0, 0, 0) };
const uSnowUp = { value: 0 };
/** How much light there is under it, on the ground. */
const uSnowLit = { value: 0 };
/** Tracks: from (x, z) to (x, z); and each one's breadth. */
const uTrack = { value: Array.from({ length: TRACKS }, () => new THREE.Vector4(0, 0, 0, 0)) };
const uTrackWide = { value: new Array<number>(TRACKS).fill(0) };

const NOISES = `
float snHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float snNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(snHash(i), snHash(i + vec2(1.0, 0.0)), f.x), mix(snHash(i + vec2(0.0, 1.0)), snHash(i + 1.0), f.x), f.y);
}`;
/** How deep it lies at a place (0..1); `n`: some noise, for its edge as it goes out to be ragged by. */
const DEEP = `
uniform vec4 uSnow;
float snowDeep(vec2 p, float n) { return uSnow.w * (1.0 - smoothstep(uSnow.z - 10.0, uSnow.z, distance(p, uSnow.xy) + (n - 0.5) * 8.0)); }`;

const WHERE = `#include <project_vertex>
{
  vec4 snAt = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
  snAt = instanceMatrix * snAt;
  #endif
  vSnow = (modelMatrix * snAt).xyz;
}`;
/** The colour of it, and in its own shade. */
const WHITE = 'vec3(0.87, 0.93, 1.0)';
/** Light gets about inside it: even its shadows aren't dark. */
const GLOW = '0.2';

type Shader = { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string };

/** Let snow lie on a paint. `people`: only a dusting, on what's all but level (hats, shoulders), and not their faces. */
export function snowy(shader: Shader, people = false) {
  shader.uniforms.uSnow = uSnow;
  shader.vertexShader = 'varying vec3 vSnow;\n' + shader.vertexShader.replace('#include <project_vertex>', WHERE);
  shader.fragmentShader = `varying vec3 vSnow;${NOISES}${DEEP}\n` + shader.fragmentShader.replace(
    '#include <normal_fragment_maps>',
    `#include <normal_fragment_maps>
if (uSnow.w > 0.001) {
  vec2 snP = vSnow.xz * 1.5 + vSnow.y * vec2(0.9, 0.6) + 700.0;
  float snN = 0.6 * snNoise(snP) + 0.4 * snNoise(snP * 3.7);
  float snK = snowDeep(vSnow.xz, snN);
  float snUp = dot(normalize(normal), (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz) + (snN - 0.5) * 0.3;
  float snLie = ${people ? 'smoothstep(0.86, 1.0, snUp) * snK * 0.9' : 'smoothstep(mix(1.0, 0.24, snK), mix(1.12, 0.52, snK), snUp) * smoothstep(0.0, 0.2, snK)'};
  diffuseColor.rgb = mix(diffuseColor.rgb, ${WHITE} * (0.9 + 0.14 * snN), snLie);
  totalEmissiveRadiance += ${WHITE} * ${GLOW} * snLie;
}`,
  );
}

/** Let it lie on the ground: right over it, heaped, blown into ripples, trodden where it's been trodden. (The ground's
    corners are where they are in the world; its paint has `vAt`, and `noise`.) */
export function snowyGround(shader: Shader) {
  Object.assign(shader.uniforms, { uSnow, uSnowUp, uSnowLit, uTrack, uTrackWide, uSky, uDamp });
  shader.vertexShader = `${DEEP}\nuniform float uSnowUp;\n` + shader.vertexShader.replace('#include <project_vertex>', 'transformed.y += uSnowUp * snowDeep(position.xz, 0.5);\n#include <project_vertex>');
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${DEEP}${SKY}
uniform vec4 uTrack[${TRACKS}];
uniform float uTrackWide[${TRACKS}];
uniform float uSnowLit;
float snLay(vec2 p) { return noise(p * vec2(0.22, 0.34), 1e4) * 0.66 + noise(p * vec2(0.9, 1.5) + 31.0, 1e4) * 0.34; }
void main() {`).replace(
    '#include <normal_fragment_maps>',
    `#include <normal_fragment_maps>${WEATHERED}
if (uSnow.w > 0.001) {
  vec2 p = vAt.xz + 600.0;
  float n = 0.55 * noise(p * 0.9, 1e4) + 0.45 * noise(p * 3.1, 1e4);
  float k = snowDeep(vAt.xz, n);
  if (k > 0.0) {
    // It lies in the hollows first, and joins up.
    float lie = smoothstep(n * 0.62, n * 0.62 + 0.22, k);
    float e = 0.35;
    float h0 = snLay(p), hx = snLay(p + vec2(e, 0.0)), hz = snLay(p + vec2(0.0, e));
    vec3 lean = vec3(h0 - hx, 0.0, h0 - hz) * 1.5;
    float trod = 0.0;
    for (int i = 0; i < ${TRACKS}; i++) {
      float w = uTrackWide[i];
      if (w <= 0.0) continue;
      vec2 a = uTrack[i].xy, b = uTrack[i].zw - a;
      vec2 q = vAt.xz - a;
      q -= b * clamp(dot(q, b) / max(dot(b, b), 0.0001), 0.0, 1.0);
      float d = length(q) / w + (n - 0.5) * 0.5;
      trod = max(trod, 1.0 - smoothstep(0.62, 0.95, d));
      // (Thrown up along its edges.)
      float lip = smoothstep(0.7, 0.95, d) * (1.0 - smoothstep(0.95, 1.5, d));
      lean += vec3(q.x, 0.0, q.y) / max(length(q), 0.01) * (step(0.95, d) - 0.5) * lip * 1.3;
    }
    normal = normalize(normal + (viewMatrix * vec4(lean * lie, 0.0)).xyz);
    vec3 c = ${WHITE} * (0.86 + 0.2 * h0);
    c = mix(c, vec3(0.5, 0.64, 0.82) * (0.8 + 0.4 * n), trod * 0.85);
    // Here and there a grain of it catches the light.
    vec2 g = floor(p * 17.0);
    float near = 1.0 - smoothstep(4.0, 11.0, length(vViewPosition));
    c += near * step(0.985, hash(g)) * step(0.55, fract(hash(g + 9.0) * 5.0 + dot(normalize(vViewPosition), vec3(9.0, 7.0, 5.0)))) * 0.7;
    diffuseColor.rgb = mix(diffuseColor.rgb, c, lie);
    totalEmissiveRadiance += c * ${GLOW} * lie;
    if (uSnowLit > 0.001) {
      // Stars that have gone down into it: each a light with the snow over it, one here, one there, till it's all of them.
      vec3 s = vec3(0.0);
      for (int j = 0; j < 3; j++) {
        // (Three lots of them, each turned its own way, and half their places empty: no rows.)
        float turn = float(j) * 0.7 + 0.35;
        vec2 q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p * (j == 0 ? 0.36 : j == 1 ? 0.55 : 1.05) + float(j) * 17.0;
        vec2 i0 = floor(q);
        vec2 e0 = q - i0 - 0.5;
        vec2 f0 = e0 - 0.62 * (vec2(hash(i0 + 3.7), hash(i0.yx + 11.3)) - 0.5);
        float own = hash(i0 + 23.1);
        vec2 edge = 1.0 - smoothstep(0.3, 0.5, abs(e0));
        float up = smoothstep(own * 0.8, own * 0.8 + 0.2, uSnowLit) * edge.x * edge.y * step(hash(i0.yx * 1.7 + 41.9), 0.55);
        float d2 = dot(f0, f0);
        vec3 tint = own < 0.4 ? vec3(1.0, 0.8, 0.45) : own < 0.75 ? vec3(0.5, 0.75, 1.0) : vec3(1.0, 0.6, 0.8);
        s += tint * up * (exp(-d2 * 14.0) * 0.55 + exp(-d2 * 150.0) * 1.6) * (j == 0 ? 1.15 : j == 1 ? 0.9 : 0.5);
      }
      s += vec3(0.45, 0.62, 1.0) * 0.16 * uSnowLit * (0.5 + h0);
      totalEmissiveRadiance += s * lie;
    }
  }
}`,
  );
}

/** Grass goes under it, all but its tips. (Its paint has `vK`, 0 at the root and 1 at the tip.) */
export function snowyGrass(shader: Shader) {
  Object.assign(shader.uniforms, { uSnow, uSky, uDamp });
  shader.vertexShader = `${DEEP}${SKY}\nvarying float vWhite;\nvarying vec2 vDamp;\n` + shader.vertexShader.replace('#include <project_vertex>', `{
  float k = snowDeep(instanceMatrix[3].xz, 0.5);
  transformed.y *= 1.0 - 0.72 * k;
  transformed.xz *= 1.0 - 0.3 * k;
  vWhite = k;
  vDamp = uDamp * skyHere(instanceMatrix[3].xz);
}
#include <project_vertex>`);
  shader.fragmentShader = 'varying float vWhite;\nvarying vec2 vDamp;\n' + shader.fragmentShader.replace('#include <normal_fragment_begin>', `diffuseColor.rgb *= 1.0 - 0.24 * vDamp.x;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.5, 1.06, 0.44) * (0.1 + dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))), vDamp.y * 0.88);
diffuseColor.rgb = mix(diffuseColor.rgb, ${WHITE}, min(1.0, vWhite * 1.2) * (0.55 + 0.45 * vK));\n#include <normal_fragment_begin>`);
}

/** The other two kinds of weather (see engine/weather.ts), on the ground and the grass: where it's come from and how far it's got,
    and the time; and how wet it is, and how dry. */
const uSky = { value: new THREE.Vector4(0, 0, 0, 0) };
const uDamp = { value: new THREE.Vector2(0, 0) };
export function weathered(x: number, z: number, reach: number, time: number, wet: number, dry: number) {
  uSky.value.set(x, z, reach, time % 600);
  uDamp.value.set(wet, dry);
}
const SKY = `
uniform vec4 uSky;
uniform vec2 uDamp;
float skyHere(vec2 p) { return 1.0 - smoothstep(uSky.z - 9.0, uSky.z, distance(p, uSky.xy)); }`;
/** (Before the snow's laid: that lies on top of either.) */
const WEATHERED = `
if (uDamp.x > 0.001) {
  // Rained on: darker, with water standing in the hollows, and rings going out where the drops land.
  float k = uDamp.x * skyHere(vAt.xz);
  float n = noise(vAt.xz * 0.37 + 71.0, 1e4) * 0.68 + noise(vAt.xz * 1.3 + 13.0, 1e4) * 0.32;
  float pool = smoothstep(0.64, 0.72, n) * k;
  diffuseColor.rgb *= 1.0 - 0.36 * k;
  float flat1 = 0.0;
  if (pool > 0.01) {
    vec2 q = vAt.xz * 1.6;
    for (int i = 0; i < 2; i++) {
      vec2 c = floor(q) + float(i) * 37.0;
      float own = hash(c);
      float t = fract(uSky.w * 1.1 + own);
      vec2 at = fract(q) - 0.5 - 0.44 * (vec2(hash(c + floor(uSky.w * 1.1 + own)), hash(c.yx + floor(uSky.w * 1.1 + own) + 5.0)) - 0.5);
      flat1 += (1.0 - smoothstep(0.0, 0.05, abs(length(at) - t * 0.45))) * (1.0 - t);
      q = q * 1.3 + 0.5;
    }
    vec3 look = normalize(vViewPosition);
    normal = normalize(mix(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, pool));
    float low = pow(1.0 - clamp(dot(normal, look), 0.0, 1.0), 2.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.14, 0.19), pool * 0.75);
    totalEmissiveRadiance += pool * (vec3(0.26, 0.33, 0.42) * (0.18 + 0.7 * low) + vec3(0.4, 0.5, 0.6) * flat1 * 0.5);
  }
}
if (uDamp.y > 0.001) {
  // Baked: gone the colour of dust, and split in plates.
  float k = uDamp.y * skyHere(vAt.xz);
  float n = noise(vAt.xz * 0.5 + 40.0, 1e4);
  float shade = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.5, 1.12, 0.66) * (0.12 + shade) * (0.85 + 0.3 * n), k * 0.86);
  float away = length(vViewPosition);
  if (k > 0.05 && away < 46.0) {
    vec2 q = vAt.xz * 0.8 + 0.16 * vec2(noise(vAt.xz * 2.1, 1e4), noise(vAt.zx * 2.1 + 9.0, 1e4));
    vec2 c = floor(q), f = fract(q);
    float d1 = 9.0, d2 = 9.0;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      float d = length(g + 0.15 + 0.7 * vec2(hash(c + g), hash((c + g).yx + 17.0)) - f);
      if (d < d1) { d2 = d1; d1 = d; } else d2 = min(d2, d);
    }
    float open = 0.03 + 0.07 * n;
    float split = (1.0 - smoothstep(open, open + 0.05, d2 - d1)) * smoothstep(0.3, 0.8, k) * (1.0 - smoothstep(26.0, 46.0, away));
    diffuseColor.rgb *= 1.0 - 0.74 * split;
  }
}`;

/** How far the deepest of it heaps the ground up. */
const HEAP = 0.24;
const FLAKES = 900;
/** The box of air round the lens that they fall through. */
const BOX = '46.0, 26.0, 46.0';

/** The flakes coming down, always the same few in the air about the lens; and the numbers above, kept. */
export class Snowfall {
  readonly mesh: THREE.Mesh;
  private own = { uT: { value: 0 }, uA: { value: 0 }, uGone: { value: new THREE.Vector2() }, uBlown: { value: new THREE.Vector2() } };

  constructor() {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: this.own,
      vertexShader: `
attribute vec4 aAt;
uniform float uT, uA;
uniform vec2 uGone, uBlown;
varying vec2 vQ;
varying float vA;
void main() {
  vec3 box = vec3(${BOX});
  vec3 p = aAt.xyz * box;
  float own = aAt.w * 6.2831;
  p.y -= uT * (2.2 + 2.4 * aAt.w);
  p.xz += uGone * (0.7 + 0.6 * aAt.w) + vec2(sin(uT * 1.3 + own), cos(uT * 1.1 + own * 1.7)) * 0.7;
  p = mod(p - cameraPosition, box) - box * 0.5 + cameraPosition;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float far = -mv.z;
  // (A few big ones, a great many small.)
  float size = 0.03 + 0.05 * aAt.w * aAt.w + 0.0016 * far;
  // (In a storm, drawn out the way they're going.)
  vec2 go = (viewMatrix * vec4(uBlown.x, -length(uBlown) * 0.45, uBlown.y, 0.0)).xy;
  float fast = length(go);
  vec2 to = fast > 0.001 ? go / fast : vec2(1.0, 0.0);
  size *= 1.0 + 0.5 * step(0.001, fast);
  mv.xy += to * position.x * size * (1.0 + 0.45 * fast) + vec2(-to.y, to.x) * position.y * size;
  vQ = position.xy;
  vA = uA * smoothstep(0.7, 2.4, far) * (1.0 - smoothstep(17.0, 23.0, far));
  gl_Position = projectionMatrix * mv;
  // (Those not yet falling are nowhere.)
  if (fract(aAt.w * 37.0) > uA * 1.05) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`,
      fragmentShader: `
varying vec2 vQ;
varying float vA;
void main() {
  float r = length(vQ);
  float a = (1.0 - smoothstep(0.35, 1.0, r)) * min(1.0, vA * 1.2);
  if (a < 0.01) discard;
  gl_FragColor = vec4(0.95, 0.98, 1.0, a);
}`,
    });
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = new Float32Array(FLAKES * 4);
    for (let i = 0, seed = 7; i < at.length; i++) at[i] = (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4));
    g.instanceCount = FLAKES;
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 6;
    this.mesh.visible = false;
  }

  update(s: Snow | undefined, dt: number) {
    const { own } = this;
    uSnow.value.set(s?.x ?? 0, s?.z ?? 0, s?.reach ?? 0, s?.deep ?? 0);
    uSnowUp.value = s ? HEAP * s.heap : 0;
    uSnowLit.value = s?.lit ?? 0;
    this.mesh.visible = !!s && s.fall > 0.01;
    if (!s) return;
    for (let i = 0; i < TRACKS; i++) {
      const t = s.tracks[i];
      uTrackWide.value[i] = t ? t[4] : 0;
      if (t) uTrack.value[i].set(t[0], t[1], t[2], t[3]);
    }
    own.uT.value += dt;
    own.uA.value = s.fall;
    own.uBlown.value.set(s.wild ? s.wind[0] : 0, s.wild ? s.wind[1] : 0);
    // (Where the wind has carried them all so far: it can change without their jumping.)
    own.uGone.value.x += s.wind[0] * dt;
    own.uGone.value.y += s.wind[1] * dt;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    // (The numbers are everyone's: nothing's to be left lying on the next place.)
    this.update(undefined, 0);
  }
}

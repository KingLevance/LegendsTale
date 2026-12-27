/* The magical pets as they're seen: something of the element itself, in the shape of an animal. Each is lit from inside, most
   where its body's thinnest (scripts/prep-pets.py worked out where that is), has a light of its own running over it, thins
   away to nothing at its feet or its edges, and keeps some of its element about it in the air. All of it grows with them:
   a baby has a few motes to its name, and a grown one its own weather.
     One body, one mesh of motes and at most one more thing apiece: it's a phone, and there's a battle on. */
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { PET_AGES, PET_SIZE, type PetAge, type PetKind } from '../engine/pets';
import { solid } from './meshy';
import { loadModel, modelNow, type ModelName } from './models';
import { NOISE } from './noise';
import { PetBody, type PetTold } from './petbones';

export const petModel = (kind: PetKind, age: PetAge) => `pet_${kind}_${age}` as const satisfies ModelName;

/** Its light, and that at its hottest; how solid it is at its feet (1: all there); and how many motes, by age. */
interface Way {
  glow: string;
  core: string;
  foot: number;
  motes: readonly [number, number, number];
  /** How little of it's ever in its own shade (0..1). */
  lift?: number;
}
const WAYS: Record<PetKind, Way> = {
  emberbear: { glow: '#ff6a1a', core: '#ffd070', foot: 0.5, motes: [14, 30, 64] },
  rimehare: { glow: '#62dcff', core: '#eafcff', foot: 0.55, motes: [12, 22, 40] },
  skyray: { glow: '#8f8bff', core: '#fdf7c0', foot: 1, motes: [8, 14, 26] },
  starowl: { glow: '#a05cff', core: '#ffe08a', foot: 1, motes: [12, 24, 44] },
  slatepangolin: { glow: '#2fe0b0', core: '#d8ffe9', foot: 1, motes: [8, 14, 24] },
  windsprite: { glow: '#6cf0c0', core: '#f4fff9', foot: 0.3, lift: 0.8, motes: [8, 14, 26] },
  umbercat: { glow: '#a23cff', core: '#f0c4ff', foot: 0.12, motes: [14, 26, 44] },
  dawnfawn: { glow: '#ffc64a', core: '#fff6d2', foot: 0.35, motes: [14, 26, 46] },
};

/** What's lit on each, found by the colours it's painted in (`c`: its paint; `q`: where on the body, at rest), and how it
    moves. `lit`: how much of the light's there; `hot`: how much of that's the hottest of it; and `skin` may be changed. */
const LIVING: Record<PetKind, string> = {
  // The seams between its plates: coals, breathing; now one, now another.
  emberbear: `
  float seam = smoothstep(0.5, 0.68, c.r - c.b) * smoothstep(0.76, 0.9, c.r) * smoothstep(0.3, 0.44, c.g) * smoothstep(0.4, 0.52, q.y);
  float draw = pNoise(q.xz * 5.0 + vec2(0.0, uT * 0.35), 512.0);
  lit = seam * (1.0 + 2.2 * smoothstep(0.3, 0.8, draw)) * (0.8 + 0.2 * sin(uT * 2.1));
  hot = seam * smoothstep(0.35, 0.8, draw) * 1.4;
  // Under the fur too, where it's deepest: as if you could see in.
  lit += (1.0 - seam) * smoothstep(0.52, 0.8, pNoise(vec2(q.z * 5.0 + q.x * 3.0, q.y * 6.0 - uT * 0.45), 512.0)) * smoothstep(0.75, 0.2, q.y) * 0.4 * uAge;
  float ash = pNoise(q.zy * 9.0 - vec2(0.0, uT * 0.5), 512.0);
  lit += 0.7 * smoothstep(0.55, 0.75, ash) * smoothstep(0.16, 0.0, q.y) * uAge;`,
  // Ice: light held deep in it, that shifts as you go round; and a glitter over the fur.
  rimehare: `
  float ice = smoothstep(0.06, 0.24, c.b - c.r);
  float deep = pNoise(q.xy * 7.0 + pV.xy * 2.2, 512.0) * 0.6 + pNoise(q.zy * 13.0 - pV.yz * 3.0, 512.0) * 0.4;
  lit = ice * (0.3 + 1.1 * smoothstep(0.42, 0.75, deep) + 0.7 * thin) * (0.86 + 0.14 * sin(uT * 1.6));
  hot = ice * smoothstep(0.66, 0.84, deep);
  float frost = step(0.93, pHash(floor((q.xy + q.z * 0.7) * 95.0))) * pow(max(0.0, sin(uT * 2.0 + 90.0 * pHash(floor((q.xy + q.z * 0.7) * 95.0) + 3.0))), 8.0);
  hot += frost * 1.4; lit += frost;`,
  // Lightning: it runs out along its own veins from the middle, one stroke after another, and lights the cloud of it.
  skyray: `
  float vein = smoothstep(0.3, 0.62, min(c.r, c.g)) * smoothstep(0.02, 0.09, c.r - c.b * 0.9);
  float out1 = length(q.xz);
  float run = fract(uT * 0.7), stroke = exp(-abs(out1 - run * 0.95) * 9.0) * (1.0 - run * 0.4);
  float flick = step(0.35, fract(sin(floor(uT * 17.0) * 91.7) * 43.1));
  lit = vein * (0.8 + 2.6 * stroke * (0.6 + 0.4 * flick));
  hot = vein * (0.35 + stroke);
  float cloud = pNoise(q.xz * 9.0 + uT * 0.12, 512.0) * 0.6 + pNoise(q.xz * 21.0 - uT * 0.2, 512.0) * 0.4;
  lit += (1.0 - vein) * smoothstep(0.5, 0.85, cloud) * (0.14 + 0.6 * stroke * flick);`,
  // A night sky: drifting colour in the dark of its feathers, and stars that come and go; its gold's its own.
  starowl: `
  float gold = smoothstep(0.05, 0.2, c.g - c.b);
  float neb = pNoise(q.xy * 4.0 + vec2(uT * 0.06, q.z * 3.0), 512.0) * 0.6 + pNoise(q.xy * 10.0 - vec2(uT * 0.09, -q.z * 6.0), 512.0) * 0.4;
  vec2 cell = floor((q.xy + vec2(q.z * 0.6, q.z * 0.3)) * 26.0), at = fract((q.xy + vec2(q.z * 0.6, q.z * 0.3)) * 26.0) - 0.5;
  float h = pHash(cell);
  float star = step(0.66, h) * smoothstep(0.24, 0.02, length(at - (vec2(pHash(cell + 7.0), pHash(cell + 19.0)) - 0.5) * 0.5)) * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(uT * (1.0 + 2.0 * h) + h * 50.0), 3.0));
  skin = mix(skin, mix(vec3(0.05, 0.12, 0.55), vec3(0.62, 0.08, 0.5), neb), (1.0 - gold) * smoothstep(0.4, 0.75, neb) * 0.42 * (1.0 - smoothstep(0.35, 0.6, c.g)));
  lit = (1.0 - gold) * (smoothstep(0.5, 0.8, neb) * 0.32 + star * 1.5) + gold * 0.3;
  hot = star * 1.6 + gold * 0.45;`,
  // Gems between the stones: a slow beat, from its middle outward.
  slatepangolin: `
  float gem = smoothstep(0.1, 0.3, c.g - c.r) * smoothstep(0.02, 0.12, c.b - c.r) * smoothstep(0.2, 0.42, c.g);
  float beat = pow(0.5 + 0.5 * sin(uT * 1.7 - length(q - vec3(0.0, 0.5, 0.0)) * 5.0), 3.0);
  lit = gem * (0.7 + 2.0 * beat);
  hot = gem * beat * 0.8;`,
  // Wind through all of her: bands of it going up; her wings a film of colour that shifts.
  windsprite: `
  float gust = smoothstep(0.55, 0.85, pNoise(vec2(atan(q.x, q.z) * 1.6 + uT * 0.5, q.y * 5.0 - uT * 0.9), 512.0));
  float film = 0.5 + 0.5 * sin(dot(q.xy, vec2(15.0, 10.0)) + pV.x * 5.0 + pV.y * 4.0 + uT * 0.8);
  skin = mix(skin, mix(vec3(0.3, 0.95, 0.78), mix(vec3(0.7, 0.5, 1.0), vec3(1.0, 0.75, 0.85), film), film), wing * 0.55);
  lit = 0.1 * gust + wing * (0.12 + 0.25 * film) + smoothstep(0.3, 0.05, q.y) * (0.25 + 0.5 * gust) * uAge;
  hot = wing * film * 0.16 + 0.06 * gust * (1.0 - smoothstep(0.55, 0.7, q.y));`,
  // Shadow, and what's behind it: violet, showing through in slow licks from below.
  umbercat: `
  float mark = smoothstep(0.14, 0.32, c.b - c.g) * smoothstep(0.3, 0.5, c.b);
  float lick = pNoise(vec2(q.z * 6.0 + q.x * 4.0, q.y * 5.0 - uT * 0.7), 512.0) * 0.6 + pNoise(vec2(q.z * 14.0 - q.x * 9.0, q.y * 11.0 - uT * 1.3), 512.0) * 0.4;
  lit = mark * (0.25 + 0.9 * smoothstep(0.35, 0.75, lick)) + smoothstep(0.6, 0.85, lick) * smoothstep(0.4, 0.0, q.y) * 0.45;
  hot = mark * smoothstep(0.6, 0.85, lick) * 0.6;`,
  // Morning: its gold alight, its spots like sun through leaves, and a slow warmth going over it.
  dawnfawn: `
  float gold = smoothstep(0.34, 0.55, c.r - c.b) * smoothstep(0.4, 0.75, c.r);
  float dapple = smoothstep(0.48, 0.78, pNoise(q.zy * 5.0 + vec2(uT * 0.18, uT * 0.07), 512.0));
  float crown = smoothstep(0.74, 0.86, q.y) * gold;
  lit = dapple * 0.12 + crown * (0.5 + 0.2 * sin(uT * 1.8));
  hot = crown * 0.22;`,
};

/** How each moves of itself, till it's told otherwise (`q`: at rest; `transformed`: where it's to be). */
const STIR: Record<PetKind, string> = {
  emberbear: '', rimehare: '', starowl: '', slatepangolin: '', umbercat: '', dawnfawn: '',
  skyray: `
  float span = abs(q.x);
  float beat = uT * 2.3 - span * 3.2 + q.z * 1.2;
  transformed.y += sin(beat) * span * span * 0.62 + 0.03 * sin(uT * 2.3 + 1.0) * (1.0 - span);
  float back = smoothstep(0.1, 0.6, -q.z) * (1.0 - smoothstep(0.1, 0.25, span));
  transformed.x += back * back * 0.13 * sin(uT * 1.7 + q.z * 5.0);
  transformed.y += back * back * 0.08 * sin(uT * 1.3 + q.z * 4.0);`,
  windsprite: `
  float reach = max(0.0, abs(q.x) - 0.05);
  float flap = sin(uT * 7.0 - reach * 4.0 + step(q.y, 0.52) * 0.8);
  transformed.z += wing * reach * (0.42 * flap - 0.12);
  transformed.x -= wing * q.x * (0.13 + 0.13 * flap);
  float hem = smoothstep(0.35, 0.0, q.y) * uAge;
  transformed.x += hem * 0.045 * sin(uT * 2.1 + q.y * 12.0);
  transformed.z += hem * 0.045 * cos(uT * 1.8 + q.y * 10.0);`,
};

const u = <T,>(value: T) => ({ value });
const v3c = (hex: string) => new THREE.Color(hex);

function bodyMaterial(kind: PetKind, map: THREE.Texture | null, own: Record<string, { value: unknown }>): THREE.MeshLambertMaterial {
  const way = WAYS[kind];
  const mat = new THREE.MeshLambertMaterial({ map, transparent: way.foot < 1 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = `attribute vec4 aSkin;\nuniform float uT, uAge;\nvarying vec3 vRest, vSide, vSkinN;\nvarying vec4 vBody;\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vRest = position;
  vBody = aSkin;
  vSkinN = normal;
  { vec3 q = position; float wing = aSkin.g; ${STIR[kind]} }`).replace('#include <project_vertex>', `#include <project_vertex>
  vSide = (vec4(-mvPosition.xyz, 0.0) * viewMatrix).xyz * mat3(modelMatrix);`);
    s.fragmentShader = `uniform float uT, uAge, uFlash;
uniform vec3 uGlow, uCore;
varying vec3 vRest, vSide, vSkinN;
varying vec4 vBody;
${NOISE.replace(/\bnoise\b/g, 'pNoise').replace(/\bhash\b/g, 'pHash')}
` + s.fragmentShader.replace('#include <emissivemap_fragment>', `{
  vec3 q = vRest, pV = normalize(vSide), skin = diffuseColor.rgb;
  vec3 c = pow(skin, vec3(0.4545));
  float thin = vBody.r, wing = vBody.g, sky = vBody.b;
  float lit = 0.0, hot = 0.0;
  ${LIVING[kind]}
  float side = 1.0 - abs(dot(normalize(vViewPosition), normal));
  // Lit from inside: by its own colours all over, by its light where it's thin and round its edges.
  float rim = side * side * side;
  float lift = ${(way.lift ?? 0).toFixed(2)};
  diffuseColor.rgb = skin * mix(0.5 + 0.5 * sky, 1.0, lift) * 0.92;
  totalEmissiveRadiance = skin * (0.06 + 0.16 * thin + 0.32 * lift) * mix(0.6 + 0.4 * sky, 1.0, lift)
    + uGlow * (lit * 0.7 + rim * (0.1 + 0.2 * uAge) + thin * (0.02 + 0.05 * uAge) * (0.85 + 0.15 * sin(uT * 1.4 + q.y * 5.0)))
    + uCore * hot * 0.75 + vec3(uFlash);
  ${way.foot < 1 ? `
  // ...and at its feet it's hardly there: it comes and goes, in wisps.
  float foot = q.y + 0.1 * (pNoise(vec2(q.x * 9.0 + q.z * 7.0, q.y * 8.0 - uT * 0.6), 512.0) - 0.5);
  float there = mix(${way.foot.toFixed(2)}, 1.0, smoothstep(0.0, 0.26, foot));
  diffuseColor.a *= there * mix(1.0, 0.62 + 0.3 * rim, wing);
  totalEmissiveRadiance += uGlow * (1.0 - there) * 0.5;` : ''}
}`);
  };
  mat.customProgramCacheKey = () => `legendstale-pet-${kind}`;
  return mat;
}

// ------------------------------------------------------------------------------------------------ what's in the air about it

/** How a mote goes (`k`: how far through its time, 0..1; `s`: its own numbers; `at`: from where on the body, then to where it
    is; `n`: the way out of the body there), how big it is and how it's turned; and what it looks like (`p`: -1..1; `a`). */
interface Air {
  rate: number;
  size: number;
  go: string;
  look: string;
  /** Lies over what's behind it, instead of adding to it. */
  laid?: boolean;
  /** The part of the body they come off (at rest). */
  off?: (y: number, z: number, x: number, thin: number) => boolean;
}
const DOT = 'a = pow(max(0.0, 1.0 - length(p)), 2.0); col = mix(uGlow, uCore, a);';
const AIR: Record<PetKind, Air> = {
  emberbear: {
    // Two in three are licks of flame, off its back; the rest, sparks that go on up.
    rate: 0.6, size: 0.05, off: (y, z, _x, thin) => y > 0.68 && (z < 0.32 || thin > 0.4),
    go: 'float lick = step(0.34, s.z); at += n * 0.03 + vec3(0.1 * sin(k * 7.0 + s.x * 40.0), mix(0.15 + k * (0.5 + 0.5 * s.y), 0.05 + 0.24 * k, lick), 0.1 * cos(k * 6.0 + s.y * 40.0) - 0.12 * lick) * mix(k, sqrt(k), lick); size *= mix((1.0 - 0.7 * k) * (0.4 + s.y), 2.6 * (0.6 + 0.7 * s.y) * (1.0 - 0.45 * k), lick); flat_ = mix(1.0, 0.62, lick); fade = mix(1.0, 0.62, lick);',
    look: 'float l = length(p); if (vS.z < 0.34) { a = pow(max(0.0, 1.0 - l), 2.0) * 1.2; col = mix(uGlow, uCore, a); } else { vec2 q = vec2(p.x + 0.22 * sin(p.y * 4.0 + vK * 9.0 + vS.x * 30.0) * (0.5 + 0.5 * p.y), p.y); float w = 0.75 * (1.0 - smoothstep(-0.5, 1.0, q.y)) * smoothstep(-1.0, -0.45, q.y); float m = pNoise(q * vec2(2.2, 1.6) - vec2(vS.y * 30.0, vK * 4.0), 256.0); a = smoothstep(w, w * 0.25, abs(q.x)) * smoothstep(0.02, 0.3, w) * smoothstep(0.15 + 0.4 * vK, 0.75, m + 0.25); col = mix(uGlow, uCore, smoothstep(0.35, 0.95, a) * (1.0 - vK)); }',
  },
  rimehare: {
    rate: 0.2, size: 0.06,
    go: 'at = vec3(sin(s.x * 6.283 + k * 1.4), 0.0, cos(s.x * 6.283 + k * 1.4)) * (0.35 + 0.45 * s.y); at.y = 1.15 - 1.15 * k + 0.05 * sin(k * 12.0 + s.z * 9.0); turn = k * 3.0 + s.w * 6.0; size *= 0.5 + s.z;',
    look: 'float ang = atan(p.y, p.x), l = length(p); float arm = abs(sin(ang * 3.0)); a = smoothstep(0.32, 0.0, arm * l * 1.6) * (1.0 - l) + smoothstep(0.3, 0.0, l) * 0.7; a = clamp(a, 0.0, 1.0); col = mix(uGlow, uCore, 0.6);',
  },
  skyray: {
    rate: 1.1, size: 0.1, off: (_y, _z, _x, thin) => thin > 0.15,
    go: 'at += n * 0.04 * k; turn = floor(s.x * 40.0 + floor(uT * 11.0) * 1.7); size *= 0.6 + s.z; fade = step(0.72, fract(s.w * 7.0 + floor(uT * 11.0) * 0.37));',
    look: 'float j = 0.0; j += 0.22 * sign(sin(p.x * 9.0 + 1.0)) * (0.5 - abs(fract(p.x * 1.43) - 0.5)); float d = abs(p.y - j * 1.6); a = (exp(-d * 26.0) + 0.35 * exp(-d * 6.0)) * (1.0 - p.x * p.x); col = mix(uGlow, uCore, exp(-d * 18.0));',
  },
  starowl: {
    rate: 0.16, size: 0.055,
    go: 'float r = 0.45 + 0.4 * s.y; float w = s.x * 6.283 + uT * (0.25 + 0.3 * s.z); at = vec3(sin(w) * r, 0.2 + 0.85 * s.z + 0.06 * sin(uT + s.w * 9.0), cos(w) * r); size *= (0.45 + 0.9 * s.w) * (0.7 + 0.3 * sin(uT * 3.0 + s.x * 60.0));',
    look: 'vec2 b = abs(p); a = exp(-(b.x * b.y) * 60.0) * pow(max(0.0, 1.0 - length(p)), 1.6); col = mix(uCore, uGlow, smoothstep(0.1, 0.8, length(p)));',
  },
  slatepangolin: {
    rate: 0.22, size: 0.05, off: (y) => y > 0.4,
    go: 'at += n * 0.12 * k + vec3(0.05 * sin(uT + s.x * 30.0), 0.35 * k, 0.05 * cos(uT + s.y * 30.0)); size *= 0.5 + s.z;',
    look: 'float d = abs(p.x) * 1.5 + abs(p.y); a = smoothstep(0.75, 0.55, d) * (0.65 + 0.35 * step(0.0, p.x)) + 0.4 * pow(max(0.0, 1.0 - length(p)), 2.0); col = mix(uGlow, uCore, step(0.0, p.x) * smoothstep(0.8, 0.5, d) * 0.7);',
  },
  windsprite: {
    rate: 0.26, size: 0.05,
    go: 'float w = s.x * 6.283 + k * (5.0 + 2.0 * s.y); float r = (0.5 + 0.3 * s.z) * (0.8 + 0.4 * k); at = vec3(sin(w) * r, -0.05 + 1.25 * k, cos(w) * r); turn = w * 2.0 + s.w * 6.0; size *= 0.5 + 0.7 * s.w; flat_ = 0.35 + 0.65 * abs(sin(k * 9.0 + s.y * 20.0));',
    look: 'float w = 0.62 * (1.0 - p.y * p.y) * (0.85 - 0.25 * p.y); a = smoothstep(w, w - 0.16, abs(p.x)) * (0.75 + 0.25 * smoothstep(0.0, 0.12, abs(p.x))); col = mix(uGlow, uCore, 0.55 + 0.45 * p.y); a *= 0.8;',
  },
  umbercat: {
    rate: 0.36, size: 0.24, laid: true, off: (y, z) => y < 0.3 || z < -0.35 || y > 0.7,
    go: 'at += n * 0.05 * k + vec3(0.08 * sin(k * 5.0 + s.x * 30.0), 0.32 * k, -0.22 * k + 0.05 * cos(k * 4.0)); size *= (0.45 + 0.9 * k) * (0.6 + 0.6 * s.z); turn = s.w * 6.0 + k * 1.5;',
    look: 'float l = length(p); float m = pNoise(p * 1.7 + vK * 1.3 + vS.x * 20.0, 256.0) * 0.6 + pNoise(p * 4.0 - vK * 2.0 + vS.y * 20.0, 256.0) * 0.4; a = smoothstep(1.0, 0.15, l + (m - 0.5) * 1.1) * 0.55; col = mix(vec3(0.05, 0.015, 0.1), uGlow, smoothstep(0.45, 0.8, m) * 0.6 * (1.0 - vK));',
  },
  dawnfawn: {
    rate: 0.18, size: 0.055,
    go: 'float w = s.x * 6.283 + 0.5 * sin(uT * 0.4 + s.y * 9.0); at = vec3(sin(w), 0.0, cos(w)) * (0.25 + 0.4 * s.y); at.y = 0.02 + 1.2 * k; at.x += 0.05 * sin(uT * 1.1 + s.z * 30.0); size *= (0.4 + 0.9 * s.w) * (0.75 + 0.25 * sin(uT * 2.2 + s.x * 50.0));',
    look: DOT,
  },
};

function motes(kind: PetKind, geo: THREE.BufferGeometry, n: number, own: Record<string, { value: unknown }>): THREE.Mesh {
  const air = AIR[kind];
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const skin = geo.getAttribute('aSkin');
  const from: number[] = [];
  for (let i = 0; i < pos.count; i++) if (!air.off || air.off(pos.getY(i), pos.getZ(i), pos.getX(i), skin.getX(i))) from.push(i);
  if (!from.length) for (let i = 0; i < pos.count; i++) from.push(i);
  const at = new Float32Array(n * 3);
  const out = new Float32Array(n * 3);
  const seed = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const r = (k: number) => (Math.abs(Math.sin((i + 1) * 12.9898 + k * 78.233)) * 43758.5453) % 1;
    const j = from[Math.floor(r(9) * from.length)];
    at.set([pos.getX(j), pos.getY(j), pos.getZ(j)], i * 3);
    out.set([nor.getX(j), nor.getY(j), nor.getZ(j)], i * 3);
    seed.set([r(1), r(2), r(3), r(4)], i * 4);
  }
  const quad = new THREE.PlaneGeometry(2, 2);
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.attributes.position);
  g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 3));
  g.setAttribute('aOut', new THREE.InstancedBufferAttribute(out, 3));
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  g.instanceCount = n;
  const laid: THREE.ShaderMaterialParameters = air.laid
    ? { blending: THREE.NormalBlending }
    : { blending: THREE.AdditiveBlending };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, ...laid,
    uniforms: own as Record<string, THREE.IUniform>,
    vertexShader: `
attribute vec3 aAt, aOut;
attribute vec4 aSeed;
uniform float uT, uAge;
varying vec2 vP;
varying float vK, vFade;
varying vec4 vS;
void main() {
  vec4 s = aSeed;
  vec3 at = aAt, n = aOut;
  float k = fract(s.w + s.x * 3.0 + uT * ${air.rate.toFixed(3)} * (0.7 + 0.6 * s.y));
  float size = ${air.size.toFixed(3)}, turn = 0.0, flat_ = 1.0, fade = 1.0;
  ${kind === 'skyray' ? `{ vec3 q = aAt, transformed = aAt; ${STIR.skyray} at = transformed; }` : ''}
  ${air.go}
  float c = cos(turn), d = sin(turn);
  vec2 q = position.xy * vec2(flat_, 1.0);
  q = vec2(q.x * c - q.y * d, q.x * d + q.y * c) * size * length(modelMatrix[1].xyz);
  vec4 mv = modelViewMatrix * vec4(at, 1.0);
  mv.xy += q;
  vP = position.xy; vK = k; vS = s;
  vFade = fade * smoothstep(0.0, 0.14, k) * smoothstep(1.0, 0.65, k);
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `
varying vec2 vP;
varying float vK, vFade;
varying vec4 vS;
uniform float uT, uAge;
uniform vec3 uGlow, uCore;
${NOISE.replace(/\bnoise\b/g, 'pNoise').replace(/\bhash\b/g, 'pHash')}
void main() {
  vec2 p = vP;
  float a = 0.0;
  vec3 col = uGlow;
  ${air.look}
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0) * vFade);
  #include <colorspace_fragment>
}`,
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.renderOrder = 7;
  return m;
}

/** What a grown one has besides (and a half-grown one a little of), if it has: flat, and lit. `up`: how high; `lies`: how it's
    turned; `r`: how big; drawn with `p` (-1..1). */
interface Sign {
  up: number;
  back: number;
  r: number;
  lies: readonly [number, number, number];
  young: boolean;
  look: string;
}
const SIGN: Partial<Record<PetKind, Sign>> = {
  // Frost, creeping out from under it.
  rimehare: {
    up: 0.012, back: 0, r: 1.05, lies: [-Math.PI / 2, 0, 0], young: true,
    look: 'float w = atan(p.y, p.x); float fern = abs(fract(w * 1.909859 + 0.18 * sin(l * 26.0)) - 0.5); float vein = smoothstep(0.1 * (1.0 - l), 0.0, fern) + 0.6 * smoothstep(0.05, 0.0, abs(fract(l * 7.0 - fern * 1.6) - 0.5)) * smoothstep(0.35, 0.1, fern); float reach = 0.78 + 0.08 * sin(uT * 0.8) + 0.16 * pNoise(vec2(w * 2.0 + 9.0, 3.0), 256.0); a = (vein * 0.75 + 0.2) * smoothstep(reach, reach - 0.4, l); col = mix(uGlow, uCore, vein * 0.6);',
  },
  // Two courses round it, one crossing the other, with a world on each.
  starowl: {
    up: 0.62, back: 0, r: 0.95, lies: [-Math.PI / 2 + 0.35, 0.18, 0], young: true,
    look: 'float ring = exp(-abs(l - 0.8) * 95.0) + 0.7 * exp(-abs(l - 0.62) * 110.0); vec2 b1 = vec2(cos(uT * 0.8), sin(uT * 0.8)) * 0.8, b2 = vec2(cos(-uT * 1.3 + 2.0), sin(-uT * 1.3 + 2.0)) * 0.62; float w = atan(p.y, p.x); float tick = 0.5 * step(0.94, cos(w * 24.0)) * smoothstep(0.045, 0.02, abs(l - 0.75)); float ball = smoothstep(0.052, 0.035, length(p - b1)) + smoothstep(0.036, 0.022, length(p - b2)); float halo = exp(-length(p - b1) * 22.0) + 0.7 * exp(-length(p - b2) * 28.0); a = ring * 0.95 + tick + ball + halo * 0.8; col = mix(uGlow, uCore, clamp(ring * 0.7 + ball + tick, 0.0, 1.0));',
  },
  // The sun it carries: its rays going slowly round, behind its antlers.
  dawnfawn: {
    up: 0.86, back: -0.02, r: 0.62, lies: [0, 0, 0], young: true,
    look: 'float w = atan(p.y, p.x) + uT * 0.12; float ray = pow(0.5 + 0.5 * cos(w * 12.0), 6.0) * (0.7 + 0.3 * sin(w * 5.0 + uT)) + 0.5 * pow(0.5 + 0.5 * cos(w * 12.0 + 3.14159), 18.0); a = ray * smoothstep(1.0, 0.35, l) * smoothstep(0.2, 0.42, l) * 0.55 + exp(-l * 3.4) * 0.5 * smoothstep(1.0, 0.6, l) + 0.5 * exp(-abs(l - 0.46) * 60.0); col = mix(uGlow, uCore, exp(-l * 2.5));',
  },
  // A slow ring of light in the ground it stands on.
  slatepangolin: {
    up: 0.012, back: -0.1, r: 1.35, lies: [-Math.PI / 2, 0, 0], young: false,
    look: 'float k = fract(uT * 0.27); float w = atan(p.y, p.x); float crack = pNoise(p * 7.0 + 20.0, 256.0); float line = smoothstep(0.045, 0.0, abs(crack - 0.5)) * smoothstep(0.95, 0.2, l); a = line * (0.25 + 1.2 * exp(-abs(l - k) * 9.0) * (1.0 - k)); col = mix(uGlow, uCore, exp(-abs(l - k) * 9.0) * 0.6);',
  },
  // The wind she stands in: three streams of it, winding up round her.
  windsprite: { up: 0, back: 0, r: 1, lies: [0, 0, 0], young: true, look: 'stream' },
};

function sign(kind: PetKind, own: Record<string, { value: unknown }>): THREE.Mesh | null {
  const me = SIGN[kind];
  if (!me) return null;
  const wound = me.look === 'stream';
  let geo: THREE.BufferGeometry;
  if (wound) {
    // Ribbons, laid out in the shader: `x` along, `y` across, `z` which.
    const [N, W] = [40, 3];
    const p = new Float32Array(W * (N + 1) * 2 * 3);
    const ix: number[] = [];
    for (let w = 0, o = 0; w < W; w++) for (let i = 0; i <= N; i++) for (const e of [-1, 1]) {
      p.set([i / N, e, w], o * 3);
      if (i < N && e < 0) ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
      o++;
    }
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geo.setIndex(ix);
  } else geo = new THREE.PlaneGeometry(2, 2);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: own as Record<string, THREE.IUniform>,
    vertexShader: wound ? `
uniform float uT, uAge;
varying vec2 vP;
varying float vW;
void main() {
  float k = position.x, w = position.z;
  float turn = w * 2.0944 + k * 5.6 + uT * (1.5 + 0.2 * w);
  float r = 0.32 + 0.26 * (1.0 - k) * (1.0 - k) + 0.1 * sin(k * 5.0 + uT + w * 2.0);
  vec3 at = vec3(sin(turn) * r, 0.02 + 1.12 * k + 0.05 * sin(uT * 1.3 + w * 4.0), cos(turn) * r);
  at.y += position.y * 0.042 * sin(k * 3.14159) * (0.7 + 0.3 * sin(k * 9.0 + uT * 2.0));
  vP = vec2(k, position.y); vW = w;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 1.0);
}` : 'varying vec2 vP;\nvoid main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
varying vec2 vP;
uniform float uT, uAge;
uniform vec3 uGlow, uCore;
${NOISE.replace(/\bnoise\b/g, 'pNoise').replace(/\bhash\b/g, 'pHash')}
${wound ? `varying float vW;
void main() {
  float grain = pNoise(vec2(vP.x * 7.0 - uT * 2.2 + vW * 9.0, vP.y * 2.4 + vW * 5.0), 256.0);
  float a = (1.0 - vP.y * vP.y) * smoothstep(0.0, 0.2, vP.x) * smoothstep(1.0, 0.7, vP.x) * (0.18 + 0.75 * smoothstep(0.35, 0.75, grain)) * 0.6;
  vec3 col = mix(uGlow, uCore, smoothstep(0.55, 0.8, grain) * 0.7);` : `void main() {
  vec2 p = vP;
  float l = length(p), a = 0.0;
  if (l > 1.0) discard;
  vec3 col = uGlow;
  ${me.look}`}
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0) * (0.3 + 0.7 * uAge));
  #include <colorspace_fragment>
}`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(0, me.up, me.back);
  m.rotation.set(...me.lies);
  m.scale.setScalar(me.r);
  m.frustumCulled = false;
  m.renderOrder = 6;
  return m;
}

export interface PetView {
  /** Its feet at 0, facing +z, at its own size. */
  obj: THREE.Group;
  kind: PetKind;
  age: PetAge;
  body: PetBody;
  /** Every frame. `flash`: 0..1, struck, or called. */
  update(dt: number, told: PetTold, flash?: number): void;
  dispose(): void;
}

/** What's see-through is drawn after what isn't, or there'd be nothing to see through it. */
function wingsLast(geo: THREE.BufferGeometry) {
  const skin = geo.getAttribute('aSkin');
  const ix = geo.index!;
  const [solid, wings]: [number[], number[]] = [[], []];
  for (let i = 0; i < ix.count; i += 3) {
    const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)];
    (skin.getY(t[0]) + skin.getY(t[1]) + skin.getY(t[2]) > 1.5 ? wings : solid).push(...t);
  }
  geo.setIndex([...solid, ...wings]);
}

/** The model as drawn: its points plain numbers, where they are at rest; and its bones, if it has any. */
function fleshOf(name: ModelName): { geo: THREE.BufferGeometry; map: THREE.Texture | null; hung: THREE.Object3D | null; bones: THREE.Bone[] } | null {
  const gltf = modelNow(name);
  if (!gltf) return null;
  let src = null as THREE.SkinnedMesh | null;
  const hung = cloneSkinned(gltf.scene);
  hung.updateMatrixWorld(true);
  hung.traverse((o) => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) src ??= o as THREE.SkinnedMesh;
  });
  if (!src) {
    const got = solid(name);
    return got && { ...got, hung: null, bones: [] };
  }
  const { skeleton, geometry, material } = src;
  const geo = geometry.clone();
  const n = geo.getAttribute('position').count;
  const at = new Float32Array(n * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) src.applyBoneTransform(i, v.fromBufferAttribute(geometry.getAttribute('position'), i)).applyMatrix4(src.matrixWorld).toArray(at, i * 3);
  geo.setAttribute('position', new THREE.BufferAttribute(at, 3));
  src.removeFromParent();
  return { geo, map: (material as THREE.MeshStandardMaterial).map ?? null, hung, bones: skeleton.bones };
}

export async function makePet(kind: PetKind, age: PetAge): Promise<PetView | null> {
  await loadModel(petModel(kind, age));
  const got = fleshOf(petModel(kind, age));
  if (!got) return null;
  const { geo, map, hung, bones } = got;
  if (geo.hasAttribute('color')) {
    geo.setAttribute('aSkin', geo.getAttribute('color'));
    geo.deleteAttribute('color');
  }
  if (kind === 'windsprite') wingsLast(geo);
  const i = PET_AGES.indexOf(age);
  const way = WAYS[kind];
  const own = { uT: u(0), uAge: u([0.25, 0.6, 1][i]), uFlash: u(0), uGlow: u(v3c(way.glow)), uCore: u(v3c(way.core)) };
  const obj = new THREE.Group();
  const whole = new THREE.Group();
  const mat = bodyMaterial(kind, map, own);
  let flesh: THREE.Mesh;
  if (hung) {
    const m = new THREE.SkinnedMesh(geo, mat);
    whole.add(hung, m);
    whole.updateMatrixWorld(true);
    m.bind(new THREE.Skeleton(bones), new THREE.Matrix4());
    flesh = m;
  } else whole.add((flesh = new THREE.Mesh(geo, mat)));
  flesh.castShadow = true;
  flesh.frustumCulled = false;
  obj.add(whole);
  obj.updateMatrixWorld(true);
  const body = new PetBody(kind, age, whole, bones, PET_SIZE[kind][i]);
  const air = motes(kind, geo, way.motes[i], own);
  const its = i === 2 || (i === 1 && SIGN[kind]?.young) ? sign(kind, own) : null;
  obj.add(air);
  if (its) obj.add(its);
  obj.scale.setScalar(PET_SIZE[kind][i]);
  return {
    obj, kind, age, body,
    update(dt, told, flash = 0) {
      own.uT.value += dt;
      own.uFlash.value = flash;
      body.update(dt, told);
    },
    dispose() {
      for (const m of [flesh, air, its]) {
        m?.geometry.dispose();
        (m?.material as THREE.Material | undefined)?.dispose();
      }
      (flesh as THREE.SkinnedMesh).skeleton?.dispose();
    },
  };
}

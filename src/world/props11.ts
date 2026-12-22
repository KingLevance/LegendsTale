// What Black Pyre and Genesis (spellcuts7.ts) are made of: fire that's black at its heart and burns only along its edges,
// the land gone the same way, a black sun with a ring of fire about it; and a sky with everything still to come in it, a
// galaxy, a new star and its worlds, the end of the star, and what comes down of it. See cutaway.ts for what each
// kind's numbers mean. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import { ground, type PropKind } from './cutaway';
import { FALLS, meteorAt, RAIN } from './meteors';
import { CRACK, NOISE } from './noise';
import type { Look } from './props2';
import { LAID, screen } from './props7';
import { FLAT_VERT, ON_GROUND, sheet } from './props8';

export function lookFor11(kind: PropKind): Look | null {
  if (kind === 'pyre') return pyre();
  if (kind === 'blackland') return blackland();
  if (kind === 'blacksun') return blacksun();
  if (kind === 'umbra') return umbra();
  if (kind === 'cosmos') return cosmos();
  if (kind === 'galaxy') return galaxy();
  if (kind === 'newstar') return newstar();
  if (kind === 'world') return world();
  if (kind === 'orbit') return orbit();
  if (kind === 'nova') return nova();
  if (kind === 'meteors') return meteors();
  if (kind === 'willow') return willow();
  return null;
}

const a1 = new THREE.Vector3();
const q1 = new THREE.Quaternion();
const TO_EYE = `
varying vec2 vUv;
uniform float uSize;
void main() { vUv = uv * 2.0 - 1.0; vec4 c = viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * 2.0 * uSize; gl_Position = projectionMatrix * c; }`;
const card = () => new THREE.PlaneGeometry(1, 1);
const numbered = <G extends THREE.BufferGeometry>(g: G, n: number) => g.setAttribute('aN', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n }, (_, i) => i), 1)) as G;

// ---------------------------------------------------------------------------------------------------------------------
// Black fire.

const FLAMES = new THREE.CylinderGeometry(1, 1, 1, 56, 26, true).translate(0, 0.5, 0);

function pyre(): Look {
  const g = new THREE.Group();
  const uniforms = { uT: { value: 0 }, uA: { value: 1 }, uH: { value: 1 }, uR: { value: 1 }, uWall: { value: 0 }, uSeed: { value: 0 }, uC: { value: new THREE.Color() } };
  const make = (side: THREE.Side, order: number) => {
    const mat = new THREE.ShaderMaterial({
      ...LAID,
      side,
      uniforms,
      vertexShader: `
uniform float uT, uH, uR, uWall, uSeed;
varying vec2 vUv;
varying float vFoot, vFace;
void main() {
  vUv = uv;
  float v = uv.y, a = uv.x * 6.2831853;
  // A pyre narrows to a tip that sways; a wall stands up straight, and flares a little at the top.
  float wide = mix(mix(1.0, 0.1, pow(v, 0.75)) * (1.0 + 0.1 * sin(a * 3.0 + v * 7.0 - uT * 6.0 + uSeed)), 1.0 + 0.12 * v, uWall);
  float sink = min(0.8 + 0.12 * uR, uH * 0.12);
  vec3 p = vec3(sin(a) * wide * uR, v * (uH + sink) - sink, cos(a) * wide * uR);
  float sway = (1.0 - uWall) * v * v * uR * 0.5;
  p.x += sin(uT * 2.3 + uSeed + v * 4.0) * sway;
  p.z += cos(uT * 1.9 + uSeed * 1.7 + v * 3.0) * sway;
  vFoot = v;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vec3 look = cameraPosition - w.xyz;
  vFace = abs(dot(normalize(vec2(sin(a), cos(a))), normalize(look.xz)));
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
      fragmentShader: `
varying vec2 vUv;
varying float vFoot, vFace;
uniform float uT, uA, uH, uR, uSeed;
uniform vec3 uC;
${NOISE}
void main() {
  // Tongues: so many round it that each is about as broad as a man, whatever its size.
  float many = max(6.0, floor(uR * 4.2));
  float tall = clamp(uH / max(uR, 0.2) * 0.62, 1.3, 7.0);
  float rise = uT * (1.4 + 1.6 / max(uH * 0.4, 0.6));
  // (Bent as they rise, so none goes straight up.)
  float u = vUv.x * many + 1.1 * (noise(vec2(3.0 + uSeed, vFoot * tall * 1.4 - rise * 0.8), 4096.0) - 0.5);
  float n = 0.62 * noise(vec2(u + 0.0, vFoot * tall - rise + uSeed), many) + 0.38 * noise(vec2(u * 2.0 + 3.0, vFoot * tall * 2.3 - rise * 1.9 + uSeed), many * 2.0);
  // (Its outline is as ragged as its top: thinner toward where it turns away.)
  float side = 1.0 - smoothstep(0.0, 0.62, vFace);
  float f = n * 1.45 + 0.1 - pow(vFoot, 0.85) * 1.12 - side * side * (0.45 + 0.5 * vFoot);
  if (f < 0.0) discard;
  // Its edge burns; behind the edge it's darker than what's behind it; a few veins of the light run up through it.
  float edge = 1.0 - smoothstep(0.02, 0.2, f);
  float line = 1.0 - smoothstep(0.0, 0.06, f);
  // (And inside it tongues of the light, long and thin, going up and gone.)
  float lick = noise(vec2(u * 2.0 + 9.0, vFoot * tall * 0.9 - rise * 1.5 + uSeed * 2.0), many * 2.0);
  float lick2 = noise(vec2(u * 4.0 + 3.0, vFoot * tall * 1.6 - rise * 2.2 - uSeed), many * 4.0);
  float vein = pow(smoothstep(0.42, 0.95, 0.6 * lick + 0.4 * lick2), 1.4) * (0.35 + 0.75 * vFoot) * 1.1;
  vec3 col = vec3(0.035, 0.012, 0.065);
  col += uC * (edge * 0.95 + vein);
  col = mix(col, mix(uC, vec3(1.0), 0.72), line);
  float low = smoothstep(0.0, 0.1, vFoot);
  col += uC * (1.0 - low) * 0.5;
  float al = uA * smoothstep(0.0, 0.025, f);
  gl_FragColor = vec4(col * al, al * mix(0.96, 0.35, edge * 0.7));
}`,
    });
    const m = new THREE.Mesh(FLAMES, mat);
    m.frustumCulled = false;
    m.renderOrder = order;
    g.add(m);
  };
  make(THREE.BackSide, 3);
  make(THREE.FrontSide, 4);
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01 && pr.h > 0.02 && pr.r > 0.02;
      g.position.set(pr.x, pr.y, pr.z);
      uniforms.uT.value = t;
      uniforms.uA.value = pr.a;
      uniforms.uH.value = pr.h;
      uniforms.uR.value = pr.r;
      uniforms.uWall.value = pr.k;
      uniforms.uSeed.value = pr.m * 7.31;
      screen(uniforms.uC, pr.color);
    },
  };
}

function blackland(): Look {
  const mat = new THREE.ShaderMaterial({
    ...ON_GROUND,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uTo: { value: 1 }, uHot: { value: 1 }, uR: { value: 1 }, uC: { value: new THREE.Color() } },
    vertexShader: FLAT_VERT,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uTo, uHot, uR;
uniform vec3 uC;
${NOISE}
${CRACK}
void main() {
  float r = length(vUv);
  vec2 q = vUv * uR;
  vec2 way = vUv / max(r, 0.001);
  float lick = noise(way * 5.0 + vec2(uT * 0.9, -uT * 0.6), 4096.0) * 0.6 + noise(way * 13.0 - uT * 1.4, 4096.0) * 0.4;
  float to = uTo * (0.86 + 0.16 * lick);
  if (r > to) discard;
  float in_ = (to - r) * uR;
  // The front of it, a line of fire; behind that the ground burnt black, and split, with the fire still down in the cracks.
  float front = exp(-in_ * 1.5) * (0.6 + 0.4 * lick);
  vec2 bent = q + 2.6 * (vec2(noise(q * 0.45, 4096.0), noise(q * 0.45 + 31.0, 4096.0)) - 0.5) + 0.7 * (vec2(noise(q * 1.7 + 5.0, 4096.0), noise(q * 1.7 + 43.0, 4096.0)) - 0.5);
  float c = min(crack(bent * 0.34 + 3.0), 0.16 + 0.9 * crack(bent * 0.9 + 17.0));
  float beat = 0.12 + 1.1 * smoothstep(0.3, 0.7, noise(q * 0.3 + vec2(uT * 0.3, -uT * 0.2), 4096.0));
  float split = (1.0 - smoothstep(0.0, 0.11, c)) * beat;
  float glow = (1.0 - smoothstep(0.0, 0.5, c)) * beat;
  vec3 col = vec3(0.03, 0.014, 0.045) * (0.7 + 0.6 * noise(q * 2.2, 4096.0));
  col += uC * glow * 0.45 * uHot;
  col = mix(col, mix(uC, vec3(1.0), 0.6), split * uHot * 0.9);
  col += mix(uC, vec3(1.0), 0.45) * front * (0.35 + 0.65 * step(uTo, 0.999)) * uHot;
  float al = uA * smoothstep(0.0, 0.8, in_ + front) * 0.93;
  gl_FragColor = vec4(col * al, al);
}`,
  });
  const s = sheet(26, 64, 1.0);
  const m = new THREE.Mesh(s.geo, mat);
  m.frustumCulled = false;
  m.renderOrder = 0;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.h > 0.01;
      if (!m.visible) return;
      s.lay(pr.x, pr.z, pr.r, t, 0.07);
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uTo.value = pr.h;
      u.uHot.value = pr.k;
      u.uR.value = pr.r;
      screen(u.uC, pr.color);
    },
  };
}

/** The light a black sun bends round it: a ring close about it, and a disc of fire lying nearly edge on, its near side
    crossing in front and its far side seen lifted over the top and under the bottom. */
function blacksun(): Look {
  const WIDE = 5.2;
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uSize: { value: 1 }, uDisc: { value: 1 }, uGlow: { value: 1 }, uRoll: { value: 0 }, uC: { value: new THREE.Color() } },
    vertexShader: TO_EYE,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uDisc, uGlow, uRoll;
uniform vec3 uC;
${NOISE}
float streaks(float r, float a) {
  // (Round and round, faster the nearer in.)
  float w = a + uT * 5.0 / (0.6 + r);
  vec2 q = vec2(cos(w), sin(w));
  return 0.35 + 0.65 * noise(q * 2.2 + r * 5.5, 4096.0) * (0.55 + 0.9 * noise(vec2(r * 17.0, uT * 0.6), 4096.0));
}
void main() {
  float cr = cos(uRoll), sr = sin(uRoll);
  vec2 p = mat2(cr, -sr, sr, cr) * vUv * ${WIDE.toFixed(1)};
  float d = length(p), a = atan(p.y, p.x);
  float hole = 1.0 - smoothstep(0.985, 1.015, d);
  vec3 white = mix(uC, vec3(1.0), 0.86);
  vec3 light = vec3(0.0);
  float solid = hole;
  // Streamers thrown off it, and the glow about it.
  vec2 way = p / max(d, 0.001);
  float ray = noise(way * 3.2 + vec2(uT * 0.25, 0.0), 4096.0) * noise(way * 8.0 - uT * 0.3, 4096.0);
  float out_ = max(0.0, d - 1.0);
  light += uC * (exp(-out_ * 2.1) * 0.55 + exp(-out_ * 0.85) * ray * 1.15) * uGlow * (1.0 - hole);
  // The ring close about it.
  light += white * exp(-pow((d - 1.05) * 22.0, 2.0)) * 1.3 * uGlow;
  // The far side of the disc, bent up over it and under it.
  float bent = smoothstep(1.06, 1.2, d) * (1.0 - smoothstep(1.35, 1.95, d));
  light += mix(white, uC, smoothstep(1.1, 1.8, d)) * bent * streaks(d, a) * (0.35 + 0.65 * abs(way.y)) * uDisc;
  // The near side, across the front.
  float e = length(vec2(p.x, p.y / 0.13));
  float disc = smoothstep(1.35, 1.6, e) * (1.0 - smoothstep(2.6, 4.9, e));
  float near = p.y < 0.0 ? 1.0 : 1.0 - smoothstep(0.98, 1.06, 2.05 - d);
  float str = streaks(e * 0.6, atan(p.y / 0.13, p.x));
  vec3 fire = mix(white, uC, smoothstep(1.6, 3.4, e)) * disc * str * (1.5 + 0.5 * way.x) * uDisc * near;
  light += fire;
  solid = max(solid * (1.0 - min(1.0, disc * near * uDisc)), min(1.0, disc * near * uDisc * 0.55));
  float rim = 1.0 - smoothstep(${(WIDE * 0.8).toFixed(2)}, ${WIDE.toFixed(1)}, d);
  gl_FragColor = vec4(light * uA * rim, solid * uA);
}`,
  });
  const m = new THREE.Mesh(card(), mat);
  m.frustumCulled = false;
  m.renderOrder = 5;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.r > 0.01;
      m.position.set(pr.x, pr.y, pr.z);
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uSize.value = pr.r * WIDE;
      u.uDisc.value = pr.k;
      u.uGlow.value = pr.h;
      u.uRoll.value = pr.m;
      screen(u.uC, pr.color);
    },
  };
}

function umbra(): Look {
  const uniforms = { uT: { value: 0 }, uA: { value: 1 }, uGone: { value: 0 }, uC: { value: new THREE.Color() } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.FrontSide,
    uniforms,
    vertexShader: `
uniform float uT;
varying vec3 vP, vN, vV;
${NOISE}
void main() {
  vP = position;
  float b = noise(position.xz * 3.0 + position.y * 2.0 + uT * 0.7, 4096.0);
  vec4 w = modelMatrix * vec4(position * (0.93 + 0.14 * b), 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = cameraPosition - w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`,
    fragmentShader: `
varying vec3 vP, vN, vV;
uniform float uT, uA, uGone;
uniform vec3 uC;
${NOISE}
void main() {
  float a = atan(vP.x, vP.z);
  vec2 q = vec2(cos(a), sin(a)) * (2.4 - 1.2 * vP.y) + vec2(0.0, vP.y * 3.0 - uT * 1.5);
  float n = 0.6 * noise(q * 1.7, 4096.0) + 0.4 * noise(q * 4.3 + 7.0, 4096.0);
  // (It goes from the top down, eaten through.)
  float left = n * 0.8 + 0.25 + (1.0 - vP.y) * 0.45 - uGone * 1.6;
  if (left < 0.0) discard;
  float lip = (1.0 - smoothstep(0.0, 0.09, left)) * step(0.01, uGone);
  float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
  float up_ = noise(vec2(cos(a), sin(a)) * 9.0 + vec2(vP.y * 1.5, -vP.y * 2.6 + uT * 3.4), 4096.0) * 0.6 + noise(vec2(sin(a), cos(a)) * 21.0 + vP.y * 3.0 - uT * 4.0, 4096.0) * 0.4;
  float vein = smoothstep(0.5, 0.85, up_);
  vec3 col = vec3(0.025, 0.008, 0.05) + uC * (vein * 0.75 + rim * 0.85);
  col = mix(col, mix(uC, vec3(1.0), 0.75), max(lip, vein * vein * 0.45));
  col += mix(uC, vec3(1.0), 0.6) * pow(rim, 3.0);
  gl_FragColor = vec4(col * uA, uA);
}`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 22, 0, Math.PI * 2, 0, Math.PI * 0.56), mat);
  m.frustumCulled = false;
  m.renderOrder = 5;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.r > 0.01;
      m.position.set(pr.x, pr.y, pr.z);
      m.scale.setScalar(pr.r);
      uniforms.uT.value = t;
      uniforms.uA.value = pr.a;
      uniforms.uGone.value = pr.h;
      screen(uniforms.uC, pr.color);
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The sky, and what's in it.

function cosmos(): Look {
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.BackSide,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uOpen: { value: 0 }, uGold: { value: 0 }, uTurn: { value: 0 }, uFrom: { value: new THREE.Vector3(0, 1, 0) } },
    vertexShader: `
varying vec3 vD;
// (As far off as anything's drawn, however near that is.)
void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 40.0, 1.0); gl_Position.z = gl_Position.w * 0.99995; }`,
    fragmentShader: `
varying vec3 vD;
uniform float uT, uA, uOpen, uGold, uTurn;
uniform vec3 uFrom;
${NOISE}
vec3 stars(vec2 q, float many, float size) {
  vec2 i = floor(q * many), f = fract(q * many) - 0.5;
  float h = hash(i + 11.0);
  if (h < 0.62) return vec3(0.0);
  vec2 at = (vec2(hash(i + 3.0), hash(i + 29.0)) - 0.5) * 0.7;
  vec2 d = f - at;
  float big = pow((h - 0.62) / 0.38, 3.0);
  float s = exp(-dot(d, d) * (900.0 - 560.0 * big) / size) * (0.4 + 0.9 * big);
  s += big * 0.35 * (exp(-abs(d.x) * 60.0 - abs(d.y) * 9.0) + exp(-abs(d.y) * 60.0 - abs(d.x) * 9.0)) * step(0.85, big);
  s *= 0.75 + 0.25 * sin(uT * (2.0 + 5.0 * hash(i)) + h * 40.0);
  return mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.86, 0.66), hash(i + 51.0)) * s;
}
void main() {
  vec3 d = normalize(vD);
  // How far it has unfolded, from where it broke out.
  float away = acos(clamp(dot(d, uFrom), -1.0, 1.0)) / 3.1416;
  float cu = cos(uTurn), su = sin(uTurn);
  vec2 q = mat2(cu, -su, su, cu) * d.xz / (0.62 + max(d.y, -0.32));
  float w1 = noise(q * 1.3 + 4.0 + uT * 0.012, 4096.0);
  float w2 = noise(q * 1.7 + 19.0 - uT * 0.015, 4096.0);
  vec2 p = q + (vec2(w1, w2) - 0.5) * 1.5;
  float n = 0.48 * noise(p * 1.9 + 9.0, 4096.0) + 0.27 * noise(p * 4.3, 4096.0) + 0.15 * noise(p * 10.0 + 3.0, 4096.0) + 0.1 * noise(p * 23.0 + 13.0, 4096.0);
  float open = 1.0 - smoothstep(uOpen * 1.15 - 0.16, uOpen * 1.15, away + (n - 0.5) * 0.22);
  float rim = exp(-pow((away + (n - 0.5) * 0.22 - uOpen * 1.15 + 0.06) * 16.0, 2.0)) * (1.0 - smoothstep(0.75, 1.0, uOpen));
  // Its clouds: a bright river of them across the sky, thin elsewhere; dust in front.
  float river = exp(-pow((q.x * 0.55 + q.y * 0.35 + 0.35 * (w1 - 0.5)) * 1.7, 2.0));
  float cloud = smoothstep(0.36, 0.86, n) * (0.35 + 1.0 * river);
  float dust = smoothstep(0.5, 0.68, noise(p * 2.7 + 31.0, 4096.0)) * river;
  vec3 hue = mix(vec3(0.34, 0.16, 0.95), vec3(0.95, 0.24, 0.62), smoothstep(0.35, 0.65, w2));
  hue = mix(hue, vec3(0.16, 0.56, 0.95), smoothstep(0.56, 0.78, w1) * 0.8);
  hue = mix(hue, vec3(1.0, 0.62, 0.2), uGold * 0.85);
  vec3 col = vec3(0.012, 0.008, 0.035) + hue * 0.1 * river;
  col += hue * cloud * 1.05;
  col += mix(hue, vec3(1.0, 0.93, 0.86), 0.6) * pow(cloud, 3.0) * 0.55;
  col = 0.9 * (1.0 - exp(-col * 1.15)); // (never burnt out to white)
  col *= 1.0 - 0.72 * dust;
  col += (stars(q, 17.0, 1.0) + stars(q + 5.0, 42.0, 1.6) * 0.8) * (1.0 - 0.6 * dust);
  col = col * open + mix(hue, vec3(1.0), 0.65) * rim * 1.4;
  float a = uA * max(open, min(1.0, rim));
  gl_FragColor = vec4(col * uA, a);
}`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat);
  m.frustumCulled = false;
  m.renderOrder = -8;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.h > 0.001;
      m.layers.set(0); // (not in the glow: the whole sky would bloom)
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uOpen.value = pr.h;
      u.uGold.value = pr.k;
      u.uTurn.value = pr.m;
      (u.uFrom.value as THREE.Vector3).set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z).normalize();
    },
  };
}

const PLATE_VERT = `
varying vec2 vUv;
void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * 2.0, 1.0); }`;

function galaxy(): Look {
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uTurn: { value: 0 }, uWind: { value: 0 }, uGold: { value: 0 } },
    vertexShader: PLATE_VERT,
    fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uTurn, uWind, uGold;
${NOISE}
void main() {
  float r = length(vUv);
  if (r > 1.0) discard;
  float a = atan(vUv.y, vUv.x);
  // Two great arms and two lesser, wound tighter and tighter as it's drawn in.
  float wound = log(r + 0.05) * (5.2 + 7.0 * uWind) - uTurn;
  vec2 lane = vec2(cos(a + wound * 0.5), sin(a + wound * 0.5));
  float rag = noise(vUv * 6.0 + lane * 1.4, 4096.0) - 0.5;
  float arms = pow(0.5 + 0.5 * cos(a * 2.0 + wound + rag * 1.9), 2.6);
  float thin = pow(0.5 + 0.5 * cos(a * 2.0 + wound + 2.6 + rag * 2.4), 6.0) * 0.45;
  float fall = exp(-r * 2.5) * (1.0 - smoothstep(0.72, 1.0, r));
  // The clumps and stars in them turn with them.
  float st = -uTurn * 0.5;
  vec2 q = mat2(cos(st), -sin(st), sin(st), cos(st)) * vUv;
  float clump = 0.35 + 1.1 * noise(q * 11.0, 4096.0) * noise(q * 27.0 + 5.0, 4096.0) * 1.8;
  float light = (arms + thin) * fall * clump;
  float dust = pow(0.5 + 0.5 * cos(a * 2.0 + wound + 0.95 + rag * 1.6), 7.0) * smoothstep(0.08, 0.2, r) * fall;
  vec2 i = floor(q * 70.0), f = fract(q * 70.0) - 0.5;
  float h = hash(i + 7.0);
  float star = step(0.8, h) * exp(-dot(f, f) * 40.0) * (0.3 + arms) * (1.0 - smoothstep(0.6, 0.98, r)) * (0.7 + 0.3 * sin(uT * 6.0 + h * 60.0));
  float core = exp(-r * r * 190.0) * 1.6 + exp(-r * 11.0) * 1.15;
  vec3 warm = vec3(1.0, 0.86, 0.6);
  vec3 arm = mix(vec3(0.45, 0.42, 1.0), vec3(1.0, 0.36, 0.72), smoothstep(0.46, 0.72, noise(q * 5.0 + 2.0, 4096.0)));
  arm = mix(arm, vec3(1.0, 0.7, 0.3), uGold);
  vec3 col = mix(arm, warm, smoothstep(0.35, 0.02, r)) * light * 3.6 + warm * core + vec3(0.95, 0.96, 1.0) * star * 0.9;
  col *= 1.0 - 0.55 * clamp(dust * 2.2, 0.0, 1.0);
  gl_FragColor = vec4(col * uA, clamp((light + core) * 0.7 + dust, 0.0, 0.85) * uA);
}`,
  });
  const m = new THREE.Mesh(card(), mat);
  m.frustumCulled = false;
  m.renderOrder = -7;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01;
      m.position.set(pr.x, pr.y, pr.z);
      m.quaternion.copy(q1.setFromUnitVectors(a1.set(0, 0, 1), new THREE.Vector3(pr.nx, pr.ny, pr.nz).normalize()));
      m.scale.setScalar(pr.r);
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uTurn.value = pr.m;
      u.uWind.value = pr.k;
      u.uGold.value = pr.h;
    },
  };
}

function newstar(): Look {
  const WIDE = 4.4;
  const uniforms = { uT: { value: 0 }, uA: { value: 1 }, uOld: { value: 0 }, uGlow: { value: 1 }, uSize: { value: 1 } };
  const TINT = `
vec3 tint(float k) { return mix(vec3(1.0, 0.72, 0.24), vec3(1.0, 0.2, 0.06), k); }`;
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(1, 36, 24),
    new THREE.ShaderMaterial({
      ...LAID,
      depthWrite: true,
      side: THREE.FrontSide,
      uniforms,
      vertexShader: `
varying vec3 vN, vV, vP;
void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `
varying vec3 vN, vV, vP;
uniform float uT, uA, uOld;
${NOISE}
${TINT}
void main() {
  float f = max(0.0, dot(normalize(vN), normalize(vV)));
  vec2 q = vP.xy * 3.0 + vP.z * vec2(2.1, -1.7);
  float w = noise(q + uT * 0.35, 4096.0);
  float n = 0.6 * noise(q * 1.8 + w * 2.0 - uT * 0.3, 4096.0) + 0.4 * noise(q * 5.0 - w * 2.0 + uT * 0.5, 4096.0);
  // Boiling: bright grains, darker between; and dark spots, more of them the older it is.
  vec3 c = tint(uOld);
  vec3 col = mix(c * mix(0.8, 0.4, uOld), mix(c, vec3(1.0, 0.97, 0.86), 0.85 - 0.4 * uOld), smoothstep(0.3, 0.72, n));
  col = mix(col, vec3(1.0, 0.95, 0.82), pow(1.0 - f, 2.2) * (0.75 - 0.35 * uOld));
  col *= 1.0 - (0.12 + 0.6 * uOld) * (1.0 - smoothstep(0.2, 0.36, n));
  gl_FragColor = vec4(col * uA, uA);
}`,
    }),
  );
  const halo = new THREE.Mesh(
    card(),
    new THREE.ShaderMaterial({
      ...LAID,
      uniforms,
      vertexShader: TO_EYE,
      fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uOld, uGlow;
${NOISE}
${TINT}
void main() {
  vec2 p = vUv * ${WIDE.toFixed(1)};
  float d = length(p);
  vec2 way = p / max(d, 0.001);
  float out_ = max(0.0, d - 0.96);
  float ray = 0.35 + 1.0 * noise(way * 4.0 + uT * 0.16, 4096.0) * noise(way * 11.0 - uT * 0.2, 4096.0) * 2.0;
  float tongue = noise(way * 6.0 + vec2(uT * 0.5, -uT * 0.3), 4096.0);
  float prom = 1.0 - smoothstep(0.0, 0.05 + 0.24 * tongue * tongue, out_);
  vec3 c = tint(uOld);
  vec3 col = c * (exp(-out_ * 1.9) * 0.75 + exp(-out_ * 1.05) * ray * 0.55) + mix(c, vec3(1.0), 0.55) * prom * 0.8;
  float rim = 1.0 - smoothstep(${(WIDE * 0.7).toFixed(2)}, ${WIDE.toFixed(1)}, d);
  gl_FragColor = vec4(col * uA * uGlow * rim, 0.0);
}`,
    }),
  );
  ball.renderOrder = 4;
  halo.renderOrder = 3;
  ball.frustumCulled = halo.frustumCulled = false;
  const g = new THREE.Group();
  g.add(halo, ball);
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01 && pr.r > 0.004;
      g.position.set(pr.x, pr.y, pr.z);
      ball.scale.setScalar(pr.r);
      ball.rotation.y = t * 0.2;
      uniforms.uT.value = t;
      uniforms.uA.value = pr.a;
      uniforms.uOld.value = pr.k;
      uniforms.uGlow.value = pr.h;
      uniforms.uSize.value = pr.r * WIDE;
    },
  };
}

function world(): Look {
  const mat = new THREE.ShaderMaterial({
    fog: false,
    transparent: true,
    uniforms: { uA: { value: 1 }, uKind: { value: 0 }, uSun: { value: new THREE.Vector3() }, uT: { value: 0 } },
    vertexShader: `
varying vec3 vN, vV, vP, vW;
void main() { vP = position; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
varying vec3 vN, vV, vP, vW;
uniform float uA, uKind, uT;
uniform vec3 uSun;
${NOISE}
void main() {
  vec3 n = normalize(vN), v = normalize(vV), s = normalize(uSun - vW);
  vec2 q = vP.xy * 2.1 + vP.z * vec2(1.7, -1.3) + uKind * 9.0;
  float a = 0.6 * noise(q * 1.3, 4096.0) + 0.4 * noise(q * 3.7, 4096.0);
  float cloud = smoothstep(0.55, 0.72, 0.6 * noise(q * 2.2 + 40.0 + uT * 0.05, 4096.0) + 0.4 * noise(q * 6.0 + 11.0, 4096.0));
  vec3 col, air;
  if (uKind < 0.5) {
    // Seas, green land, sand along the shore, snow at the ends, cloud over it.
    col = a < 0.5 ? mix(vec3(0.05, 0.22, 0.6), vec3(0.12, 0.55, 0.85), smoothstep(0.34, 0.5, a)) : mix(vec3(0.85, 0.78, 0.5), vec3(0.2, 0.56, 0.22), smoothstep(0.5, 0.545, a));
    col = mix(col, vec3(0.95, 0.98, 1.0), smoothstep(0.76, 0.86, abs(vP.y) + 0.12 * a));
    col = mix(col, vec3(1.0), cloud * 0.85);
    air = vec3(0.45, 0.75, 1.0);
  } else if (uKind < 1.5) {
    float b = vP.y * 7.0 + (a - 0.5) * 1.1;
    col = mix(vec3(0.82, 0.55, 0.32), vec3(0.98, 0.87, 0.68), 0.5 + 0.5 * sin(b * 2.3) * cos(b * 0.9));
    float eye = length((vP.xy - vec2(0.35, -0.25)) * vec2(1.0, 1.9));
    col = mix(vec3(0.75, 0.25, 0.14), col, smoothstep(0.1, 0.26, eye));
    air = vec3(1.0, 0.82, 0.55);
  } else if (uKind < 2.5) {
    col = mix(vec3(0.5, 0.78, 0.95), vec3(0.95, 0.99, 1.0), smoothstep(0.35, 0.65, a));
    air = vec3(0.6, 0.9, 1.0);
  } else if (uKind < 3.5) {
    float c = abs(noise(q * 2.6 + 3.0, 4096.0) - 0.5);
    col = mix(vec3(0.17, 0.08, 0.08), vec3(0.36, 0.17, 0.13), a);
    col = mix(vec3(1.0, 0.5, 0.12), col, smoothstep(0.0, 0.06, c));
    air = vec3(1.0, 0.4, 0.2);
  } else {
    col = mix(vec3(0.46, 0.26, 0.72), vec3(0.93, 0.6, 0.9), smoothstep(0.3, 0.7, 0.5 + 0.5 * sin(vP.y * 9.0 + a * 5.0)));
    air = vec3(0.85, 0.6, 1.0);
  }
  float lit = dot(n, s);
  float rim = pow(1.0 - max(0.0, dot(n, v)), 2.6);
  col *= 0.16 + 1.0 * smoothstep(-0.12, 0.7, lit);
  col += air * rim * (0.22 + 0.85 * smoothstep(-0.3, 0.6, lit));
  gl_FragColor = vec4(col, uA);
}`,
  });
  const hoop = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uA: { value: 1 } },
    vertexShader: PLATE_VERT,
    fragmentShader: `
varying vec2 vUv;
uniform float uA;
${NOISE}
void main() {
  float r = length(vUv);
  float a = smoothstep(0.55, 0.58, r) * (1.0 - smoothstep(0.95, 0.99, r)) * (0.25 + 0.75 * noise(vec2(r * 46.0, 3.0), 4096.0)) * (1.0 - 0.85 * exp(-pow((r - 0.8) * 60.0, 2.0)));
  a *= 0.85 * uA;
  gl_FragColor = vec4(mix(vec3(0.85, 0.66, 0.42), vec3(1.0, 0.93, 0.78), smoothstep(0.6, 0.95, r)) * a, a);
}`,
  });
  const g = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), mat);
  const ring = new THREE.Mesh(card(), hoop);
  ring.rotation.x = -Math.PI / 2;
  ring.scale.setScalar(2.35);
  ring.renderOrder = 5;
  const tilt = new THREE.Group();
  tilt.add(ball, ring);
  g.add(tilt);
  ball.frustumCulled = ring.frustumCulled = false;
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01 && pr.r > 0.01;
      g.position.set(pr.x, pr.y, pr.z);
      g.scale.setScalar(pr.r);
      tilt.rotation.z = 0.35;
      ball.rotation.y = pr.k;
      ring.visible = pr.m === 1;
      mat.uniforms.uA.value = hoop.uniforms.uA.value = pr.a;
      mat.uniforms.uKind.value = pr.m;
      mat.uniforms.uT.value = t;
      (mat.uniforms.uSun.value as THREE.Vector3).set(pr.tx, pr.ty, pr.tz);
    },
  };
}

function orbit(): Look {
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uA: { value: 1 }, uAt: { value: 0 }, uR: { value: 1 }, uC: { value: new THREE.Color() } },
    vertexShader: PLATE_VERT,
    fragmentShader: `
varying vec2 vUv;
uniform float uA, uAt, uR;
uniform vec3 uC;
void main() {
  float r = length(vUv) * 1.06;
  // (Brightest just behind whatever's going round on it.)
  float back = fract((uAt - atan(vUv.y, vUv.x)) / 6.2831853);
  float w = 0.05 / uR;
  float a = (1.0 - smoothstep(w, w * 2.4, abs(r - 1.0))) * (0.22 + 0.78 * pow(1.0 - back, 3.0)) * uA;
  gl_FragColor = vec4(mix(uC, vec3(1.0), 0.35) * a, a * 0.3);
}`,
  });
  const m = new THREE.Mesh(card(), mat);
  m.rotation.x = -Math.PI / 2;
  m.frustumCulled = false;
  m.renderOrder = 2;
  return {
    obj: m,
    pose(pr) {
      m.visible = pr.a > 0.01;
      m.position.set(pr.x, pr.y, pr.z);
      m.scale.setScalar(pr.r * 1.06);
      mat.uniforms.uA.value = pr.a;
      mat.uniforms.uAt.value = pr.m;
      mat.uniforms.uR.value = pr.r;
      screen(mat.uniforms.uC, pr.color);
    },
  };
}

function nova(): Look {
  const uniforms = { uT: { value: 0 }, uA: { value: 1 }, uTo: { value: 0 }, uSize: { value: 1 } };
  const cloud = new THREE.Mesh(
    card(),
    new THREE.ShaderMaterial({
      ...LAID,
      uniforms,
      vertexShader: TO_EYE,
      fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uTo;
${NOISE}
void main() {
  float r = length(vUv);
  if (r > 1.0) discard;
  vec2 way = vUv / max(r, 0.001);
  float R = 0.94 * uTo;
  // A shell flying out, all threads and knots; what's inside it thinning; and its heart, white, going out.
  float knots = noise(way * 5.0 + 3.0, 4096.0);
  float shell = R * (0.82 + 0.2 * knots);
  float threads = pow(1.0 - abs(noise(way * 9.0 + r * 5.0 - uTo * 3.0, 4096.0) - 0.5) * 2.0, 5.0) + pow(1.0 - abs(noise(way * 21.0 - r * 7.0, 4096.0) - 0.5) * 2.0, 7.0) * 0.7;
  float in_ = smoothstep(0.0, 0.5, r / max(shell, 0.001)) * (1.0 - smoothstep(shell * 0.93, shell, r));
  float edge = exp(-pow((r - shell * 0.95) / (0.02 + 0.045 * uTo), 2.0));
  float cool = 1.0 - 0.8 * smoothstep(0.35, 1.0, uTo);
  vec3 hue = mix(vec3(1.0, 0.72, 0.26), vec3(0.72, 0.36, 1.0), smoothstep(0.35, 0.75, knots));
  hue = mix(hue, vec3(0.3, 0.75, 1.0), smoothstep(0.62, 0.9, noise(way * 3.0 + 17.0, 4096.0)));
  vec3 col = hue * (in_ * (0.16 + 0.9 * threads) + edge * 1.2) * cool;
  col += mix(hue, vec3(1.0), 0.75) * edge * threads * 0.8 * cool;
  float heart = exp(-r * r / (0.004 + 0.03 * uTo * (1.0 - uTo))) * (1.0 - smoothstep(0.3, 1.0, uTo));
  float rays = pow(noise(way * 14.0, 4096.0), 3.0) * exp(-r * 4.0) * (1.0 - smoothstep(0.1, 0.6, uTo)) * 2.4;
  col += vec3(1.0, 0.97, 0.9) * (heart * 1.6 + rays);
  gl_FragColor = vec4(col * uA, clamp(heart + edge * 0.35 * cool, 0.0, 1.0) * uA);
}`,
    }),
  );
  const ring = new THREE.Mesh(
    card(),
    new THREE.ShaderMaterial({
      ...LAID,
      uniforms,
      vertexShader: PLATE_VERT,
      fragmentShader: `
varying vec2 vUv;
uniform float uT, uA, uTo;
${NOISE}
void main() {
  float r = length(vUv);
  float R = 1.0 - pow(1.0 - uTo, 2.2);
  R *= 0.97;
  float in_ = R - r;
  if (in_ < -0.02) discard;
  vec2 way = vUv / max(r, 0.001);
  float a = exp(-max(in_, 0.0) * (9.0 + 14.0 * uTo)) * smoothstep(-0.012, 0.004, in_) * (0.55 + 0.6 * noise(way * 24.0, 4096.0));
  a *= (1.0 - smoothstep(0.55, 1.0, uTo)) * uA;
  gl_FragColor = vec4(mix(vec3(1.0, 0.72, 0.3), vec3(1.0), exp(-max(in_, 0.0) * 40.0)) * a * 1.4, a * 0.25);
}`,
    }),
  );
  cloud.renderOrder = 4;
  ring.renderOrder = 5;
  cloud.frustumCulled = ring.frustumCulled = false;
  const g = new THREE.Group();
  g.add(cloud, ring);
  return {
    obj: g,
    pose(pr, t) {
      g.visible = pr.a > 0.01 && pr.h > 0 && pr.h < 1;
      g.position.set(pr.x, pr.y, pr.z);
      ring.quaternion.copy(q1.setFromUnitVectors(a1.set(0, 0, 1), new THREE.Vector3(pr.nx, pr.ny, pr.nz).normalize()));
      ring.scale.setScalar(pr.r * 1.7);
      uniforms.uT.value = t;
      uniforms.uA.value = pr.a;
      uniforms.uTo.value = pr.h;
      uniforms.uSize.value = pr.r;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// What comes down.

const STREAM = `
varying vec2 vS;
varying float vLit, vN_;
/** A strip from one point to another, always broadside to the lens. */
vec4 strip(vec3 head, vec3 tail, float side, float along, float wide) {
  vec4 h = viewMatrix * vec4(head, 1.0), t = viewMatrix * vec4(tail, 1.0);
  vec3 way = normalize(h.xyz - t.xyz + vec3(0.0001, 0.0, 0.0));
  vec4 p = mix(h, t, along);
  vec3 out_ = normalize(cross(way, normalize(p.xyz)));
  p.xyz += out_ * side * wide;
  return projectionMatrix * p;
}`;

function meteors(): Look {
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uClock: { value: 0 }, uLong: { value: 1 }, uWay: { value: new THREE.Vector3(0, -1, 0) }, uC: { value: new THREE.Color() } },
    vertexShader: `
attribute vec4 aLand;
uniform float uClock, uLong;
uniform vec3 uWay;
${STREAM}
void main() {
  float left = aLand.w * uLong - uClock; // (till it lands)
  float k = clamp(left / ${FALLS.toFixed(2)}, -0.2, 1.0);
  vLit = step(0.0, left + 0.03) * step(left, ${FALLS.toFixed(2)}) * smoothstep(0.0, 0.15, 1.0 - k);
  vN_ = fract(aLand.w * 57.3);
  float big = 0.6 + 0.9 * vN_ * vN_;
  vec3 head = aLand.xyz - uWay * 46.0 * max(k, 0.0);
  vec3 tail = head - uWay * 11.0 * big;
  vS = vec2(position.x * 2.0, position.y + 0.5);
  gl_Position = strip(head + uWay * 0.6 * big, tail, position.x * 2.0, position.y + 0.5, 0.75 * big);
  if (vLit <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`,
    fragmentShader: `
varying vec2 vS;
varying float vLit, vN_;
uniform float uT, uA;
uniform vec3 uC;
${NOISE}
void main() {
  // A white head, fire folded back round it, and a long tail of sparks.
  float y = vS.y, x = abs(vS.x);
  float wide = smoothstep(0.0, 0.05, y) * mix(1.0, 0.12, pow(y, 0.55));
  float n = noise(vec2(vS.x * 3.0 + vN_ * 30.0, y * 14.0 - uT * 16.0), 4096.0);
  float body = (1.0 - smoothstep(wide * 0.35, wide * (0.65 + 0.5 * n), x)) * pow(1.0 - y, 1.3);
  float heart = exp(-pow((y - 0.06) * 20.0, 2.0) - pow(x * 2.6, 2.0));
  float line = (1.0 - smoothstep(0.02, 0.14, x)) * pow(1.0 - y, 0.9) * (0.6 + 0.6 * n);
  vec3 col = uC * body * 1.15 + mix(uC, vec3(1.0), 0.85) * (heart * 1.5 + line * 0.85);
  gl_FragColor = vec4(col * uA * vLit, (heart + body * 0.3) * uA * vLit);
}`,
  });
  const geo = new THREE.PlaneGeometry(1, 1);
  const land = new THREE.InstancedBufferAttribute(new Float32Array(RAIN * 4), 4);
  geo.setAttribute('aLand', land);
  const m = new THREE.InstancedMesh(geo, mat, RAIN);
  m.frustumCulled = false;
  m.renderOrder = 6;
  let laid = '';
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01;
      if (!m.visible) return;
      const now = `${pr.x.toFixed(1)} ${pr.z.toFixed(1)} ${pr.r}`;
      if (now !== laid) {
        laid = now;
        for (let i = 0; i < RAIN; i++) {
          const at = meteorAt(i);
          const x = pr.x + at.x * pr.r;
          const z = pr.z + at.z * pr.r;
          land.setXYZW(i, x, ground(x, z), z, at.when);
        }
        land.needsUpdate = true;
      }
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uClock.value = pr.k;
      u.uLong.value = pr.h;
      (u.uWay.value as THREE.Vector3).set(pr.nx, pr.ny, pr.nz).normalize();
      screen(u.uC, pr.color);
    },
  };
}

function willow(): Look {
  const MANY = 54;
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: { uT: { value: 0 }, uA: { value: 1 }, uTo: { value: 0 }, uR: { value: 1 }, uFall: { value: 1 }, uFrom: { value: new THREE.Vector3() }, uC: { value: new THREE.Color() } },
    vertexShader: `
attribute float aN;
uniform float uTo, uR, uFall;
uniform vec3 uFrom;
${STREAM}
vec3 at(float t, vec3 way, float far) { return uFrom + way * uR * far * (1.0 - exp(-3.6 * t)) - vec3(0.0, uFall, 0.0) * t * t * (0.75 + 0.25 * far); }
void main() {
  // (Spread evenly over a ball, more of them out to the sides than straight up or down.)
  float i = aN + 0.5;
  float y = (1.0 - 2.0 * i / ${MANY.toFixed(1)}) * 0.75;
  float a = i * 2.399963;
  vec3 way = vec3(cos(a) * sqrt(1.0 - y * y), y, sin(a) * sqrt(1.0 - y * y));
  float far = 0.7 + 0.45 * fract(i * 0.618);
  float along = position.y + 0.5;
  float len = 0.42;
  float t0 = max(0.0, uTo - along * len);
  vec3 p = at(t0, way, far), q = at(max(0.0, t0 - 0.02), way, far);
  vS = vec2(position.x * 2.0, along);
  vLit = step(0.0001, uTo - along * len);
  vN_ = fract(i * 0.37);
  gl_Position = strip(p + (p - q) * 0.001, q - vec3(0.0, 0.0001, 0.0), position.x * 2.0, 0.0, uR * 0.011 * (1.0 - 0.8 * along));
}`,
    fragmentShader: `
varying vec2 vS;
varying float vLit, vN_;
uniform float uT, uA;
uniform vec3 uC;
${NOISE}
void main() {
  float x = abs(vS.x), y = vS.y;
  float glit = 0.3 + 1.5 * pow(noise(vec2(y * 60.0 + vN_ * 90.0 - uT * 5.0, uT * 9.0), 4096.0), 2.0);
  float a = (1.0 - smoothstep(0.1, 1.0, x)) * pow(1.0 - y, 1.4) * mix(1.0, glit, smoothstep(0.08, 0.35, y));
  float heart = (1.0 - smoothstep(0.0, 0.5, x)) * exp(-y * 9.0);
  gl_FragColor = vec4((uC * a * 1.15 + vec3(1.0, 0.97, 0.88) * heart) * uA * vLit, a * 0.25 * uA * vLit);
}`,
  });
  const m = new THREE.InstancedMesh(numbered(new THREE.PlaneGeometry(1, 1, 1, 26), MANY), mat, MANY);
  m.frustumCulled = false;
  m.renderOrder = 6;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.h > 0;
      const u = mat.uniforms;
      u.uT.value = t;
      u.uA.value = pr.a;
      u.uTo.value = pr.h;
      u.uR.value = pr.r;
      u.uFall.value = pr.k;
      (u.uFrom.value as THREE.Vector3).set(pr.x, pr.y, pr.z);
      screen(u.uC, pr.color);
    },
  };
}


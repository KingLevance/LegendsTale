// What the Long Shadow's magic is made of: somebody's shadow, which lies along the ground and can get up off it, and the
// sky as the sun goes down behind them. See cutaway.ts for what each kind's numbers mean, and shadeway.ts for what the
// shadow does. (These shaders write the screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { terrain } from './props3';
import { LAID } from './props7';
import { type Rig, SCYTHE, shadeAt, WEARER } from './shadeway';

export const lookForShade = (kind: PropKind): Look | null => (kind === 'shade' ? shade() : kind === 'lowsun' ? lowsun() : null);

/** The sheet it's drawn on: so many squares across and along, reaching so far (in its own heights) either side and past
    its head and behind its feet. */
const ACROSS = 18;
const ALONG = 36;
const SIDE = 1.05;
const PAST = 1.72;
const BEHIND = 0.06;

/** Drawn as shapes and not as a picture, so its edge is as sharp the size of a tower as the size of a man. */
function shade(): Look {
  const n = (ACROSS + 1) * (ALONG + 1);
  const pos = new Float32Array(n * 3);
  const at = new Float32Array(n * 2);
  const idx: number[] = [];
  for (let j = 0; j <= ALONG; j++)
    for (let i = 0; i <= ACROSS; i++) {
      at.set([((i / ACROSS) * 2 - 1) * SIDE, -BEHIND + (j / ALONG) * (PAST + BEHIND)], (j * (ACROSS + 1) + i) * 2);
      if (i === ACROSS || j === ALONG) continue;
      const a = j * (ACROSS + 1) + i;
      idx.push(a, a + ACROSS + 1, a + 1, a + 1, a + ACROSS + 1, a + ACROSS + 2);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aAt', new THREE.BufferAttribute(at, 2));
  geo.setIndex(idx);
  const own = {
    uT: { value: 0 },
    uA: { value: 1 },
    uUp: { value: 0 },
    uBurn: { value: 0 },
    uHat: { value: 1 },
    uWide: { value: 1 },
    uHand: { value: new THREE.Vector4() },
    uBody: { value: new THREE.Vector4() },
  };
  const f = (v: number) => v.toFixed(4);
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -8,
    uniforms: own,
    vertexShader: `
attribute vec2 aAt;
varying vec2 vP;
void main() { vP = aAt; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
varying vec2 vP;
uniform float uT, uA, uUp, uBurn, uHat, uWide;
uniform vec4 uHand; // its lower hand (across, up), the way the shaft's turned, and which side the blade is
uniform vec4 uBody; // how far it leans, looks, crouches, and has its eyes open
${NOISE}
float rod(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 d = b - a;
  float k = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0);
  return length(p - a - d * k) - mix(ra, rb, k);
}
float both(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
void main() {
  vec2 p = vP;
  // (Lying down it's only as clean as the ground is; got up, it smokes at the edges.)
  float frays = noise(p * 26.0 + vec2(uT * 0.7, -uT * 1.9), 4096.0) - 0.5;
  float curls = noise(p * 8.0 + vec2(3.0 - uT * 0.3, -uT * 1.1), 4096.0) - 0.5;
  float ragged = (0.012 * frays + 0.022 * curls) * uUp;
  float lean = uBody.x, down = uBody.z;
  vec2 hip = vec2(-0.03 * lean, 0.40 - 0.6 * down);
  vec2 neck = hip + vec2(sin(lean), cos(lean)) * 0.33;
  // The robe: broad at the hem, in at the waist; and its feet.
  float q = clamp((p.y - 0.03) / max(0.05, hip.y - 0.03), 0.0, 1.0);
  float mid = mix(0.0, hip.x, q);
  float hem = 0.16 - 0.055 * q + 0.012 * sin(p.x * 60.0) * (1.0 - q);
  float body = max(abs(p.x - mid) - hem, max(0.035 - p.y, p.y - hip.y - 0.02));
  body = min(body, min(rod(p, vec2(-0.075, 0.0), vec2(-0.06, 0.12), 0.035, 0.04), rod(p, vec2(0.075, 0.0), vec2(0.06, 0.12), 0.035, 0.04)));
  body = both(body, rod(p, hip, neck, 0.105, 0.115), 0.05);
  vec2 sh = vec2(cos(lean), -sin(lean));
  body = both(body, rod(p, neck - sh * 0.1 - vec2(0.0, 0.015), neck + sh * 0.1 - vec2(0.0, 0.015), 0.05, 0.05), 0.05);
  // Its head; and what's on it.
  vec2 head = neck + vec2(sin(lean), cos(lean)) * 0.135;
  float skull = length((p - head) * vec2(1.0, 0.94)) - 0.092;
  if (uHat > 0.5) {
    vec2 h = p - head - vec2(0.0, 0.055);
    float bend = h.x + 0.35 * max(0.0, h.y - 0.12) * (0.5 + uBody.y * 6.0);
    float cone = max(abs(bend) - 0.105 * (1.0 - h.y / 0.34), max(-h.y, h.y - 0.34)) * 0.92;
    float brim = length(h * vec2(1.0, 6.0)) / 3.0 - 0.066;
    skull = min(skull, min(cone, brim));
  } else {
    // (A hood, or hair: something with a peak to it.)
    skull = min(skull, rod(p, head + vec2(0.0, 0.02), head + vec2(0.02, 0.1), 0.085, 0.025));
  }
  body = min(body, skull);
  // Both hands to the shaft.
  vec2 way = vec2(sin(uHand.z), cos(uHand.z)), across = vec2(way.y, -way.x);
  vec2 low = uHand.xy, high = low + way * 0.24;
  vec2 s0 = neck + sh * 0.125 * sign(low.x + 0.001) - vec2(0.0, 0.02), s1 = neck - sh * 0.125 * sign(low.x + 0.001) - vec2(0.0, 0.02);
  vec2 e0 = mix(s0, low, 0.5) + vec2(0.05 * sign(low.x + 0.001), -0.05), e1 = mix(s1, high, 0.5) + vec2(0.0, -0.06);
  float arms = min(min(rod(p, s0, e0, 0.05, 0.042), rod(p, e0, low, 0.042, 0.03)), min(rod(p, s1, e1, 0.05, 0.042), rod(p, e1, high, 0.042, 0.03)));
  body = both(body, arms, 0.03);
  // The scythe.
  float shaft = rod(p, low - way * ${f(SCYTHE.down)}, low + way * ${f(SCYTHE.up)}, 0.0125, 0.0125);
  vec2 b = p - low - way * ${f(SCYTHE.up)};
  float side = abs(uHand.w) < 0.05 ? 0.05 : uHand.w;
  b = vec2(dot(b, across) / side, dot(b, way));
  float back1 = length(b - vec2(${f(SCYTHE.back[0])}, ${f(SCYTHE.back[1])})) - ${f(SCYTHE.back[2])};
  float edge1 = ${f(SCYTHE.edge[2])} - length(b - vec2(${f(SCYTHE.edge[0])}, ${f(SCYTHE.edge[1])}));
  float blade = max(max(back1, edge1), max(-b.x - 0.05, -b.y - 0.5)) * min(1.0, abs(side) + 0.2);
  float tool = min(shaft, blade);
  float d = min(body, tool) + ragged;
  float px = fwidth(d) * 1.1 + 0.0004;
  // (Softer the further it is from what throws it, as shadows are.)
  float soft = mix(0.002 + 0.011 * clamp(p.y, 0.0, 1.6), 0.0, uUp);
  float inside = 1.0 - smoothstep(-px - soft, px + soft, d);
  vec3 c = mix(vec3(0.045, 0.022, 0.085), vec3(0.012, 0.006, 0.022), uUp);
  float a = inside * mix(0.86, 1.0, uUp);
  // Got up, the last of the sun catches its edge.
  float rim = exp(-abs(d) / 0.010) * uUp;
  c += vec3(1.0, 0.36, 0.1) * rim * 0.9;
  a = max(a, rim * 0.75);
  float smoulder = exp(-max(0.0, d) / 0.05) * uUp * (0.35 + 0.5 * noise(p * 13.0 + vec2(0.0, -uT * 2.0), 4096.0)) * (1.0 - inside);
  c = mix(c, vec3(0.02, 0.008, 0.03), smoulder * 0.6);
  a = max(a, smoulder * 0.55);
  // Its edge, when it's come down on something: the light it's cut out.
  float hot = exp(-abs(edge1) / 0.02) * step(back1, 0.02) * step(-0.05, b.x) * step(-0.5, b.y) * uBurn;
  c += mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.95, 0.8), hot) * hot * 1.6;
  a = max(a, hot);
  // And its eyes.
  if (uBody.w > 0.01) {
    vec2 e = p - head - vec2(uBody.y * 0.5, -0.002);
    e.x = abs(e.x) - 0.038;
    e.y -= e.x * 0.35;
    float open = length(e * vec2(1.0, 1.0 + 2.2 / max(0.12, uBody.w))) - 0.021;
    float lit = 1.0 - smoothstep(-px, px, open);
    c = mix(c, vec3(1.0, 0.72, 0.3), lit);
    c += vec3(1.0, 0.35, 0.08) * exp(-max(0.0, open) / 0.03) * 0.45 * uBody.w;
    a = max(a, lit);
  }
  a *= uA;
  if (a < 0.004) discard;
  gl_FragColor = vec4(c * a, a);
}`,
  });
  // (Laid over what's there, its light with it: see how LAID adds up.)
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  const rig: Rig = { x: 0, y: 0, a: 0, side: 1, lean: 0, look: 0, drop: 0, eyes: 0 };
  return {
    obj: mesh,
    pose(pr, t) {
      shadeAt(pr.ty, pr.m, rig);
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      own.uHat.value = WEARER.hat ? 1 : 0;
      own.uBurn.value = pr.tz;
      own.uUp.value = Math.min(1, Math.max(0, pr.k * 2.2));
      own.uHand.value.set(rig.x, rig.y, rig.a, rig.side);
      own.uBody.value.set(rig.lean, rig.look, rig.drop, rig.eyes);
      const g0 = terrain.at(pr.x, pr.z);
      // (Row by row up it: each a little further round than the last, if its head's behind.)
      const step = (pr.h * (PAST + BEHIND)) / ALONG;
      let along = -BEHIND * pr.h;
      let rise = 0;
      let o = 0;
      for (let j = 0; j <= ALONG; j++) {
        const angle = Math.max(0, Math.min(1.75, pr.k - pr.ny * (j / ALONG)));
        if (j) {
          along += Math.cos(angle) * step;
          rise += Math.sin(angle) * step;
        }
        const x0 = pr.x + pr.nx * along;
        const z0 = pr.z + pr.nz * along;
        for (let i = 0; i <= ACROSS; i++) {
          const e = ((i / ACROSS) * 2 - 1) * SIDE * pr.r;
          const x = x0 - pr.nz * e;
          const z = z0 + pr.nx * e;
          pos[o++] = x;
          pos[o++] = rise > 8 ? g0 + rise : Math.max(g0 + rise, terrain.at(x, z)) + 0.09;
          pos[o++] = z;
        }
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------

function lowsun(): Look {
  const own = { uT: { value: 0 }, uA: { value: 0 }, uSun: { value: new THREE.Vector3(0, 0, 1) }, uLate: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    side: THREE.BackSide,
    uniforms: own,
    vertexShader: `
varying vec3 vD;
void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 40.0, 1.0); gl_Position.z = gl_Position.w * 0.99995; }`,
    fragmentShader: `
varying vec3 vD;
uniform float uT, uA, uLate;
uniform vec3 uSun;
${NOISE}
void main() {
  vec3 d = normalize(vD);
  float high = max(d.y, 0.0);
  float toward = 0.5 + 0.5 * dot(normalize(d.xz + 0.0001), normalize(uSun.xz));
  float t2 = toward * toward;
  // Afternoon, and then the end of it: brass at the edge of the world, blood over that, and night on its way from the far side.
  vec3 noon = mix(mix(vec3(0.5, 0.63, 0.76), vec3(0.66, 0.7, 0.68), t2), vec3(0.27, 0.46, 0.74), smoothstep(0.0, 0.5, high));
  vec3 low = mix(vec3(0.4, 0.2, 0.3), vec3(1.0, 0.44, 0.13), t2);
  vec3 mid = mix(vec3(0.2, 0.11, 0.25), vec3(0.78, 0.17, 0.13), t2);
  vec3 late = mix(mix(low, mid, smoothstep(0.02, 0.26, high)), vec3(0.075, 0.045, 0.14), smoothstep(0.16, 0.7, high));
  vec3 c = mix(noon, late, uLate);
  // Long bars of cloud, lit from under.
  float round1 = atan(d.x, d.z);
  float bar = noise(vec2(round1 * 1.6 + 30.0 + uT * 0.004, d.y * 17.0 + 4.0), 4096.0) * 0.6 + noise(vec2(round1 * 5.0 + 60.0, d.y * 44.0 + 9.0), 4096.0) * 0.4;
  float there = smoothstep(0.52, 0.74, bar) * smoothstep(0.03, 0.1, d.y) * (1.0 - smoothstep(0.34, 0.6, d.y));
  c = mix(c, mix(vec3(0.8, 0.82, 0.82), mix(vec3(0.24, 0.1, 0.2), vec3(0.98, 0.3, 0.1), t2 * (1.4 - bar)), uLate), there * 0.75);
  // The sun: the lower, the greater and the redder.
  float s = acos(clamp(dot(d, uSun), -1.0, 1.0));
  float wide = mix(0.06, 0.2, uLate);
  float disc = 1.0 - smoothstep(wide * 0.985, wide * 1.015, s);
  vec3 fire = mix(vec3(1.0, 0.98, 0.86), mix(vec3(1.0, 0.2, 0.06), vec3(1.0, 0.62, 0.2), clamp((d.y - uSun.y) / wide * 0.5 + 0.55, 0.0, 1.0)), uLate);
  c += mix(vec3(0.2, 0.17, 0.1), vec3(0.75, 0.22, 0.05), uLate) * (0.75 * exp(-max(0.0, s - wide) * 7.0) + 0.25 * exp(-s * 1.8));
  c = mix(c, fire, disc * (1.0 - 0.55 * there * uLate));
  gl_FragColor = vec4(min(c, vec3(1.15)) * uA, uA);
}`,
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), mat);
  ball.frustumCulled = false;
  ball.renderOrder = -9;
  return {
    obj: ball,
    pose(pr, t) {
      ball.visible = pr.a > 0.01;
      own.uT.value = t % 1000;
      own.uA.value = pr.a;
      own.uSun.value.set(pr.nx * Math.cos(pr.h), Math.sin(pr.h), pr.nz * Math.cos(pr.h)).normalize();
      own.uLate.value = pr.k;
    },
  };
}

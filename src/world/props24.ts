// What Whiteout (whiteout.ts) is made of besides the snow lying about (snow.ts): the creatures that get up out of it, the
// heaps they get up out of, a ball of it rolled up, the star of ice that counts for them, and snow thrown into the air. See
// cutaway.ts for what each kind's numbers mean. (The stars and the thrown snow write the screen's own colours.)

import * as THREE from 'three';
import type { PropKind } from './cutaway';
import { NOISE } from './noise';
import type { Look } from './props2';
import { chance, LAID } from './props7';
import { HIS } from './props31';
import { SNOW_TIERS } from './snowfield';
import { Kin } from './snowkin';

export const lookFor24 = (kind: PropKind): Look | null => (kind === 'snowkin' ? snowkin() : kind === 'drift' ? lump(false) : kind === 'snowball' ? lump(true) : kind === 'snowstar' ? snowstar() : kind === 'snowburst' ? snowburst() : null);

const v1 = new THREE.Vector3();

/** One of the creatures, its feet at (x,y,z): each is made the first time it's wanted, and kept. */
function snowkin(): Look {
  const g = new THREE.Group();
  const made: (Kin | null)[] = SNOW_TIERS.map(() => null);
  return {
    obj: g,
    pose(pr, t, camera) {
      const i = Math.round(pr.m);
      if (i < 0) {
        // (Behind the loading screen: all of them, to have their paint and their bones ready.)
        SNOW_TIERS.forEach((tier, j) => (i === -1 || tier.kind === 'snowwolf' || tier.kind === 'mammoth') && (made[j] ??= Kin.make(tier.kind)) && g.add(made[j]!.obj));
        // (There's a herd of Old Winter's, and none of it but light.)
        if (i < -1) made.forEach((k, j) => k && SNOW_TIERS[j].kind === 'mammoth' && k.lights(1, 1));
        for (const k of made) if (k) k.obj.visible = true;
        return;
      }
      const kin = (made[i] ??= Kin.make(SNOW_TIERS[i].kind));
      for (const k of made) if (k) k.obj.visible = k === kin && pr.a > 0.01 && pr.k < 1;
      if (!kin) return;
      if (kin.obj.parent !== g) g.add(kin.obj);
      g.position.set(pr.x, pr.y, pr.z);
      g.rotation.set(0, Math.atan2(pr.nx, pr.nz), 0);
      g.scale.setScalar(pr.r);
      g.updateMatrixWorld(true);
      const { own } = kin;
      own.uT.value = t;
      own.uGone.value = pr.k;
      own.uFloor.value = pr.k > 0 ? pr.y - 0.1 : -1e4;
      const manly = SNOW_TIERS[i].kind === 'snowman';
      if (SNOW_TIERS[i].kind === 'snowwolf') kin.lights(pr.ty, pr.tx > 0.5 ? pr.a : 0);
      if (SNOW_TIERS[i].kind === 'mammoth') kin.lights(1, pr.tx > 0.5 ? pr.a : 0);
      if (SNOW_TIERS[i].kind === 'krampus') {
        kin.him(pr.ty, pr.r, pr.tx, pr.tz);
        HIS.yaw = g.rotation.y;
      }
      // (A head that's off, from its own feet and in its own heights.)
      const head = manly && (pr.tx !== pr.x || pr.tz !== pr.z) ? g.worldToLocal(v1.set(pr.tx, pr.ty, pr.tz)) : null;
      kin.pose(pr.h, manly ? 0 : pr.ny, t, head, manly ? pr.ny : 0);
      void camera;
    },
  };
}

/** Snow heaped up (a mound of it, breaking open from the top by `k`), or rolled into a ball. */
function lump(ball: boolean): Look {
  const own = { uK: { value: 0 }, uWild: { value: 0 }, uWide: { value: 1 }, uGlow: { value: 0 }, uCrack: { value: 0 }, uT: { value: 0 } };
  const mat = new THREE.MeshLambertMaterial({ color: '#dfeaf8', emissive: '#6f8db4', emissiveIntensity: 0.4 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = `uniform float uK, uWild, uWide;\nvarying vec3 vLump;\n${NOISE.replace(/\bnoise\b/g, 'lNoise').replace(/\bhash\b/g, 'lHash')}\n` + s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
  vLump = position;
  float rough = lNoise(position.xz * 2.6 + position.y * 1.9 + uWild + 40.0, 4096.0) * 0.6 + lNoise(position.zy * 5.4 + position.x * 3.0 + uWild + 90.0, 4096.0) * 0.4 - 0.5;
  transformed += normal * rough * ${ball ? '0.2' : '0.3'};
  ${ball ? '' : `// (Its skirts run out thin over the ground; and opened, its middle's gone up and out of it.)
  float out1 = length(position.xz);
  transformed.y = transformed.y * (1.0 - 0.92 * uK * (1.0 - smoothstep(0.35, 0.8, out1))) - 0.06;`}`,
    );
    s.fragmentShader = `uniform float uWide, uGlow, uCrack, uT;\nvarying vec3 vLump;\n${NOISE.replace(/\bnoise\b/g, 'lNoise').replace(/\bhash\b/g, 'lHash')}\n` + s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `#include <normal_fragment_begin>
  {
    vec3 lp = vLump * uWide * 1.5 + 50.0;
    float g1 = lNoise(lp.xz + lp.y * 0.7, 4096.0) * 0.6 + lNoise(lp.xy * 2.7 + lp.z, 4096.0) * 0.4;
    normal = normalize(normal + 0.55 * (vec3(dFdx(g1), dFdy(g1), 0.0) * -6.0));
    diffuseColor.rgb *= 0.88 + 0.22 * g1;
  }`,
    ).replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
  ${ball ? `if (uGlow > 0.0) {
    // (There's a light in it, that shows through where it's thin; and it breaks along those.)
    vec3 cp = vLump * 1.9 + 60.0;
    float seam = abs(lNoise(cp.xy * 1.3 + cp.z * 0.9, 4096.0) - lNoise(cp.zx * 1.4 - cp.y * 0.8 + 30.0, 4096.0));
    float vein = 1.0 - smoothstep(0.0, 0.07 + 0.2 * uCrack, seam);
    float hue = lNoise(cp.xz * 0.9 + uT * 0.6, 4096.0);
    vec3 north = mix(mix(vec3(0.1, 1.0, 0.66), vec3(0.18, 0.55, 1.0), smoothstep(0.3, 0.55, hue)), vec3(0.62, 0.26, 1.0), smoothstep(0.52, 0.75, hue));
    float beat = 0.8 + 0.2 * sin(uT * 7.0);
    diffuseColor.rgb *= 1.0 - 0.55 * uGlow;
    totalEmissiveRadiance *= 1.0 - 0.6 * uGlow;
    totalEmissiveRadiance += north * uGlow * beat * (0.16 + 1.1 * vein + 0.5 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.0)) + mix(north, vec3(1.0), 0.45) * uCrack * vein * 2.2;
  }` : ''}`,
    );
  };
  mat.customProgramCacheKey = () => `legendstale-lump-${ball}`;
  const m = new THREE.Mesh(ball ? new THREE.IcosahedronGeometry(1, 5) : MOUND, mat);
  m.frustumCulled = false;
  m.castShadow = true;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01 && pr.r > 0.02;
      if (ball) [own.uGlow.value, own.uCrack.value, own.uT.value] = [pr.k, pr.ny, t];
      m.position.set(pr.x, pr.y, pr.z);
      if (ball) {
        // (Rolled by `m` the way (nx,nz) lies.)
        m.quaternion.setFromAxisAngle(v1.set(pr.nz, 0, -pr.nx).normalize(), pr.m);
        m.scale.setScalar(pr.r);
      } else {
        m.rotation.y = Math.atan2(pr.nx, pr.nz || 1e-4);
        m.scale.set(pr.r, pr.h, pr.r * (pr.ny || 1));
      }
      own.uK.value = pr.k;
      own.uWild.value = ball ? 0 : pr.m;
      own.uWide.value = Math.min(3, pr.r);
    },
  };
}
/** A dome, its rim turned out flat along the ground. */
const MOUND = (() => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const r = i / 14;
    pts.push(new THREE.Vector2(r, 0.5 + 0.5 * Math.cos(Math.PI * r)));
  }
  const g = new THREE.LatheGeometry(pts.reverse(), 36);
  g.computeVertexNormals();
  return g;
})();

/** A star of ice, grown by `h`: six plain needles, then barbs on them, then plates between, then a rim of lesser stars; and
    `k` points of light set round it for those counted. Always toward the lens. */
function snowstar(): Look {
  const own = { uT: { value: 0 }, uA: { value: 1 }, uGrown: { value: 0 }, uCount: { value: 0 }, uBurn: { value: 0 }, uR: { value: 1 }, uTurn: { value: 0 }, uAt: { value: new THREE.Vector3() } };
  const mat = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `
uniform vec3 uAt;
uniform float uR;
varying vec2 vQ;
void main() {
  vQ = position.xy * 1.5;
  vec4 mv = viewMatrix * vec4(uAt, 1.0);
  mv.xy += vQ * uR;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `
uniform float uT, uA, uGrown, uCount, uBurn, uTurn;
varying vec2 vQ;
float bar(vec2 p, vec2 a, vec2 b, float w) {
  vec2 d = b - a;
  vec2 q = p - a - d * clamp(dot(p - a, d) / max(dot(d, d), 1e-5), 0.0, 1.0);
  return length(q) - w;
}
void main() {
  float cs = cos(uTurn), sn = sin(uTurn);
  vec2 p = mat2(cs, -sn, sn, cs) * vQ;
  float r = length(p), a = atan(p.x, p.y);
  float s = 1.0471975;
  float b = abs(mod(a + s * 0.5, s) - s * 0.5);
  vec2 q = r * vec2(sin(b), cos(b));
  float px = fwidth(r) + 0.002;
  float g1 = clamp(uGrown, 0.0, 1.0), g2 = clamp(uGrown - 1.0, 0.0, 1.0), g3 = clamp(uGrown - 2.0, 0.0, 1.0), g4 = clamp(uGrown - 3.0, 0.0, 1.0);
  float tip = 0.55 * g1 + 0.2 * g2 + 0.17 * g3;
  float d = bar(q, vec2(0.0), vec2(0.0, tip), 0.022 * (1.0 - 0.6 * smoothstep(0.0, 1.0, q.y)));
  if (g1 > 0.6) d = min(d, bar(q, vec2(0.0, 0.3), vec2(0.0, 0.3) + vec2(0.5, 0.42) * 0.22 * (g1 - 0.6) / 0.4, 0.013));
  if (g2 > 0.0) {
    d = min(d, bar(q, vec2(0.0, 0.46), vec2(0.0, 0.46) + vec2(0.6, 0.5) * 0.36 * g2, 0.014));
    d = min(d, bar(q, vec2(0.0, 0.62), vec2(0.0, 0.62) + vec2(0.6, 0.5) * 0.2 * g2, 0.011));
  }
  float hex = r * cos(b);
  if (g3 > 0.0) {
    d = min(d, abs(r * cos(s * 0.5 - b) - 0.26 * g3) - 0.012);
    d = min(d, bar(q, vec2(0.0, 0.8), vec2(0.0, 0.8) + vec2(0.7, 0.4) * 0.22 * g3, 0.012));
  }
  if (g4 > 0.0) {
    d = min(d, abs(r * cos(s * 0.5 - b) - 0.52) - 0.01 * g4);
    d = min(d, bar(q, vec2(0.0, 0.92), vec2(0.0, 0.92) + vec2(0.75, 0.3) * 0.3 * g4, 0.013));
  }
  float ice = 1.0 - smoothstep(-px, px, d);
  float core = 1.0 - smoothstep(-0.02, -0.004, d);
  float halo = exp(-max(d, 0.0) * 15.0) * 0.34 + exp(-r * 3.4) * 0.16;
  // (Panes of thin ice between its arms.)
  float pane = (g3 * 0.3 * (1.0 - smoothstep(0.255, 0.265, r * cos(s * 0.5 - b))) + g4 * 0.2 * (1.0 - smoothstep(0.515, 0.525, r * cos(s * 0.5 - b))));
  float glint = pow(max(0.0, sin(r * 5.0 - uT * 5.0 + b * 3.0)), 12.0);
  // Those counted: a light each, round the rim of it.
  float lights = 0.0;
  float n = floor(uCount + 0.001);
  if (n > 0.5) {
    float per = 6.2831853 / max(n, 6.0);
    float at = mod(a + 6.2831853, 6.2831853);
    float i = floor(at / per + 0.5);
    if (i > max(n, 6.0) - 0.5) i = 0.0;
    if (i < n) {
      float o = at - i * per;
      o -= 6.2831853 * floor(o / 6.2831853 + 0.5);
      float far = length(vec2(o * 1.18, r - 1.18));
      lights = (1.0 - smoothstep(0.028, 0.028 + px, far)) + 0.8 * exp(-far * 22.0);
    }
  }
  vec3 c = mix(vec3(0.42, 0.78, 1.0), vec3(1.0), clamp(core + glint * ice, 0.0, 1.0)) * ice * 1.1 + vec3(0.32, 0.66, 1.0) * halo * (0.8 + uBurn) + vec3(0.5, 0.8, 1.0) * pane + vec3(0.8, 0.95, 1.0) * lights + vec3(0.75, 0.9, 1.0) * uBurn * exp(-r * 4.5) * 0.7;
  float edge = 1.0 - smoothstep(1.3, 1.5, r);
  float al = clamp(ice * 0.95 + pane * 0.6 + halo * 0.35 + min(1.0, lights), 0.0, 1.0);
  gl_FragColor = vec4(c, al) * uA * edge;
}`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  m.frustumCulled = false;
  m.renderOrder = 7;
  return {
    obj: m,
    pose(pr, t) {
      m.visible = pr.a > 0.01;
      own.uT.value = t;
      own.uA.value = pr.a;
      own.uAt.value.set(pr.x, pr.y, pr.z);
      own.uR.value = pr.r;
      own.uGrown.value = pr.h;
      own.uCount.value = pr.k;
      own.uBurn.value = pr.ny;
      own.uTurn.value = pr.m;
    },
  };
}

/** Snow thrown up from (x,y,z): lumps of it, and a cloud. `h` seconds since; `r`: how far out it goes; `k`: straight up (1) or all
    along the ground (0); blown (nx,nz) metres a second; `m`: which one it is. */
const CHUNKS = 46;
const PUFFS = 44;
function snowburst(): Look {
  const own = { uAt: { value: new THREE.Vector3() }, uS: { value: 0 }, uR: { value: 1 }, uUp: { value: 0.5 }, uA: { value: 1 }, uWind: { value: new THREE.Vector2() }, uSeed: { value: 0 } };
  const WAY = `
attribute vec4 aAt;
uniform vec3 uAt;
uniform float uS, uR, uUp, uSeed;
uniform vec2 uWind;
vec4 own4() { return fract(aAt + uSeed * vec4(0.37, 0.61, 0.23, 0.79)); }`;
  const lumps = new THREE.MeshLambertMaterial({ color: '#e6f0fb', emissive: '#7f9cc2', emissiveIntensity: 0.4 });
  lumps.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own);
    s.vertexShader = WAY + s.vertexShader.replace(
      '#include <project_vertex>',
      `{
  vec4 o = own4();
  float a = o.x * 6.2831853;
  float fast = 0.45 + 0.75 * o.y;
  float lift = mix(0.35, 1.5, uUp) * (0.5 + 0.8 * o.z);
  float out1 = uR * fast * mix(1.0, 0.42, uUp);
  float t = uS;
  // (Up, over, down, and lying where it fell.)
  float up1 = sqrt(uR) * 3.4 * lift;
  float y = up1 * t - 7.0 * t * t;
  float down1 = up1 / 7.0;
  float g = min(t, down1);
  float size = uR * (0.02 + 0.05 * o.w * o.w) * (1.0 - smoothstep(1.7, 2.6, t));
  float c1 = cos(g * (5.0 + 9.0 * o.y)), s1 = sin(g * (5.0 + 9.0 * o.y));
  transformed.xy = mat2(c1, s1, -s1, c1) * transformed.xy;
  transformed = transformed * size + uAt + vec3(cos(a) * out1 * g, max(0.0, y), sin(a) * out1 * g) + vec3(uWind.x, 0.0, uWind.y) * g;
  vec4 mvPosition = viewMatrix * vec4(transformed, 1.0);
  gl_Position = projectionMatrix * mvPosition;
}
#ifndef USE_FOG
vec4 mvPosition;
#else
vec4 mvPosition = viewMatrix * vec4(transformed, 1.0);
#endif`,
    );
  };
  lumps.customProgramCacheKey = () => 'legendstale-snowlumps';
  const cloud = new THREE.ShaderMaterial({
    ...LAID,
    uniforms: own,
    vertexShader: `${WAY}
varying vec2 vQ;
varying float vS, vOwn, vFar;
void main() {
  vec4 o = own4();
  float a = o.x * 6.2831853;
  // Out fast, and stopped by the air; then only hanging, and drifting down.
  float go = 1.0 - exp(-uS * (2.6 + 1.6 * o.y));
  float out1 = uR * go * (0.35 + 0.75 * o.z) * mix(1.0, 0.45, uUp);
  float high = uR * go * mix(0.16, 1.25, uUp) * (0.15 + 0.85 * o.w) - uS * uS * 0.12 * uR * 0.1;
  float size = uR * (0.14 + 0.2 * o.y) * (0.35 + 0.65 * go + 0.18 * uS);
  vec3 p = uAt + vec3(cos(a) * out1, max(size * 0.3, high), sin(a) * out1) + vec3(uWind.x, 0.0, uWind.y) * uS;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  vFar = -mv.z;
  float r1 = o.w * 6.28 + uS * (o.y - 0.5) * 0.9;
  mv.xy += mat2(cos(r1), sin(r1), -sin(r1), cos(r1)) * position.xy * size;
  vQ = position.xy;
  vOwn = o.y * 31.0 + o.z * 17.0;
  vS = uS / (0.8 + 1.0 * o.z) / (0.8 + 0.025 * uR);
  gl_Position = projectionMatrix * mv;
  if (vS >= 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`,
    fragmentShader: `
uniform float uA;
varying vec2 vQ;
varying float vS, vOwn, vFar;
${NOISE}
void main() {
  float r = length(vQ);
  if (r > 1.0) discard;
  vec2 p = vQ * 1.9 + vOwn + 50.0;
  float n = noise(p, 4096.0) * 0.55 + noise(p * 2.3 + 7.0, 4096.0) * 0.3 + noise(p * 5.1, 4096.0) * 0.15;
  float body = (1.0 - r * r) * 1.15 + (n - 0.5) * 1.1 - 0.25 - vS * 1.0;
  float a = smoothstep(0.0, 0.45, body) * uA * 0.72 * smoothstep(0.6, 3.0, vFar);
  if (a < 0.01) discard;
  vec3 c = mix(vec3(0.48, 0.58, 0.73), vec3(0.8, 0.86, 0.93), clamp(0.42 + 0.4 * vQ.y + (n - 0.5) * 1.5, 0.0, 1.0));
  gl_FragColor = vec4(c * a, a);
}`,
  });
  const strew = (g: THREE.InstancedBufferGeometry, n: number, k: number) => {
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, (_, i) => chance(i, k)), 4));
    g.instanceCount = n;
    return g;
  };
  const rock = new THREE.IcosahedronGeometry(1, 0);
  const hard = new THREE.InstancedBufferGeometry();
  hard.setAttribute('position', rock.getAttribute('position'));
  hard.setAttribute('normal', rock.getAttribute('normal'));
  const a = new THREE.Mesh(strew(hard, CHUNKS, 3), lumps);
  const soft = new THREE.InstancedBufferGeometry();
  soft.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  soft.setIndex([0, 1, 2, 0, 2, 3]);
  const b = new THREE.Mesh(strew(soft, PUFFS, 8), cloud);
  a.frustumCulled = b.frustumCulled = false;
  b.renderOrder = 5;
  const g = new THREE.Group();
  g.add(a, b);
  return {
    obj: g,
    pose(pr) {
      g.visible = pr.a > 0.01 && pr.h > 0;
      a.visible = pr.h < 2.6;
      own.uAt.value.set(pr.x, pr.y, pr.z);
      own.uS.value = pr.h;
      own.uR.value = pr.r;
      own.uUp.value = pr.k;
      own.uA.value = pr.a;
      own.uWind.value.set(pr.nx, pr.nz);
      own.uSeed.value = pr.m;
    },
  };
}

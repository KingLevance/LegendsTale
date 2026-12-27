/* The wings of the judge of Scales of Truth: feathers, not a carving of them. Each wing is an arm of three bones, every one of
   them a little behind the last; and each feather's laid on it by itself, fanned or folded as the wing is, its tip hanging back
   from where it's going by its own weight. (All of them are one draw. Everything's in the judge's own measure, but where it is in
   the world, so whatever the judge does, its feathers come after it.) */
import * as THREE from 'three';
import { follow, type Loose, loose } from './judgement';

/** How long the arm of it is, to the elbow, the wrist, and the tip; and where it comes out of its back. */
const BONES = [0.3, 0.42, 0.34];
/** How far round before it each of those comes, when they're brought round; how much more when they're shut; and how quick each is. */
const WRAP = [0.55, 1.25, 1.95];
const CLOAK = [0, 0.42, 0.62];
const QUICK = [15, 11, 8.5];
const ROOT = new THREE.Vector3(0.07, 1.4, -0.06);

interface Feather {
  /** Which bone it's on, how far along that; and how far out along the wing (0 its first, 1 its last), which is how it's fanned. */
  bone: number;
  at: number;
  out: number;
  long: number;
  wide: number;
  /** Laid over the next, before or behind; what sort (0 a flight feather, 1 one that covers those, 2 gilt); and how soon it follows. */
  over: number;
  kind: number;
  quick: number;
  /** Turned up from the way its place in the wing would have it. */
  up: number;
}
const FEATHERS: Feather[] = [];
{
  const add = (n: number, f: (k: number, i: number) => Partial<Feather>) => {
    for (let i = 0; i < n; i++) FEATHERS.push({ bone: 0, at: 0, out: 0, long: 0.5, wide: 0.1, over: 0, kind: 0, quick: 11, up: 0, ...f(i / (n - 1), i) });
  };
  // Thirteen in the hand, eleven along the forearm, four close in: broad enough that each lies well over the next however far
  // they're fanned, and every one a little longer than the last till near the tip, so the edge of it's one long curve.
  add(13, (k, i) => ({ bone: 2, at: 0.04 + 0.96 * k, out: 0.46 + 0.54 * k, long: 0.86 + 0.12 * Math.sin(Math.PI * Math.min(1, 0.85 * k)) - 0.04 * k, wide: 0.19 - 0.035 * k, over: -0.012 - 0.0022 * i, quick: 8.8 - 1.8 * k }));
  add(11, (k, i) => ({ bone: 1, at: 0.02 + 0.94 * k, out: 0.08 + 0.355 * k, long: 0.55 + 0.29 * k, wide: 0.17 + 0.02 * k, over: -0.012 - 0.0022 * i, quick: 10.5 - 1.6 * k }));
  add(4, (k, i) => ({ bone: 0, at: 0.35 + 0.55 * k, out: 0.06 * k, long: 0.4 + 0.13 * k, wide: 0.16, over: -0.01 - 0.0022 * i, quick: 11 }));
  // Two rows over those, before and behind; and a gilt edge to it.
  for (const side of [1, -1]) {
    add(9, (k, i) => ({ bone: 2, at: 0.9 * k, out: 0.46 + 0.5 * k, long: 0.42 - 0.07 * k, wide: 0.135, over: side * (0.012 + 0.0015 * i), kind: 1, quick: 14, up: 0.08 }));
    add(10, (k, i) => ({ bone: 1, at: 0.04 + 0.9 * k, out: 0.08 + 0.36 * k, long: 0.3 + 0.11 * k, wide: 0.13, over: side * (0.012 + 0.0015 * i), kind: 1, quick: 15, up: 0.1 }));
    add(5, (k, i) => ({ bone: 0, at: 0.15 + 0.8 * k, out: 0.06 * k, long: 0.26 + 0.03 * k, wide: 0.13, over: side * (0.012 + 0.0015 * i), kind: 1, quick: 15, up: 0.12 }));
    add(8, (k, i) => ({ bone: 2, at: 0.92 * k, out: 0.5 + 0.5 * k, long: 0.2 - 0.03 * k, wide: 0.1, over: side * (0.026 + 0.001 * i), kind: 1, quick: 18, up: 0.24 }));
    add(9, (k, i) => ({ bone: 1, at: 0.05 + 0.9 * k, out: 0.1 + 0.4 * k, long: 0.17 + 0.03 * k, wide: 0.1, over: side * (0.026 + 0.001 * i), kind: 1, quick: 18, up: 0.3 }));
  }
  add(8, (k) => ({ bone: 2, at: 0.06 + 0.92 * k, out: 0.55 + 0.45 * k, long: 0.15 - 0.03 * k, wide: 0.052, over: 0, kind: 2, quick: 20, up: 0.5 }));
  add(9, (k) => ({ bone: 1, at: 0.04 + 0.94 * k, out: 0.2 + 0.4 * k, long: 0.13, wide: 0.055, over: 0, kind: 2, quick: 20, up: 0.8 }));
  add(5, (k) => ({ bone: 0, at: 0.2 + 0.78 * k, out: 0.2, long: 0.11, wide: 0.055, over: 0, kind: 2, quick: 20, up: 1.1 }));
}
export const FEATHER_COUNT = FEATHERS.length * 2;

/** A feather one long, its quill at 0: narrow there, broad past the middle, round at the end; hollowed a little. (Enough of
 *  it that there's no corner to be seen in its edge, nor in the bend of it.) */
function featherGeometry() {
  const rows: [number, number][] = [[0, 0.16], [0.07, 0.4], [0.18, 0.66], [0.33, 0.86], [0.5, 0.97], [0.66, 1], [0.79, 0.94], [0.88, 0.8], [0.945, 0.59], [0.983, 0.34], [1, 0.04]];
  const cols = [-1, -0.5, 0, 0.5, 1];
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  rows.forEach(([y, w], i) => {
    for (const x of cols) {
      pos.push(x * w * 0.5, y, -0.09 * w * x * x);
      uv.push(x, y);
    }
    if (i) for (const j of [0, 1, 2, 3]) {
      const a = (i - 1) * 5 + j;
      index.push(a, a + 1, a + 5, a + 5, a + 1, a + 6);
    }
  });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(rows.flatMap(() => cols.flatMap((x) => [0.35 * x, 0, Math.sqrt(1 - 0.1225 * x * x)])), 3));
  g.setIndex(index);
  return g;
}

/** What they're all lit by besides the day: how much of it's there, the time, the colour of its light, and how strong that is. */
export interface Lit {
  uT: { value: number };
  uGlow: { value: THREE.Color };
  uPower: { value: number };
}

export function plumage(lit: Lit) {
  const geo = featherGeometry();
  const total = FEATHER_COUNT;
  const lag = new Float32Array(total * 3);
  const what = new Float32Array(total * 3);
  for (let i = 0; i < total; i++) {
    const f = FEATHERS[i % FEATHERS.length];
    what.set([f.kind, f.out, Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1], i * 3);
  }
  const lags = new THREE.InstancedBufferAttribute(lag, 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aLag', lags);
  geo.setAttribute('aWhat', new THREE.InstancedBufferAttribute(what, 3));
  const mat = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide, transparent: true, forceSinglePass: true });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, lit);
    // (Each bends back from its quill, more and more toward the tip.)
    s.vertexShader = `attribute vec3 aLag; attribute vec3 aWhat; varying vec2 vAt; varying vec3 vWhat;\n${s.vertexShader.replace(
      '#include <project_vertex>',
      `vAt = uv; vWhat = aWhat;
  vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0);
  mvPosition.xyz += aLag * uv.y * uv.y;
  mvPosition = modelViewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;`,
    )}`;
    s.fragmentShader = `uniform float uT, uPower; uniform vec3 uGlow; varying vec2 vAt; varying vec3 vWhat;
float fbit(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
${s.fragmentShader
  .replace(
    '#include <color_fragment>',
    `float x1 = abs(vAt.x);
  float y1 = vAt.y;
  float gilt = step(1.5, vWhat.x);
  float cover = step(0.5, vWhat.x) * (1.0 - gilt);
  // Night, from its quill to the deep blue of its end; barbs across it, as fine as down, and gone before they'd shimmer; and gilt
  // only at the end of it, so that it's one wing to look at, and not so many blades.
  vec3 night = mix(vec3(0.014, 0.018, 0.065), vec3(0.055, 0.1, 0.34), smoothstep(0.05, 0.95, y1));
  night = mix(night, vec3(0.022, 0.03, 0.11), cover * 0.7);
  float lay = (y1 - x1 * 0.22) * 170.0 + vWhat.z * 30.0;
  float barb = mix(0.5 + 0.5 * sin(lay), 0.5, smoothstep(0.7, 2.2, fwidth(lay)));
  night *= (0.88 + 0.2 * barb) * (1.0 - 0.3 * smoothstep(0.55, 1.0, x1) * (1.0 - smoothstep(0.7, 0.95, y1)));
  float edge = 0.62 * smoothstep(0.86, 1.02, y1 + x1 * x1 * 0.05) + 0.3 * smoothstep(0.86, 1.0, x1) * smoothstep(0.55, 0.9, y1);
  float shaft = 0.45 * (1.0 - smoothstep(0.0, 0.07, x1)) * (1.0 - smoothstep(0.45, 0.9, y1));
  vec3 gold = vec3(0.86, 0.55, 0.13);
  float metal = clamp(max(gilt, edge * (1.0 - 0.7 * cover) * 0.9 + shaft * 0.4 * (1.0 - cover)), 0.0, 1.0);
  diffuseColor.rgb = mix(night, gold * (0.7 + 0.45 * barb * gilt), metal);`,
  )
  .replace(
    '#include <emissivemap_fragment>',
    `// Stars in it; and the light that runs out along the wing from its back.
  vec2 cell = vec2(vAt.x * 3.0 + vWhat.z * 60.0, y1 * 11.0 + vWhat.y * 37.0);
  vec2 q = fract(cell) - 0.5;
  float seed = fbit(floor(cell));
  float star = step(0.93, seed) * smoothstep(0.24, 0.0, length(q + (seed - 0.965) * 4.0)) * (0.45 + 0.55 * sin(uT * (1.5 + 3.0 * seed) + seed * 50.0));
  float run = 0.5 + 0.5 * sin(uT * 2.4 - (vWhat.y * 1.3 + y1 * 0.8) * 5.0);
  run = run * run * run;
  float rim = 1.0 - abs(dot(normalize(vViewPosition), normal));
  totalEmissiveRadiance += night * 0.55 + gold * metal * 0.26;
  totalEmissiveRadiance += vec3(0.75, 0.85, 1.0) * max(0.0, star) * (1.0 - metal) * smoothstep(0.1, 0.5, y1) * 0.9;
  totalEmissiveRadiance += uGlow * (metal * (0.12 + 0.75 * run * uPower) + smoothstep(0.3, 1.0, y1) * (0.1 + 0.1 * uPower + 0.32 * uPower * run) * (1.0 - cover * 0.6) + rim * rim * 0.16 * (0.4 + uPower));`,
  )}`;
  };
  mat.customProgramCacheKey = () => 'judge-plumage';
  const mesh = new THREE.InstancedMesh(geo, mat, total);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  /** The three bones of each wing: how high each is raised, and how far round before it, each coming after the last. */
  const joints: Loose[] = Array.from({ length: 12 }, loose);
  const tips = new Float32Array(total * 3);
  const going = new Float32Array(total * 3);
  const [O, U, N, root, along, dir, across, face] = Array.from({ length: 8 }, () => new THREE.Vector3());
  const [p, v, far] = Array.from({ length: 3 }, () => new THREE.Vector3());
  const place = Array.from({ length: 4 }, () => new THREE.Vector3());
  const m = new THREE.Matrix4();
  const turn = [0, 0, 0];
  const round = [0, 0, 0];
  /** The way `a` up from straight out, and `b` round before it, in the wing's own space. */
  const way = (a: number, b: number, out: THREE.Vector3) => {
    const c = Math.cos(a);
    return out.copy(O).multiplyScalar(c * Math.cos(b)).addScaledVector(U, Math.sin(a)).addScaledVector(N, c * Math.sin(b));
  };

  return {
    mesh,
    mat,
    /** On by `dt`: `back` puts its back where it is in the world, `k` times its own size. `wing`: see Held. `bank`: turning, so one's
     *  higher than the other. `anew`: seen afresh, so everything's where it's going. */
    step(back: THREE.Matrix4, k: number, wing: number[], bank: number, dt: number, t: number, anew: boolean) {
      const e = back.elements;
      const [raise, open, wrap] = wing;
      for (let side = 0; side < 2; side++) {
        const sg = side ? -1 : 1;
        O.set(e[0], e[1], e[2]).multiplyScalar(sg).normalize();
        U.set(e[4], e[5], e[6]).normalize();
        N.set(e[8], e[9], e[10]).normalize();
        root.set(ROOT.x * sg, ROOT.y, ROOT.z).applyMatrix4(back).divideScalar(k);
        const up = raise + sg * bank;
        const shut = 1 - open;
        // Folded, the wrist's up by its ear and the hand hangs down; open, it's one long curve.
        // (And shut up in them, they're round it at its shoulders, crossed before it, and hang from there like a cloak.)
        const cloak = Math.min(1, Math.max(0, wrap)) * Math.min(1, Math.max(0, shut));
        const want0 = (0.75 + 0.5 * up) * open + (1.5 - 0.55 * cloak) * shut;
        const want1 = (0.12 + 0.72 * up) * open + (0.95 - 0.95 * cloak) * shut;
        const want2 = (-0.22 + 0.85 * up) * open + (0.7 * cloak - 1.36) * shut;
        for (let j = 0; j < 3; j++) {
          const [la, lb] = [joints[side * 6 + j], joints[side * 6 + 3 + j]];
          const [ta, tb] = [j === 0 ? want0 : j === 1 ? want1 : want2, -0.12 + wrap * WRAP[j] + cloak * CLOAK[j] - 0.1 * (1 - wrap) * j];
          if (anew) [la.at, la.v, lb.at, lb.v] = [ta, 0, tb, 0];
          turn[j] = follow(la, ta, dt, QUICK[j], [0.6, 0.48, 0.4][j]);
          round[j] = follow(lb, tb, dt, QUICK[j], [0.85, 0.75, 0.65][j]);
        }
        place[0].copy(root);
        for (let j = 0; j < 3; j++) place[j + 1].copy(place[j]).addScaledVector(way(turn[j], round[j], along), BONES[j]);
        // From the one nearest its back, which hangs, to the last, which carries on the line of the hand.
        const inner = -1.68 + 0.16 * up * open;
        const outer = turn[2] - 0.02 + (-1.12 - turn[2]) * cloak;
        for (let i = 0; i < FEATHERS.length; i++) {
          const f = FEATHERS[i];
          const n = side * FEATHERS.length + i;
          const fan = f.out ** 1.25;
          const flutter = 0.02 * Math.sin(t * 4.2 - f.out * 6 + side) + 0.01 * Math.sin(t * 6.7 - f.out * 11);
          const angle = inner + (outer - inner) * fan + f.up + flutter;
          const turned = f.bone === 0 ? round[0] : f.bone === 1 ? round[0] + (round[1] - round[0]) * (0.4 + 0.6 * f.at) : round[1] + (round[2] - round[1]) * (0.4 + 0.6 * f.at);
          way(angle, turned, dir);
          // (Which way it faces: square to the wing there.)
          face.copy(N).multiplyScalar(Math.cos(turned)).addScaledVector(O, -Math.sin(turned));
          face.addScaledVector(dir, -face.dot(dir)).normalize();
          p.copy(place[f.bone]).lerp(place[f.bone + 1], f.at).addScaledVector(face, f.over);
          far.copy(p).addScaledVector(dir, f.long);
          const o = n * 3;
          if (anew) {
            tips[o] = far.x;
            tips[o + 1] = far.y;
            tips[o + 2] = far.z;
            going[o] = going[o + 1] = going[o + 2] = 0;
          } else {
            const steps = Math.max(1, Math.ceil(dt * 50));
            const h = dt / steps;
            for (let s = 0; s < steps; s++) {
              const pull = f.quick * f.quick * h;
              const keep = 1 - 0.75 * f.quick * h;
              tips[o] += (going[o] = going[o] * keep + pull * (far.x - tips[o])) * h;
              tips[o + 1] += (going[o + 1] = going[o + 1] * keep + pull * (far.y - tips[o + 1])) * h;
              tips[o + 2] += (going[o + 2] = going[o + 2] * keep + pull * (far.z - tips[o + 2])) * h;
            }
          }
          // (It only bends so far, and never the length of itself.)
          v.set(tips[o] - far.x, tips[o + 1] - far.y, tips[o + 2] - far.z);
          v.addScaledVector(dir, -0.7 * v.dot(dir));
          const most = f.long * (f.kind ? 0.22 : 0.42);
          const d = v.length();
          if (d > most) {
            v.multiplyScalar(most / d);
            tips[o] = far.x + v.x;
            tips[o + 1] = far.y + v.y;
            tips[o + 2] = far.z + v.z;
          }
          lag[o] = v.x * k;
          lag[o + 1] = v.y * k;
          lag[o + 2] = v.z * k;
          across.crossVectors(dir, face).multiplyScalar(f.wide * k);
          dir.multiplyScalar(f.long * k);
          face.multiplyScalar(f.wide * k);
          m.makeBasis(across, dir, face).setPosition(p.x * k, p.y * k, p.z * k);
          m.toArray(mesh.instanceMatrix.array, n * 16);
        }
      }
      mesh.instanceMatrix.needsUpdate = lags.needsUpdate = true;
    },
  };
}

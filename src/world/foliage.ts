/* Leaves. The models come with their crowns and bushes as smooth round shapes, like balloons; here each is covered in
   tufts: small cards turned every way, each a picture of a spray of leaves (or of blossom), with what was the whole crown
   drawn in a little and darkened for the shade inside it.
   - Every tuft is lit as the round of the crown beneath it is, and not by the way it happens to face: so a tree is still one
     soft shape with a bright side and a dark one, and only its edge and its surface are leaves.
   - The sun comes through them from behind, and they stir in the breeze.
   - The pictures are made here, and there's no file of them. */
import * as THREE from 'three';

/** The clock everything that stirs by itself goes by: leaves, falling petals, and the fountain (the scene moves it on). */
export const BREEZE = { value: 0 };

/** How many dots across a picture is: four of them side by side, leaves, blossom, needles, and snow lying. */
const N = 128;
const KINDS = { leaf: 1, blossom: 2, needle: 3, snow: 4 };
const PICTURES = 4;
let made: THREE.DataTexture | null = null;
/** The pictures. Red: how light it is there; green: how near the heart of a blossom; alpha: whether there's any of it. */
export function tufts(): THREE.DataTexture {
  if (made) return made;
  const data = new Uint8Array(N * PICTURES * N * 4);
  const rnd = dice(7);
  const put = (x: number, y: number, side: number, light: number, heart: number) => {
    const i = (Math.round(y) * N * PICTURES + Math.round(x) + side * N) * 4;
    if (x < 2 || y < 2 || x > N - 3 || y > N - 3) return;
    data[i] = Math.min(255, light * 255);
    data[i + 1] = heart * 255;
    data[i + 3] = 255;
  };
  // Leaves, the far ones first: each a long oval with a point, paler up its middle.
  for (let n = 0; n < 30; n++) {
    const a = n * 2.4 + rnd() * 0.6;
    const out = (n < 16 ? 0.3 : 0.14) + rnd() * 0.08;
    const [cx, cy] = [N / 2 + Math.cos(a) * out * N, N / 2 + Math.sin(a) * out * N];
    const turn = a + (rnd() - 0.5) * 1.1;
    const [long, wide] = [N * (0.13 + rnd() * 0.035), N * (0.058 + rnd() * 0.012)];
    const light = 0.62 + 0.3 * rnd() + (n < 16 ? 0 : 0.08);
    for (let y = -long; y <= long; y += 0.5)
      for (let x = -long; x <= long; x += 0.5) {
        const u = (x * Math.cos(turn) + y * Math.sin(turn)) / long;
        const v = (-x * Math.sin(turn) + y * Math.cos(turn)) / wide;
        if (Math.abs(u) > 1 || Math.abs(v) > (1 - u * u) * (1 - 0.35 * u)) continue;
        put(cx + x, cy + y, 0, light * (Math.abs(v) < 0.14 ? 1.16 : v > 0 ? 1 : 0.88), 0);
      }
  }
  // Blossoms: five round petals, nicked at the tip, and a deeper heart.
  for (let n = 0; n < 15; n++) {
    const a = n * 2.4 + rnd() * 0.5;
    const out = n < 9 ? 0.33 : n < 14 ? 0.17 : 0;
    const [cx, cy] = [N / 2 + Math.cos(a) * out * N, N / 2 + Math.sin(a) * out * N];
    const turn = rnd() * 6.28;
    const R = N * (0.118 + rnd() * 0.02);
    const light = 0.78 + 0.22 * rnd();
    for (let y = -R; y <= R; y += 0.5)
      for (let x = -R; x <= R; x += 0.5) {
        const r = Math.hypot(x, y) / R;
        const five = Math.abs((((Math.atan2(y, x) + turn) / (Math.PI * 2)) * 5 + 50) % 1 - 0.5) * 2; // (0 up the middle of a petal, 1 between two)
        if (r > 0.98 - 0.5 * five ** 3 - 0.14 * Math.max(0, 1 - five * 6)) continue;
        put(cx + x, cy + y, 1, light * (0.86 + 0.14 * r), Math.max(0, 1 - r * 2.4));
      }
  }
  // Needles: sprigs of them, each a stalk with a row down either side, lying out from the middle.
  for (let n = 0; n < 15; n++) {
    const a = n < 10 ? n * 0.628 + rnd() * 0.16 : n * 1.257 + 0.3;
    const from = n < 10 ? 0.1 : 0;
    const long = n < 10 ? 0.3 + 0.05 * (n % 2) : 0.28;
    const light = (n < 10 ? 0.58 : 0.8) + 0.22 * rnd();
    for (let k = 0; k <= 1; k += 0.075)
      for (const side of [-1, 1]) {
        const at = N * (from + long * k);
        const b = a + side * (0.75 - 0.35 * k);
        for (let r = 0; r < N * (0.085 - 0.04 * k); r += 0.5)
          for (const w of [0, 0.7, 1.4]) put(N / 2 + Math.cos(a) * at + Math.cos(b) * r - Math.sin(b) * w, N / 2 + Math.sin(a) * at + Math.sin(b) * r + Math.cos(b) * w, 2, light * (0.8 + (1.6 * r) / N), 0);
      }
  }
  // Snow: a soft heap of lumps.
  for (let n = 0; n < 12; n++) {
    const a = n * 2.4;
    const out = n < 7 ? 0.26 : n < 11 ? 0.13 : 0;
    const R = N * (0.15 + 0.05 * rnd());
    for (let y = -R; y <= R; y += 0.5)
      for (let x = -R; x <= R; x += 0.5) {
        const r = Math.hypot(x, y) / R;
        if (r < 1) put(N / 2 + Math.cos(a) * out * N + x, N / 2 + Math.sin(a) * out * N + y, 3, 0.97 - 0.1 * r ** 4, 0);
      }
  }
  made = new THREE.DataTexture(data, N * PICTURES, N, THREE.RGBAFormat);
  made.magFilter = THREE.LinearFilter;
  made.minFilter = THREE.LinearMipmapLinearFilter;
  made.generateMipmaps = true;
  made.needsUpdate = true;
  return made;
}

/** The same numbers every time, for the same tree each time. */
function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** What grows in tufts. (Pines and firs, too.) */
export const LEAFY = /\.leaf$|^bush/;
/** The most tufts on any one thing. */
const MOST = 300;

/** (By how near to no colour it is, and not how bright: it may be in the shade.) */
const snowWhite = (r: number, b: number) => r > 0.62 * b && r > 0.1;

/** A round crown, covered in tufts. `aLeaf`: where on its picture each corner is (x, y), a number of the tuft's own, and which
    picture (0 for what's beneath, which has none). `needles`: it's a fir or a pine; `snowed`: and what's white on it is snow. */
export function leafy(from: THREE.BufferGeometry, needles = false, snowed = false): THREE.BufferGeometry {
  const pos = from.getAttribute('position');
  const nor = from.getAttribute('normal');
  const col = from.getAttribute('color');
  const foot = from.getAttribute('aFoot');
  const index = from.index;
  const corners = index ? index.count : pos.count;
  const at = (i: number) => (index ? index.getX(i) : i);
  const [a, b, c, n, t, s, o] = Array.from({ length: 7 }, () => new THREE.Vector3());
  // How much of it there is to cover, and which face any bit of that is on.
  const upTo: number[] = [];
  let area = 0;
  for (let i = 0; i < corners; i += 3) {
    a.fromBufferAttribute(pos, at(i));
    b.fromBufferAttribute(pos, at(i + 1)).sub(a);
    c.fromBufferAttribute(pos, at(i + 2)).sub(a);
    upTo.push((area += b.cross(c).length() / 2));
  }
  from.computeBoundingBox();
  const tall = from.boundingBox!.max.y - from.boundingBox!.min.y;
  const size = Math.min(0.46, Math.max(0.2, tall * 0.2)); // (half a tuft across)
  const many = Math.min(MOST, Math.ceil(area / (size * size * 0.62)));
  const shell = pos.count;
  const P = new Float32Array((shell + many * 4) * 3);
  const Nn = new Float32Array(P.length);
  const C = new Float32Array(P.length);
  const F = new Float32Array((shell + many * 4) * 2);
  const L = new Float32Array((shell + many * 4) * 4);
  const I: number[] = [];
  for (let i = 0; i < shell; i++) {
    n.fromBufferAttribute(nor, i);
    a.fromBufferAttribute(pos, i).addScaledVector(n, -size * 0.42).toArray(P, i * 3);
    n.toArray(Nn, i * 3);
    const dim = snowed && snowWhite(col.getX(i), col.getZ(i)) ? 0.95 : 0.6;
    C.set([col.getX(i) * dim, col.getY(i) * dim, col.getZ(i) * (dim + 0.02)], i * 3);
    F.set([foot.getX(i), 0], i * 2);
  }
  for (let i = 0; i < corners; i++) I.push(at(i));
  const rnd = dice(Math.round(area * 1000) + 11);
  for (let k = 0; k < many; k++) {
    const want = ((k + rnd()) / many) * area;
    let f = 0;
    for (let [lo, hi] = [0, upTo.length - 1]; lo <= hi; ) {
      const mid = (lo + hi) >> 1;
      if (upTo[mid] >= want) {
        f = mid;
        hi = mid - 1;
      } else lo = mid + 1;
    }
    let [u, v] = [rnd(), rnd()];
    if (u + v > 1) [u, v] = [1 - u, 1 - v];
    const of = [at(f * 3), at(f * 3 + 1), at(f * 3 + 2)];
    const w = [1 - u - v, u, v];
    const mix = (x: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, out: THREE.Vector3) => out.set(0, 0, 0).addScaledVector(a.fromBufferAttribute(x, of[0]), w[0]).addScaledVector(a.fromBufferAttribute(x, of[1]), w[1]).addScaledVector(a.fromBufferAttribute(x, of[2]), w[2]);
    mix(nor, n).normalize();
    mix(pos, o);
    const tint = mix(col, c).clone();
    const lift = rnd();
    // (Snow lies: on what faces up, and flat.)
    const white = snowed && n.y > 0.35 && snowWhite(tint.x, tint.z);
    o.addScaledVector(n, size * (white ? 0.04 + 0.1 * lift : lift * 0.5 - 0.3));
    // Turned out, more or less, and spun any way round.
    b.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(white ? 0.5 : 1.5).add(n).normalize();
    t.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).cross(b).normalize();
    s.crossVectors(b, t);
    const big = size * (white ? 0.72 : 0.8 + 0.45 * rnd());
    // (What lies out at the ends of them has the whole of the sky on it, whatever's beneath.)
    if (white) tint.lerp(a.set(0.9, 0.95, 1), 0.7);
    const kind = white ? KINDS.snow : needles ? KINDS.needle : KINDS.leaf;
    const light = white ? 0.96 + 0.06 * lift : 0.84 + 0.3 * lift + 0.1 * rnd();
    const own = rnd();
    const first = shell + k * 4;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], j) => {
      const i = first + j;
      a.copy(o).addScaledVector(t, x * big).addScaledVector(s, y * big).toArray(P, i * 3);
      n.toArray(Nn, i * 3);
      C.set([tint.x * light, tint.y * light, tint.z * light], i * 3);
      F.set([foot.getX(of[0]), 0], i * 2);
      L.set([x * 0.5 + 0.5, y * 0.5 + 0.5, own, kind], i * 4);
    });
    I.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  geo.setAttribute('aFoot', new THREE.BufferAttribute(F, 2));
  geo.setAttribute('aLeaf', new THREE.BufferAttribute(L, 4));
  geo.setIndex(I);
  return geo;
}

type Shader = { uniforms: Record<string, { value: unknown }>; vertexShader: string; fragmentShader: string };

/** What makes the ground's own paint for scenery into paint for what's leafy. */
export function leafPaint(shader: Shader) {
  shader.uniforms.uTufts = { value: tufts() };
  shader.uniforms.uBreeze = BREEZE;
  shader.vertexShader = 'attribute vec4 aLeaf;\nuniform float uBreeze;\nvarying vec4 vLeaf;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vLeaf = aLeaf;
#ifdef USE_INSTANCING
{
  vec3 at = instanceMatrix[3].xyz;
  float gust = sin(uBreeze * 1.3 + at.x * 0.21 + at.z * 0.13) * 0.6 + sin(uBreeze * 2.3 + at.x * 0.7) * 0.4;
  transformed.xz += vec2(0.016, 0.009) * (0.6 + gust) * max(0.0, position.y);
  transformed += min(aLeaf.w, 1.0) * 0.035 * sin(uBreeze * vec3(2.1, 2.9, 2.5) + aLeaf.z * 40.0 + position.yzx * 2.0);
}
#endif
#ifdef USE_INSTANCING_COLOR
// (Pink, and it's blossom.)
if (aLeaf.w > 0.5 && aLeaf.w < 1.5 && instanceColor.b > instanceColor.g && instanceColor.r > instanceColor.b) vLeaf.w = 2.0;
#endif`);
  // (Nothing among the leaves is near enough to another to throw a shadow on it: only speckles of one.)
  shader.vertexShader = shader.vertexShader.replace('#include <shadowmap_vertex>', `#include <shadowmap_vertex>
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
vDirectionalShadowCoord[0].z -= 0.004 * vDirectionalShadowCoord[0].w;
#endif`);
  shader.fragmentShader = 'uniform sampler2D uTufts;\nvarying vec4 vLeaf;\n' + shader.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
if (vLeaf.w > 0.5) {
  vec4 tuft = texture2D(uTufts, vec2((vLeaf.x + floor(vLeaf.w - 0.5)) * 0.25, vLeaf.y));
  // (Far off, the picture blurs, and there'd be less and less of it.)
  if (tuft.a < 0.5 - 0.22 * smoothstep(14.0, 50.0, length(vViewPosition))) discard;
  diffuseColor.rgb *= 0.34 + 0.86 * tuft.r / max(tuft.a, 0.3);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.0, 0.6, 0.78), tuft.g);
  // (Blossom's nearly white, close to: and its own shade is pink, not brown.)
  if (vLeaf.w > 1.5 && vLeaf.w < 2.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.72, 0.86), 0.2);
}`)
    // (Both faces of a leaf take the light alike.)
    .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
    .replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0
if (vLeaf.w > 0.5) {
  // The sun, through them.
  float through = pow(max(0.0, dot(directionalLights[0].direction, -normalize(vViewPosition))), 3.0);
  // (And some of it gets about among them, so that what's in the shade is never black: petals, the most.)
  outgoingLight += material.diffuseColor * directionalLights[0].color * (through * 0.34 + (vLeaf.w > 1.5 && vLeaf.w < 2.5 ? 0.13 : 0.035));
}
#endif
#include <opaque_fragment>`);
}

/** Petals (or leaves) coming down: so many, always round about you, each round again at the top as it gets to the ground. */
export class Falling {
  readonly mesh: THREE.InstancedMesh;
  private uniforms = { uBreeze: BREEZE, uAt: { value: new THREE.Vector3() } };

  constructor(colors: string[], many: number) {
    const geo = new THREE.BufferGeometry();
    // (A petal: a little boat of a thing, four faces.)
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, -1, 0.62, 0.22, 0, 0, 0, 0, -0.62, 0.22, 0, 0, 0.1, 0.8]), 3));
    geo.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]);
    const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.vertexShader = 'uniform float uBreeze;\nuniform vec3 uAt;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
{
  vec3 own = instanceMatrix[3].xyz; // (three numbers, 0 to 1)
  const vec3 box = vec3(34.0, 11.0, 34.0);
  float t = uBreeze;
  vec3 at = own * box + vec3(t * (0.7 + own.z * 0.5), -t * (0.55 + 0.35 * own.x), t * 0.35);
  at.xz += sin(t * (0.9 + own.zy) + own.xy * 30.0) * 0.7;
  at = mod(at - uAt + box * 0.5, box) - box * 0.5;
  vec3 turn = t * (1.0 + 1.6 * own.yzx) + own.zxy * 40.0;
  vec2 x = vec2(cos(turn.x), sin(turn.x)), z = vec2(cos(turn.z), sin(turn.z));
  transformed.yz = mat2(x.x, x.y, -x.y, x.x) * transformed.yz;
  transformed.xy = mat2(z.x, z.y, -z.y, z.x) * transformed.xy;
  // (None of it's seen to come or go.)
  float edge = smoothstep(17.0, 12.0, max(abs(at.x), abs(at.z))) * smoothstep(5.5, 4.0, at.y) * smoothstep(1.2, 4.0, length(at + vec3(0.0, 4.0, 0.0)));
  transformed = transformed * (0.085 + 0.045 * own.y) * edge + at + uAt + vec3(0.0, 4.0, 0.0);
}`).replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * vec4(transformed, 1.0);\ngl_Position = projectionMatrix * mvPosition;');
    };
    mat.customProgramCacheKey = () => 'legendstale-falling';
    this.mesh = new THREE.InstancedMesh(geo, mat, many);
    this.mesh.frustumCulled = false;
    const rnd = dice(3);
    const m = new THREE.Matrix4();
    for (let i = 0; i < many; i++) {
      this.mesh.setMatrixAt(i, m.makeTranslation(rnd(), rnd(), rnd()));
      this.mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]).multiplyScalar(0.8 + 0.3 * rnd()));
    }
  }

  update(at: { x: number; y: number; z: number }) {
    this.uniforms.uAt.value.set(at.x, at.y, at.z);
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}

const M = 128;
let rippled: THREE.DataTexture | null = null;
/** Sunlight on the bed of shallow water: a net of bright lines, that joins on to itself at its edges. */
export function ripples(): THREE.DataTexture {
  if (rippled) return rippled;
  const CELLS = 6;
  const rnd = dice(19);
  const dots = Array.from({ length: CELLS * CELLS }, () => [0.15 + 0.7 * rnd(), 0.15 + 0.7 * rnd()]);
  const data = new Uint8Array(M * M * 4);
  for (let y = 0, o = 0; y < M; y++)
    for (let x = 0; x < M; x++, o += 4) {
      // (Bent a little, so that the lines aren't ruled.)
      const u = (x / M) * CELLS + 0.16 * Math.sin((y / M) * Math.PI * 6) + 0.1 * Math.sin((x / M) * Math.PI * 10 + 1);
      const v = (y / M) * CELLS + 0.16 * Math.sin((x / M) * Math.PI * 6 + 2) + 0.1 * Math.sin((y / M) * Math.PI * 10);
      let [near, next] = [9, 9];
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const [cx, cy] = [Math.floor(u) + i, Math.floor(v) + j];
          const [dx, dy] = dots[((((cy % CELLS) + CELLS) % CELLS) * CELLS) + (((cx % CELLS) + CELLS) % CELLS)];
          const d = Math.hypot(cx + dx - u, cy + dy - v);
          if (d < near) [near, next] = [d, near];
          else if (d < next) next = d;
        }
      data[o] = data[o + 1] = data[o + 2] = 255 * Math.min(1, 0.75 * Math.exp(-(next - near) * 9) + 0.45 * Math.exp(-(next - near) * 2.6));
      data[o + 3] = 255;
    }
  rippled = new THREE.DataTexture(data, M, M, THREE.RGBAFormat);
  rippled.wrapS = rippled.wrapT = THREE.RepeatWrapping;
  rippled.magFilter = THREE.LinearFilter;
  rippled.minFilter = THREE.LinearMipmapLinearFilter;
  rippled.generateMipmaps = true;
  rippled.needsUpdate = true;
  return rippled;
}

/** `lsNet(where, when)`: how bright the light on the bed is there. (Two of the picture going opposite ways, and only what's in both.) */
export const NET = `uniform sampler2D uNet;
float lsNet(vec2 p, float t) {
  float a = texture2D(uNet, p + t * vec2(0.021, 0.013)).r, b = texture2D(uNet, p * 0.83 + vec2(0.37, 0.11) - t * vec2(0.017, 0.024)).r;
  return smoothstep(0.12, 0.85, min(a, b) * 1.5);
}`;

/** The fountain's water: a pool as you look down into it (`fall` false), or a curtain of it coming down. */
export function springWater(fall: boolean): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, side: fall ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uBreeze = BREEZE;
    shader.uniforms.uNet = { value: ripples() };
    shader.vertexShader = 'varying vec3 vAt;\nvarying vec2 vDown;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;\nvDown = uv;');
    shader.fragmentShader = `uniform float uBreeze;
varying vec3 vAt;
varying vec2 vDown;
${NET}
` + shader.fragmentShader.replace('#include <color_fragment>', fall ? `#include <color_fragment>
{
  float down = 1.0 - vDown.y;
  float a = vDown.x * 64.0;
  float run = sin(a + sin(down * 5.0 - uBreeze * 3.0)) * 0.5 + 0.5;
  float streak = sin(a * 2.37 + 1.7) * 0.5 + 0.5;
  float drop = sin(down * 22.0 - uBreeze * 13.0 + sin(a * 1.3) * 5.0) * 0.5 + 0.5;
  float k = smoothstep(0.25, 1.0, run * 0.6 + streak * 0.5) * (0.55 + 0.45 * drop);
  diffuseColor = vec4(mix(vec3(0.42, 0.78, 0.92), vec3(1.0), k), (0.16 + 0.62 * k) * smoothstep(0.0, 0.08, down));
}` : `#include <color_fragment>
{
  float r = length(vAt.xz);
  float net = lsNet(vAt.xz * 0.34, uBreeze);
  // (Rings going out from where the water comes down.)
  float ring = sin(r * 11.0 - uBreeze * 7.0) * exp(-abs(r - 2.0) * 1.1);
  vec3 c = mix(vec3(0.09, 0.42, 0.52), vec3(0.2, 0.62, 0.68), smoothstep(1.0, 3.2, r));
  c += vec3(0.5, 0.75, 0.66) * net * 0.55 + 0.1 * ring;
  float froth = smoothstep(0.34, 0.0, abs(r - 2.0 - 0.1 * sin(atan(vAt.z, vAt.x) * 9.0 + uBreeze * 2.0)));
  diffuseColor = vec4(mix(c, vec3(0.93, 0.99, 1.0), froth * 0.6), 0.94);
}`);
  };
  m.customProgramCacheKey = () => `legendstale-spring-${fall}`;
  return m;
}

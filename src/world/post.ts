/* The finish on the picture. Drawn plainly, every effect stops at a hard edge: a bolt is a bright line with nothing
   round it, a fireball a disc, a beam a tube with a crisp outline, and the world reads as shapes laid on shapes. Real
   light doesn't: anything bright spills a little into the air round it. So after the world is drawn, the bright things
   alone (whatever is drawn as light: added on, or laid on as glow) are drawn again, small, on black, blurred into a
   haze, and added back over the picture. And the shapes the effects are made of fade out toward their outlines rather
   than ending on them (see `soften`). Cheap enough for a phone: the bright things are few, and the haze is worked out
   at a quarter of the size. (After Godwars' post.ts, which is proven on phones.) */
import * as THREE from 'three';

/** What's drawn into the glow. */
export const GLOW_LAYER = 1;
/** 1 while the glow is being drawn. Faint light (a haze, a soft puff) counts for little there, its strength
    cubed, so only bright cores bloom and a cloud of faint puffs doesn't add up into a ball of glare. */
export const GLOW_PASS = { value: 0 };
/** How much smaller the glow is drawn than the screen: points (sparks, puffs) are sized in pixels, so they must shrink
    by as much there, or each would bloom several times its own size. */
export const GLOW_SHRINK = { value: 0.25 };

/** What glows this frame, gathered as the scene's matrices are worked out (see sweep in scene.ts): only the topmost of
    any that glow one inside another, since drawing one draws what's in it. */
export const GLOWING: THREE.Object3D[] = [];

/** The glow is drawn from a scene of its own, holding just what glows. Drawn from the world itself, a second time and with
    its lights left out, it had three.js walk every bone and stone again, and take the lights for changed: twice a
    frame, for every material there is, it worked its shader out afresh. */
class GlowScene extends THREE.Scene {
  constructor() {
    super();
    this.matrixWorldAutoUpdate = false;
    // (Borrowed, not moved: what glows still belongs to the world.)
    this.children = GLOWING;
  }
}

/** A stand-in for a material that's wanted for two kinds of thing at once (on skin that moves and on a hat; on the
    screen and in the glow). Each kind takes a shader of its own, and with one material for both three.js works out
    afresh which is wanted at every change over, every frame. Everything it is, it is by looking to the real one, so
    whatever changes there changes here. */
export function standIn<M extends THREE.Material>(m: M): M {
  let own = 0;
  return Object.create(m, {
    version: {
      get: () => m.version + own,
      set: (v: number) => (own = v - m.version),
    },
  }) as M;
}
/** Those for the glow, which is drawn into a texture. */
const twins = new WeakMap<THREE.Material, THREE.Material>();
function twin(m: THREE.Material): THREE.Material {
  let t = twins.get(m);
  if (!t) twins.set(m, (t = standIn(m)));
  return t;
}
const lent: THREE.Mesh[] = [];
const owed: (THREE.Material | THREE.Material[])[] = [];
/** Give everything that glows its stand-in material, until `back`. */
function lend(o: THREE.Object3D) {
  const mesh = o as THREE.Mesh;
  const mat = mesh.material;
  if (mat && !Array.isArray(mat) && (o.layers.mask & (1 << GLOW_LAYER)) !== 0) {
    lent.push(mesh);
    owed.push(mat);
    mesh.material = twin(mat);
  }
  for (const c of o.children) if (c.visible) lend(c);
}
function back() {
  for (let i = 0; i < lent.length; i++) lent[i].material = owed[i];
  lent.length = owed.length = 0;
}

const QUAD_VERT = `varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

/** A separable blur: nine taps along one direction. */
const BLUR_FRAG = `uniform sampler2D map;
uniform vec2 step;
varying vec2 vUv;
void main() {
  vec4 c = texture2D(map, vUv) * 0.2270270270;
  c += (texture2D(map, vUv + step * 1.3846153846) + texture2D(map, vUv - step * 1.3846153846)) * 0.3162162162;
  c += (texture2D(map, vUv + step * 3.2307692308) + texture2D(map, vUv - step * 3.2307692308)) * 0.0702702703;
  gl_FragColor = c;
}`;

/** The two blurs, the tight one and the wide one, added over the picture as light. */
const ADD_FRAG = `uniform sampler2D near;
uniform sampler2D far;
uniform float amount;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(near, vUv).rgb * 0.7 + texture2D(far, vUv).rgb * 0.45;
  // (Only what's really bright spills: a wide floor of dim light doesn't wash the picture over. And soft at the top, so
  // a blaze of glow tips toward white gently, not as a flat sheet.)
  c = max(c - 0.4, 0.0) * 1.5;
  c = 1.0 - exp(-c * amount * 1.6);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/** The corners a touch darker, as through a lens: it draws the eye in and holds the picture together. */
const VIGNETTE_FRAG = `uniform float amount;
uniform float aspect;
varying vec2 vUv;
void main() {
  vec2 d = (vUv - 0.5) * vec2(aspect, 1.0);
  float k = smoothstep(0.35, 1.05, length(d) / max(1.0, aspect * 0.62));
  gl_FragColor = vec4(vec3(1.0 - amount * k), 1.0);
}`;

export class PostFx {
  private a: THREE.WebGLRenderTarget;
  private b: THREE.WebGLRenderTarget;
  private c: THREE.WebGLRenderTarget;
  private d: THREE.WebGLRenderTarget;
  private quadScene = new THREE.Scene();
  private glowScene = new GlowScene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: THREE.Mesh;
  private blurMat: THREE.ShaderMaterial;
  private addMat: THREE.ShaderMaterial;
  private vignetteMat: THREE.ShaderMaterial;
  private clear = new THREE.Color();
  private w = 0;
  private h = 0;
  /** Set false if this device can't draw into textures: the world is then drawn just as it was. */
  enabled = true;

  constructor() {
    const rt = (depth: boolean) => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    // (The bright things at a quarter size, and a scratch for the blur; then an eighth, for the wide haze.)
    this.a = rt(true);
    this.b = rt(false);
    this.c = rt(false);
    this.d = rt(false);
    this.blurMat = new THREE.ShaderMaterial({ uniforms: { map: { value: null }, step: { value: new THREE.Vector2() } }, vertexShader: QUAD_VERT, fragmentShader: BLUR_FRAG, depthTest: false, depthWrite: false });
    this.addMat = new THREE.ShaderMaterial({
      uniforms: { near: { value: null }, far: { value: null }, amount: { value: 1 } },
      vertexShader: QUAD_VERT,
      fragmentShader: ADD_FRAG,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.AdditiveBlending,
    });
    this.vignetteMat = new THREE.ShaderMaterial({
      uniforms: { amount: { value: 0.16 }, aspect: { value: 1 } },
      vertexShader: QUAD_VERT,
      fragmentShader: VIGNETTE_FRAG,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: THREE.MultiplyBlending,
      premultipliedAlpha: true,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.blurMat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  private size(renderer: THREE.WebGLRenderer) {
    const s = renderer.getDrawingBufferSize(v2);
    if (s.x === this.w && s.y === this.h) return;
    this.w = s.x;
    this.h = s.y;
    this.a.setSize(Math.max(1, Math.round(s.x / 4)), Math.max(1, Math.round(s.y / 4)));
    this.b.setSize(this.a.width, this.a.height);
    this.c.setSize(Math.max(1, Math.round(s.x / 8)), Math.max(1, Math.round(s.y / 8)));
    this.d.setSize(this.c.width, this.c.height);
    this.vignetteMat.uniforms.aspect.value = s.x / Math.max(1, s.y);
  }

  private pass(renderer: THREE.WebGLRenderer, mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) {
    this.quad.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(this.quadScene, this.quadCam);
  }

  /** Blur `from` into `to` (through `via`), each pass wider than the last. */
  private blur(renderer: THREE.WebGLRenderer, from: THREE.WebGLRenderTarget, via: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, times: number, spread: number) {
    let src = from;
    for (let i = 0; i < times; i++) {
      const s = spread * (1 + i);
      this.blurMat.uniforms.map.value = src.texture;
      (this.blurMat.uniforms.step.value as THREE.Vector2).set(s / src.width, 0);
      this.pass(renderer, this.blurMat, via);
      this.blurMat.uniforms.map.value = via.texture;
      (this.blurMat.uniforms.step.value as THREE.Vector2).set(0, s / via.height);
      this.pass(renderer, this.blurMat, to);
      src = to;
    }
  }

  /** Whether there's a glow made ready for this picture. */
  private lit = false;

  /** Before the world is drawn: the glow round bright things, made ready off the screen. (Before, not after: a phone's
      chip works on the screen's picture in its own small memory, and to turn from it to another and back again it must
      put by the whole of it, four samples to the pixel and their depths, and fetch it all in again.) */
  before(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, glow: number) {
    this.lit = false;
    if (!this.enabled || glow <= 0 || !GLOWING.length) return;
    this.size(renderer);
    const autoClear = renderer.autoClear;
    const layers = camera.layers.mask;
    renderer.getClearColor(this.clear);
    const clearAlpha = renderer.getClearAlpha();
    // (The shadows wait for the world's own drawing.)
    const shadows = renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate = false;
    try {
      // The bright effects alone, small, on black...
      this.glowScene.fog = scene.fog;
      for (const o of GLOWING) lend(o);
      camera.layers.set(GLOW_LAYER);
      renderer.setRenderTarget(this.a);
      renderer.setClearColor(0x000000, 1);
      renderer.autoClear = true;
      GLOW_PASS.value = 1;
      GLOW_SHRINK.value = this.a.height / Math.max(1, this.h);
      renderer.render(this.glowScene, camera);
      back();
      GLOW_PASS.value = 0;
      camera.layers.mask = layers;
      renderer.setClearColor(this.clear, clearAlpha);
      // ...blurred twice over: tight round each, and wide.
      this.blur(renderer, this.a, this.b, this.a, 1, 1);
      this.blur(renderer, this.a, this.d, this.c, 2, 1.2);
      this.addMat.uniforms.near.value = this.a.texture;
      this.addMat.uniforms.far.value = this.c.texture;
      this.addMat.uniforms.amount.value = glow;
      this.lit = true;
    } catch {
      // Drawing into textures isn't supported here: carry on without.
      this.enabled = false;
    } finally {
      back();
      GLOW_PASS.value = 0;
      camera.layers.mask = layers;
      renderer.setClearColor(this.clear, clearAlpha);
      renderer.autoClear = autoClear;
      renderer.shadowMap.needsUpdate = shadows;
      renderer.setRenderTarget(null);
    }
  }

  /** After the world is drawn to the screen: that glow added over it, and the lens's corners. */
  render(renderer: THREE.WebGLRenderer, vignette: number) {
    if (!this.enabled) return;
    this.size(renderer);
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;
    if (this.lit) this.pass(renderer, this.addMat, null);
    if (vignette > 0) {
      this.vignetteMat.uniforms.amount.value = vignette;
      this.pass(renderer, this.vignetteMat, null);
    }
    renderer.autoClear = autoClear;
  }

  dispose() {
    GLOWING.length = 0;
    for (const t of [this.a, this.b, this.c, this.d]) t.dispose();
    this.blurMat.dispose();
    this.addMat.dispose();
    this.vignetteMat.dispose();
  }
}

const v2 = new THREE.Vector2();

/** Whether a material is drawn as light: added on, or laid on premultiplied as glow (the effect cards). Not the screen
    overlays (a flash, the speed lines): those are drawn over everything, and are no part of the world to glow. */
export function isLight(m: THREE.Material): boolean {
  if (!m.depthTest || !m.visible) return false;
  if (m.blending === THREE.AdditiveBlending) return true;
  return m.blending === THREE.CustomBlending && m.blendSrc === THREE.OneFactor && m.blendDst === THREE.OneMinusSrcAlphaFactor;
}

/**
 * A shape made of light fades toward its outline, where it's seen edge on, instead of stopping hard at it: a beam is a
 * soft shaft, not a tube; an orb a glow, not a disc. (Faces turned square to the eye are untouched: a card, a ring
 * seen from above.)
 */
/** The lie of the land, for shapes of light to fade into where they meet it rather than end in a hard line: a map of
    its heights (see setGround), shared by every such shader. */
export const GROUND = {
  map: { value: null as THREE.DataTexture | null },
  /** Where the map lies (its least x and z) and how many of it there are to a unit, across and down. */
  box: { value: new THREE.Vector4(0, 0, 0, 0) },
  /** The lowest height on it, and the span from there to the highest. */
  span: { value: new THREE.Vector2(-1000, 0) },
};
/** How far above the ground a shape of light takes to come up to its full strength. */
const GROUND_FADE = 0.8;

/** Map the land's heights (once per field). */
export function setGround(heightAt: (x: number, z: number) => number, halfX: number, halfZ: number) {
  const N = 128;
  const x0 = -halfX - 4;
  const z0 = -halfZ - 4;
  const wx = (halfX + 4) * 2;
  const wz = (halfZ + 4) * 2;
  const h = new Float32Array(N * N);
  let lo = Infinity;
  let hi = -Infinity;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const y = heightAt(x0 + (wx * (i + 0.5)) / N, z0 + (wz * (j + 0.5)) / N);
      h[j * N + i] = y;
      lo = Math.min(lo, y);
      hi = Math.max(hi, y);
    }
  const span = Math.max(hi - lo, 1e-3);
  const data = new Uint8Array(N * N * 4);
  for (let k = 0; k < N * N; k++) data[k * 4] = Math.round(((h[k] - lo) / span) * 255);
  GROUND.map.value?.dispose();
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  GROUND.map.value = tex;
  GROUND.box.value.set(x0, z0, 1 / wx, 1 / wz);
  GROUND.span.value.set(lo, span);
}

/** Whether a shape stands up enough to meet the ground edge-on (a dome, a pillar, a ball): a flat ring or a thin hoop
    lies along it, and fading it would wipe it out. */
export function standsUp(geo: THREE.BufferGeometry): boolean {
  if (geo.userData.lsStands === undefined) {
    if (!geo.boundingBox) geo.computeBoundingBox();
    const s = geo.boundingBox!.getSize(new THREE.Vector3());
    const most = Math.max(s.x, s.y, s.z);
    const least = Math.min(s.x, s.y, s.z);
    geo.userData.lsStands = most > 0 && least / most > 0.12;
    // (Which way a flat one's thin side points, in its own frame: 0, 1 or 2 for x, y or z.)
    geo.userData.lsThin = most > 0 && least / most < 0.02 ? (least === s.x ? 0 : least === s.y ? 1 : 2) : -1;
  }
  return geo.userData.lsStands;
}

/** Whether a shape is flat (a ring, a disc, a sheet) and lies along the ground: a wide one would bloom into a wash of
    light over the whole field, so it doesn't glow. (A flat card standing up to face you still does.) */
export function lying(o: THREE.Object3D): boolean {
  const geo = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
  if (!geo || !(o as THREE.Mesh).isMesh) return false;
  standsUp(geo);
  const thin = geo.userData.lsThin as number;
  if (thin < 0) return false;
  const e = o.matrixWorld.elements;
  const x = e[thin * 4];
  const y = e[thin * 4 + 1];
  const z = e[thin * 4 + 2];
  return y * y > 0.6 * (x * x + y * y + z * z);
}

/** Fade a shape of light toward its outline, and (`ground`) where it goes into the ground. */
export function soften(m: THREE.MeshBasicMaterial, ground = false) {
  if (m.userData.soft) return;
  m.userData.soft = true;
  const g = ground && m.depthTest && GROUND.map.value !== null;
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    before?.call(m, shader, renderer);
    shader.uniforms.uLsGlowPass = GLOW_PASS;
    if (g) {
      shader.uniforms.uLsGround = GROUND.map;
      shader.uniforms.uLsBox = GROUND.box;
      shader.uniforms.uLsSpan = GROUND.span;
    }
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', `varying vec3 vLsN;\nvarying vec3 vLsV;\n${g ? 'varying vec3 vLsW;\n' : ''}void main() {`)
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
  vec3 lsN = normal;
  #ifdef USE_INSTANCING
  lsN = mat3( instanceMatrix ) * lsN;
  #endif
  vLsV = -mvPosition.xyz;
  // (A shape with no facing of its own is taken as facing the eye.)
  vLsN = dot( lsN, lsN ) > 0.0 ? normalMatrix * lsN : vLsV;${
    g
      ? `
  vec4 lsW = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
  lsW = instanceMatrix * lsW;
  #endif
  vLsW = ( modelMatrix * lsW ).xyz;`
      : ''
  }`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `varying vec3 vLsN;\nvarying vec3 vLsV;\nuniform float uLsGlowPass;\n${g ? 'varying vec3 vLsW;\nuniform sampler2D uLsGround;\nuniform vec4 uLsBox;\nuniform vec2 uLsSpan;\n' : ''}void main() {`,
      )
      .replace(
        '#include <opaque_fragment>',
        `float lsEdge = smoothstep( 0.0, 0.32, abs( dot( normalize( vLsN ), normalize( vLsV ) ) ) );${
          g
            ? `
  float lsFloor = uLsSpan.x + uLsSpan.y * texture2D( uLsGround, ( vLsW.xz - uLsBox.xy ) * uLsBox.zw ).r;
  lsEdge *= smoothstep( 0.0, ${GROUND_FADE.toFixed(2)}, vLsW.y - lsFloor );`
            : ''
        }
  outgoingLight *= lsEdge;
  diffuseColor.a *= lsEdge;
  diffuseColor.a *= mix( 1.0, diffuseColor.a * diffuseColor.a, uLsGlowPass );
  #include <opaque_fragment>`,
      );
  };
  const key = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => key() + (g ? '|ls-soft-g' : '|ls-soft');
  m.needsUpdate = true;
}

/* Somebody's picture, taken in the running game: their head and shoulders, out of the world they're standing in and nothing else of
   it, by the same light wherever that is and whatever the hour. Yours is taken like this on the phone (see `sit` in scene.ts and
   ui/faces.ts), once for each way you've looked; everybody else's were, by scripts/faces.cjs, and came with the game.

   It's done a step at a time, a frame to each, so that none of it's felt: a tiny one first, only to see where their head comes to
   (a hat, antlers, a great deal of hair), then the picture, set by that so all of it's in; and then it's fetched back. */
import * as THREE from 'three';
import { RIM_LIGHT } from './art';
import { CLEARING } from './clearing';
import { gradeExposure } from './look';

/** Dots across the tiny one. */
const TINY = 128;
/** A layer that nothing else is on. */
const LAYER = 9;
/** Which way round to one side they're seen from, how much from above, how far off (times their size), and through how long a lens. */
const ASIDE = 0.4;
const ABOVE = 0.01;
const AWAY = 5.2;
const LENS = 24;
/** What the lens is on: that far up from the neck. */
const MIDDLE = 0.12;
/** What's shown, in their own size from the neck: as far down as this, and across at the least and the most (half of it). */
const CHEST = 0.26;
const LEAST = 0.32;
const MOST = 1;
/** Further out to the side than this is wings, and they can go out of the picture. */
const WINGS = 0.66;

export interface Sitter {
  root: THREE.Object3D;
  /** What's not to be in it (whatever's in their hands). */
  without?: THREE.Object3D[];
}
export interface PortraitOpts {
  /** Dots across. */
  size: number;
  /** How far out to the side is still their head, and not wings (see WINGS). */
  span?: number;
  /** In a gold ring, on a pale ground; or else with nothing behind them at all. */
  ring?: boolean;
  /** It'll be in one: all of their head's to be inside a circle. */
  round?: boolean;
}

const QUAD = `varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4( position.xy, 0.0, 1.0 );
}`;
/** Brought down to half the size (four dots to one), with a soft dark line about them; and the ring, if there's to be one. */
const FINISH = `uniform sampler2D map;
uniform float uDot;
uniform float uRing;
varying vec2 vUv;
vec4 at( vec2 p ) { return texture2D( map, clamp( p, 0.0, 1.0 ) ); }
void main() {
  vec4 c = at( vUv );
  if ( uRing < 0.5 ) {
    gl_FragColor = vec4( c.a > 0.004 ? c.rgb / c.a : vec3( 0.0 ), c.a );
    return;
  }
  float line = 0.0;
  for ( int i = 0; i < 16; i ++ ) {
    float a = float( i ) * 0.3926991;
    line += at( vUv + vec2( cos( a ), sin( a ) ) * ( i % 2 == 0 ? 0.009 : 0.006 ) ).a;
  }
  line = min( 1.0, line * 0.28 );
  float d = distance( vUv, vec2( 0.5 ) ), soft = uDot * 0.75;
  // (The ground: pale, a little deeper toward the foot.)
  vec3 col = mix( vec3( 0.80, 0.72, 0.70 ), vec3( 0.97, 0.91, 0.86 ), smoothstep( 0.0, 0.85, vUv.y + 0.12 - d * 0.25 ) );
  col = mix( col, vec3( 0.16, 0.10, 0.17 ), line * 0.85 );
  col = col * ( 1.0 - c.a ) + c.rgb;
  // (Gold, lit from over them, with a dark edge either side.)
  vec3 gold = mix( vec3( 0.647, 0.408, 0.122 ), vec3( 1.0, 0.914, 0.659 ), vUv.y );
  col = mix( col, vec3( 0.10, 0.07, 0.19 ), smoothstep( 0.424 - soft, 0.424 + soft, d ) );
  col = mix( col, gold, smoothstep( 0.438 - soft, 0.438 + soft, d ) );
  col = mix( col, vec3( 0.10, 0.07, 0.19 ), smoothstep( 0.474 - soft, 0.474 + soft, d ) );
  gl_FragColor = vec4( col, 1.0 - smoothstep( 0.488 - soft, 0.488 + soft, d ) );
}`;

/** Where the picture's to be, from the tiny one: its middle and half its width, in their own size from the neck. */
export function framed(tiny: Uint8Array, n: number, reach: number, round: boolean, span = WINGS): { x: number; y: number; r: number } {
  const at = (i: number) => ((i + 0.5) / n) * 2 * reach - reach;
  // (Only the two ends of each row are wanted.)
  const dots: [number, number][] = [];
  let [left, right] = [0, 0];
  for (let j = 0; j < n; j++) {
    const y = at(j) + MIDDLE;
    if (y < 0.05) continue;
    let [a, b] = [Infinity, -Infinity];
    for (let i = 0; i < n; i++) {
      const x = at(i);
      if (tiny[(j * n + i) * 4 + 3] < 40 || Math.abs(x) > span) continue;
      a = Math.min(a, x);
      b = Math.max(b, x);
    }
    if (a > b) continue;
    dots.push([a, y], [b, y]);
    left = Math.min(left, Math.max(a, -0.52));
    right = Math.max(right, Math.min(b, 0.52));
  }
  const x = (left + right) / 2;
  const [room, over] = round ? [0.79, 0.79] : [0.93, 0.94];
  let r = LEAST;
  for (; r < MOST; r += 0.01) {
    const y = r - CHEST;
    if (dots.every(([a, b]) => (round ? Math.hypot(a - x, Math.max(0, b - y)) < room * r : Math.abs(a - x) < room * r && b - y < over * r))) break;
  }
  return { x, y: r - CHEST, r };
}

let kit: { tiny: THREE.WebGLRenderTarget; big: THREE.WebGLRenderTarget; out: THREE.WebGLRenderTarget; cam: THREE.PerspectiveCamera; quad: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>; eye: THREE.OrthographicCamera; set: THREE.Scene } | null = null;
function tools(size: number) {
  if (kit?.out.width === size) return kit;
  away();
  const target = (n: number, depth: boolean) => new THREE.WebGLRenderTarget(n, n, { depthBuffer: depth, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  // (Said to be a headset's: then it's drawn with the very shaders the screen is, and there's nothing new to make ready.)
  const like = (t: THREE.WebGLRenderTarget) => {
    t.texture.colorSpace = THREE.SRGBColorSpace;
    return Object.assign(t, { isXRRenderTarget: true });
  };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { map: { value: null }, uDot: { value: 1 / size }, uRing: { value: 0 } }, vertexShader: QUAD, fragmentShader: FINISH, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending }));
  quad.frustumCulled = false;
  const set = new THREE.Scene();
  set.add(quad);
  const cam = new THREE.PerspectiveCamera(LENS, 1, 0.05, 60);
  cam.layers.set(LAYER);
  return (kit = { tiny: like(target(TINY, true)), big: like(target(size * 2, true)), out: target(size, false), cam, quad, eye: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), set });
}
/** All that's kept for it, let go of. */
export function away() {
  if (!kit) return;
  for (const t of [kit.tiny, kit.big, kit.out]) t.dispose();
  kit.quad.geometry.dispose();
  kit.quad.material.dispose();
  kit = null;
}

const v = new THREE.Vector3();
const clear = new THREE.Color();
const facing = new THREE.Quaternion();

/** Draw them, and nobody and nothing else, into `into`. */
function draw(renderer: THREE.WebGLRenderer, scene: THREE.Scene, who: Sitter, cam: THREE.Camera, into: THREE.WebGLRenderTarget, away: THREE.Vector3) {
  const undo: (() => void)[] = [];
  const put = <T extends object, K extends keyof T>(o: T, k: K, to: T[K]) => {
    const was = o[k];
    undo.push(() => (o[k] = was));
    o[k] = to;
  };
  const show = (o: THREE.Object3D, face = false) => {
    if (who.without?.includes(o)) return;
    face ||= o.name === 'head';
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    // (Nor whatever's only light about them, unless it's in their eyes.)
    if (!m || face || Array.isArray(m) || m.blending !== THREE.AdditiveBlending) {
      const was = o.layers.mask;
      undo.push(() => (o.layers.mask = was));
      o.layers.enable(LAYER);
    }
    for (const c of o.children) show(c, face);
  };
  show(who.root);
  put(who.root, 'visible', true);
  // By daylight, over the lens's left shoulder. (There are as many lights as ever, or every shader would have to be worked out again.)
  let suns = 0;
  for (const l of scene.children as THREE.Light[]) {
    if (!l.isLight) continue;
    const was = l.layers.mask;
    undo.push(() => (l.layers.mask = was));
    l.layers.enable(LAYER);
    const sun = l as THREE.DirectionalLight;
    const color = l.color.clone();
    undo.push(() => l.color.copy(color));
    if (sun.isDirectionalLight) {
      const nth = suns++;
      if (nth > 1) {
        // (Those two only carry numbers, for clouds and haze: see lighting.ts.)
        l.color.setRGB(0, 0, 0);
        continue;
      }
      put(l, 'intensity', nth ? 0.5 : 2.75);
      l.color.set(nth ? '#c4d2f6' : '#ffeed8');
      if (sun.castShadow) put(sun.shadow, 'intensity', 0);
      const at = l.matrixWorld.clone();
      undo.push(() => l.matrixWorld.copy(at));
      const side = nth ? 1.25 : -0.62;
      const [s, c] = [Math.sin(side), Math.cos(side)];
      sun.target.matrixWorld.decompose(v, facing, new THREE.Vector3());
      l.matrixWorld.makeTranslation(v.x + 90 * (away.x * c + away.z * s), v.y + (nth ? 20 : 62), v.z + 90 * (away.z * c - away.x * s));
    } else if ((l as THREE.HemisphereLight).isHemisphereLight) {
      const low = (l as THREE.HemisphereLight).groundColor;
      const g = low.clone();
      undo.push(() => low.copy(g));
      l.color.set('#d5def8');
      low.set('#cdb398');
      put(l, 'intensity', 1.5);
    } else put(l, 'intensity', 0);
  }
  const fog = scene.fog as THREE.Fog | null;
  if (fog) {
    put(fog, 'near', 1e5);
    put(fog, 'far', 2e5);
  }
  const rim = RIM_LIGHT.value.clone();
  undo.push(() => RIM_LIGHT.value.copy(rim));
  RIM_LIGHT.value.set('#3e3a3a').multiplyScalar(0.5);
  put(CLEARING.uGap, 'value', 0);
  put(scene, 'background', null);
  put(renderer, 'toneMappingExposure', gradeExposure(1, 0));
  put(renderer.shadowMap, 'autoUpdate', false);
  put(renderer.shadowMap, 'needsUpdate', false);
  renderer.getClearColor(clear);
  const alpha = renderer.getClearAlpha();
  const target = renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(into);
    renderer.setClearColor(0x000000, 0);
    renderer.render(scene, cam);
  } finally {
    renderer.setRenderTarget(target);
    renderer.setClearColor(clear, alpha);
    for (const u of undo.reverse()) u();
  }
}

/** Take it: a step each time it's asked for the next, and the picture at the end of it (its rows from the foot up, as the chip has them). */
export function* portrait(renderer: THREE.WebGLRenderer, scene: THREE.Scene, who: Sitter, { size, ring = false, round = ring, span }: PortraitOpts): Generator<void, Uint8Array | null, void> {
  const head = who.root.getObjectByName('head');
  if (!head) return null;
  const { tiny, big, out, cam, quad, eye, set } = tools(size);
  const away = new THREE.Vector3();
  // (Everybody's as big as anybody else, in the picture: by how far up off their feet their head is.)
  let big1 = 1;
  const aim = () => {
    head.getWorldPosition(v);
    big1 = Math.max(0.5, (v.y - who.root.position.y) / 1.25);
    // (Whichever way their face is, and not their feet.)
    const ahead = new THREE.Vector3(0, 0, 1).applyQuaternion(head.getWorldQuaternion(facing));
    const own = new THREE.Vector3(0, 0, 1).applyQuaternion(who.root.getWorldQuaternion(facing));
    const yaw = (Math.hypot(ahead.x, ahead.z) > 0.5 && ahead.dot(own) > 0 ? Math.atan2(ahead.x, ahead.z) : Math.atan2(own.x, own.z)) + ASIDE;
    away.set(Math.sin(yaw), 0, Math.cos(yaw));
    const far = AWAY * big1;
    cam.up.set(0, 1, 0);
    cam.position.copy(v).addScaledVector(away, far);
    cam.position.y += (MIDDLE + ABOVE * AWAY) * big1;
    v.y += MIDDLE * big1;
    cam.lookAt(v);
    cam.updateMatrixWorld();
  };
  /** How much is seen: half across, where they are, in their own size. */
  const reach = Math.tan((LENS / 2) * (Math.PI / 180)) * Math.hypot(AWAY, ABOVE * AWAY);
  aim();
  cam.clearViewOffset();
  cam.updateProjectionMatrix();
  draw(renderer, scene, who, cam, tiny, away);
  yield;
  const dots = new Uint8Array(TINY * TINY * 4);
  renderer.readRenderTargetPixels(tiny, 0, 0, TINY, TINY, dots);
  const f = framed(dots, TINY, reach, round, span);
  aim();
  const full = 1000;
  const k = full / (2 * reach);
  cam.setViewOffset(full, full, (reach + f.x - f.r) * k, (reach + MIDDLE - f.y - f.r) * k, 2 * f.r * k, 2 * f.r * k);
  cam.updateProjectionMatrix();
  draw(renderer, scene, who, cam, big, away);
  quad.material.uniforms.map.value = big.texture;
  quad.material.uniforms.uRing.value = ring ? 1 : 0;
  const target = renderer.getRenderTarget();
  renderer.setRenderTarget(out);
  renderer.render(set, eye);
  renderer.setRenderTarget(target);
  yield;
  const px8 = new Uint8Array(size * size * 4);
  renderer.readRenderTargetPixels(out, 0, 0, size, size, px8);
  return px8;
}

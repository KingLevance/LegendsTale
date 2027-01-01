/* Shafts of sunlight: what comes down through the edge of a tree's leaves, and in at the windows of a school. Each is one
   flat strip lying along the light, turned about its own length to face you, and added to what's behind it: brightest when
   you're looking toward the sun, as they are, and hardly there with it behind you. They don't move, so once they're laid
   out it's all done by the graphics: one drawing, whatever the map. */
import * as THREE from 'three';
import type { Arena } from './arena';
import { BREEZE } from './foliage';

/** One shaft: where it lands, which way the light is from there (a unit's length), how long it is, and how wide. */
export interface Beam {
  x: number;
  y: number;
  z: number;
  to: [number, number, number];
  long: number;
  wide: number;
  strength: number;
}

/** The most of them on any one map. */
const MOST = 220;
const at = (n: number) => Math.abs(Math.sin(n * 12.9898 + 4.1) * 43758.5453) % 1;

/** Where they come down on a map: two or three by every tall enough tree, on the side the light gets past it. */
export function beamsOf(arena: Arena, sunAt: [number, number]): Beam[] {
  const [az, el] = sunAt.map((d) => (d * Math.PI) / 180);
  const to: Beam['to'] = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
  const trees = arena.obstacles.filter((o) => o.kind === 'tree' && !o.of && o.h > 2.5);
  // (With more trees than there's light for, it's every second one, or third, and not the first so many of them.)
  const step = Math.max(1, Math.ceil((trees.length * 2.5) / MOST));
  const out: Beam[] = [];
  trees.forEach((o, n) => {
    if (n % step) return;
    const many = 2 + Math.round(at(n));
    const edge = at(n + 0.5) < 0.5 ? -1 : 1;
    for (let i = 0; i < many; i++) {
      const own = at(n * 7 + i * 3.3);
      // Past the edge of its crown, half way up it: and from there down to the ground.
      const aside = edge * o.h * (0.2 + 0.13 * i + 0.06 * own);
      const up = o.h * (0.62 + 0.2 * own);
      const back = up / to[1];
      const x = o.x + Math.cos(az) * aside - to[0] * back;
      const z = o.z - Math.sin(az) * aside - to[2] * back;
      const y = arena.heightAt(x, z);
      if (y < -0.3) continue;
      out.push({ x, y: y - 0.2, z, to, long: Math.min(24, Math.max(12, back * 2.3)), wide: 0.7 + 1.3 * own, strength: 0.7 + 0.5 * at(n + i * 5.7) });
    }
  });
  return out;
}

export class Sunbeams {
  readonly mesh: THREE.Mesh;
  private uniforms: { uBreeze: { value: number }; uSun: { value: THREE.Color }; uMuch: { value: number }; uFar: { value: number } };

  /** `even`: as bright whichever way you look (indoors). */
  constructor(beams: Beam[], color: THREE.ColorRepresentation, private much: number, far = 46, even = false) {
    this.uniforms = { uBreeze: BREEZE, uSun: { value: new THREE.Color(color) }, uMuch: { value: much }, uFar: { value: far } };
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const foot = new Float32Array(beams.length * 4);
    const ray = new Float32Array(beams.length * 4);
    beams.forEach((b, i) => {
      foot.set([b.x, b.y, b.z, b.wide], i * 4);
      ray.set([b.to[0] * b.long, b.to[1] * b.long, b.to[2] * b.long, b.strength], i * 4);
    });
    geo.setAttribute('aFoot', new THREE.InstancedBufferAttribute(foot, 4));
    geo.setAttribute('aRay', new THREE.InstancedBufferAttribute(ray, 4));
    geo.instanceCount = beams.length;
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      // (Added to what's behind, but the brighter that is already, the less of it: nothing's ever burnt white by them.)
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneMinusDstColorFactor,
      blendDst: THREE.OneFactor,
      side: THREE.DoubleSide,
      vertexShader: `attribute vec4 aFoot, aRay;
uniform float uBreeze, uFar, uMuch;
varying vec2 vAt;
varying float vMuch, vOwn;
void main() {
  vec3 along = normalize(aRay.xyz);
  vec3 p = aFoot.xyz + aRay.xyz * position.y;
  vec3 look = p - cameraPosition;
  float d = length(look);
  look /= d;
  vec3 side = cross(along, look);
  float flat3 = length(side);
  // (A little wider where it lands than where it gets in.)
  p += side / max(flat3, 0.05) * position.x * aFoot.w * (1.0 - 0.35 * position.y);
  vAt = vec2(position.x, position.y);
  vOwn = fract(aFoot.x * 0.37 + aFoot.z * 0.73);
  float toward = ${even ? '1.0' : '0.42 + 0.58 * smoothstep(-0.2, 0.8, dot(look, along))'};
  float waver = 0.78 + 0.22 * sin(uBreeze * (0.35 + 0.3 * vOwn) + vOwn * 40.0);
  // None of it in your face, none past where the haze has everything, and none seen end on.
  vMuch = uMuch * aRay.w * toward * waver * smoothstep(1.5, 6.0, d) * smoothstep(uFar, uFar * 0.6, d) * smoothstep(0.1, 0.45, flat3);
  gl_Position = vMuch > 0.004 ? projectionMatrix * viewMatrix * vec4(p, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}`,
      fragmentShader: `uniform vec3 uSun;
uniform float uBreeze;
varying vec2 vAt;
varying float vMuch, vOwn;
void main() {
  float x = vAt.x;
  float soft = 1.0 - x * x;
  // (Leaves, or the bars of a window, across some of it.)
  float bars = 0.66 + 0.34 * sin(x * (5.0 + 4.0 * vOwn) + vOwn * 20.0 + 0.5 * sin(uBreeze * 0.4 + vOwn * 9.0));
  float k = soft * bars * smoothstep(0.0, 0.2, vAt.y) * smoothstep(1.0, 0.4, vAt.y);
  gl_FragColor = vec4(uSun * k * vMuch, 1.0);
}`,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }

  /** How much of them there is, of what there'd be on a clear day. */
  set(k: number) {
    this.uniforms.uMuch.value = this.much * k;
    this.mesh.visible = k > 0.02;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

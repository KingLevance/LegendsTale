// What a falling star, a thrown rock or a comet drags behind it: fire that wraps round the front of it and streams away down the
// way it came, coming apart into tongues till there's none; and the stone itself, burnt black and still molten in its cracks.
// (The fire's one strip, turned to the lens all the way down it, so it's never seen edge on nor ends in a flat cut.)

import * as THREE from 'three';
import { CRACK, NOISE } from './noise';

/** How far ahead of its middle the strip starts, and how wide it is either side, in its own halves. */
const AHEAD = 1.7;
const WIDE = 2.4;
const STRIP = (() => {
  const [long, wide] = [36, 2];
  const p: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= long; j++) for (let i = 0; i <= wide; i++) p.push((i / wide) * 2 - 1, j / long, 0);
  for (let j = 0; j < long; j++)
    for (let i = 0; i < wide; i++) {
      const a = j * (wide + 1) + i;
      idx.push(a, a + 1, a + wide + 1, a + 1, a + wide + 2, a + wide + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  return g;
})();

let count = 0;
const d = new THREE.Vector3();
/** A tail of fire. `soot`: how much of the burnt there is in it (0: all light). */
export function fireTail(soot: number) {
  const own = {
    uAt: { value: new THREE.Vector3() }, uWay: { value: new THREE.Vector3(0, 1, 0) }, uSag: { value: new THREE.Vector3() }, uLong: { value: 1 }, uR: { value: 1 },
    uA: { value: 1 }, uFlow: { value: 0 }, uSeed: { value: (count++ * 7.31) % 40 }, uSoot: { value: soot }, uColor: { value: new THREE.Color() },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: own, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `
uniform vec3 uAt, uWay, uSag;
uniform float uLong, uR;
varying vec2 vQ;
vec3 path(float s) {
  float k = max(0.0, s) / uLong;
  return uAt + uWay * s + uSag * k * k;
}
void main() {
  float s = mix(-${AHEAD.toFixed(1)} * uR, uLong, position.y);
  vec3 p = path(s);
  vec3 along = normalize(path(s + 0.05 * uR) - path(s - 0.05 * uR));
  vec3 side = cross(along, p - cameraPosition);
  side /= max(0.0001, length(side));
  vQ = vec2(position.x * ${WIDE.toFixed(1)}, s / uR);
  gl_Position = projectionMatrix * viewMatrix * vec4(p + side * position.x * ${WIDE.toFixed(1)} * uR, 1.0);
}`,
    fragmentShader: `
uniform float uLong, uR, uA, uFlow, uSeed, uSoot;
uniform vec3 uColor;
varying vec2 vQ;
${NOISE}
void main() {
  float y = vQ.y;
  float k = clamp(y * uR / uLong, 0.0, 1.0);
  // It wavers, more the further back it is.
  float x = vQ.x + (noise(vec2(y * 0.32 - uFlow * 0.5, uSeed), 32.0) - 0.5) * 1.5 * smoothstep(0.0, 0.7, k);
  float big = noise(vec2(y * 0.5 - uFlow, x * 1.1 + 20.0 + uSeed), 64.0);
  float fine = noise(vec2(y * 1.0 - uFlow * 2.0, x * 3.1 + 60.0 + uSeed), 128.0);
  float torn = big * 0.62 + fine * 0.38;
  // Round the front of it, and drawn away to nothing.
  float wide = y < 0.0 ? 1.3 * sqrt(max(0.0, 1.0 - (y * y) / 2.2)) : 1.3 * pow(1.0 - k, 0.7);
  wide *= 1.0 + (torn - 0.5) * mix(0.25, 1.7, smoothstep(0.0, 0.5, k));
  float in1 = 1.0 - abs(x) / max(0.001, wide);
  float body = smoothstep(0.0, 0.6, in1);
  // Coming apart into tongues.
  body *= mix(1.0, smoothstep(0.3, 0.72, torn), smoothstep(0.12, 0.85, k));
  body *= 1.0 - smoothstep(0.72, 1.0, k);
  // (Round the stone, not over the face of it.)
  body *= mix(1.0, smoothstep(0.62, 1.08, length(vQ)), uSoot * 0.9);
  float hot = body * (1.0 - 0.85 * k) * (0.6 + 0.8 * torn);
  vec3 dark = mix(uColor, uColor * vec3(0.5, 0.2, 0.14), uSoot);
  vec3 bright = mix(uColor, vec3(1.0, 0.93, 0.74), 0.72);
  vec3 col = mix(dark, uColor, smoothstep(0.08, 0.42, hot));
  col = mix(col, bright, smoothstep(0.42, 0.85, hot));
  col = mix(col, vec3(1.0, 0.985, 0.94), smoothstep(0.85, 1.15, hot));
  float cover = body * mix(0.45, 0.86, uSoot) * uA;
  // (And the light off it, all round, that hides nothing.)
  float far = length(vec2(x, min(0.0, y))) / 2.3;
  float halo = mix(1.0, smoothstep(0.7, 1.1, length(vQ)), uSoot) * pow(max(0.0, 1.0 - far), 2.2) * (1.0 - k) * (1.0 - k) * 0.4 * uA;
  gl_FragColor = vec4(col * body * uA * mix(1.0, cover, 0.25) + uColor * halo, cover);
}`,
  });
  const mesh = new THREE.Mesh(STRIP, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  return {
    mesh,
    /** From (x, y, z), streaming the way of `way` (any length), `long` of it, round something `r` across its half; and how far
        the end of it's been left off that line (what it's falling along being a curve). */
    pose(x: number, y: number, z: number, way: THREE.Vector3, r: number, long: number, color: THREE.ColorRepresentation, a: number, t: number, sx = 0, sy = 0, sz = 0) {
      mesh.visible = a > 0.01 && r > 0.01 && way.lengthSq() > 0.000001;
      if (!mesh.visible) return;
      own.uAt.value.set(x, y, z);
      own.uWay.value.copy(d.copy(way).normalize());
      own.uSag.value.set(sx, sy, sz);
      own.uLong.value = Math.max(0.01, long);
      own.uR.value = r;
      own.uA.value = a;
      // (Round again every 64, where what it's torn by does too.)
      own.uFlow.value = (t * 7) % 64;
      own.uColor.value.set(color);
    },
  };
}

/** A stone that's come a long way: lumps and hollows, not the sides of a die. */
export const STONE = (() => {
  const g = new THREE.IcosahedronGeometry(1, 5);
  const p = g.attributes.position;
  const n = new Float32Array(p.count * 3);
  const v = new THREE.Vector3();
  const rough = (q: THREE.Vector3) => 1 + 0.13 * Math.sin(q.x * 3.1 + q.y * 1.7) + 0.11 * Math.sin(q.y * 4.3 - q.z * 2.2 + 1) + 0.07 * Math.sin(q.z * 7.1 + q.x * 5.3) + 0.04 * Math.sin(q.x * 13 + q.y * 11 - q.z * 9);
  const [e1, e2, a, b, c] = [0, 1, 2, 3, 4].map(() => new THREE.Vector3());
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    // (Which way it faces there, from two points close by, so no edge shows between one side of it and the next.)
    e1.set(v.y, -v.x, 0.31).cross(v).normalize();
    e2.crossVectors(v, e1);
    const out = (o: THREE.Vector3, q: THREE.Vector3) => o.copy(q).normalize().multiplyScalar(rough(o));
    out(a, v);
    out(b, c.copy(v).addScaledVector(e1, 0.03)).sub(a);
    out(e1, c.copy(v).addScaledVector(e2, 0.03)).sub(a);
    b.cross(e1).normalize();
    if (b.dot(v) < 0) b.negate();
    p.setXYZ(i, a.x, a.y, a.z);
    n.set([b.x, b.y, b.z], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  return g;
})();
/** Its own burnt black, with what's still molten showing in the cracks (its `emissive`'s the colour of that). */
export function stoneMat() {
  const mat = new THREE.MeshPhongMaterial({ color: '#3a2720', emissive: '#ff5a1c', emissiveIntensity: 1, shininess: 6 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = 'varying vec3 vStone;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vStone = position;');
    s.fragmentShader = `varying vec3 vStone;\n${NOISE}\n${CRACK}\n` + s.fragmentShader.replace('#include <emissivemap_fragment>', `
  float split = 1.0 - smoothstep(0.02, 0.2, crack(vStone.xy * 2.1 + vStone.z * vec2(1.3, -0.9) + 30.0));
  totalEmissiveRadiance *= 0.1 + 1.5 * split;
  diffuseColor.rgb *= 0.7 + 0.6 * noise(vStone.xy * 5.0 + vStone.z * vec2(3.0, 4.0) + 40.0, 4096.0);`);
  };
  mat.customProgramCacheKey = () => 'legendstale-meteor';
  return mat;
}

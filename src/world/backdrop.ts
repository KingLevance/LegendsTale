/* What lies beyond a battlefield: rows of hills, peaks, dunes or towers along the horizon, each paler than the one before
   it, standing in the mist. A ring of flat shapes that goes with the camera, drawn straight after the sky and behind
   everything, so it costs next to nothing and never comes any nearer. */
import * as THREE from 'three';
import { rng } from '../engine/rng';
import { HAZE_FOCUS } from './look';

type Shape = 'hills' | 'peaks' | 'dunes' | 'firs' | 'dead' | 'city' | 'shards' | 'isles';
/** One row: its shape, how high it stands (degrees), its colour, and how much of that colour the air lets through. */
type Row = [Shape, number, string, number];
const ROWS: Record<string, Row[]> = {
  border: [['peaks', 9, '#7d93c4', 0.4], ['hills', 6, '#6f97a0', 0.5], ['firs', 4.2, '#4f8060', 0.62]],
  magacia: [['peaks', 12, '#a3b2dc', 0.4], ['isles', 11, '#b7a0c4', 0.5], ['hills', 4.5, '#8fb0a0', 0.5]],
  exam: [['peaks', 9, '#8fa3d6', 0.4], ['city', 14, '#b98c94', 0.5], ['city', 8, '#96708a', 0.62]],
  stair: [['isles', 15, '#8f7cc4', 0.4], ['peaks', 5, '#7a6ab4', 0.45], ['isles', 7, '#6a58a4', 0.55]],
  bog: [['hills', 7, '#6c7f78', 0.4], ['dead', 7, '#4c5a4a', 0.55], ['firs', 4, '#3f4f3c', 0.7]],
  dunes: [['peaks', 8, '#c08a86', 0.35], ['dunes', 6.5, '#d79a68', 0.55], ['dunes', 4, '#c4824e', 0.6]],
  crypt: [['peaks', 11, '#7a5f94', 0.45], ['city', 9, '#5d4778', 0.6], ['dead', 5.5, '#4a3a58', 0.72]],
  pass: [['peaks', 26, '#7f9ccc', 0.5], ['peaks', 17, '#6283ba', 0.6], ['firs', 6.5, '#4d6f8c', 0.7]],
  nest: [['peaks', 18, '#6d8cc0', 0.45], ['peaks', 11, '#567aae', 0.55], ['firs', 5, '#48688a', 0.65]],
  mind: [['peaks', 11, '#cfc6dc', 0.3], ['city', 9, '#c2b6d2', 0.4], ['dead', 5.5, '#ab9fbe', 0.5]],
  eskerfell: [['peaks', 22, '#6d8cc0', 0.45], ['peaks', 13, '#567aae', 0.55], ['firs', 6.5, '#48688a', 0.68]],
  elderhay: [['peaks', 9, '#7f9ab0', 0.4], ['hills', 6, '#5f8a7a', 0.5], ['firs', 6.5, '#4a7a58', 0.64]],
  recordhouse: [['peaks', 9, '#6f86b4', 0.4], ['hills', 6, '#5c7f86', 0.5], ['firs', 7, '#3f6a56', 0.66]],
  kingshill: [['peaks', 12, '#93a3d2', 0.4], ['city', 10, '#b9a07c', 0.5], ['hills', 4.5, '#8fa878', 0.55]],
  gate: [['peaks', 13, '#8a5f5c', 0.45], ['city', 15, '#6a4246', 0.62], ['city', 8, '#4c2f36', 0.74]],
  sundering: [['shards', 22, '#6a4c9a', 0.55], ['peaks', 14, '#5a4288', 0.6], ['isles', 8, '#432f6c', 0.72]],
};

const N = 220;

/** How high a row stands at each step round the ring (0..1), and, for what floats, where its underside is. */
function outline(shape: Shape, r: () => number): [number[], number[]?] {
  const wave = (n: number, k: number) => {
    const p = r() * 6.283;
    const f = Math.max(1, Math.round(n * (0.8 + r() * 0.4)));
    return (i: number) => k * Math.sin((i / N) * Math.PI * 2 * f + p);
  };
  const smooth = (freqs: [number, number][]) => {
    const ws = freqs.map(([f, k]) => wave(f, k));
    return (i: number) => ws.reduce((s, w) => s + w(i), 0);
  };
  const out: number[] = [];
  if (shape === 'peaks') {
    // Summits, each with its own slope, and rough ridges down them.
    const tops = Array.from({ length: 17 }, () => ({ at: r() * N, h: 0.45 + r() * 0.55, w: 9 + r() * 12 }));
    for (let i = 0; i < N; i++) {
      let h = 0.12;
      for (const t of tops) {
        const d = Math.min(Math.abs(i - t.at), N - Math.abs(i - t.at)) / t.w;
        h = Math.max(h, t.h * (1 - d) - 0.05 * r());
      }
      out.push(h);
    }
  } else if (shape === 'hills' || shape === 'dunes') {
    const f = smooth(shape === 'hills' ? [[5, 0.25], [11, 0.12], [23, 0.05]] : [[7, 0.22], [13, 0.12]]);
    for (let i = 0; i < N; i++) out.push(shape === 'hills' ? 0.55 + f(i) : 0.35 + Math.abs(f(i)) * 1.5);
  } else if (shape === 'firs') {
    const f = smooth([[6, 0.12], [17, 0.06]]);
    for (let i = 0; i < N; i++) out.push(0.55 + f(i) + (i % 2 ? 0.26 * (0.5 + r()) : 0));
  } else if (shape === 'dead') {
    const f = smooth([[5, 0.1]]);
    for (let i = 0; i < N; i++) out.push(0.3 + f(i) + (r() < 0.3 ? 0.25 + r() * 0.45 : 0));
  } else if (shape === 'city') {
    // Walls, roofs and towers: level tops, sheer sides.
    let h = 0.3;
    let left = 0;
    const f = smooth([[3, 0.16]]);
    for (let i = 0; i < N; i++) {
      if (left-- <= 0) {
        const tower = r() < 0.32;
        left = tower ? 2 : 3 + Math.floor(r() * 7);
        h = tower ? 0.6 + r() * 0.4 : 0.22 + r() * 0.18;
      }
      out.push(h * (0.75 + f(i)) + (h > 0.55 && left === 1 ? 0.12 : 0));
    }
  } else {
    // Broken land: some of it hanging in the air.
    const under: number[] = [];
    const lumps = Array.from({ length: shape === 'shards' ? 9 : 14 }, () => ({ at: r() * N, w: 5 + r() * 9, y: shape === 'shards' ? 0.4 + r() * 0.35 : 0, h: 0.12 + r() * 0.2, deep: 0.16 + r() * 0.3 }));
    for (let i = 0; i < N; i++) {
      let top = 0;
      let low = 0;
      for (const l of lumps) {
        const d = Math.min(Math.abs(i - l.at), N - Math.abs(i - l.at)) / l.w;
        if (d >= 1) continue;
        const flat = Math.min(1, (1 - d) * 3);
        if (shape === 'isles') top = Math.max(top, (0.3 + l.h * 2) * flat + 0.05 * r());
        else (top = l.y + l.h * flat * (0.8 + 0.3 * r())), (low = l.y - l.deep * (1 - d) * (0.8 + 0.4 * r()));
      }
      out.push(top);
      under.push(low);
    }
    return [out, shape === 'shards' ? under : undefined];
  }
  return [out];
}

export class Backdrop {
  readonly group = new THREE.Group();
  private uniforms = { uHorizon: { value: new THREE.Color() }, uSun: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3() }, uGlow: { value: 0 }, uDark: { value: 0 } };

  constructor(contract: string, seed: number, sky: THREE.ShaderMaterial, horizon: THREE.Color) {
    const rows = ROWS[contract] ?? ROWS.border;
    const r = rng(seed ^ 0x51a3);
    const P: number[] = [];
    const C: number[] = [];
    const K: number[] = [];
    const c = new THREE.Color();
    for (const [shape, high, color, through] of rows) {
      const [top, under] = outline(shape, r);
      c.set(color);
      const pt = (i: number, deg: number, k: number) => {
        const a = (i / N) * Math.PI * 2;
        P.push(Math.sin(a), Math.tan((deg * Math.PI) / 180), Math.cos(a));
        C.push(c.r, c.g, c.b);
        K.push(k);
      };
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        const [t0, t1] = [top[i] * high, top[j] * high];
        if (under && (top[i] <= 0 || top[j] <= 0)) continue;
        // (Lost in the mist at its foot; what floats has a foot of its own.)
        const [b0, b1] = under ? [under[i] * high, under[j] * high] : [-3, -3];
        const kb = under ? through * 0.6 : 0;
        const k0 = under ? through : through * Math.min(1, 0.35 + 0.65 * top[i]);
        const k1 = under ? through : through * Math.min(1, 0.35 + 0.65 * top[j]);
        pt(i, b0, kb), pt(i + 1, b1, kb), pt(i + 1, t1, k1);
        pt(i, b0, kb), pt(i + 1, t1, k1), pt(i, t0, k0);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3));
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C), 3));
    geo.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(K), 1));
    // (The sky's own colours, so that as the sky goes dark for a special move these go with it.)
    this.uniforms.uHorizon = sky.uniforms.uHorizon as { value: THREE.Color };
    this.uniforms.uSun = sky.uniforms.uSun as { value: THREE.Color };
    this.uniforms.uSunDir = sky.uniforms.uSunDir as { value: THREE.Vector3 };
    this.uniforms.uGlow = sky.uniforms.uGlow as { value: number };
    const mat = new THREE.ShaderMaterial({
      uniforms: { ...this.uniforms, uDay: { value: horizon.clone() } },
      vertexShader: `attribute float aK;
attribute vec3 color;
varying vec3 vC;
varying vec3 vDir;
varying float vK;
void main() {
  vC = color;
  vK = aK;
  vDir = position;
  vec4 p = projectionMatrix * viewMatrix * vec4(cameraPosition + position * 40.0, 1.0);
  gl_Position = vec4(p.xy, p.w * 0.99995, p.w);
}`,
      fragmentShader: `uniform vec3 uHorizon, uSun, uSunDir, uDay;
uniform float uGlow;
uniform float uDark;
varying vec3 vC;
varying vec3 vDir;
varying float vK;
void main() {
  vec3 d = normalize(vDir);
  float s = max(dot(d, uSunDir), 0.0);
  vec3 air = uHorizon + uSun * pow(s, ${HAZE_FOCUS.toFixed(1)}) * uGlow;
  // (What's seen of it is how it differs from the day's own horizon: in the dark there's no such difference.)
  vec3 col = air + (vC - uDay) * vK * (1.0 - uDark);
  gl_FragColor = vec4(max(col, 0.0), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
      fog: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = -9;
    this.group.add(mesh);
  }

  update(dark: number, hidden: boolean) {
    this.uniforms.uDark.value = Math.min(1, dark * 1.3);
    this.group.visible = !hidden && dark < 0.75;
  }
}

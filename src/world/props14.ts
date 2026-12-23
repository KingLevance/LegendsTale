// The great things of the three newest special moves (moves11.ts to moves13.ts): a drum as wide as a square, a standing
// mirror with a dawn in it, and the cross a puppeteer holds. See cutaway.ts for what each kind's numbers mean.

import * as THREE from 'three';
import { kingSword } from './gear';
import type { Look } from './props2';

const c1 = new THREE.Color();
const WHITE = new THREE.Color('#ffffff');
const solid = (color: string, o: THREE.MeshPhongMaterialParameters = {}) => new THREE.MeshPhongMaterial({ color, transparent: true, fog: false, shininess: 40, ...o });
const fade = (m: THREE.MeshPhongMaterial, a: number) => {
  m.opacity = a;
  m.depthWrite = a > 0.5;
};

/** One unit across; its rim at 0, its body below. */
function kettle(): Look {
  const g = new THREE.Group();
  const wood = solid('#8e2b1f', { shininess: 90 });
  const gold = solid('#e8b64a', { emissive: '#e8b64a', emissiveIntensity: 0.2, shininess: 120 });
  const hide = solid('#f3e2ba', { side: THREE.DoubleSide, shininess: 12 });
  const ink = new THREE.MeshBasicMaterial({ transparent: true, fog: false, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48);
  const shell = new THREE.Mesh(lathe([[0.46, -1], [0.52, -0.6], [0.53, -0.35], [0.5, 0]]), wood);
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.505, 0.022, 8, 56).rotateX(Math.PI / 2), gold);
  const studs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.02, 8, 6), gold, 28);
  const m = new THREE.Matrix4();
  // (A bowl of rings, pushed up and down by its middle: a skin as it's struck.)
  const N = 14;
  const S = 48;
  const pos: number[] = [];
  const at = (i: number, j: number) => {
    const r = (i / N) * 0.495;
    const a = (j / S) * Math.PI * 2;
    const k = Math.cos(((i / N) * Math.PI) / 2);
    return [Math.sin(a) * r, k * k, Math.cos(a) * r];
  };
  const disc = (from: number, to: number) => {
    pos.length = 0;
    for (let i = from; i < to; i++) for (let j = 0; j < S; j++) pos.push(...at(i, j), ...at(i + 1, j), ...at(i + 1, j + 1), ...at(i, j), ...at(i + 1, j + 1), ...at(i, j + 1));
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const n = new Float32Array(pos.length);
    for (let i = 1; i < n.length; i += 3) n[i] = 1;
    geo.setAttribute('normal', new THREE.BufferAttribute(n, 3));
    return geo;
  };
  const skin = new THREE.Mesh(disc(0, N), hide);
  const rings = [disc(4, 5), disc(9, 10)].map((geo) => new THREE.Mesh(geo, ink));
  g.add(shell, hoop, studs, skin, ...rings);
  return {
    obj: g,
    pose(pr) {
      g.position.set(pr.x, pr.y, pr.z);
      g.scale.setScalar(pr.r);
      shell.scale.y = pr.h / Math.max(0.1, pr.r);
      for (let i = 0; i < 28; i++) studs.setMatrixAt(i, m.makeTranslation(Math.sin((i / 28) * Math.PI * 2) * 0.525, -0.075, Math.cos((i / 28) * Math.PI * 2) * 0.525));
      studs.instanceMatrix.needsUpdate = true;
      const push = pr.k / Math.max(0.1, pr.r);
      skin.scale.y = push || 1e-4;
      for (const r of rings) {
        r.scale.y = push || 1e-4;
        r.position.y = 0.004;
      }
      // (`m`: split, and gone from the hoop.)
      skin.visible = pr.m < 0.5;
      for (const r of rings) r.visible = skin.visible;
      ink.color.set(pr.color);
      ink.opacity = pr.a * (0.55 + 0.45 * Math.min(1, Math.abs(pr.k)));
      hide.emissive.set(pr.color);
      hide.emissiveIntensity = 0.12 + 0.35 * Math.min(1, Math.abs(pr.k));
      for (const mat of [wood, gold, hide]) fade(mat, pr.a);
      g.visible = pr.a > 0.01;
    },
  };
}

/** One unit tall, its face along +z. */
function glass(): Look {
  const g = new THREE.Group();
  const cv: number[] = [];
  const cc: number[] = [];
  const stops: [number, string][] = [[-1, '#8a4a30'], [-0.45, '#ff9d4a'], [-0.12, '#ffe2a0'], [0, '#ffffff'], [0.16, '#ffdcc0'], [0.5, '#a9b8f0'], [1, '#3f5aa8']];
  const hue = (y: number) => {
    let k = 0;
    while (k < stops.length - 2 && y > stops[k + 1][0]) k++;
    const f = Math.max(0, Math.min(1, (y - stops[k][0]) / (stops[k + 1][0] - stops[k][0])));
    return new THREE.Color(stops[k][1]).lerp(new THREE.Color(stops[k + 1][1]), f);
  };
  const ROWS = 24;
  for (let i = 0; i < ROWS; i++) {
    const y0 = -1 + (2 * i) / ROWS;
    const y1 = -1 + (2 * (i + 1)) / ROWS;
    const w0 = Math.sqrt(Math.max(0, 1 - y0 * y0));
    const w1 = Math.sqrt(Math.max(0, 1 - y1 * y1));
    for (const [x, y] of [[-w0, y0], [w0, y0], [w1, y1], [-w0, y0], [w1, y1], [-w1, y1]]) {
      cv.push(x * 0.46, y * 0.46, 0);
      cc.push(...hue(y).toArray());
    }
  }
  const face = new THREE.BufferGeometry();
  face.setAttribute('position', new THREE.Float32BufferAttribute(cv, 3));
  face.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
  const faceMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, fog: false, side: THREE.DoubleSide });
  const gold = solid('#e8b64a', { emissive: '#ffb84a', emissiveIntensity: 0.25, shininess: 120 });
  const backMat = solid('#c98a34', { side: THREE.DoubleSide, emissive: '#ffb84a', emissiveIntensity: 0.2, shininess: 90 });
  const barMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false, depthWrite: false, side: THREE.DoubleSide });
  const bars = [[-0.1, 0.13, 0.68], [0.09, 0.045, 0.72]].map(([x, w, h]) => {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), barMat);
    b.position.set(x, x * 0.6, 0.012);
    b.rotation.z = -0.6;
    return b;
  });
  const blazeMat = new THREE.MeshBasicMaterial({ transparent: true, fog: false, depthWrite: false, side: THREE.DoubleSide });
  const blaze = new THREE.Mesh(new THREE.CircleGeometry(0.46, 40), blazeMat);
  blaze.position.z = 0.016;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.475, 0.035, 10, 48), gold);
  const rays = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 0.12, 6).translate(0, 0.55, 0), gold, 16);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 16; i++) rays.setMatrixAt(i, m.makeRotationZ((i / 16) * Math.PI * 2));
  const rear = new THREE.Mesh(new THREE.CircleGeometry(0.47, 32), backMat);
  rear.position.z = -0.015;
  g.add(new THREE.Mesh(face, faceMat), rear, rim, rays, ...bars, blaze);
  return {
    obj: g,
    pose(pr) {
      g.position.set(pr.x, pr.y, pr.z);
      g.scale.setScalar(pr.r);
      g.lookAt(pr.tx, pr.ty, pr.tz);
      faceMat.opacity = pr.a;
      barMat.opacity = 0.42 * pr.a;
      // (`k`: how full of light it is.)
      blazeMat.color.set(pr.color).lerp(WHITE, 0.55);
      blazeMat.opacity = 0.92 * Math.min(1, pr.k) * pr.a;
      blaze.visible = blazeMat.opacity > 0.01;
      gold.emissive.set(pr.color);
      gold.emissiveIntensity = 0.25 + 0.7 * Math.min(1, pr.k);
      backMat.emissive.set(pr.color);
      backMat.emissiveIntensity = 0.15 + 0.6 * Math.min(1, pr.k);
      fade(gold, pr.a);
      fade(backMat, pr.a);
      g.visible = pr.a > 0.01;
    },
  };
}

/** Its long bar one unit, across the way it faces (+z); the threads hang from where `barEnds` says. */
function cross(): Look {
  const g = new THREE.Group();
  g.rotation.order = 'YXZ';
  const wood = solid('#7a4a28', { shininess: 70, emissive: '#000000' });
  const gold = solid('#e8b64a', { emissive: '#ffb84a', emissiveIntensity: 0.25, shininess: 120 });
  const bar = (w: number, h: number, d: number, x = 0, z = 0) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood);
    o.position.set(x, 0, z);
    return o;
  };
  g.add(bar(1, 0.055, 0.085), bar(0.085, 0.07, 0.95, 0, 0.1), bar(0.56, 0.05, 0.075, 0, 0.42));
  const caps: [number, number][] = [[-0.5, 0], [0.5, 0], [0, -0.38], [0, 0.58], [-0.28, 0.42], [0.28, 0.42], [0, 0]];
  for (const [x, z] of caps) {
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), gold);
    o.position.set(x, 0, z);
    g.add(o);
  }
  return {
    obj: g,
    pose(pr) {
      g.position.set(pr.x, pr.y, pr.z);
      g.scale.setScalar(pr.r);
      // (`h`: rocked from side to side; `k`: nodded.)
      g.rotation.set(pr.k, Math.atan2(pr.tx - pr.x, pr.tz - pr.z), pr.h);
      wood.emissive.copy(c1.set(pr.color)).multiplyScalar(0.16);
      gold.emissive.set(pr.color);
      fade(wood, pr.a);
      fade(gold, pr.a);
      g.visible = pr.a > 0.01;
    },
  };
}

/** The Sword of Nine Kings, as big as you like. */
function crownblade(): Look {
  const g = new THREE.Group();
  const { solid: parts, names } = kingSword('#ffe9a8');
  const mats = [...new Set(parts.map((m) => m.material as THREE.MeshPhongMaterial))];
  for (const m of mats) Object.assign(m, { transparent: true, fog: false });
  const own = mats.map((m) => m.color.clone());
  g.add(...parts, ...names);
  const UP = new THREE.Vector3(0, 1, 0);
  const way = new THREE.Vector3();
  return {
    obj: g,
    pose(pr) {
      way.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      const len = way.length() || 0.001;
      g.position.set(pr.x, pr.y, pr.z);
      g.quaternion.setFromUnitVectors(UP, way.divideScalar(len));
      g.rotateY(pr.h);
      const s = len / 2.1;
      g.scale.set(s * pr.r, s, s * pr.r);
      c1.set(pr.color);
      mats.forEach((m, i) => {
        m.emissive.copy(own[i]).lerp(c1, 0.5).multiplyScalar(0.18 + 0.5 * pr.m);
        fade(m, pr.a);
      });
      names.forEach((n, i) => (n.visible = i < pr.k));
      g.visible = pr.a > 0.01;
    },
  };
}

export const lookFor14 = (kind: 'kettle' | 'glass' | 'cross' | 'crownblade'): Look => (kind === 'kettle' ? kettle() : kind === 'glass' ? glass() : kind === 'crownblade' ? crownblade() : cross());

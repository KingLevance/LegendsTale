/* Commonwood, the Verdane League's throwing ring, as it looks in the hand: a slice through the heart of a great tree with the
   middle cut out of it, every year it lived still to be counted on its faces. It was sawn in four once. Bronze staples hold it
   together again, and where the pieces meet the sap's still running. A vine's growing round it.
   `liveRing` takes it out of the hand and back while a blow has it in the air: it's the same ring all the way, so what's thrown
   is what's caught. (What it does is in ringblows.ts; its special move, manyroots.ts.) */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './art';
import { RING_R, type Disc } from './ringblows';

const TAU = Math.PI * 2;
const once = <T,>(make: () => T) => {
  let made: T | null = null;
  return () => (made ??= make());
};
const tinted = (g: THREE.BufferGeometry, color: string) => {
  const o = g.index ? g.toNonIndexed() : g;
  o.deleteAttribute('uv');
  o.computeVertexNormals();
  const c = new THREE.Color(color);
  const n = o.attributes.position.count;
  const at = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(at, i * 3);
  o.setAttribute('color', new THREE.BufferAttribute(at, 3));
  return o;
};
const joined = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts)!;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Where the four pieces meet; and how near the grip (at angle 0) this is, 1 in the middle of it. */
const SEAMS = [0, 1, 2, 3].map((i) => TAU / 8 + (i * TAU) / 4);
const nearGrip = (a: number) => {
  const k = Math.min(1, Math.abs(wrap(a)) / 0.62);
  return 1 - k * k * (3 - 2 * k);
};
/** Its two edges, that way from the middle: each quarter of it runs out to a tooth, and the grip's a waist. */
function edges(a: number): [number, number] {
  const s = ((((a - SEAMS[0]) % (TAU / 4)) + TAU / 4) % (TAU / 4)) / (TAU / 4);
  const tooth = s < 0.96 ? (s / 0.96) ** 2.2 : 1 - (s - 0.96) / 0.04;
  const g = nearGrip(a);
  const wide = 0.075 + 0.1 * tooth;
  return [RING_R - 0.105 * (1 - g) - 0.05 * g, RING_R + wide * (1 - g) + 0.05 * g];
}
/** How far a year's ring strays from round, as they do. */
const stray = (a: number, f: number) => 0.007 * Math.sin(a * 3 + 1) * Math.sin(Math.PI * f) + 0.005 * Math.sin(a * 7 + 2 + f * 2) * Math.sin(Math.PI * f);
const thick = (a: number, f: number) => (f < 0.62 ? 0.048 + 0.01 * Math.sin((Math.PI * f) / 0.62) : 0.048 * (1 - (f - 0.62) / 0.38) + 0.004) * (1 - 0.25 * nearGrip(a));
const spot = (a: number, f: number, up: number, out: THREE.Vector3) => {
  const [i, o] = edges(a);
  const r = i + (o - i) * f + stray(a, f);
  return out.set(Math.cos(a) * r, Math.sin(a) * r, up * thick(a, f));
};

const YEARS = 11;
const SEGS = 72;
/** The wood: band by band, pale summer growth and a dark line of winter between, darker toward the heart; its edge ground sharp. */
function wood(): THREE.BufferGeometry {
  const at: number[] = [];
  const hue: number[] = [];
  const heart = new THREE.Color('#3b1f12');
  const sap = new THREE.Color('#b27d4c');
  const keen = new THREE.Color('#e6cfa2');
  const c = new THREE.Color();
  const v = [0, 1, 2, 3].map(() => new THREE.Vector3());
  const quad = (a0: number, a1: number, f0: number, f1: number, s0: number, s1: number, turn: boolean) => {
    spot(a0, f0, s0, v[0]);
    spot(a1, f0, s0, v[1]);
    spot(a1, f1, s1, v[2]);
    spot(a0, f1, s1, v[3]);
    for (const i of turn ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
      at.push(v[i].x, v[i].y, v[i].z);
      hue.push(c.r, c.g, c.b);
    }
  };
  for (let s = 0; s < SEGS; s++) {
    const [a0, a1] = [(s / SEGS) * TAU, ((s + 1) / SEGS) * TAU];
    for (let y = 0; y < YEARS; y++) {
      const [f0, f2] = [y / YEARS, (y + 1) / YEARS];
      const f1 = f0 + (f2 - f0) * 0.66;
      for (const [p, q, dark] of [[f0, f1, 0], [f1, f2, 1]] as const) {
        c.lerpColors(heart, sap, 0.18 + 0.82 * ((p + q) / 2) ** 0.8).multiplyScalar(dark ? 0.4 : 0.94 + 0.1 * Math.sin(a0 * 23 + y * 7));
        if (y === YEARS - 1) c.copy(keen).multiplyScalar(dark ? 1 : 0.92);
        quad(a0, a1, p, q, 1, 1, true);
        quad(a0, a1, p, q, -1, -1, false);
      }
    }
    c.copy(heart).multiplyScalar(0.8);
    quad(a0, a1, 0, 0, -1, 1, true);
    c.copy(keen);
    quad(a0, a1, 1, 1, -1, 1, false);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(hue, 3));
  g.computeVertexNormals();
  return g;
}

/** A leaf from 0 along +y, folded a little down its middle and curling back at the tip. */
export function leafGeo(long: number, wide: number, color: string, vein: string): THREE.BufferGeometry {
  const N = 5;
  const parts: THREE.BufferGeometry[] = [];
  const mid = (k: number) => [k * long, -0.16 * long * k * k] as const;
  for (const s of [-1, 1]) {
    const at: number[] = [];
    for (let i = 0; i < N; i++) {
      const [k0, k1] = [i / N, (i + 1) / N];
      const w = (k: number) => wide * Math.sin(Math.PI * Math.min(1, k * 0.94 + 0.03) ** 0.75);
      const [y0, z0] = mid(k0);
      const [y1, z1] = mid(k1);
      const e = (k: number, y: number, z: number) => [s * w(k), y + 0.05 * long, z + 0.3 * w(k)];
      const tri = [[0, y0, z0], e(k0, y0, z0), e(k1, y1, z1), [0, y0, z0], e(k1, y1, z1), [0, y1, z1]];
      if (s < 0) for (const j of [0, 3]) [tri[j + 1], tri[j + 2]] = [tri[j + 2], tri[j + 1]];
      for (const p of tri) at.push(...p);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    parts.push(tinted(g, color));
  }
  parts.push(tinted(new THREE.CylinderGeometry(0.006, 0.01, long * 0.5, 4).translate(0, long * 0.22, 0.004), vein));
  return joined(parts);
}

/** Wound round it from one place to another, as a vine goes. */
class Winding extends THREE.Curve<THREE.Vector3> {
  constructor(private from: number, private to: number, private turns: number, private off: number) {
    super();
  }
  override getPoint(t: number, out = new THREE.Vector3()) {
    const a = this.from + (this.to - this.from) * t;
    const b = this.off + t * this.turns * TAU;
    const [i, o] = edges(a);
    const r = (i + o) / 2 - 0.02 + Math.cos(b) * ((o - i) / 2 - 0.005);
    return out.set(Math.cos(a) * r, Math.sin(a) * r, Math.sin(b) * 0.066);
  }
}

const body = once(() => {
  const parts = [wood()];
  // The bronze that holds the four of them together: two staples to a seam, on either face.
  for (const a of SEAMS) for (const s of [-1, 1]) for (const f of [0.2, 0.55]) {
    const [i, o] = edges(a - 0.03);
    const r = i + (o - i) * f;
    const m = new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeTranslation(r, 0, s * 0.056));
    parts.push(tinted(new THREE.BoxGeometry(0.026, 0.13, 0.014).applyMatrix4(m), '#c98d3f'));
    for (const e of [-1, 1]) parts.push(tinted(new THREE.SphereGeometry(0.021, 6, 4).translate(0, e * 0.062, 0).applyMatrix4(m), '#e8b45c'));
  }
  // Leather, where it's held.
  parts.push(tinted(new THREE.TorusGeometry(RING_R, 0.056, 8, 12, 0.52).rotateZ(-0.26).scale(1, 1, 0.95), '#4a2c1c'));
  for (const a of [-0.27, -0.09, 0.09, 0.27]) parts.push(tinted(new THREE.TorusGeometry(0.057, 0.0095, 5, 12).rotateX(Math.PI / 2).translate(RING_R, 0, 0).rotateZ(a), Math.abs(a) > 0.2 ? '#c98d3f' : '#2c180f'));
  // The vine, and what's on it.
  parts.push(tinted(new THREE.TubeGeometry(new Winding(0.42, 2.1, 2.4, 0.4), 44, 0.0125, 5), '#4f7a34'));
  parts.push(tinted(new THREE.TubeGeometry(new Winding(2.05, 1.2, 1.1, 2.4), 24, 0.009, 4), '#6d8f3a'));
  const leaf = (a: number, f: number, z: number, lean: number, tip: number, size: number, color: string) => {
    const [i, o] = edges(a);
    const r = i + (o - i) * f;
    return leafGeo(0.2 * size, 0.062 * size, color, '#3c6a2c').rotateX(lean).rotateZ(a - Math.PI / 2 + tip).translate(Math.cos(a) * r, Math.sin(a) * r, z);
  };
  parts.push(leaf(1.42, 0.62, 0.05, 0.5, 0.35, 1.15, '#5fae4a'), leaf(1.5, 0.6, -0.05, -0.55, -0.4, 1, '#78c257'), leaf(2.12, 0.5, 0.05, 0.75, 0.5, 0.8, '#6ab54c'), leaf(0.7, 0.3, 0.05, 0.9, 2.6, 0.7, '#78c257'));
  // (And a bud, that hasn't made its mind up.)
  const [, o] = edges(1.5);
  parts.push(tinted(new THREE.SphereGeometry(0.036, 8, 6).scale(0.85, 1.45, 0.85).translate(0, o + 0.055, 0).rotateZ(1.47 - Math.PI / 2), '#f2a9b8'));
  parts.push(tinted(new THREE.ConeGeometry(0.034, 0.06, 6).rotateX(Math.PI).translate(0, o + 0.02, 0).rotateZ(1.47 - Math.PI / 2), '#4f8a3a'));
  return joined(parts);
});

/** Where the sap runs: one year of it alight right round, and the four seams. */
const sap = once(() => {
  const parts: THREE.BufferGeometry[] = [];
  const p = new THREE.Vector3();
  const strip = (at: (k: number, side: number) => THREE.Vector3, n: number, z: number) => {
    const pos: number[] = [];
    const put = (k: number, side: number) => {
      at(k, side);
      pos.push(p.x, p.y, p.z + z);
    };
    for (let i = 0; i < n; i++) for (const [k, s] of (z > 0 ? [[i, 0], [i, 1], [i + 1, 1], [i, 0], [i + 1, 1], [i + 1, 0]] : [[i, 0], [i + 1, 1], [i, 1], [i, 0], [i + 1, 0], [i + 1, 1]]) as [number, number][]) put(k / n, s);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    parts.push(g);
  };
  for (const s of [-1, 1]) {
    strip((k, e) => spot(k * TAU, 0.36 + 0.04 * e, s, p), SEGS, 0.003 * s);
    for (const a of SEAMS) strip((k, e) => spot(a - 0.035 + (0.014 + 0.012 * (Math.floor(k * 7) % 2)) * (e - 0.5) * 2 + 0.018 * Math.sin(k * 11), 0.02 + 0.93 * k, s, p), 7, 0.004 * s);
  }
  return joined(parts);
});
const woodMat = once(() => paint('#ffffff', { vertexColors: true, shininess: 46, specular: '#4a3a28', side: THREE.DoubleSide }));

/** What it is in the air, going round too fast to see: a disc of light, brightest at the edge. */
const blur = once(() => {
  const g = new THREE.RingGeometry(0.5, 1.28, 40, 3);
  const at = g.attributes.position;
  const c = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const r = Math.hypot(at.getX(i), at.getY(i));
    c.fill(r < 0.55 || r > 1.25 ? 0 : r > 0.9 ? 1 : 0.35, i * 3, i * 3 + 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g.scale(RING_R, RING_R, 1);
});

/** The ring, its middle at 0 and lying in the plane of x and y; the grip's at +x. */
export function commonwood(glow: string): THREE.Group {
  const g = new THREE.Group();
  const solid = new THREE.Mesh(body(), woodMat());
  solid.castShadow = true;
  const lit = new THREE.Mesh(sap(), new THREE.MeshBasicMaterial({ color: glow }));
  g.add(solid, lit);
  return g;
}
/** The same, for whatever needs the shape of it alone (the special move's great one). */
export const ringGeo = body;
export const ringSap = sap;
export const ringMat = woodMat;

/** As it hangs in the hand: gripped by the rim, the rest of it out past the knuckles. */
export function ringInHand(glow: string): { g: THREE.Group; ring: THREE.Group } {
  const g = new THREE.Group();
  const ring = commonwood(glow);
  ring.position.x = -RING_R;
  g.add(ring);
  return { g, ring };
}

const inv = new THREE.Matrix4();
const m1 = new THREE.Matrix4();
const o1 = new THREE.Vector3();
const p1 = new THREE.Vector3();
const s1 = new THREE.Vector3();
const n1 = new THREE.Vector3();
const q1 = new THREE.Quaternion();
const q2 = new THREE.Quaternion();
const Z = new THREE.Vector3(0, 0, 1);
const v1 = new THREE.Vector3();
/** How long the air it's gone through stays lit; and where across it the strip's edges are. */
const SWEPT = 0.36;
const EDGE_AT = [-1, -0.7, 0.7, 1];
export interface LiveRing {
  /** Where a blow has it, if one's being struck. */
  at: Disc | null;
  update(dt: number): void;
}
/** Out of the hand and back again: wherever a blow says it is, and the hand's the rest of the time. */
export function liveRing(root: THREE.Object3D, ring: THREE.Group, glow: string): LiveRing {
  const own = ring.position.clone();
  const disc = new THREE.Mesh(blur(), new THREE.MeshBasicMaterial({ color: glow, vertexColors: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  disc.visible = false;
  ring.add(disc);
  // What it leaves behind it: the band of air it's gone through, as wide as itself, its edges the brightest.
  const N = 24;
  const way = Array.from({ length: N }, () => ({ at: new THREE.Vector3(), side: new THREE.Vector3(), age: 9 }));
  let used = 0;
  const strip = new THREE.BufferGeometry();
  const at = new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const lit = new THREE.BufferAttribute(new Float32Array(N * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const faces: number[] = [];
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < 3; j++) faces.push(i * 4 + j, i * 4 + j + 1, i * 4 + j + 5, i * 4 + j, i * 4 + j + 5, i * 4 + j + 4);
  strip.setAttribute('position', at).setAttribute('color', lit).setIndex(faces);
  const band = new THREE.Mesh(strip, new THREE.MeshBasicMaterial({ color: glow, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  band.frustumCulled = false;
  band.visible = false;
  root.add(band);
  const swept = (dt: number, d: Disc | null) => {
    for (let i = 0; i < used; i++) way[i].age += dt;
    while (used && way[used - 1].age > SWEPT) used--;
    if (d && d.near > 0.02 && !d.still) {
      // (p1: where it is now, in the world.)
      n1.set(d.nx, d.ny, d.nz).normalize();
      if (used) v1.subVectors(p1, way[0].at);
      if (!used || v1.lengthSq() > 0.01) {
        const w = way[N - 1];
        for (let i = N - 1; i > 0; i--) way[i] = way[i - 1];
        way[0] = w;
        w.at.copy(p1);
        w.age = 0;
        if (used) w.side.crossVectors(n1, v1).normalize().multiplyScalar(RING_R * 1.18 * s1.x);
        else w.side.set(0, 0, 0);
        used = Math.min(N, used + 1);
      }
    }
    band.visible = used > 1;
    if (!band.visible) return;
    root.updateWorldMatrix(true, false);
    inv.copy(root.matrixWorld).invert();
    for (let i = 0; i < used; i++) {
      const w = way[i];
      const k = (1 - w.age / SWEPT) ** 1.6;
      for (let j = 0; j < 4; j++) {
        n1.copy(w.at).addScaledVector(w.side, EDGE_AT[j] * (0.35 + 0.65 * k)).applyMatrix4(inv);
        at.setXYZ(i * 4 + j, n1.x, n1.y, n1.z);
        const c = (j === 0 || j === 3 ? 0.8 : 0.07) * k;
        lit.setXYZ(i * 4 + j, c, c, c);
      }
    }
    strip.setDrawRange(0, (used - 1) * 18);
    at.needsUpdate = lit.needsUpdate = true;
  };
  const r: LiveRing = {
    at: null,
    update(dt) {
      const d = r.at;
      const hand = ring.parent!;
      ring.position.copy(own);
      ring.quaternion.identity();
      ring.scale.setScalar(1);
      disc.visible = !!d && d.near > 0.3 && !d.still;
      if (!d || d.near <= 0) return swept(dt, null);
      root.updateWorldMatrix(true, false);
      hand.updateWorldMatrix(true, false);
      const unit = hand.matrixWorld.getMaxScaleOnAxis();
      o1.setFromMatrixPosition(root.matrixWorld);
      // (Where the hand has it, and where it's been thrown: from the one to the other in the moment it's let go or caught.)
      m1.makeTranslation(own.x, own.y, own.z).premultiply(hand.matrixWorld).decompose(p1, q1, s1);
      const k = Math.min(1, d.near);
      p1.lerp(o1.add(n1.set(d.x, d.y, d.z)), k);
      q2.setFromUnitVectors(Z, n1.set(d.nx, d.ny, d.nz).normalize());
      q1.slerp(q2, k);
      q2.setFromAxisAngle(Z, d.spin);
      q1.multiply(q2);
      s1.setScalar(unit * (1 + (d.size - 1) * k));
      m1.compose(p1, q1, s1).premultiply(inv.copy(hand.matrixWorld).invert());
      m1.decompose(ring.position, ring.quaternion, ring.scale);
      swept(dt, d);
    },
  };
  return r;
}

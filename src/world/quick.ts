/* The sums three.js does on a shape's corners (moving it, turning it, finding its size, smoothing it), done straight on the
   numbers. Its own go through a call or five for each corner, which a browser's compiler sees through and a phone, running
   JavaScript without one, doesn't: that was a good third of the time it took to build Magacia. These are the same sums in
   the same order, so what comes out is the same to the last bit (see quick.test.ts); anything out of the ordinary (corners
   kept as small whole numbers, or woven in with something else) goes to three's own. */
import * as THREE from 'three';

type Attr = THREE.BufferAttribute;

/** What a whole number in a list of this kind is a share of, if it's kept as a share of the most there is (see three's
    `denormalize`): and whether it can be under nought. */
const most = (a: ArrayBufferView): [number, boolean] => (a instanceof Uint8Array ? [255, false] : a instanceof Int8Array ? [127, true] : a instanceof Uint16Array ? [65535, false] : a instanceof Int16Array ? [32767, true] : a instanceof Uint32Array ? [4294967295, false] : [1, false]);
/** An attribute read out into plain numbers, however the file keeps it: `size` to a corner. (The same as asking it for them
    one at a time; `Into` a Float64Array, to the last bit.) */
export function flat(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, size?: number): Float32Array;
export function flat(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, size: number, Into: Float64ArrayConstructor): Float64Array;
export function flat(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, size = a.itemSize, Into: Float32ArrayConstructor | Float64ArrayConstructor = Float32Array): Float32Array | Float64Array {
  const woven = (a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute) : null;
  const from = (woven ? woven.data.array : a.array) as Float32Array;
  const step = woven ? woven.data.stride : a.itemSize;
  const { count } = a;
  const out = new Into(count * size);
  const [whole, under] = a.normalized ? most(from) : [1, false];
  const first = woven ? woven.offset : 0;
  if (whole === 1 && step === size && !first) {
    out.set(from.length === out.length ? from : from.subarray(0, out.length));
    return out;
  }
  // (A column at a time: there's less to ask at every number.)
  for (let k = 0; k < size; k++) {
    if (whole === 1) for (let o = k, at = first + k; o < out.length; o += size, at += step) out[o] = from[at];
    else if (!under) for (let o = k, at = first + k; o < out.length; o += size, at += step) out[o] = from[at] / whole;
    else
      for (let o = k, at = first + k; o < out.length; o += size, at += step) {
        const v = from[at] / whole;
        out[o] = v < -1 ? -1 : v;
      }
  }
  return out;
}

/** Threes of plain numbers, or null. */
const plain = (a: { array?: unknown; itemSize: number; normalized: boolean; count: number }): Float32Array | null => (a.array instanceof Float32Array && a.itemSize === 3 && !a.normalized && !(a as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute ? a.array : null);

const min = [0, 0, 0];
const max = [0, 0, 0];
/** The least and the most of them, along each axis (false if there's something in there that isn't a number). */
function reach(p: Float32Array, n: number): boolean {
  let x0 = Infinity;
  let y0 = Infinity;
  let z0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  let z1 = -Infinity;
  let sum = 0;
  for (let i = 0; i < n; i += 3) {
    const x = p[i];
    const y = p[i + 1];
    const z = p[i + 2];
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
    if (z < z0) z0 = z;
    if (z > z1) z1 = z;
    sum += x + y + z;
  }
  min[0] = x0;
  min[1] = y0;
  min[2] = z0;
  max[0] = x1;
  max[1] = y1;
  max[2] = z1;
  return sum === sum;
}

const box = new THREE.Box3();
const m4 = new THREE.Matrix4();
const v3 = new THREE.Vector3();

const A = THREE.BufferAttribute.prototype;
const G = THREE.BufferGeometry.prototype;
const B = THREE.Box3.prototype;
const S = THREE.SkinnedMesh.prototype;
const V = THREE.Vector3.prototype;
const Q = THREE.Quaternion.prototype;
/** A turn's four numbers, as three keeps them: asked for by their own names there's a call to each. */
interface Turn extends THREE.Quaternion {
  _x: number;
  _y: number;
  _z: number;
  _w: number;
}
/** `m` and then, on top of it, `n`, written to `out`. */
function onto(out: Turn, m: Turn, n: Turn) {
  const { _x: ax, _y: ay, _z: az, _w: aw } = m;
  const { _x: bx, _y: by, _z: bz, _w: bw } = n;
  out._x = ax * bw + aw * bx + ay * bz - az * by;
  out._y = ay * bw + aw * by + az * bx - ax * bz;
  out._z = az * bw + aw * bz + ax * by - ay * bx;
  out._w = aw * bw - ax * bx - ay * by - az * bz;
  out._onChangeCallback();
  return out;
}
/** Three's own. (For the test, and for whatever isn't plain.) */
export const OWN = {
  applyMatrix4: A.applyMatrix4,
  applyNormalMatrix: A.applyNormalMatrix,
  setFromBufferAttribute: B.setFromBufferAttribute,
  computeBoundingSphere: G.computeBoundingSphere,
  computeVertexNormals: G.computeVertexNormals,
  normalizeNormals: G.normalizeNormals,
  toNonIndexed: G.toNonIndexed,
  skinnedSphere: S.computeBoundingSphere,
  evenWeights: S.normalizeSkinWeights,
  applyQuaternion: V.applyQuaternion,
  normalize: V.normalize,
  distanceTo: V.distanceTo,
  copyTurn: Q.copy,
  multiply: Q.multiply,
  premultiply: Q.premultiply,
};

export const QUICK = {
  applyMatrix4(this: Attr, m: THREE.Matrix4): Attr {
    const p = plain(this);
    if (!p) return OWN.applyMatrix4.call(this, m) as Attr;
    const [a, b, c, d, e, f, g, h, i, j, k, l, q, r, s, t] = m.elements;
    for (let o = 0, n = this.count * 3; o < n; o += 3) {
      const x = p[o];
      const y = p[o + 1];
      const z = p[o + 2];
      const w = 1 / (d * x + h * y + l * z + t);
      p[o] = (a * x + e * y + i * z + q) * w;
      p[o + 1] = (b * x + f * y + j * z + r) * w;
      p[o + 2] = (c * x + g * y + k * z + s) * w;
    }
    return this;
  },
  applyNormalMatrix(this: Attr, m: THREE.Matrix3): Attr {
    const p = plain(this);
    if (!p) return OWN.applyNormalMatrix.call(this, m) as Attr;
    const [a, b, c, d, e, f, g, h, i] = m.elements;
    for (let o = 0, n = this.count * 3; o < n; o += 3) {
      const x = p[o];
      const y = p[o + 1];
      const z = p[o + 2];
      const X = a * x + d * y + g * z;
      const Y = b * x + e * y + h * z;
      const Z = c * x + f * y + i * z;
      const w = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1);
      p[o] = X * w;
      p[o + 1] = Y * w;
      p[o + 2] = Z * w;
    }
    return this;
  },
  setFromBufferAttribute(this: THREE.Box3, a: Attr): THREE.Box3 {
    const p = plain(a);
    if (!p || !reach(p, a.count * 3)) return OWN.setFromBufferAttribute.call(this, a);
    this.min.set(min[0], min[1], min[2]);
    this.max.set(max[0], max[1], max[2]);
    return this;
  },
  computeBoundingSphere(this: THREE.BufferGeometry) {
    const a = this.attributes.position as Attr | undefined;
    const p = a && !this.morphAttributes.position && plain(a);
    if (!p || !reach(p, a.count * 3)) return OWN.computeBoundingSphere.call(this);
    this.boundingSphere ??= new THREE.Sphere();
    box.min.set(min[0], min[1], min[2]);
    box.max.set(max[0], max[1], max[2]);
    const { x, y, z } = box.getCenter(this.boundingSphere.center);
    let far = 0;
    for (let o = 0, n = a.count * 3; o < n; o += 3) {
      const dx = x - p[o];
      const dy = y - p[o + 1];
      const dz = z - p[o + 2];
      const d = dx * dx + dy * dy + dz * dz;
      if (d > far) far = d;
    }
    this.boundingSphere.radius = Math.sqrt(far);
  },
  normalizeNormals(this: THREE.BufferGeometry) {
    const a = this.attributes.normal as Attr;
    const p = plain(a);
    if (!p) return OWN.normalizeNormals.call(this);
    for (let o = 0, n = a.count * 3; o < n; o += 3) {
      const x = p[o];
      const y = p[o + 1];
      const z = p[o + 2];
      const w = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
      p[o] = x * w;
      p[o + 1] = y * w;
      p[o + 2] = z * w;
    }
  },
  computeVertexNormals(this: THREE.BufferGeometry) {
    const a = this.attributes.position as Attr | undefined;
    const p = a && plain(a);
    let b = this.attributes.normal as Attr | undefined;
    if (!p || (b && b.count === a.count && !plain(b))) return OWN.computeVertexNormals.call(this);
    if (!b || b.count !== a.count) this.setAttribute('normal', (b = new THREE.BufferAttribute(new Float32Array(a.count * 3), 3)));
    else (b.array as Float32Array).fill(0, 0, a.count * 3);
    const n = b.array as Float32Array;
    const { index } = this;
    const idx = index && index.array;
    // (Threes of corners, by their numbers or just as they come.)
    for (let i = 0, count = index ? index.count : a.count; i < count; i += 3) {
      const A3 = (idx ? idx[i] : i) * 3;
      const B3 = (idx ? idx[i + 1] : i + 1) * 3;
      const C3 = (idx ? idx[i + 2] : i + 2) * 3;
      const bx = p[B3];
      const by = p[B3 + 1];
      const bz = p[B3 + 2];
      const cx = p[C3] - bx;
      const cy = p[C3 + 1] - by;
      const cz = p[C3 + 2] - bz;
      const ax = p[A3] - bx;
      const ay = p[A3 + 1] - by;
      const az = p[A3 + 2] - bz;
      const x = cy * az - cz * ay;
      const y = cz * ax - cx * az;
      const z = cx * ay - cy * ax;
      // (All three read before any's written, as three does it: a sliver of a triangle can have the same corner twice.)
      const ux = n[A3] + x;
      const uy = n[A3 + 1] + y;
      const uz = n[A3 + 2] + z;
      const vx = n[B3] + x;
      const vy = n[B3 + 1] + y;
      const vz = n[B3 + 2] + z;
      const wx = n[C3] + x;
      const wy = n[C3 + 1] + y;
      const wz = n[C3 + 2] + z;
      n[A3] = ux;
      n[A3 + 1] = uy;
      n[A3 + 2] = uz;
      n[B3] = vx;
      n[B3 + 1] = vy;
      n[B3 + 2] = vz;
      n[C3] = wx;
      n[C3 + 1] = wy;
      n[C3 + 2] = wz;
    }
    this.normalizeNormals();
    b.needsUpdate = true;
  },
  toNonIndexed(this: THREE.BufferGeometry): THREE.BufferGeometry {
    const { index, attributes } = this;
    if (!index || Object.keys(this.morphAttributes).length) return OWN.toNonIndexed.call(this);
    const out = new THREE.BufferGeometry();
    const idx = index.array;
    const n = idx.length;
    for (const name in attributes) {
      const a = attributes[name] as Attr;
      const woven = (a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as unknown as THREE.InterleavedBufferAttribute) : null;
      const from = (woven ? woven.data.array : a.array) as Float32Array;
      const size = a.itemSize;
      const step = woven ? woven.data.stride : size;
      const first = woven ? woven.offset : 0;
      const to = new (from.constructor as Float32ArrayConstructor)(n * size);
      if (size === 3)
        for (let i = 0, o = 0; i < n; i++, o += 3) {
          const k = first + idx[i] * step;
          to[o] = from[k];
          to[o + 1] = from[k + 1];
          to[o + 2] = from[k + 2];
        }
      else if (size === 2)
        for (let i = 0, o = 0; i < n; i++, o += 2) {
          const k = first + idx[i] * step;
          to[o] = from[k];
          to[o + 1] = from[k + 1];
        }
      else
        for (let i = 0, o = 0; i < n; i++) {
          const k = first + idx[i] * step;
          for (let j = 0; j < size; j++) to[o++] = from[k + j];
        }
      out.setAttribute(name, new THREE.BufferAttribute(to, size, a.normalized));
    }
    for (const g of this.groups) out.addGroup(g.start, g.count, g.materialIndex);
    return out;
  },
  /** How far round a figure with bones reaches, as it stands. (Three works out what every bone does afresh for every corner
      of it: most of a tenth of a second for each great summons, on a phone.) */
  skinnedSphere(this: THREE.SkinnedMesh) {
    const { position, skinIndex, skinWeight } = this.geometry.attributes;
    if (!position || !skinIndex || !skinWeight || this.geometry.morphAttributes.position) return OWN.skinnedSphere.call(this);
    this.boundingSphere ??= new THREE.Sphere();
    const ball = this.boundingSphere.makeEmpty();
    const { bones, boneInverses } = this.skeleton;
    const [at, tied, much] = [flat(position, 3, Float64Array), flat(skinIndex, 4), flat(skinWeight, 4, Float64Array)];
    // (Only the bones there's something hung on: worked out as they're come to.)
    const sums: (number[] | undefined)[] = [];
    const E = this.bindMatrix.elements;
    for (let i = 0; i < position.count; i++) {
      const px = at[i * 3];
      const py = at[i * 3 + 1];
      const pz = at[i * 3 + 2];
      const x = E[0] * px + E[4] * py + E[8] * pz + E[12];
      const y = E[1] * px + E[5] * py + E[9] * pz + E[13];
      const z = E[2] * px + E[6] * py + E[10] * pz + E[14];
      const w = E[3] * px + E[7] * py + E[11] * pz + E[15];
      v3.set(0, 0, 0);
      for (let k = i * 4; k < i * 4 + 4; k++) {
        const share = much[k];
        if (share === 0) continue;
        const b = tied[k];
        const e = (sums[b] ??= m4.multiplyMatrices(bones[b].matrixWorld, boneInverses[b]).toArray());
        v3.x += (e[0] * x + e[4] * y + e[8] * z + e[12] * w) * share;
        v3.y += (e[1] * x + e[5] * y + e[9] * z + e[13] * w) * share;
        v3.z += (e[2] * x + e[6] * y + e[10] * z + e[14] * w) * share;
      }
      ball.expandByPoint(v3.applyMatrix4(this.bindMatrixInverse));
    }
  },
  /** Every corner's shares in the bones made to come to one, as each body's read. (Kept as so many of 255, or of 65535, they mostly do.) */
  evenWeights(this: THREE.SkinnedMesh) {
    const a = this.geometry.attributes.skinWeight as Attr | THREE.InterleavedBufferAttribute;
    const woven = (a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute) : null;
    const s = (woven ? woven.data.array : a.array) as Float32Array;
    const small = ((s as unknown) instanceof Uint8Array || (s as unknown) instanceof Uint16Array) && a.normalized;
    if (a.itemSize !== 4 || (!small && (!(s instanceof Float32Array) || a.normalized))) return OWN.evenWeights.call(this);
    const step = woven ? woven.data.stride : 4;
    const whole = small ? 2 ** (8 * s.BYTES_PER_ELEMENT) - 1 : 1;
    for (let i = 0, o = woven ? woven.offset : 0; i < a.count; i++, o += step) {
      const x = s[o];
      const y = s[o + 1];
      const z = s[o + 2];
      const w = s[o + 3];
      if (small && x + y + z + w === whole) continue;
      const by = 1 / (Math.abs(x / whole) + Math.abs(y / whole) + Math.abs(z / whole) + Math.abs(w / whole));
      const none = by === Infinity;
      s[o] = none ? whole : small ? Math.round((x / whole) * by * whole) : x * by;
      s[o + 1] = none ? 0 : small ? Math.round((y / whole) * by * whole) : y * by;
      s[o + 2] = none ? 0 : small ? Math.round((z / whole) * by * whole) : z * by;
      s[o + 3] = none ? 0 : small ? Math.round((w / whole) * by * whole) : w * by;
    }
  },
  // (And what every figure's bones are turned by, some hundreds of times a frame.)
  applyQuaternion(this: THREE.Vector3, q: THREE.Quaternion): THREE.Vector3 {
    const { x, y, z } = this;
    const { _x: qx, _y: qy, _z: qz, _w: qw } = q as Turn;
    if (qx === undefined) return OWN.applyQuaternion.call(this, q) as THREE.Vector3;
    const tx = 2 * (qy * z - qz * y);
    const ty = 2 * (qz * x - qx * z);
    const tz = 2 * (qx * y - qy * x);
    this.x = x + qw * tx + qy * tz - qz * ty;
    this.y = y + qw * ty + qz * tx - qx * tz;
    this.z = z + qw * tz + qx * ty - qy * tx;
    return this;
  },
  normalize(this: THREE.Vector3): THREE.Vector3 {
    const { x, y, z } = this;
    const by = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    this.x = x * by;
    this.y = y * by;
    this.z = z * by;
    return this;
  },
  distanceTo(this: THREE.Vector3, v: THREE.Vector3): number {
    const x = this.x - v.x;
    const y = this.y - v.y;
    const z = this.z - v.z;
    return Math.sqrt(x * x + y * y + z * z);
  },
  copyTurn(this: Turn, q: THREE.Quaternion): Turn {
    const { _x, _y, _z, _w } = q as Turn;
    // (Any four numbers by those names will do for three.)
    if (_x === undefined) return OWN.copyTurn.call(this, q) as Turn;
    this._x = _x;
    this._y = _y;
    this._z = _z;
    this._w = _w;
    this._onChangeCallback();
    return this;
  },
  multiply(this: Turn, q: THREE.Quaternion): Turn {
    return onto(this, this, q as Turn);
  },
  premultiply(this: Turn, q: THREE.Quaternion): Turn {
    return onto(this, q as Turn, this);
  },
};

/** Have three use these from here on. */
export function hurry() {
  A.applyMatrix4 = QUICK.applyMatrix4 as typeof A.applyMatrix4;
  A.applyNormalMatrix = QUICK.applyNormalMatrix as typeof A.applyNormalMatrix;
  B.setFromBufferAttribute = QUICK.setFromBufferAttribute as typeof B.setFromBufferAttribute;
  G.computeBoundingSphere = QUICK.computeBoundingSphere;
  G.computeVertexNormals = QUICK.computeVertexNormals;
  G.normalizeNormals = QUICK.normalizeNormals;
  G.toNonIndexed = QUICK.toNonIndexed as typeof G.toNonIndexed;
  S.computeBoundingSphere = QUICK.skinnedSphere;
  S.normalizeSkinWeights = QUICK.evenWeights;
  V.applyQuaternion = QUICK.applyQuaternion as typeof V.applyQuaternion;
  V.normalize = QUICK.normalize as typeof V.normalize;
  V.distanceTo = QUICK.distanceTo;
  Q.copy = QUICK.copyTurn as typeof Q.copy;
  Q.multiply = QUICK.multiply as typeof Q.multiply;
  Q.premultiply = QUICK.premultiply as typeof Q.premultiply;
}

/* A cape that hangs like cloth. It's a small net of points, pinned along his shoulders, that falls under its own weight,
   trails as he moves, swings after him as he turns, and lies over his back and legs instead of going through them. The
   cape the model came with is stretched over the net, thickness and all. */
import * as THREE from 'three';
import { backOf, fitCape } from './capefit';

/** Points across, and down. */
const ACROSS = 5;
const DOWN = 8;
const N = ACROSS * DOWN;
/** Each step of it, in seconds, and the most it takes in one frame. */
const STEP = 1 / 60;
const MOST = 3;
/** How many times over its threads are pulled true each step. */
const TURNS = 3;
/** (All for a figure of ordinary size: a bigger one's cape is the same, only bigger.) */
const WEIGHT = 13;
/** How hard the air drags at it; how soon it stops swinging from side to side; what share of his own speed it feels as wind; and the most wind there is. */
const DRAG = 2.4;
const SETTLE = 9;
const WIND = 0.62;
const GALE = 5.2;
/** What it lies over: from one bone to the next, how far out behind it he stands at each (0: as far as the cape was made
    to clear him by), how wide he is there, and how soon it gives way to it (0..1). */
const OVER: [string, string, number, number, number, number][] = [
  ['chest', 'hips', 0, 0, 0.36, 1],
  ['upperlegl', 'lowerlegl', 0, 0.2, 0.2, 0.9],
  ['upperlegr', 'lowerlegr', 0, 0.2, 0.2, 0.9],
  ['lowerlegl', 'footl', 0.17, 0.14, 0.15, 0.5],
  ['lowerlegr', 'footr', 0.17, 0.14, 0.15, 0.5],
  ['upperarml', 'lowerarml', 0.08, 0.17, 0.15, 0.85],
  ['upperarmr', 'lowerarmr', 0.08, 0.17, 0.15, 0.85],
  ['lowerarml', 'wristl', 0.17, 0.14, 0.15, 0.85],
  ['lowerarmr', 'wristr', 0.17, 0.14, 0.15, 0.85],
];

/** How far it is from the middle of him to his side. */
const BROAD = 0.29;
/** How much nearer it's drawn to whoever's looking at the back of it, for a figure of ordinary size. */
const OVERLAID = 0.035;
/** The same for a quiver, that's slung over the cape. */
const SLUNG = 0.08;
/** How far under the neck it's hung. */
const COLLAR = 0.05;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

export interface Cloak {
  mesh: THREE.Mesh;
  /** Its points, in the world: ACROSS to a row, from his shoulders down. (For the tests.) */
  points: Float64Array;
  /** Something long in his hand it's to lie over as well: its two ends, in the space of `by`. */
  over(by: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3): void;
  /** How far he has a hand behind his back (0..1): it hangs outside of the arm, then, and the hand. */
  tuck: number;
  update(dt: number): void;
}

/** The cape as it's made, in the space of the chest it hangs from, each triangle cut into four `times` over. */
function shapeOf(cloth: THREE.Mesh, chest: THREE.Object3D, times: number): THREE.BufferGeometry | null {
  const g = cloth.geometry;
  const at = g.getAttribute('position');
  const nr = g.getAttribute('normal');
  const uv = g.getAttribute('uv');
  const to = new THREE.Matrix4();
  const sk = cloth as THREE.SkinnedMesh;
  if (sk.isSkinnedMesh) {
    const i = sk.skeleton.bones.indexOf(chest as THREE.Bone);
    if (i < 0) return null;
    to.multiplyMatrices(sk.skeleton.boneInverses[i], sk.bindMatrix);
  } else {
    if (cloth.parent !== chest) return null;
    cloth.updateMatrix();
    to.copy(cloth.matrix);
  }
  const turn = new THREE.Matrix3().getNormalMatrix(to);
  const v = new THREE.Vector3();
  // One entry to a corner: place, way it faces, and where on the paint.
  // (The same corner's kept once, however many triangles it's in: they come here with one of their own for each.)
  const pts: number[][] = [];
  const same = new Map<string, number>();
  const which = Array.from({ length: at.count }, (_, i) => {
    const p = v.fromBufferAttribute(at, i).applyMatrix4(to).toArray();
    const n = nr ? v.fromBufferAttribute(nr, i).applyMatrix3(turn).normalize().toArray() : [0, 0, -1];
    const pt = [...p, ...n, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0];
    const key = pt.map((q) => Math.round(q * 500)).join();
    let k = same.get(key);
    if (k === undefined) same.set(key, (k = pts.push(pt) - 1));
    return k;
  });
  let idx = g.index ? Array.from(g.index.array, (i) => which[i]) : which;
  for (let t = 0; t < times; t++) {
    const mid = new Map<number, number>();
    const half = (a: number, b: number) => {
      const key = Math.min(a, b) * 65536 + Math.max(a, b);
      let m = mid.get(key);
      if (m === undefined) {
        m = pts.length;
        pts.push(pts[a].map((q, k) => (q + pts[b][k]) / 2));
        mid.set(key, m);
      }
      return m;
    };
    const out: number[] = [];
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]];
      const [d, e, f] = [half(a, b), half(b, c), half(c, a)];
      out.push(a, d, f, d, b, e, f, e, c, d, e, f);
    }
    idx = out;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts.flatMap((p) => p.slice(0, 3))), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pts.flatMap((p) => p.slice(3, 6))), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(pts.flatMap((p) => p.slice(6, 8))), 2));
  geo.setIndex(idx);
  return geo;
}

/** Hang `cloth` (a figure's cape, off its model) from his chest, under his `quiver` if he has one. (Null if it isn't one that can be.) */
export function hangCloak(cloth: THREE.Mesh, chest: THREE.Object3D, root: THREE.Object3D, body: THREE.Object3D, seed = 0, quiver?: THREE.Mesh): Cloak | null {
  const sheet = (cloth.geometry.index ?? cloth.geometry.getAttribute('position')).count < 200 * 3;
  const geo = shapeOf(cloth, chest, sheet ? 1 : 0);
  if (!geo) return null;
  // Cut to him first (see capefit.ts). (But for one that's more than a sheet of cloth, with its clasps and
  // its lining; and one that's cut to go under a quiver.)
  let skin: THREE.SkinnedMesh | undefined;
  body.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (m.isSkinnedMesh && m !== cloth && m.geometry.getAttribute('position').count > (skin?.geometry.getAttribute('position').count ?? 0)) skin = m;
  });
  const neck = body.getObjectByName('head');
  if (skin && neck && sheet && !cloth.name.startsWith('Ranger')) {
    root.updateMatrixWorld(true);
    const his = backOf(skin, chest);
    if (his) {
      fitCape(geo.getAttribute('position').array as Float32Array, his, chest.worldToLocal(new THREE.Vector3().setFromMatrixPosition(neck.matrixWorld)).y - COLLAR);
      geo.computeVertexNormals();
    }
  }
  const at = geo.getAttribute('position') as THREE.BufferAttribute;
  const nr = geo.getAttribute('normal') as THREE.BufferAttribute;
  const V = at.count;
  const P0 = Float32Array.from(at.array);
  const N0 = Float32Array.from(nr.array);

  // --- The net, laid along the cape as it's made: as wide as it is at each height, and as far out behind.
  let top = -Infinity;
  let low = Infinity;
  for (let i = 0; i < V; i++) {
    top = Math.max(top, P0[i * 3 + 1]);
    low = Math.min(low, P0[i * 3 + 1]);
  }
  const long = Math.max(1e-4, top - low);
  const made = new Float64Array(N * 3);
  const wide = new Float64Array(DOWN);
  for (let r = 0; r < DOWN; r++) {
    // (By nearness of height: its few corners don't lie in neat rows.)
    const h = r / (DOWN - 1);
    let w = 0;
    for (let i = 0; i < V; i++) {
      const d = Math.abs((top - P0[i * 3 + 1]) / long - h);
      w = Math.max(w, Math.abs(P0[i * 3]) * (1 - Math.min(1, Math.max(0, d - 0.06) * 2.5)));
    }
    wide[r] = Math.max(w, 1e-3);
    for (let c = 0; c < ACROSS; c++) {
      const u = c / (ACROSS - 1);
      const x = (u * 2 - 1) * wide[r];
      let z = 0;
      let sum = 1e-9;
      for (let i = 0; i < V; i++) {
        const dx = (P0[i * 3] - x) / long;
        const dy = (P0[i * 3 + 1] - (top - h * long)) / long;
        const k = Math.exp(-(dx * dx + dy * dy) * 60);
        z += P0[i * 3 + 2] * k;
        sum += k;
      }
      made.set([x, top - h * long, z / sum], (r * ACROSS + c) * 3);
    }
  }

  // --- How the cape's own corners lie on the net: which square, how far across it, and how far off it.
  const cell = new Uint8Array(V);
  const fu = new Float32Array(V);
  const fv = new Float32Array(V);
  const off = new Float32Array(V * 3);
  const face = new Float32Array(V * 3);
  /** The point of the net each is nearest. */
  const nigh = new Uint16Array(V);

  // The way the net lies at each of its points: across, down, and out of it.
  const T = new Float64Array(N * 3);
  const B = new Float64Array(N * 3);
  const O = new Float64Array(N * 3);
  const frames = (p: Float64Array) => {
    for (let r = 0; r < DOWN; r++)
      for (let c = 0; c < ACROSS; c++) {
        const i = (r * ACROSS + c) * 3;
        const l = (r * ACROSS + Math.max(0, c - 1)) * 3;
        const g = (r * ACROSS + Math.min(ACROSS - 1, c + 1)) * 3;
        const a = (Math.max(0, r - 1) * ACROSS + c) * 3;
        const b = (Math.min(DOWN - 1, r + 1) * ACROSS + c) * 3;
        let tx = p[g] - p[l];
        let ty = p[g + 1] - p[l + 1];
        let tz = p[g + 2] - p[l + 2];
        let n = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
        tx /= n;
        ty /= n;
        tz /= n;
        let bx = p[b] - p[a];
        let by = p[b + 1] - p[a + 1];
        let bz = p[b + 2] - p[a + 2];
        const d = bx * tx + by * ty + bz * tz;
        bx -= d * tx;
        by -= d * ty;
        bz -= d * tz;
        n = Math.sqrt(bx * bx + by * by + bz * bz) || 1;
        bx /= n;
        by /= n;
        bz /= n;
        T[i] = tx;
        T[i + 1] = ty;
        T[i + 2] = tz;
        B[i] = bx;
        B[i + 1] = by;
        B[i + 2] = bz;
        O[i] = ty * bz - tz * by;
        O[i + 1] = tz * bx - tx * bz;
        O[i + 2] = tx * by - ty * bx;
      }
  };
  /** A mix of the four corners of vertex `i`'s square, out of `a`, into `out`. */
  const mix = (a: Float64Array, i: number, out: number[]) => {
    const k = cell[i] * 3;
    const u = fu[i];
    const w = fv[i];
    const d = ACROSS * 3;
    for (let q = 0; q < 3; q++) out[q] = (a[k + q] * (1 - u) + a[k + 3 + q] * u) * (1 - w) + (a[k + d + q] * (1 - u) + a[k + d + 3 + q] * u) * w;
  };
  const m0 = [0, 0, 0];
  const mt = [0, 0, 0];
  const mb = [0, 0, 0];
  const mo = [0, 0, 0];
  frames(made);
  for (let i = 0; i < V; i++) {
    const h = clamp(((top - P0[i * 3 + 1]) / long) * (DOWN - 1), 0, DOWN - 1);
    const r = Math.min(DOWN - 2, Math.floor(h));
    fv[i] = h - r;
    const w = wide[r] + (wide[r + 1] - wide[r]) * fv[i];
    const x = clamp((P0[i * 3] / w + 1) / 2, 0, 1) * (ACROSS - 1);
    const c = Math.min(ACROSS - 2, Math.floor(x));
    fu[i] = x - c;
    cell[i] = r * ACROSS + c;
    mix(made, i, m0);
    nigh[i] = (cell[i] + (fu[i] > 0.5 ? 1 : 0) + (fv[i] > 0.5 ? ACROSS : 0)) * 3;
    for (let q = 0; q < 3; q++) {
      mt[q] = T[nigh[i] + q];
      mb[q] = B[nigh[i] + q];
    }
    mix(O, i, mo);
    const [dx, dy, dz] = [P0[i * 3] - m0[0], P0[i * 3 + 1] - m0[1], P0[i * 3 + 2] - m0[2]];
    [mt, mb, mo].forEach((e, q) => {
      off[i * 3 + q] = dx * e[0] + dy * e[1] + dz * e[2];
      face[i * 3 + q] = N0[i * 3] * e[0] + N0[i * 3 + 1] * e[1] + N0[i * 3 + 2] * e[2];
    });
  }

  // --- What holds it together: each thread's two ends, its length, and what it is: 0 a thread, 1 one
  // across the weave, 2 (down) and 3 (across) only there to keep it from folding up.
  const threads: [number, number, number, number][] = [];
  const tie = (a: number, b: number, kind: number) => threads.push([a * 3, b * 3, Math.hypot(made[a * 3] - made[b * 3], made[a * 3 + 1] - made[b * 3 + 1], made[a * 3 + 2] - made[b * 3 + 2]), kind]);
  for (let r = 0; r < DOWN; r++)
    for (let c = 0; c < ACROSS; c++) {
      const i = r * ACROSS + c;
      if (r + 1 < DOWN) tie(i, i + ACROSS, 0);
      if (c + 1 < ACROSS && r) tie(i, i + 1, 0);
      if (r + 1 < DOWN && c + 1 < ACROSS) {
        tie(i, i + ACROSS + 1, 1);
        tie(i + 1, i + ACROSS, 1);
      }
      if (r + 2 < DOWN) tie(i, i + 2 * ACROSS, 2);
      if (c + 2 < ACROSS && r) tie(i, i + 2, 3);
      if (c === 0 && r) tie(i, i + ACROSS - 1, 3);
    }

  // (Flat, and worked out once: a phone runs this without compiling it, so every sum counts.)
  const TN = threads.length;
  const ta = Uint16Array.from(threads, (t) => t[0]);
  const tb = Uint16Array.from(threads, (t) => t[1]);
  const least = Float64Array.from(threads, (t) => t[2] * (t[3] === 2 ? 0.93 : t[3] === 3 ? 0.96 : 1));
  const slack = Uint8Array.from(threads, (t) => (t[3] >= 2 ? 1 : 0));
  const firm = Float64Array.from(threads, (t) => (t[3] === 0 ? 1 : t[3] === 3 ? 0.8 : 0.45));
  // How much of it each end gives: none, if it's sewn to him.
  const ga = Float64Array.from(threads, (t) => (t[0] < ACROSS * 3 ? 0 : t[1] < ACROSS * 3 ? 1 : 0.5));

  const bone = (name: string) => body.getObjectByName(name) ?? body.getObjectByName(name.replace(/([lr])$/, '.$1'));
  // (How far the cape as it's made hangs out behind a bone, as he stands: his back, and whatever he wears there, is just
  // inside of that.)
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(chest.matrixWorld).invert();
  const share = Math.hypot(...(chest.matrixWorld.elements.slice(4, 7) as [number, number, number])) / Math.hypot(...(root.matrixWorld.elements.slice(4, 7) as [number, number, number]));
  const clearOf = (o: THREE.Object3D) => {
    const at1 = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv);
    const row = clamp(Math.round(((top - at1.y) / long) * (DOWN - 1)), 0, DOWN - 1);
    return clamp((at1.z - made[(row * ACROSS + (ACROSS >> 1)) * 3 + 2]) * share - 0.015, 0.16, 0.36);
  };
  const over = OVER.flatMap(([a, b, ra, rb, w, k]) => {
    const [p, q] = [bone(a), bone(b)];
    return p && q ? [{ p, q, ra: ra || clearOf(p), rb: rb || clearOf(q), w, k, a: new THREE.Vector3(), b: new THREE.Vector3() }] : [];
  });
  /** How far down it hangs flat against his back (the rows above his belt). */
  const flat = (() => {
    const h = bone('hips');
    if (!h) return 2;
    const y = new THREE.Vector3().setFromMatrixPosition(h.matrixWorld).applyMatrix4(inv).y;
    let n = 1;
    while (n < DOWN - 2 && made[(n + 1) * ACROSS * 3 + 1] > y * 0.7) n++;
    return n;
  })();
  /** How far down his quiver's strapped over it (in rows), and holds it to his back. */
  const strapped = (() => {
    if (!quiver) return -1;
    const verts = quiver.geometry.getAttribute('position').count;
    let y = Infinity;
    const at1 = new THREE.Vector3();
    for (let i = 0; i < verts; i++) y = Math.min(y, quiver.getVertexPosition(i, at1).applyMatrix4(quiver.matrixWorld).applyMatrix4(inv).y);
    let n = 1;
    while (n < DOWN - 2 && made[(n + 1) * ACROSS * 3 + 1] > y) n++;
    return n;
  })();
  const held: { by: THREE.Object3D; from: THREE.Vector3; to: THREE.Vector3; o: (typeof over)[number] }[] = [];
  const feet = ['footl', 'footr'].flatMap((n) => bone(n) ?? []);
  const hands = ['l', 'r'].flatMap((s) => bone('handslot' + s) ?? bone('wrist' + s) ?? []);

  const mesh = new THREE.Mesh(geo, cloth.material);
  mesh.name = cloth.name;
  mesh.castShadow = cloth.castShadow;
  mesh.receiveShadow = cloth.receiveShadow;
  mesh.frustumCulled = false;
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, top - long / 2, 0), long * 3);

  // It lies over his back and his legs, but the skirts of his coat swing on their own, and a bit of white hem came through the middle of it
  // whenever he landed. So whatever's no further out than that is under it still: seen from behind, all of it's brought in toward the eye,
  // along the line it's looked at down (which leaves it just the same shape and in the same place in the picture). One that goes under a
  // quiver isn't, or it'd be over that too, and the scarf round his neck: the quiver is, and the cape hangs that much further out below it.
  const eye = new THREE.Vector3();
  const bring = (what: THREE.Mesh, by: () => number) => {
    const lain = new THREE.Matrix4();
    let brought = false;
    what.onBeforeRender = (_r, _s, camera) => {
      if (!(camera as THREE.PerspectiveCamera).isPerspectiveCamera) return;
      eye.setFromMatrixPosition(camera.matrixWorld);
      const e = what.matrixWorld.elements;
      const off = v.set(eye.x - e[12], eye.y - e[13], eye.z - e[14]).length();
      const behind = clamp((v.dot(back) / (off || 1)) * 3, 0, 1);
      const near = Math.min(0.2, (by() * tall * behind) / (off || 1));
      if (!(near > 0)) return;
      lain.copy(what.matrixWorld);
      brought = true;
      for (let c = 0; c < 12; c += 4) for (let q = c; q < c + 3; q++) e[q] *= 1 - near;
      e[12] += (eye.x - e[12]) * near;
      e[13] += (eye.y - e[13]) * near;
      e[14] += (eye.z - e[14]) * near;
    };
    what.onAfterRender = () => {
      if (brought) what.matrixWorld.copy(lain);
      brought = false;
    };
  };
  if (quiver) bring(quiver, () => SLUNG);
  else bring(mesh, () => OVERLAID * laid);

  const p = new Float64Array(N * 3);
  const was = new Float64Array(N * 3);
  const hung = new Float64Array(N * 3);
  const own = new Float64Array(N * 3);
  const M = new THREE.Matrix4();
  const back = new THREE.Vector3();
  const v = new THREE.Vector3();
  const rootAt = new THREE.Vector3();
  const chestAt = new THREE.Vector3();
  const rootWas = new THREE.Vector3();
  const chestWas = new THREE.Vector3();
  const speed = new THREE.Vector3();
  let yawWas = 0;
  let begun = false;
  /** How big he is, to one of ordinary size. */
  let tall = 1;
  /** How far it's let lie over what's under it (0: he has a hand out on the near side of it, and it's not to be drawn over that). */
  let laid = 1;
  let spare = 0;
  let clock = seed * 7.7;

  const straight = new THREE.Matrix4();
  const seam = new THREE.Matrix4();
  /** Where the net would be if it were stiff as a board, as the chest is now. (Only the top row turns with his shoulders,
      stride by stride, and not all the way: the rest is as if they were square to the way he's going. `twist`: how far round they
      are.) */
  const board = (twist: number) => {
    const c = chest.matrixWorld.elements;
    M.copy(chest.matrixWorld).setPosition(0, 0, 0);
    straight.makeRotationY(-twist).multiply(M).setPosition(c[12], c[13], c[14]);
    seam.makeRotationY(-twist * 0.5).multiply(M).setPosition(c[12], c[13], c[14]);
    for (let i = 0; i < N * 3; i += 3) {
      const e = (i < ACROSS * 3 ? seam : straight).elements;
      const [x, y, z] = [made[i], made[i + 1], made[i + 2]];
      hung[i] = e[0] * x + e[4] * y + e[8] * z + e[12];
      hung[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      hung[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
  };

  let [bx, by, bz, sx, sz, ux, uy, uz] = [0, 0, 0, 0, 0, 0, 0, 0];
  let flats = new Float64Array(0);
  /** What it lies over, as seen from behind him: where each starts, which way it goes, how far out it stands. */
  const flatten = (him: number) => {
    if (flats.length !== over.length * 10) flats = new Float64Array(over.length * 10);
    bx = back.x;
    by = back.y;
    bz = back.z;
    const n = Math.hypot(bx, bz) || 1;
    sx = bz / n;
    sz = -bx / n;
    ux = by * sz;
    uy = bz * sx - bx * sz;
    uz = -by * sx;
    over.forEach((o, q) => {
      const { a, b } = o;
      const x = a.x * sx + a.z * sz;
      const y = a.x * ux + a.y * uy + a.z * uz;
      const fx = b.x * sx + b.z * sz - x;
      const fy = b.x * ux + b.y * uy + b.z * uz - y;
      const deep = a.dot(back);
      // (Its thickness, taken as the same all along: the mean of its two ends.)
      flats.set([x, y, fx, fy, 1 / (fx * fx + fy * fy || 1), deep, b.dot(back) - deep, ((o.ra + o.rb) / 2) * him, o.k, 1 / (o.w * him) ** 2], q * 10);
    });
  };

  let upright = 1;
  const step = (big: number, him: number, floor: number) => {
    clock += STEP;
    // The air going by him, and never quite still.
    const wx = clamp(-speed.x * WIND, -GALE * him, GALE * him);
    const wy = clamp(-speed.y * WIND, -GALE * him, GALE * him * 1.6);
    const wz = clamp(-speed.z * WIND, -GALE * him, GALE * him);
    const blow = Math.hypot(wx, wy, wz) / him;
    for (let r = 1; r < DOWN; r++)
      for (let c = 0; c < ACROSS; c++) {
        const i = (r * ACROSS + c) * 3;
        const ripple = Math.sin(clock * (4 + blow * 1.7) - r * 0.95 + c * 0.5 + seed * 9) * (0.12 + blow * 0.2) * him * (r / DOWN);
        const vx = (p[i] - was[i]) / STEP;
        const vy = (p[i + 1] - was[i + 1]) / STEP;
        const vz = (p[i + 2] - was[i + 2]) / STEP;
        was[i] = p[i];
        was[i + 1] = p[i + 1];
        was[i + 2] = p[i + 2];
        // (Broad side on to him it catches the air; edge on, it's soon still.)
        const side = (vx * back.z - vz * back.x) * SETTLE;
        p[i] += (vx + (DRAG * (wx + back.x * ripple - vx) - side * back.z) * STEP) * STEP;
        p[i + 1] += (vy + (DRAG * (wy + back.y * ripple - vy) - WEIGHT * him) * STEP) * STEP;
        p[i + 2] += (vz + (DRAG * (wz + back.z * ripple - vz) + side * back.x) * STEP) * STEP;
      }
    for (let t = 0; t < TURNS; t++) {
      // Sewn to him along the top, and stiff there: it follows his shoulders less and less further down.
      for (let i = 0; i < ACROSS * 3; i++) {
        p[i] = hung[i];
        p[i + ACROSS * 3] += (hung[i + ACROSS * 3] - p[i + ACROSS * 3]) * 0.4;
      }
      for (let j = 0; j < TN; j++) {
        const a = ta[j];
        const b = tb[j];
        const l = least[j] * big;
        const dx = p[b] - p[a];
        const dy = p[b + 1] - p[a + 1];
        const dz = p[b + 2] - p[a + 2];
        const d2 = dx * dx + dy * dy + dz * dz;
        if (slack[j] && d2 > l * l) continue;
        const k = (1 - l / (Math.sqrt(d2) || 1e-6)) * firm[j];
        const ka = k * ga[j];
        if (ka) {
          p[a] += dx * ka;
          p[a + 1] += dy * ka;
          p[a + 2] += dz * ka;
        }
        const kb = k - ka;
        p[b] -= dx * kb;
        p[b + 1] -= dy * kb;
        p[b + 2] -= dz * kb;
      }
      if (t < TURNS - 1) continue;
      // Over his back and his legs: wherever it's in line with one, it's behind it. (Seen from behind him: across, up and
      // out towards you. `flatten` has put what it lies over in those terms.)
      for (let i = ACROSS * 3; i < N * 3; i += 3) {
        // (Under a strap it's no further out than it lies: it billowed over his quiver as he shot, and left the two ends of it showing.)
        const under = i < (strapped + 1) * ACROSS * 3;
        if (under) {
          const out = ((p[i] - hung[i]) * bx + (p[i + 1] - hung[i + 1]) * by + (p[i + 2] - hung[i + 2]) * bz) * upright - 0.02 * him;
          if (out > 0)
            for (const a of [p, was]) {
              const k = a === p ? out : out * 0.8;
              a[i] -= bx * k;
              a[i + 1] -= by * k;
              a[i + 2] -= bz * k;
            }
        }
        const x = p[i];
        const y = p[i + 1];
        const z = p[i + 2];
        const deep = x * bx + y * by + z * bz;
        let need = i < (flat + 1) * ACROSS * 3 ? ((hung[i] - x) * bx + (hung[i + 1] - y) * by + (hung[i + 2] - z) * bz) * upright : 0;
        if (need < 0) need = 0;
        const px = x * sx + z * sz;
        const py = x * ux + y * uy + z * uz;
        const room = quiver && i >= strapped * ACROSS * 3 ? 0.06 * him : 0;
        for (let j = 0; j < flats.length; j += 10) {
          const qx = px - flats[j];
          const qy = py - flats[j + 1];
          const fx = flats[j + 2];
          const fy = flats[j + 3];
          let k = (qx * fx + qy * fy) * flats[j + 4];
          if (k < 0) k = 0;
          else if (k > 1) k = 1;
          const ex = qx - fx * k;
          const ey = qy - fy * k;
          const e2 = (ex * ex + ey * ey) * flats[j + 9];
          if (e2 >= 1) continue;
          const n = (flats[j + 5] + flats[j + 6] * k + flats[j + 7] * Math.sqrt(1 - e2) + room - deep) * flats[j + 8];
          if (n > need) need = n;
        }
        if (need > 0) {
          p[i] = x + bx * need;
          p[i + 1] = y + by * need;
          p[i + 2] = z + bz * need;
          // (Laid there, not flung: what pushes it out gives it no more than a nudge.)
          was[i] += bx * need * 0.8;
          was[i + 1] += by * need * 0.8;
          was[i + 2] += bz * need * 0.8;
        }
        if (p[i + 1] < floor) {
          p[i + 1] = floor;
          // (And stays there: put back up out of the ground it hasn't been thrown up off it, or whoever's lying on it has it standing
          // straight up through him.)
          if (was[i + 1] < floor) was[i + 1] = floor;
        }
      }
    }
  };

  /** The cape, stretched over the net (in the space of the chest, which it's drawn in). */
  const lay = () => {
    M.copy(chest.matrixWorld).invert();
    const e = M.elements;
    for (let i = 0; i < N * 3; i += 3) {
      const [x, y, z] = [p[i], p[i + 1], p[i + 2]];
      own[i] = e[0] * x + e[4] * y + e[8] * z + e[12];
      own[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      own[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
    frames(own);
    const A = at.array as Float32Array;
    const F = nr.array as Float32Array;
    const d = ACROSS * 3;
    for (let i = 0, j = 0; i < V; i++, j += 3) {
      const k = cell[i] * 3;
      const w3 = fu[i] * fv[i];
      const w1 = fu[i] - w3;
      const w2 = fv[i] - w3;
      const w0 = 1 - fu[i] - w2;
      const near = nigh[i];
      const ox = off[j];
      const oy = off[j + 1];
      const oz = off[j + 2];
      const nx = face[j];
      const ny = face[j + 1];
      const nz = face[j + 2];
      for (let q = 0; q < 3; q++) {
        const a = k + q;
        const t = T[near + q];
        const b = B[near + q];
        const o = O[a] * w0 + O[a + 3] * w1 + O[a + d] * w2 + O[a + d + 3] * w3;
        A[j + q] = own[a] * w0 + own[a + 3] * w1 + own[a + d] * w2 + own[a + d + 3] * w3 + t * ox + b * oy + o * oz;
        F[j + q] = t * nx + b * ny + o * nz;
      }
    }
    at.needsUpdate = nr.needsUpdate = true;
  };

  const trunk = over.find((o) => o.p === chest);
  const deep = trunk ? [trunk.ra, trunk.rb] : [0, 0];
  const arms = over.filter((o) => o.p.name.startsWith('lowerarm'));
  /** His hands, from the wrist to the fist: it goes over one he has behind him, and one with nothing in it. (It went over his arm as far as
      the wrist, and his knuckles came out through it as he dashed.) */
  const fists = arms.flatMap((o) => {
    const q = bone('handslot' + o.p.name.slice(-1));
    return q ? [{ p: o.q, q, ra: 0.17, rb: 0.17, w: 0.2, k: 1, a: new THREE.Vector3(), b: new THREE.Vector3() }] : [];
  });
  over.push(...fists);

  return {
    mesh,
    points: p,
    tuck: 0,
    over(by, from, to) {
      const o = { p: by, q: by, ra: 0.12, rb: 0.1, w: 0.17, k: 0.7, a: new THREE.Vector3(), b: new THREE.Vector3() };
      over.push(o);
      held.push({ by, from, to, o });
    },
    update(dt) {
      if (dt <= 0 && begun) return;
      // (All of him, and not only the bones it goes by. Whoever's off to the side isn't gone through again as he's drawn, see lookAway in
      // scene.ts: with a part of him brought along and the rest not, he was strung out across the town, for any but the one camera.)
      root.updateMatrixWorld(true);
      rootAt.setFromMatrixPosition(root.matrixWorld);
      chestAt.setFromMatrixPosition(chest.matrixWorld);
      const e = chest.matrixWorld.elements;
      const big = Math.hypot(e[4], e[5], e[6]);
      const r = root.matrixWorld.elements;
      const him = Math.hypot(r[4], r[5], r[6]);
      tall = him;
      const yaw = Math.atan2(r[8], r[10]);
      // His back: the way out behind his chest, but no further round than he's facing (his shoulders turn with every
      // stride, and the cape doesn't).
      back.set(-e[8], -e[9], -e[10]).normalize();
      v.set(-r[8], -r[9], -r[10]).normalize();
      if (Math.abs(back.y) < 0.8) back.lerp(v.setY(back.y), 0.7).normalize();
      let floor = rootAt.y;
      for (const f of feet) floor = Math.min(floor, f.matrixWorld.elements[13]);
      floor += 0.03 * him;
      for (const o of over) {
        o.a.setFromMatrixPosition(o.p.matrixWorld);
        o.b.setFromMatrixPosition(o.q.matrixWorld);
      }
      for (const o of arms) {
        o.k = 0.85 + 0.15 * this.tuck;
        o.ra = 0.17;
        o.rb = 0.14 + 0.03 * this.tuck;
        o.w = 0.15 + 0.05 * this.tuck;
        // (Straight on from the forearm, for a hand that hasn't any more to it. One that has is laid over as it lies: it's bent back from
        // the arm, and it came out through the cape.)
        if (this.tuck > 0 && !fists.length) o.b.lerp(o.a, -0.5 * this.tuck);
      }
      // (In front of him it's nothing to do with the cape.)
      for (const o of fists) o.k = o.q.children.some((c) => c.visible) ? this.tuck : 1;
      for (const h of held) {
        h.o.a.copy(h.from).applyMatrix4(h.by.matrixWorld);
        h.o.b.copy(h.to).applyMatrix4(h.by.matrixWorld);
      }
      // (Turned at the waist, it's his side that's out behind him, and he's broader than he's deep.)
      if (trunk) {
        const sin = Math.abs(e[8] * back.z - e[10] * back.x) / (big * (Math.hypot(back.x, back.z) || 1));
        trunk.ra = deep[0] + Math.max(0, BROAD - deep[0]) * Math.min(1, sin);
        trunk.rb = deep[1] + Math.max(0, BROAD - deep[1]) * Math.min(1, sin);
      }
      flatten(him);
      // (Face down on the ground, there's nothing keeps it out along his back but his back: it lies on him. Bent over at the end of a
      // blow he's on his feet, and it's kept out along it as ever: let go of there, his belt came through the middle of it.)
      upright = Math.max(clamp((0.8 - back.y) / 0.4, 0, 1), clamp(((chestAt.y - floor) / him - 0.35) * 5, 0, 1));
      // (Not if he's bent double, or lying down: then there's no telling round from over.)
      const level = Math.hypot(e[8], e[10]) / big;
      const round = Math.atan2(e[8], e[10]) - yaw;
      board(level > 0.6 ? clamp(Math.atan2(Math.sin(round), Math.cos(round)), -0.7, 0.7) * 0.85 : 0);
      const far = Math.hypot(p[N * 3 - 3] - hung[N * 3 - 3], p[N * 3 - 2] - hung[N * 3 - 2], p[N * 3 - 1] - hung[N * 3 - 1]);
      if (!begun || !Number.isFinite(far)) {
        // Hung on him for the first time: let it settle.
        begun = true;
        p.set(hung);
        was.set(hung);
        speed.set(0, 0, 0);
        for (let i = 0; i < 24; i++) step(big, him, floor);
        was.set(p);
      } else {
        // It goes along with him (what it feels of his going is the wind of it); it lags behind only as he sways and
        // as he turns.
        const mx = rootAt.x - rootWas.x + (chestAt.x - chestWas.x - rootAt.x + rootWas.x) * 0.6;
        const my = rootAt.y - rootWas.y + (chestAt.y - chestWas.y - rootAt.y + rootWas.y) * 0.6;
        const mz = rootAt.z - rootWas.z + (chestAt.z - chestWas.z - rootAt.z + rootWas.z) * 0.6;
        const dy = Math.atan2(Math.sin(yaw - yawWas), Math.cos(yaw - yawWas));
        const turned = dy * (Math.abs(dy) > 1 ? 1 : 0.55);
        const [sn, cs] = [Math.sin(turned), Math.cos(turned)];
        for (const a of [p, was])
          for (let i = 0; i < N * 3; i += 3) {
            const x = a[i] - chestWas.x;
            const z = a[i + 2] - chestWas.z;
            a[i] = chestWas.x + x * cs + z * sn + mx;
            a[i + 1] += my;
            a[i + 2] = chestWas.z + z * cs - x * sn + mz;
          }
        const k = 1 - Math.exp(-10 * dt);
        const jump = Math.hypot(rootAt.x - rootWas.x, rootAt.y - rootWas.y, rootAt.z - rootWas.z) > 1.6 * him;
        if (!jump) speed.lerp(v.set(rootAt.x - rootWas.x, rootAt.y - rootWas.y, rootAt.z - rootWas.z).divideScalar(dt), k);
        spare = Math.min(spare + dt, MOST * STEP);
        for (; spare >= STEP * 0.99; spare -= STEP) step(big, him, floor);
        // (Whatever became of it, his shoulders have it.)
        for (let i = 0; i < ACROSS * 3; i++) p[i] = hung[i];
      }
      rootWas.copy(rootAt);
      chestWas.copy(chestAt);
      yawWas = yaw;
      lay();
      // (Swung back past it in a dash, his hand's in front of it to anyone behind him: half of it went under, and the hilt stood on its own.)
      laid = 1;
      if (!(this.tuck > 0))
        for (const h of hands) {
          v.setFromMatrixPosition(h.matrixWorld);
          let near = (0.14 * him) ** 2;
          let out = -1;
          for (let i = 0; i < N * 3; i += 3) {
            const [x, y, z] = [v.x - p[i], v.y - p[i + 1], v.z - p[i + 2]];
            const d = x * bx + y * by + z * bz;
            const aside = x * x + y * y + z * z - d * d;
            if (aside < near) [near, out] = [aside, d / him];
          }
          laid = Math.min(laid, clamp((-0.03 - out) / 0.07, 0, 1));
        }
    },
  };
}

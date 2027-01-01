/* The long skirts of a coat on somebody who runs, lunges and spins in it. (For a body made whole: see MADE_WHOLE. What the rest wear
   is tied to their legs, in skirts.ts.) They hang from his belt on a ring of strings, open at the front, three lengths to a string;
   the model's tied to those. Each falls, is dragged at by the air, keeps something of the way it was cut, can't get far from the ones
   beside it, and is always on the outside of whatever leg's there: not pushed off it whichever way's shortest, which is how a knee
   comes through a coat, but out the way that string faces. */
import * as THREE from 'three';

const DOWN = 3;
const STEP = 1 / 60;
const MOST = 3;
const TURNS = 4;
const WEIGHT = 11;
/** How hard the air drags at it, and how soon it's as it was cut again, at the top and at the hem. */
const DRAG = 1.5;
const CUT = [26, 11, 6.5];
/** Each part of a leg: from one bone to the next, and how thick it is at either end (of a figure of his height). */
const LEGS: [string, string, number, number][] = [
  ['upperlegl', 'lowerlegl', 0.125, 0.1],
  ['upperlegr', 'lowerlegr', 0.125, 0.1],
  ['lowerlegl', 'footl', 0.105, 0.085],
  ['lowerlegr', 'footr', 0.105, 0.085],
  // (A heel kicked up behind him's as much in the way of it as a knee is before.)
  ['footl', 'toesl', 0.085, 0.07],
  ['footr', 'toesr', 0.085, 0.07],
];

interface Knot {
  p: THREE.Vector3;
  was: THREE.Vector3;
  rest: THREE.Vector3;
  long: number;
}
interface Strand {
  bones: THREE.Object3D[];
  /** Which way each of its bones runs, in the one above's. */
  ways: THREE.Vector3[];
  knots: Knot[];
  out: THREE.Vector3;
  /** How far it is to the next, at each knot (none: it's the last before the opening). */
  beside: number[];
}
/** How thick each part of a leg is with what he has on it, at either end: greaves, a knee plate, a boot's cuff. Measured, off whoever it is, once. */
const thick = new Map<string, [number, number][]>();
function legsOf(name: string, body: THREE.Object3D): [number, number][] {
  const had = thick.get(name);
  if (had) return had;
  const far = LEGS.map(() => [[] as number[], [] as number[]]);
  const v = new THREE.Vector3();
  body.traverse((o) => {
    const m = o as THREE.SkinnedMesh;
    if (!m.isSkinnedMesh || !/_Body$/.test(m.name)) return;
    const [P, J, W] = [m.geometry.attributes.position, m.geometry.attributes.skinIndex, m.geometry.attributes.skinWeight];
    const which = m.skeleton.bones.map((x) => LEGS.findIndex(([n]) => n === x.name));
    for (let i = 0; i < P.count; i++)
      for (let w = 0; w < 4; w++) {
        if (W.getComponent(i, w) < 0.5) continue;
        const bone = J.getComponent(i, w);
        const l = which[bone];
        const to = l >= 0 ? body.getObjectByName(LEGS[l][1]) : null;
        if (!to) continue;
        v.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[bone]);
        const long = to.position.length();
        const u = v.dot(to.position) / (long * long);
        if (u > -0.1 && u < 1.1) far[l][u < 0.5 ? 0 : 1].push(v.addScaledVector(to.position, -u).length());
      }
  });
  // (But for the odd buckle; and no thicker than a leg gets, whatever's hung on it.)
  const made = LEGS.map(([, , r0, r1], l) => [r0, r1].map((r, e) => {
    const all = far[l][e].sort((x, y) => x - y);
    return Math.min(r * 1.9, Math.max(r, (all[Math.floor(all.length * 0.93)] ?? 0) + 0.015));
  }) as [number, number]);
  thick.set(name, made);
  return made;
}
const a = new THREE.Vector3();
const b = new THREE.Vector3();
const c = new THREE.Vector3();
const d = new THREE.Vector3();
const n = new THREE.Vector3();
const side = new THREE.Vector3();
const at = new THREE.Vector3();
const size = new THREE.Vector3();
const turn = new THREE.Quaternion();
const q = new THREE.Quaternion();
const on = new THREE.Quaternion();
const from = new THREE.Vector3();

export class Tails {
  private strands: Strand[] = [];
  private hips: THREE.Object3D;
  private legs: { from: THREE.Object3D; to: THREE.Object3D; r: [number, number]; a: THREE.Vector3; way: THREE.Vector3; long: number }[] = [];
  private left = 0;
  private fresh = true;
  private last = new THREE.Vector3();
  /** `shut`: it goes all the way round (a skirt, or a gown closed at the front), and isn't open there like a coat. */
  static of(name: string, body: THREE.Object3D, shut = false) {
    return body.getObjectByName('tail00') ? new Tails(name, body, shut) : null;
  }
  constructor(
    name: string,
    private body: THREE.Object3D,
    private shut: boolean,
  ) {
    this.hips = body.getObjectByName('hips')!;
    for (let i = 0; body.getObjectByName(`tail${i}0`); i++) {
      const bones = [0, 1, 2, 3].map((k) => body.getObjectByName(`tail${i}${k}`)!);
      const knots: Knot[] = [];
      const rest = new THREE.Vector3();
      for (let k = 0; k <= DOWN; k++) {
        rest.add(bones[k].position);
        knots.push({ p: new THREE.Vector3(), was: new THREE.Vector3(), rest: rest.clone(), long: k ? bones[k].position.length() : 0 });
      }
      this.strands.push({ bones, ways: [1, 2, 3].map((k) => bones[k].position.clone().normalize()), knots, out: new THREE.Vector3(rest.x, 0, rest.z).normalize(), beside: [] });
    }
    this.strands.forEach((s, i) => {
      const next = this.after(i);
      if (next) s.beside = s.knots.map((k, j) => k.rest.distanceTo(next.knots[j].rest));
    });
    const wide = legsOf(name, body);
    for (const [i, [f, t]] of LEGS.entries()) {
      const [o, to] = [body.getObjectByName(f), body.getObjectByName(t)];
      if (o && to) this.legs.push({ from: o, to, r: wide[i], a: new THREE.Vector3(), way: new THREE.Vector3(), long: 1 });
    }
  }
  private after(i: number): Strand | undefined {
    return this.strands[i + 1] ?? (this.shut ? this.strands[0] : undefined);
  }
  /** One place on the cloth, kept outside his legs: how far it's to go, written into `d`. */
  private clear(p: THREE.Vector3, out: THREE.Vector3, k: number): boolean {
    let hit = false;
    d.set(0, 0, 0);
    for (const l of this.legs) {
      a.copy(p).sub(l.a);
      const t = a.dot(l.way) / l.long;
      if (t < -0.15 || t > 1.1) continue;
      const u = Math.min(1, Math.max(0, t));
      const r = (l.r[0] + (l.r[1] - l.r[0]) * u) * k;
      a.addScaledVector(l.way, -u * l.long);
      // (Out the way this part of it faces, square to the leg; and over the top of a thigh that's up.)
      n.copy(out);
      n.y += 0.35;
      n.addScaledVector(l.way, -n.dot(l.way)).normalize();
      side.crossVectors(l.way, n);
      const wide = a.dot(side);
      if (Math.abs(wide) >= r) continue;
      const short = Math.sqrt(r * r - wide * wide) - a.dot(n);
      if (short <= 0 || short > r * 3.2) continue;
      d.addScaledVector(n, short);
      hit = true;
    }
    return hit;
  }
  update(dt: number) {
    const { hips } = this;
    hips.updateWorldMatrix(true, false);
    hips.matrixWorld.decompose(at, turn, size);
    const k = size.x;
    for (const l of this.legs) {
      l.from.updateWorldMatrix(true, false);
      l.to.updateWorldMatrix(true, false);
      l.a.setFromMatrixPosition(l.from.matrixWorld);
      l.way.setFromMatrixPosition(l.to.matrixWorld).sub(l.a);
      l.long = Math.max(1e-4, l.way.length());
      l.way.multiplyScalar(1 / l.long);
    }
    // (Put somewhere else altogether: it comes with him.)
    if (!this.fresh && at.distanceTo(this.last) > 1.2) {
      c.copy(at).sub(this.last);
      for (const s of this.strands) for (const o of s.knots) {
        o.p.add(c);
        o.was.add(c);
      }
    }
    this.last.copy(at);
    const floor = this.body.getWorldPosition(c).y + 0.03;
    if (this.fresh) {
      for (const s of this.strands) for (const o of s.knots) o.was.copy(o.p.copy(o.rest).applyMatrix4(hips.matrixWorld));
      this.fresh = false;
    }
    this.left = Math.min(this.left + dt, STEP * MOST);
    while (this.left >= STEP) {
      this.left -= STEP;
      const slow = Math.exp(-DRAG * STEP);
      for (const s of this.strands) {
        for (let j = 1; j <= DOWN; j++) {
          const o = s.knots[j];
          b.copy(o.p).sub(o.was).multiplyScalar(slow);
          const fast = b.length() / STEP;
          if (fast > 14) b.multiplyScalar(14 / fast);
          o.was.copy(o.p);
          o.p.add(b);
          o.p.y -= WEIGHT * STEP * STEP;
          // (As it was cut, and hanging as that would from him as he stands now.)
          c.copy(o.rest).applyMatrix4(hips.matrixWorld);
          o.p.addScaledVector(c.sub(o.p), 1 - Math.exp(-CUT[j - 1] * STEP));
        }
      }
      for (let r = 0; r < TURNS; r++) this.settle(k, floor);
    }
    // And the model's bones along it.
    for (const s of this.strands) {
      s.knots[0].p.copy(s.knots[0].rest).applyMatrix4(hips.matrixWorld);
      on.copy(turn);
      from.copy(s.knots[0].p);
      for (let j = 0; j < DOWN; j++) {
        a.copy(s.ways[j]).applyQuaternion(on);
        b.copy(s.knots[j + 1].p).sub(from);
        if (b.lengthSq() < 1e-8) b.copy(a);
        b.normalize();
        q.setFromUnitVectors(a, b);
        turnBy.copy(on).invert();
        on.premultiply(q);
        s.bones[j].quaternion.copy(turnBy.multiply(on));
        from.addScaledVector(b, s.knots[j + 1].long * k);
      }
    }
  }
  private settle(k: number, floor: number) {
    for (const s of this.strands) s.knots[0].p.copy(s.knots[0].rest).applyMatrix4(this.hips.matrixWorld);
    this.strands.forEach((s, i) => {
      const next = this.after(i);
      if (!next) return;
      for (let j = 1; j <= DOWN; j++) {
        const [x, y] = [s.knots[j].p, next.knots[j].p];
        c.copy(y).sub(x);
        const [far, want] = [Math.max(1e-5, c.length()), s.beside[j] * k];
        // (It folds, and hardly stretches.)
        const off = far > want * 1.12 ? far - want * 1.12 : far < want * 0.55 ? far - want * 0.55 : 0;
        if (off) {
          c.multiplyScalar((off / far) * 0.5);
          x.add(c);
          y.sub(c);
        }
      }
    });
    this.strands.forEach((s, i) => {
      const out = o1.copy(s.out).applyQuaternion(turn);
      const next = this.after(i);
      for (let j = 1; j <= DOWN; j++) {
        const o = s.knots[j];
        if (this.clear(o.p, out, this.heft)) o.p.addScaledVector(d, 0.7);
        // Between this knot and the one over it, and between it and the next string's: a knee's narrower than the gap.
        c.copy(o.p).add(s.knots[j - 1].p).multiplyScalar(0.5);
        if (this.clear(c, out, this.heft)) {
          o.p.addScaledVector(d, 0.6);
          if (j > 1) s.knots[j - 1].p.addScaledVector(d, 0.6);
        }
        if (next) {
          o2.copy(next.out).applyQuaternion(turn).add(out).normalize();
          for (const up of [0, 0.5]) {
            c.copy(o.p).add(next.knots[j].p).multiplyScalar(0.5);
            if (up) c.lerp(b.copy(s.knots[j - 1].p).add(next.knots[j - 1].p).multiplyScalar(0.5), up);
            if (this.clear(c, o2, this.heft)) {
              o.p.addScaledVector(d, 0.6);
              next.knots[j].p.addScaledVector(d, 0.6);
            }
          }
        }
        if (o.p.y < floor) o.p.y = floor;
      }
      // (No longer than it is.)
      for (let j = 1; j <= DOWN; j++) {
        const [x, o] = [s.knots[j - 1].p, s.knots[j]];
        c.copy(o.p).sub(x);
        const far = Math.max(1e-5, c.length());
        o.p.copy(x).addScaledVector(c, (o.long * k) / far);
      }
    });
  }
  private heft = 1;
}
const turnBy = new THREE.Quaternion();
const o1 = new THREE.Vector3();
const o2 = new THREE.Vector3();

// ---------------------------------------------------------------------------------------------------------------------
// A cape. It was made with its top half fast to his back and its bottom half to his coat, and so it was a board with a hinge in it.
// Here it has strings of its own, from his shoulders all the way down, and nothing holds it but those and what's behind it.

const WIDE = 5;
const LONG = 6;
/** How soon it's hanging as it was cut again, at the top and at the hem: hardly at all. */
const HANGS = [9, 3.2, 1.5, 0.9, 0.6, 0.45];
/** What it lies against: his back, and his legs with a coat over them. From one bone to the next, how thick, and how far back of them. */
const BACKS: [string, string, number, number][] = [
  ['chest', 'hips', 0.2, 0.2],
  ['upperlegl', 'lowerlegl', 0.2, 0.18],
  ['upperlegr', 'lowerlegr', 0.2, 0.18],
  ['lowerlegl', 'footl', 0.17, 0.13],
  ['lowerlegr', 'footr', 0.17, 0.13],
];
/** As far as it turns from one length to the next (radians). */
const BENDS = 0.6;
/** How near level each length of it is ever lifted, from the collar down (the up of the way it lies). */
const HIGH = [-0.45, -0.28, -0.14, -0.04, 0.04, 0.1];
/** How far forward of him it's ever swung, and how far out to a side: he can whip right round under it, but it's on his back. */
const ROUND = 0.1;
const OUT = 0.5;
interface Cut {
  /** Each string's places, as it was made (the model's own measure). */
  at: THREE.Vector3[][];
  index: THREE.BufferAttribute;
  weight: THREE.BufferAttribute;
}
const capes = new Map<string, Cut | null>();
/** Where the strings of it run, and which of them each part of it goes with. */
function cutOf(key: string, m: THREE.SkinnedMesh): Cut | null {
  const had = capes.get(key);
  if (had !== undefined) return had;
  const P = m.geometry.attributes.position;
  const [J, W] = [m.geometry.attributes.skinIndex, m.geometry.attributes.skinWeight];
  const names = m.skeleton.bones.map((x) => x.name);
  const stood = (n: string) => new THREE.Vector3().setFromMatrixPosition(m.skeleton.boneInverses[names.indexOf(n)].clone().invert());
  const [hips, chest] = [stood('hips'), stood('chest')];
  const neck = names.includes('neck') ? stood('neck') : chest.clone().setY(chest.y + 0.3);
  const at = Array.from({ length: P.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix));
  // (What's behind him, and isn't on an arm.)
  const arms = names.map((n) => /arm|roll|hand|wrist|clav/.test(n));
  const ours = at.map((v, i) => {
    let held = 0;
    for (let w = 0; w < 4; w++) if (arms[J.getComponent(i, w)]) held += W.getComponent(i, w);
    return v.z < chest.z - 0.02 && held < 0.3;
  });
  const behind = at.filter((_, i) => ours[i]);
  const low = behind.reduce((y, v) => Math.min(y, v.y), Infinity);
  // (One that's no longer than his back's a collar, and goes where his shoulders go.)
  if (!(low < hips.y - 0.12)) {
    capes.set(key, null);
    return null;
  }
  const top = chest.y + (neck.y - chest.y) * 0.55;
  const tall = top - low;
  const band = (y: number) => {
    const near = behind.filter((v) => Math.abs(v.y - y) < tall * 0.09);
    const wide = near.reduce((x, v) => Math.max(x, Math.abs(v.x)), 0.05);
    return { near, wide };
  };
  const rows = Array.from({ length: LONG + 1 }, (_, j) => band(top - (tall * j) / LONG));
  for (let j = 1; j <= LONG; j++) if (rows[j].near.length < 3) rows[j] = rows[j - 1];
  const across = (y: number) => {
    const t = Math.min(LONG, Math.max(0, ((top - y) / tall) * LONG));
    const j = Math.min(LONG - 1, Math.floor(t));
    return rows[j].wide + (rows[j + 1].wide - rows[j].wide) * (t - j);
  };
  const strings = Array.from({ length: WIDE }, (_, s) =>
    rows.map(({ near, wide }, j) => {
      const x = ((s / (WIDE - 1)) * 2 - 1) * wide * 0.92;
      const [sum, z] = near.reduce(([n0, z0], v) => {
        const k = Math.exp(-(((v.x - x) / (wide * 0.3)) ** 2));
        return [n0 + k, z0 + v.z * k];
      }, [1e-6, 0]);
      return new THREE.Vector3(x, top - (tall * j) / LONG, z / sum);
    }),
  );
  const index = new THREE.BufferAttribute(new Uint16Array(P.count * 4), 4);
  const weight = new THREE.BufferAttribute(new Float32Array(P.count * 4), 4);
  const first = names.length;
  at.forEach((v, i) => {
    if (!ours[i] || v.y > top) {
      for (let w = 0; w < 4; w++) {
        index.setComponent(i, w, J.getComponent(i, w));
        weight.setComponent(i, w, W.getComponent(i, w));
      }
      return;
    }
    const s = Math.min(WIDE - 1, Math.max(0, ((v.x / across(v.y) + 1) / 2) * (WIDE - 1)));
    const t = Math.min(LONG - 1, Math.max(0, ((top - v.y) / tall) * LONG - 0.5));
    const [s0, t0] = [Math.min(WIDE - 2, Math.floor(s)), Math.min(LONG - 2, Math.floor(t))];
    const [fs, ft] = [s - s0, t - t0];
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([x, y], w) => {
      index.setComponent(i, w, first + (s0 + x) * LONG + t0 + y);
      weight.setComponent(i, w, (x ? fs : 1 - fs) * (y ? ft : 1 - ft));
    });
  });
  const cut = { at: strings, index, weight };
  capes.set(key, cut);
  return cut;
}

export class Cape {
  private strings: { bones: THREE.Bone[]; ways: THREE.Vector3[]; knots: Knot[] }[] = [];
  private beside: number[][] = [];
  private backs: { from: THREE.Object3D; to: THREE.Object3D; r: [number, number]; a: THREE.Vector3; way: THREE.Vector3; long: number }[] = [];
  private left = 0;
  private fresh = true;
  private time = 0;
  private last = new THREE.Vector3();
  /** Hung on his back, if there's enough of it to hang. */
  static of(name: string, body: THREE.Object3D): Cape | null {
    let cape: Cape | null = null;
    body.traverse((o) => {
      const m = o as THREE.SkinnedMesh;
      if (cape || !m.isSkinnedMesh || !/_Shawl$/.test(m.name) || !m.visible) return;
      const chest = body.getObjectByName('chest');
      const cut = chest && cutOf(name, m);
      if (chest && cut) cape = new Cape(body, m, chest, cut);
    });
    return cape;
  }
  constructor(
    private body: THREE.Object3D,
    mesh: THREE.SkinnedMesh,
    private chest: THREE.Object3D,
    cut: Cut,
  ) {
    const { skeleton } = mesh;
    const inChest = skeleton.boneInverses[skeleton.bones.indexOf(chest as THREE.Bone)];
    const [bones, inverses] = [[...skeleton.bones], [...skeleton.boneInverses]];
    for (const line of cut.at) {
      const own = line.map((v) => v.clone().applyMatrix4(inChest));
      const made: THREE.Bone[] = [];
      for (let j = 0; j < LONG; j++) {
        const o = new THREE.Bone();
        o.position.copy(own[j]);
        if (j) o.position.sub(own[j - 1]);
        (made[j - 1] ?? chest).add(o);
        made.push(o);
        bones.push(o);
        inverses.push(new THREE.Matrix4().makeTranslation(-own[j].x, -own[j].y, -own[j].z).multiply(inChest));
      }
      this.strings.push({
        bones: made,
        ways: own.slice(1).map((v, j) => v.clone().sub(own[j]).normalize()),
        knots: own.map((v, j) => ({ p: new THREE.Vector3(), was: new THREE.Vector3(), rest: v, long: j ? v.distanceTo(own[j - 1]) : 0 })),
      });
    }
    for (let s = 0; s + 1 < WIDE; s++) this.beside.push(this.strings[s].knots.map((x, j) => x.rest.distanceTo(this.strings[s + 1].knots[j].rest)));
    const was = mesh.geometry;
    const g = new THREE.BufferGeometry();
    g.setIndex(was.index);
    for (const [n, v] of Object.entries(was.attributes)) g.setAttribute(n, v);
    g.setAttribute('skinIndex', cut.index);
    g.setAttribute('skinWeight', cut.weight);
    for (const x of was.groups) g.addGroup(x.start, x.count, x.materialIndex);
    g.boundingBox = was.boundingBox;
    g.boundingSphere = was.boundingSphere;
    mesh.geometry = g;
    mesh.bind(new THREE.Skeleton(bones, inverses), mesh.bindMatrix);
    for (const [f, t, r0, r1] of BACKS) {
      const [o, to] = [body.getObjectByName(f), body.getObjectByName(t)];
      if (o && to) this.backs.push({ from: o, to, r: [r0, r1], a: new THREE.Vector3(), way: new THREE.Vector3(), long: 1 });
    }
  }
  update(dt: number) {
    const { chest } = this;
    chest.updateWorldMatrix(true, false);
    chest.matrixWorld.decompose(at, turn, size);
    const k = size.x;
    this.time += dt;
    for (const l of this.backs) {
      l.from.updateWorldMatrix(true, false);
      l.to.updateWorldMatrix(true, false);
      l.a.setFromMatrixPosition(l.from.matrixWorld);
      l.way.setFromMatrixPosition(l.to.matrixWorld).sub(l.a);
      l.long = Math.max(1e-4, l.way.length());
      l.way.multiplyScalar(1 / l.long);
    }
    if (!this.fresh && at.distanceTo(this.last) > 1.2) {
      c.copy(at).sub(this.last);
      for (const s of this.strings) for (const o of s.knots) {
        o.p.add(c);
        o.was.add(c);
      }
    }
    const floor = this.body.getWorldPosition(c).y + 0.04;
    if (this.fresh) {
      for (const s of this.strings) for (const o of s.knots) o.was.copy(o.p.copy(o.rest).applyMatrix4(chest.matrixWorld));
      this.fresh = false;
      this.last.copy(at);
    }
    // (How fast he's going, for how much the air makes of it.)
    const going = dt > 0 ? Math.min(12, c.copy(at).sub(this.last).length() / dt) : 0;
    this.gust += (going - this.gust) * Math.min(1, dt * 6);
    this.last.copy(at);
    // Straight back from him, level.
    // (And as he bends over, that's more and more the way his waist is from his shoulders.)
    o1.set(0, 0, -1).applyQuaternion(turn);
    o1.addScaledVector(o2.set(0, -1, 0).applyQuaternion(turn), Math.max(0, o1.y) * 1.5).setY(0);
    if (o1.lengthSq() < 0.05) o1.set(0, 1, 0).applyQuaternion(turn).setY(0).multiplyScalar(-1);
    o1.normalize();
    this.left = Math.min(this.left + dt, STEP * MOST);
    while (this.left >= STEP) {
      this.left -= STEP;
      const slow = Math.exp(-1.7 * STEP);
      this.strings.forEach((s, i) => {
        for (let j = 1; j <= LONG; j++) {
          const o = s.knots[j];
          b.copy(o.p).sub(o.was).multiplyScalar(slow);
          const fast = b.length() / STEP;
          if (fast > 11) b.multiplyScalar(11 / fast);
          o.was.copy(o.p);
          o.p.add(b);
          // (It's let down through the air, and not dropped; and what goes by him runs down it in waves.)
          const wave = Math.sin(this.time * 9 - j * 1.05 + i * 0.7) + 0.5 * Math.sin(this.time * 5.3 - j * 0.6 - i * 1.3);
          o.p.y -= 15 * STEP * STEP;
          o.p.addScaledVector(o1, (wave * (0.25 + this.gust * 0.55) * (j / LONG)) * STEP * STEP);
          c.copy(o.rest).applyMatrix4(chest.matrixWorld);
          o.p.addScaledVector(c.sub(o.p), 1 - Math.exp(-HANGS[j - 1] * STEP));
        }
      });
      for (let r = 0; r < TURNS; r++) this.settle(k, floor);
    }
    for (const s of this.strings) {
      s.knots[0].p.copy(s.knots[0].rest).applyMatrix4(chest.matrixWorld);
      on.copy(turn);
      from.copy(s.knots[0].p);
      for (let j = 0; j < LONG; j++) {
        a.copy(s.ways[j]).applyQuaternion(on);
        b.copy(s.knots[j + 1].p).sub(from);
        if (b.lengthSq() < 1e-8) b.copy(a);
        b.normalize();
        q.setFromUnitVectors(a, b);
        turnBy.copy(on).invert();
        on.premultiply(q);
        s.bones[j].quaternion.copy(turnBy.multiply(on));
        from.addScaledVector(b, s.knots[j + 1].long * k);
      }
    }
  }
  private gust = 0;
  private settle(k: number, floor: number) {
    for (const s of this.strings) s.knots[0].p.copy(s.knots[0].rest).applyMatrix4(this.chest.matrixWorld);
    for (let i = 0; i + 1 < WIDE; i++)
      for (let j = 1; j <= LONG; j++) {
        const [x, y] = [this.strings[i].knots[j].p, this.strings[i + 1].knots[j].p];
        c.copy(y).sub(x);
        const [far, want] = [Math.max(1e-5, c.length()), this.beside[i][j] * k];
        const off = far > want * 1.08 ? far - want * 1.08 : far < want * 0.72 ? far - want * 0.72 : 0;
        if (off) {
          c.multiplyScalar((off / far) * 0.5);
          x.add(c);
          y.sub(c);
        }
      }
    for (const s of this.strings) {
      for (let j = 1; j <= LONG; j++) {
        const o = s.knots[j];
        // (Cloth doesn't crease at every seam: each place is a bit nearer the middle of those either side of it.)
        // (And the sharper it's folded, the harder it is to fold it.)
        if (j < LONG) {
          const [x, y] = [s.knots[j - 1].p, s.knots[j + 1].p];
          const fold = 0.5 - (0.5 * b.copy(o.p).sub(x).dot(side.copy(y).sub(o.p))) / Math.max(1e-6, b.length() * side.length());
          o.p.addScaledVector(c.copy(x).add(y).multiplyScalar(0.5).sub(o.p), 0.14 + 0.5 * fold);
        }
        for (const l of this.backs) {
          a.copy(o.p).sub(l.a);
          const t = a.dot(l.way) / l.long;
          if (t < -0.2 || t > 1.05) continue;
          const u = Math.min(1, Math.max(0, t));
          const r = (l.r[0] + (l.r[1] - l.r[0]) * u) * k;
          a.addScaledVector(l.way, -u * l.long);
          n.copy(o1).addScaledVector(l.way, -o1.dot(l.way)).normalize();
          side.crossVectors(l.way, n);
          const wide = a.dot(side);
          if (Math.abs(wide) >= r) continue;
          const short = Math.sqrt(r * r - wide * wide) - a.dot(n);
          if (short > 0 && short < r * 2.2) o.p.addScaledVector(n, Math.min(short * 0.7, r * 0.3));
        }
        if (o.p.y < floor) o.p.y = floor;
      }
      // (As long as it is; and bent no further at any one place than cloth that heavy bends.)
      b.copy(s.ways[0]).applyQuaternion(turn);
      const hung = b.y + 0.15;
      for (let j = 1; j <= LONG; j++) {
        const [x, o] = [s.knots[j - 1].p, s.knots[j]];
        c.copy(o.p).sub(x).normalize();
        const bend = b.angleTo(c);
        const most = j === 1 ? 1 : BENDS;
        if (bend > most) {
          // (Straight back on itself, it goes round the way he's turned from.)
          if (bend > 3) c.addScaledVector(o1, 0.1).normalize();
          c.addScaledVector(b, -b.dot(c)).normalize().multiplyScalar(Math.sin(most)).addScaledVector(b, Math.cos(most));
        }
        // (And it's only ever so much air that gets under it: it doesn't go up over his head, unless he's gone over himself.)
        const high = Math.max(HIGH[j - 1], hung);
        if (c.y > high && c.y < 0.999) {
          const flat = Math.sqrt((1 - high * high) / (1 - c.y * c.y));
          c.set(c.x * flat, high, c.z * flat);
        }
        // (Nor does it come round in front of him, or stand out to one side, however fast he's turned: it drops there instead.)
        if (hung < 0.3) {
          side.set(o1.z, 0, -o1.x);
          const [front, by] = [-c.dot(o1) - ROUND, c.dot(side)];
          const over = Math.abs(by) - OUT;
          if (front > 0) c.addScaledVector(o1, front);
          if (over > 0) c.addScaledVector(side, -Math.sign(by) * over);
          if (front > 0 || over > 0) {
            c.y -= 0.6 * (Math.max(0, front) + Math.max(0, over));
            c.normalize();
          }
        }
        o.p.copy(x).addScaledVector(c, o.long * k);
        b.copy(c);
      }
    }
  }
}

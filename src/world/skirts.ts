/* What hangs below the belt: the skirts of a robe, a coat's tails, a knight's tabard, the bottom of a jerkin. The models came with
   it tied to the hips (or half to the spine, so that it swung with the shoulders), which did for legs as short as theirs were. On
   legs with a stride to them a knee came straight out through the front of it.

   So whatever hangs there is tied anew, by where it is round him. Each leg pushes what's in front of it when it goes forward and
   what's behind it when it goes back, and draws what's over the other after it by about half as far: cloth's pushed by a leg, and
   never pulled by one, and it's all the one piece. Nothing in a skeleton does that, so it's given bones that do: one at each corner,
   set by the legs each time they've moved; and four more at the knees, for whoever's wearing something that long. */
import * as THREE from 'three';
import { flat } from './quick';

/** Front and back of the left leg, front and back of the right. */
const CORNERS = ['fl', 'bl', 'fr', 'br'];
const HIGH = CORNERS.map((c) => `skirt${c}`);
const LOW = CORNERS.map((c) => `hem${c}`);
/** How far what's over one leg's drawn after the other. */
const DRAWN = 0.45;
/** What of a figure isn't cloth, whatever's hung there: limbs, heads, and what's on the back. */
const NOT_CLOTH = /Leg_?(Left|Right|L|R)$|Arm_?(Left|Right|L|R)$|Head|Hat|Helmet|Hood|Hair|Eyes|Jaw|Teeth|Cape|Cloak|Tail|Backpack|Quiver|Wing/i;
/** Below this much of a leg down from the hip, it's long enough to want the bones at the knee. */
const LONG = 0.52;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Corners that hang together (a pouch, a buckle, a book on a strap), told by the places they share: for each corner, which. */
export function pieces(pos: ArrayLike<number>, from: number, to: number): Int32Array {
  const of = new Int32Array(to - from).map((_, i) => i);
  const root = (i: number) => {
    while (of[i] !== i) i = of[i] = of[of[i]];
    return i;
  };
  // (Each place as the one number: seventeen bits to each way, which is sixteen yards from the middle.)
  const at = new Map<number, number>();
  for (let i = from; i < to; i++) {
    const key = Math.round(pos[i * 3] * 4096) + 0x10000 + (Math.round(pos[i * 3 + 1] * 4096) + 0x10000) * 0x20000 + (Math.round(pos[i * 3 + 2] * 4096) + 0x10000) * 0x400000000;
    const same = at.get(key);
    if (same === undefined) at.set(key, i - from);
    else of[root(i - from)] = root(same);
    const first = i - from - ((i - from) % 3);
    of[root(i - from)] = root(first);
  }
  return of.map((_, i) => root(i));
}

/** A cape drawn in one with whoever's wearing it (the hero's is cloth: see cloak.ts) is made standing out behind him, and that's as stiff as
    the rest of him: whoever fell on his face had it up over his legs like a shelf. So it's hinged where it leaves his hips. */
const CAPE = 'capelow';
/** ...and laid so much further than flat, for it to come down on his legs and not at the height of his belt (radians). */
const LAID = 0.42;
export function hangCapes(scene: THREE.Object3D) {
  scene.updateMatrixWorld(true);
  const [hips, knee] = ['hips', 'lowerlegl'].map((n) => scene.getObjectByName(n));
  if (!hips || !knee) return;
  const v = new THREE.Vector3();
  const high = v.setFromMatrixPosition(hips.matrixWorld).y;
  const thigh = Math.max(1e-3, high - v.setFromMatrixPosition(knee.matrixWorld).y);
  scene.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh;
    const parts = mesh.isSkinnedMesh && (mesh.geometry.userData.parts as { name: string; count: number }[] | undefined);
    if (!parts || !parts.some((p) => /_(Cape|Cloak)$/.test(p.name)) || scene.getObjectByName(CAPE)) return;
    const { skeleton: sk, geometry: g } = mesh;
    const { position: pos, skinIndex: si, skinWeight: sw } = g.attributes;
    const rest = new THREE.Matrix4().multiplyMatrices(hips.matrixWorld, sk.boneInverses[sk.bones.indexOf(hips as THREE.Bone)]);
    const all: [k: number, y: number, z: number][] = [];
    let i = 0;
    for (const p of parts) {
      if (/_(Cape|Cloak)$/.test(p.name))
        for (let k = i; k < i + p.count; k++) {
          v.fromBufferAttribute(pos, k).applyMatrix4(mesh.bindMatrix).applyMatrix4(rest);
          all.push([k, v.y, v.z]);
        }
      i += p.count;
    }
    const low = Math.min(...all.map((p) => p[1]));
    // (A short one's all above it.)
    if (high - low < 0.5 * thigh) return;
    const mean = (of: typeof all) => of.reduce((t, p) => t + p[2], 0) / Math.max(1, of.length);
    const from = mean(all.filter((p) => Math.abs(p[1] - high) < 0.15 * thigh));
    const out = from - mean(all.filter((p) => p[1] < low + 0.15 * thigh));
    const b = new THREE.Bone();
    b.name = CAPE;
    b.position.set(0, high, from).applyMatrix4(new THREE.Matrix4().copy(hips.matrixWorld).invert());
    b.userData.flares = Math.atan2(out, high - low) + LAID;
    hips.add(b);
    b.updateMatrixWorld(true);
    const no = sk.bones.push(b) - 1;
    sk.boneInverses.push(new THREE.Matrix4().copy(b.matrixWorld).invert().multiply(rest));
    sk.init();
    for (const [k, y] of all) {
      const by = smooth(-0.15, 0.45, (high - y) / thigh);
      if (by <= 0) continue;
      const was = [0, 1, 2, 3].map((c) => [si.getComponent(k, c), sw.getComponent(k, c)]).sort((p, q) => q[1] - p[1]);
      const kept = was[0][1] + was[1][1] + was[2][1] || 1;
      si.setXYZW(k, was[0][0], was[1][0], was[2][0], no);
      sw.setXYZW(k, (was[0][1] / kept) * (1 - by), (was[1][1] / kept) * (1 - by), (was[2][1] / kept) * (1 - by), by);
    }
  });
}
/** Laid down on him, as far as he's lying on his face (null: he's none, or it's cloth). Told once everything else about him's been worked out. */
export function capeOf(body: THREE.Object3D): (() => void) | null {
  const [cape, hips] = [CAPE, 'hips'].map((n) => body.getObjectByName(n));
  if (!cape || !hips) return null;
  const flares = cape.userData.flares as number;
  return () => {
    // (How far his back's the side of him that's up.)
    hips.updateWorldMatrix(true, false);
    const up = -hips.matrixWorld.elements[9] / (Math.hypot(hips.matrixWorld.elements[8], hips.matrixWorld.elements[9], hips.matrixWorld.elements[10]) || 1);
    cape.rotation.x = up > 0.3 ? -flares * smooth(0.3, 0.85, up) : 0;
  };
}
/** Everything that hangs below the belt of a figure (as `rebuild` has left it) tied to the bones that should carry it. */
export function hangSkirts(scene: THREE.Object3D) {
  scene.updateMatrixWorld(true);
  const bone = (n: string) => scene.getObjectByName(n) as THREE.Bone | undefined;
  const [hips, ul, ur, ll, lr, fl] = ['hips', 'upperlegl', 'upperlegr', 'lowerlegl', 'lowerlegr', 'footl'].map(bone);
  if (!hips || !ul || !ur || !ll || !lr || !fl) return;
  const place = (o: THREE.Object3D) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
  const [L, R, K, A] = [place(ul), place(ur), place(ll), place(fl)];
  const mid = L.clone().add(R).multiplyScalar(0.5);
  const leg = L.y - A.y;
  const half = Math.abs(L.x - R.x) / 2;
  const knee = (L.y - K.y) / leg;
  // (A big one's as deep through the hips as a leg's half long: it takes more cloth to go round that.)
  const thick = Math.max(1, half / leg / 0.16);
  const skins: THREE.SkinnedMesh[] = [];
  scene.traverse((o) => {
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) skins.push(o as THREE.SkinnedMesh);
  });
  interface Job {
    mesh: THREE.SkinnedMesh;
    at: Float32Array;
    runs: [from: number, to: number][];
  }
  const jobs: Job[] = [];
  // How thick through his thighs are, from the bone out.
  const thighs: number[] = [];
  let longest = 0;
  // (How far it goes ahead of him, and behind.)
  const through = [0, 0];
  const v = new THREE.Vector3();
  for (const mesh of skins) {
    const g = mesh.geometry;
    const parts = (g.userData.parts as { name: string; count: number }[] | undefined) ?? [{ name: mesh.name, count: g.attributes.position.count }];
    const runs: Job['runs'] = [];
    let i = 0;
    for (const p of parts) {
      if (!NOT_CLOTH.test(p.name)) runs.push([i, i + p.count]);
      else if (/Leg/i.test(p.name) && !g.index)
        for (let k = i; k < i + p.count; k++) {
          v.fromBufferAttribute(g.attributes.position, k).applyMatrix4(mesh.bindMatrix);
          const down = (L.y - v.y) / leg;
          if (down > 0.12 && down < 0.4) thighs.push(Math.abs(v.z - L.z - (K.z - L.z) * (down / knee)));
        }
      i += p.count;
    }
    if (!runs.length || g.index) continue;
    // (Where each corner is, stood at rest: every bone carries it to the same place then, near enough.)
    const at = new Float32Array(g.attributes.position.count * 3);
    const { skeleton } = mesh;
    const rest = new THREE.Matrix4().multiplyMatrices(hips.matrixWorld, skeleton.boneInverses[skeleton.bones.indexOf(hips)]).multiply(mesh.bindMatrix);
    for (const [a, b] of runs)
      for (let k = a; k < b; k++) {
        v.fromBufferAttribute(g.attributes.position, k).applyMatrix4(rest).toArray(at, k * 3);
        longest = Math.max(longest, (L.y - v.y) / leg);
        if (v.y < L.y) {
          const back = v.z < mid.z ? 1 : 0;
          through[back] = Math.max(through[back], Math.abs(v.z - mid.z));
        }
      }
    jobs.push({ mesh, at, runs });
  }
  thighs.sort((a, b) => a - b);
  const thigh = thighs[Math.floor(thighs.length * 0.9)] ?? 0.17 * leg;
  // How deep it is through, from the middle of it to the front and to the back.
  const deep = through.map((d) => Math.max(0.6 * half, 0.9 * d));
  // (One that's all of a piece from head to foot isn't wearing a skirt: his legs are in it.)
  if (longest < 0.03 || longest > 1.05) return;
  const made: Record<string, THREE.Bone> = {};
  const toHips = new THREE.Matrix4().copy(hips.matrixWorld).invert();
  // (Behind, it's hung from where it hangs, and not from the middle of him. In front a thigh comes up level: it goes round with that.)
  const hinge = Math.max(0, Math.min(0.75 * through[1], 1.3 * (through[1] - 1.2 * thigh)));
  const add = (name: string, parent: THREE.Object3D, y: number, of: THREE.Object3D) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.copy(v.set(mid.x, y, mid.z - (name.includes('b', 3) ? hinge : 0))).applyMatrix4(of === hips ? toHips : new THREE.Matrix4().copy(of.matrixWorld).invert());
    parent.add(b);
    b.updateMatrixWorld(true);
    made[name] = b;
  };
  for (const n of HIGH) add(n, hips, mid.y, hips);
  if (longest > LONG) LOW.forEach((n, i) => add(n, made[HIGH[i]], K.y, made[HIGH[i]]));
  const fresh = Object.values(made);
  const done = new Set<THREE.Skeleton>();
  for (const mesh of skins) {
    const sk = mesh.skeleton;
    if (done.has(sk)) continue;
    done.add(sk);
    const i = sk.bones.indexOf(hips);
    const rest = new THREE.Matrix4().multiplyMatrices(hips.matrixWorld, sk.boneInverses[i]);
    for (const b of fresh) {
      sk.bones.push(b);
      sk.boneInverses.push(new THREE.Matrix4().copy(b.matrixWorld).invert().multiply(rest));
    }
    // (As many as it has bones: it's worked out when it's made.)
    sk.init();
  }

  for (const { mesh, at, runs } of jobs) {
    const g = mesh.geometry;
    const sk = mesh.skeleton;
    const no = (o: THREE.Object3D) => sk.bones.indexOf(o as THREE.Bone);
    const iHips = no(hips);
    const legs = new Set(sk.bones.flatMap((b, i) => (/^(upperleg|lowerleg|foot|toes)/.test(b.name) ? [i] : [])));
    const high = HIGH.map((n) => no(made[n]));
    const low = LOW.map((n) => (made[n] ? no(made[n]) : -1));
    const [was, share] = [g.attributes.skinIndex, g.attributes.skinWeight];
    const [si, sw] = [new Uint16Array(flat(was, 4)), flat(share, 4)];
    // (What has hold of the one being gone over, and how much of it each has.)
    const [whose, much] = [new Uint16Array(16), new Float64Array(16)];
    let ties = 0;
    const give = (b: number, w: number) => {
      if (!(w > 0)) return;
      let t = 0;
      while (t < ties && whose[t] !== b) t++;
      if (t === ties) {
        whose[ties] = b;
        much[ties++] = 0;
      }
      much[t] += w;
    };
    for (const [from, to] of runs) {
      const of = pieces(at, from, to);
      // How big each piece is, and where the middle of it is: a small one goes all together.
      const box = new Map<number, THREE.Box3>();
      for (let i = from; i < to; i++) {
        const p = of[i - from];
        let b = box.get(p);
        if (!b) box.set(p, (b = new THREE.Box3()));
        b.expandByPoint(v.fromArray(at, i * 3));
      }
      for (let i = from; i < to; i++) {
        const b = box.get(of[i - from])!;
        // (A strap, or a scarf, or the bottom of a pack: whatever it was near when it was made, nothing over the hips goes with a leg.)
        const over = smooth(-0.05, 0.08, (at[i * 3 + 1] - L.y) / leg);
        if (over > 0) unleg(si, sw, i, legs, iHips, over);
        if (b.min.y > L.y + leg * 0.1) continue;
        const small = b.max.x - b.min.x < half * 1.7 && b.max.y - b.min.y < leg * 0.4 && b.max.z - b.min.z < half * 1.7;
        if (small) b.getCenter(v);
        else v.fromArray(at, i * 3);
        const down = (L.y - v.y) / leg;
        if (down < -0.1 * thick) continue;
        // How far it's let go of the hips; and there, it isn't the spine's at all.
        const belt = smooth(-0.1 * thick, 0, down);
        ties = 0;
        for (let k = 0; k < 4; k++) {
          const w = sw[i * 4 + k];
          if (w) give(si[i * 4 + k], w * (1 - belt));
        }
        const c = carried(down, (v.x - mid.x) / half, (v.z - mid.z) / deep[v.z < mid.z ? 1 : 0], low[0] < 0 ? undefined : knee, thick);
        give(iHips, belt * c[0]);
        for (let k = 0; k < 4; k++) {
          give(high[k], c[1 + k]);
          give(low[k], c[5 + k]);
        }
        // (The four with the most.)
        let all = 0;
        for (let k = 0; k < 4; k++) {
          let most = -1;
          for (let t = 0; t < ties; t++) if (much[t] > 0 && (most < 0 || much[t] > much[most])) most = t;
          si[i * 4 + k] = most < 0 ? 0 : whose[most];
          sw[i * 4 + k] = most < 0 ? 0 : much[most];
          if (most < 0) continue;
          all += much[most];
          much[most] = 0;
        }
        for (let k = 0; k < 4; k++) sw[i * 4 + k] /= all || 1;
      }
    }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  }
}

/** What has hold of a bit of cloth `down` a leg from the hips, `across` to the left (of how far out his hip is) and `z` to the front (of how
    deep he is there): the hips, the four corners, and the four at the knees, if there are any (`knee`: how far down that is). */
export function carried(down: number, across: number, z: number, knee?: number, thick = 1): number[] {
  const loose = smooth(-0.05 * thick, 0.13 * thick, down);
  const left = smooth(-1, 1, across);
  // (Evenly, the most of the way: it's at the sides of him that it's drawn out, between the leg before and the one behind.)
  const ahead = 0.4 * smooth(-1, 1, z) + 0.6 * Math.min(1, Math.max(0, z * 0.6 + 0.5));
  const below = knee === undefined ? 0 : smooth(knee - 0.12, knee + 0.12, down);
  const out = [1 - loose, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let k = 0; k < 4; k++) {
    const w = loose * (k < 2 ? left : 1 - left) * (k % 2 ? 1 - ahead : ahead);
    out[1 + k] = w * (1 - below);
    out[5 + k] = w * below;
  }
  return out;
}
/** The bones that carry a skirt down to the floor on whoever's short one has only the four at the hips: a skeleton for that, of his own
    bones and four more at the knees. (Null: there's nothing at his hips to hang them from.) */
export function hemmed(of: THREE.Skeleton): { skeleton: THREE.Skeleton; hips: number; high: number[]; low: number[] } | null {
  const no = (n: string) => of.bones.findIndex((b) => b.name === n);
  const [hips, knee] = [no('hips'), no('lowerlegl')];
  const high = HIGH.map(no);
  if (hips < 0 || knee < 0 || high.some((i) => i < 0)) return null;
  const [bones, inverses] = [[...of.bones], [...of.boneInverses]];
  const y = new THREE.Vector3().setFromMatrixPosition(of.boneInverses[knee].clone().invert()).y;
  const low = LOW.map((n, i) => {
    const had = no(n);
    if (had >= 0) return had;
    const from = of.boneInverses[high[i]].clone().invert();
    const b = new THREE.Bone();
    b.name = n;
    b.position.setFromMatrixPosition(from).setY(y).applyMatrix4(of.boneInverses[high[i]]);
    of.bones[high[i]].add(b);
    inverses.push(from.multiply(new THREE.Matrix4().makeTranslation(b.position)).invert());
    return bones.push(b) - 1;
  });
  return { skeleton: new THREE.Skeleton(bones, inverses), hips, high, low };
}

/** As much of a corner as is a leg's (`k` of it) given to whatever else has hold of it; or to the hips, if nothing does. */
function unleg(si: Uint16Array, sw: Float32Array, i: number, legs: Set<number>, hips: number, k: number) {
  let [his, rest] = [0, 0];
  for (let c = i * 4; c < i * 4 + 4; c++) {
    if (legs.has(si[c])) his += sw[c];
    else rest += sw[c];
  }
  if (!his) return;
  const up = rest > 0.05 ? 1 + (his * k) / rest : 1;
  for (let c = i * 4; c < i * 4 + 4; c++) {
    if (!legs.has(si[c])) sw[c] *= up;
    else if (rest > 0.05) sw[c] *= 1 - k;
    else if (k > 0.5) si[c] = hips;
  }
}

const d = new THREE.Vector3();
/** How far forward a bone points (they run down along their own y), and how far to the left. */
const swung = (q: THREE.Quaternion, out: [number, number]) => {
  d.set(0, 1, 0).applyQuaternion(q);
  out[0] = Math.atan2(d.z, -d.y);
  out[1] = Math.asin(Math.max(-1, Math.min(1, d.x)));
};
const q = new THREE.Quaternion();
const turn = new THREE.Euler();
const [tl, tr, sl, sr] = [0, 0, 0, 0].map(() => [0, 0] as [number, number]);

/** A figure's skirts, set by where its legs have been put. (None, if it hasn't any.) */
export function skirtsOf(body: THREE.Object3D): (() => void) | null {
  const [ul, ur, ll, lr] = ['upperlegl', 'upperlegr', 'lowerlegl', 'lowerlegr'].map((n) => body.getObjectByName(n));
  const [high, low] = [HIGH, LOW].map((names) => names.map((n) => body.getObjectByName(n)));
  if (!high[0] || !ul || !ur || !ll || !lr) return null;
  return () => {
    swung(ul.quaternion, tl);
    swung(ur.quaternion, tr);
    if (low[0]) {
      swung(q.multiplyQuaternions(ul.quaternion, ll.quaternion), sl);
      swung(q.multiplyQuaternions(ur.quaternion, lr.quaternion), sr);
    }
    for (let k = 0; k < 4; k++) {
      const [own, other, shin, far] = k < 2 ? [tl, tr, sl, sr] : [tr, tl, sr, sl];
      // (Sat down, it's sat on: it isn't left sticking out behind.)
      const to = k % 2 ? (own[0] > 0 && other[0] > 0 ? 0.7 * Math.min(own[0], other[0]) : Math.min(own[0], DRAWN * Math.min(0, other[0]))) : Math.max(own[0], DRAWN * other[0], -0.1);
      high[k]!.quaternion.setFromEuler(turn.set(-to, 0, own[1]));
      // Below the knee it hangs, but for a shin that's in the way.
      const hang = k % 2 ? Math.max(-1.25, Math.min(shin[0], DRAWN * far[0], 0.05)) : Math.max(shin[0], DRAWN * far[0], -0.05);
      low[k]?.quaternion.setFromEuler(turn.set(to - hang, 0, 0));
    }
  };
}

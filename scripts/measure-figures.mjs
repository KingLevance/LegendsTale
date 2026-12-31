/* Goes through every body in the game doing everything it does (see figures.mjs), and measures what a careful eye would catch:
   knees bowed out or in, feet that slide or sink or hover, arms stuck out, joints that snap, legs through the front of a robe,
   hands inside a chest. Writes a table of the worst, and a matrix of every body by everything it does.

     node scripts/measure-figures.mjs                      all of them (some minutes)
     node scripts/measure-figures.mjs --body hero,form.witch --do run,stand
     node scripts/measure-figures.mjs --root ../other-checkout --json before.json
     node scripts/measure-figures.mjs --matrix coverage.md
     node scripts/measure-figures.mjs --json -             just the numbers, for whoever asked (see figures.test.ts)

   Run it after changing the figures' build (`PROPORTIONS`), a clip, or what anybody wears: whatever it breaks is at the top. */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { bodiesOf, constant, deedsOf, Driven, hunted, matrix, paceOf, toldAt } from './figures.mjs';

const arg = (n) => {
  const i = process.argv.indexOf(`--${n}`);
  return i < 0 ? undefined : process.argv[i + 1];
};
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(arg('root') ?? path.join(HERE, '..'));

// ---------------------------------------------------------------------------------------------------------------
// The game's own modules, as they are: put into plain JavaScript as they're asked for, with the phone's parts left out.
const ts = createRequire(path.join(HERE, '..', 'package.json'))('typescript');
const STUBS = {
  'expo-asset': 'export const Asset = { fromModule: (m) => ({ uri: m, hash: null, downloadAsync: async () => {} }) };',
  'expo-file-system': 'export class Directory {} export class File {} export const FileMode = {}, Paths = {};',
  'react-native': "export const Platform = { OS: 'web' };",
};
registerHooks({
  resolve(what, context, next) {
    if (STUBS[what]) return { url: `stub:${what}`, shortCircuit: true };
    if (/\.(glb|png|jpg|webp|mp3)$/.test(what)) return { url: `asset:${path.resolve(path.dirname(fileURLToPath(context.parentURL)), what)}`, shortCircuit: true };
    if (/^\.\.?\//.test(what) && context.parentURL?.endsWith('.ts')) return { url: pathToFileURL(path.resolve(path.dirname(fileURLToPath(context.parentURL)), `${what.replace(/\.ts$/, '')}.ts`)).href, shortCircuit: true };
    return next(what, context);
  },
  load(url, context, next) {
    if (url.startsWith('stub:')) return { format: 'module', source: STUBS[url.slice(5)], shortCircuit: true };
    if (url.startsWith('asset:')) return { format: 'module', source: `export default ${JSON.stringify(url.slice(6))};`, shortCircuit: true };
    if (!url.endsWith('.ts')) return next(url, context);
    const source = readFileSync(fileURLToPath(url), 'utf8')
      // (A picture or a model asked for in passing.)
      .replace(/\brequire\(('[^']+')\)/g, (_, f) => JSON.stringify(path.resolve(path.dirname(fileURLToPath(url)), f.slice(1, -1))));
    return { format: 'module', source: ts.transpileModule(source, { compilerOptions: { target: 'ES2022', module: 'ESNext', isolatedModules: true, verbatimModuleSyntax: false } }).outputText, shortCircuit: true };
  },
});
globalThis.self = globalThis;
globalThis.__DEV__ = false;
globalThis.requestAnimationFrame ??= (f) => setTimeout(f, 0);
globalThis.fetch = async (file) => {
  const b = readFileSync(file);
  return { arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) };
};
const quiet = console.warn;
console.warn = (...a) => /texture|image|Multiple instances/i.test(String(a[0])) || quiet(...a);
console.error = (...a) => /texture/i.test(String(a[0])) || quiet(...a);
const get = (f) => import(pathToFileURL(path.join(ROOT, 'src', f)).href);
const THREE = await import('three');
const [characters, models, cuts, footwork, falls, deeds, stance, manners, content, ...books] = await Promise.all(['world/characters.ts', 'world/models.ts', 'world/cuts.ts', 'world/footwork.ts', 'world/falls.ts', 'world/deeds.ts', 'world/stance.ts', 'world/manners.ts', 'engine/content.ts', 'engine/quests.ts', 'engine/petquests.ts', 'engine/climb.ts', 'engine/rime.ts'].map(get));
const scene = readFileSync(path.join(ROOT, 'src/world/scene.ts'), 'utf8');
const sim = readFileSync(path.join(ROOT, 'src/world/sim.ts'), 'utf8');
const looks = readFileSync(path.join(ROOT, 'src/world/formwings.ts'), 'utf8');
const figured = readFileSync(path.join(ROOT, 'src/world/characters.ts'), 'utf8');
const ONLY = arg('body')?.split(',');
const W = { THREE, ...characters, CUTS: cuts.CUTS, lunging: footwork.lunging, falling: falls.falling, rising: falls.rising, DEEDS: deeds.DEEDS, Doing: deeds.Doing, setAt: deeds.setAt, lasts: deeds.lasts, blank: stance.blank, MANNERS: manners.MANNERS, STAFFS: content.STAFFS, SPELLS: content.SPELLS, SKIN_TONES: content.SKIN_TONES, CAST: constant(scene, 'CAST'), CHAINS: { ...constant(sim, 'ARMS'), sword: constant(sim, 'SWINGS') }, WINGS_OF: constant(looks, 'WINGS_OF'), ROSTERS: constant(figured, 'ROSTERS'), HUNTED: hunted(content, ...books) };
const names = Object.keys(models.MODEL_FILES).filter((n) => !/^(pet_|m[A-Z]|places)/.test(n));
await models.preloadModels(names);
const library = models.modelNow('anims').animations;
W.lengthOf = (n) => library.find((c) => c.name === n)?.duration ?? 1;

// ---------------------------------------------------------------------------------------------------------------
// What's wrong with one frame. Every length is in legs (thigh and shin), every angle in degrees.
const v = Array.from({ length: 24 }, () => new THREE.Vector3());
const q1 = new THREE.Quaternion();
const q2 = new THREE.Quaternion();
const DEG = 180 / Math.PI;
const UP = new THREE.Vector3(0, 1, 0);
const TURNERS = ['hips', 'spine', 'chest', 'head', 'upperarml', 'upperarmr', 'lowerarml', 'lowerarmr', 'upperlegl', 'upperlegr', 'lowerlegl', 'lowerlegr', 'footl', 'footr', 'handl', 'handr'];
/** How far over a joint may be before it's worth saying (as each is measured below), and how it's to be read. */
export const FAULTS = {
  askew: { most: 0.035, says: 'one leg made to lie on its bones as the other does not (legs)' },
  bow: { most: 11, says: 'knee out of line with the foot, sideways (deg)' },
  wide: { most: 1.75, says: 'feet apart, stood at ease (hip widths)' },
  crouch: { most: 24, says: 'knees bent, stood at ease (deg)' },
  slant: { most: 9, says: 'leg off upright, stood at ease (deg)' },
  slide: { most: 0.09, says: 'a planted foot dragged along the ground (legs)' },
  skates: { most: 0.16, says: "a foot going along the ground, on his way (of how far he went meanwhile: the middling step)" },
  drags: { most: 0.06, says: 'a foot going along the ground after he has stopped (legs, all told)' },
  digs: { most: 0.09, says: 'a heel or the end of a toe under the ground (legs)' },
  sinks: { most: 0.035, says: 'a foot under the ground (legs)' },
  hovers: { most: 0.05, says: 'neither foot on the ground (legs)' },
  leans: { most: 13, says: 'trunk off upright, stood at ease (deg)' },
  armOut: { most: 24, says: 'an empty arm held out from the side, stood at ease (deg)' },
  elbow: { most: 25, says: 'an elbow bent the wrong way (deg)' },
  wrist: { most: 85, says: 'a hand bent over on its wrist (deg)' },
  wrung: { most: 125, says: 'a hand turned round on its forearm, from thumb-up (deg)' },
  kink: { most: 25, says: 'a forearm off to the side of its elbow (deg)' },
  back: { most: 8, says: 'an elbow or a knee bent backward (deg)' },
  folded: { most: 150, says: 'an elbow or a knee bent right up on itself (deg)' },
  lost: { most: 0, says: "bones that aren't anywhere: he'd not be drawn at all (how many)" },
  splay: { most: 12, says: 'a shin off to the side of its knee (deg)' },
  spun: { most: 28, says: 'a shin turned round under its knee (deg)' },
  toes: { most: 1, says: 'a foot bent past what an ankle does, up (35 deg) or down (55)' },
  hip: { most: 1, says: 'a thigh past what a hip does (forward 125, back 40, out 50, in 30 deg)' },
  trunk: { most: 1, says: 'the chest past what a spine does (bent 45, turned 50), or the head a neck (60)' },
  stagger: { most: 0.2, says: 'one foot ahead of the other, stood at ease (legs)' },
  uneven: { most: 12, says: 'one knee bent more than the other, stood at ease (deg)' },
  toed: { most: 1, says: 'feet turned in (6) or out (26) or not alike (16), stood at ease (deg)' },
  tilt: { most: 1, says: 'chest (9), hips (5) or head (9) off level, stood at ease (deg)' },
  bentArm: { most: 50, says: 'the elbow of an empty arm, stood at ease (deg)' },
  late: { most: 5, says: 'a leg still settling half a second after he stopped (deg)' },
  pops: { most: 20, says: 'a joint turned in one frame, more than in the frame before or after (deg)' },
  snaps: { most: 34, says: 'a joint turned in one frame of sixty, outside a blow (deg)' },
  pokes: { most: 0.02, says: 'a leg through the clothes over it (legs)' },
  caped: { most: 0.02, says: 'the body through the cape at its back (legs)' },
  bared: { most: 0.02, says: 'his back, his belt or the skirts of his coat through it: that much of it (legs)' },
  buried: { most: 0.045, says: 'a hand or a forearm inside the body (legs)' },
  sunk: { most: 12, says: 'a hand and forearm inside the body or what it wears (% of it)' },
  through: { most: 6, says: "what's in his hands, inside him (% of it)" },
  dug: { most: 0.06, says: "what's in his hands, under the ground (legs)" },
  creased: { most: 0.6, says: 'cloth or skin drawn out by two thirds or crushed to less than half (% of its edges)' },
  torn: { most: 2.6, says: 'cloth or skin drawn out (times as long)' },
};

/** How far round about its own length (degrees). */
const twistOf = (r) => {
  const a = 2 * Math.atan2(r.y, r.w) * DEG;
  return a > 180 ? a - 360 : a < -180 ? a + 360 : a;
};
/** How far off the middle of its thigh a leg is, going by how the other one is: as they're made, a tenth of the way down it at a time
    (legs). Every joint can be where it ought to be and what's hung on it not. */
function askewOf(m, b) {
  const { position: pos } = m.geometry.attributes;
  const { bones, boneInverses } = m.skeleton;
  const joint = (n) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(boneInverses[bones.indexOf(b[n])]).invert());
  const legs = ['l', 'r'].map((s) => ['upperleg', 'lowerleg', 'foot'].map((n) => joint(n + s)));
  const mid = (legs[0][0].x + legs[1][0].x) / 2;
  const off = legs.map(() => Array.from({ length: 10 }, () => [Infinity, -Infinity]));
  let from = 0;
  const p = new THREE.Vector3();
  for (const part of m.geometry.userData.parts) {
    const which = /Leg_?(Left|Right|L|R)$/i.exec(part.name)?.[1][0].toLowerCase();
    if (which) {
      const i = 'lr'.indexOf(which);
      const [H, K] = legs[i];
      for (let k = from; k < from + part.count; k++) {
        p.fromBufferAttribute(pos, k).applyMatrix4(m.bindMatrix);
        const u = (H.y - p.y) / (H.y - K.y);
        if (u < 0 || u >= 1) continue;
        const x = (p.x - H.x - (K.x - H.x) * u) * Math.sign(H.x - mid);
        const s = off[i][Math.floor(u * 10)];
        s[0] = Math.min(s[0], x);
        s[1] = Math.max(s[1], x);
      }
    }
    from += part.count;
  }
  let most = 0;
  for (let k = 0; k < 10; k++) {
    const [l, r] = off.map((o) => (o[k][0] + o[k][1]) / 2);
    if (Number.isFinite(l) && Number.isFinite(r)) most = Math.max(most, Math.abs(l - r));
  }
  return most / (legs[0][0].distanceTo(legs[0][1]) + legs[0][1].distanceTo(legs[0][2]));
}
class Gauge {
  constructor(W, ch, kind, opts) {
    this.ch = ch;
    this.opts = opts;
    this.body = ch.root.children[0];
    const b = {};
    this.body.traverse((o) => o.isBone && (b[o.name] ??= o));
    this.b = b;
    this.root = ch.root;
    // (How each hand's set on its forearm, as made: the skin was hung on it so.)
    const rest = {};
    this.body.traverse((o) => o.isSkinnedMesh && o.skeleton.bones.forEach((k, i) => (rest[k.name] ??= new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(new THREE.Matrix4().copy(o.skeleton.boneInverses[i]).invert())))));
    this.grip = ['l', 'r'].map((s) => rest[`hand${s}`].clone().invert().multiply(rest[`lowerarm${s}`]));
    this.fore = ['l', 'r'].map((s) => b[`wrist${s}`].position.clone().normalize());
    // (And which way each foot points from its shin.)
    this.folds = { leg: 1 };
    this.toeOf = (s) => {
      const f = v[8].set(0, 0, 1).applyQuaternion(b[`foot${s}`].getWorldQuaternion(q1).multiply(this.soleOf[s]));
      return f.angleTo(v[9].set(0, 1, 0).applyQuaternion(b[`lowerleg${s}`].getWorldQuaternion(q1))) * DEG;
    };
    this.soleOf = Object.fromEntries(['l', 'r'].map((s) => [s, rest[`foot${s}`].clone().invert()]));
    // (A creature cut out of one piece has its bones where they'd go in it: how far off straight each is, as made.)
    const joint = (n) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(this.skinOf.skeleton.boneInverses[this.skinOf.skeleton.bones.indexOf(b[n])]).invert());
    this.skinOf = null;
    this.body.traverse((o) => o.isSkinnedMesh && (this.skinOf ??= o));
    this.asMade = {};
    for (const s of ['l', 'r']) {
      const [H, K, A] = [joint(`upperleg${s}`), joint(`lowerleg${s}`), joint(`foot${s}`)];
      const shin = A.clone().sub(K).normalize().applyQuaternion(rest[`lowerleg${s}`].clone().invert());
      this.asMade[s] = { slant: Math.acos(Math.min(1, -A.clone().sub(H).normalize().y)) * DEG, bow: Math.atan2(K.clone().sub(H).addScaledVector(A.clone().sub(H), -K.clone().sub(H).dot(A.clone().sub(H)) / A.distanceToSquared(H)).x, A.distanceTo(H) / 2) * DEG, runs: new THREE.Quaternion().setFromUnitVectors(shin, new THREE.Vector3(0, 1, 0)), spun: twistOf(rest[`upperleg${s}`].clone().invert().multiply(rest[`lowerleg${s}`])) };
    }
    this.floats = kind === 'mage' ? !!W.MANNERS?.[opts.form]?.idle?.float : !!opts.floats;
    this.asMade.leans = joint('head').sub(joint('hips')).angleTo(UP) * DEG;
    this.ankles = ['l', 'r'].map((s) => new THREE.Vector3(0, 0, 1).angleTo(new THREE.Vector3(0, 1, 0).applyQuaternion(rest[`lowerleg${s}`])) * DEG);
    ch.root.updateMatrixWorld(true);
    const s = ch.root.scale.y * this.body.scale.y;
    this.long = (b.lowerlegl.position.length() + b.footl.position.length()) * s;
    this.half = Math.abs(b.upperlegl.position.x) * s;
    this.seen = {};
    this.skins = [];
    this.body.traverse((o) => o.isSkinnedMesh && o.visible && this.skins.push(o));
    this.flat = null;
    // The two ends of each sole: whatever's lowest of the foot, at the back of it and at the front, and the bone that has it.
    this.ends = ['l', 'r'].map((s) => {
      const on = [];
      for (const m of this.skins) {
        const { position: pos, skinIndex: si, skinWeight: sw } = m.geometry.attributes;
        const [f, t] = ['foot', 'toes'].map((n) => m.skeleton.bones.findIndex((o) => o.name === n + s));
        for (let i = 0; i < pos.count; i++) {
          let [wf, wt] = [0, 0];
          for (let k = 0; k < 4; k++) {
            const j = si.getComponent(i, k);
            if (j === f) wf += sw.getComponent(i, k);
            if (j === t) wt += sw.getComponent(i, k);
          }
          if (wf + wt < 0.7) continue;
          const p = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.bindMatrix);
          const j = wf >= wt ? f : t;
          on.push({ y: p.y, z: p.z, bone: m.skeleton.bones[j], loc: p.applyMatrix4(m.skeleton.boneInverses[j]) });
        }
      }
      if (!on.length) return null;
      const [lo, hi] = [Math.min(...on.map((p) => p.y)), Math.max(...on.map((p) => p.y))];
      const low = on.filter((p) => p.y <= lo + (hi - lo) * 0.22).sort((p, q) => p.z - q.z);
      const n = Math.max(1, Math.floor(low.length * 0.12));
      return [low.slice(0, n), low.slice(-n)].map((ps) => {
        const same = ps.filter((p) => p.bone === ps[0].bone);
        return { bone: ps[0].bone, loc: same.reduce((q, p) => q.add(p.loc), new THREE.Vector3()).divideScalar(same.length), was: new THREE.Vector3() };
      });
    });
  }
  at(n, out) {
    return out.setFromMatrixPosition(this.b[n].matrixWorld);
  }
  note(fault, x, t, where) {
    const s = (this.seen[fault] ??= { most: -Infinity, at: 0 });
    if (x > s.most) [s.most, s.at, s.where] = [x, t, where];
  }
  /** How high its ankles and the balls of its feet are, stood flat: as made. */
  stood(flat) {
    this.flat = flat;
  }
  begin(way, name) {
    this.seen = {};
    this.way = way;
    this.name = name;
    this.last = null;
    this.held = [null, null];
    this.lasts = null;
    this.flew = -1;
    this.trail = null;
    this.lay = this.lain = this.by1 = this.by2 = null;
    this.treads = [];
    this.tread = [null, null];
    this.drug = [0, 0];
    this.lay0 = [null, null];
    this.rested = 0;
  }
  frame(d, t, dt, end) {
    const { b, long, half } = this;
    const P = (n, i) => this.at(n, v[i]);
    // (Nothing else that's asked of a bone like that has an answer: it'd be passed over, and the rest of what he did with it.)
    const lost = Object.values(b).filter((o) => o.matrixWorld.elements.some((x) => !Number.isFinite(x)));
    this.note('lost', lost.length, t, lost[0]?.name);
    const yaw = d.root.rotation.y;
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const left = v[20].set(cos, 0, -sin);
    const ahead = v[21].set(sin, 0, cos);
    const ground = (this.ground = d.y);
    const lies = this.way === 'lies';
    // (Some have no feet on the ground whatever they're doing: nothing that's asked of a foot is asked of theirs.)
    const floats = this.floats;
    const settled = this.way === 'stands' && t > end - 0.7;
    const afoot = d.ground && !lies && !floats && d.fell === 0;
    // How far each foot goes over the ground while there's nothing to speak of between them.
    const went = Math.hypot(d.root.position.x - (this.px ?? d.root.position.x), d.root.position.z - (this.pz ?? d.root.position.z));
    [this.px, this.pz] = [d.root.position.x, d.root.position.z];
    this.rested = this.way === 'stands' && afoot && t > 0.3 && went < 0.08 * dt ? this.rested + dt : 0;
    if (afoot && !d.dash)
      this.ends.forEach((ends, i) => {
        if (!ends) return;
        const now = ends.map((e) => v[22].copy(e.loc).applyMatrix4(e.bone.matrixWorld).clone());
        const k = now[0].y <= now[1].y ? 0 : 1;
        const over = now[k].y - ground;
        this.note('digs', -over / long, t, `${'lr'[i]} ${k ? 'toe' : 'heel'}`);
        const by = Math.hypot(now[k].x - ends[k].was.x, now[k].z - ends[k].was.z);
        const step = this.tread[i];
        if (over > 0.053 * long || (step && step.t < t - 2 * dt)) {
          if (step && step.from > 0.7 && step.by > 0.1 * long) this.treads.push(step.slid / step.by);
          this.tread[i] = null;
          this.lay0[i] = null;
        }
        if (over <= 0.053 * long) {
          const on = (this.tread[i] ??= { from: t, slid: -by, by: -went });
          on.t = t;
          on.slid += by;
          on.by += went;
          // (From where it was when he'd stopped, or was set down since: what he shifts to and fro on it, breathing, comes to nothing.)
          if (this.rested > dt && dt > 0) {
            const from = (this.lay0[i] ??= { heel: now[0].clone(), toe: now[1].clone(), far: 0, had: this.drug[i] });
            from.far = Math.max(from.far, Math.min(...[from.heel, from.toe].map((o, j) => Math.hypot(now[j].x - o.x, now[j].z - o.z))));
            this.drug[i] = from.had + from.far;
          }
        }
        ends.forEach((e, j) => e.was.copy(now[j]));
      });
    if (this.treads.length > 2 && this.way === 'goes' && !d.told?.lock) {
      const steps = this.treads.slice().sort((x, y) => x - y);
      this.seen.skates = { most: steps[steps.length >> 1], at: t };
    }
    if (this.rested) this.drug.forEach((x, i) => this.note('drags', x / long, t, 'lr'[i]));
    const heights = [];
    const feet = [];
    ['l', 'r'].forEach((s, i) => {
      const side = i ? -1 : 1;
      const [H, K, A, B] = [P(`upperleg${s}`, 0), P(`lowerleg${s}`, 1), P(`foot${s}`, 2), b[`toes${s}`] ? P(`toes${s}`, 3) : v[3].copy(v[2])];
      const line = v[4].subVectors(A, H);
      const far = line.length();
      line.divideScalar(far || 1);
      const off = v[5].subVectors(K, H);
      off.addScaledVector(line, -off.dot(line));
      const flex = 180 - v[6].subVectors(H, K).angleTo(v[7].subVectors(A, K)) * DEG;
      const [ay, by] = [(A.y - ground) / long - this.flat.ankle, (B.y - ground) / long - this.flat.ball];
      const down = Math.max(0, Math.min(ay, by));
      heights.push(down);
      if (!lies) this.note('sinks', -Math.min(ay + 0.004, by), t);
      feet.push(new THREE.Vector3().copy(B));
      // The joints, by what each will do: a knee and an elbow fold one way, about the one hinge.
      const local = (n) => v[8].set(0, 1, 0).applyQuaternion(b[n].quaternion);
      const shin = v[8].set(0, 1, 0).applyQuaternion(q1.copy(this.asMade[s].runs).invert()).applyQuaternion(b[`lowerleg${s}`].quaternion);
      // (Which way a knee folds, as the thigh has it: back, which is -z of it.)
      const kneeFold = this.folds.leg;
      this.note('splay', Math.asin(Math.min(1, Math.abs(shin.x))) * DEG, t, s);
      const knee = Math.atan2(shin.z * kneeFold, shin.y) * DEG;
      this.note('back', -knee, t, `knee ${s}`);
      this.note('folded', knee, t, `knee ${s}`);
      const kq = b[`lowerleg${s}`].quaternion;
      this.note('spun', Math.abs(twistOf(kq) - this.asMade[s].spun), t, s);
      const bend = this.toeOf(s) - this.ankles[i];
      this.note('toes', bend > 0 ? bend / 35 : -bend / 55, t, `${s} ${bend.toFixed(0)}`);
      const hq = b.hips.getWorldQuaternion(q1).invert();
      const th = v[8].subVectors(K, H).normalize().applyQuaternion(hq);
      const [fore, out] = [Math.atan2(th.z, -th.y) * DEG, Math.asin(Math.max(-1, Math.min(1, th.x * side))) * DEG];
      if (Math.abs(out) < 60) this.note('hip', Math.max(fore / 125, -fore / 40, out / 50, -out / 30), t, `${s} fore ${fore.toFixed(0)} out ${out.toFixed(0)}`);
      else this.note('hip', out / 50, t, s);
      const lower = local(`lowerarm${s}`);
      this.note('kink', Math.asin(Math.min(1, Math.abs(lower.z))) * DEG, t, s);
      const el = Math.atan2(lower.x * side, lower.y) * DEG;
      if (Math.abs(lower.z) < 0.8) this.note('back', -el, t, `elbow ${s}`);
      this.note('folded', Math.abs(el), t, `elbow ${s}`);
      if (afoot && down < 0.02) {
        // The knee against the way the foot points.
        const lat = v[8].set(1, 0, 0).applyQuaternion(b[`foot${s}`].getWorldQuaternion(q1)).setY(0).normalize();
        this.note('bow', Math.abs(Math.atan2(off.dot(lat), long / 2) * DEG - this.asMade[s].bow), t);
        if (settled) {
          this.note('crouch', flex, t);
          this.note('slant', Math.acos(Math.min(1, -line.y)) * DEG - this.asMade[s].slant, t);
        }
      }
      // The ball of a foot that's down stays where it's down, till it's picked up.
      const on = afoot && !d.dash && by < 0.012;
      const h = this.held[i];
      if (!on) this.held[i] = null;
      else if (!h) this.held[i] = { x: B.x, z: B.z };
      else this.note('slide', Math.hypot(B.x - h.x, B.z - h.z) / long, t);
      // The arm.
      const [S, E, Wr, Ha] = [P(`upperarm${s}`, 9), P(`lowerarm${s}`, 10), P(`wrist${s}`, 11), P(`hand${s}`, 12)];
      const arm = v[13].subVectors(Wr, S).normalize();
      const free = this.ch.empty || !this.opts.weapon || this.opts.weapon === 'none' || (i === 0 && ['staff', 'sword'].includes(this.opts.weapon));
      if (settled && free) this.note('armOut', Math.atan2(arm.dot(left) * side, -arm.y) * DEG, t);
      // The elbow: out to the side of the line from shoulder to wrist, or behind it, or under it. Never in front of an arm that's down,
      // nor in toward the middle, nor up over a hand that's lower than the shoulder.
      const bent = 180 - v[14].subVectors(S, E).angleTo(v[15].subVectors(Wr, E)) * DEG;
      if (bent > 12) {
        b.chest.getWorldQuaternion(q1);
        const [X, Y, Z] = [v[16].set(side, 0, 0).applyQuaternion(q1), v[18].set(0, 1, 0).applyQuaternion(q1), v[19].set(0, 0, 1).applyQuaternion(q1)];
        const out = v[17].subVectors(E, S);
        out.addScaledVector(arm, -out.dot(arm)).normalize();
        const low = Math.max(0, -arm.dot(Y));
        this.note('elbow', bent * Math.max(0, out.dot(Z) * low, -out.dot(X) - 0.35, (out.dot(Y) - 0.2) * low), t, s);
      } else this.note('elbow', 0, t, s);
      // The hand, against the forearm as the two were made: bent over, and wrung round.
      const turn = b[`lowerarm${s}`].getWorldQuaternion(q1).invert().multiply(b[`hand${s}`].getWorldQuaternion(q2)).multiply(this.grip[i]);
      const along = v[18].copy(this.fore[i]);
      this.note('wrist', v[19].copy(along).applyQuaternion(turn).angleTo(along) * DEG, t, s);
      // (Round from where the thumb's at rest, which is the side the arm folds to; and that's only plain once it's bent.)
      if (bent > 20) {
        const fore = b[`lowerarm${s}`].getWorldQuaternion(q1).invert();
        const folds = v[19].subVectors(S, E).applyQuaternion(fore).setY(0).normalize();
        const thumb = v[18].set(side, 0, 0).applyQuaternion(b[`hand${s}`].getWorldQuaternion(q2)).applyQuaternion(fore).setY(0);
        if (thumb.length() > 0.3) this.note('wrung', thumb.angleTo(folds) * DEG, t, s);
      }
    });
    // (At a run he's off it between one foot and the next, and for a moment after it.)
    if (Math.hypot(d.vx, d.vz) > 1.9 || !d.ground) this.flew = t;
    if (afoot && !d.dash && t - (this.flew ?? -1) > 0.2) this.note('hovers', Math.min(...heights), t);
    if (settled && !floats) {
      this.note('wide', Math.abs(v[0].subVectors(P('footl', 1), P('footr', 2)).dot(left)) / (2 * half), t);
      this.note('leans', v[0].subVectors(P('head', 1), P('hips', 2)).angleTo(UP) * DEG - this.asMade.leans, t);
    }
    // The trunk and the neck.
    {
      const [hq, cq, nq] = [b.hips, b.chest, b.head].map((o) => o.getWorldQuaternion(new THREE.Quaternion()));
      const rel = hq.clone().invert().multiply(cq);
      const bends = v[0].set(0, 1, 0).applyQuaternion(rel).angleTo(UP) * DEG;
      let turns = Math.abs(2 * Math.atan2(rel.y, rel.w) * DEG);
      if (turns > 180) turns = 360 - turns;
      const neck = cq.clone().invert().multiply(nq);
      this.note('trunk', Math.max(bends / 45, turns / 50, (2 * Math.acos(Math.min(1, Math.abs(neck.w))) * DEG) / 60), t, `bent ${bends.toFixed(0)} turned ${turns.toFixed(0)}`);
      if (settled) {
        const toLeft = (qq, axis) => Math.asin(Math.max(-1, Math.min(1, v[1].copy(axis).applyQuaternion(qq).y))) * DEG;
        const X = v[2].set(1, 0, 0);
        const Z = v[3].set(0, 0, 1);
        const [cz, cx, hx, nx, nz] = [toLeft(cq, Z), toLeft(cq, X), toLeft(hq, X), toLeft(nq, X), toLeft(nq, Z)].map(Math.abs);
        this.note('tilt', Math.max(cz / 9, cx / 4, hx / 5, nx / 9, nz / 16), t, `chest ${cz.toFixed(0)},${cx.toFixed(0)} hips ${hx.toFixed(0)} head ${nx.toFixed(0)},${nz.toFixed(0)}`);
        const [A, B] = [P('footl', 4), P('footr', 5)];
        if (!floats) this.note('stagger', Math.abs(v[6].subVectors(A, B).dot(ahead)) / long, t);
        const flex = ['l', 'r'].map((s) => 180 - v[6].subVectors(P(`upperleg${s}`, 7), P(`lowerleg${s}`, 8)).angleTo(v[9].subVectors(P(`foot${s}`, 10), v[8])) * DEG);
        if (!floats) this.note('uneven', Math.abs(flex[0] - flex[1]), t);
        const toed = ['l', 'r'].map((s, i) => {
          const f = v[6].set(1, 0, 0).applyQuaternion(b[`foot${s}`].getWorldQuaternion(q1));
          // (Out from the way his hips are facing: he may be stood a little side on.)
          const on = v[9].copy(Z).applyQuaternion(hq).setY(0).normalize();
          return Math.asin(Math.max(-1, Math.min(1, -f.dot(on)))) * DEG * (i ? -1 : 1);
        });
        if (!floats) this.note('toed', Math.max(...toed.map((x) => Math.max(x / 26, -x / 6)), Math.abs(toed[0] - toed[1]) / 16), t, toed.map((x) => x.toFixed(0)).join());
        if (d.ch.empty || !this.opts.weapon || this.opts.weapon === 'none') ['l', 'r'].forEach((s) => this.note('bentArm', 180 - v[6].subVectors(P(`upperarm${s}`, 7), P(`lowerarm${s}`, 8)).angleTo(v[9].subVectors(P(`wrist${s}`, 10), v[8])) * DEG, t, s));
      }
    }
    // How soon he's done settling, once he's stopped: every leg joint against how it ends up.
    if (this.way === 'stands' && !floats) {
      const v2 = Math.hypot(d.vx, d.vz);
      if (v2 > 0.01 || !d.ground || Math.abs(d.shown - (this.faces ?? d.shown)) > 1e-3) this.trail = [];
      this.faces = d.shown;
      (this.trail ??= []).push([t, ['upperlegl', 'upperlegr', 'lowerlegl', 'lowerlegr', 'footl', 'footr'].map((n) => b[n].quaternion.clone())]);
      if (t > end - 0.03 && this.trail.length > 45) {
        const last = this.trail[this.trail.length - 1][1];
        for (const [at, qs] of this.trail) if (at > Math.max(0.8, this.trail[0][0] + 0.5)) this.note('late', Math.max(...qs.map((x, i) => x.angleTo(last[i]) * DEG)), at);
      }
    }
    // Every joint, against where it was.
    const about = this.root.getWorldQuaternion(new THREE.Quaternion()).invert();
    // (An arm's or a leg's by the way it points: turned about its own length, it's as round as it was.)
    const now = TURNERS.map((n) => (!b[n] ? null : /(arm|leg)[lr]$/.test(n) ? new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(0, 1, 0).applyQuaternion(b[n].getWorldQuaternion(q1)).applyQuaternion(about)) : b[n].quaternion.clone()));
    const across = (n, r, s) => (/(arm|leg)[lr]$/.test(n) ? new THREE.Vector3(0, 1, 0).applyQuaternion(r).angleTo(new THREE.Vector3(0, 1, 0).applyQuaternion(s)) : r.angleTo(s));
    if (this.last && t > 0.1) {
      const quick = /^dash/.test(this.name) || (this.way === 'fights' && !/^(deed|guard)/.test(this.name));
      now.forEach((r, i) => r && this.note('snaps', (across(TURNERS[i], r, this.last[i]) * DEG * (1 / 60)) / dt / (quick ? 2 : 1), t, TURNERS[i]));
    }
    this.last = now;
    // (And a jump: more in one frame than in either of those beside it.)
    const rq = this.root.getWorldQuaternion(new THREE.Quaternion()).invert();
    const set = TURNERS.map((n) => b[n]?.getWorldQuaternion(new THREE.Quaternion()).premultiply(rq));
    if (this.lay) {
      // (By him, or by the ground, whichever's kinder: a foot that's stayed where it was while he turned over it hasn't jumped.)
      const lain = TURNERS.map((n) => b[n]?.getWorldQuaternion(new THREE.Quaternion()));
      const by = set.map((x, i) => (x ? Math.min(x.angleTo(this.lay[i]), lain[i].angleTo(this.lain[i])) * DEG : 0));
      this.lain = lain;
      const [p1, p2] = [this.by1, this.by2];
      if (p1 && p2 && t > 0.1) p1.forEach((x, i) => this.note('pops', x - Math.max(p2[i], by[i]), t - dt, TURNERS[i]));
      [this.by2, this.by1] = [p1, by];
    }
    this.lay = set;
    this.lain ??= TURNERS.map((n) => b[n]?.getWorldQuaternion(new THREE.Quaternion()));
  }
  /** Whether a place is inside what these corners are the outside of, as they stand now: gone out from it three ways, how many times
      that's through them. */
  within(p, tris) {
    if (!tris.box.containsPoint(p)) return false;
    const at = (i, out) => out.set(this.points[i * 3], this.points[i * 3 + 1], this.points[i * 3 + 2]);
    let odd = 0;
    for (const way of WAYS) {
      let n = 0;
      for (let k = 0; k < tris.length; k += 3) if (through(p, way, at(tris[k], v[9]), at(tris[k + 1], v[10]), at(tris[k + 2], v[11])) !== null) n++;
      odd += n & 1;
    }
    return odd > 1;
  }
  /** What's in his hands: how much of it's inside him, and how far under the ground. */
  carried(S, t) {
    // (Put away, there's nothing in them.)
    if (this.ch.empty) return;
    const head = S.skull && S.skull.inv.copy(S.skull.bone.matrixWorld).invert();
    for (const s of ['l', 'r']) {
      const slot = this.b[`handslot${s}`];
      if (!slot) continue;
      const near = this.at(`hand${s}`, v[14]);
      let [n, inside, low] = [0, 0, Infinity];
      slot.traverseVisible((o) => {
        if (!o.isMesh || !o.geometry.attributes.position || o.material?.transparent) return;
        o.updateWorldMatrix(true, false);
        const p = o.geometry.attributes.position;
        const step = Math.max(1, Math.floor(p.count / 48));
        for (let i = 0; i < p.count; i += step) {
          const x = v[13].fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
          low = Math.min(low, x.y);
          // (The fist it's in, it's to be in.)
          if (x.distanceTo(near) < 0.16 * this.long) continue;
          n++;
          let within = this.within(x, S.flesh) || this.within(x, S.limbs);
          if (!within && head) {
            const q = v[5].copy(x).applyMatrix4(head).sub(S.skull.mid).divide(S.skull.half);
            if (q.length() < 0.85) within = true;
          }
          if (within) inside++;
        }
      });
      // (Drawn in one with him, there's nothing in his hand to be seen: but where the outside of it is, is known.)
      const out = slot.children[0]?.userData.outline;
      if (out && low === Infinity) for (const p of out) low = Math.min(low, v[13].copy(p).applyMatrix4(slot.children[0].matrixWorld).y);
      if (n > 6) this.note('through', (100 * inside) / n, t, s);
      if (low < Infinity) this.note('dug', (this.ground - low) / this.long, t, s);
    }
  }
  /** The skin of it. `parts`: what's leg and what's clothes, so many corners at a time. */
  skin(t) {
    // (All of a piece, there's no telling its clothes from what's in them: but it's got arms and legs, and it can be torn.)
    const m = this.skins.find((s) => s.geometry.userData.parts) ?? this.skins.reduce((a, b) => (b.geometry.attributes.position.count > a.geometry.attributes.position.count ? b : a));
    const g = m.geometry;
    g.userData.parts ??= [{ name: m.name, count: g.attributes.position.count }];
    const { position: pos, skinIndex: si, skinWeight: sw } = g.attributes;
    const S = (this.shape ??= shapeOf(this, m));
    this.note('askew', (this.askew ??= askewOf(m, this.b)), 0);
    const bones = m.skeleton.bones;
    const inv = m.skeleton.boneInverses;
    const mats = bones.map((o, i) => new THREE.Matrix4().multiplyMatrices(o.matrixWorld, inv[i]).multiply(m.bindMatrix));
    const P = (this.points ??= new Float32Array(pos.count * 3));
    for (const i of S.used) {
      const p = v[0].fromBufferAttribute(pos, i);
      let [x, y, z] = [0, 0, 0];
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(i, k);
        if (!w) continue;
        const e = mats[si.getComponent(i, k)].elements;
        x += w * (e[0] * p.x + e[4] * p.y + e[8] * p.z + e[12]);
        y += w * (e[1] * p.x + e[5] * p.y + e[9] * p.z + e[13]);
        z += w * (e[2] * p.x + e[6] * p.y + e[10] * p.z + e[14]);
      }
      P[i * 3] = x;
      P[i * 3 + 1] = y;
      P[i * 3 + 2] = z;
    }
    const at = (i, out) => out.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
    // A leg through the clothes: from the middle of the leg out to its skin, there's to be none of them in the way.
    const L = S.legs;
    for (const s of L) {
      const [top, low] = [this.at(s.top, v[1]), this.at(s.low, v[2])];
      const axis = v[3].subVectors(low, top);
      const len2 = axis.lengthSq();
      // (Only the clothes near this leg.)
      const near = [];
      const reach = s.thick * 1.6;
      for (let k = 0; k < S.cloth.length; k += 3) {
        const c = at(S.cloth[k], v[4]).sub(top);
        const u = c.dot(axis) / len2;
        if (u < -0.35 || u > 1.35) continue;
        if (c.addScaledVector(axis, -u).lengthSq() < reach * reach * 4) near.push(k);
      }
      for (const i of s.skin) {
        const p = at(i, v[5]);
        const u = Math.min(1, Math.max(0, v[6].subVectors(p, top).dot(axis) / len2));
        const from = v[7].copy(top).addScaledVector(axis, u);
        const way = v[8].subVectors(p, from);
        const far = way.length();
        way.divideScalar(far || 1);
        for (const k of near) {
          const hit = through(from, way, at(S.cloth[k], v[9]), at(S.cloth[k + 1], v[10]), at(S.cloth[k + 2], v[11]));
          // (Out through the outside of it.)
          if (hit !== null && hit > far * 0.15 && hit < far && h.crossVectors(e1, e2).dot(way) > 0) this.note('pokes', (far - hit) / this.long, t);
        }
      }
    }
    // His back, or a leg, through his cape: the same, out from the middle of him.
    const cape = (this.cape ??= (() => {
      let c = null;
      this.b.chest.traverse((o) => !o.isSkinnedMesh && o.isMesh && /_(Cape|Cloak)$/.test(o.name) && (c = o));
      return c ?? 0;
    })());
    if (cape && cape.visible) {
      // (Looked at, whether or not there's anything the matter.)
      this.note('bared', 0, t);
      const g2 = cape.geometry;
      const [cp, ci] = [g2.attributes.position, g2.index];
      const corner = (k) => (ci ? ci.getX(k) : k);
      const C = (this.capeAt ??= new Float32Array(cp.count * 3));
      for (let i = 0; i < cp.count; i++) v[0].fromBufferAttribute(cp, i).applyMatrix4(cape.matrixWorld).toArray(C, i * 3);
      const cat = (i, out) => out.set(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]);
      for (const s of S.back) {
        const [top, low] = [this.at(s.top, v[1]), this.at(s.low, v[2])];
        const axis = v[3].subVectors(low, top);
        const len2 = axis.lengthSq();
        const outward = v[12].set(0, 0, -1).applyQuaternion(this.b[s.top === 'chest' ? 'chest' : 'hips'].getWorldQuaternion(q1));
        for (const i of s.skin) {
          const p = at(i, v[5]);
          const u = Math.min(1.15, Math.max(0, v[6].subVectors(p, top).dot(axis) / len2));
          const from = v[7].copy(top).addScaledVector(axis, u);
          const way = v[8].subVectors(p, from);
          const far = way.length();
          way.divideScalar(far || 1);
          if (way.dot(outward) < 0.5) continue;
          for (let k = 0; k < (ci ?? cp).count; k += 3) {
            const hit = through(from, way, cat(corner(k), v[9]), cat(corner(k + 1), v[10]), cat(corner(k + 2), v[11]));
            if (hit === null || hit >= far || hit <= far * 0.1) continue;
            this.note('caped', (far - hit) / this.long, t, S.partOf(i));
            if (s.top === 'chest' || s.top === 'hips') this.note('bared', (far - hit) / this.long, t, S.partOf(i));
          }
        }
      }
    }
    // A hand or a forearm in the body: against how thick it is at that height.
    for (const s of ['l', 'r']) {
      const pts = [this.at(`hand${s}`, v[1]), this.at(`wrist${s}`, v[2]), v[3].addVectors(v[2], this.at(`lowerarm${s}`, v[4])).multiplyScalar(0.5)];
      for (const p of pts)
        for (const slab of S.trunk) {
          const o = slab.bone;
          const q = v[5].copy(p).applyMatrix4(slab.inv.copy(o.matrixWorld).invert());
          if (q.y < slab.lo || q.y >= slab.hi) continue;
          const [x, z] = [(q.x - slab.x) / slab.rx, (q.z - slab.z) / slab.rz];
          const k = Math.hypot(x, z);
          if (k < 1) this.note('buried', ((1 - k) * Math.min(slab.rx, slab.rz) * slab.size) / this.long, t);
        }
    }
    // And in whatever he's wearing: how much of it there's skin or cloth all round.
    for (const of of [S.flesh, S.limbs]) {
      of.box.makeEmpty();
      for (const i of of) of.box.expandByPoint(at(i, v[13]));
    }
    S.arms.forEach((pts, side) => {
      if (pts.length) this.note('sunk', (100 * pts.filter((i) => this.within(at(i, v[13]), S.flesh)).length) / pts.length, t, 'lr'[side]);
    });
    this.carried(S, t);
    // And how far any of it's drawn out.
    let worst = 0;
    let where = 0;
    // (And how much of it's drawn out by more than two thirds again, or crushed to less than half: a fold's to have some of that.)
    let [creased, looked] = [0, 0];
    const by = {};
    for (let k = 0; k < S.edges.length; k += 2) {
      const l = at(S.edges[k], v[1]).distanceTo(at(S.edges[k + 1], v[2]));
      if (S.rest[k / 2] > S.usual * 0.35) {
        looked++;
        const of = l / S.rest[k / 2];
        if (of > 1.7 || of < 0.4) {
          creased++;
          const n = `${bones[si.getComponent(S.edges[k], 0)].name}${of > 1 ? '+' : '-'}`;
          by[n] = (by[n] ?? 0) + 1;
        }
      }
      const over = l - S.rest[k / 2];
      if (over < 0.08 * this.long) continue;
      const x = l / Math.max(S.rest[k / 2], S.floor[k / 2] * this.long);
      if (x > worst) [worst, where] = [x, S.edges[k]];
    }
    if (looked) this.note('creased', (100 * creased) / looked, t, Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([n, x]) => `${n}${x}`).join(' '));
    if (worst) this.note('torn', worst, t, `${S.partOf(where)}: ${bones[si.getComponent(where, 0)].name}`);
  }
}
/** Whether a line from `o` along `w` goes through a triangle, and how far along. */
const WAYS = [[0.577, 0.577, 0.577], [-0.801, 0.267, 0.534], [0.302, -0.905, 0.302]].map((w) => new THREE.Vector3(...w));
const [e1, e2, h, s0, qv] = [0, 1, 2, 3, 4].map(() => new THREE.Vector3());
function through(o, w, a, b, c) {
  e1.subVectors(b, a);
  e2.subVectors(c, a);
  h.crossVectors(w, e2);
  const det = e1.dot(h);
  if (Math.abs(det) < 1e-12) return null;
  s0.subVectors(o, a);
  const u = s0.dot(h) / det;
  if (u < 0 || u > 1) return null;
  qv.crossVectors(s0, e1);
  const y = w.dot(qv) / det;
  if (y < 0 || u + y > 1) return null;
  const t = e2.dot(qv) / det;
  return t > 0 ? t : null;
}
/** What's what in a figure's skin, as it's stood at rest. */
function shapeOf(gauge, m) {
  const g = m.geometry;
  const { position: pos, skinIndex: si, skinWeight: sw } = g.attributes;
  const bones = m.skeleton.bones;
  const rest = bones.map((_, i) => m.skeleton.boneInverses[i].clone().invert());
  const jointAt = (n) => new THREE.Vector3().setFromMatrixPosition(rest[bones.findIndex((o) => o.name === n)]);
  const bind = m.bindMatrix;
  const P = (i) => new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(bind);
  const legs = [];
  const cloth = [];
  const body = [];
  let i = 0;
  const share = (k, re) => {
    let w = 0;
    for (let c = 0; c < 4; c++) if (re.test(bones[si.getComponent(k, c)].name)) w += sw.getComponent(k, c);
    return w;
  };
  const hipY = jointAt('hips').y;
  const kneeY = jointAt('lowerlegl').y;
  const chestY = jointAt('chest').y;
  const legParts = [];
  for (const p of g.userData.parts) {
    const isLeg = /Leg(Left|Right)|_Leg_?[LR]/i.test(p.name);
    for (let k = i; k < i + p.count; k++) {
      if (isLeg) legParts.push(k);
      else if (/Body|Skirt|Armor|Robe|Coat|Belt|Tabard|Cloth/i.test(p.name)) body.push(k);
    }
    if (!isLeg && /Body|Skirt|LegArmor|Robe|Coat|Tabard/i.test(p.name))
      for (let k = i; k < i + p.count; k += 3) {
        const [a, b, c] = [P(k), P(k + 1), P(k + 2)];
        // (Not what closes it off underneath, between the legs: a leg comes out through that as it should.)
        const faces = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
        if (Math.min(a.y, b.y, c.y) < hipY + (chestY - hipY) * 0.35 && faces.y > -0.55) cloth.push(k, k + 1, k + 2);
      }
    i += p.count;
  }
  // The skin of each leg that's under the clothes as he stands: what there's cloth outside of.
  for (const s of ['l', 'r'])
    for (const [top, low] of [['upperleg', 'lowerleg'], ['lowerleg', 'foot']]) {
      const [a, b] = [jointAt(top + s), jointAt(low + s)];
      const axis = b.clone().sub(a);
      const skin = [];
      let thick = 0;
      for (const k of legParts) {
        if (share(k, new RegExp(`^${top}${s}$`)) < 0.5) continue;
        const p = P(k);
        const u = p.clone().sub(a).dot(axis) / axis.lengthSq();
        const from = a.clone().addScaledVector(axis, Math.min(1, Math.max(0, u)));
        const way = p.clone().sub(from);
        const far = way.length();
        thick = Math.max(thick, far);
        way.normalize();
        let [covered, already] = [false, false];
        for (let c = 0; c < cloth.length; c += 3) {
          const hit = through(from, way, P(cloth[c]), P(cloth[c + 1]), P(cloth[c + 2]));
          if (hit === null) continue;
          if (hit > far && hit < far + axis.length() * 0.6) covered = true;
          if (hit < far && hit > far * 0.15) already = true;
        }
        if (covered && !already) skin.push(k);
      }
      if (skin.length) legs.push({ top: top + s, low: low + s, skin, thick });
    }
  void kneeY;
  // What a cape lies over: the back of the body, and of each leg.
  const back = [];
  for (const [top, low, re] of [['chest', 'hips', /^(chest|spine|hips|skirt.*|hem.*)$/], ['upperlegl', 'lowerlegl', /^(upper|lower)legl$/], ['upperlegr', 'lowerlegr', /^(upper|lower)legr$/]]) {
    const skin = [];
    for (const k of new Set([...body, ...legParts])) if (k % 3 === 0 && share(k, re) > 0.5) skin.push(k);
    back.push({ top, low, skin });
  }
  // The trunk, in slabs across the spine and the chest: how far it goes either way.
  const trunk = [];
  for (const n of ['hips', 'spine', 'chest']) {
    const o = bones.find((b) => b.name === n);
    const inv = m.skeleton.boneInverses[bones.indexOf(o)];
    const pts = body.filter((k) => share(k, new RegExp(`^${n}$`)) > 0.5).map((k) => P(k).applyMatrix4(inv));
    if (pts.length < 12) continue;
    const [lo, hi] = [Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.y))];
    for (let k = 0; k < 4; k++) {
      const [y0, y1] = [lo + ((hi - lo) * k) / 4, lo + ((hi - lo) * (k + 1)) / 4];
      const at = pts.filter((p) => p.y >= y0 - (hi - lo) * 0.06 && p.y <= y1 + (hi - lo) * 0.06);
      if (at.length < 6) continue;
      const xs = at.map((p) => p.x).sort((x, y) => x - y);
      const zs = at.map((p) => p.z).sort((x, y) => x - y);
      const pick = (a, f) => a[Math.round((a.length - 1) * f)];
      const [x0, x1, z0, z1] = [pick(xs, 0.06), pick(xs, 0.94), pick(zs, 0.06), pick(zs, 0.94)];
      trunk.push({ bone: o, lo: y0, hi: y1, x: (x0 + x1) / 2, z: (z0 + z1) / 2, rx: (x1 - x0) / 2 || 1e-3, rz: (z1 - z0) / 2 || 1e-3, size: gauge.body.scale.y * gauge.root.scale.y, inv: new THREE.Matrix4() });
    }
  }
  // How thick each part of a leg is, and how big a head: what a thing in his hand might be inside of.
  const thick = {};
  for (const s of ['l', 'r'])
    for (const [top, low] of [['upperleg', 'lowerleg'], ['lowerleg', 'foot']]) {
      const [a, b] = [jointAt(top + s), jointAt(low + s)];
      const far = legParts.filter((k) => share(k, new RegExp(`^${top}${s}$`)) > 0.6).map((k) => {
        const p = P(k).sub(a);
        return p.addScaledVector(b.clone().sub(a), -p.dot(b.clone().sub(a)) / a.distanceToSquared(b)).length();
      }).sort((x, y) => x - y);
      if (far.length) thick[top + s] = (far[Math.floor(far.length * 0.7)] * gauge.long) / (jointAt('upperlegl').distanceTo(jointAt('lowerlegl')) + jointAt('lowerlegl').distanceTo(jointAt('footl')));
    }
  let skull = null;
  {
    const o = bones.find((b) => b.name === 'head');
    const inv = m.skeleton.boneInverses[bones.indexOf(o)];
    const box = new THREE.Box3();
    let k0 = 0;
    for (const p of g.userData.parts) {
      if (/Head$/i.test(p.name)) for (let k = k0; k < k0 + p.count; k++) box.expandByPoint(P(k).applyMatrix4(inv));
      k0 += p.count;
    }
    if (!box.isEmpty()) skull = { bone: o, mid: box.getCenter(new THREE.Vector3()), half: box.getSize(new THREE.Vector3()).multiplyScalar(0.5), inv: new THREE.Matrix4() };
  }
  // Every so many edges, over the whole of it.
  const edges = [];
  const long = [];
  const floor = [];
  // (A skin's own numbers are in units of its own: how many of ours to one of them.)
  const scale = gauge.long / (jointAt('upperlegl').distanceTo(jointAt('lowerlegl')) + jointAt('lowerlegl').distanceTo(jointAt('footl')));
  const loose = new Set(body.filter((k) => P(k).y < hipY + (chestY - hipY) * 0.2));
  const heads = new RegExp('^(head|hand[lr]|toes[lr])$');
  for (let k = 0; k + 2 < pos.count; k += 3)
    for (const [a, b] of [[k, k + 1], [k + 1, k + 2], [k + 2, k]]) {
      if (share(a, heads) > 0.95 && share(b, heads) > 0.95) continue;
      edges.push(a, b);
      long.push(P(a).distanceTo(P(b)) * scale);
      // (Cloth has some give in it, and a stride is a stride: a short thread of a skirt's hem may be drawn out a good way.)
      floor.push(loose.has(a) && loose.has(b) ? 0.09 : 0.03);
    }
  // What's body, for an arm to be in; and so many places on each arm.
  const most = (k) => {
    let j = 0;
    for (let c = 1; c < 4; c++) if (sw.getComponent(k, c) > sw.getComponent(k, j)) j = c;
    return bones[si.getComponent(k, j)].name;
  };
  const [flesh, limbs] = [/^(hips|spine|chest|skirt|hem)/, /^(upperleg|lowerleg|foot|toes)/].map((of) => {
    const all = [];
    for (let k = 0; k + 2 < pos.count; k += 3) if (of.test(most(k))) all.push(k, k + 1, k + 2);
    return Object.assign(all, { box: new THREE.Box3() });
  });
  const arms = ['l', 'r'].map((s) => {
    const all = [];
    for (let k = 0; k < pos.count; k++) if (new RegExp(`^(lowerarm|wrist|hand)${s}$`).test(most(k))) all.push(k);
    const every = Math.max(1, Math.ceil(all.length / 40));
    return all.filter((_, k) => k % every === 0);
  });
  const used = new Set([...flesh, ...limbs, ...arms.flat(), ...edges, ...cloth, ...legs.flatMap((l) => l.skin), ...back.flatMap((l) => l.skin)]);
  const partOf = (k) => {
    for (const p of g.userData.parts) if ((k -= p.count) < 0) return p.name;
    return '';
  };
  const usual = long.slice().sort((x, y) => x - y)[long.length >> 1];
  return { usual, legs, back, cloth, flesh, limbs, arms, trunk, thick, skull, edges, rest: long, floor, used: [...used], partOf };
}

// ---------------------------------------------------------------------------------------------------------------
const bodies = bodiesOf(W, scene);
const wantBodies = Object.keys(bodies).filter((n) => !ONLY || ONLY.some((o) => n === o || (o.endsWith('*') && n.startsWith(o.slice(0, -1)))));
const wantDeeds = arg('do')?.split(',');
const STEP = 1 / 60;
const SKIN_EVERY = +(arg('skin') ?? 6);
const results = {};
const clips = library.map((c) => c.name).filter((n) => !/_Pose$|Spawn_Air/.test(n));
/** What a small skeleton's ankles and the balls of its feet stand at, for its size: every figure's soles are as they were made. */
const flatOf = (name) => {
  const g = models.modelNow(name).scene;
  g.updateMatrixWorld(true);
  const y = (n) => new THREE.Vector3().setFromMatrixPosition(g.getObjectByName(n).matrixWorld).y;
  return { ankle: y('footl'), ball: g.getObjectByName('toesl') ? y('toesl') : 0 };
};
const modelOf = (kind, opts) => opts.outfit ?? characters.rosterModel(undefined, kind);
const began = Date.now();
for (const n of wantBodies) {
  const [kind, opts] = bodies[n];
  const make = () => characters.makeCharacter(kind, { ...opts, seed: 0.3 });
  let ch = make();
  if (!ch) {
    console.log(`${n}: no such body`);
    continue;
  }
  const weapon = n.startsWith('arms.') ? n.slice(5) : opts.weapon === 'staff' && opts.staff === 'wand' ? 'wand' : (opts.weapon ?? 'none');
  const all = deedsOf(W, clips, kind === 'mage' ? weapon : 'none');
  const out = (results[n] = {});
  for (const [name, deed] of Object.entries(all)) {
    if (wantDeeds && !wantDeeds.some((o) => name === o || (o.endsWith('*') && name.startsWith(o.slice(0, -1))))) continue;
    // (Each begun afresh, so that nothing's left over from the last.)
    ch = make();
    const d = new Driven(W, ch, kind !== 'mage', paceOf(n, kind));
    const gauge = new Gauge(W, ch, kind, opts);
    const f = flatOf(modelOf(kind, opts));
    const s = ch.root.scale.y * gauge.body.scale.y;
    gauge.stood({ ankle: (f.ankle * s) / gauge.long, ball: (f.ball * s) / gauge.long });
    gauge.begin(deed.way, name);
    const end = deed.line[deed.line.length - 1][0];
    const due = [...(deed.on ?? [])];
    for (let i = 0, t = 0; t < end; i++, t += STEP) {
      while (due[0] && t >= due[0][0]) due.shift()[1](d);
      d.step(toldAt(deed.line, t), STEP);
      if (t > 0.05) gauge.frame(d, t, STEP, end);
      if (SKIN_EVERY && i % SKIN_EVERY === 0 && t > 0.05) gauge.skin(t);
    }
    out[name] = Object.fromEntries(Object.entries(gauge.seen).map(([k, x]) => [k, [+x.most.toFixed(3), +x.at.toFixed(2), ...(x.where ? [x.where] : [])]]));
  }
  if (!arg('quiet')) process.stderr.write(`${n} ${((Date.now() - began) / 1000).toFixed(0)}s\n`);
}
if (arg('json') === '-') {
  process.stdout.write(JSON.stringify(results));
  process.exit();
}
if (arg('json')) writeFileSync(arg('json'), JSON.stringify(results));

// The worst of each, and how many are over.
const say = [];
for (const [fault, { most, says }] of Object.entries(FAULTS)) {
  const all = [];
  for (const [b, r] of Object.entries(results)) for (const [d, x] of Object.entries(r)) if (x[fault]) all.push([x[fault][0], b, d, x[fault][1], x[fault][2] ?? '']);
  if (!all.length) continue;
  all.sort((a, b) => b[0] - a[0]);
  const over = all.filter((a) => a[0] > most);
  say.push(`${fault.padEnd(7)} ${String(over.length).padStart(6)} of ${all.length} over ${most}: ${says}`);
  for (const [x, b, d, t, where] of all.slice(0, +(arg('top') ?? 6))) say.push(`          ${x > most ? '!' : ' '} ${x.toFixed(3).padStart(8)}  ${b} ${d} @${t} ${where}`);
}
console.log(say.join('\n'));
if (arg('matrix')) {
  writeFileSync(arg('matrix'), matrix(results, FAULTS, arg('looked') ? JSON.parse(readFileSync(arg('looked'), 'utf8')) : {}));
}

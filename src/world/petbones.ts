/* A pet's body, bent to its pose (petway.ts says what that is; scripts/rig-pets.py gave it its bones): each turn given in the
   animal's own terms, and its legs bent to reach where its feet are, so that it goes over the ground and not along it. */
import * as THREE from 'three';
import { atRest, BUILD, petPose, strideOf, type ActId, ACTS, type PetMoves, type PetPose, type Turn } from './petway';
import type { PetAge, PetKind } from '../engine/pets';

interface Joint {
  bone: THREE.Bone;
  up: Joint | null;
  /** Where it is at rest; from what it hangs on; which way it lies, and what it hangs on, the other way round. */
  at: THREE.Vector3;
  off: THREE.Vector3;
  lies: THREE.Quaternion;
  under: THREE.Quaternion;
  /** Now: turned from rest by this much, and where. */
  d: THREE.Quaternion;
  p: THREE.Vector3;
}
interface Leg {
  a: Joint;
  b: Joint;
  c: Joint;
  la: number;
  lb: number;
  pole: THREE.Vector3;
  ra: THREE.Quaternion;
  rb: THREE.Quaternion;
}

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const n1 = new THREE.Vector3();
const to = new THREE.Vector3();
const e1 = new THREE.Euler();
const q1 = new THREE.Quaternion();
const q2 = new THREE.Quaternion();
const m1 = new THREE.Matrix4();
function lie(along: THREE.Vector3, across: THREE.Vector3, out: THREE.Quaternion) {
  v3.crossVectors(along, across);
  return out.setFromRotationMatrix(m1.makeBasis(along, across, v3));
}
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));

/** What it's told, each frame. */
export interface PetTold {
  /** How fast it's going, and round to its left: metres, and radians, a second. */
  speed: number;
  turning: number;
  aloft?: number;
  look?: number;
  nod?: number;
}

export class PetBody {
  private joints: Record<string, Joint> = {};
  private legs: Record<string, Leg> = {};
  readonly moves: PetMoves = { clock: 0, phase: 0, speed: 0, turning: 0, aloft: 0, look: 0, nod: 0, act: null, t: 0 };
  private pose: PetPose = atRest();
  private was: PetPose = atRest();
  private from = 1;
  private hipsAt = new THREE.Vector3();
  private unit = 1;

  /** `root`: what its bones hang in, not yet moved from where they were made. `size`: how tall it stands. */
  constructor(readonly kind: PetKind, readonly age: PetAge, private whole: THREE.Object3D, bones: THREE.Bone[], private size: number) {
    for (const bone of bones) {
      const up = (bone.parent as THREE.Bone | null)?.isBone ? this.joints[bone.parent!.name] : null;
      const at = bone.getWorldPosition(new THREE.Vector3());
      this.joints[bone.name] = {
        bone, up, at,
        off: up ? at.clone().sub(up.at) : at.clone(),
        lies: bone.getWorldQuaternion(new THREE.Quaternion()),
        under: bone.parent!.getWorldQuaternion(new THREE.Quaternion()).invert(),
        d: new THREE.Quaternion(), p: at.clone(),
      };
    }
    const hips = this.joints.hips;
    if (hips) {
      this.hipsAt.copy(hips.bone.position);
      this.unit = hips.bone.parent!.getWorldScale(v1).x || 1;
    }
    for (const s of ['L', 'R']) {
      if (this.joints['fup' + s]) this.leg('fup' + s, 'flow' + s, 'fpaw' + s, new THREE.Vector3(0, 0, -1));
      if (this.joints['hup' + s]) this.leg('hup' + s, 'hlow' + s, 'hpaw' + s, new THREE.Vector3(0, 0, 1));
    }
  }

  private leg(a: string, b: string, c: string, pole: THREE.Vector3) {
    const [ja, jb, jc] = [this.joints[a], this.joints[b], this.joints[c]];
    const along = jc.at.clone().sub(ja.at).normalize();
    const bend = jb.at.clone().sub(ja.at);
    bend.addScaledVector(along, -bend.dot(along));
    if (bend.length() < 0.012) bend.copy(pole).addScaledVector(along, -pole.dot(along));
    bend.normalize();
    const n = new THREE.Vector3().crossVectors(along, bend).normalize();
    const da = jb.at.clone().sub(ja.at);
    const db = jc.at.clone().sub(jb.at);
    // (Which way a knee goes is as it was made: hinds forward, elbows back, whatever this one does.)
    this.legs[a] = { a: ja, b: jb, c: jc, la: da.length(), lb: db.length(), pole: bend.clone(), ra: lie(da.normalize(), n, new THREE.Quaternion()).invert(), rb: lie(db.normalize(), n, new THREE.Quaternion()).invert() };
  }

  /** Start on something (nothing: leave off). What it was doing runs into it. */
  act(id: ActId | null) {
    if (id === this.moves.act && (id === null || ACTS[id] === Infinity)) return;
    this.moves.act = id;
    this.moves.t = 0;
    this.blend();
  }
  private blend() {
    const [a, b] = [this.pose, this.was];
    this.was = a;
    this.pose = b;
    this.from = 0;
  }

  update(dt: number, told: PetTold) {
    const m = this.moves;
    m.clock += dt;
    const speed = told.speed / this.size;
    m.speed = damp(m.speed, speed, speed > m.speed ? 9 : 7, dt);
    m.turning = damp(m.turning, told.turning, 8, dt);
    m.aloft = damp(m.aloft, told.aloft ?? 0, 5, dt);
    m.look = damp(m.look, told.look ?? 0, 5, dt);
    m.nod = damp(m.nod, told.nod ?? 0, 5, dt);
    // (By the ground it's really covering: or its feet slide.)
    m.phase += (speed * dt) / strideOf(this.kind, m.speed);
    if (m.act) {
      m.t += dt;
      if (m.t >= ACTS[m.act]) {
        m.act = null;
        m.t = 0;
        this.blend();
      }
    }
    const p = petPose(this.kind, this.age, m, this.pose);
    if (this.from < 1) {
      this.from = Math.min(1, this.from + dt / 0.28);
      const k = 1 - this.from * this.from * (3 - 2 * this.from);
      mix(p, this.was, k);
    }
    this.bend(p);
  }

  private turn(name: string, [x, y, z]: Turn, over = 1) {
    const j = this.joints[name];
    if (!j) return;
    q1.setFromEuler(e1.set(x * over, y * over, z * over, 'YXZ'));
    if (j.up) {
      j.d.copy(j.up.d).multiply(q1);
      j.p.copy(j.off).applyQuaternion(j.up.d).add(j.up.p);
    } else j.d.copy(q1);
    j.bone.quaternion.copy(j.under).multiply(q1).multiply(j.lies);
  }
  private set(j: Joint, d: THREE.Quaternion) {
    j.d.copy(d);
    q2.copy(j.up!.d).invert().multiply(d);
    j.bone.quaternion.copy(j.under).multiply(q2).multiply(j.lies);
  }

  private bend(p: PetPose) {
    const { hips } = this.joints;
    if (!hips) {
      // (No bones: all of it, about its middle.)
      this.whole.position.set(0, p.up, p.ahead);
      this.whole.rotation.set(p.hips[0], p.hips[1], p.hips[2], 'YXZ');
      return;
    }
    hips.p.copy(hips.at).add(v1.set(0, p.up, p.ahead));
    hips.bone.position.copy(this.hipsAt).add(v1.applyQuaternion(hips.under).divideScalar(this.unit));
    this.turn('hips', p.hips);
    this.turn('spine', p.spine);
    this.turn('chest', p.chest);
    this.turn('neck', p.neck);
    this.turn('head', p.head);
    this.turn('tail1', p.tail);
    this.turn('tail2', p.curl);
    this.turn('tail3', p.curl);
    this.turn('gown', p.legL, 0.6);
    const back = p.ears;
    this.turn('earL', [-0.75 * back, 0, -0.12 * back]);
    this.turn('earR', [-0.75 * back, 0, 0.12 * back]);
    const other = (t: Turn): Turn => [t[0], -t[1], -t[2]];
    this.turn('wing1L', p.wing);
    this.turn('wing2L', p.tip);
    this.turn('wing1R', other(p.wing));
    this.turn('wing2R', other(p.tip));
    this.turn('armL', p.armL);
    this.turn('foreL', p.foreL);
    this.turn('armR', p.armR);
    this.turn('foreR', p.foreR);
    this.turn('legL', p.legL);
    this.turn('footL', p.shinL);
    this.turn('legR', p.legR);
    this.turn('footR', p.shinR);
    if (BUILD[this.kind] === 'walks') {
      this.reach('fupL', p.fl, p.toe[0]);
      this.reach('fupR', p.fr, p.toe[1]);
      this.reach('hupL', p.hl, p.toe[2]);
      this.reach('hupR', p.hr, p.toe[3]);
    }
  }

  /** A foot put `off` from where it stands, and its leg bent to it. */
  private reach(name: string, off: Turn, toe: number) {
    const { a, b, c, la, lb, pole, ra, rb } = this.legs[name];
    to.set(c.at.x + off[0], c.at.y + Math.max(-0.02, off[1]), c.at.z + off[2]);
    a.p.copy(a.off).applyQuaternion(a.up!.d).add(a.up!.p);
    const u = v1.subVectors(to, a.p);
    const far = Math.max(Math.abs(la - lb) + 0.004, Math.min((la + lb) * 0.998, u.length()));
    u.normalize();
    n1.crossVectors(u, pole).normalize();
    const out = v2.crossVectors(n1, u);
    const along = (la * la - lb * lb + far * far) / (2 * far);
    const h = Math.sqrt(Math.max(0, la * la - along * along));
    b.p.copy(a.p).addScaledVector(u, along).addScaledVector(out, h);
    c.p.copy(a.p).addScaledVector(u, far);
    this.set(a, lie(v1.subVectors(b.p, a.p).normalize(), n1, q1).multiply(ra));
    this.set(b, lie(v1.subVectors(c.p, b.p).normalize(), n1, q1).multiply(rb));
    this.set(c, q1.setFromEuler(e1.set(toe, 0, 0)));
  }

  /** Where its head is (its own measure): to be stroked, or to breathe from. */
  headAt(out: THREE.Vector3) {
    const h = this.joints.head;
    return h ? out.copy(h.p) : out.set(0, 0.12, 0.3);
  }
}

function mix(a: PetPose, b: PetPose, k: number) {
  for (const key of Object.keys(a) as (keyof PetPose)[]) {
    const [x, y] = [a[key], b[key]];
    if (typeof x === 'number') (a[key] as number) = x + ((y as number) - x) * k;
    else for (let i = 0; i < x.length; i++) x[i] += ((y as number[])[i] - x[i]) * k;
  }
}

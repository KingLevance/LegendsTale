/* Holdfast, Drakmoor's flail, as it looks in the hand: a short iron-bound haft, a length of the gate's own chain, and the ball
   on the end, with the swords and helmets of everybody it's beaten stuck to it. The chain's alive (see `liveFlail`): the ball
   hangs, drags along the ground behind you, and swings, and a blow says where it's to be. (What it does is in flailblows.ts;
   its special move, ironremembers.ts.) */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from './art';
import { BALL, BALL_GROWS, CHAIN_HANGS, IRON_MOST } from './flailblows';

/** Where a script has the ball: from its bearer's feet, the world's way round. (`gone`: the script's drawing one of its own.) */
export interface BallAt {
  x: number;
  y: number;
  z: number;
  gone?: boolean;
}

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
const once = <T,>(make: () => T) => {
  let made: T | null = null;
  return () => (made ??= make());
};

// ---------------------------------------------------------------------------------------------------------------------
// What's stuck to it.

/** A soldier's sword, a length of 1 from its point (at 0) to its pommel, along +y. */
export const swordGeo = once(() =>
  joined([
    tinted(new THREE.ConeGeometry(0.055, 0.16, 4).scale(1, 1, 0.34).rotateX(Math.PI).translate(0, 0.08, 0), '#d6dde6'),
    tinted(new THREE.BoxGeometry(0.078, 0.54, 0.026).translate(0, 0.43, 0), '#b9c2ce'),
    tinted(new THREE.BoxGeometry(0.018, 0.5, 0.034).translate(0, 0.45, 0), '#7f8894'),
    tinted(new THREE.BoxGeometry(0.3, 0.05, 0.06).translate(0, 0.725, 0), '#a5803e'),
    tinted(new THREE.CylinderGeometry(0.027, 0.027, 0.19, 6).translate(0, 0.84, 0), '#4a2f22'),
    tinted(new THREE.SphereGeometry(0.045, 6, 5).translate(0, 0.955, 0), '#a5803e'),
  ]),
);
/** ...and his helmet, a width of 1 across: its crown to +y, its face to +z. */
export const helmGeo = once(() =>
  joined([
    tinted(new THREE.SphereGeometry(0.5, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.3, 0), '#9aa4b2'),
    tinted(new THREE.CylinderGeometry(0.5, 0.46, 0.55, 12, 1, true).translate(0, 0.03, 0), '#8e98a6'),
    tinted(new THREE.TorusGeometry(0.485, 0.035, 5, 14).rotateX(Math.PI / 2).translate(0, -0.23, 0), '#5d6570'),
    tinted(new THREE.TorusGeometry(0.5, 0.035, 5, 14).rotateX(Math.PI / 2).translate(0, 0.3, 0), '#a5803e'),
    tinted(new THREE.BoxGeometry(0.62, 0.1, 0.12).translate(0, 0.16, 0.44), '#08090c'),
    tinted(new THREE.BoxGeometry(0.075, 0.42, 0.1).translate(0, -0.0, 0.485), '#a5803e'),
    tinted(new THREE.CylinderGeometry(0.52, 0.52, 0.07, 12, 1, false, -0.12, Math.PI + 0.24).rotateZ(Math.PI / 2).rotateY(0).scale(0.7, 1, 1).translate(0, 0.32, 0), '#6d1f1c'),
  ]),
);
/** The two lights in it, when it's looking at you. */
export const eyesGeo = once(() => joined([-1, 1].map((q) => new THREE.PlaneGeometry(0.17, 0.075).toNonIndexed().rotateY(q * 0.28).translate(q * 0.15, 0.16, 0.512))));
export const ironMat = once(() => paint('#ffffff', { vertexColors: true, shininess: 90, specular: '#5a6068', side: THREE.DoubleSide }));

const G = Math.PI * (3 - Math.sqrt(5));
const HUES = ['#ffffff', '#c9d2e0', '#e8d6b8', '#9fa8b8', '#d8dde6'].map((c) => new THREE.Color(c));
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Where the `i`th of `n` things is stuck to a ball of radius 1, and how: swords in by the point and lying over, helmets
    looking out. In the order they came: all over it from the start, and closer and closer together. */
export function stuck(kind: 'sword' | 'helm', i: number, n: number, size: number): THREE.Matrix4 {
  // (The spiral's places, taken in an order that jumps about it.)
  const step = Math.max(1, Math.round(n * 0.618));
  let s = step;
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
  while (gcd(s, n) !== 1) s++;
  const j = (i * s) % n;
  const [a, y] = [j * G + (kind === 'helm' ? 1.7 : 0), 1 - (2 * (j + 0.5)) / n];
  const r = Math.sqrt(1 - y * y);
  const out = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
  const side = new THREE.Vector3(0, 1, 0).cross(out);
  if (side.lengthSq() < 0.01) side.set(1, 0, 0);
  side.normalize().applyAxisAngle(out, hash(i + (kind === 'helm' ? 50 : 0)) * Math.PI * 2);
  const m = new THREE.Matrix4();
  const big = size * (0.85 + 0.3 * hash(i * 3 + 1));
  if (kind === 'sword') {
    const up = out.clone().multiplyScalar(0.3 + 0.65 * hash(i * 7)).add(side).normalize();
    const flat = new THREE.Vector3().crossVectors(up, out).normalize();
    m.makeBasis(flat.clone().multiplyScalar(big), up.clone().multiplyScalar(big), new THREE.Vector3().crossVectors(flat, up).multiplyScalar(big));
    m.setPosition(out.clone().multiplyScalar(0.97).addScaledVector(up, -0.16 * big));
  } else {
    const up = side.clone().addScaledVector(out, 0.35).normalize();
    const face = out.clone().addScaledVector(up, -out.dot(up)).normalize();
    m.makeBasis(new THREE.Vector3().crossVectors(up, face).multiplyScalar(big), up.clone().multiplyScalar(big), face.multiplyScalar(big));
    m.setPosition(out.clone().multiplyScalar(1 + 0.12 * big));
  }
  return m;
}

/** A ball's worth of them, to be shown so many at a time. */
export function hoard(swords: number, helms: number, sword: number, helm: number) {
  const blades = new THREE.InstancedMesh(swordGeo(), ironMat(), swords);
  const heads = new THREE.InstancedMesh(helmGeo(), ironMat(), helms);
  for (let i = 0; i < swords; i++) {
    blades.setMatrixAt(i, stuck('sword', i, swords, sword));
    blades.setColorAt(i, HUES[Math.floor(hash(i) * 5)]);
  }
  for (let i = 0; i < helms; i++) {
    heads.setMatrixAt(i, stuck('helm', i, helms, helm));
    heads.setColorAt(i, HUES[Math.floor(hash(i + 9) * 5)]);
  }
  for (const m of [blades, heads]) {
    m.castShadow = true;
    m.frustumCulled = false;
  }
  return { blades, heads };
}

// ---------------------------------------------------------------------------------------------------------------------
// The haft, and the ball itself.

const ring = (y: number, r: number, thick: number) => new THREE.TorusGeometry(r, thick, 6, 12).rotateX(Math.PI / 2).translate(0, y, 0);
/** How far up the haft that pin is. */
const PIN = 1.15;
const haftGeo = once(() =>
  joined([
    tinted(new THREE.CylinderGeometry(0.05, 0.056, 1.24, 9).translate(0, 0.3, 0), '#4b2f22'),
    tinted(new THREE.CylinderGeometry(0.064, 0.066, 0.46, 9), '#2a1c18'),
    ...[-0.18, -0.06, 0.06, 0.18].map((y) => tinted(ring(y, 0.064, 0.013), '#6e4a34')),
    ...[-0.3, 0.32, 0.56, 0.9].map((y) => tinted(ring(y, 0.062, 0.026), '#4c525c')),
    tinted(new THREE.CylinderGeometry(0.083, 0.07, 0.3, 8).translate(0, 0.78, 0), '#3b4048'),
    ...[0, 1, 2, 3].map((i) => tinted(new THREE.BoxGeometry(0.03, 0.62, 0.02).translate(0, 0.62, 0.062).rotateY((i * Math.PI) / 2 + 0.4), '#565d68')),
    // (What the chain's made fast to: a collar, a fork stood in it, and a pin through the fork.)
    tinted(new THREE.CylinderGeometry(0.108, 0.1, 0.075, 10).translate(0, 0.93, 0), '#c08a3a'),
    ...[-1, 1].map((q) => tinted(new THREE.BoxGeometry(0.042, 0.23, 0.13).translate(q * 0.088, 1.05, 0), '#7f8896')),
    ...[-1, 1].map((q) => tinted(new THREE.CylinderGeometry(0.065, 0.065, 0.042, 10).rotateZ(Math.PI / 2).translate(q * 0.088, 1.165, 0), '#7f8896')),
    tinted(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 8).rotateZ(Math.PI / 2).translate(0, PIN, 0), '#c08a3a'),
    ...[-1, 1].map((q) => tinted(new THREE.SphereGeometry(0.048, 8, 6).translate(q * 0.135, PIN, 0), '#e0ad55')),
    tinted(new THREE.SphereGeometry(0.08, 8, 6).scale(1, 0.8, 1).translate(0, -0.35, 0), '#3b4048'),
  ]),
);
/** The haft, built up from the grip; and the place at the top of it where the chain begins. */
export function flailHaft(trim: string): { g: THREE.Group; tip: THREE.Object3D } {
  const g = new THREE.Group();
  const body = new THREE.Mesh(haftGeo(), ironMat());
  body.castShadow = true;
  // (A rag of the king's own colour, knotted under the head.)
  const rag = new THREE.Mesh(ragGeo(), ragMat(trim));
  rag.castShadow = true;
  const tip = new THREE.Object3D();
  tip.position.y = PIN;
  g.add(body, rag, tip);
  return { g, tip };
}
const plain = (g: THREE.BufferGeometry) => {
  const o = g.toNonIndexed();
  o.computeVertexNormals();
  return o;
};
const ragGeo = once(() => joined([ring(0.44, 0.066, 0.032), new THREE.BoxGeometry(0.085, 0.4, 0.018).rotateZ(0.2).translate(0.1, 0.24, 0.05), new THREE.BoxGeometry(0.075, 0.3, 0.018).rotateZ(-0.05).translate(0.04, 0.28, 0.08)].map(plain)));
const rags = new Map<string, THREE.Material>();
const ragMat = (c: string) => rags.get(c) ?? rags.set(c, paint(c)).get(c)!;

/** Iron all over studs, a radius of 1 to the iron. */
const coreGeo = once(() => {
  const parts = [tinted(new THREE.IcosahedronGeometry(1, 2), '#5b626e')];
  const v = new THREE.Vector3();
  const q = new THREE.Quaternion();
  for (let i = 0; i < 26; i++) {
    const y = 1 - (2 * (i + 0.5)) / 26;
    const r = Math.sqrt(1 - y * y);
    v.set(Math.cos(i * G) * r, y, Math.sin(i * G) * r);
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
    const g = tinted(new THREE.ConeGeometry(0.17, 0.42, 5), '#99a2ae').applyQuaternion(q);
    parts.push(g.translate(v.x * 1.1, v.y * 1.1, v.z * 1.1));
  }
  return joined(parts);
});
/** Two bands round it that glow, and more the more it's got. */
const bandGeo = once(() => joined([new THREE.TorusGeometry(1.0, 0.045, 5, 30).toNonIndexed(), new THREE.TorusGeometry(1.0, 0.045, 5, 30).rotateY(Math.PI / 2).toNonIndexed()]));
const linkGeo = once(() => tinted(new THREE.TorusGeometry(0.08, 0.029, 6, 12).scale(1, 1.4, 1), '#7a818c'));

/** How big the ball is with so much on it. */
export const ballSize = (iron: number) => BALL + BALL_GROWS * Math.min(1, iron / IRON_MOST);

// ---------------------------------------------------------------------------------------------------------------------
// The two of them hung together, and alive.

const SHACKLE = 1.3;
const BRONZE = new THREE.Color(2.4, 1.25, 0.42);
const LINKS = 8;
const LONG = CHAIN_HANGS / LINKS;
/** (Paid out, for a blow: no more links than this.) */
const MOST = 72;
const STEP = 1 / 90;
const GRAVITY = 26;

const [a1, b1, c1, o1, h1, t1, u1] = Array.from({ length: 7 }, () => new THREE.Vector3());
const [q1, q2, turn] = Array.from({ length: 3 }, () => new THREE.Quaternion());
const [m1, inv] = [new THREE.Matrix4(), new THREE.Matrix4()];
const quarter = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
const s1 = new THREE.Vector3();

export interface LiveFlail {
  meshes: THREE.Object3D[];
  /** Where a blow has it, if one's being struck. */
  at: BallAt | null;
  /** How much is stuck to it; and whether it's put out of sight. */
  iron: number;
  hidden: boolean;
  /** How fast it's being dragged along the ground just now, and where (for the dust it raises). */
  drag: number;
  spot: THREE.Vector3;
  /** The top of the haft, that it all hangs from. */
  top: THREE.Vector3;
  update(dt: number): void;
}

/** The ball on its chain. Its links are weights on a string, the first held at the top of the haft and the ball the last and
    much the heaviest; so it hangs, lies on the ground when it's let to, and comes after you when you go. */
export function liveFlail(root: THREE.Group, tip: THREE.Object3D, glow: string, gild?: (o: THREE.Object3D) => void): LiveFlail {
  const links = new THREE.InstancedMesh(linkGeo(), ironMat(), MOST);
  links.frustumCulled = false;
  links.castShadow = true;
  for (let i = 0; i < MOST; i++) links.setColorAt(i, i ? HUES[0] : BRONZE);
  const ball = new THREE.Group();
  const core = new THREE.Mesh(coreGeo(), ironMat());
  core.castShadow = true;
  const band = new THREE.Mesh(bandGeo(), new THREE.MeshBasicMaterial({ color: glow }));
  const { blades, heads } = hoard(IRON_MOST, Math.round(IRON_MOST * 0.7), 1.25, 0.62);
  blades.count = heads.count = 0;
  ball.add(core, band, blades, heads);
  if (gild) for (const o of [links, core]) gild(o);
  root.add(links, ball);

  const p = Array.from({ length: LINKS + 1 }, () => new THREE.Vector3());
  const was = Array.from({ length: LINKS + 1 }, () => new THREE.Vector3());
  const drawn = new THREE.Vector3();
  const last = new THREE.Vector3();
  const spin = new THREE.Quaternion();
  let fresh = true;
  let left = 0;
  let own = 0; // (how far it's a script's, and not its own weight's: 0..1)
  let size = BALL;
  let shown = -1;
  const f: LiveFlail = {
    meshes: [links, core, blades, heads],
    at: null,
    iron: 0,
    hidden: false,
    drag: 0,
    spot: new THREE.Vector3(),
    top: new THREE.Vector3(),
    update(dt) {
      root.updateWorldMatrix(true, false);
      tip.updateWorldMatrix(true, false);
      const unit = root.matrixWorld.getMaxScaleOnAxis();
      o1.setFromMatrixPosition(root.matrixWorld);
      h1.setFromMatrixPosition(tip.matrixWorld);
      f.top.copy(h1);
      const n = Math.min(IRON_MOST, Math.max(0, Math.round(f.iron)));
      if (n !== shown) {
        shown = n;
        blades.count = n;
        heads.count = Math.round(n * 0.7);
        blades.visible = n > 0;
        heads.visible = heads.count > 0;
      }
      size += (ballSize(n) - size) * (fresh ? 1 : 1 - Math.exp(-dt * 6));
      const R = size * unit;
      // (Level enough to have ground under them, that is.)
      const floor = root.matrixWorld.elements[5] > 0.85 * unit ? o1.y : -1e6;
      if (fresh || p[LINKS].distanceToSquared(o1) > 40 * unit * unit) {
        for (let i = 0; i <= LINKS; i++) was[i].copy(p[i].copy(h1).setY(h1.y - i * LONG * unit * 0.6).addScaledVector(t1.set(root.matrixWorld.elements[8], 0, root.matrixWorld.elements[10]), 0.08 * i));
        last.copy(drawn.copy(p[LINKS]));
        left = 0;
      }
      left = Math.min(0.1, left + dt);
      while (left >= STEP) {
        left -= STEP;
        for (let i = 1; i <= LINKS; i++) {
          a1.subVectors(p[i], was[i]);
          // (On the ground it's dragged, not slid.)
          const low = p[i].y <= floor + (i === LINKS ? R : 0.05 * unit) + 0.01;
          a1.multiplyScalar(i === LINKS ? (low ? 0.86 : 0.992) : 0.97);
          if (a1.lengthSq() > 0.25 * unit * unit) a1.setLength(0.5 * unit);
          was[i].copy(p[i]);
          p[i].add(a1);
          p[i].y -= GRAVITY * unit * STEP * STEP;
        }
        p[0].copy(h1);
        for (let k = 0; k < 10; k++) {
          for (let i = 1; i <= LINKS; i++) {
            const len = (i === LINKS ? LONG * unit + R * 0.8 : LONG * unit);
            b1.subVectors(p[i], p[i - 1]);
            const d = b1.length() || 1e-6;
            if (d <= len) continue; // (a chain pulls; it doesn't push)
            b1.multiplyScalar((d - len) / d);
            // (Its bearer doesn't budge, and the ball hardly.)
            const heavy = i === LINKS ? 0.12 : 0.5;
            if (i === 1) p[1].sub(b1);
            else {
              p[i].addScaledVector(b1, -heavy);
              p[i - 1].addScaledVector(b1, 1 - heavy);
            }
          }
          // (Both ends are held: the last word's the hand's.)
          b1.subVectors(p[LINKS], h1);
          const far = CHAIN_HANGS * unit + R * 0.8;
          if (b1.lengthSq() > far * far) p[LINKS].copy(h1).add(b1.setLength(far));
          for (let i = 1; i <= LINKS; i++) p[i].y = Math.max(p[i].y, floor + (i === LINKS ? R : 0.05 * unit));
          // Never through the one who's carrying it.
          const ball = p[LINKS];
          const [dx, dz] = [ball.x - o1.x, ball.z - o1.z];
          const [d, clear] = [Math.hypot(dx, dz) || 0.01, R + 0.42 * unit];
          if (d < clear && ball.y < o1.y + 2.4 * unit) {
            ball.x = o1.x + (dx / d) * clear;
            ball.z = o1.z + (dz / d) * clear;
          }
        }
      }
      // Where a blow has it; and let go of again, over a moment.
      const to = f.at;
      own = to ? 1 : Math.max(0, own - dt * 5);
      if (to) {
        c1.set(o1.x + to.x, Math.max(o1.y + to.y, floor + R * 0.8), o1.z + to.z);
        drawn.lerp(c1, fresh ? 1 : 1 - Math.exp(-dt * 55));
        // (Its own weight comes along with it, so that it's near enough when it's let go.)
        const far = CHAIN_HANGS * unit + R * 0.8;
        b1.subVectors(drawn, h1);
        if (b1.length() > far) b1.setLength(far);
        for (let i = 1; i <= LINKS; i++) {
          p[i].copy(h1).addScaledVector(b1, i / LINKS);
          was[i].copy(p[i]);
        }
      } else drawn.lerp(p[LINKS], own > 0 ? 1 - Math.exp(-dt * 16) : 1);
      // It rolls the way it goes.
      a1.subVectors(drawn, last);
      const gone = a1.length();
      if (gone > 1e-4 && gone < 6) {
        t1.set(a1.z, 0, -a1.x);
        if (t1.lengthSq() > 1e-10) spin.premultiply(turn.setFromAxisAngle(t1.normalize(), Math.min(0.5, gone / R / 1.4)));
      }
      f.drag = !to && dt > 0 && drawn.y < floor + R + 0.06 ? Math.hypot(a1.x, a1.z) / dt : 0;
      f.spot.set(drawn.x, floor, drawn.z);
      last.copy(drawn);
      inv.copy(root.matrixWorld).invert();
      links.visible = !f.hidden && !to?.gone;
      ball.visible = links.visible;
      m1.compose(drawn, spin, u1.setScalar(R)).premultiply(inv);
      m1.decompose(ball.position, ball.quaternion, ball.scale);
      // The links: along the string it hangs by, or paid out straight to wherever it's been thrown.
      const reach = Math.max(0.01, drawn.distanceTo(h1) - R * 0.7);
      const loose = own <= 0;
      const count = loose ? LINKS * 2 : Math.min(MOST, Math.max(LINKS * 2, Math.round(reach / (0.17 * unit))));
      const at = (k: number, out: THREE.Vector3) => {
        if (loose) {
          const x = Math.min(LINKS - 1e-4, k * LINKS);
          const i = Math.floor(x);
          return out.lerpVectors(p[i], i === LINKS - 1 ? t1.lerpVectors(p[i], p[LINKS], LONG / (LONG + size * 0.8)) : p[i + 1], x - i);
        }
        out.lerpVectors(h1, drawn, (k * reach) / Math.max(reach, drawn.distanceTo(h1)));
        out.y -= Math.sin(k * Math.PI) * Math.max(0, CHAIN_HANGS * unit - reach) * 0.4;
        return out;
      };
      at(0, a1);
      // (The first of them's the shackle: half as big again, bronze, and hung on the pin, which goes through it side on.)
      at(1 / count, b1);
      c1.subVectors(b1, a1);
      if (c1.lengthSq() < 1e-9) c1.set(0, -1, 0);
      c1.normalize();
      t1.setFromMatrixColumn(tip.matrixWorld, 0).normalize();
      t1.addScaledVector(c1, -t1.dot(c1));
      if (t1.lengthSq() < 0.01) t1.set(c1.y, -c1.x, 0.1).addScaledVector(c1, -(0.1 * c1.z));
      t1.normalize();
      m1.makeBasis(u1.crossVectors(c1, t1), c1, t1);
      q1.setFromRotationMatrix(m1);
      for (let i = 0; i < count; i++) {
        at((i + 1) / count, b1);
        u1.subVectors(b1, a1);
        if (u1.lengthSq() < 1e-9) u1.set(0, -1, 0);
        u1.normalize();
        q1.premultiply(turn.setFromUnitVectors(c1, u1));
        c1.copy(u1);
        const long = Math.max(0.6, a1.distanceTo(b1) / (0.165 * unit));
        if (i === 0) m1.compose(u1.copy(a1).addScaledVector(c1, 0.075 * unit), q1, s1.setScalar(unit * SHACKLE)).premultiply(inv);
        else m1.compose(u1.addVectors(a1, b1).multiplyScalar(0.5), i % 2 ? q2.copy(q1).multiply(quarter) : q1, s1.set(unit, unit * Math.min(1.7, long), unit)).premultiply(inv);
        // (The next of them hangs from the far end of the shackle: none drawn in the middle of it.)
        if (i && u1.distanceToSquared(h1) < (0.16 * unit) ** 2) m1.makeScale(0, 0, 0);
        links.setMatrixAt(i, m1);
        a1.copy(b1);
      }
      links.count = count;
      links.instanceMatrix.needsUpdate = true;
      fresh = false;
    },
  };
  return f;
}

// ---------------------------------------------------------------------------------------------------------------------
// The gate it was hung on.

/** How far up it goes when it's let go. */
export const GATE_UP = 6.2;
/** Drakmoor's gate, shut: iron bars with their points in the ground, and the chains it goes up by. (0,0,0): the middle of its foot. */
export function ironGate(): THREE.Group {
  const [W, H] = [4, 8];
  const parts: THREE.BufferGeometry[] = [];
  for (let i = -4; i <= 4; i++) {
    const x = (i / 4) * W;
    parts.push(tinted(new THREE.BoxGeometry(0.24, H - 0.5, 0.24).translate(x, H / 2 + 0.25, 0), '#59606c'));
    parts.push(tinted(new THREE.ConeGeometry(0.2, 0.6, 4).rotateX(Math.PI).translate(x, 0.25, 0), '#8f98a6'));
  }
  for (const y of [1.3, 3, 4.7, 6.4, 7.9]) {
    parts.push(tinted(new THREE.BoxGeometry(W * 2 + 0.3, 0.32, 0.36).translate(0, y, 0), '#474d58'));
    for (let i = -4; i <= 4; i++) parts.push(tinted(new THREE.SphereGeometry(0.13, 6, 4).translate((i / 4) * W, y, 0.2), '#a5803e'));
  }
  // (And the two chains, up into the arch.)
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) parts.push(tinted(new THREE.TorusGeometry(0.2, 0.065, 5, 10).scale(0.7, 1, 1).rotateY(i % 2 ? Math.PI / 2 : 0).translate(s * 2, 1.4 + i * 0.3, 0.42), '#7d8694'));
  const mesh = new THREE.Mesh(joined(parts), ironMat());
  mesh.castShadow = mesh.receiveShadow = true;
  return new THREE.Group().add(mesh);
}

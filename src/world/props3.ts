/* The largest things the stage is asked for (see cutscene.ts and props2.ts): a spirit warrior as tall as a tower (one
   of the game's own figures, drawn as light and played through its own clips), an eye opening in the sky, and a beast
   of many tails standing on the horizon. Each is posed afresh every frame from its CutProp. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeCharacter } from './characters';
import type { PropKind } from './cutaway';
import { CardSprite } from './fxkit';
import type { Lent, Look } from './props2';
import { lookFor4 } from './props4';

const UP = new THREE.Vector3(0, 1, 0);
const WHITE = new THREE.Color('#ffffff');
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const q1 = new THREE.Quaternion();
const m4 = new THREE.Matrix4();
const one = new THREE.Vector3(1, 1, 1);
const v3 = new THREE.Vector3();
const v4 = new THREE.Vector3();
const v5 = new THREE.Vector3();
const Z1 = new THREE.Vector3(0, 0, 1);

/** The lie of the land, for what must follow it (set by the stage each frame: see CutStage.update). */
export const terrain = { at: (_x: number, _z: number): number => 0 };

export function lookFor3(kind: PropKind, lent: Lent): Look | null {
  if (kind === 'giant') return giant();
  if (kind === 'eye') return skyEye();
  if (kind === 'behemoth') return behemoth(lent);
  if (kind === 'serpent') return dragon();
  if (kind === 'pool') return pool();
  return lookFor4(kind, lent);
}

// ---------------------------------------------------------------------------------------------------------------------
// The spirit warrior.

/** Light with a body: faint where it faces you, bright at its edges, so a figure reads as a shell of fire. */
export function ghostMat() {
  const uCol = { value: new THREE.Color('#b06aff') };
  const uA = { value: 1 };
  const mat = new THREE.MeshPhongMaterial({ transparent: true, depthWrite: false, fog: false });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGhost = uCol;
    shader.uniforms.uGhostA = uA;
    shader.fragmentShader =
      'uniform vec3 uGhost;\nuniform float uGhostA;\n' +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\n  float gEdge = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 1.5);\n  gl_FragColor = vec4(mix(uGhost * 0.55, uGhost + vec3(0.55), gEdge), (0.34 + 0.66 * gEdge) * uGhostA);',
      );
  };
  mat.customProgramCacheKey = () => 'ghost';
  return { mat, uCol, uA };
}

/** What the warrior does, by the prop's `h`: stand, draw its bow, loose, raise an arm, bring both down, thrust. */
const DEEDS: ([string, number] | null)[] = [null, ['Ranged_Bow_Draw', 0.9], ['Ranged_Bow_Release', 0.35], ['Spellcast_Raise', 0.8], ['2H_Melee_Attack_Chop', 0.7], ['Spellcast_Shoot', 0.5]];
const GIANT_TALL = 2.3;

function giant(): Look {
  const g = new THREE.Group();
  const { mat, uCol, uA } = ghostMat();
  const ch = makeCharacter('mage', { weapon: 'bow', outfit: 'knight' });
  if (ch) {
    ch.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.material = mat;
        m.castShadow = m.receiveShadow = false;
        m.frustumCulled = false;
        m.renderOrder = 4;
      } else if ((o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite || (o as THREE.Light).isLight) o.visible = false;
    });
    g.add(ch.root);
  }
  const head = ch?.root.getObjectByName('head');
  const eyes = [new CardSprite(), new CardSprite()];
  const wash = new CardSprite();
  for (const e of [...eyes, wash]) g.add(e.mesh);
  let deed = -1;
  let last = -1;
  return {
    obj: g,
    pose(pr, t, camera, cut) {
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      const yaw = Math.hypot(dx, dz) > 1e-2 ? Math.atan2(dx, dz) : cut.yaw;
      const S = pr.r / GIANT_TALL;
      uCol.value.set(pr.color);
      uA.value = pr.a;
      if (ch) {
        // (Not shown last frame: it starts over.)
        const fresh = last < 0 || t < last || t - last > 0.4;
        const dt = fresh ? 0 : t - last;
        if (fresh) {
          deed = -1;
          ch.release();
        }
        const want = Math.round(pr.h);
        if (want !== deed) {
          deed = want;
          const d = DEEDS[want];
          if (d) ch.whole(d[0], d[1], true);
          else ch.release();
        }
        ch.root.position.set(pr.x, pr.y, pr.z);
        ch.root.rotation.y = yaw;
        ch.root.scale.setScalar(S);
        ch.locomote(0, false);
        ch.update(dt);
      }
      last = t;
      // Its eyes burn: two glints in the face, wherever the head is now.
      if (head) {
        g.updateMatrixWorld(true);
        head.getWorldPosition(v1);
      } else v1.set(pr.x, pr.y + pr.r * 0.74, pr.z);
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1;
        eyes[i].show('flare', v1.x + fx * pr.r * 0.125 + fz * s * pr.r * 0.055, v1.y + pr.r * 0.085, v1.z + fz * pr.r * 0.125 - fx * s * pr.r * 0.055, pr.r * 0.16, '#fff2b0', pr.a, camera, { hot: 1 });
      }
      wash.show('light', pr.x, pr.y + pr.r * 0.5, pr.z, pr.r * 1.5, pr.color, pr.a * 0.22, camera, { hot: 0.2 });
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The eye in the sky.

const DISC = new THREE.CircleGeometry(1, 40);
/** Everything black in the eye: its rim, two rings, a slit of a pupil and a wheel of teeth pointing in at it. */
const EYE_INK = (() => {
  const parts: THREE.BufferGeometry[] = [new THREE.RingGeometry(0.86, 1.02, 48), new THREE.RingGeometry(0.6, 0.635, 48), new THREE.RingGeometry(0.36, 0.385, 40), new THREE.CircleGeometry(1, 24).scale(0.1, 0.3, 1)];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const tooth = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.055, 0.62, 0), new THREE.Vector3(0.055, 0.62, 0), new THREE.Vector3(0, 0.44, 0)]);
    tooth.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
    tooth.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));
    parts.push(tooth.rotateZ(a));
  }
  return mergeGeometries(parts.map((p) => p.toNonIndexed()))!;
})();
const EYE_GLOW = new THREE.RingGeometry(0.1, 0.36, 40);
/** A great eye, `r` across, turned to whoever looks at it: a slit when `h` is 0, wide open at 1. */
function skyEye(): Look {
  const g = new THREE.Group();
  const flat = (color: string, add = false) => new THREE.MeshBasicMaterial({ color, fog: false, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  const ballMat = flat('#c0101c');
  const inkMat = flat('#0a0206');
  const glowMat = flat('#ff7a30', true);
  const ball = new THREE.Mesh(DISC, ballMat);
  const ink = new THREE.Mesh(EYE_INK, inkMat);
  const glow = new THREE.Mesh(EYE_GLOW, glowMat);
  [ball, glow, ink].forEach((m, i) => {
    m.renderOrder = 6 + i;
    m.frustumCulled = false;
  });
  const face = new THREE.Group();
  face.add(ball, glow, ink);
  const halo = new CardSprite();
  g.add(face, halo.mesh);
  const deep = new THREE.Color();
  return {
    obj: g,
    pose(pr, t, camera) {
      const open = Math.max(0.02, Math.min(1, pr.h));
      face.position.set(pr.x, pr.y, pr.z);
      face.quaternion.copy(camera.quaternion);
      face.scale.set(pr.r, pr.r * open, pr.r);
      ink.rotation.z = t * 0.35;
      ballMat.color.set(pr.color).lerp(deep.set('#3a0008'), 0.25 + 0.1 * Math.sin(t * 5));
      ballMat.opacity = inkMat.opacity = pr.a;
      glowMat.opacity = pr.a * (0.7 + 0.3 * Math.sin(t * 9));
      halo.show('light', pr.x, pr.y, pr.z, pr.r * 3.4, pr.color, pr.a * 0.5 * open, camera, { hot: 0.3 });
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The beast of many tails.

/** Its body, one unit tall, facing +z: a hunched back higher than its head, a low heavy skull with a jaw, arms planted
    wide in front, a ridge of spines down the back. Seen dark against the sky, so its outline is everything. */
const HULK = (() => {
  const parts: THREE.BufferGeometry[] = [];
  const at = (geo: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => parts.push(geo.scale(sx, sy, sz).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz))).translate(x, y, z));
  at(new THREE.SphereGeometry(0.34, 10, 8), 0, 0.36, -0.08, 0, 0, 1.25, 1, 1.2);
  at(new THREE.SphereGeometry(0.27, 10, 8), 0, 0.66, 0.02, 0, 0, 1.2, 0.95, 1);
  at(new THREE.SphereGeometry(0.17, 9, 7), 0, 0.6, 0.33, 0, 0, 1.1, 0.85, 1.25);
  at(new THREE.ConeGeometry(0.12, 0.3, 6), 0, 0.5, 0.47, Math.PI / 2 + 0.35, 0, 1.2, 1, 0.7);
  for (const s of [1, -1]) {
    at(new THREE.ConeGeometry(0.045, 0.34, 5).translate(0, 0.17, 0), s * 0.11, 0.7, 0.28, -0.7, -s * 0.5);
    at(new THREE.SphereGeometry(0.13, 7, 6), s * 0.36, 0.62, 0.1);
    at(new THREE.CylinderGeometry(0.1, 0.075, 0.7, 6).translate(0, -0.35, 0), s * 0.38, 0.62, 0.1, 0.5, s * 0.22);
    at(new THREE.SphereGeometry(0.1, 6, 5), s * 0.52, 0.04, 0.44, 0, 0, 1.2, 0.6, 1.5);
  }
  for (let i = 0; i < 7; i++) at(new THREE.ConeGeometry(0.06 - i * 0.004, 0.3 - i * 0.02, 5).translate(0, 0.14, 0), 0, 0.88 - i * 0.075, -0.04 - i * 0.07, -0.5 - i * 0.14, (i % 2 ? 1 : -1) * 0.12);
  return mergeGeometries(parts.map((p) => p.toNonIndexed()))!;
})();
const TAILS = 9;
const TAIL_LINKS = 16;
const TAIL_BALL = new THREE.SphereGeometry(1, 7, 5);

/** The beast: `r` tall, standing on (x,y,z), looking toward (tx,tz). Its one eye and the light at its edges are
    `color`; `h` is how wide its tails are thrown (0: folded behind it, 1: fanned across the sky). */
function behemoth(lent: Lent): Look {
  const g = new THREE.Group();
  const dark = new THREE.MeshBasicMaterial({ color: '#120c18', fog: false, transparent: true });
  const rimMat = lent.softMat(1, 2.2);
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true });
  const body = new THREE.Group();
  const hulk = new THREE.Mesh(HULK, dark);
  const rim = new THREE.Mesh(HULK, rimMat);
  rim.scale.setScalar(1.03);
  rim.renderOrder = 4;
  const eye = new THREE.Mesh(TAIL_BALL, eyeMat);
  eye.position.set(0, 0.63, 0.5);
  eye.scale.set(0.075, 0.06, 0.03);
  const tails = new THREE.InstancedMesh(TAIL_BALL, dark, TAILS * TAIL_LINKS);
  tails.frustumCulled = hulk.frustumCulled = rim.frustumCulled = false;
  body.add(hulk, rim, eye, tails);
  const burn = new CardSprite();
  g.add(body, burn.mesh);
  return {
    obj: g,
    pose(pr, t, camera, cut) {
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      const yaw = Math.hypot(dx, dz) > 1e-2 ? Math.atan2(dx, dz) : cut.yaw;
      body.position.set(pr.x, pr.y, pr.z);
      body.rotation.set(0.04 * Math.sin(t * 0.9), yaw, 0, 'YXZ');
      body.scale.setScalar(pr.r);
      const fan = Math.max(0, Math.min(1, pr.h));
      let n = 0;
      const tailAt = (i: number, u: number, out: THREE.Vector3) => {
        // Each tail leaves the back low, climbs, and curls over at its end; the fan is widest in the middle tails.
        const side = (i / (TAILS - 1) - 0.5) * 2;
        const spread = side * (0.35 + 1.05 * fan);
        const sway = Math.sin(t * (1.1 + i * 0.13) + i * 2.1) * 0.16;
        const reach = u * (1.05 + 0.25 * Math.cos(side * 1.4));
        const a = spread + sway * u + 0.35 * u * u * Math.sign(side || 1);
        const up = Math.sin(u * 2.0) * (0.75 + 0.5 * fan) * (1 - 0.3 * Math.abs(side)) + 0.1 * Math.sin(t * 2 + u * 5 + i) * u;
        return out.set(Math.sin(a) * reach * 0.95, 0.3 + up, -0.3 - Math.cos(a) * reach * 0.55);
      };
      for (let i = 0; i < TAILS; i++) {
        for (let k = 0; k < TAIL_LINKS; k++) {
          const u = k / (TAIL_LINKS - 1);
          tailAt(i, u, v1);
          tailAt(i, u + 1 / (TAIL_LINKS - 1), v3);
          v3.sub(v1);
          const len = v3.length();
          const w = 0.085 * (1 - u * 0.78);
          m4.compose(v1, q1.setFromUnitVectors(Z1, v3.divideScalar(len || 1)), one.set(w, w, Math.max(w, len * 0.8)));
          tails.setMatrixAt(n++, m4);
        }
      }
      tails.instanceMatrix.needsUpdate = true;
      dark.opacity = pr.a;
      lent.setSoft(rimMat, pr.color, pr.a * 0.55);
      eyeMat.color.set(pr.color).lerp(WHITE, 0.35 + 0.25 * Math.sin(t * 7));
      eyeMat.opacity = pr.a;
      v2.set(0, 0.63, 0.52).multiplyScalar(pr.r).applyAxisAngle(UP, yaw);
      burn.show('flare', pr.x + v2.x, pr.y + v2.y, pr.z + v2.z, pr.r * 0.42, pr.color, pr.a, camera, { hot: 0.7 });
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// The dragon (the 'serpent' prop).

const SEGS = 40;
const SEG = new THREE.SphereGeometry(1, 10, 7);
const FIN = new THREE.ConeGeometry(0.5, 1, 4).translate(0, 0.5, 0);
const put = (geo: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) => geo.scale(sx, sy, sz).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz))).translate(x, y, z).toNonIndexed();
/** Its head, looking along +z, about one unit to the back of the skull: the skull and upper jaw... */
const HEAD_SOLID = mergeGeometries([
  put(new THREE.SphereGeometry(1, 10, 8), 0, 0, 0, 0, 0, 1, 0.85, 1.25),
  put(new THREE.ConeGeometry(0.66, 2.3, 6), 0, 0.02, 1.7, Math.PI / 2, 0, 1, 1, 0.55),
  put(new THREE.SphereGeometry(0.34, 6, 5), 0.5, 0.5, 0.6, 0, 0, 1, 0.7, 1.5),
  put(new THREE.SphereGeometry(0.34, 6, 5), -0.5, 0.5, 0.6, 0, 0, 1, 0.7, 1.5),
])!;
/** ...the lower jaw (hinged, so apart)... */
const HEAD_JAW = put(new THREE.ConeGeometry(0.56, 2.0, 6), 0, -0.1, 1.05, Math.PI / 2, 0, 1, 1, 0.42);
/** ...horns swept back, a mane of fins down the neck, and whiskers trailing from the snout... */
const HEAD_TRIM = mergeGeometries([
  ...[1, -1].flatMap((s) => [
    put(new THREE.ConeGeometry(0.17, 2.6, 5).translate(0, 1.3, 0), s * 0.5, 0.55, -0.2, -1.2, -s * 0.3),
    put(new THREE.ConeGeometry(0.11, 1.2, 5).translate(0, 0.6, 0), s * 0.72, 0.3, 0.1, -1.0, -s * 0.9),
    put(new THREE.ConeGeometry(0.05, 2.6, 4).translate(0, 1.3, 0), s * 0.5, -0.05, 2.3, -1.9, -s * 0.7),
  ]),
  ...[0, 1, 2, 3].map((i) => put(new THREE.ConeGeometry(0.3, 1.3 - i * 0.12, 4).translate(0, 0.6, 0), 0, 0.7 - i * 0.05, -0.5 - i * 0.42, -0.95, 0, 0.35, 1, 1)),
])!;
/** ...and what shines: its eyes and its teeth. */
const HEAD_BRIGHT = mergeGeometries([
  ...[1, -1].flatMap((s) => [
    put(new THREE.SphereGeometry(0.19, 7, 5), s * 0.56, 0.36, 0.78, 0, 0, 1, 0.7, 1.4),
    put(new THREE.ConeGeometry(0.1, 0.62, 4), s * 0.3, -0.5, 2.45, Math.PI, 0),
    put(new THREE.ConeGeometry(0.07, 0.4, 4), s * 0.4, -0.4, 1.9, Math.PI, 0),
    put(new THREE.ConeGeometry(0.07, 0.36, 4), s * 0.46, -0.36, 1.4, Math.PI, 0),
  ]),
])!;

/** A dragon, of water or of lightning: its tail at (x,y,z), its head at (tx,ty,tz), its body thrown up `h` in the
    middle and winding like a corkscrew along the way; `r` is how thick it is at the shoulders. */
function dragon(): Look {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#000000', transparent: true, fog: false });
  const trimMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#000000', transparent: true, fog: false, flatShading: true });
  const brightMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false });
  const body = new THREE.InstancedMesh(SEG, bodyMat, SEGS);
  const fins = new THREE.InstancedMesh(FIN, trimMat, SEGS);
  body.frustumCulled = fins.frustumCulled = false;
  const head = new THREE.Group();
  const hinge = new THREE.Group();
  hinge.position.set(0, -0.3, 0.25);
  hinge.add(new THREE.Mesh(HEAD_JAW, bodyMat));
  head.add(new THREE.Mesh(HEAD_SOLID, bodyMat), new THREE.Mesh(HEAD_TRIM, trimMat), new THREE.Mesh(HEAD_BRIGHT, brightMat), hinge);
  head.traverse((o) => (o.frustumCulled = false));
  const wash = new CardSprite();
  g.add(body, fins, head, wash.mesh);
  const pts: THREE.Vector3[] = Array.from({ length: SEGS + 1 }, () => new THREE.Vector3());
  const tint = new THREE.Color();
  return {
    obj: g,
    pose(pr, t, camera) {
      // The line it lies along: an arc from tail to head, and round that a corkscrew that dies away at both ends.
      const mx = (pr.x + pr.tx) / 2;
      const mz = (pr.z + pr.tz) / 2;
      const my = Math.max(pr.y, pr.ty) + pr.h;
      const len = Math.hypot(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z) + pr.h;
      const amp = Math.max(pr.r * 1.2, Math.min(pr.r * 3.2, len * 0.075));
      for (let i = 0; i <= SEGS; i++) {
        const k = i / SEGS;
        const u = 1 - k;
        const p = pts[i].set(u * u * pr.x + 2 * u * k * mx + k * k * pr.tx, u * u * pr.y + 2 * u * k * my + k * k * pr.ty, u * u * pr.z + 2 * u * k * mz + k * k * pr.tz);
        // (Its own way along there, and two ways across it.)
        v1.set(2 * u * (mx - pr.x) + 2 * k * (pr.tx - mx), 2 * u * (my - pr.y) + 2 * k * (pr.ty - my), 2 * u * (mz - pr.z) + 2 * k * (pr.tz - mz)).normalize();
        v2.crossVectors(v1, UP);
        if (v2.lengthSq() < 0.02) v2.set(1, 0, 0);
        v2.normalize();
        v3.crossVectors(v2, v1);
        const a = amp * Math.pow(Math.sin(k * Math.PI), 0.8);
        const ph = k * 8.5 - t * 6;
        p.addScaledVector(v2, Math.sin(ph) * a).addScaledVector(v3, Math.cos(ph) * a * 0.7);
      }
      for (let i = 0; i < SEGS; i++) {
        const k = i / (SEGS - 1);
        v1.subVectors(pts[i + 1], pts[i]);
        const gap = v1.length();
        v1.divideScalar(gap || 1);
        const w = pr.r * (0.22 + 0.78 * Math.sin(Math.min(1, k * 1.3) * Math.PI * 0.5)) * (k > 0.9 ? 0.82 : 1);
        q1.setFromUnitVectors(Z1, v1);
        m4.compose(pts[i], q1, one.set(w, w, Math.max(w, gap * 1.05)));
        body.setMatrixAt(i, m4);
        // A fin on its back: `up` as near as its own way lets it be.
        v2.copy(UP).addScaledVector(v1, -v1.y);
        if (v2.lengthSq() < 0.02) v2.set(1, 0, 0);
        v2.normalize();
        v3.crossVectors(v2, v1);
        m4.makeBasis(v3, v2, v1);
        v4.copy(pts[i]).addScaledVector(v2, w * 0.8);
        const tall = i % 2 || k > 0.94 ? 0.001 : w * (1.1 + 0.5 * Math.sin(i * 1.7));
        m4.scale(v5.set(w * 0.22, tall, w * 1.4)).setPosition(v4);
        fins.setMatrixAt(i, m4);
      }
      body.instanceMatrix.needsUpdate = fins.instanceMatrix.needsUpdate = true;
      // The head: on the end of it, looking the way it goes, the right way up.
      v1.subVectors(pts[SEGS], pts[SEGS - 2]).normalize();
      v2.copy(UP).addScaledVector(v1, -v1.y);
      if (v2.lengthSq() < 0.02) v2.set(1, 0, 0);
      v2.normalize();
      v3.crossVectors(v2, v1);
      m4.makeBasis(v3, v2, v1);
      head.quaternion.setFromRotationMatrix(m4);
      head.position.copy(pts[SEGS]);
      head.scale.setScalar(pr.r * 1.75);
      hinge.rotation.x = 0.38 + 0.2 * Math.sin(t * 6.5);
      bodyMat.color.set(pr.color);
      bodyMat.emissive.set(pr.color).multiplyScalar(0.55);
      trimMat.color.set(pr.color).lerp(WHITE, 0.55);
      trimMat.emissive.copy(trimMat.color).multiplyScalar(0.6);
      brightMat.color.set(tint.set(pr.color).lerp(WHITE, 0.85));
      bodyMat.opacity = trimMat.opacity = brightMat.opacity = pr.a;
      wash.show('light', pts[SEGS].x, pts[SEGS].y, pts[SEGS].z, pr.r * 9, pr.color, pr.a * 0.3, camera, { hot: 0.3 });
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// A whirlpool lying on the land.

const POOL_RINGS = 8;
const POOL_SPOKES = 36;

/** Water (or anything that turns) spread over the ground round (x,z), `r` out, following the lie of the land: dark at
    its middle, foam running round it in arms, a white lip. `h` is how fast it turns (1 as a rule; negative, inward). */
function pool(): Look {
  const n = (POOL_RINGS + 1) * POOL_SPOKES;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 4);
  const idx: number[] = [];
  for (let i = 0; i < POOL_RINGS; i++)
    for (let j = 0; j < POOL_SPOKES; j++) {
      const a = i * POOL_SPOKES + j;
      const b = i * POOL_SPOKES + ((j + 1) % POOL_SPOKES);
      idx.push(a, a + POOL_SPOKES, b, b, a + POOL_SPOKES, b + POOL_SPOKES);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
  geo.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  const deep = new THREE.Color();
  const mid = new THREE.Color();
  const c = new THREE.Color();
  return {
    obj: mesh,
    pose(pr, t) {
      mid.set(pr.color);
      deep.set(pr.color).multiplyScalar(0.22);
      const turn = t * 5.5 * (pr.h || 1);
      let k = 0;
      for (let i = 0; i <= POOL_RINGS; i++) {
        const u = i / POOL_RINGS;
        for (let j = 0; j < POOL_SPOKES; j++, k++) {
          const a = (j / POOL_SPOKES) * Math.PI * 2;
          const x = pr.x + Math.sin(a) * u * pr.r;
          const z = pr.z + Math.cos(a) * u * pr.r;
          pos[k * 3] = x;
          pos[k * 3 + 1] = terrain.at(x, z) + 0.55 - 0.3 * (1 - u) * (1 - u);
          pos[k * 3 + 2] = z;
          const arm = Math.sin(a * 3 + u * 9 - turn);
          const foam = Math.max(0, (arm - 0.45) / 0.55) * (0.3 + 0.7 * u) + (u > 0.93 ? 0.8 : 0);
          c.copy(deep).lerp(mid, Math.min(1, u * 1.3)).lerp(WHITE, Math.min(1, foam));
          col[k * 4] = c.r;
          col[k * 4 + 1] = c.g;
          col[k * 4 + 2] = c.b;
          col[k * 4 + 3] = pr.a * (i === POOL_RINGS ? 0 : 0.94);
        }
      }
      geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
    },
  };
}

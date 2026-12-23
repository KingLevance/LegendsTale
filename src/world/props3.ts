/* The largest things the stage is asked for (see cutscene.ts and props2.ts): a spirit warrior as tall as a tower (one
   of the game's own figures, drawn as light and played through its own clips), an eye opening in the sky, and a beast
   of many tails standing on the horizon. Each is posed afresh every frame from its CutProp. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { makeCharacter } from './characters';
import type { CutProp, PropKind } from './cutaway';
import { CardSprite } from './fxkit';
import { leafGeometry, sweptGeometry, Tube } from './organic';
import { makeArcher, makeDrake, type Archer, type Drake } from './meshy';
import { modelNow } from './models';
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
  if (kind === 'serpent') return dragon(lent);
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

/** Drawn a moment before the light of a figure, and seen by nobody: so what shows is its outside, and not every joint
    in it and the back of it through the front. (Set back a hair, so the two never fight over which is nearer.) */
export const veilMat = () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 });

/** The ghost of somebody in particular: what `from` paints (a face, a coat, a belt) is there in the light, as lighter
    and darker. */
export function likeness(from: THREE.Material, uCol: { value: THREE.Color }, uA: { value: number }) {
  const s = from as THREE.MeshPhongMaterial;
  const mat = new THREE.MeshPhongMaterial({ color: s.color ?? '#ffffff', map: s.map ?? null, vertexColors: s.vertexColors, transparent: true, depthWrite: false, fog: false });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGhost = uCol;
    shader.uniforms.uGhostA = uA;
    shader.fragmentShader =
      'uniform vec3 uGhost;\nuniform float uGhostA;\n' +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `#include <dithering_fragment>
  vec3 gN = normalize(normal);
  float gEdge = pow(1.0 - abs(dot(gN, normalize(vViewPosition))), 2.6);
  float gLum = pow(clamp(dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), 0.0, 1.0), 0.5);
  vec3 gBody = mix(uGhost * 0.42, uGhost * 1.3 + vec3(0.1), gLum) * (0.86 + 0.3 * gN.y);
  gl_FragColor = vec4(mix(gBody, uGhost * 1.2 + vec3(0.55), gEdge), mix(0.88, 1.0, gEdge) * uGhostA);`,
      );
  };
  mat.customProgramCacheKey = () => 'ghost-likeness';
  return mat;
}

/** The spirit archer takes aim at (tx,ty,tz) by the prop's `k` (0 stands, 1 aims), its string drawn by `m`, its hand
    sprung back by `h` once it has let go. (Until it's loaded, a figure of light plays these clips: draw, loose.) */
const DEEDS: ([string, number] | null)[] = [null, ['Ranged_Bow_Draw', 0.9], ['Ranged_Bow_Release', 0.35]];
const CORD = new THREE.CylinderGeometry(1, 1, 1, 6);
const GIANT_TALL = 2.3;

function giant(): Look {
  const g = new THREE.Group();
  const { mat, uCol, uA } = ghostMat();
  const ch = makeCharacter('mage', { weapon: 'bow', outfit: 'knight' });
  // (A depth pass first, drawing nothing: then the light shell shows only its outer skin, not every part inside it
  // and the back of it through the front, which read as a jumble.)
  const depthOnly = veilMat();
  if (ch) {
    const meshes: THREE.Mesh[] = [];
    ch.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) meshes.push(m);
      else if ((o as THREE.Points).isPoints || (o as THREE.Sprite).isSprite || (o as THREE.Light).isLight) o.visible = false;
    });
    for (const m of meshes) {
      m.material = mat;
      m.castShadow = m.receiveShadow = false;
      m.frustumCulled = false;
      m.renderOrder = 4;
      const d = m.clone(false) as THREE.Mesh;
      d.material = depthOnly;
      d.renderOrder = 3;
      d.frustumCulled = false;
      m.parent?.add(d);
    }
    g.add(ch.root);
  }
  const head = ch?.root.getObjectByName('head');
  const eyes = [new CardSprite(), new CardSprite()];
  const wash = new CardSprite();
  for (const e of [...eyes, wash]) g.add(e.mesh);
  let deed = -1;
  let last = -1;
  // The archer modelled whole, once it has loaded: it takes the place of the figure of light.
  let whole: Archer | null = null;
  const tint = new THREE.Color();
  const stringMat = new THREE.MeshBasicMaterial({ color: '#f0e2ff', transparent: true, fog: false });
  const strings = [0, 1].map(() => {
    const m = new THREE.Mesh(CORD, stringMat);
    m.visible = m.frustumCulled = false;
    g.add(m);
    return m;
  });
  return {
    obj: g,
    pose(pr, t, camera, cut) {
      const dx = pr.tx - pr.x;
      const dz = pr.tz - pr.z;
      const yaw = Math.hypot(dx, dz) > 1e-2 ? Math.atan2(dx, dz) : cut.yaw;
      const S = pr.r / GIANT_TALL;
      uCol.value.set(pr.color);
      uA.value = pr.a;
      if (!whole && modelNow('mSpiritarcher')) {
        whole = makeArcher();
        if (whole) {
          g.add(whole.obj);
          if (ch) ch.root.visible = false;
        }
      }
      if (whole) {
        whole.obj.position.set(pr.x, pr.y, pr.z);
        whole.obj.rotation.y = yaw;
        whole.obj.scale.setScalar(pr.r / whole.tall);
        whole.aim(v3.set(pr.tx, pr.ty, pr.tz), pr.k, pr.m, pr.h);
        // (For the script, which has the arrow: where it's nocked, and which way it points.)
        const w = whole;
        v1.subVectors(w.rest, w.nock).normalize();
        cut.aim = { x: w.nock.x, y: w.nock.y, z: w.nock.z, dx: v1.x, dy: v1.y, dz: v1.z };
        // The string, from each end of the bow to the hand.
        [w.low, w.high].forEach((end, i) => {
          const s = strings[i];
          s.visible = true;
          s.position.addVectors(end, w.nock).multiplyScalar(0.5);
          v1.subVectors(end, w.nock);
          s.scale.set(pr.r * 0.0022, v1.length(), pr.r * 0.0022);
          s.quaternion.setFromUnitVectors(UP, v1.normalize());
        });
        stringMat.opacity = pr.a;
        whole.mat.opacity = pr.a;
        whole.mat.emissive.copy(tint.set(pr.color)).multiplyScalar(0.18 + 0.04 * Math.sin(t * 4));
        last = t;
        // Two narrow glints in the dark of its hood, on the face itself (so the hood hides them from the side).
        w.eyes.forEach((e, i) => eyes[i].show('light', e.x, e.y, e.z, pr.r * 0.024, '#f6ecff', pr.a, camera, { hot: 1, stretch: 1.25, tall: 0.6, rot: i ? 0.35 : -0.35 }));
        wash.show('light', pr.x, pr.y + pr.r * 0.5, pr.z, pr.r * 1.5, pr.color, pr.a * 0.22, camera, { hot: 0.2 });
        return;
      }
      if (ch) {
        // (Not shown last frame: it starts over.)
        const fresh = last < 0 || t < last || t - last > 0.4;
        const dt = fresh ? 0 : t - last;
        if (fresh) {
          deed = -1;
          ch.release();
        }
        const want = pr.k <= 0 ? 0 : pr.h > 0 ? 2 : 1;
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
const BODY_SIDES = 12;
/** Only a shape's position and normals, unindexed (so shapes made different ways can be merged). */
const plain = (geo: THREE.BufferGeometry) => {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
};
const put = (geo: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  plain(geo.scale(sx, sy, sz).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz))).translate(x, y, z));
/** A sail of a fin on its back: flat in its own y-z plane after laying (1 along, `tall` up). */
const FIN = leafGeometry(1, 5, 0);
/** A sphere pulled out into a long head, looking along +z: a broad skull behind, a long snout tapering ahead, flat on
    top, with brows standing over the eyes. */
const sculpt = (geo: THREE.BufferGeometry, snout: number, taper: number, top: number) => {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i);
    let y = p.getY(i);
    let z = p.getZ(i);
    if (z > 0) {
      z *= snout;
      const k = Math.min(1, z / snout);
      x *= 1 - taper * k;
      y *= 1 - taper * 0.8 * k;
    }
    if (y > 0) y *= top;
    // (Brows: a ridge over each eye.)
    const brow = Math.exp(-((Math.abs(x) - 0.5) ** 2) / 0.04 - ((z - 0.55) ** 2) / 0.12);
    if (y > 0) y += 0.22 * brow;
    p.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
};
const HEAD_SOLID = put(sculpt(new THREE.SphereGeometry(1, 26, 18), 2.5, 0.62, 0.78), 0, 0, 0);
/** ...the lower jaw (hinged, so apart)... */
const HEAD_JAW = put(sculpt(new THREE.SphereGeometry(0.8, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 2.7, 0.6, 1), 0, 0, 0.05, 0, 0, 1, 0.5, 1);
const horn = (s: number) =>
  put(
    sweptGeometry(
      [
        [0, 0, 0],
        [s * 0.15, 0.45, -0.35],
        [s * 0.3, 0.62, -1.15],
        [s * 0.25, 0.5, -2.1],
      ],
      [0.19, 0.14, 0.08, 0.01],
      18,
      8,
    ),
    s * 0.48,
    0.48,
    -0.15,
  );
const whisker = (s: number) =>
  put(
    sweptGeometry(
      [
        [0, 0, 0],
        [s * 0.35, -0.15, 0.4],
        [s * 0.8, -0.55, 0.5],
        [s * 1.25, -1.15, 0.2],
        [s * 1.5, -1.8, -0.3],
      ],
      [0.06, 0.05, 0.035, 0.02, 0.004],
      20,
      6,
    ),
    s * 0.32,
    -0.05,
    2.05,
  );
/** ...horns swept back, a crest of fins down the neck, and whiskers trailing from the snout (the storm's drake)... */
const HEAD_TRIM = mergeGeometries([
  horn(1),
  horn(-1),
  whisker(1),
  whisker(-1),
  ...[0, 1, 2, 3].map((i) => put(FIN.clone().rotateY(Math.PI / 2), 0, 0.62 - i * 0.06, -0.35 - i * 0.45, -0.5, 0, 1, 1.0 - i * 0.14, 0.9)),
])!;
/** ...or, for the wyrm of water, no horns nor whiskers: great fanned frills of fin behind its jaws, like a sea
    serpent's, and a taller crest. */
const frill = (s: number) =>
  [0, 1, 2].map((i) => put(FIN.clone().rotateY(Math.PI / 2), s * (0.62 + i * 0.05), 0.15 + i * 0.12, -0.2 - i * 0.18, -0.2 - i * 0.35, s * (1.1 + i * 0.25), 1.3 - i * 0.2, 1.4 - i * 0.2, 1));
const WATER_TRIM = mergeGeometries([
  ...frill(1),
  ...frill(-1),
  ...[0, 1, 2, 3, 4].map((i) => put(FIN.clone().rotateY(Math.PI / 2), 0, 0.66 - i * 0.05, -0.1 - i * 0.42, -0.35, 0, 1.2, 1.5 - i * 0.18, 1.1)),
])!;
/** ...and what shines: its eyes and its teeth. */
const HEAD_BRIGHT = mergeGeometries([
  ...[1, -1].flatMap((s) => [
    put(new THREE.SphereGeometry(0.16, 10, 7), s * 0.52, 0.32, 0.72, 0, 0, 1, 0.55, 1.5),
    put(new THREE.ConeGeometry(0.08, 0.45, 6), s * 0.24, -0.22, 2.2, Math.PI, 0),
    put(new THREE.ConeGeometry(0.06, 0.32, 6), s * 0.32, -0.2, 1.75, Math.PI, 0),
    put(new THREE.ConeGeometry(0.06, 0.3, 6), s * 0.4, -0.18, 1.3, Math.PI, 0),
  ]),
])!;

const LEAP_N = 40;
const leapAt = new Float32Array(LEAP_N + 1);
/** The line of a serpent leaping (`k` -2): straight up out of (x,y,z), over an arc `nx` high, and straight down into
 *  (tx,ty,tz): half an ellipse, its head `h` radians round it (0: just out, pi: just in) and `ny` further on down, and
 *  `nz` of body following exactly where the head went. */
function leapLine(pr: CutProp, pts: THREE.Vector3[]) {
  const W = Math.hypot(pr.tx - pr.x, pr.tz - pr.z);
  leapAt[0] = 0;
  for (let i = 1; i <= LEAP_N; i++) {
    const a = ((i - 0.5) / LEAP_N) * Math.PI;
    leapAt[i] = leapAt[i - 1] + (Math.PI / LEAP_N) * Math.hypot((W / 2) * Math.sin(a), pr.nx * Math.cos(a));
  }
  const all = leapAt[LEAP_N];
  const f = Math.max(0, Math.min(LEAP_N, (pr.h / Math.PI) * LEAP_N));
  const j = Math.min(LEAP_N - 1, Math.floor(f));
  const head = leapAt[j] + (leapAt[j + 1] - leapAt[j]) * (f - j) + pr.ny;
  const ax = (pr.tx - pr.x) / (W || 1);
  const az = (pr.tz - pr.z) / (W || 1);
  const n = pts.length - 1;
  let g = 0;
  for (let i = 0; i <= n; i++) {
    const s = head - pr.nz * (1 - i / n);
    let a = 0;
    let y = Math.min(0, s);
    if (s >= all) {
      a = Math.PI;
      y = all - s;
    } else if (s > 0) {
      while (g < LEAP_N - 1 && leapAt[g + 1] < s) g++;
      a = ((g + (s - leapAt[g]) / (leapAt[g + 1] - leapAt[g] || 1)) / LEAP_N) * Math.PI;
      y = pr.nx * Math.sin(a);
    }
    const d = (W / 2) * (1 - Math.cos(a));
    // (Swinging from side to side as it goes, but for its head.)
    const sway = Math.sin(s * 0.2) * pr.r * 0.8 * Math.min(1, (1 - i / n) * 4);
    pts[i].set(pr.x + ax * d - az * sway, pr.y + (pr.ty - pr.y) * (a / Math.PI) + y, pr.z + az * d + ax * sway);
  }
}

/** A dragon, of water or of lightning: its tail at (x,y,z), its head at (tx,ty,tz), its body thrown up `h` in the
    middle and winding like a corkscrew along the way; `r` is how thick it is at the shoulders. */
function dragon(lent: Lent): Look {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#000000', transparent: true, fog: false });
  const trimMat = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#000000', transparent: true, fog: false, side: THREE.DoubleSide });
  const brightMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, fog: false });
  const rimMat = lent.softMat(1, 1.6);
  const tube = new Tube(SEGS + 1, BODY_SIDES);
  const body = new THREE.Mesh(tube.geo, bodyMat);
  const bodyRim = new THREE.Mesh(tube.geo, rimMat);
  const fins = new THREE.InstancedMesh(FIN, trimMat, SEGS);
  body.frustumCulled = bodyRim.frustumCulled = fins.frustumCulled = false;
  bodyRim.renderOrder = 4;
  const head = new THREE.Group();
  const hinge = new THREE.Group();
  hinge.position.set(0, -0.28, 0.25);
  hinge.add(new THREE.Mesh(HEAD_JAW, bodyMat));
  const headRim = new THREE.Mesh(HEAD_SOLID, rimMat);
  headRim.scale.setScalar(1.04);
  const stormTrim = new THREE.Mesh(HEAD_TRIM, trimMat);
  const waterTrim = new THREE.Mesh(WATER_TRIM, trimMat);
  head.add(new THREE.Mesh(HEAD_SOLID, bodyMat), headRim, stormTrim, waterTrim, new THREE.Mesh(HEAD_BRIGHT, brightMat), hinge);
  head.traverse((o) => (o.frustumCulled = false));
  const wash = new CardSprite();
  g.add(body, bodyRim, fins, head, wash.mesh);
  const pts: THREE.Vector3[] = Array.from({ length: SEGS + 1 }, () => new THREE.Vector3());
  const tint = new THREE.Color();
  // The storm's drake, or the wyrm of water, modelled whole once it has loaded.
  let storm: Drake | null = null;
  const glowMat = lent.softMat(1);
  glowMat.uniforms.uGrain.value = 0.35; // (its points are where they are in the world, so the grain is by the metre)
  const glow = new THREE.Mesh(tube.geo, glowMat);
  glow.frustumCulled = false;
  glow.renderOrder = 5;
  glow.visible = false;
  const fires = Array.from({ length: 13 }, () => new CardSprite());
  g.add(glow, ...fires.map((f) => f.mesh));
  let wyrm: Drake | null = null;
  return {
    obj: g,
    pose(pr, t, camera) {
      // (`m` 1: a wyrm of water (clear, finned, foaming at its edges); else the storm's horned drake.)
      const water = pr.m === 1;
      if (!storm && !water && modelNow('mStormdrake')) {
        storm = makeDrake();
        if (storm) g.add(storm.obj);
      }
      if (!wyrm && water && modelNow('mWaterwyrm')) {
        wyrm = makeDrake(true);
        if (wyrm) g.add(wyrm.obj);
      }
      const whole = water ? wyrm : storm;
      const modelled = !!whole;
      body.visible = bodyRim.visible = fins.visible = head.visible = !modelled;
      if (storm) storm.obj.visible = !water;
      glow.visible = modelled;
      for (const f of fires) f.mesh.visible = modelled;
      if (wyrm) wyrm.obj.visible = water;
      stormTrim.visible = !water;
      waterTrim.visible = water;
      // The line it lies along: an arc from tail to head, and round that a corkscrew that dies away at both ends.
      const mx = (pr.x + pr.tx) / 2;
      const mz = (pr.z + pr.tz) / 2;
      const my = Math.max(pr.y, pr.ty) + pr.h;
      const len = Math.hypot(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z) + pr.h;
      const amp = Math.max(pr.r * 1.2, Math.min(pr.r * 3.2, len * 0.075));
      const leaps = pr.k < -1;
      if (leaps) leapLine(pr, pts);
      for (let i = 0; i <= SEGS && !leaps; i++) {
        const k = i / SEGS;
        const u = 1 - k;
        const p = pts[i].set(u * u * pr.x + 2 * u * k * mx + k * k * pr.tx, u * u * pr.y + 2 * u * k * my + k * k * pr.ty, u * u * pr.z + 2 * u * k * mz + k * k * pr.tz);
        // (Its own way along there, and two ways across it.)
        v1.set(2 * u * (mx - pr.x) + 2 * k * (pr.tx - mx), 2 * u * (my - pr.y) + 2 * k * (pr.ty - my), 2 * u * (mz - pr.z) + 2 * k * (pr.tz - mz)).normalize();
        v2.crossVectors(v1, UP);
        if (v2.lengthSq() < 0.02) v2.set(1, 0, 0);
        v2.normalize();
        v3.crossVectors(v2, v1);
        // (Its bends stand still in the air and it pours through them, head first.)
        const a = whole ? amp * 0.6 * Math.min(1, 0.3 + u * 2.5) : amp * Math.pow(Math.sin(k * Math.PI), 0.8);
        const ph = whole ? p.y * 0.17 + (pr.x + pr.z) * 0.1 + t : k * 8.5 - t * 6;
        if (pr.k < 0) {
          // `k` below 0: reared like a cobra: straight up out of the ground, bowed back, and its head thrust out level
          // the way it leans (`h`: how far reared, up to 1; at 0 it's only just coming straight up).
          const w = Math.min(1, pr.h);
          const fx = (pr.tx - pr.x) / (Math.hypot(pr.tx - pr.x, pr.tz - pr.z) || 1);
          const fz = (pr.tz - pr.z) / (Math.hypot(pr.tx - pr.x, pr.tz - pr.z) || 1);
          const back = pr.r * 4.5 * w;
          const down = pr.r * 4 * (1 - w) - pr.r * 1.2 * w;
          const top = pr.ty + pr.r * 1.6 * w;
          const a0 = u * u * u;
          const a1 = 3 * u * u * k;
          const a2 = 3 * u * k * k;
          const a3 = k * k * k;
          // (Weaving like a snake that's sizing you up: the sway runs up it from the ground, out to its head.)
          const env = pr.r * w * Math.min(1, k * 2.2) * (1 - 0.45 * k);
          const sway = Math.sin(k * 6.5 - t * 2.6) * env * 1.1;
          const nod = Math.sin(k * 6.5 - t * 2.6 + 1.3) * env * 0.6;
          p.set(a0 * pr.x + a1 * (pr.x - fx * back * 0.6) + a2 * (pr.tx - fx * back) + a3 * pr.tx, a0 * pr.y + a1 * top + a2 * (pr.ty - down) + a3 * pr.ty, a0 * pr.z + a1 * (pr.z - fz * back * 0.6) + a2 * (pr.tz - fz * back) + a3 * pr.tz);
          p.x += fx * nod - fz * sway;
          p.z += fz * nod + fx * sway;
          p.y += nod * 0.6;
          continue;
        }
        if (pr.k > 0) {
          // `k`: circling (nx,ny,nz) instead: its body on the ring behind its head, `k` radians of it, rising and
          // falling as it goes.
          const rx = pr.tx - pr.nx;
          const rz = pr.tz - pr.nz;
          const R = Math.hypot(rx, rz);
          const an = Math.atan2(rz, rx) - pr.k * u;
          // (Its bends stand all but still in the air, and it pours through them, head first: each part of it goes
          // where the one before it went.)
          const ph2 = an * 5 + t * 0.7;
          const R2 = R + Math.cos(ph2) * pr.r * 1.5;
          p.set(pr.nx + Math.cos(an) * R2, pr.ty + Math.sin(ph2) * pr.r * 1.7 - pr.h * u, pr.nz + Math.sin(an) * R2);
          continue;
        }
        p.addScaledVector(v2, Math.sin(ph) * a).addScaledVector(v3, Math.cos(ph) * a * 0.7);
      }
      // One smooth body along it: from a fine tail, swelling to the shoulders, a little narrower at the neck.
      const thick = (i: number) => {
        const k = i / SEGS;
        return pr.r * (0.05 + 0.95 * Math.sin(Math.min(1, k * 1.5) * Math.PI * 0.5)) * (k > 0.88 ? 1 - (k - 0.88) * 1.6 : 1);
      };
      tube.set(pts, thick, 0.85);
      for (let i = 0; i < SEGS; i++) {
        const k = i / (SEGS - 1);
        v1.subVectors(pts[i + 1], pts[i]);
        const gap = v1.length();
        v1.divideScalar(gap || 1);
        const w = thick(i);
        // A sail of a fin on its back: `up` as near as its own way lets it be.
        v2.copy(UP).addScaledVector(v1, -v1.y);
        if (v2.lengthSq() < 0.02) v2.set(1, 0, 0);
        v2.normalize();
        v3.crossVectors(v2, v1);
        m4.makeBasis(v1, v2, v3);
        v4.copy(pts[i]).addScaledVector(v2, w * 0.7);
        // (The storm's drake: a sail every other joint. The wyrm of water: one long rippling fin all down its back.)
      const tall = water ? (k > 0.94 || k < 0.05 ? 0.001 : w * (0.55 + 0.25 * Math.sin(i * 0.9 - t * 8))) : i % 2 || k > 0.9 || k < 0.08 ? 0.001 : w * (0.45 + 0.2 * Math.sin(i * 1.7));
        m4.scale(v5.set(Math.max(gap * 1.6, w * 0.9), tall, 1)).setPosition(v4);
        fins.setMatrixAt(i, m4);
      }
      fins.instanceMatrix.needsUpdate = true;
      // The head: on the end of it, looking the way it goes, the right way up.
      v1.subVectors(pts[SEGS], pts[SEGS - 2]).normalize();
      v2.copy(UP).addScaledVector(v1, -v1.y);
      if (v2.lengthSq() < 0.02) v2.set(1, 0, 0);
      v2.normalize();
      v3.crossVectors(v2, v1);
      m4.makeBasis(v3, v2, v1);
      head.quaternion.setFromRotationMatrix(m4);
      head.position.copy(pts[SEGS - 1]);
      head.scale.setScalar(pr.r * 1.45);
      hinge.rotation.x = 0.38 + 0.2 * Math.sin(t * 6.5);
      bodyMat.color.set(pr.color).multiplyScalar(0.8);
      bodyMat.emissive.set(pr.color).multiplyScalar(0.5);
      trimMat.color.set(pr.color).lerp(WHITE, 0.55);
      trimMat.emissive.copy(trimMat.color).multiplyScalar(0.6);
      brightMat.color.set(tint.set(pr.color).lerp(WHITE, 0.85));
      bodyMat.opacity = brightMat.opacity = pr.a;
      trimMat.opacity = pr.a * 0.75;
      lent.setSoft(rimMat, tint.set(pr.color).lerp(WHITE, 0.4), pr.a * 0.8);
      if (water) {
        // Clear water: deep at its heart, see-through, white foam at its edges and on its fins.
        bodyMat.color.set(pr.color).multiplyScalar(0.55);
        bodyMat.emissive.set(pr.color).multiplyScalar(0.3);
        bodyMat.opacity = pr.a * 0.62;
        trimMat.color.set(pr.color).lerp(WHITE, 0.8);
        trimMat.opacity = pr.a * 0.6;
        lent.setSoft(rimMat, tint.set(pr.color).lerp(WHITE, 0.85), pr.a);
      }
      if (whole) {
        const thickness = whole.lay(pts, pr.r * 0.9, t);
        whole.mat.opacity = pr.a;
        // It shines, as the phoenix does: its own colours lit from within, a shell of light round it, and pale fire
        // streaming off its back.
        whole.mat.emissive.set('#ffffff').lerp(tint.set(pr.color), 0.4).multiplyScalar(0.52 + 0.07 * Math.sin(t * 6));
        glow.geometry = whole.obj.geometry;
        glowMat.uniforms.uPush.value = thickness * 0.16;
        lent.setSoft(glowMat, pr.color, pr.a * (water ? 0.3 : 0.4));
        for (let i = 0; i < fires.length; i++) {
          const f = whole.fire[i];
          if (!f) break;
          const fl = 0.75 + 0.25 * Math.sin(t * 13 + i * 2.1);
          fires[i].show('flame', f.x, f.y + thickness * 0.3, f.z, thickness * (i % 3 ? 3.4 : 4.6) * (0.35 + 0.65 * Math.min(1, i / 4)) * fl, i % 2 ? tint.set(pr.color).lerp(WHITE, 0.25) : pr.color, pr.a * (water ? 0.22 : 0.42), camera, { hot: 0.45, face: 'camera' });
        }
      }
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
  const froth = new THREE.Color();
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
      // (`k` 1: thick, and dark, with hardly any foam on it.)
      const thick = pr.k;
      deep.set(pr.color).multiplyScalar(0.22 - 0.12 * thick);
      mid.multiplyScalar(1 - 0.45 * thick);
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
          c.copy(deep).lerp(mid, Math.min(1, u * 1.3)).lerp(thick > 0.5 ? froth.set(pr.color).multiplyScalar(1.9) : WHITE, Math.min(1, foam) * (1 - 0.1 * thick));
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

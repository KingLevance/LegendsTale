/* What Holdfast's special move is made of: the ball, as big as a house; every sword and helmet on the field, on its way there and
   on its way back; and a chain as long as it takes. (What each number means is in cutaway.ts, beside the names.) */
import * as THREE from 'three';
import { paint } from './art';
import { ground, type PropKind } from './cutaway';
import { eyesGeo, helmGeo, hoard, ironMat, swordGeo } from './holdfast';
import type { Look } from './props2';

export const lookForIron = (kind: PropKind): Look | null => (kind === 'ironball' ? ironball() : kind === 'irontide' ? irontide() : kind === 'ironchain' ? ironchain() : kind === 'irontake' ? irontake() : null);

const TAU = Math.PI * 2;
const hash = (n: number) => {
  const s = Math.sin(n * 91.7 + 47.3) * 43758.5453;
  return s - Math.floor(s);
};
const ease = (k: number) => k * k * (3 - 2 * k);
const part = (a: number, b: number, t: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const NONE = new THREE.Matrix4().makeScale(0, 0, 0);
const at = new THREE.Object3D();

// ---------------------------------------------------------------------------------------------------------------------

function ironball(): Look {
  const [SWORDS, HELMS] = [460, 250];
  const g = new THREE.Group();
  const { blades, heads } = hoard(SWORDS, HELMS, 0.36, 0.2);
  const hot = paint('#24201f', { shininess: 30, emissive: '#ff6a1c', emissiveIntensity: 0 });
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.98, 3), hot);
  core.castShadow = true;
  const eyes = new THREE.InstancedMesh(eyesGeo(), new THREE.MeshBasicMaterial({ color: '#ffb35c', fog: false }), HELMS);
  eyes.frustumCulled = false;
  const [m, s, u] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
  const places = Array.from({ length: HELMS }, (_, i) => {
    heads.getMatrixAt(i, m);
    return m.clone();
  });
  g.add(core, blades, heads, eyes);
  const [axis, to, v] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  return {
    obj: g,
    pose(pr) {
      g.position.set(pr.x, pr.y, pr.z);
      g.scale.setScalar(pr.r);
      axis.set(pr.nx, pr.ny, pr.nz);
      if (axis.lengthSq() < 0.01) axis.set(1, 0, 0);
      g.quaternion.setFromAxisAngle(axis.normalize(), pr.k);
      blades.count = Math.round(SWORDS * Math.min(1, pr.h));
      heads.count = Math.round(HELMS * Math.min(1, pr.h));
      hot.emissiveIntensity = pr.a > 1 ? pr.a - 1 : 0;
      // They open from the side that's being looked from, and round to the back.
      eyes.visible = pr.m > 0;
      if (!eyes.visible) return;
      to.set(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z);
      if (to.lengthSq() < 0.01) to.set(0, -1, 0);
      to.normalize().applyQuaternion(g.quaternion.clone().invert());
      for (let i = 0; i < HELMS; i++) {
        v.setFromMatrixPosition(places[i]).normalize();
        const open = i < heads.count ? ease(part(0, 0.12, pr.m * 1.2 - (0.5 - 0.5 * v.dot(to)) - 0.12 * hash(i))) : 0;
        eyes.setMatrixAt(i, open > 0 ? u.multiplyMatrices(places[i], s.makeScale(1, 0.16 * (1 - open) + open, 1).setPosition(0, 0.16 * (1 - (0.16 * (1 - open) + open)), 0)) : NONE);
      }
      eyes.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------------------------------------------------------------

function irontide(): Look {
  const [SWORDS, HELMS] = [170, 100];
  const g = new THREE.Group();
  const blades = new THREE.InstancedMesh(swordGeo(), ironMat(), SWORDS);
  const heads = new THREE.InstancedMesh(helmGeo(), ironMat(), HELMS);
  for (const m of [blades, heads]) {
    m.frustumCulled = false;
    m.castShadow = true;
    g.add(m);
  }
  const lie = new THREE.Quaternion();
  const free = new THREE.Quaternion();
  const eul = new THREE.Euler();
  const spot = new Float32Array((SWORDS + HELMS) * 3);
  let laid = '';
  return {
    obj: g,
    pose(pr, t) {
      // (Where each of them lies is worked out once: the land's asked for it.)
      const key = `${pr.x.toFixed(1)},${pr.z.toFixed(1)},${pr.r},${pr.m}`;
      if (key !== laid) {
        laid = key;
        for (let i = 0; i < SWORDS + HELMS; i++) {
          const a = hash(i) * TAU;
          const r = pr.m > 0 ? 3 + (pr.r - 3) * Math.sqrt(hash(i + 500)) : 3 + (pr.r - 3) * Math.pow(hash(i + 500), 0.6);
          const [x, z] = [pr.x + Math.cos(a) * r, pr.z + Math.sin(a) * r];
          spot.set([x, ground(x, z), z], i * 3);
        }
      }
      for (let i = 0; i < SWORDS + HELMS; i++) {
        const helm = i >= SWORDS;
        const [x0, y0, z0] = [spot[i * 3], spot[i * 3 + 1], spot[i * 3 + 2]];
        const size = helm ? 0.56 : 1.35;
        const far = Math.hypot(x0 - pr.x, z0 - pr.z) / pr.r;
        let see = 1;
        if (pr.m > 0) {
          // Out of it, up, and down: the swords stood where they land, the helmets on their sides.
          const T = 0.8 + 0.9 * far + 0.7 * hash(i + 90);
          const u = Math.min(1, pr.h / T);
          const y = pr.y + (y0 - pr.y) * u + 4 * (3 + 6 * hash(i + 91)) * u * (1 - u);
          at.position.set(pr.x + (x0 - pr.x) * u, y, pr.z + (z0 - pr.z) * u);
          const [l, w] = [(hash(i + 92) - 0.5) * 0.7, (hash(i + 93) - 0.5) * 0.7];
          if (helm) lie.setFromEuler(eul.set(1.2 + l, hash(i) * TAU, w));
          else lie.setFromEuler(eul.set(l, hash(i) * TAU, w));
          free.setFromEuler(eul.set((1 - u) * (9 + 9 * hash(i + 94)), 0, (1 - u) * 5));
          at.quaternion.copy(lie).multiply(free);
          if (u >= 1) at.position.y += helm ? 0.16 : -0.34;
          at.position.y -= pr.k * 1.6;
          see = pr.k < 1 && pr.h > 0 ? 1 : 0;
        } else {
          // Lying where it was dropped; shaking; up on its end; and away, those nearest first.
          const from = 0.2 + 0.42 * far + 0.12 * hash(i + 95);
          const wake = part(0.02 + 0.1 * hash(i + 96), 0.2, pr.h);
          const u = part(from, from + 0.24, pr.h);
          const e = u * u;
          const rise = ease(part(from - 0.13, from, pr.h));
          const shiver = wake * (1 - u) * 0.05;
          const swirl = Math.sin(u * Math.PI) * 2.6;
          const [dx, dz] = [pr.tx - x0, pr.tz - z0];
          const d = Math.hypot(dx, dz) || 1;
          at.position.set(
            x0 + dx * e + (-dz / d) * swirl + Math.sin(t * 70 + i) * shiver,
            y0 + 0.07 + rise * (0.7 + 0.6 * hash(i + 97)) + (pr.ty - y0 - 1) * e + Math.abs(Math.sin(t * 60 + i * 2)) * shiver * 1.5 + Math.sin(u * Math.PI) * 1.5,
            z0 + dz * e + (dx / d) * swirl,
          );
          if (helm) lie.setFromEuler(eul.set(1.1, hash(i) * TAU, 0.3));
          else lie.setFromEuler(eul.set(Math.PI / 2, hash(i) * TAU, 0, 'YXZ'));
          eul.order = 'XYZ';
          // (Point first, the way it's going.)
          at.lookAt(pr.tx, pr.ty, pr.tz);
          free.copy(at.quaternion);
          if (!helm) free.multiply(POINT);
          at.quaternion.copy(lie).slerp(free, rise);
          see = u < 1 ? 1 : 0;
        }
        at.scale.setScalar(size * see);
        at.updateMatrix();
        (helm ? heads : blades).setMatrixAt(helm ? i - SWORDS : i, see ? at.matrix : NONE);
      }
      blades.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
    },
  };
}
/** (A sword's point is at its foot; what's looked along is z.) */
const POINT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

// ---------------------------------------------------------------------------------------------------------------------

const LINKS = 260;
function ironchain(): Look {
  const links = new THREE.InstancedMesh(new THREE.TorusGeometry(0.5, 0.17, 6, 12).scale(1, 1.45, 1), paint('#7f8793', { shininess: 90, specular: '#5a6068' }), LINKS);
  links.frustumCulled = false;
  links.castShadow = true;
  const [a, b, d, was] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const [q, turn, flat] = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2)];
  return {
    obj: links,
    pose(pr) {
      const L = Math.hypot(pr.tx - pr.x, pr.ty - pr.y, pr.tz - pr.z) || 0.01;
      const n = Math.max(1, Math.min(LINKS, Math.round((L + Math.abs(pr.h)) / (pr.r * 1.02))));
      // (Bowed out by `h` the way (nx,ny,nz) goes; and a kink of `m` in it, `k` of the way along.)
      const put = (k: number, o: THREE.Vector3) => {
        const bow = Math.sin(k * Math.PI) * pr.h + (pr.m ? pr.m * Math.exp(-(((k - pr.k) * 7) ** 2)) : 0);
        return o.set(pr.x + (pr.tx - pr.x) * k + pr.nx * bow, pr.y + (pr.ty - pr.y) * k + pr.ny * bow, pr.z + (pr.tz - pr.z) * k + pr.nz * bow);
      };
      put(0, a);
      was.set(0, 1, 0);
      q.identity();
      for (let i = 0; i < n; i++) {
        put((i + 1) / n, b);
        d.subVectors(b, a);
        const long = d.length();
        d.divideScalar(long || 1);
        q.premultiply(turn.setFromUnitVectors(was, d));
        was.copy(d);
        at.position.addVectors(a, b).multiplyScalar(0.5);
        at.quaternion.copy(q);
        if (i % 2) at.quaternion.multiply(flat);
        at.scale.set(pr.r, Math.max(pr.r, long / 1.02), pr.r);
        at.updateMatrix();
        links.setMatrixAt(i, at.matrix);
        a.copy(b);
      }
      links.count = n;
      links.instanceMatrix.needsUpdate = true;
    },
  };
}

function irontake(): Look {
  const g = new THREE.Group();
  const both = [swordGeo(), helmGeo()].map((geo) => {
    const o = new THREE.Mesh(geo, ironMat());
    o.castShadow = true;
    g.add(o);
    return o;
  });
  return {
    obj: g,
    pose(pr) {
      both.forEach((o, i) => (o.visible = i === pr.m));
      g.position.set(pr.x, pr.y, pr.z);
      g.scale.setScalar(pr.r);
      g.rotation.set(pr.k, pr.k * 0.4, 0);
    },
  };
}

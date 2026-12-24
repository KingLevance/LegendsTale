/* The robe of the judge of Scales of Truth, and the streamers at its waist: cloth, not carving. The model's own robe hangs
   from ten strings of beads round its hips, each bead going by its own weight: it lags, swings out, is blown about and
   settles. Below the knee it's worn away into light, so there's no foot to it to stand on. (Everything in here is worked out
   in the judge's own measure, but where it is in the world, so that whatever the judge does, its robe comes after it.) */
import * as THREE from 'three';

const TAU = Math.PI * 2;
/** Strings of it, and the beads on each (heights as the model has them: its middle at 0, its hem at -0.95). */
const ROUND = 10;
const ROWS = [
  { y: -0.32, x: 0.31, z: 0.21, back: 0.03, stiff: 64, keeps: 0.7 },
  { y: -0.52, x: 0.33, z: 0.23, back: 0.03, stiff: 27, keeps: 0.45 },
  { y: -0.72, x: 0.37, z: 0.26, back: 0.0, stiff: 14, keeps: 0.25 },
  { y: -0.93, x: 0.44, z: 0.32, back: -0.05, stiff: 8, keeps: 0.15 },
];
/** Where it's held: the hips. */
const HELD = -0.14;
/** Where each streamer's tied on (round from the front), how long and how wide it is, and whether it's gold. */
const STREAMERS = [
  { a: 0.95, long: 1.02, wide: 0.05, gold: false },
  { a: -0.95, long: 1.08, wide: 0.05, gold: false },
  { a: 1.85, long: 1.32, wide: 0.036, gold: true },
  { a: -1.85, long: 1.26, wide: 0.036, gold: true },
  { a: 2.6, long: 1.5, wide: 0.055, gold: false },
  { a: -2.6, long: 1.44, wide: 0.055, gold: false },
];
const LINKS = 11;
const ACROSS = [-1, -0.72, -0.72, 0.72, 0.72, 1];
/** How far the cloth keeps from its sword. */
const CLEAR = 0.2;
const NAVY = new THREE.Color('#1b2350');
const GILT = new THREE.Color('#f0bb45');
const PALE = new THREE.Color('#fff0c8');

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The model's shape with its robe given over to the strings: made once, and shared by every judge after. */
const hungFrom = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>();
function strung(geo: THREE.BufferGeometry, bones: THREE.Bone[]): THREE.BufferGeometry {
  const made = hungFrom.get(geo);
  if (made) return made;
  const out = geo.clone();
  const [pos, was, share] = [geo.attributes.position, geo.attributes.skinIndex, geo.attributes.skinWeight];
  const index = new Uint16Array(pos.count * 4);
  const weight = new Float32Array(pos.count * 4);
  const hem = new Float32Array(pos.count);
  const mine = bones.map((b) => /^(root|robe\d)$/.test(b.name));
  const root = bones.findIndex((b) => b.name === 'root');
  for (let i = 0; i < pos.count; i++) {
    let robe = 0;
    let other = 0;
    let who = root;
    for (let j = 0; j < 4; j++) {
      const [b, w] = [was.getComponent(i, j), share.getComponent(i, j)];
      if (mine[b]) robe += w;
      else if (w > other) [other, who] = [w, b];
      index[i * 4 + j] = b;
      weight[i * 4 + j] = w;
    }
    if (robe < 0.02) continue;
    const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    const to: [number, number][] = [];
    // (Which two strings it's between, and which two beads down them.)
    const a = ((Math.atan2(x, z) / TAU + 1) % 1) * ROUND;
    const [c0, u] = [Math.floor(a) % ROUND, smooth(0, 1, a % 1)];
    let r = -1;
    while (r < ROWS.length - 1 && y < ROWS[r + 1].y) r++;
    const top = r < 0 ? HELD : ROWS[r].y;
    const f = r >= ROWS.length - 1 ? 0 : Math.min(1, Math.max(0, (top - y) / (top - ROWS[r + 1].y)));
    const bead = (row: number, w: number) => {
      if (w <= 0) return;
      if (row < 0) to.push([root, w]);
      else to.push([bones.length + row * ROUND + c0, w * (1 - u)], [bones.length + row * ROUND + ((c0 + 1) % ROUND), w * u]);
    };
    bead(r, 1 - f);
    bead(r + 1, f);
    if (other > 0.02) {
      for (const e of to) e[1] *= robe;
      to.push([who, other]);
    }
    to.sort((p, q) => q[1] - p[1]);
    to.length = Math.min(4, to.length);
    const all = to.reduce((n, e) => n + e[1], 0);
    for (let j = 0; j < 4; j++) {
      index[i * 4 + j] = to[j]?.[0] ?? 0;
      weight[i * 4 + j] = (to[j]?.[1] ?? 0) / all;
    }
    hem[i] = robe > 0.5 ? smooth(-0.55, -0.98, y) : 0;
  }
  out.setAttribute('skinIndex', new THREE.BufferAttribute(index, 4));
  out.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  out.setAttribute('hem', new THREE.BufferAttribute(hem, 1));
  hungFrom.set(geo, out);
  return out;
}

/** What it's made of: lit partly from within by its own colours, gilt round its edges against the sky, its hem burning away
 *  into light. */
export function lightCloth(map: THREE.Texture | null) {
  const mat = new THREE.MeshLambertMaterial({ map, transparent: true, side: THREE.DoubleSide, emissive: '#fff1d6', emissiveMap: map, emissiveIntensity: 0.52 });
  const time = { value: 0 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.uT = time;
    s.vertexShader = `attribute float hem; varying float vHem; varying vec3 vAs;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHem = hem; vAs = position;')}`;
    s.fragmentShader = `uniform float uT; varying float vHem; varying vec3 vAs;
float lick(vec2 p) { return 0.5 + 0.25 * sin(p.x * 9.0 + sin(p.y * 7.0 + uT * 1.7) * 1.6) + 0.25 * sin(p.x * 17.0 - p.y * 11.0 - uT * 2.3); }
${s.fragmentShader.replace(
  '#include <emissivemap_fragment>',
  `#include <emissivemap_fragment>
  float worn = vHem > 0.0 ? vHem * 1.5 - 0.62 * lick(vec2(atan(vAs.x, vAs.z), vAs.y * 3.0 + uT * 0.35)) : 0.0;
  float glow = smoothstep(0.1, 0.62, worn);
  diffuseColor.a *= 1.0 - smoothstep(0.5, 0.86, worn);
  if (diffuseColor.a < 0.02) discard;
  float rim = 1.0 - abs(dot(normalize(vViewPosition), normal));
  totalEmissiveRadiance += vec3(1.0, 0.76, 0.34) * (rim * rim * (0.72 + 0.12 * sin(uT * 1.6))) + vec3(1.0, 0.8, 0.42) * glow * 0.95;`,
)}`;
  };
  mat.customProgramCacheKey = () => 'judge-cloth';
  return { mat, time };
}

export function hangRobe(mesh: THREE.SkinnedMesh) {
  const { bones, boneInverses } = mesh.skeleton;
  const group = new THREE.Group();
  const beads: THREE.Bone[] = [];
  const undo: THREE.Matrix4[] = [];
  /** Each bead as modelled; and the one above it (or where it's tied on). */
  const rest: THREE.Vector3[] = [];
  const over: THREE.Vector3[] = [];
  const at = (row: number, c: number) => {
    const a = (c / ROUND) * TAU;
    const r = row < 0 ? { ...ROWS[0], y: HELD } : ROWS[row];
    return new THREE.Vector3(Math.sin(a) * r.x, r.y, Math.cos(a) * r.z + r.back);
  };
  for (let r = 0; r < ROWS.length; r++)
    for (let c = 0; c < ROUND; c++) {
      const b = new THREE.Bone();
      b.matrixAutoUpdate = true;
      beads.push(b);
      rest.push(at(r, c));
      over.push(at(r - 1, c));
      undo.push(new THREE.Matrix4().makeTranslation(at(r, c).negate()));
    }
  group.add(...beads);
  mesh.geometry = strung(mesh.geometry, bones);
  mesh.bind(new THREE.Skeleton([...bones, ...beads], [...boneInverses, ...undo]), mesh.bindMatrix);

  // The streamers: each a strip, gilt down both its edges, going to light at the end.
  const n = STREAMERS.length * LINKS;
  const spots = new Float32Array(n * ACROSS.length * 3);
  const faces = new Float32Array(n * ACROSS.length * 3);
  const tints = new Float32Array(n * ACROSS.length * 4);
  const tris: number[] = [];
  STREAMERS.forEach((s, i) => {
    for (let j = 0; j < LINKS; j++)
      ACROSS.forEach((_, k) => {
        const v = (i * LINKS + j) * ACROSS.length + k;
        const end = j / (LINKS - 1);
        const edge = k < 2 || k > 3;
        const c = (edge || s.gold ? GILT : NAVY).clone().lerp(PALE, 0.75 * smooth(0.55, 1, end));
        tints.set([c.r, c.g, c.b, 1 - smooth(0.72, 1, end)], v * 4);
        if (j < LINKS - 1 && k < ACROSS.length - 1 && k % 2 === 0) tris.push(v, v + ACROSS.length, v + 1, v + 1, v + ACROSS.length, v + ACROSS.length + 1);
      });
  });
  const strips = new THREE.BufferGeometry();
  strips.setAttribute('position', new THREE.BufferAttribute(spots, 3).setUsage(THREE.DynamicDrawUsage));
  strips.setAttribute('normal', new THREE.BufferAttribute(faces, 3).setUsage(THREE.DynamicDrawUsage));
  strips.setAttribute('color', new THREE.BufferAttribute(tints, 4));
  strips.setIndex(tris);
  const silk = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  silk.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * 0.45;');
  };
  silk.customProgramCacheKey = () => 'judge-silk';
  const flags = new THREE.Mesh(strips, silk);
  flags.frustumCulled = false;
  flags.renderOrder = 1;
  group.add(flags);

  const total = beads.length + n;
  const now = Array.from({ length: total }, () => new THREE.Vector3());
  const was = Array.from({ length: total }, () => new THREE.Vector3());
  const want = Array.from({ length: beads.length }, () => new THREE.Vector3());
  const held = Array.from({ length: ROUND + STREAMERS.length }, () => new THREE.Vector3());
  const hips = new THREE.Vector3();
  const upright = new THREE.Quaternion();
  const [v, w, e] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const [q, turn] = [new THREE.Quaternion(), new THREE.Quaternion()];
  const Y = new THREE.Vector3(0, 1, 0);
  const [hilt, along] = [new THREE.Vector3(), new THREE.Vector3()];
  const middle = ROWS.map(() => new THREE.Vector3());

  return {
    group,
    silk,
    /** On by `dt`: `m` puts the model where it is in the world, `k` times its own size, turned to `yaw`. `floor`: how high
     *  the ground is (in the world). `edge`: where its sword is (in the world), for the cloth to keep clear of. `anew`: seen afresh, so hanging still. */
    step(m: THREE.Matrix4, k: number, yaw: number, floor: number, dt: number, t: number, anew: boolean, edge: { at: THREE.Vector3; to: THREE.Vector3 } | null) {
      upright.setFromAxisAngle(Y, yaw);
      hips.set(0, HELD, 0).applyMatrix4(m).divideScalar(k);
      const low = floor / k + 0.02;
      if (edge) {
        hilt.copy(edge.at).divideScalar(k);
        along.copy(edge.to).divideScalar(k).sub(hilt);
      }
      const reach = edge ? along.length() : 0;
      if (reach) along.divideScalar(reach);
      for (let c = 0; c < ROUND; c++) held[c].copy(over[c]).applyMatrix4(m).divideScalar(k);
      STREAMERS.forEach((s, i) => held[ROUND + i].set(Math.sin(s.a) * 0.27, -0.06, Math.cos(s.a) * 0.2).applyMatrix4(m).divideScalar(k));
      // Where each bead would be if it only went where it's told: part of the way over with the hips, part hanging straight.
      rest.forEach((r, i) => {
        const row = ROWS[Math.floor(i / ROUND)];
        v.copy(r).applyMatrix4(m).divideScalar(k);
        w.copy(r);
        w.y -= HELD;
        want[i].copy(w.applyQuaternion(upright).add(hips)).lerp(v, row.keeps);
      });
      if (anew) {
        want.forEach((p, i) => (now[i].copy(p), was[i].copy(p)));
        STREAMERS.forEach((s, i) => {
          for (let j = 0; j < LINKS; j++) {
            const p = now[beads.length + i * LINKS + j];
            const far = (s.long * j) / (LINKS - 1);
            p.set(Math.sin(s.a) * 0.34 * far, -far * 0.92, Math.cos(s.a) * 0.3 * far - 0.12 * far).applyQuaternion(upright).add(held[ROUND + i]);
            was[beads.length + i * LINKS + j].copy(p);
          }
        });
      }
      const steps = Math.min(4, Math.ceil(dt * 62));
      for (let s = 0; s < steps; s++) {
        const h = dt / steps;
        const drag = Math.exp(-2.4 * h);
        for (let i = 0; i < beads.length; i++) {
          const row = Math.floor(i / ROUND);
          const a = ((i % ROUND) / ROUND) * TAU;
          const p = now[i];
          v.copy(p).sub(was[i]).multiplyScalar(drag);
          was[i].copy(p);
          // (Blown about: billows that go round it, and up it.)
          const gust = (0.35 + 0.65 * row) * (Math.sin(t * 2.1 - row * 1.1 + a * 2) + 0.6 * Math.sin(t * 3.3 + a * 3 - row * 0.8));
          w.set(Math.sin(a), 0, Math.cos(a)).applyQuaternion(upright).multiplyScalar(gust * 0.75);
          w.x += 0.5 * row * Math.sin(t * 0.8);
          e.copy(want[i]).sub(p).multiplyScalar(ROWS[row].stiff);
          p.add(v).addScaledVector(w.add(e), h * h);
        }
        // Every string keeps its length, and the robe its room inside.
        for (let turnOf = 0; turnOf < 2; turnOf++)
          for (let i = 0; i < beads.length; i++) {
            const up = i < ROUND ? held[i] : now[i - ROUND];
            const long = v.copy(rest[i]).sub(over[i]).length();
            v.copy(now[i]).sub(up);
            const d = v.length() || 1;
            if (d > long * 1.04 || d < long * 0.8) now[i].copy(up).addScaledVector(v, (d > long ? long * 1.04 : long * 0.8) / d);
          }
        for (let r = 0; r < ROWS.length; r++) {
          middle[r].set(0, 0, 0);
          for (let c = 0; c < ROUND; c++) middle[r].addScaledVector(now[r * ROUND + c], 1 / ROUND);
          for (let c = 0; c < ROUND; c++) {
            const p = now[r * ROUND + c];
            const need = 0.78 * Math.hypot(rest[r * ROUND + c].x, rest[r * ROUND + c].z);
            const [dx, dz] = [p.x - middle[r].x, p.z - middle[r].z];
            const d = Math.hypot(dx, dz) || 1;
            if (d < need) {
              p.x = middle[r].x + (dx / d) * need;
              p.z = middle[r].z + (dz / d) * need;
            }
            if (reach) {
              v.copy(p).sub(hilt);
              const far = Math.min(reach, Math.max(0, v.dot(along)));
              v.addScaledVector(along, -far);
              const d1 = v.length() || 1;
              if (d1 < CLEAR) p.addScaledVector(v, (CLEAR - d1) / d1);
            }
            p.y = Math.max(p.y, low);
          }
        }
        // The streamers: lighter, and the wind has more to do with them.
        STREAMERS.forEach((s, i) => {
          const o = beads.length + i * LINKS;
          for (let j = 1; j < LINKS; j++) {
            const p = now[o + j];
            v.copy(p).sub(was[o + j]).multiplyScalar(Math.exp(-1.7 * h));
            was[o + j].copy(p);
            const end = j / (LINKS - 1);
            w.set(Math.sin(s.a) * (0.5 + 1.5 * Math.sin(t * 1.9 - end * 5 + i)), -1.9 + 0.9 * Math.sin(t * 1.3 - end * 4 + i * 1.7), Math.cos(s.a) * 0.4 - 1.1 + 1.6 * Math.sin(t * 2.3 - end * 6 + i * 2.1)).applyQuaternion(upright);
            p.add(v).addScaledVector(w, h * h * (0.4 + 1.2 * end));
          }
          now[o].copy(held[ROUND + i]);
          const link = s.long / (LINKS - 1);
          for (let again = 0; again < 3; again++)
            for (let j = 1; j < LINKS; j++) {
              const p = now[o + j];
              v.copy(p).sub(now[o + j - 1]);
              const d = v.length() || 1;
              const off = (d - link) / d;
              if (j === 1) p.addScaledVector(v, -off);
              else {
                p.addScaledVector(v, -off * 0.6);
                now[o + j - 1].addScaledVector(v, off * 0.4);
              }
              p.y = Math.max(p.y, low);
            }
        });
      }

      // The beads carry the robe: each turned the way its string goes.
      beads.forEach((b, i) => {
        w.copy(rest[i]).sub(over[i]).applyQuaternion(upright).normalize();
        v.copy(now[i]).sub(i < ROUND ? held[i] : now[i - ROUND]).normalize();
        b.position.copy(now[i]).multiplyScalar(k);
        b.quaternion.copy(turn.setFromUnitVectors(w, v)).multiply(upright);
        b.scale.setScalar(k);
      });
      STREAMERS.forEach((s, i) => {
        const o = beads.length + i * LINKS;
        for (let j = 0; j < LINKS; j++) {
          v.copy(now[o + Math.min(LINKS - 1, j + 1)]).sub(now[o + Math.max(0, j - 1)]).normalize();
          // (Across it: along the hip, turning over a little as it goes down.)
          const twist = 0.9 * Math.sin(t * 1.4 - j * 0.45 + i * 2) * (j / LINKS);
          w.set(Math.cos(s.a), 0, -Math.sin(s.a)).applyQuaternion(upright);
          w.addScaledVector(v, -w.dot(v)).normalize().applyQuaternion(q.setFromAxisAngle(v, twist));
          e.crossVectors(w, v);
          const wide = s.wide * (0.7 + 0.6 * Math.sin(Math.PI * Math.min(1, 0.15 + (0.85 * j) / LINKS)));
          ACROSS.forEach((x, a) => {
            const at3 = ((i * LINKS + j) * ACROSS.length + a) * 3;
            const p = now[o + j];
            spots[at3] = (p.x + w.x * x * wide) * k;
            spots[at3 + 1] = (p.y + w.y * x * wide) * k;
            spots[at3 + 2] = (p.z + w.z * x * wide) * k;
            faces[at3] = e.x;
            faces[at3 + 1] = e.y;
            faces[at3 + 2] = e.z;
          });
        }
      });
      strips.attributes.position.needsUpdate = strips.attributes.normal.needsUpdate = true;
      group.updateMatrixWorld(true);
    },
  };
}

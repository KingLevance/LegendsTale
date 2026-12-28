/* A dash, as each form does it (see DASHES in manners.ts for how the body's held, and MANNERS for who does which). The sim
   moves them; nothing here changes where or how fast.

   There's little to it, for the phone's sake. Whoever's being drawn has one drawing of small solid things (bats, bones,
   leaves: up to 48, all in one go), one of something bigger (a broom, a throne, a pair of jaws) and up to three shapes of
   themselves, each the very mesh they're made of with its bones stopped where they were: nothing's posed again. The rest is
   the sparks there are already. None of it's drawn when there's nothing of it to see. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { OutfitId } from '../engine/types';
import { paint } from './art';
import type { Character } from './characters';
import type { Lighting } from './lighting';
import { DASHES, type DashDef, type DashId, dashPose, MANNERS } from './manners';
import type { Particles } from './vfx';

const BITS = 48;
const GHOSTS = 3;
/** Pieces of the figure that go to make a shape of it: the body, a hat, what's in its hands. */
const PIECES = 4;
/** How long the sim's dash is (BLINK_TIME there), for what has to know how far through it is. */
const LONG = 0.24;

// ---------------------------------------------------------------------------------------------------------------
// Shapes, each made the first time somebody wants it. One unit or so across, coloured at their corners.

const tint = new THREE.Color();
/** (`fades`: to nothing round the edges of a patch of a ball, for light; its uv is how far across it is.) */
function dyed(g: THREE.BufferGeometry, color: string, to?: string, fades = false): THREE.BufferGeometry {
  const o = g.index ? g.toNonIndexed() : g;
  const n = o.attributes.position.count;
  const a = new THREE.Color(color);
  const b = new THREE.Color(to ?? color);
  const at = o.attributes.position;
  o.computeBoundingBox();
  const { min, max } = o.boundingBox!;
  const c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) tint.copy(a).lerp(b, (at.getY(i) - min.y) / Math.max(1e-4, max.y - min.y)).toArray(c, i * 3);
  if (fades) {
    const uv = o.attributes.uv;
    for (let i = 0; i < n; i++) {
      const k = Math.sin(Math.PI * uv.getX(i)) * Math.sin(Math.PI * uv.getY(i));
      for (let j = 0; j < 3; j++) c[i * 3 + j] *= k;
    }
  }
  o.setAttribute('color', new THREE.BufferAttribute(c, 3));
  if (!o.attributes.normal) o.computeVertexNormals();
  o.deleteAttribute('uv');
  return o;
}
const join = (...g: THREE.BufferGeometry[]) => mergeGeometries(g)!;
/** A flat shape out of corners given in threes. */
function flat(points: number[]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.computeVertexNormals();
  return g;
}
/** Something made of light: corners in threes, each with how bright it is there (none at all is not there at all, so an edge
    left dark is a soft one). */
function glowing(points: number[][]): THREE.BufferGeometry {
  const g = flat(points.flatMap((p) => p.slice(0, 3)));
  g.setAttribute('color', new THREE.Float32BufferAttribute(points.flatMap((p) => [p[3], p[3], p[3]]), 3));
  return g;
}
const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const cone = (r: number, h: number, n = 6) => new THREE.ConeGeometry(r, h, n).translate(0, h / 2, 0);
const V = (x: number, y: number) => new THREE.Vector2(x, y);
function plate(points: THREE.Vector2[], deep: number) {
  return new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth: deep, bevelEnabled: false }).translate(0, 0, -deep / 2);
}

/** A round stick from one place to another, as thick as this at the one end and that at the other. */
function rod(a: number[], b: number[], r: number, to: number) {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const g = new THREE.CylinderGeometry(to, r, p.distanceTo(q), 6);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()));
  p.lerp(q, 0.5);
  return g.translate(p.x, p.y, p.z);
}

const SHAPES = {
  clod: () => dyed(new THREE.DodecahedronGeometry(0.5, 0).scale(1, 0.8, 1.1), '#ffffff'),
  spark: () => dyed(new THREE.OctahedronGeometry(0.5, 0).scale(0.35, 0.35, 1.4), '#ffffff'),
  shard: () => dyed(new THREE.OctahedronGeometry(0.5, 0).scale(0.42, 1.25, 0.34), '#7fd0ff', '#ffffff'),
  coin: () => join(dyed(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 14), '#ffc52e'), dyed(new THREE.CylinderGeometry(0.34, 0.34, 0.16, 10), '#ffe48a')),
  // (Two leaves of it, bent down the middle, so it catches the light as it turns.)
  leaf: () => dyed(flat([0, 0, -0.6, 0.3, 0.1, 0, 0, 0, 0.6, 0, 0, -0.6, 0, 0, 0.6, -0.3, 0.1, 0]), '#ffffff'),
  feather: () => join(dyed(flat([0, 0, -0.7, 0.17, 0.04, -0.1, 0, 0, 0.7, 0, 0, -0.7, 0, 0, 0.7, -0.17, 0.04, -0.1]), '#3f8fe8', '#9fd4ff'), dyed(box(0.03, 0.03, 1.5).translate(0, 0.01, -0.12), '#f4fbff')),
  // Wings up at the tips: turned over and back about its middle, it beats them.
  bat: () => {
    // (Three fingers with the skin scooped out between them: it's that edge that says bat.)
    const wing = (s: number) => {
      const edge = [[0.12, 0.02, 0.2], [0.55, 0.26, 0.34], [1.25, 0.3, 0.02], [0.92, 0.24, -0.1], [0.84, 0.2, -0.42], [0.58, 0.16, -0.14], [0.42, 0.1, -0.42], [0.26, 0.05, -0.16], [0.05, 0, -0.26]];
      const p: number[] = [];
      for (let i = 1; i < edge.length - 1; i++) for (const c of [edge[0], edge[i], edge[i + 1]]) p.push(c[0] * s, c[1], c[2]);
      return flat(p);
    };
    return join(dyed(wing(1), '#1d0812', '#4a1024'), dyed(wing(-1), '#1d0812', '#4a1024'), dyed(new THREE.OctahedronGeometry(0.17, 0).scale(0.85, 0.8, 1.6), '#1b0710'), ...[1, -1].flatMap((s) => [dyed(cone(0.06, 0.17, 4).translate(s * 0.08, 0.1, 0.16), '#1b0710'), dyed(new THREE.OctahedronGeometry(0.035, 0).translate(s * 0.07, 0.03, 0.27), '#ff4a5e')]));
  },
  bone: () => join(dyed(new THREE.CylinderGeometry(0.075, 0.075, 0.86, 7), '#efe6cd'), ...[1, -1].flatMap((e) => [1, -1].map((s) => dyed(new THREE.IcosahedronGeometry(0.125, 0).translate(s * 0.09, e * 0.45, 0), '#fff8e6')))),
  thorn: () => {
    // A bramble out of the ground, bent over at the tip.
    const g = new THREE.CylinderGeometry(0.015, 0.13, 1, 6, 4).translate(0, 0.5, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + 0.34 * p.getY(i) ** 2);
    const spine = (y: number, s: number) => dyed(cone(0.05, 0.2, 4).rotateZ(-s * 1.2).translate(0.34 * y * y + s * 0.07, y, 0), '#d8c27a');
    return join(dyed(g, '#3f6b2a', '#86b84a'), spine(0.3, 1), spine(0.5, -1), spine(0.68, 1));
  },
  slab: () => dyed(box(0.9, 1, 0.26).translate(0, 0.35, 0), '#4b4654', '#9a93a8'),
  cog: () => {
    const p: THREE.Vector2[] = [];
    for (let i = 0; i < 32; i++) p.push(V(Math.cos((i / 32) * Math.PI * 2) * (i % 4 < 2 ? 0.5 : 0.38), Math.sin((i / 32) * Math.PI * 2) * (i % 4 < 2 ? 0.5 : 0.38)));
    const s = new THREE.Shape(p);
    s.holes.push(new THREE.Path().absarc(0, 0, 0.16, 0, Math.PI * 2, true));
    return dyed(new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -0.06), '#c98a2c', '#ffd87a');
  },
  star: () => {
    const p: THREE.Vector2[] = [];
    for (let i = 0; i < 8; i++) p.push(V(Math.sin((i / 8) * Math.PI * 2) * (i % 2 ? 0.17 : 0.5), Math.cos((i / 8) * Math.PI * 2) * (i % 2 ? 0.17 : 0.5)));
    return dyed(plate(p, 0.1), '#ffffff');
  },
  hoop: () => dyed(new THREE.TorusGeometry(0.5, 0.03, 5, 30), '#ffffff'),
  blot: () => dyed(new THREE.CircleGeometry(0.5, 14).rotateX(-Math.PI / 2), '#ffffff'),
  tile: () => dyed(box(1, 0.02, 1), '#ffffff'),
  // A line of light: fat in the middle, nothing at the ends.
  streak: () => dyed(new THREE.OctahedronGeometry(0.5, 0), '#ffffff'),
  // What's pushed along in front: part of a dome, leading.
  bow: () => dyed(new THREE.SphereGeometry(1, 14, 6, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.24, Math.PI * 0.46), '#ffffff', undefined, true),
  broom: () => {
    const tail: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      tail.push(dyed(cone(0.055, 0.62, 4).rotateX(-Math.PI / 2 + 0.2 * Math.sin(a)).rotateY(0.24 * Math.cos(a)).translate(Math.cos(a) * 0.05, Math.sin(a) * 0.05, -0.62), i % 2 ? '#d99a3c' : '#b8742a'));
      tail[i].translate(Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0);
    }
    return join(dyed(new THREE.CylinderGeometry(0.036, 0.042, 1.75, 7).rotateX(Math.PI / 2).translate(0, 0, 0.18), '#7a4a26'), dyed(new THREE.CylinderGeometry(0.09, 0.075, 0.14, 8).rotateX(Math.PI / 2).translate(0, 0, -0.66), '#a02c2c'), ...tail);
  },
  throne: () => {
    // A high back of bones and points, arms with skulls for knobs, and no feet: it doesn't need them.
    const dark = '#2a1a3c';
    const pale = '#cbbfdc';
    return join(
      dyed(box(1.0, 0.16, 0.86).translate(0, 0.5, 0.02), dark, '#4a2f6a'),
      dyed(box(0.94, 0.44, 0.74).translate(0, 0.2, -0.02), '#150c20', dark),
      dyed(box(0.9, 1.35, 0.14).translate(0, 1.12, -0.42), dark, '#5b3a86'),
      ...[-0.4, -0.2, 0, 0.2, 0.4].map((x) => dyed(cone(0.1, 0.72 - Math.abs(x) * 0.9, 5).translate(x, 1.76, -0.42), pale, '#ffffff')),
      ...[1, -1].flatMap((s) => [dyed(box(0.13, 0.1, 0.8).translate(s * 0.52, 0.86, 0.04), pale), dyed(box(0.1, 0.36, 0.1).translate(s * 0.52, 0.66, 0.34), pale), dyed(new THREE.IcosahedronGeometry(0.12, 1).translate(s * 0.52, 0.94, 0.44), '#f4efe0'), ...[-0.18, 0.18].map((y) => dyed(box(0.34, 0.06, 0.05).rotateZ(s * 0.3).translate(s * 0.24, 1.15 + y, -0.33), pale))]),
    );
  },
  // One side of it: a leading spar and the feathers off it.
  wing: () => {
    const g: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 8; i++) {
      const k = i / 7;
      const len = 0.75 + 0.75 * Math.sin(Math.PI * (0.2 + 0.62 * k));
      const wide = 0.17;
      const [root, l, r, tip, mid] = [[0, -0.05, 0, 0.8], [-wide, len * 0.55, 0.03, 0.12], [wide, len * 0.55, 0.03, 0.12], [0, len, 0, 0.05], [0, len * 0.4, -0.02, 1]];
      g.push(glowing([root, l, mid, l, tip, mid, tip, r, mid, r, root, mid]).rotateZ(-(0.55 + 1.5 * k)).translate(0.02 + 0.42 * k, 0.24 - 0.12 * k, 0.012 * i));
    }
    return join(...g);
  },
  // A falling star, coming at +z: bright at the front, and nothing by the end of its tail.
  comet: () => {
    const g: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 4; i++) {
      const strip = (w: number, z: number, tail: number, k: number) => [w, -w].flatMap((x) => [[0, 0, z, k], [x, 0, z - 0.12, 0], [0, 0, tail, 0], [0, 0, z, k], [0, 0, z + 0.1, 0], [x, 0, z - 0.12, 0]]);
      g.push(glowing([...strip(0.5, 0.36, -0.5, 0.75), ...strip(0.2, 0.38, -0.2, 1)]).rotateZ((i * Math.PI) / 4));
    }
    return join(...g);
  },
  // Half a mouth: a gum bent round in front, and the teeth in it.
  jaw: () => {
    const g: THREE.BufferGeometry[] = [];
    const n = 11;
    for (let i = 0; i < n; i++) {
      const a = (i / (n - 1) - 0.5) * Math.PI * 1.25;
      const x = Math.sin(a) * 0.95;
      const z = Math.cos(a) * 0.95;
      const big = i % 2 ? 0.62 : 0.95;
      g.push(dyed(cone(0.16, big, 5).translate(x, 0, z), '#e8dcc0', '#fffdf2'));
      g.push(dyed(new THREE.IcosahedronGeometry(0.24, 0).scale(1, 0.75, 1).translate(x, -0.05, z), '#2a0f3e', '#5a2a86'));
    }
    return join(...g);
  },
  // A rip, upright: black, with a burning edge.
  tear: () => {
    const edge = (wide: number, tall: number, z: number, color: string, to: string) => {
      const p: THREE.Vector2[] = [];
      const n = 9;
      for (let i = 0; i <= n; i++) p.push(V(wide * Math.sin((Math.PI * i) / n) * (i % 2 ? 1.12 : 0.8), tall * (i / n - 0.5)));
      for (let i = n - 1; i > 0; i--) p.push(V(-wide * Math.sin((Math.PI * i) / n) * (i % 2 ? 0.82 : 1.1), tall * (i / n - 0.5) + 0.06));
      return dyed(new THREE.ShapeGeometry(new THREE.Shape(p)).translate(0, 0, z), color, to);
    };
    const rim = edge(0.5, 2.7, 0, '#ff5a1e', '#ff2038');
    return join(rim, edge(0.37, 2.42, 0.02, '#050208', '#12040a'), edge(0.37, 2.42, -0.02, '#050208', '#12040a'));
  },
  // Lightning, lying along z: one long, however long it's drawn out, bright down the middle and nothing at its edges.
  zigzag: () => {
    const n = 9;
    const pts = Array.from({ length: n + 1 }, (_, i) => {
      const end = i === 0 || i === n;
      return [end ? 0 : (i % 2 ? 1 : -1) * (0.05 + 0.24 * Math.abs(Math.sin(i * 5.3))), end ? 0 : 0.16 * Math.sin(i * 3.7), (i + (end ? 0 : 0.34 * Math.sin(i * 8.1))) / n - 0.5];
    });
    const g: number[][] = [];
    for (let i = 0; i < n; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      for (const [wx, wy] of [[0.13, 0], [-0.13, 0], [0, 0.13], [0, -0.13]]) {
        const [a2, b2] = [[a[0] + wx, a[1] + wy, a[2], 0], [b[0] + wx, b[1] + wy, b[2], 0]];
        g.push([...a, 1], a2, b2, [...a, 1], b2, [...b, 1]);
      }
    }
    return glowing(g);
  },
  // Two ribbons of air wound round z, thin at the front and gone by the back.
  swirl: () => {
    const g: number[][] = [];
    const n = 46;
    for (let s = 0; s < 3; s++) {
      const at = (i: number, wide: number, k: number) => {
        const u = i / n;
        const a = s * 2.09 + u * Math.PI * 3.1;
        const r = 0.16 + 0.4 * (1 - u) ** 0.7;
        return [Math.cos(a) * r, Math.sin(a) * r, u - 0.5 + wide, k * Math.sin(Math.PI * Math.min(1, u * 1.08)) ** 0.8];
      };
      for (let i = 0; i < n; i++) for (const w of [0.026, -0.026]) g.push(at(i, 0, 1), at(i, w, 0), at(i + 1, w, 0), at(i, 0, 1), at(i + 1, w, 0), at(i + 1, 0, 1));
    }
    return glowing(g);
  },
  // A firework: a paper tube with stripes on, a pointed cap, and a stick.
  rocket: () =>
    join(
      ...[0, 1, 2, 3, 4].map((i) => dyed(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 10).rotateX(Math.PI / 2).translate(0, 0, 0.32 - i * 0.16), i % 2 ? '#fff0cc' : '#d8402a')),
      dyed(cone(0.23, 0.34, 10).rotateX(Math.PI / 2).translate(0, 0, 0.56), '#ffc83a', '#ffe9a0'),
      dyed(box(0.05, 0.05, 1.5).translate(0, -0.2, -0.5), '#8a5a34', '#b88250'),
      dyed(cone(0.06, 0.16, 5).rotateX(-Math.PI / 2).translate(0, 0, -0.46), '#3a2a24'),
    ),
  // A leaf out of a book, with writing on it.
  page: () => join(dyed(box(0.62, 0.012, 0.84), '#f7ecd0'), ...[-0.26, -0.13, 0, 0.13, 0.26].flatMap((z, i) => [0.012, -0.012].map((y) => dyed(box(i === 4 ? 0.24 : 0.44, 0.006, 0.035).translate(i === 4 ? -0.1 : 0, y, z), '#6a5a8c')))),
  // A great book, open, facing up.
  book: () =>
    join(
      ...[1, -1].flatMap((s) => [
        dyed(box(0.86, 0.06, 1.2).rotateZ(s * 0.22).translate(s * 0.42, 0.02, 0), '#4a2f9a', '#6a48c8'),
        dyed(box(0.78, 0.12, 1.08).rotateZ(s * 0.18).translate(s * 0.4, 0.12, 0), '#e8d9b4', '#fff8e6'),
        ...[-0.36, -0.2, -0.04, 0.12, 0.28].map((z) => dyed(box(0.52, 0.01, 0.045).rotateZ(s * 0.18).translate(s * 0.42, 0.196, z), '#7a68a8')),
      ]),
      dyed(box(0.1, 0.1, 1.2), '#e2a93a'),
    ),
  // One stitch, half of it over the ground.
  stitch: () => dyed(new THREE.TorusGeometry(0.46, 0.085, 6, 10, Math.PI).scale(1, 0.62, 1).rotateY(Math.PI / 2), '#e8a81e', '#fff3a0'),
  // A darning needle as long as a man, going along z.
  needle: () =>
    join(
      dyed(new THREE.CylinderGeometry(0.02, 0.07, 1.5, 7).rotateX(Math.PI / 2).translate(0, 0, 0.55), '#9fb0cc', '#ffffff'),
      dyed(new THREE.TorusGeometry(0.13, 0.05, 6, 12).scale(0.7, 1.7, 1).rotateX(Math.PI / 2).translate(0, 0, -0.36), '#9fb0cc', '#ffffff'),
    ),
  // The first one there ever was: stone, not quite round, with a hole through it.
  wheel: () =>
    join(
      dyed(new THREE.CylinderGeometry(0.6, 0.6, 0.36, 11).rotateZ(Math.PI / 2), '#6e675f', '#b0a698'),
      ...[1, -1].flatMap((s) => [
        dyed(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 8).rotateZ(Math.PI / 2).translate(s * 0.18, 0, 0), '#1e1712'),
        ...[0, 1, 2, 3].map((i) => dyed(box(0.03, 0.26, 0.09).translate(s * 0.18, 0.36, 0).rotateX((i * Math.PI) / 2), '#ff6a1e', '#ffc04a')),
      ]),
    ),
  // A bush. It's got boots on.
  bush: () => {
    const lump = (r: number, x: number, y: number, z: number, a = '#4f7a2a', b = '#a4cc58') => dyed(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.92, 1).translate(x, y, z), a, b);
    return join(
      lump(0.5, 0, 0.62, 0), lump(0.36, 0.34, 0.52, 0.12), lump(0.38, -0.32, 0.5, -0.06), lump(0.34, 0.04, 0.95, -0.12), lump(0.32, -0.08, 0.5, 0.38), lump(0.3, 0.12, 0.5, -0.42),
      ...Array.from({ length: 16 }, (_, i) => dyed(flat([0, 0, 0, 0.09, 0.16, 0, 0, 0.36, 0, 0, 0, 0, 0, 0.36, 0, -0.09, 0.16, 0]).translate(0, 0.44, 0).rotateX(0.5 + (i % 4) * 0.36).rotateY(i * 2.4).translate(0, 0.62, 0), '#6f9a3a', '#d6ee86')),
      ...[1, -1].flatMap((s) => [
        dyed(new THREE.IcosahedronGeometry(0.075, 1).scale(1, 1.25, 0.6).translate(s * 0.13, 0.76, 0.6), '#ffffff'), dyed(new THREE.IcosahedronGeometry(0.04, 1).translate(s * 0.13, 0.76, 0.655), '#1a140e'),
        dyed(box(0.17, 0.13, 0.32).translate(s * 0.17, 0.07, 0.06), '#5c4630', '#8a6a48'),
      ]),
    );
  },
  // A kite big enough to hang off, nose along z: patches of whatever she had.
  kite: () => {
    const [nose, tail, l, r, keel] = [[0, 0.06, 1.05], [0, 0.1, -0.7], [1.45, -0.12, -0.5], [-1.45, -0.12, -0.5], [0, 0.28, 0.1]];
    const pole = (a: number[], b: number[]) => {
      const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
      const g = new THREE.CylinderGeometry(0.028, 0.028, p.distanceTo(q), 5);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()));
      const c = p.lerp(q, 0.5);
      return dyed(g.translate(c.x, c.y, c.z), '#6a4a30', '#a87c50');
    };
    return join(
      dyed(flat([...nose, ...l, ...keel]), '#f4efe2'), dyed(flat([...keel, ...l, ...tail]), '#2f8f86'), dyed(flat([...nose, ...keel, ...r]), '#e07a34'), dyed(flat([...keel, ...tail, ...r]), '#f4efe2'),
      pole(nose, l), pole(nose, r), pole(nose, tail), pole([0.75, 0, 0.1], [-0.75, 0, 0.1]), pole([0.34, -0.42, 0.12], [-0.34, -0.42, 0.12]), pole([0.34, -0.42, 0.12], [0.1, 0.16, 0.12]), pole([-0.34, -0.42, 0.12], [-0.1, 0.16, 0.12]),
    );
  },
  // Once and a half round, climbing: a length of ribbon, for whoever's in the middle of it.
  ribbon: () => {
    const p: number[] = [];
    const n = 34;
    const at = (i: number, up: number) => {
      const u = i / n;
      const a = u * Math.PI * 3.2;
      const r = 0.62 + 0.24 * u;
      const w = 0.17 * Math.sin(Math.PI * Math.min(1, 0.08 + u)) ** 0.6;
      return [Math.sin(a) * r, 0.5 * u + up * w, Math.cos(a) * r];
    };
    for (let i = 0; i < n; i++) p.push(...at(i, 0), ...at(i + 1, 0), ...at(i + 1, 1), ...at(i, 0), ...at(i + 1, 1), ...at(i, 1));
    return dyed(flat(p), '#ffffff');
  },
  // Two that go on four legs. (Made with their feet on the ground, looking along z.)
  bear: () => {
    const [fur, back, dark] = ['#6e4c2a', '#93994a', '#3a2918'];
    const lump = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, a = fur, b = back) => dyed(new THREE.IcosahedronGeometry(r, 1).scale(sx, sy, sz).translate(x, y, z), a, b);
    return join(
      lump(0.72, 0, 0.98, -0.32, 0.92, 0.9, 1.3), lump(0.6, 0, 1.2, 0.36, 1.05, 0.95, 0.95), lump(0.44, 0, 1.2, 1.02, 1, 0.94, 0.95),
      lump(0.25, 0, 1.06, 1.42, 0.95, 0.75, 1.15, fur, '#a8845a'), lump(0.09, 0, 1.16, 1.68, 1.3, 0.8, 0.7, '#17100a', '#17100a'),
      ...[1, -1].flatMap((s) => [
        lump(0.15, s * 0.32, 1.56, 0.92, 1, 1, 0.6), lump(0.06, s * 0.2, 1.32, 1.36, 1, 1, 0.8, '#ffb52e', '#ffe08a'),
        dyed(new THREE.CylinderGeometry(0.2, 0.24, 0.9, 7).rotateX(-0.42).translate(s * 0.36, 0.44, 0.68), dark, fur), lump(0.24, s * 0.36, 0.12, 0.9, 1, 0.6, 1.2, dark, fur),
        dyed(new THREE.CylinderGeometry(0.24, 0.2, 0.8, 7).rotateX(0.45).translate(s * 0.36, 0.42, -0.92), dark, fur), lump(0.22, s * 0.36, 0.12, -1.1, 1, 0.6, 1.2, dark, fur),
        ...[-0.12, 0, 0.12].map((x) => dyed(cone(0.045, 0.2, 4).rotateX(Math.PI / 2).translate(s * 0.36 + x, 0.08, 1.12), '#efe2c4')),
      ]),
    );
  },
  wolf: () => {
    const [a, b] = ['#6fb4f0', '#ffffff'];
    // (Flung out: a thigh, then a shin that's straighter down, then the paw.)
    const leg = (x: number, z: number, way: number) =>
      join(
        dyed(new THREE.CylinderGeometry(0.12, 0.07, 0.42, 6).translate(0, -0.18, 0).rotateX(-way * 0.85).translate(x, 0.7, z), a, b),
        dyed(new THREE.CylinderGeometry(0.066, 0.045, 0.4, 6).translate(0, -0.17, 0).rotateX(-way * 0.45).translate(x, 0.45, z + way * 0.28), a, b),
        dyed(new THREE.IcosahedronGeometry(0.075, 0).scale(0.9, 0.6, 1.3).translate(x, 0.12, z + way * 0.45 + 0.03), b),
      );
    const lump = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, c = a, e = b) => dyed(new THREE.IcosahedronGeometry(r, 1).scale(sx, sy, sz).translate(x, y, z), c, e);
    return join(
      lump(0.27, 0, 0.76, -0.06, 0.86, 0.95, 2.1), lump(0.31, 0, 0.76, 0.2, 0.9, 1, 1.15), lump(0.2, 0, 1.0, 0.56, 0.9, 1, 1.1), lump(0.19, 0, 1.12, 0.74, 1.05, 0.9, 1.05),
      dyed(cone(0.11, 0.36, 6).rotateX(Math.PI / 2 + 0.12).translate(0, 1.08, 0.82), a, b), lump(0.035, 0, 1.06, 1.17, 1, 1, 1, '#12304a', '#12304a'),
      dyed(cone(0.12, 0.72, 6).rotateX(-Math.PI / 2 + 0.3).translate(0, 0.8, -0.6), a, b),
      ...[1, -1].flatMap((s) => [
        dyed(cone(0.07, 0.24, 4).translate(s * 0.11, 1.22, 0.68), a, b), lump(0.032, s * 0.1, 1.17, 0.9, 1, 1, 1, '#0a2a4a', '#0a2a4a'),
        leg(s * 0.14, 0.3, 1), leg(s * 0.13, -0.42, -1),
      ]),
    );
  },
  // --- (The later forms'.)
  plume: () => join(dyed(flat([0, 0, -0.7, 0.17, 0.04, -0.1, 0, 0, 0.7, 0, 0, -0.7, 0, 0, 0.7, -0.17, 0.04, -0.1]), '#ffe9a8', '#ffffff'), dyed(box(0.03, 0.03, 1.5).translate(0, 0.01, -0.12), '#f0bf4a')),
  // Light, coming down: bright along the middle, gone at the sides and the top.
  shaft: () => {
    const g: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 4; i++) {
      const [w, h] = [0.85, 7];
      g.push(glowing([1, -1].flatMap((s) => [[0, 0, 0, 1], [s * w, 0, 0, 0], [s * w * 0.6, h, 0, 0], [0, 0, 0, 1], [s * w * 0.6, h, 0, 0], [0, h, 0, 0]])).rotateY((i * Math.PI) / 4));
    }
    return join(...g);
  },
  // A stag's, a good deal bigger than they were on the stag: made with where they grow from at nought, looking along z.
  antlers: () => {
    const beam = [[0.1, 0, 0], [0.42, 0.3, -0.12], [0.72, 0.72, -0.05], [0.84, 1.18, 0.18], [0.72, 1.56, 0.44]];
    const g: THREE.BufferGeometry[] = [];
    for (const s of [1, -1]) {
      const p = beam.map(([x, y, z]) => [x * s, y, z]);
      for (let i = 0; i < 4; i++) g.push(rod(p[i], p[i + 1], 0.085 - 0.014 * i, 0.07 - 0.014 * i));
      for (const [i, x, y, z] of [[0, 0.2, 0.2, 0.62], [1, 0.42, 0.42, 0.66], [2, 0.6, 0.86, 0.72], [3, 1.12, 1.44, 0.4], [2, 1.12, 0.86, 0.1]]) g.push(rod(p[i], [x * s, y, z], 0.055, 0.008));
    }
    return join(...g.map((x) => dyed(x, '#8fc25a', '#fbffe0')));
  },
  // A little hill with its top off, and what was in it.
  crater: () =>
    join(
      dyed(new THREE.CylinderGeometry(0.42, 1.05, 0.7, 9, 1, true).translate(0, 0.35, 0), '#2a2024', '#6a4a44'),
      dyed(new THREE.CylinderGeometry(0.42, 0.3, 0.3, 9, 1, true).translate(0, 0.56, 0), '#ff6a1e', '#3a2624'),
      dyed(new THREE.CircleGeometry(0.4, 9).rotateX(-Math.PI / 2).translate(0, 0.52, 0), '#ffd35a'),
      ...[0.3, 1.7, 3.0, 4.4, 5.5].map((a, i) => dyed(flat([-0.05, 0.66, 0.46, 0.05, 0.66, 0.46, 0.09 * (i % 2 ? 1 : -1), 0.1 + 0.08 * (i % 3), 0.98]).rotateY(a), '#ff4a10', '#ffc04a')),
    ),
  // A comber, a stride wide, curling over the way it's going.
  wave: () => {
    const side = [[-1.5, 0], [-0.95, 0.22], [-0.45, 0.62], [0, 1.02], [0.34, 1.2], [0.62, 1.14], [0.74, 0.94], [0.58, 0.98], [0.36, 0.86], [0.2, 0.52], [0.22, 0.2], [0.4, 0]];
    const wet = ['#1c6f8c', '#23809c', '#2f9cb4', '#57c0c8', '#c8f4f4', '#ffffff', '#ffffff', '#e8ffff', '#7fd8dc', '#2f9cb4', '#23809c', '#1c6f8c'];
    const [p, c]: number[][] = [[], []];
    const n = 8;
    const at = (i: number, k: number) => {
      const x = (i / n) * 2 - 1;
      const h = 1 - 0.42 * x * x;
      return [x * 1.05, side[k][1] * h, side[k][0] * (0.6 + 0.4 * h) - 0.3 * x * x];
    };
    for (let i = 0; i < n; i++) for (let k = 0; k < side.length - 1; k++) for (const [a, b] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i, k + 1]]) {
      p.push(...at(a, b));
      c.push(...tint.set(wet[b]).toArray());
    }
    // (And the ends of it, so you see the curl from the side.)
    for (const i of [0, n]) for (let k = 0; k < 5; k++) {
      const far = side.length - 1;
      for (const b of [k, k + 1, far - k - 1, k, far - k - 1, far - k]) {
        p.push(...at(i, b));
        c.push(...tint.set(wet[b]).multiplyScalar(0.8).toArray());
      }
    }
    const g = flat(p);
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return g;
  },
  // One small thunderhead, flat enough to sit on.
  cloud: () =>
    join(
      ...[[0, 0, 0, 0.5], [0.42, -0.04, 0.12, 0.36], [-0.44, -0.02, 0.05, 0.38], [0.12, 0.02, 0.44, 0.34], [-0.14, 0.02, -0.44, 0.36], [0.36, -0.06, -0.34, 0.28], [-0.4, -0.06, 0.4, 0.27]].map(([x, y, z, r]) => dyed(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.72, 1).translate(x, y, z), '#4a4f86', '#dfe4fa')),
      ...[[0.1, 0.1], [-0.3, -0.15]].map(([x, z]) => dyed(plate([V(0, 0), V(0.12, -0.2), V(0.04, -0.2), V(0.12, -0.46), V(-0.1, -0.16), V(-0.02, -0.16), V(-0.08, 0)], 0.05).translate(x, -0.24, z), '#ffd640', '#fff3a0')),
    ),
  // Sand, going round: bands of it, each further out than the one below.
  funnel: () => {
    const p: number[] = [];
    const n = 26;
    for (let s = 0; s < 5; s++) {
      const at = (i: number, up: number) => {
        const u = i / n;
        const a = s * 1.9 + u * Math.PI * 1.7;
        const y = s * 0.44 + 0.5 * u;
        const r = 0.22 + 0.2 * y ** 1.35;
        return [Math.sin(a) * r, y + up * 0.24 * Math.sin(Math.PI * u) ** 0.6, Math.cos(a) * r];
      };
      for (let i = 0; i < n; i++) p.push(...at(i, 0), ...at(i + 1, 0), ...at(i + 1, 1), ...at(i, 0), ...at(i + 1, 1), ...at(i, 1));
    }
    return dyed(flat(p), '#b97a3a', '#ffe4a4');
  },
  // A church door, with nothing round it: two pillars, a point, and the glass lit from behind.
  arch: () => {
    const side = (w: number, h: number, s: number, n = 7) => Array.from({ length: n + 1 }, (_, i) => V(s * w * Math.cos((i / n) * 1.12) ** 0.9 * (i === n ? 0 : 1), h + 1.0 * Math.sin((i / n) * 1.12) * (w / 0.72)));
    const outline = (w: number, h: number, foot: number) => [V(-w, foot), V(w, foot), ...side(w, h, 1), ...side(w, h, -1).reverse().slice(1)];
    const frame = new THREE.Shape(outline(0.84, 1.62, 0));
    frame.holes.push(new THREE.Path(outline(0.62, 1.62, 0.08)));
    const stone = new THREE.ExtrudeGeometry(frame, { depth: 0.3, bevelEnabled: false }).translate(0, 0, -0.15);
    const pane = (x: number, y: number, w: number, h: number, c: string) => dyed(box(w, h, 0.05).translate(x, y, 0), c, '#ffffff');
    return join(
      dyed(stone, '#d8cfbc', '#fffaf0'), dyed(new THREE.ShapeGeometry(new THREE.Shape(outline(0.62, 1.62, 0.08))), '#ffcf5a', '#fff6d8'),
      pane(-0.3, 0.55, 0.42, 0.72, '#e0544a'), pane(0.3, 0.55, 0.42, 0.72, '#3f7fd0'), pane(-0.3, 1.36, 0.42, 0.72, '#3fa86a'), pane(0.3, 1.36, 0.42, 0.72, '#e8a83a'), dyed(new THREE.TorusGeometry(0.22, 0.05, 5, 14).translate(0, 2.05, 0), '#e2a93a', '#ffe9a0'),
      ...[1, -1].map((s) => dyed(box(0.34, 0.2, 0.44).translate(s * 0.73, 0.1, 0), '#b8ad98')),
    );
  },
  // A ship's gun on its trucks, pointing along z and up a bit.
  cannon: () =>
    join(
      ...[
        dyed(new THREE.CylinderGeometry(0.27, 0.36, 1.5, 10).rotateX(Math.PI / 2), '#2c3038', '#5a626e'), dyed(new THREE.TorusGeometry(0.29, 0.07, 6, 12).translate(0, 0, 0.75), '#8a6a34', '#e8b64a'), dyed(new THREE.TorusGeometry(0.34, 0.05, 6, 12).translate(0, 0, -0.2), '#8a6a34', '#e8b64a'),
        dyed(new THREE.IcosahedronGeometry(0.16, 1).translate(0, 0, -0.88), '#5a626e'), dyed(new THREE.CircleGeometry(0.2, 10).translate(0, 0, 0.765), '#0c0a0c'),
      ].map((g) => g.rotateX(-0.42).translate(0, 0.72, 0)),
      ...[1, -1].flatMap((s) => [dyed(box(0.12, 0.42, 1.15).translate(s * 0.36, 0.44, -0.16), '#6a4226', '#a06a3c'), ...[0.22, -0.58].map((z) => dyed(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 9).rotateZ(Math.PI / 2).translate(s * 0.46, 0.2, z), '#4a2e1c', '#8a5a34'))]),
    ),
  // The new moon, on its back, going along z.
  moon: () => {
    const p: THREE.Vector2[] = [];
    const n = 14;
    for (let i = 0; i <= n; i++) p.push(V(Math.cos(Math.PI * (1.12 * (i / n) - 0.06)) * 1.2, -Math.sin(Math.PI * (1.12 * (i / n) - 0.06)) * 0.95));
    for (let i = n - 1; i > 0; i--) p.push(V(Math.cos(Math.PI * (1.12 * (i / n) - 0.06)) * 1.17, -Math.sin(Math.PI * (1.12 * (i / n) - 0.06)) * 0.5 + 0.02));
    return dyed(plate(p, 0.2).rotateY(Math.PI / 2), '#b9a2ff', '#ffffff');
  },
  rose: () => {
    const g: THREE.BufferGeometry[] = [dyed(new THREE.CylinderGeometry(0.022, 0.035, 0.74, 5).translate(0, 0.37, 0), '#2f6a34', '#5fa04a')];
    for (const s of [1, -1]) g.push(dyed(flat([0, 0.3, 0, s * 0.24, 0.42, 0.06, s * 0.1, 0.24, 0.02, 0, 0.3, 0, s * 0.12, 0.44, 0.02, s * 0.24, 0.42, 0.06]), '#4f8a3a', '#8fc25a'));
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) {
      const lean = 0.95 - r * 0.34;
      g.push(dyed(new THREE.SphereGeometry(0.15 - r * 0.02, 5, 3, 0, Math.PI, 0.2, 1.7).scale(1, 1.15, 0.5).translate(0, 0.13, 0).rotateX(lean).rotateY(((i + r * 0.5) / (5 - r)) * Math.PI * 2).translate(0, 0.72 + r * 0.03, 0), '#8a1436', r ? '#ff6a90' : '#e0436a'));
    }
    return join(...g);
  },
  // A hand, up out of the ground past the wrist, reaching.
  hand: () => {
    const bone = (a: number[], b: number[], r: number, to: number) => dyed(rod(a, b, r, to), '#a294bc', '#ffffff');
    const g = [bone([-0.04, -0.4, 0], [-0.045, 0.26, 0], 0.055, 0.045), bone([0.05, -0.4, 0], [0.045, 0.26, 0], 0.05, 0.04), dyed(new THREE.IcosahedronGeometry(0.085, 0).scale(1.2, 0.7, 0.8).translate(0, 0.28, 0), '#c8bed8', '#ffffff')];
    for (const [x, long, out] of [[-0.115, 0.2, -0.09], [-0.04, 0.26, -0.03], [0.04, 0.25, 0.03], [0.11, 0.19, 0.1]]) {
      const [k, m, e] = [[x, 0.5, 0], [x + out * 0.7, 0.5 + long * 0.62, 0.05], [x + out * 1.2, 0.5 + long, 0.17]];
      g.push(bone([x * 0.45, 0.3, 0], k, 0.034, 0.036), bone(k, m, 0.034, 0.028), bone(m, e, 0.028, 0.012));
    }
    g.push(bone([0.05, 0.31, 0.01], [0.17, 0.4, 0.07], 0.036, 0.032), bone([0.17, 0.4, 0.07], [0.24, 0.53, 0.14], 0.032, 0.014));
    return join(...g);
  },
  // A star that's one from anywhere you look at it.
  spangle: () => join(...[0, 1, 2].map((i) => dyed(new THREE.OctahedronGeometry(0.5, 0).scale(0.2, 1, 0.2).rotateX(i === 1 ? Math.PI / 2 : 0).rotateZ(i === 2 ? Math.PI / 2 : 0), '#ffffff')), dyed(new THREE.OctahedronGeometry(0.17, 0), '#ffffff')),
  // Black, and a bit see-through about the feet: a horse that's been dead a while and hasn't let it stop him.
  horse: () => {
    const [d, m, hot] = ['#1a1228', '#4a3470', '#d0a8ff'];
    const lump = (r: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, a = d, b = m) => dyed(new THREE.IcosahedronGeometry(r, 1).scale(sx, sy, sz).translate(x, y, z), a, b);
    const leg = (x: number, z: number, k: number[], f: number[]) => [dyed(rod([x, 0.86, z], [x, k[0], k[1]], 0.13, 0.07), d, m), dyed(rod([x, k[0], k[1]], [x, f[0], f[1]], 0.07, 0.05), hot, d), dyed(cone(0.1, 0.12, 6).translate(x, f[0] - 0.08, f[1]), hot, '#8a5ad0')];
    return join(
      lump(0.38, 0, 1.0, -0.42, 0.88, 0.92, 1.15), lump(0.36, 0, 1.0, 0.02, 0.86, 0.9, 1.3), lump(0.38, 0, 1.04, 0.42, 0.84, 1, 1),
      dyed(rod([0, 1.12, 0.5], [0, 1.68, 1.0], 0.27, 0.15), d, m), dyed(rod([0, 1.72, 0.96], [0, 1.44, 1.46], 0.17, 0.1), d, m),
      ...[1, -1].flatMap((s) => [dyed(cone(0.05, 0.18, 4).translate(s * 0.08, 1.8, 0.94), m), lump(0.04, s * 0.13, 1.68, 1.12, 1, 1, 1, '#ffffff', hot)]),
      ...[0, 1, 2, 3, 4].map((i) => dyed(flat([0, 1.86 - i * 0.14, 0.9 - i * 0.11, 0, 1.7 - i * 0.14, 0.76 - i * 0.11, 0.05 * (i % 2 ? 1 : -1), 1.84 - i * 0.1, 0.38 - i * 0.12]), '#7a4ac8', hot)),
      ...[0, 1, 2].map((i) => dyed(flat([0, 1.2, -0.74, 0, 1.02, -0.76, (i - 1) * 0.16, 0.96 + 0.1 * i, -1.6]), '#7a4ac8', hot)),
      dyed(box(0.42, 0.07, 0.5).translate(0, 1.36, 0), '#8f2438', '#c84a5e'),
      ...leg(0.17, 0.48, [0.72, 0.98], [0.4, 1.28]), ...leg(-0.17, 0.42, [0.56, 0.78], [0.42, 0.42]), ...leg(0.17, -0.5, [0.52, -0.72], [0.3, -1.16]), ...leg(-0.17, -0.56, [0.56, -0.34], [0.2, -0.62]),
    );
  },
  // A small one, but it's all there: shields down the side, a sail, and a face on the front.
  longship: () => {
    const n = 8;
    const [p, inside]: number[][] = [[], []];
    const rib = (i: number, k: number) => {
      const u = (i / n) * 2 - 1;
      const w = 0.52 * (1 - Math.abs(u) ** 2.4);
      const lift = 0.34 * Math.abs(u) ** 2.6;
      return [[-w, 0.42 + lift, u * 1.45], [-w * 0.72, 0.12 + lift, u * 1.35], [0, lift, u * 1.28], [w * 0.72, 0.12 + lift, u * 1.35], [w, 0.42 + lift, u * 1.45]][k];
    };
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) p.push(...rib(i, k), ...rib(i + 1, k), ...rib(i + 1, k + 1), ...rib(i, k), ...rib(i + 1, k + 1), ...rib(i, k + 1));
    for (let i = 1; i < n - 1; i++) {
      const [a, b, c, e] = [rib(i, 1), rib(i, 3), rib(i + 1, 1), rib(i + 1, 3)].map(([x, y, z]) => [x, y + 0.1, z]);
      inside.push(...a, ...b, ...c, ...b, ...e, ...c);
    }
    const sail = [-0.56, -0.28, 0, 0.28].map((x, i) => dyed(new THREE.CylinderGeometry(0.9, 0.9, 1.0, 3, 1, true, x * 1.1, 0.31).rotateX(0).translate(0, 1.72, -1.0), i % 2 ? '#f4efe2' : '#2f55c8'));
    return join(
      dyed(flat(p), '#5a3a24', '#b07a44'), dyed(flat(inside), '#c89858'), ...sail,
      dyed(rod([0, 0.2, -0.2], [0, 2.3, -0.2], 0.045, 0.035), '#7a5236'), dyed(rod([-0.62, 2.22, -0.14], [0.62, 2.22, -0.14], 0.03, 0.03), '#7a5236'),
      dyed(rod([0, 0.7, 1.42], [0, 1.4, 1.66], 0.1, 0.08), '#8a5a34', '#c8904c'), dyed(new THREE.IcosahedronGeometry(0.14, 0).scale(0.8, 0.8, 1.5).translate(0, 1.46, 1.8), '#8a5a34', '#e8b64a'), dyed(cone(0.05, 0.22, 4).rotateX(-0.9).translate(0, 1.54, 1.68), '#ffd640'), dyed(rod([0, 0.7, -1.42], [0, 1.24, -1.6], 0.09, 0.04), '#8a5a34', '#c8904c'),
      ...[1, -1].flatMap((s) => [-0.7, -0.25, 0.2, 0.65].map((z, i) => dyed(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 9).rotateZ(Math.PI / 2).translate(s * (0.53 - 0.12 * Math.abs(z)), 0.42, z), i % 2 ? '#ffd640' : '#c8403a', i % 2 ? '#fff0b0' : '#ff8a70'))),
    );
  },
  snowball: () => join(dyed(new THREE.IcosahedronGeometry(0.62, 2), '#a9cbe8', '#ffffff'), ...[[0.4, 0.42, 0.2], [-0.3, -0.42, 0.34], [0.1, 0.2, -0.58], [-0.5, 0.3, -0.16], [0.36, -0.4, -0.3]].map(([x, y, z], i) => dyed(new THREE.IcosahedronGeometry(0.16 + 0.03 * (i % 3), 1).translate(x, y, z), '#cfe4f6', '#ffffff')),
    // (One boot, and a hand.)
    dyed(box(0.2, 0.34, 0.2).translate(0, 0.66, 0.1), '#3f6a9c', '#5f5250'), dyed(new THREE.IcosahedronGeometry(0.13, 0).translate(0.1, -0.64, 0.12), '#86b4d0')),
} satisfies Record<string, () => THREE.BufferGeometry>;
type ShapeId = keyof typeof SHAPES;
const made = new Map<ShapeId, THREE.BufferGeometry>();
function shapeOf(id: ShapeId) {
  let g = made.get(id);
  if (!g) made.set(id, (g = SHAPES[id]()));
  return g;
}

// ---------------------------------------------------------------------------------------------------------------
// Paint. (One of each, kept: whatever form's worn, it's the same few programs, ready since the world was opened.)

/** Laid over what's behind as well as added to it, so that it's its own color against a bright sky or a lawn. */
function lightPaint() {
  return new THREE.ShaderMaterial({
    vertexShader: `
attribute vec3 color;
varying vec3 vTint;
void main() {
  vTint = color;
  vec4 p = vec4(position, 1.0);
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vTint *= instanceColor;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * p;
}`,
    fragmentShader: `
varying vec3 vTint;
void main() {
  float a = clamp(max(vTint.r, max(vTint.g, vTint.b)), 0.0, 1.0);
  // (Well under what it's to look like: the glow puts as much again on top, and it'd all go to yellow.)
  gl_FragColor = vec4(vTint * 0.55, a * 0.7);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
}
/** A shape somebody's left behind: solid, or as good as. It goes a dot at a time and not by being seen through (nothing to
    sort, and no far side of it showing through the near), and eaten into from here and there as it's done with. */
function ghostPaint() {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, uBody: { value: new THREE.Color() }, uEdge: { value: new THREE.Color() }, uThin: { value: 1 }, uGone: { value: 0 }, uOwn: { value: 0 }, uPuff: { value: 0 }, uGrain: { value: 1 }, uAt: { value: new THREE.Vector3() }, uRise: { value: 0 }, uFoot: { value: 0 } },
    vertexShader: `
#include <common>
#include <skinning_pars_vertex>
uniform float uPuff;
uniform float uGrain;
uniform vec3 uAt;
varying vec2 vMapAt;
varying vec3 vMade;
varying vec3 vFace;
varying vec3 vEye;
varying float vHigh;
void main() {
  vMapAt = uv;
  vMade = position * uGrain;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0);
  vec3 n = normalize(mat3(modelMatrix) * objectNormal);
  vec3 lump = floor(vMade * 3.0);
  vec3 way = fract(sin(vec3(dot(lump, vec3(12.9, 78.2, 37.7)), dot(lump, vec3(39.3, 11.1, 83.1)), dot(lump, vec3(73.1, 52.2, 9.7)))) * 437.5) - 0.5;
  w.xyz += uAt + (n * 0.7 + way * 1.5) * uPuff;
  vHigh = w.y;
  vec4 mv = viewMatrix * w;
  vFace = mat3(viewMatrix) * n;
  vEye = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `
uniform sampler2D map;
uniform vec3 uBody;
uniform vec3 uEdge;
uniform float uThin;
uniform float uGone;
uniform float uOwn;
uniform float uRise;
uniform float uFoot;
varying vec2 vMapAt;
varying vec3 vMade;
varying vec3 vFace;
varying vec3 vEye;
varying float vHigh;
float lumps(vec3 p) { return 0.5 + 0.25 * sin(p.x * 9.0 + 2.0 * sin(p.y * 7.0)) + 0.25 * sin(p.z * 8.0 + 3.0 * sin(p.x * 5.0 + p.y * 11.0)); }
void main() {
  float dots = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
  if (dots > uThin) discard;
  float n = mix(lumps(vMade), clamp((vHigh - uFoot) / 2.2, 0.0, 1.0) * 0.8 + 0.2 * lumps(vMade), uRise);
  if (n < uGone) discard;
  vec3 own = texture2D(map, vMapAt).rgb;
  float lum = dot(own, vec3(0.3, 0.59, 0.11));
  float rim = pow(1.0 - abs(dot(normalize(vFace), normalize(vEye))), 2.0);
  vec3 c = mix(uBody * (0.35 + 0.9 * lum), own * (0.6 + 0.4 * uBody), uOwn);
  c = mix(c, uEdge, clamp(rim * 0.85 + smoothstep(0.14, 0.0, n - uGone) * step(0.001, uGone), 0.0, 1.0));
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  });
}
const WHITE = (() => {
  const t = new THREE.DataTexture(new Uint8Array([210, 210, 210, 255]), 1, 1, THREE.RGBAFormat);
  t.needsUpdate = true;
  return t;
})();

// ---------------------------------------------------------------------------------------------------------------

/** What the dash does to whoever's drawn. */
export interface Taken {
  hidden: boolean;
  lift: number;
  tilt: number;
  roll: number;
  turn: number;
}
export interface DashFrame {
  dt: number;
  clock: number;
  /** Where they are, and the way they're drawn facing. */
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** The dash itself (the sim's), if there's one on that's to be drawn this way. */
  dash: { x: number; z: number; t: number } | null;
  ground(x: number, z: number): number;
  root: THREE.Object3D;
}
interface Bit {
  way: Way;
  /** How it's painted: a share of its shape's own colors. */
  color: string;
  x: number;
  y: number;
  z: number;
  vx?: number;
  vy?: number;
  vz?: number;
  life: number;
  size: number;
  /** Longer (or thinner) than it's made, along its own ways. */
  sx?: number;
  sy?: number;
  sz?: number;
  spin?: number;
  gravity?: number;
  drag?: number;
  yaw?: number;
  tilt?: number;
  /** Starts so long from now. */
  wait?: number;
}
/** `fall`: thrown, and bounces. `flap`: a bat. `flutter`: a leaf. `stand`: up out of the ground, and down again. `hang`: stays
    in the air where it is, opening out. `lie`: on the ground. `home`: thrown, and comes back to whoever dropped it. */
type Way = 'fall' | 'flap' | 'flutter' | 'stand' | 'hang' | 'lie' | 'home';

interface Script {
  /** The small things and the big one, by their shape, and whether they're light. */
  bits?: ShapeId;
  lit?: boolean;
  prop?: ShapeId;
  litProp?: boolean;
  begin?(d: Dashes): void;
  /** Each frame of the way. */
  go?(d: Dashes): void;
  end?(d: Dashes): void;
  /** The big thing's place, all the while there's anything to see of it (`on`: 0..1, there or going; `since`: it ended). */
  put?(d: Dashes, on: number, since: number): void;
}

const at = new THREE.Vector3();
const hand = new THREE.Vector3();
const turnQ = new THREE.Quaternion();
const eul = new THREE.Euler();
const size = new THREE.Vector3();
const mat = new THREE.Matrix4();
const shade = new THREE.Color();
const rnd = (w: number) => (Math.random() - 0.5) * 2 * w;
const sm = (k: number) => {
  const c = k < 0 ? 0 : k > 1 ? 1 : k;
  return c * c * (3 - 2 * c);
};
/** Out past where it's going, and back to it. */
const spring = (k: number) => {
  const c = Math.min(1, Math.max(0, k)) - 1;
  return 1 + 2.7 * c * c * c + 1.7 * c * c;
};

export class Dashes {
  readonly group = new THREE.Group();
  readonly taken: Taken = { hidden: false, lift: 0, tilt: 0, roll: 0, turn: 0 };
  id: DashId = 'poof';
  def: DashDef = DASHES.poof;
  private script: Script | null = null;
  private solid = paint('#ffffff', { side: THREE.DoubleSide, flatShading: true, shininess: 30 });
  private light = lightPaint();
  private bits: THREE.InstancedMesh | null = null;
  private prop: THREE.InstancedMesh | null = null;

  // The small things, each a row across these.
  private way: Way[] = Array.from({ length: BITS }, () => 'fall' as Way);
  private n = Float32Array;
  private p = new this.n(BITS * 3);
  private v = new this.n(BITS * 3);
  private s = new this.n(BITS * 3);
  private c = new this.n(BITS * 3);
  private age = new this.n(BITS).fill(1);
  private life = new this.n(BITS);
  private turn = new this.n(BITS * 3);
  private g = new this.n(BITS);
  private drag = new this.n(BITS);
  private next = 0;
  private live = false;

  // Shapes left behind.
  private paints = Array.from({ length: GHOSTS * PIECES }, ghostPaint);
  private ghosts: { mesh: THREE.Mesh; from: THREE.Mesh; mat: THREE.ShaderMaterial }[][] = [];
  private left = Array.from({ length: GHOSTS }, () => ({ t: 1, life: 0, how: 'fade' as Fade, wait: 0, x: 0, z: 0 }));
  /** Something to have their paint ready by, on a figure and on a hat. */
  private ready: THREE.Mesh[] = [];

  // The dash there is, or was.
  private was: object | null = null;
  on = false;
  /** Seconds into it; since it ended; how much of the body it has. */
  t = 9;
  since = 9;
  private body = 0;
  private started = 0;
  /** Going backward, squared up to somebody: nothing that has to face the way it's going. */
  back = false;
  x = 0;
  y = 0;
  z = 0;
  sx = 0;
  sy = 0;
  sz = 0;
  dx = 0;
  dz = 1;
  /** The way it's going, as a turn. */
  yaw = 0;
  clock = 0;
  dt = 0;
  root: THREE.Object3D | null = null;
  P!: Particles;
  L!: Lighting;
  private gone = 0;
  private lx = 0;
  private lz = 0;
  ground: DashFrame['ground'] = () => 0;
  private hands = new Map<string, THREE.Object3D | null>();

  constructor() {
    this.solid.vertexColors = true;
    const tri = shapeOf('clod').clone();
    const n = tri.attributes.position.count;
    tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    tri.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4), 4));
    tri.setAttribute('skinWeight', new THREE.BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
    const bone = new THREE.Bone();
    const figure = new THREE.SkinnedMesh(tri, this.paints[0]);
    figure.add(bone);
    figure.bind(new THREE.Skeleton([bone]));
    this.ready.push(figure, new THREE.Mesh(tri, this.paints[0]));
    for (const m of [this.solid, this.light]) {
      const one = new THREE.InstancedMesh(shapeOf('clod'), m, 1);
      one.setMatrixAt(0, mat.makeScale(0.01, 0.01, 0.01));
      one.setColorAt(0, shade.set('#ffffff'));
      this.ready.push(one);
    }
    for (const p of this.paints) p.uniforms.map.value = WHITE;
    for (const m of this.ready) {
      m.visible = false;
      m.frustumCulled = false;
      m.scale.setScalar(0.01);
      m.position.y = -40;
      this.group.add(m);
    }
  }

  /** Whether this form has a way of its own (or it's the usual puff, which scene.ts has always done). */
  get own() {
    return !!this.script;
  }

  /** For whoever's to be drawn from now on. */
  dress(form: OutfitId, ch: Character | null) {
    this.id = ch ? MANNERS[form].dash : 'poof';
    this.def = DASHES[this.id];
    this.script = this.id === 'poof' ? null : SCRIPTS[this.id];
    this.taken.hidden = false;
    this.taken.lift = this.taken.tilt = this.taken.roll = this.taken.turn = 0;
    this.on = this.live = false;
    this.t = this.since = 9;
    this.body = 0;
    this.hands.clear();
    this.age.fill(1);
    this.life.fill(0);
    for (const m of [this.bits, this.prop]) {
      m?.removeFromParent();
      m?.dispose();
    }
    this.bits = this.make(this.script?.bits, BITS, this.script?.lit);
    this.prop = this.make(this.script?.prop, 4, this.script?.litProp);
    // Their own shape, to be left about.
    for (const g of this.ghosts)
      for (const { mesh } of g) {
        mesh.removeFromParent();
        (mesh as THREE.SkinnedMesh).skeleton?.dispose();
      }
    this.ghosts = [];
    const n = Math.min(GHOSTS, this.def.ghosts ?? 0);
    if (!n || !ch) return;
    const from = pieces(ch);
    for (let i = 0; i < n; i++) {
      this.left[i].life = 0;
      this.ghosts.push(from.map((o, j) => {
        const paintOf = this.paints[i * PIECES + j];
        const was = o as THREE.SkinnedMesh;
        let mesh: THREE.Mesh;
        if (was.isSkinnedMesh) {
          // (The bones' last places are copied into it, and it's never asked to work out any: see once in bones.ts.)
          const sk = new THREE.Skeleton(was.skeleton.bones, was.skeleton.boneInverses) as THREE.Skeleton & { lsOnce?: boolean };
          sk.lsOnce = true;
          sk.update = () => {};
          sk.computeBoneTexture();
          const m = new THREE.SkinnedMesh(o.geometry, paintOf);
          m.bind(sk, was.bindMatrix);
          mesh = m;
        } else {
          mesh = new THREE.Mesh(o.geometry, paintOf);
          mesh.matrixAutoUpdate = false;
        }
        mesh.frustumCulled = false;
        mesh.visible = false;
        paintOf.uniforms.map.value = (o.material as THREE.MeshPhongMaterial).map ?? WHITE;
        // (Some of the models are made twice the size of the others, and brought down: the grain in it is to be the same.)
        paintOf.uniforms.uGrain.value = 1;
        this.group.add(mesh);
        return { mesh, from: o, mat: paintOf };
      }));
    }
  }

  private make(id: ShapeId | undefined, n: number, lit = false) {
    if (!id) return null;
    const m = new THREE.InstancedMesh(shapeOf(id), lit ? this.light : this.solid, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, shade.set('#ffffff'));
    m.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    m.count = 0;
    m.visible = false;
    m.frustumCulled = false;
    m.renderOrder = lit ? 4 : 0;
    this.group.add(m);
    return m;
  }

  /** One frame, before they're put anywhere (what it does to them is in `taken`; the stance is returned). */
  update(f: DashFrame, P: Particles, L: Lighting): ReturnType<typeof dashPose> {
    const T = this.taken;
    if (!this.script) return null;
    const { def, script } = this;
    this.P = P;
    this.L = L;
    this.root = f.root;
    this.clock = f.clock;
    this.dt = f.dt;
    this.ground = f.ground;
    const [px, py, pz] = [this.x, this.y, this.z];
    this.x = f.x;
    this.y = f.y;
    this.z = f.z;
    this.t += f.dt;
    this.since += f.dt;
    if (f.dash && f.dash !== this.was && f.dt > 0) {
      // (From where they were a frame ago: the sim's already taken the first of it. Not, though, from the other side of
      // the world.)
      const near = Math.hypot(f.x - px, f.z - pz) < 4;
      this.sx = this.lx = near ? px : f.x;
      this.sy = near ? py : f.y;
      this.sz = this.lz = near ? pz : f.z;
      this.dx = f.dash.x;
      this.dz = f.dash.z;
      this.yaw = Math.atan2(f.dash.x, f.dash.z);
      this.back = !def.glides && Math.cos(f.yaw - this.yaw) < -0.5;
      this.t = this.started = f.dt;
      this.gone = 0;
      this.on = true;
      L.flash(this.sx, this.sy + 1, this.sz, def.color, 9, 5, 0.3);
      script.begin?.(this);
    }
    this.was = f.dash;
    if (this.on) {
      script.go?.(this);
      this.lx = this.x;
      this.lz = this.z;
      if (!f.dash) {
        this.on = false;
        this.since = 0;
        script.end?.(this);
      }
    }
    // The body.
    const ends = def.bound ? Math.max(0, this.t / 0.32) : 0;
    this.body += ((this.on ? 1 : 0) - this.body) * (1 - Math.exp(-(this.on ? 45 : 12) * f.dt));
    if (this.body < 0.004 && !this.on) this.body = 0;
    const face = this.back ? 0 : 1;
    T.hidden = !!def.gone && this.on;
    const whole = (def.tilt ?? 0) > 6;
    T.tilt = whole ? (ends < 1 ? face * def.tilt! * sm(ends) : 0) : face * (def.tilt ?? 0) * this.body;
    T.lift = face * (def.bound ? (ends < 1 ? def.hop! * 4 * ends * (1 - ends) : 0) : (def.hop ?? 0) * this.body);
    if (def.rises && this.since < 0.16) T.lift = -def.rises * (1 - sm(this.since / 0.16));
    T.roll = 0;
    T.turn = def.spin && this.t < LONG * 1.1 ? def.spin * sm(this.t / (LONG * 1.1)) : 0;
    if (this.id === 'windup' && this.on) T.roll = 0.1 * (Math.floor(this.t * 40) % 2 ? 1 : -1);
    this.stepBits(f.dt);
    this.stepGhosts(f.dt);
    if (this.prop) {
      const there = this.t < 9 && (this.on || this.since < 0.6);
      this.prop.visible = there;
      this.prop.count = 0;
      if (there) {
        script.put?.(this, this.on ? 1 : Math.max(0, 1 - this.since / 0.28), this.on ? 0 : this.since);
        this.prop.instanceMatrix.needsUpdate = true;
        this.prop.instanceColor!.needsUpdate = true;
        if (!this.prop.count) this.prop.visible = false;
      }
    }
    return this.on && !this.back ? dashPose(this.id) : null;
  }

  // --- For the scripts.

  /** At every so many meters of the way there's been since the last frame. */
  every(spacing: number, f: (x: number, y: number, z: number, n: number) => void) {
    const long = Math.hypot(this.x - this.lx, this.z - this.lz);
    let from = this.gone;
    this.gone += long;
    for (let k = Math.floor(from / spacing) + 1; k * spacing <= this.gone; k++) {
      const u = long ? (k * spacing - from) / long : 0;
      const [x, z] = [this.lx + (this.x - this.lx) * u, this.lz + (this.z - this.lz) * u];
      f(x, Math.max(this.ground(x, z), this.y - 0.1), z, k);
    }
    from = 0;
  }
  /** Where a hand (or anything else by name) was last drawn. */
  where(name: string): THREE.Vector3 | null {
    let b = this.hands.get(name);
    if (b === undefined) this.hands.set(name, (b = this.root?.getObjectByName(name) ?? null));
    return b ? hand.setFromMatrixPosition(b.matrixWorld) : null;
  }
  bit(b: Bit) {
    const i = this.next;
    this.next = (i + 1) % BITS;
    const o = i * 3;
    this.way[i] = b.way;
    this.p[o] = b.x;
    this.p[o + 1] = b.y;
    this.p[o + 2] = b.z;
    this.v[o] = b.vx ?? 0;
    this.v[o + 1] = b.vy ?? 0;
    this.v[o + 2] = b.vz ?? 0;
    this.s[o] = b.size * (b.sx ?? 1);
    this.s[o + 1] = b.size * (b.sy ?? 1);
    this.s[o + 2] = b.size * (b.sz ?? 1);
    shade.set(b.color).toArray(this.c, o);
    this.age[i] = -(b.wait ?? 0);
    this.life[i] = b.life;
    this.turn[o] = b.yaw ?? Math.random() * 6.28;
    this.turn[o + 1] = b.tilt ?? (b.way === 'stand' || b.way === 'hang' || b.way === 'lie' ? 0 : Math.random() * 6.28);
    this.turn[o + 2] = b.spin ?? 0;
    this.g[i] = b.gravity ?? 0;
    this.drag[i] = b.drag ?? 0;
    this.live = true;
  }
  /** The big one (or its other half) put somewhere: `turn` a turn about the upright, then tipped over forward, then to the side. */
  big(i: number, x: number, y: number, z: number, yaw: number, tilt: number, roll: number, w: number, h: number, d: number, color: string, bright = 1) {
    if (!this.prop || w <= 0.001) return;
    this.prop.setMatrixAt(i, mat.compose(at.set(x, y, z), turnQ.setFromEuler(eul.set(tilt, yaw, roll, 'YXZ')), size.set(w, h, d)));
    this.prop.setColorAt(i, shade.set(color).multiplyScalar(bright));
    this.prop.count = Math.max(this.prop.count, i + 1);
  }
  /** A shape of them left here, just as they stand; `ahead`: not here, but that far on. */
  leave(i: number, life: number, how: Fade, body: string, edge: string, ahead = 0, wait = 0) {
    const g = this.ghosts[i];
    if (!g) return;
    const gx = this.dx * ahead;
    const gz = this.dz * ahead;
    const foot = this.ground(this.sx + gx, this.sz + gz);
    Object.assign(this.left[i], { t: 0, life, how, wait, x: this.sx + gx, z: this.sz + gz });
    for (const { mesh, from, mat: m } of g) {
      const sk = (mesh as THREE.SkinnedMesh).skeleton;
      if (sk) {
        sk.boneMatrices!.set((from as THREE.SkinnedMesh).skeleton.boneMatrices!);
        sk.boneTexture!.needsUpdate = true;
      } else {
        mesh.matrix.copy(from.matrixWorld);
        mesh.matrixWorldNeedsUpdate = true;
      }
      const u = m.uniforms;
      u.uBody.value.set(body);
      u.uEdge.value.set(edge);
      u.uAt.value.set(gx, ahead ? foot - this.ground(this.sx, this.sz) : 0, gz);
      u.uFoot.value = foot;
      u.uOwn.value = how === 'husk' ? 0.55 : 0;
      u.uRise.value = how === 'husk' ? 1 : 0;
      u.uPuff.value = u.uGone.value = 0;
      u.uThin.value = 1;
    }
  }

  private stepGhosts(dt: number) {
    for (let i = 0; i < this.ghosts.length; i++) {
      const l = this.left[i];
      if (l.wait > 0) l.wait -= dt;
      else if (l.t < l.life) l.t += dt;
      const k = l.life ? Math.min(1, l.t / l.life) : 1;
      const seen = k < 1 && l.wait <= 0;
      for (const { mesh, mat: m } of this.ghosts[i]) {
        mesh.visible = seen;
        if (!seen) continue;
        const u = m.uniforms;
        if (l.how === 'fade') {
          u.uThin.value = k < 0.35 ? 1 : 1 - 0.75 * sm((k - 0.35) / 0.65);
          u.uGone.value = Math.max(0, k - 0.45) * 1.3;
        } else if (l.how === 'husk') u.uGone.value = sm((k - 0.2) / 0.8) * 1.05;
        else if (l.how === 'burst') {
          u.uPuff.value = 0.75 * sm(k) * k;
          u.uGone.value = Math.max(0, k - 0.3) * 1.45;
        } else if (l.how === 'stars') {
          u.uGone.value = 0.25 + 0.8 * k;
          u.uPuff.value = 0.12 * k;
          u.uThin.value = 1 - 0.6 * k;
        } else u.uThin.value = 1 - sm(k);
      }
    }
  }
  /** One of them done with, now. */
  let(i: number) {
    const l = this.left[i];
    if (l.how !== 'going' && l.t < l.life) Object.assign(l, { how: 'going', t: 0, life: 0.09 });
  }
  /** How far on from the start they are. */
  get far() {
    return (this.x - this.sx) * this.dx + (this.z - this.sz) * this.dz;
  }

  private stepBits(dt: number) {
    const m = this.bits;
    if (!m) return;
    if (!this.live) {
      m.visible = false;
      return;
    }
    const { p, v, s, c, age, life, turn, clock } = this;
    let n = 0;
    let any = false;
    for (let i = 0; i < BITS; i++) {
      if (age[i] >= life[i]) continue;
      any = true;
      age[i] += dt;
      if (age[i] < 0 || age[i] >= life[i]) continue;
      const u = age[i] / life[i];
      const o = i * 3;
      const way = this.way[i];
      let k = Math.min(1, age[i] / 0.05) * Math.min(1, (1 - u) / 0.3);
      let bright = 1;
      let high = 1;
      if (way === 'stand') {
        k = spring(age[i] / 0.11) * (1 - sm((u - 0.6) / 0.4));
        turnQ.setFromEuler(eul.set(turn[o + 1], turn[o], 0, 'YXZ'));
      } else if (way === 'hang') {
        k = 0.45 + 0.55 * Math.sqrt(u);
        bright = (1 - u) ** 1.4;
        turnQ.setFromEuler(eul.set(turn[o + 1], turn[o], 0, 'YXZ'));
      } else if (way === 'lie') {
        k = Math.min(1, age[i] / 0.06);
        bright = this.script?.lit ? Math.min(1, (1 - u) * 1.6) : 1;
        if (!this.script?.lit) k *= 1 - sm((u - 0.4) / 0.6);
        turnQ.setFromEuler(eul.set(0, turn[o], 0, 'YXZ'));
      } else {
        const keep = Math.max(0, 1 - this.drag[i] * dt);
        v[o] *= keep;
        v[o + 1] = v[o + 1] * keep - this.g[i] * dt;
        v[o + 2] *= keep;
        p[o] += v[o] * dt;
        p[o + 1] += v[o + 1] * dt;
        p[o + 2] += v[o + 2] * dt;
        const spin = turn[o + 2];
        if (way === 'flap') {
          p[o + 1] += Math.sin(clock * 9 + i * 2.1) * 0.9 * dt;
          high = Math.sin(clock * 34 + i * 1.7) * 1.15;
          turnQ.setFromEuler(eul.set(-0.45, Math.atan2(v[o], v[o + 2]) + 0.5 * Math.sin(i * 2.4), 0.6 * Math.sin(clock * 6 + i), 'YXZ'));
        } else if (way === 'flutter') turnQ.setFromEuler(eul.set(0.9 * Math.sin(age[i] * 7 + turn[o + 1]), turn[o] + age[i] * spin, 0.9 * Math.cos(age[i] * 6 + turn[o]), 'YXZ'));
        else {
          turn[o] += spin * dt;
          turn[o + 1] += spin * 0.7 * dt;
          turnQ.setFromEuler(eul.set(turn[o], turn[o + 1], turn[o] * 0.4, 'XYZ'));
          const floor = this.ground(p[o], p[o + 2]) + 0.06;
          if (p[o + 1] < floor && v[o + 1] < 0) {
            p[o + 1] = floor;
            v[o + 1] *= -0.42;
            v[o] *= 0.62;
            v[o + 2] *= 0.62;
            turn[o + 2] *= 0.55;
          }
          if (way === 'home' && u > 0.45) {
            const g = sm((u - 0.45) / 0.55) ** 2;
            const h = 0.35 + ((i * 7) % 10) * 0.13;
            p[o] += (this.x - p[o]) * g;
            p[o + 1] += (this.y + h - p[o + 1]) * g;
            p[o + 2] += (this.z - p[o + 2]) * g;
          }
        }
      }
      m.setMatrixAt(n, mat.compose(at.set(p[o], p[o + 1], p[o + 2]), turnQ, size.set(s[o] * k, s[o + 1] * k * high, s[o + 2] * k)));
      m.setColorAt(n, shade.setRGB(c[o] * bright, c[o + 1] * bright, c[o + 2] * bright));
      n++;
    }
    this.live = any;
    m.count = n;
    m.visible = n > 0;
    if (!n) return;
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor!.needsUpdate = true;
  }

  dispose() {
    this.dress('wizard', null);
    for (const m of this.ready) (m as THREE.InstancedMesh).dispose?.();
    for (const m of [this.solid, this.light, ...this.paints]) m.dispose();
    this.group.removeFromParent();
  }
}
type Fade = 'fade' | 'husk' | 'burst' | 'stars' | 'going';

/** What to make a shape of somebody out of: the body, then whatever else there's room for, the largest first. */
function pieces(ch: Character): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  const rest: { m: THREE.Mesh; n: number }[] = [];
  ch.root.traverse((o) => {
    const m = o as THREE.Mesh;
    const paintOf = m.material as THREE.Material | undefined;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || !m.visible || !paintOf || Array.isArray(paintOf) || paintOf.transparent || !m.geometry.attributes.uv || !m.geometry.attributes.normal) return;
    if (/Cape|Cloak/.test(m.name)) return; // (it's cloth: made afresh every frame, wherever it hangs)
    if ((m as THREE.SkinnedMesh).isSkinnedMesh) out.push(m);
    else rest.push({ m, n: m.geometry.attributes.position.count });
  });
  out.sort((a, b) => b.geometry.attributes.position.count - a.geometry.attributes.position.count);
  rest.sort((a, b) => b.n - a.n);
  return [...out, ...rest.map((r) => r.m)].slice(0, PIECES);
}

// ---------------------------------------------------------------------------------------------------------------
// The dashes.

const DUST = { color: '#c9b592', fadeTo: '#efe6d2', glow: false } as const;
/** Dust along the ground where they've just gone by. */
const dust = (d: Dashes, spacing: number, big = 0.7, alpha = 0.5) => d.every(spacing, (x, y, z) => d.P.emit({ x: x + rnd(0.3), y: y + 0.15, z: z + rnd(0.3), vx: -d.dx, vy: 0.7, vz: -d.dz, spread: 0.6, life: 0.6, size: big, grow: 2, alpha, drag: 2, ...DUST }));
/** Up from the ground, thrown out to either side of the way they're going. */
const kick = (d: Dashes, x: number, y: number, z: number, side: number, out: number, up: number, on: number) => ({ x: x - d.dz * side * 0.3, y: y + 0.12, z: z + d.dx * side * 0.3, vx: d.dx * on - d.dz * side * out, vy: up, vz: d.dz * on + d.dx * side * out });

/** The stars of a constellation: so far apart along the way, to one side of it and the other. */
const STEP = 1.75;
const starAt = (d: Dashes, j: number): number[] => {
  const s = j ? (j % 2 ? 0.75 : -0.6) : 0;
  return [d.sx + d.dx * j * STEP - d.dz * s, d.sy + 1.1 + (j ? 0.55 * Math.sin(j * 2.3) : 0), d.sz + d.dz * j * STEP + d.dx * s];
};
const star = (d: Dashes, j: number) => {
  const [x, y, z] = starAt(d, j);
  d.bit({ way: 'hang', color: j % 2 ? '#fff2c0' : '#ffffff', x, y, z, life: 0.75, size: 0.75 + 0.15 * (j % 2), yaw: d.yaw });
  d.P.emit({ x, y, z, life: 0.45, size: 1.1, grow: 0.3, color: '#ffffff', fadeTo: d.def.color });
};

const SCRIPTS: Record<Exclude<DashId, 'poof'>, Script> = {
  lunge: {
    prop: 'streak',
    litProp: true,
    go(d) {
      const h = d.where('handr');
      const y = h ? h.y : d.y + 1.2;
      for (let i = 0; i < 2; i++) d.P.emit({ x: d.x + d.dx + rnd(0.15), y: y + rnd(0.15), z: d.z + d.dz + rnd(0.15), vx: -d.dx * 6, vz: -d.dz * 6, spread: 1.6, life: 0.25, size: 0.22, color: d.def.core, fadeTo: d.def.color, drag: 3 });
      dust(d, 1.3, 0.4, 0.35);
    },
    end(d) {
      const [x, y, z] = [d.x + d.dx * 1.2, d.y + 1.25, d.z + d.dz * 1.2];
      d.P.emit({ x, y, z, life: 0.16, size: 1.5, grow: 0.2, color: d.def.core, fadeTo: d.def.color });
      d.P.burst(x, y, z, 12, 5, { life: 0.3, size: 0.2, color: d.def.core, fadeTo: d.def.color, drag: 4 });
    },
    put(d, on) {
      // One line, from where it began to the point.
      const long = Math.max(0.4, d.far + 1.4);
      const [mx, mz] = [d.sx + d.dx * long * 0.5, d.sz + d.dz * long * 0.5];
      const y = (d.sy + d.y) / 2 + 1.22;
      const tip = Math.atan2(d.sy - d.y, long);
      d.big(0, mx, y, mz, d.yaw, tip, 0, 0.34 * on, 0.34 * on, long, d.def.color, on);
      d.big(1, mx, y, mz, d.yaw, tip, 0, 0.12 * on, 0.12 * on, long * 1.04, d.def.core, on);
    },
  },
  tumble: {
    bits: 'clod',
    go(d) {
      dust(d, 0.55, 0.75, 0.55);
      d.every(1.1, (x, y, z, n) => d.bit({ way: 'fall', color: n % 2 ? '#a88a5c' : '#7e9a4a', ...kick(d, x, y, z, n % 2 ? 1 : -1, 1.6, 2.6, 2), life: 0.6, size: 0.13, spin: 9, gravity: 12 }));
    },
    end(d) {
      d.P.ring(d.x, d.y + 0.1, d.z, 12, 2.6, { life: 0.5, size: 0.6, grow: 1.8, alpha: 0.45, drag: 3, ...DUST });
    },
  },
  broom: {
    prop: 'broom',
    bits: 'spark',
    lit: true,
    begin(d) {
      d.P.burst(d.sx, d.sy + 0.5, d.sz, 12, 3, { life: 0.6, size: 0.7, grow: 1.8, color: '#8a6f86', fadeTo: '#d8c8d4', alpha: 0.4, drag: 3, glow: false });
    },
    go(d) {
      // (Embers off the bristles.)
      const [x, y, z] = [d.x - d.dx * 1.1, d.y + 1.0, d.z - d.dz * 1.1];
      for (let i = 0; i < 4; i++) d.P.emit({ x: x + rnd(0.15), y: y + rnd(0.15), z: z + rnd(0.15), vx: -d.dx * 3, vz: -d.dz * 3, spread: 1, life: 0.6, size: 0.26, color: d.def.core, fadeTo: '#ff3d0c', gravity: 2, drag: 1.5 });
      d.every(0.8, (px, _y, pz) => d.bit({ way: 'fall', color: d.def.color, x: px, y: y + rnd(0.2), z: pz, vx: rnd(1), vy: 1.5, vz: rnd(1), life: 0.7, size: 0.13, spin: 8, gravity: 7 }));
    },
    put(d, on, since) {
      // (Off she gets, and away it goes by itself, up and over.)
      if (d.back) return;
      const k = Math.min(1, d.t / 0.05);
      const go = since * 6;
      d.big(0, d.x + d.dx * (0.1 + go), d.y + 1.02 + since * 4, d.z + d.dz * (0.1 + go), d.yaw, -since * 3, since * 8, k * Math.min(1, on * 2), k * Math.min(1, on * 2), k * Math.min(1, on * 2), '#ffffff');
    },
  },
  charge: {
    prop: 'bow',
    litProp: true,
    go(d) {
      for (const s of [1, -1]) for (let i = 0; i < 2; i++) d.P.emit({ ...kick(d, d.x, d.y, d.z, s, 2.4, 1.4, 1), spread: 0.8, life: 0.35, size: 0.2, color: d.def.core, fadeTo: d.def.color, gravity: 9, drag: 1 });
      dust(d, 0.8, 0.7, 0.45);
    },
    end(d) {
      d.P.burst(d.x + d.dx, d.y + 1.1, d.z + d.dz, 16, 6, { life: 0.35, size: 0.26, color: d.def.core, fadeTo: d.def.color, drag: 4 });
      d.P.ring(d.x, d.y + 0.1, d.z, 14, 3.4, { life: 0.4, size: 0.45, grow: 1.5, alpha: 0.45, drag: 3, ...DUST });
    },
    put(d, on, since) {
      if (d.back) return;
      const k = Math.min(1, d.t / 0.06) * (1 + since * 2.5);
      const b = on * on;
      d.big(0, d.x + d.dx * 0.15, d.y + 1.0, d.z + d.dz * 0.15, d.yaw, 0, 0, 0.95 * k, 1.2 * k, 1.15 * k, d.def.color, 0.6 * b);
      d.big(1, d.x + d.dx * 0.3, d.y + 1.0, d.z + d.dz * 0.3, d.yaw, 0, 0, 0.6 * k, 0.85 * k, 1.12 * k, d.def.core, 0.35 * b);
    },
  },
  afterimage: {
    begin(d) {
      d.leave(0, 0.42, 'fade', '#2f6f78', d.def.color);
    },
    go(d) {
      // (The second and the third where it is a third and two thirds of the way along.)
      const was = d.t - d.dt;
      for (const i of [1, 2]) if (was < i * 0.075 && d.t >= i * 0.075) d.leave(i, 0.36, 'fade', i === 1 ? '#3a8f94' : '#58c9b4', d.def.color);
      if (d.t < LONG) d.every(0.9, (x, y, z) => d.P.emit({ x: x + rnd(0.2), y: y + 0.9 + rnd(0.6), z: z + rnd(0.2), vx: d.dx * 5, vz: d.dz * 5, life: 0.25, size: 0.16, color: d.def.core, fadeTo: d.def.color, drag: 3 }));
    },
    end(d) {
      d.P.ring(d.x, d.y + 0.08, d.z, 9, 1.8, { life: 0.35, size: 0.4, grow: 1.6, alpha: 0.35, drag: 3, ...DUST });
    },
  },
  halos: {
    bits: 'hoop',
    lit: true,
    go(d) {
      d.every(2.1, (x, y, z, n) => {
        d.bit({ way: 'hang', color: '#ffb52e', x, y: y + 1.15, z, life: 0.6, size: 2.3 + 0.2 * n, sz: 1.3, yaw: d.yaw });
        d.bit({ way: 'hang', color: '#ffe08a', x, y: y + 1.15, z, life: 0.45, size: 1.9 + 0.2 * n, sz: 0.5, yaw: d.yaw });
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          d.P.emit({ x: x - d.dz * Math.cos(a) * 1.1, y: y + 1.15 + Math.sin(a) * 1.1, z: z + d.dx * Math.cos(a) * 1.1, vx: d.dx * 2 - d.dz * Math.cos(a) * 1.5, vy: Math.sin(a) * 1.5, vz: d.dz * 2 + d.dx * Math.cos(a) * 1.5, life: 0.5, size: 0.18, color: '#ffffff', fadeTo: d.def.color, drag: 2 });
        }
      });
    },
    end(d) {
      const [x, y, z] = [d.x + d.dx * 0.9, d.y + 1.3, d.z + d.dz * 0.9];
      d.P.emit({ x, y, z, life: 0.2, size: 1.7, grow: 0.3, color: '#ffffff', fadeTo: d.def.color });
      d.P.burst(x, y, z, 14, 4.5, { life: 0.4, size: 0.24, color: '#ffffff', fadeTo: d.def.color, drag: 3 });
    },
  },
  wings: {
    prop: 'wing',
    litProp: true,
    go(d) {
      for (let i = 0; i < 3; i++) d.P.emit({ x: d.x - d.dx * 0.6 + rnd(0.9), y: d.y + 1.2 + rnd(0.7), z: d.z - d.dz * 0.6 + rnd(0.9), vy: -0.4, spread: 0.3, life: 0.7, size: 0.2, color: '#ffffff', fadeTo: d.def.color, drag: 1 });
    },
    end(d) {
      d.P.burst(d.x - d.dx * 0.4, d.y + 1.5, d.z - d.dz * 0.4, 18, 3, { life: 0.8, size: 0.22, color: '#ffffff', fadeTo: d.def.color, gravity: 1.5, drag: 2.5 });
      d.P.ring(d.x, d.y + 0.1, d.z, 16, 3, { life: 0.4, size: 0.26, color: '#fffbe6', fadeTo: d.def.color, drag: 3 });
    },
    put(d, on, since) {
      if (d.back) return;
      // Thrown open, swept back by the going; shut and gone when it's over.
      const k = spring(d.t / 0.09) * (1 - 0.4 * sm(since / 0.28));
      const sweep = 0.35 + 0.5 * sm(d.t / LONG) + since * 2.4;
      for (const s of [1, -1]) d.big(s > 0 ? 0 : 1, d.x - d.dx * 0.28 + d.dz * s * 0.12, d.y + 1.0 + 0.15 * on, d.z - d.dz * 0.28 - d.dx * s * 0.12, d.yaw + s * sweep, 0.2, 0, s * 1.75 * k, 1.75 * k, 1, '#ffdf8c', on);
    },
  },
  coins: {
    bits: 'coin',
    begin(d) {
      for (let i = 0; i < 20; i++) d.bit({ way: 'fall', color: '#ffffff', x: d.sx + rnd(0.3), y: d.sy + 0.3 + Math.random() * 1.6, z: d.sz + rnd(0.3), vx: d.dx * (4 + Math.random() * 26) + rnd(1.4), vy: 1.5 + Math.random() * 3, vz: d.dz * (4 + Math.random() * 26) + rnd(1.4), life: 0.75 + Math.random() * 0.4, size: 0.3, spin: 10 + rnd(5), gravity: 15 });
      d.P.burst(d.sx, d.sy + 1.1, d.sz, 16, 3.5, { life: 0.5, size: 0.3, color: d.def.core, fadeTo: d.def.color, drag: 3 });
    },
    go(d) {
      d.every(0.5, (x, y, z) => d.P.emit({ x: x + rnd(0.3), y: y + 0.4 + Math.random() * 1.4, z: z + rnd(0.3), vx: d.dx * 3, vz: d.dz * 3, life: 0.4, size: 0.24, color: '#ffffff', fadeTo: d.def.color, drag: 2 }));
    },
    end(d) {
      for (let i = 0; i < 14; i++) d.bit({ way: 'fall', color: '#ffffff', x: d.x, y: d.y + 0.5 + Math.random() * 1.4, z: d.z, vx: rnd(3) + d.dx * 2, vy: 2 + Math.random() * 3, vz: rnd(3) + d.dz * 2, life: 0.7 + Math.random() * 0.4, size: 0.26, spin: 12, gravity: 15 });
      d.P.emit({ x: d.x, y: d.y + 1.1, z: d.z, life: 0.22, size: 2.6, grow: 0.3, color: d.def.core, fadeTo: d.def.color, alpha: 0.8 });
      d.P.burst(d.x, d.y + 1.1, d.z, 14, 4, { life: 0.45, size: 0.26, color: '#ffffff', fadeTo: d.def.color, drag: 3 });
    },
  },
  shade: {
    bits: 'blot',
    begin(d) {
      for (let i = 0; i < 12; i++) d.P.emit({ x: d.sx + rnd(0.35), y: d.sy + 0.2 + Math.random() * 1.6, z: d.sz + rnd(0.35), vy: -2.6, spread: 0.4, life: 0.45, size: 0.8, grow: 1.3, color: '#241038', fadeTo: '#0a0412', alpha: 0.6, drag: 2, glow: false });
      d.bit({ way: 'lie', color: '#0d0616', x: d.sx, y: d.sy + 0.05, z: d.sz, life: 0.5, size: 1.7 });
    },
    go(d) {
      d.every(0.42, (x, y, z, n) => d.bit({ way: 'lie', color: '#0d0616', x, y: y + 0.045 + 0.004 * (n % 3), z, life: 0.34, size: 1.05 + 0.25 * (n % 2), sz: 1.25, yaw: d.yaw }));
      // (Two small lights in it, going along.)
      for (const s of [1, -1]) d.P.emit({ x: d.x - d.dz * 0.13 * s, y: d.y + 0.12, z: d.z + d.dx * 0.13 * s, life: 0.12, size: 0.16, color: '#ffffff', fadeTo: d.def.color });
      d.every(1, (x, y, z) => d.P.emit({ x, y: y + 0.1, z, vy: 1, spread: 0.3, life: 0.6, size: 0.5, grow: 1.7, color: '#2a1342', fadeTo: '#0a0412', alpha: 0.4, drag: 1, glow: false }));
    },
    end(d) {
      d.bit({ way: 'lie', color: '#0d0616', x: d.x, y: d.y + 0.05, z: d.z, life: 0.55, size: 1.8 });
      for (let i = 0; i < 12; i++) d.P.emit({ x: d.x + rnd(0.4), y: d.y + 0.1, z: d.z + rnd(0.4), vy: 2.4, spread: 0.4, life: 0.5, size: 0.7, grow: 1.5, color: '#2a1342', fadeTo: '#0a0412', alpha: 0.5, drag: 1.5, glow: false });
      d.P.burst(d.x, d.y + 0.8, d.z, 8, 2.5, { life: 0.4, size: 0.2, color: '#f0d8ff', fadeTo: d.def.color, drag: 3 });
    },
  },
  windup: {
    bits: 'cog',
    begin(d) {
      for (let i = 0; i < 5; i++) d.bit({ way: 'fall', color: '#ffffff', x: d.sx - d.dx * 0.3, y: d.sy + 1.1 + rnd(0.2), z: d.sz - d.dz * 0.3, vx: -d.dx * (1 + Math.random() * 2) + rnd(1.6), vy: 2.5 + Math.random() * 2, vz: -d.dz * (1 + Math.random() * 2) + rnd(1.6), life: 0.8, size: 0.34 + Math.random() * 0.2, spin: 14, gravity: 13 });
    },
    go(d) {
      // (Little puffs, as if out of a funnel; and what's left in the spring.)
      d.every(1.15, (x, y, z, n) => {
        d.P.emit({ x: x - d.dx * 0.4, y: y + 1.0, z: z - d.dz * 0.4, vy: 0.9, spread: 0.15, life: 0.8, size: 0.8, grow: 1.9, color: '#ffffff', fadeTo: '#c8c2d4', alpha: 0.95, drag: 1, glow: false });
        d.bit({ way: 'fall', color: '#ffffff', ...kick(d, x, y, z, n % 2 ? 1 : -1, 1.3, 3, 1), life: 0.7, size: 0.3, spin: 16, gravity: 13 });
      });
      for (const s of [1, -1]) d.P.emit({ ...kick(d, d.x, d.y, d.z, s, 1, 0.8, -2), spread: 0.5, life: 0.3, size: 0.18, color: '#ffffff', fadeTo: d.def.color, gravity: 6 });
    },
    end(d) {
      d.P.ring(d.x, d.y + 0.15, d.z, 10, 2.2, { life: 0.45, size: 0.5, grow: 1.6, color: '#ffffff', fadeTo: '#d6d2de', alpha: 0.6, drag: 3, glow: false });
    },
  },
  bearcrawl: {
    bits: 'clod',
    go(d) {
      d.every(0.55, (x, y, z, n) => {
        const s = n % 2 ? 1 : -1;
        d.bit({ way: 'fall', color: n % 3 ? '#ffffff' : '#bfe6ff', ...kick(d, x, y, z, s, 1.8, 3 + Math.random() * 1.6, 3), life: 0.65, size: 0.24 + Math.random() * 0.18, spin: 8, gravity: 13 });
        d.P.emit({ ...kick(d, x, y, z, s, 1, 1.1, -1), spread: 0.4, life: 0.75, size: 1, grow: 1.9, color: '#ffffff', fadeTo: '#dff2ff', alpha: 0.85, drag: 1.6, glow: false });
      });
    },
    end(d) {
      d.P.ring(d.x, d.y + 0.15, d.z, 16, 3.6, { life: 0.55, size: 0.7, grow: 1.9, color: '#ffffff', fadeTo: '#dff2ff', alpha: 0.6, drag: 3, glow: false });
      for (let i = 0; i < 6; i++) d.bit({ way: 'fall', color: '#eaf7ff', x: d.x, y: d.y + 0.2, z: d.z, vx: d.dx * 3 + rnd(2.4), vy: 2.6 + Math.random() * 1.5, vz: d.dz * 3 + rnd(2.4), life: 0.6, size: 0.18, spin: 9, gravity: 13 });
    },
  },
  leaves: {
    bits: 'leaf',
    begin(d) {
      whirl(d, d.sx, d.sy, d.sz, 14, 3);
    },
    go(d) {
      d.every(0.3, (x, y, z, n) => {
        const a = n * 1.35;
        d.bit({ way: 'flutter', color: LEAVES[n % LEAVES.length], x: x - d.dz * Math.cos(a) * 0.55, y: y + 1 + Math.sin(a) * 0.65, z: z + d.dx * Math.cos(a) * 0.55, vx: d.dx * 5 + rnd(0.6), vy: rnd(1), vz: d.dz * 5 + rnd(0.6), life: 0.75, size: 0.5, spin: 7, gravity: 1.5, drag: 2.4 });
      });
      d.every(1, (x, y, z) => d.P.emit({ x: x + rnd(0.4), y: y + 1 + rnd(0.7), z: z + rnd(0.4), vx: d.dx * 4, vz: d.dz * 4, life: 0.35, size: 0.2, color: d.def.core, fadeTo: d.def.color, drag: 2 }));
    },
    end(d) {
      whirl(d, d.x, d.y, d.z, 14, 2.6);
    },
  },
  bats: {
    bits: 'bat',
    begin(d) {
      for (let i = 0; i < 11; i++) {
        const a = Math.random() * Math.PI * 2;
        const fast = 20 + Math.random() * 24;
        d.bit({ way: 'flap', color: '#ffffff', x: d.sx + Math.cos(a) * 0.3, y: d.sy + 0.4 + Math.random() * 1.6, z: d.sz + Math.sin(a) * 0.3, vx: d.dx * fast + Math.cos(a) * 3.2, vy: rnd(1.6), vz: d.dz * fast + Math.sin(a) * 3.2, life: 0.42 + Math.random() * 0.22, size: 0.46 + Math.random() * 0.2, drag: 1.6 });
      }
      mist(d, d.sx, d.sy, d.sz, 9);
    },
    go(d) {
      d.every(0.7, (x, y, z) => d.P.emit({ x: x + rnd(0.3), y: y + 0.6 + Math.random() * 0.9, z: z + rnd(0.3), vx: d.dx * 3, vz: d.dz * 3, spread: 0.4, life: 0.55, size: 0.7, grow: 1.6, color: '#3a0a18', fadeTo: '#120308', alpha: 0.42, drag: 2, glow: false }));
    },
    end(d) {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + rnd(0.3);
        d.bit({ way: 'flap', color: '#ffffff', x: d.x, y: d.y + 0.7 + Math.random(), z: d.z, vx: d.dx * 3 + Math.cos(a) * 4.5, vy: 1.6 + Math.random() * 2, vz: d.dz * 3 + Math.sin(a) * 4.5, life: 0.6 + Math.random() * 0.3, size: 0.46, drag: 1 });
      }
      mist(d, d.x, d.y, d.z, 7);
    },
  },
  burrow: {
    bits: 'thorn',
    begin(d) {
      earth(d, d.sx, d.sy, d.sz, 14);
    },
    go(d) {
      d.every(0.5, (x, y, z, n) => {
        const s = n % 2 ? 1 : -1;
        const o = 0.22 + Math.random() * 0.2;
        d.bit({ way: 'stand', color: n % 3 ? '#ffffff' : '#d8ffb0', x: x - d.dz * s * o, y: y - 0.04, z: z + d.dx * s * o, life: 0.7 + Math.random() * 0.25, size: 0.6 + Math.random() * 0.5, yaw: Math.random() * 6.28, tilt: rnd(0.25), wait: 0.03 });
        for (let i = 0; i < 2; i++) d.P.emit({ ...kick(d, x, y, z, s, 1.2, 2.2, 1), spread: 0.6, life: 0.6, size: 0.34, color: '#6b4a2c', fadeTo: '#4a3320', alpha: 0.95, gravity: 11, glow: false });
      });
    },
    end(d) {
      earth(d, d.x, d.y, d.z, 18);
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        d.bit({ way: 'stand', color: '#ffffff', x: d.x + Math.cos(a) * 0.75, y: d.y - 0.04, z: d.z + Math.sin(a) * 0.75, life: 0.65, size: 0.75 + 0.3 * (i % 2), yaw: -a, tilt: 0 });
      }
    },
  },
  swoop: {
    bits: 'feather',
    go(d) {
      // A line of air off each wingtip.
      for (const name of ['handr', 'handl']) {
        const h = d.where(name);
        if (h) for (let i = 0; i < 2; i++) d.P.emit({ x: h.x + d.dx * i * 0.5, y: h.y, z: h.z + d.dz * i * 0.5, life: 0.4, size: 0.3, grow: 0.3, color: '#ffffff', fadeTo: d.def.color, alpha: 0.85 });
      }
      d.every(0.75, (x, y, z, n) => d.bit({ way: 'flutter', color: n % 3 ? '#ffffff' : '#ffe08a', x: x + rnd(0.5), y: y + 0.9 + rnd(0.4), z: z + rnd(0.5), vx: d.dx * 3, vy: 0.8, vz: d.dz * 3, life: 0.95, size: 0.36, spin: 3, gravity: 1.8, drag: 2 }));
    },
    end(d) {
      for (let i = 0; i < 6; i++) d.bit({ way: 'flutter', color: '#ffffff', x: d.x + rnd(0.5), y: d.y + 1.2 + rnd(0.4), z: d.z + rnd(0.5), vx: rnd(2.4), vy: 1.5, vz: rnd(2.4), life: 1, size: 0.36, spin: 4, gravity: 1.9, drag: 1.8 });
      d.P.ring(d.x, d.y + 0.15, d.z, 14, 3.6, { life: 0.4, size: 0.4, grow: 1.4, color: '#ffffff', fadeTo: d.def.color, alpha: 0.5, drag: 3 });
    },
  },
  stampede: {
    bits: 'slab',
    go(d) {
      d.every(1.0, (x, y, z, n) => {
        for (const s of [1, -1]) d.bit({ way: 'stand', color: '#ffffff', x: x - d.dz * s * (0.75 + 0.15 * (n % 2)), y: y - 0.1, z: z + d.dx * s * (0.75 + 0.15 * (n % 2)), life: 0.8, size: 0.36 + Math.random() * 0.24, yaw: d.yaw + s * (Math.PI / 2) + rnd(0.3), tilt: 0.55 + rnd(0.15) });
        for (let i = 0; i < 3; i++) d.P.emit({ x: x + rnd(0.7), y: y + 0.1 + Math.random() * 1.4, z: z + rnd(0.7), life: 0.2, size: 0.26, color: '#ffffff', fadeTo: d.def.color });
      });
      dust(d, 0.6, 0.95, 0.5);
    },
    end(d) {
      d.L.flash(d.x, d.y + 1, d.z, d.def.color, 14, 7, 0.3);
      d.P.ring(d.x, d.y + 0.12, d.z, 18, 4.4, { life: 0.5, size: 0.75, grow: 1.9, alpha: 0.55, drag: 3, ...DUST });
      d.P.ring(d.x, d.y + 0.2, d.z, 14, 5, { life: 0.3, size: 0.24, color: '#ffffff', fadeTo: d.def.color, drag: 3 });
      for (let i = 0; i < 5; i++) {
        const a = d.yaw + (i / 4 - 0.5) * 2.4;
        d.bit({ way: 'stand', color: '#ffffff', x: d.x + Math.sin(a) * 1.25, y: d.y - 0.1, z: d.z + Math.cos(a) * 1.25, life: 0.75, size: 0.5, yaw: a, tilt: 0.6 });
      }
    },
  },
  bones: {
    bits: 'bone',
    begin(d) {
      for (let i = 0; i < 22; i++) {
        const fast = 20 + Math.random() * 20;
        d.bit({ way: 'home', color: i % 5 ? '#ffffff' : '#ffe9a8', x: d.sx + rnd(0.3), y: d.sy + 0.25 + Math.random() * 1.6, z: d.sz + rnd(0.3), vx: d.dx * fast + rnd(1.8), vy: 0.6 + Math.random() * 3.4, vz: d.dz * fast + rnd(1.8), life: 0.4, size: 0.5 + Math.random() * 0.4, spin: 18 + rnd(8), gravity: 20, drag: 0.8 });
      }
      d.P.burst(d.sx, d.sy + 1, d.sz, 10, 2.5, { life: 0.5, size: 0.24, color: d.def.core, fadeTo: d.def.color, drag: 3 });
    },
    go(d) {
      dust(d, 1, 0.5, 0.35);
      d.every(0.9, (x, y, z) => d.P.emit({ x: x + rnd(0.3), y: y + 0.5 + Math.random(), z: z + rnd(0.3), vx: d.dx * 5, vz: d.dz * 5, life: 0.3, size: 0.22, color: d.def.core, fadeTo: d.def.color, drag: 3 }));
    },
    end(d) {
      d.P.burst(d.x, d.y + 1.1, d.z, 14, 3.5, { life: 0.4, size: 0.24, color: d.def.core, fadeTo: d.def.color, drag: 4 });
      d.P.ring(d.x, d.y + 0.1, d.z, 9, 1.8, { life: 0.45, size: 0.5, grow: 1.7, alpha: 0.4, drag: 3, ...DUST });
    },
  },
  husk: {
    bits: 'shard',
    begin(d) {
      d.leave(0, 0.75, 'husk', '#8fd4ff', '#dff6ff');
      for (let i = 0; i < 9; i++) d.bit({ way: 'fall', color: i % 2 ? '#5a6478' : '#a9d8f4', x: d.sx + rnd(0.35), y: d.sy + 0.4 + (i / 9) * 1.4, z: d.sz + rnd(0.35), vx: rnd(1.4), vy: 0.6 + Math.random(), vz: rnd(1.4), life: 0.6, size: 0.24, spin: 9, gravity: 13, wait: 0.12 + (1 - i / 9) * 0.3 });
    },
    go(d) {
      d.every(0.5, (x, y, z) => d.P.emit({ x: x + rnd(0.35), y: y + 0.2, z: z + rnd(0.35), vx: d.dx, vy: 0.25, vz: d.dz, spread: 0.3, life: 0.9, size: 0.9, grow: 1.7, color: '#cfeaff', fadeTo: '#8fb8d8', alpha: 0.3, drag: 1.5, glow: false }));
      const h = d.where('handr');
      if (h) for (let i = 0; i < 2; i++) d.P.emit({ x: h.x - d.dx * 0.8, y: d.y + 0.12, z: h.z - d.dz * 0.8, vx: -d.dx * 2, vy: 2, vz: -d.dz * 2, spread: 1, life: 0.35, size: 0.16, color: '#ffffff', fadeTo: d.def.color, gravity: 8 });
    },
    end(d) {
      d.P.ring(d.x, d.y + 0.15, d.z, 12, 2.4, { life: 0.6, size: 0.7, grow: 1.8, color: '#dff2ff', fadeTo: '#8fb8d8', alpha: 0.4, drag: 3, glow: false });
    },
  },
  throne: {
    prop: 'throne',
    begin(d) {
      mist(d, d.sx, d.sy - 0.4, d.sz, 8, '#241038', '#0a0412');
    },
    go(d) {
      d.every(0.4, (x, y, z) => d.P.emit({ x: x + rnd(0.45), y: y + 0.15, z: z + rnd(0.45), vy: 0.5, spread: 0.3, life: 0.6, size: 0.85, grow: 1.6, color: '#2a1342', fadeTo: '#0a0412', alpha: 0.5, drag: 1, glow: false }));
      for (const s of [1, -1]) d.P.emit({ x: d.x - d.dz * 0.52 * s, y: d.y + 1.05, z: d.z + d.dx * 0.52 * s, vy: 0.8, spread: 0.2, life: 0.35, size: 0.26, color: '#ffffff', fadeTo: d.def.color });
    },
    end(d) {
      mist(d, d.x, d.y - 0.5, d.z, 8, '#241038', '#0a0412');
    },
    put(d, on, since) {
      // Up under him, along, and down again into whatever it came out of. (He faces the way he faces: it's under him.)
      const up = spring(d.t / 0.07);
      const down = sm(since / 0.4);
      const face = d.root ? d.root.rotation.y : d.yaw;
      if (since < 0.45) d.big(0, d.x - Math.sin(face) * (0.12 + since * 0.8), d.y - 1.9 * (1 - up) - 2.4 * down, d.z - Math.cos(face) * (0.12 + since * 0.8), face, 0, 0, 1.12, 1.12, 1.12, '#ffffff');
    },
  },
  leap: {
    bits: 'clod',
    begin(d) {
      d.P.ring(d.sx, d.sy + 0.12, d.sz, 14, 3, { life: 0.5, size: 0.7, grow: 1.8, alpha: 0.5, drag: 3, ...DUST });
      for (let i = 0; i < 6; i++) d.bit({ way: 'fall', color: '#8a6a48', x: d.sx + rnd(0.3), y: d.sy + 0.15, z: d.sz + rnd(0.3), vx: rnd(2) - d.dx, vy: 2.5 + Math.random() * 2, vz: rnd(2) - d.dz, life: 0.6, size: 0.18, spin: 8, gravity: 14 });
    },
    go(d) {
      d.every(0.8, (x, _y, z) => d.P.emit({ x: x + rnd(0.3), y: d.y + 0.9 + rnd(0.6), z: z + rnd(0.3), vy: 0.6, life: 0.4, size: 0.24, color: d.def.core, fadeTo: '#d8301a', drag: 1 }));
    },
    end(d) {
      // (All of him, on both feet.)
      d.L.flash(d.x, d.y + 0.8, d.z, d.def.color, 14, 7, 0.3);
      d.P.ring(d.x, d.y + 0.12, d.z, 22, 5, { life: 0.6, size: 0.95, grow: 2, alpha: 0.6, drag: 3, ...DUST });
      d.P.ring(d.x, d.y + 0.15, d.z, 18, 4, { life: 0.4, size: 0.3, color: d.def.core, fadeTo: '#ff3d0c', drag: 2.6 });
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        d.bit({ way: 'fall', color: i % 3 ? '#8a6a48' : '#ffa45a', x: d.x + Math.cos(a) * 0.6, y: d.y + 0.15, z: d.z + Math.sin(a) * 0.6, vx: Math.cos(a) * 2.6, vy: 3 + Math.random() * 2, vz: Math.sin(a) * 2.6, life: 0.7, size: 0.16 + Math.random() * 0.14, spin: 9, gravity: 14, wait: 0.06 });
      }
    },
  },
  rift: {
    prop: 'tear',
    begin(d) {
      fire(d, d.sx, d.sy, d.sz, 14);
    },
    go(d) {
      // (Something's going along under the skin of it.)
      d.every(0.4, (x, y, z) => {
        d.P.emit({ x: x + rnd(0.08), y: y + 0.08, z: z + rnd(0.08), vy: 0.7, spread: 0.2, life: 0.45, size: 0.3, color: d.def.core, fadeTo: d.def.color });
        d.P.emit({ x, y: y + 0.12, z, vy: 0.9, spread: 0.2, life: 0.6, size: 0.5, grow: 1.5, color: '#2a0810', fadeTo: '#0a0204', alpha: 0.5, glow: false });
      });
    },
    end(d) {
      fire(d, d.x, d.y, d.z, 18);
    },
    put(d, _on, since) {
      // Square to the way he's going: seen from the side it's a slit, so it's turned a little to whoever's watching.
      const first = Math.min(1, d.t / 0.04) * (1 - sm((d.t - 0.12) / 0.2));
      d.big(0, d.sx, d.sy + 1.15, d.sz, d.yaw + 0.75, 0, 0.12, 1.25 * first, 0.4 + 0.6 * first, 1, '#ffffff');
      if (!d.on) {
        const k = (1 - sm((since - 0.1) / 0.24)) * Math.min(1, since / 0.03 + 0.4);
        d.big(1, d.x - d.dx * 0.35, d.y + 1.15, d.z - d.dz * 0.35, d.yaw + 0.75, 0, -0.1, 1.45 * k, 0.4 + 0.65 * k, 1, '#ffffff');
      }
    },
  },
  rocket: {
    prop: 'rocket',
    begin(d) {
      d.P.burst(d.sx, d.sy + 0.6, d.sz, 14, 3, { life: 0.8, size: 0.9, grow: 2, color: '#8a7a74', fadeTo: '#d8d0cc', alpha: 0.5, drag: 3, glow: false });
    },
    go(d) {
      const [x, y, z] = [d.x - d.dx * 0.85, d.y + 1.42, d.z - d.dz * 0.85];
      for (let i = 0; i < 5; i++) d.P.emit({ x: x + rnd(0.1), y: y + rnd(0.1), z: z + rnd(0.1), vx: -d.dx * 9, vy: -1, vz: -d.dz * 9, spread: 1.4, life: 0.32, size: 0.42, color: i % 2 ? '#fff3c0' : d.def.core, fadeTo: '#ff3d0c', drag: 2 });
      d.every(0.45, (px, py, pz) => d.P.emit({ x: px - d.dx * 0.8, y: py + 1.45, z: pz - d.dz * 0.8, vy: 0.5, spread: 0.5, life: 0.95, size: 0.8, grow: 2.2, color: '#a89c96', fadeTo: '#e4dedb', alpha: 0.5, drag: 2, glow: false }));
    },
    end(d) {
      d.P.ring(d.x, d.y + 0.12, d.z, 14, 3, { life: 0.5, size: 0.7, grow: 1.9, alpha: 0.5, drag: 3, ...DUST });
      // (And off it goes: that's what they're for.)
      const [x, y, z] = [d.x - d.dx * 0.9, d.y + 2.3, d.z - d.dz * 0.9];
      ['#ff5a3c', '#ffd34a', '#7fe08a', '#6fc3ff'].forEach((color, i) => d.P.burst(x, y, z, 11, 3 + i, { life: 0.6, size: 0.26, color: '#ffffff', fadeTo: color, gravity: 4, drag: 2.2 }));
    },
    put(d, on, since) {
      if (d.back) return;
      // Spent: off it comes, over and over, and away.
      const k = spring(d.t / 0.06) * Math.min(1, on * 2.5);
      const f = since * 3;
      d.big(0, d.x - d.dx * (0.42 + f), d.y + 1.45 + since * 3 - since * since * 16, d.z - d.dz * (0.42 + f), d.yaw, -0.1 - since * 14, 0, 1.25 * k, 1.25 * k, 1.25 * k, '#ffffff');
    },
  },
  pages: {
    prop: 'book',
    bits: 'page',
    begin(d) {
      for (let i = 0; i < 26; i++) {
        const fast = 16 + Math.random() * 24;
        d.bit({ way: 'home', color: i % 4 ? '#ffffff' : '#e4d8ff', x: d.sx + rnd(0.35), y: d.sy + 0.3 + Math.random() * 1.5, z: d.sz + rnd(0.35), vx: d.dx * fast + rnd(2.4), vy: 0.8 + Math.random() * 3, vz: d.dz * fast + rnd(2.4), life: 0.42, size: 0.42 + Math.random() * 0.24, spin: 14 + rnd(6), gravity: 9, drag: 0.8 });
      }
    },
    go(d) {
      d.every(0.6, (x, y, z) => {
        d.bit({ way: 'flutter', color: '#ffffff', x: x + rnd(0.4), y: y + 0.7 + Math.random(), z: z + rnd(0.4), vx: d.dx * 4, vy: 0.6, vz: d.dz * 4, life: 0.8, size: 0.42, spin: 5, gravity: 1.6, drag: 2 });
        d.P.emit({ x: x + rnd(0.3), y: y + 0.9 + rnd(0.5), z: z + rnd(0.3), vx: d.dx * 4, vz: d.dz * 4, life: 0.4, size: 0.22, color: d.def.core, fadeTo: d.def.color, drag: 3 });
      });
    },
    end(d) {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        d.bit({ way: 'flutter', color: '#ffffff', x: d.x + Math.cos(a) * 0.3, y: d.y + 0.8 + Math.random() * 0.6, z: d.z + Math.sin(a) * 0.3, vx: Math.cos(a) * 3, vy: 2.2, vz: Math.sin(a) * 3, life: 0.95, size: 0.42, spin: 6, gravity: 2.4, drag: 1.8 });
      }
      d.P.burst(d.x, d.y + 0.9, d.z, 14, 3.5, { life: 0.45, size: 0.24, color: d.def.core, fadeTo: d.def.color, drag: 3 });
    },
    put(d, _on, since) {
      // One falls open under him and shuts on him; and the other's there already, opening to let him out.
      const shut = 1 - sm((d.t - 0.06) / 0.12);
      d.big(0, d.sx, d.sy + 0.12 + 0.9 * (1 - shut), d.sz, d.yaw, 0, 0, 1.3 * Math.max(0.002, shut), 1.3, 1.3 * Math.max(0.002, shut), '#ffffff');
      if (d.on) return;
      const open = spring(since / 0.12) * (1 - sm((since - 0.3) / 0.25));
      d.big(1, d.x, d.y + 0.1, d.z, d.yaw, 0, 0, 1.3 * Math.max(0.002, open), 1.3, 1.3 * Math.max(0.002, open), '#ffffff');
    },
  },
  needle: {
    prop: 'needle',
    bits: 'stitch',
    begin(d) {
      crackle(d, d.sx, d.sy, d.sz);
    },
    go(d) {
      d.every(1.15, (x, _y, z, n) => {
        d.bit({ way: 'lie', color: n % 2 ? '#ffffff' : '#ffe9b0', x, y: d.ground(x, z) - 0.03, z, life: 0.95, size: 1, yaw: d.yaw });
        d.P.burst(x, d.ground(x, z) + 0.15, z, 4, 2.4, { life: 0.35, size: 0.18, color: d.def.core, fadeTo: d.def.color, gravity: 7 });
      });
      d.P.emit({ x: d.x + d.dx * 2.6, y: d.y + 1.2, z: d.z + d.dz * 2.6, spread: 1.2, life: 0.25, size: 0.3, color: d.def.core, fadeTo: '#7fb2ff' });
    },
    end(d) {
      crackle(d, d.x, d.y, d.z);
      d.P.ring(d.x, d.y + 0.1, d.z, 12, 3, { life: 0.45, size: 0.55, grow: 1.7, alpha: 0.5, drag: 3, ...DUST });
    },
    put(d, on, since) {
      if (d.back) return;
      // In and out of the ground as it goes; and at the end, once more and down.
      const k = spring(d.t / 0.07) * Math.min(1, on * 2);
      const far = 1.75 + since * 6;
      const dip = Math.sin(d.t * 26) * 0.16;
      const [x, y, z] = [d.x + d.dx * far, d.y + 1.15 + dip - since * since * 26, d.z + d.dz * far];
      d.big(0, x, y, z, d.yaw, -Math.cos(d.t * 26) * 0.2 + since * 5, 0, 1.15 * k, 1.15 * k, 1.15 * k, '#ffffff');
    },
  },
  wheel: {
    prop: 'wheel',
    begin(d) {
      d.P.ring(d.sx, d.sy + 0.1, d.sz, 12, 2.6, { life: 0.4, size: 0.5, grow: 1.6, alpha: 0.45, drag: 3, ...DUST });
    },
    go(d) {
      d.every(0.32, (x, y, z, n) => {
        // (Alight all the way along where it's been.)
        d.P.emit({ x: x + rnd(0.12), y: y + 0.12, z: z + rnd(0.12), vy: 1, spread: 0.25, life: 0.6, size: 0.55, grow: 0.5, color: d.def.core, fadeTo: '#ff4a10' });
        if (n % 3 === 0) d.P.emit({ x, y: y + 0.4, z, vy: 1, spread: 0.3, life: 0.8, size: 0.7, grow: 2, color: '#5a4a44', fadeTo: '#a89c96', alpha: 0.45, drag: 1, glow: false });
      });
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * Math.PI * 2;
        d.P.emit({ x: d.x + d.dx * Math.cos(a) * 0.6, y: d.y + 0.6 + Math.sin(a) * 0.6, z: d.z + d.dz * Math.cos(a) * 0.6, vx: -d.dx * 2, vy: 1.4, vz: -d.dz * 2, life: 0.3, size: 0.42, color: '#ffd98a', fadeTo: '#ff4a10' });
      }
    },
    end(d) {
      d.L.flash(d.x, d.y + 1, d.z, d.def.color, 12, 6, 0.3);
      d.P.burst(d.x, d.y + 0.5, d.z, 16, 5, { life: 0.45, size: 0.28, color: d.def.core, fadeTo: '#ff4a10', gravity: 6, drag: 2 });
    },
    put(d, on, since) {
      if (d.back) return;
      // It goes on without him.
      const k = spring(d.t / 0.06) * Math.min(1, on * 2.2);
      const f = since * 9;
      const gone = Math.hypot(d.x - d.sx, d.z - d.sz) + f;
      const [x, z] = [d.x + d.dx * f, d.z + d.dz * f];
      d.big(0, x, (on < 1 ? d.ground(x, z) : d.y) + 0.6 * k, z, d.yaw, gone / 0.6, since * 1.6, k, k, k, '#ffffff');
    },
  },
  bush: {
    prop: 'bush',
    bits: 'leaf',
    begin(d) {
      whirl(d, d.sx, d.sy, d.sz, 12, 2.4);
    },
    go(d) {
      d.every(0.45, (x, y, z, n) => {
        d.bit({ way: 'flutter', color: LEAVES[n % 3], x: x + rnd(0.4), y: y + 0.4 + Math.random() * 0.7, z: z + rnd(0.4), vx: d.dx * 3 + rnd(1.5), vy: 1.6, vz: d.dz * 3 + rnd(1.5), life: 0.8, size: 0.34, spin: 6, gravity: 3, drag: 1.8 });
        d.P.emit({ x, y: y + 0.12, z, vy: 0.5, spread: 0.4, life: 0.5, size: 0.5, grow: 1.9, alpha: 0.45, drag: 2, ...DUST });
      });
    },
    end(d) {
      whirl(d, d.x, d.y, d.z, 18, 3);
    },
    put(d, on, since) {
      // Along on its toes, as fast as it can go; and it's only a bush for as long as anybody's looking.
      const k = spring(d.t / 0.07) * (d.on ? 1 : 1 - sm(since / 0.16));
      const go = d.on ? Math.sin(d.t * 52) : 0;
      d.big(0, d.x, d.y + 0.13 * Math.abs(go) * on, d.z, d.yaw, 0.12, go * 0.13, 1.2 * k, 1.2 * k * (1 + 0.07 * Math.abs(go)), 1.2 * k, '#ffffff');
    },
  },
  kite: {
    prop: 'kite',
    begin(d) {
      d.P.ring(d.sx, d.sy + 0.1, d.sz, 14, 3.4, { life: 0.4, size: 0.5, grow: 1.7, alpha: 0.45, drag: 3, ...DUST });
    },
    go(d) {
      // (A line of air off each end of it.)
      const up = d.y + d.taken.lift + 2.15;
      for (const s of [1, -1]) d.every(0.3, (x, _y, z) => d.P.emit({ x: x + d.dz * s * 1.6 - d.dx * 0.6, y: up, z: z - d.dx * s * 1.6 - d.dz * 0.6, life: 0.42, size: 0.2, grow: 0.3, color: d.def.core, fadeTo: d.def.color }));
      d.every(0.7, (x, y, z) => d.P.emit({ x: x + rnd(1.4), y: y + 0.5 + Math.random() * 1.6, z: z + rnd(1.4), vx: d.dx * 8, vz: d.dz * 8, life: 0.3, size: 0.24, color: '#ffffff', fadeTo: d.def.color, drag: 2 }));
    },
    end(d) {
      d.P.ring(d.x, d.y + 0.12, d.z, 16, 3, { life: 0.45, size: 0.3, color: d.def.core, fadeTo: d.def.color, drag: 3 });
    },
    put(d, on, since) {
      if (d.back) return;
      // Out with a snap, and off up by itself when she lets go.
      const k = spring(d.t / 0.08) * (d.on ? 1 : 1 - sm((since - 0.12) / 0.4));
      const wide = k * (d.on ? 1 : Math.max(0.05, 1 - since * 1.8));
      const f = since * 5;
      d.big(0, d.x + d.dx * f, d.y + d.taken.lift + 2.2 + since * 6 + 0.05 * Math.sin(d.t * 21), d.z + d.dz * f, d.yaw, -0.12 - since * 1.6, 0.07 * Math.sin(d.t * 17) * on, 1.15 * wide, 1.15 * k, 1.15 * k, '#ffffff');
    },
  },
  twirl: {
    prop: 'ribbon',
    bits: 'star',
    begin(d) {
      d.P.burst(d.sx, d.sy + 1, d.sz, 12, 3, { life: 0.5, size: 0.22, color: '#ffffff', fadeTo: d.def.color, drag: 3 });
    },
    go(d) {
      d.every(0.5, (x, y, z, n) => {
        const a = n * 2.1;
        d.bit({ way: 'fall', color: ['#ffd34a', '#ff9ec6', '#ffffff'][n % 3], x: x + Math.cos(a) * 0.6, y: y + 0.8 + rnd(0.6), z: z + Math.sin(a) * 0.6, vx: Math.cos(a) * 2 + d.dx * 2, vy: 1.8, vz: Math.sin(a) * 2 + d.dz * 2, life: 0.85, size: 0.26, spin: 6, gravity: 6, drag: 1.2 });
      });
      for (let i = 0; i < 2; i++) d.P.emit({ x: d.x + rnd(0.7), y: d.y + 0.3 + Math.random() * 1.6, z: d.z + rnd(0.7), vy: 0.4, life: 0.5, size: 0.2, color: '#ffffff', fadeTo: i ? '#ffd34a' : d.def.color });
    },
    end(d) {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        d.bit({ way: 'fall', color: ['#ffd34a', '#ff9ec6', '#ffffff'][i % 3], x: d.x, y: d.y + 1, z: d.z, vx: Math.cos(a) * 3.4, vy: 2.4, vz: Math.sin(a) * 3.4, life: 0.85, size: 0.3, spin: 7, gravity: 7, drag: 1.5 });
      }
      d.P.ring(d.x, d.y + 0.12, d.z, 18, 3.2, { life: 0.5, size: 0.28, color: '#fff3c4', fadeTo: d.def.color, drag: 3 });
    },
    put(d, on, since) {
      const k = spring(d.t / 0.1) * (0.4 + 0.6 * on) + since * 1.4;
      const thin = Math.max(0.02, on);
      d.big(0, d.x, d.y + 0.45, d.z, d.clock * 26, 0.12, 0, k, 1.5 * thin, k, '#ff8fbe');
      d.big(1, d.x, d.y + 0.75, d.z, d.clock * 26 + Math.PI, -0.12, 0, 0.8 * k, 1.5 * thin, 0.8 * k, '#ffcf3f');
    },
  },
  bolt: {
    prop: 'zigzag',
    litProp: true,
    begin(d) {
      crackle(d, d.sx, d.sy, d.sz);
    },
    go(d) {
      d.every(0.7, (x, y, z) => {
        d.P.emit({ x: x + rnd(0.5), y: y + 1.1 + rnd(0.6), z: z + rnd(0.5), spread: 2.5, life: 0.3, size: 0.24, color: '#ffffff', fadeTo: d.def.color, drag: 2 });
        d.P.emit({ x: x + rnd(0.2), y: y + 0.1, z: z + rnd(0.2), vy: 0.6, life: 0.6, size: 0.4, grow: 1.4, color: '#2a3a6a', fadeTo: '#0c1430', alpha: 0.4, glow: false });
      });
    },
    end(d) {
      crackle(d, d.x, d.y, d.z);
      d.L.flash(d.x, d.y + 1.4, d.z, d.def.color, 18, 9, 0.35);
      d.P.ring(d.x, d.y + 0.12, d.z, 18, 4.6, { life: 0.4, size: 0.3, color: '#ffffff', fadeTo: d.def.color, drag: 3 });
    },
    put(d, on, since) {
      // Down out of the sky on him; along; and down again there, with him in it. (It's never the same shape twice running.)
      const jig = Math.floor(d.clock * 32) * 2.2;
      const long = Math.max(0.5, d.far);
      const [mx, my, mz] = [d.sx + d.dx * long * 0.5, (d.sy + d.y) / 2 + 1.15, d.sz + d.dz * long * 0.5];
      const tip = Math.atan2(d.sy - d.y, long);
      const wide = 1.5 * Math.max(0.01, on);
      d.big(0, mx, my, mz, d.yaw, tip, jig, wide, wide, long * 1.05, d.def.color, on);
      d.big(1, mx, my, mz, d.yaw, tip, jig + 2.4, wide * 0.7, wide * 0.7, long * 1.05, d.def.core, on);
      const up = Math.max(0.002, 1 - sm((d.t - 0.03) / 0.13));
      d.big(2, d.sx, d.sy + 4, d.sz, 0, Math.PI / 2, jig, 2.2 * up, 2.2 * up, 8, d.def.core, up);
      const down = d.on ? 0.002 : Math.max(0.002, 1 - sm((since - 0.04) / 0.2));
      d.big(3, d.x, d.y + 4, d.z, 0, Math.PI / 2, jig, 2.6 * down, 2.6 * down, 8, d.def.core, down);
    },
  },
  gale: {
    prop: 'swirl',
    litProp: true,
    go(d) {
      dust(d, 0.9, 0.6, 0.35);
      d.every(0.5, (x, y, z, n) => d.P.emit({ x: x - d.dz * (n % 2 ? 0.7 : -0.7), y: y + 0.3 + Math.random() * 1.7, z: z + d.dx * (n % 2 ? 0.7 : -0.7), vx: -d.dx * 5, vz: -d.dz * 5, life: 0.4, size: 0.2, color: '#ffffff', fadeTo: d.def.color, drag: 1.5 }));
    },
    end(d) {
      d.P.ring(d.x, d.y + 0.12, d.z, 18, 4.4, { life: 0.45, size: 0.4, grow: 1.7, color: '#eafff8', fadeTo: d.def.color, alpha: 0.5, drag: 3 });
    },
    put(d, on, since) {
      if (d.back) return;
      const long = Math.min(5.5, Math.max(0.8, d.far + 0.8));
      const wide = 1.9 + since * 5;
      d.big(0, d.x - d.dx * (long * 0.5 - 0.5), d.y + 1.05, d.z - d.dz * (long * 0.5 - 0.5), d.yaw, 0, -d.clock * 17, wide, wide, long, d.def.color, on);
      d.big(1, d.x - d.dx * (long * 0.4 - 0.5), d.y + 1.05, d.z - d.dz * (long * 0.4 - 0.5), d.yaw, 0, -d.clock * 23 + 1, wide * 0.6, wide * 0.6, long * 0.8, d.def.core, on * 0.8);
    },
  },
  bearform: {
    prop: 'bear',
    bits: 'clod',
    begin(d) {
      earth(d, d.sx, d.sy, d.sz, 12);
    },
    go(d) {
      dust(d, 0.5, 1, 0.55);
      d.every(0.5, (x, y, z, n) => d.bit({ way: 'fall', color: n % 3 ? '#6b4a2c' : '#6f9a3e', ...kick(d, x, y, z, n % 2 ? 1 : -1, 2.2, 3.4, 1), life: 0.7, size: 0.18 + Math.random() * 0.16, spin: 9, gravity: 13 }));
    },
    end(d) {
      earth(d, d.x, d.y, d.z, 16);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        d.bit({ way: 'fall', color: i % 3 ? '#6b4a2c' : '#6f9a3e', x: d.x + Math.cos(a) * 0.4, y: d.y + 0.4 + Math.random() * 1.2, z: d.z + Math.sin(a) * 0.4, vx: Math.cos(a) * 3 + d.dx * 3, vy: 2 + Math.random() * 2.6, vz: Math.sin(a) * 3 + d.dz * 3, life: 0.8, size: 0.2 + Math.random() * 0.22, spin: 9, gravity: 14 });
      }
      d.P.ring(d.x, d.y + 0.12, d.z, 20, 4.6, { life: 0.55, size: 0.85, grow: 1.9, alpha: 0.55, drag: 3, ...DUST });
    },
    put(d, _on, since) {
      const k = spring(d.t / 0.06) * (d.on ? 1 : Math.max(0.002, 1 - sm(since / 0.09)));
      const leap = Math.abs(Math.sin(d.t * 15));
      d.big(0, d.x, d.y + 0.28 * leap, d.z, d.yaw, 0.2 * Math.cos(d.t * 15), 0, 1.1 * k, 1.1 * k, 1.1 * k, '#ffffff');
    },
  },
  pack: {
    prop: 'wolf',
    bits: 'shard',
    go(d) {
      d.every(0.6, (x, y, z, n) => {
        const s = n % 2 ? 1 : -1;
        d.P.emit({ x: x - d.dz * s * 1.15, y: y + 0.2, z: z + d.dx * s * 1.15, vy: 0.8, spread: 0.6, life: 0.7, size: 0.8, grow: 1.8, color: '#ffffff', fadeTo: '#bfe6ff', alpha: 0.6, drag: 1.8, glow: false });
        d.P.emit({ x: x + rnd(1.2), y: y + 0.5 + Math.random(), z: z + rnd(1.2), vx: d.dx * 3, vz: d.dz * 3, life: 0.5, size: 0.18, color: '#ffffff', fadeTo: d.def.color, drag: 2 });
        d.bit({ way: 'stand', color: '#dff2ff', x: x - d.dz * s * 0.45, y: y - 0.05, z: z + d.dx * s * 0.45, life: 0.6, size: 0.26, yaw: d.yaw, tilt: -0.5 });
      });
    },
    end(d) {
      d.P.ring(d.x, d.y + 0.12, d.z, 16, 3.6, { life: 0.55, size: 0.7, grow: 1.9, color: '#ffffff', fadeTo: '#bfe6ff', alpha: 0.6, drag: 3, glow: false });
    },
    put(d, _on, since) {
      // (One either side of him, a stride apart; and they go on a little way without him.)
      const k = spring(d.t / 0.08) * Math.max(0.002, 1 - sm(since / 0.42));
      const on = since * 8;
      [1, -1].forEach((s, i) => {
        const beat = d.clock * 24 + i * 1.9;
        const [x, z] = [d.x - d.dz * s * 1.2 + d.dx * (on - 0.25 * i), d.z + d.dx * s * 1.2 + d.dz * (on - 0.25 * i)];
        d.big(i, x, Math.max(d.ground(x, z), d.y - 0.6) + 0.3 * Math.abs(Math.sin(beat / 2)), z, d.yaw, 0.26 * Math.cos(beat / 2), 0, k, k, k, '#e8f6ff');
      });
    },
  },
  descent: {
    bits: 'plume',
    prop: 'shaft',
    litProp: true,
    begin(d) {
      for (let i = 0; i < 9; i++) d.bit({ way: 'flutter', color: '#ffffff', x: d.sx + rnd(0.7), y: d.sy + 0.8 + Math.random() * 1.2, z: d.sz + rnd(0.7), vx: rnd(1.4), vy: 1, vz: rnd(1.4), life: 0.95, size: 0.5, spin: 4, gravity: 2, drag: 1.8 });
    },
    go(d) {
      d.every(0.9, (x, _y, z) => d.bit({ way: 'flutter', color: '#ffffff', x: x + rnd(0.9), y: d.y + 1.6 + rnd(0.4), z: z + rnd(0.9), vy: 0.6, life: 0.9, size: 0.42, spin: 4, gravity: 2.4, drag: 1.6 }));
      for (let i = 0; i < 2; i++) d.P.emit({ x: d.x + rnd(0.9), y: d.y + 1 + Math.random() * 1.4, z: d.z + rnd(0.9), vy: -0.5, life: 0.55, size: 0.2, color: '#ffffff', fadeTo: d.def.color });
    },
    end(d) {
      d.L.flash(d.x, d.y + 1.2, d.z, d.def.color, 11, 6, 0.35);
      d.P.ring(d.x, d.y + 0.12, d.z, 18, 3.8, { life: 0.5, size: 0.32, color: '#fffbe6', fadeTo: d.def.color, drag: 3 });
    },
    put(d, on, since) {
      // One where they left from, going; and one where they come down.
      const from = Math.max(0, 1 - d.t / 0.3);
      d.big(0, d.sx, d.sy, d.sz, 0, 0, 0, 0.5 + from * 0.5, 1, 0.5 + from * 0.5, '#ffe08a', from);
      if (!d.on) d.big(1, d.x, d.y, d.z, 0.4, 0, 0, 0.6 + 0.8 * on, 1, 0.6 + 0.8 * on, '#ffe8a8', 1 - sm(since / 0.4));
    },
  },
  mote: {
    bits: 'spark',
    lit: true,
    begin(d) {
      d.P.burst(d.sx, d.sy + 1.1, d.sz, 18, 3.4, { life: 0.5, size: 0.24, color: '#ffffff', fadeTo: d.def.color, drag: 3 });
    },
    go(d) {
      const side = 0.75 * Math.sin(d.t * 46);
      const [x, y, z] = [d.x - d.dz * side, d.y + 1.15 + 0.4 * Math.sin(d.t * 31 + 1), d.z + d.dx * side];
      d.P.emit({ x, y, z, life: 0.1, size: 1.3, color: '#ffffff', fadeTo: d.def.color });
      for (let i = 0; i < 4; i++) d.P.emit({ x: x + rnd(0.12), y: y + rnd(0.12), z: z + rnd(0.12), spread: 0.7, life: 0.6, size: 0.24, color: i % 2 ? '#fff6b0' : '#ffffff', fadeTo: i % 2 ? '#f27ab0' : d.def.color, gravity: 1.5, drag: 1.4 });
      d.bit({ way: 'fall', color: Math.random() < 0.5 ? '#fff6b0' : d.def.color, x, y, z, vx: rnd(1.4), vy: 1.2, vz: rnd(1.4), life: 0.8, size: 0.16, spin: 9, gravity: 5, drag: 1 });
    },
    end(d) {
      d.P.burst(d.x, d.y + 1.1, d.z, 22, 3.6, { life: 0.6, size: 0.26, color: '#ffffff', fadeTo: d.def.color, gravity: 2, drag: 2.6 });
      d.P.ring(d.x, d.y + 0.6, d.z, 12, 2.2, { life: 0.4, size: 0.24, color: '#fff6b0', fadeTo: '#f27ab0', drag: 3 });
    },
  },
  antlers: {
    prop: 'antlers',
    bits: 'leaf',
    go(d) {
      d.every(0.5, (x, y, z, n) => {
        const s = n % 2 ? 1 : -1;
        d.bit({ way: 'flutter', color: LEAVES[n % LEAVES.length], ...kick(d, x, y, z, s, 2.6, 3.4, 3), life: 0.75, size: 0.34, spin: 7, gravity: 6, drag: 1.4 });
        d.P.emit({ ...kick(d, x, y, z, s, 1.8, 1.8, 1), spread: 0.6, life: 0.5, size: 0.3, color: '#6b4a2c', fadeTo: '#4a3320', alpha: 0.9, gravity: 11, glow: false });
      });
      d.P.emit({ x: d.x + d.dx * 1.3 + rnd(0.8), y: d.y + 1.4 + rnd(0.6), z: d.z + d.dz * 1.3 + rnd(0.8), life: 0.3, size: 0.24, color: '#ffffff', fadeTo: d.def.color });
    },
    end(d) {
      d.P.burst(d.x + d.dx * 1.2, d.y + 1.4, d.z + d.dz * 1.2, 16, 5, { life: 0.4, size: 0.26, color: d.def.core, fadeTo: d.def.color, drag: 3.5 });
      earth(d, d.x + d.dx * 0.5, d.y, d.z + d.dz * 0.5, 8);
    },
    put(d, on, since) {
      if (d.back) return;
      // Down, out in front of him; and up with a toss when he stops.
      const k = spring(d.t / 0.08) * Math.min(1, on * 1.8);
      d.big(0, d.x + d.dx * 0.72, d.y + 1.12 + since * 2.4, d.z + d.dz * 0.72, d.yaw, 1.05 - since * 5, 0, 1.15 * k, 1.15 * k, 1.15 * k, '#ffffff');
    },
  },
  eruption: {
    prop: 'crater',
    bits: 'clod',
    begin(d) {
      d.L.flash(d.sx, d.sy + 0.8, d.sz, d.def.color, 14, 7, 0.35);
      for (let i = 0; i < 12; i++) d.bit({ way: 'fall', color: i % 3 ? '#4a3034' : '#ff8a2a', x: d.sx + rnd(0.3), y: d.sy + 0.7, z: d.sz + rnd(0.3), vx: rnd(3) + d.dx * 3, vy: 5 + Math.random() * 4, vz: rnd(3) + d.dz * 3, life: 0.85, size: 0.16 + Math.random() * 0.12, spin: 9, gravity: 17 });
      for (let i = 0; i < 14; i++) d.P.emit({ x: d.sx + rnd(0.25), y: d.sy + 0.6, z: d.sz + rnd(0.25), vy: 5 + Math.random() * 5, spread: 1.2, life: 0.55, size: 0.6, color: i % 2 ? '#fff0b0' : d.def.core, fadeTo: '#ff3d0c', gravity: 9, drag: 1 });
    },
    go(d) {
      for (let i = 0; i < 3; i++) d.P.emit({ x: d.x + rnd(0.3), y: d.y + d.taken.lift + 0.3 + rnd(0.2), z: d.z + rnd(0.3), vx: -d.dx * 3, vy: -1, vz: -d.dz * 3, spread: 0.6, life: 0.4, size: 0.42, color: '#ffd98a', fadeTo: '#ff4a10' });
    },
    end(d) {
      d.L.flash(d.x, d.y + 0.8, d.z, d.def.color, 11, 6, 0.3);
      d.P.burst(d.x, d.y + 0.3, d.z, 18, 6, { life: 0.5, size: 0.34, color: d.def.core, fadeTo: '#ff3d0c', gravity: 8, drag: 2 });
      d.P.ring(d.x, d.y + 0.15, d.z, 14, 3.6, { life: 0.5, size: 0.7, grow: 1.8, color: '#4a3a38', fadeTo: '#a89c96', alpha: 0.5, drag: 3, glow: false });
    },
    put(d) {
      const k = spring(d.t / 0.09) * (1 - sm((d.t - 0.42) / 0.3));
      d.big(0, d.sx, d.sy - 0.06, d.sz, d.yaw, 0, 0, 1.1 * k, 1.05 * k, 1.1 * k, '#ffffff');
    },
  },
  wave: {
    prop: 'wave',
    bits: 'clod',
    begin(d) {
      d.P.ring(d.sx, d.sy + 0.1, d.sz, 14, 3, { life: 0.45, size: 0.4, color: '#ffffff', fadeTo: d.def.color, alpha: 0.8, drag: 3, glow: false });
    },
    go(d) {
      d.every(0.38, (x, y, z, n) => {
        const s = n % 2 ? 1 : -1;
        d.bit({ way: 'fall', color: n % 3 ? '#8fe0e4' : '#ffffff', ...kick(d, x - d.dz * s * 0.8, y + 0.5, z + d.dx * s * 0.8, s, 1.6, 3, 3), life: 0.55, size: 0.11, spin: 5, gravity: 13 });
        d.P.emit({ x: x + rnd(0.9), y: y + 0.2, z: z + rnd(0.9), vy: 0.6, spread: 0.6, life: 0.6, size: 0.6, grow: 1.6, color: '#ffffff', fadeTo: '#a5dede', alpha: 0.55, drag: 1.6, glow: false });
      });
    },
    end(d) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        d.bit({ way: 'fall', color: i % 3 ? '#8fe0e4' : '#ffffff', x: d.x, y: d.y + 0.4, z: d.z, vx: Math.cos(a) * 3 + d.dx * 3, vy: 3 + Math.random() * 2, vz: Math.sin(a) * 3 + d.dz * 3, life: 0.65, size: 0.13, spin: 5, gravity: 13 });
      }
      d.P.ring(d.x, d.y + 0.12, d.z, 18, 4, { life: 0.6, size: 0.7, grow: 1.8, color: '#ffffff', fadeTo: '#a5dede', alpha: 0.6, drag: 3, glow: false });
    },
    put(d, _on, since) {
      // Under his feet; and on it goes without him, and flat.
      const k = spring(d.t / 0.08);
      const down = 1 - sm(since / 0.36);
      const f = since * 7 - 0.1;
      const [x, z] = [d.x + d.dx * f, d.z + d.dz * f];
      d.big(0, x, d.ground(x, z) - 0.12 + (d.on ? Math.max(0, d.y - d.ground(x, z)) : 0), z, d.yaw, 0, 0, 1.25 * k, 0.72 * k * down, 1.2 * k, '#ffffff');
    },
  },
  cloud: {
    prop: 'cloud',
    begin(d) {
      mist(d, d.sx, d.sy - 0.4, d.sz, 7, '#5a5f94', '#c8d0ee');
    },
    go(d) {
      const up = d.y + d.taken.lift + 0.1;
      d.every(0.3, (x, _y, z) => {
        d.P.emit({ x: x + rnd(0.5), y: up, z: z + rnd(0.5), vy: -7, life: 0.16, size: 0.13, color: '#eaf2ff', fadeTo: '#7fb2ff' });
        d.P.emit({ x: x - d.dx * 0.6 + rnd(0.4), y: up + 0.2, z: z - d.dz * 0.6 + rnd(0.4), life: 0.6, size: 0.7, grow: 1.7, color: '#8a90c0', fadeTo: '#d8def4', alpha: 0.5, drag: 1, glow: false });
      });
      // (It strikes the ground every so often. She doesn't look.)
      d.every(1.7, (x, y, z) => {
        for (let i = 0; i < 7; i++) d.P.emit({ x: x + (i % 2 ? 0.09 : -0.09), y: y + 0.08 + i * 0.085, z: z + rnd(0.05), life: 0.16, size: 0.24, color: '#ffffff', fadeTo: d.def.color });
        d.P.burst(x, y + 0.1, z, 6, 3, { life: 0.25, size: 0.16, color: '#ffffff', fadeTo: '#ffd640', gravity: 6 });
      });
    },
    end(d) {
      mist(d, d.x, d.y - 0.5, d.z, 9, '#8a90c0', '#d8def4');
      crackle(d, d.x, d.y - 0.6, d.z);
    },
    put(d, on, since) {
      const face = d.root ? d.root.rotation.y : d.yaw;
      const k = spring(d.t / 0.08) * (d.on ? 1 : on);
      d.big(0, d.x, d.y + d.taken.lift + 0.18 - since, d.z, face, 0, 0, 1.25 * k * (1 + since), 1.15 * k, 1.25 * k * (1 + since), '#ffffff');
    },
  },
  sandveil: {
    prop: 'funnel',
    bits: 'clod',
    begin(d) {
      for (let i = 0; i < 12; i++) d.P.emit({ x: d.sx + rnd(0.35), y: d.sy + Math.random() * 1.8, z: d.sz + rnd(0.35), vx: d.dx * 3, vz: d.dz * 3, spread: 0.8, life: 0.6, size: 0.7, grow: 1.7, color: '#d8a45a', fadeTo: '#f2dcae', alpha: 0.6, drag: 2, glow: false });
    },
    go(d) {
      d.every(0.35, (x, y, z, n) => {
        d.P.emit({ x: x + rnd(0.6), y: y + 0.2 + Math.random() * 0.5, z: z + rnd(0.6), vy: 0.9, spread: 0.8, life: 0.8, size: 0.95, grow: 2, color: '#d8a45a', fadeTo: '#f2dcae', alpha: 0.5, drag: 1.6, glow: false });
        const a = n * 2.2;
        d.bit({ way: 'fall', color: n % 2 ? '#c89a5a' : '#f2dcae', x: x + Math.cos(a) * 0.6, y: y + 0.3 + 0.35 * (n % 5), z: z + Math.sin(a) * 0.6, vx: -Math.sin(a) * 4, vy: 1.6, vz: Math.cos(a) * 4, life: 0.5, size: 0.09, spin: 9, gravity: 8 });
      });
    },
    end(d) {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        d.P.emit({ x: d.x + Math.cos(a) * 0.4, y: d.y + 0.2 + (i % 5) * 0.4, z: d.z + Math.sin(a) * 0.4, vx: Math.cos(a) * 3 - Math.sin(a) * 2, vy: 0.4, vz: Math.sin(a) * 3 + Math.cos(a) * 2, life: 0.65, size: 0.7, grow: 1.8, color: '#e8bd74', fadeTo: '#f8e8c4', alpha: 0.55, drag: 2.6, glow: false });
      }
    },
    put(d, on, since) {
      const k = spring(d.t / 0.08);
      const wide = k * (1 + since * 4);
      const tall = k * (d.on ? 1 : Math.max(0, on));
      const wag = 0.12 * Math.sin(d.t * 30);
      d.big(0, d.x, d.y - 0.05, d.z, -d.clock * 24, 0, 0, 1.15 * wide, 0.92 * tall, 1.15 * wide, '#ffffff');
      d.big(1, d.x + wag, d.y - 0.05, d.z - wag, -d.clock * 17 + 2, 0, 0, 1.6 * wide, 0.8 * tall, 1.6 * wide, '#ffe9c0');
    },
  },
  chapel: {
    prop: 'arch',
    begin(d) {
      d.P.burst(d.sx, d.sy + 1.2, d.sz, 14, 3, { life: 0.5, size: 0.26, color: '#ffffff', fadeTo: d.def.color, drag: 3 });
    },
    go(d) {
      // (Candles, all along the way.)
      d.every(1.1, (x, y, z, n) => {
        const s = n % 2 ? 1 : -1;
        for (let i = 0; i < 5; i++) d.P.emit({ x: x - d.dz * s * 0.55, y: y + 0.3 + i * 0.05, z: z + d.dx * s * 0.55, vy: 0.8, spread: 0.1, life: 0.55 + 0.08 * i, size: 0.3, color: '#ffffff', fadeTo: '#ffb52e' });
      });
    },
    end(d) {
      d.L.flash(d.x, d.y + 1.4, d.z, d.def.color, 11, 6, 0.35);
      d.P.burst(d.x, d.y + 1.2, d.z, 16, 3.4, { life: 0.55, size: 0.24, color: '#ffffff', fadeTo: d.def.color, drag: 3 });
    },
    put(d, _on, since) {
      const [go, come] = [spring(d.t / 0.09) * (1 - sm((d.t - 0.26) / 0.22)), d.on ? 0 : spring(since / 0.09 + 0.45) * (1 - sm((since - 0.3) / 0.28))];
      d.big(0, d.sx + d.dx * 0.35, d.sy - 0.05, d.sz + d.dz * 0.35, d.yaw, 0, 0, Math.min(go, 1.05), go, go, '#ffffff');
      if (come > 0) d.big(1, d.x - d.dx * 0.5, d.y - 0.05, d.z - d.dz * 0.5, d.yaw, 0, 0, come, come, come, '#ffffff');
    },
  },
  cannon: {
    prop: 'cannon',
    begin(d) {
      const [x, y, z] = [d.sx + d.dx * 0.5, d.sy + 1.15, d.sz + d.dz * 0.5];
      d.L.flash(x, y, z, d.def.color, 14, 7, 0.3);
      for (let i = 0; i < 14; i++) d.P.emit({ x, y, z, vx: d.dx * (3 + Math.random() * 6), vy: 1.6, vz: d.dz * (3 + Math.random() * 6), spread: 1.8, life: 0.8, size: 0.85, grow: 2, color: i % 3 ? '#a8a4a4' : '#ffd98a', fadeTo: '#e4e0dc', alpha: 0.55, drag: 2.6, glow: false });
      d.P.burst(x, y, z, 16, 7, { life: 0.35, size: 0.34, color: '#fff3c0', fadeTo: '#ff6a1e', drag: 3 });
    },
    go(d) {
      d.every(0.4, (x, _y, z) => d.P.emit({ x: x + rnd(0.15), y: d.y + d.taken.lift + 0.9 + rnd(0.15), z: z + rnd(0.15), spread: 0.3, life: 0.7, size: 0.5, grow: 1.9, color: '#c8c2be', fadeTo: '#f0ece8', alpha: 0.5, drag: 1, glow: false }));
    },
    end(d) {
      d.P.ring(d.x, d.y + 0.12, d.z, 14, 3.4, { life: 0.5, size: 0.7, grow: 1.9, alpha: 0.5, drag: 3, ...DUST });
    },
    put(d) {
      // It kicks, sits a moment, and it's gone.
      const k = spring(d.t / 0.05 + 0.4) * (1 - sm((d.t - 0.5) / 0.22));
      const kick1 = 0.5 * Math.sin(Math.min(1, d.t / 0.28) * Math.PI) + 0.55;
      d.big(0, d.sx - d.dx * kick1, d.sy - 0.03, d.sz - d.dz * kick1, d.yaw, 0, 0, k, k, k, '#ffffff');
    },
  },
  crescent: {
    prop: 'moon',
    bits: 'star',
    begin(d) {
      d.leave(0, 0.42, 'fade', '#5a48b0', d.def.color);
    },
    go(d) {
      const was = d.t - d.dt;
      if (was < 0.12 && d.t >= 0.12) d.leave(1, 0.4, 'fade', '#8a6cf0', d.def.color);
      d.every(0.6, (x, y, z, n) => d.bit({ way: 'fall', color: n % 2 ? '#fff3c4' : '#d8c8ff', x: x + rnd(0.8), y: y + 0.4 + Math.random(), z: z + rnd(0.8), vx: rnd(0.8), vy: 0.8, vz: rnd(0.8), life: 0.85, size: 0.2, spin: 5, gravity: 3.5 }));
      for (let i = 0; i < 2; i++) d.P.emit({ x: d.x + d.dx * (i ? 1.3 : -1.3), y: d.y + 0.72, z: d.z + d.dz * (i ? 1.3 : -1.3), life: 0.45, size: 0.26, color: '#ffffff', fadeTo: d.def.color });
    },
    end(d) {
      d.P.ring(d.x, d.y + 0.3, d.z, 18, 3.2, { life: 0.5, size: 0.28, color: '#ffffff', fadeTo: d.def.color, drag: 3 });
    },
    put(d, on, since) {
      if (d.back) return;
      const k = spring(d.t / 0.09) * (d.on ? 1 : on);
      const f = since * 4;
      d.big(0, d.x + d.dx * f, d.y + 0.98 + since * 5, d.z + d.dz * f, d.yaw, 0.16 * Math.sin(d.t * 17) - since * 3, 0, 1.15 * k, 1.05 * k, 1.05 * k, '#ffffff');
    },
  },
  roses: {
    bits: 'rose',
    go(d) {
      d.every(0.52, (x, y, z, n) => {
        const s = n % 2 ? 1 : -1;
        const o = 0.42 + 0.3 * ((n * 7) % 3) * 0.5;
        const [px, pz] = [x - d.dz * s * o, z + d.dx * s * o];
        d.bit({ way: 'stand', color: n % 3 ? '#ffffff' : '#ffd8e2', x: px, y: d.ground(px, pz) - 0.03, z: pz, life: 1 + Math.random() * 0.3, size: 0.75 + Math.random() * 0.35, yaw: Math.random() * 6.28, tilt: rnd(0.22), wait: 0.05 });
        d.P.emit({ x: x + rnd(0.6), y: y + 0.5 + Math.random(), z: z + rnd(0.6), vy: 0.5, spread: 0.6, life: 0.9, size: 0.2, color: '#ff8aa8', fadeTo: '#b02850', gravity: 1.4, drag: 1.2, glow: false });
      });
    },
    end(d) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const [x, z] = [d.x + Math.cos(a) * 0.85, d.z + Math.sin(a) * 0.85];
        d.bit({ way: 'stand', color: '#ffffff', x, y: d.ground(x, z) - 0.03, z, life: 0.95, size: 0.9 + 0.25 * (i % 2), yaw: -a, tilt: 0.18, wait: 0.02 * i });
      }
      d.P.ring(d.x, d.y + 0.5, d.z, 18, 2.8, { life: 0.8, size: 0.22, color: '#ff8aa8', fadeTo: '#b02850', gravity: 1.5, drag: 2.4, glow: false });
    },
  },
  hands: {
    bits: 'hand',
    begin(d) {
      mist(d, d.sx, d.sy - 0.4, d.sz, 7, '#2a1a44', '#0c0616');
    },
    go(d) {
      d.every(0.46, (x, _y, z, n) => {
        const s = n % 2 ? 1 : -1;
        const [px, pz] = [x - d.dz * s * 0.2, z + d.dx * s * 0.2];
        d.bit({ way: 'stand', color: n % 3 ? '#ffffff' : '#d8c8ff', x: px, y: d.ground(px, pz) - 0.12, z: pz, life: 0.6, size: 0.95 + 0.2 * (n % 2), yaw: d.yaw + rnd(0.9), tilt: rnd(0.2) });
        d.P.emit({ x: x + rnd(0.5), y: d.ground(x, z) + 0.12, z: z + rnd(0.5), vy: 0.5, life: 0.6, size: 0.8, grow: 1.6, color: '#3a2560', fadeTo: '#120a20', alpha: 0.5, drag: 1, glow: false });
      });
      d.P.emit({ x: d.x + rnd(0.4), y: d.y + 0.5, z: d.z + rnd(0.4), vy: 1, life: 0.4, size: 0.2, color: d.def.core, fadeTo: d.def.color });
    },
    end(d) {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        d.bit({ way: 'stand', color: '#ffffff', x: d.x + Math.cos(a) * 0.8, y: d.y - 0.12, z: d.z + Math.sin(a) * 0.8, life: 0.7, size: 1.2, yaw: Math.PI / 2 - a + Math.PI, tilt: 0.3, wait: 0.015 * i });
      }
      mist(d, d.x, d.y - 0.5, d.z, 7, '#2a1a44', '#0c0616');
    },
  },
  horse: {
    prop: 'horse',
    bits: 'spark',
    lit: true,
    begin(d) {
      mist(d, d.sx, d.sy - 0.2, d.sz, 9, '#2a1a44', '#0c0616');
    },
    go(d) {
      d.every(0.75, (x, y, z, n) => {
        const s = n % 2 ? 1 : -1;
        for (let i = 0; i < 3; i++) d.bit({ way: 'fall', color: i ? '#b07cff' : '#ffffff', ...kick(d, x, y, z, s, 1.8 + rnd(0.8), 2.4, -1), life: 0.45, size: 0.14, spin: 8, gravity: 12 });
        d.P.emit({ x: x + rnd(0.4), y: y + 0.2, z: z + rnd(0.4), vy: 0.6, life: 0.7, size: 0.9, grow: 1.8, color: '#3a2560', fadeTo: '#120a20', alpha: 0.5, drag: 1.4, glow: false });
      });
    },
    end(d) {
      d.P.ring(d.x, d.y + 0.12, d.z, 12, 3, { life: 0.5, size: 0.7, grow: 1.8, color: '#3a2560', fadeTo: '#120a20', alpha: 0.5, drag: 3, glow: false });
    },
    put(d, _on, since) {
      if (d.back) return;
      // Down he gets, and on it goes: up, and away to nothing.
      const k = spring(d.t / 0.08) * Math.max(0.002, 1 - sm((since - 0.06) / 0.44));
      const f = since * 10 - 0.12;
      const beat = d.clock * 21;
      const [x, z] = [d.x + d.dx * f, d.z + d.dz * f];
      d.big(0, x, Math.max(d.ground(x, z), d.y - 0.6) + 0.16 * Math.abs(Math.sin(beat / 2)) + since * 1.8 - 0.05, z, d.yaw, 0.12 * Math.cos(beat / 2) - since * 0.7, 0, 1.12 * k, 1.12 * k, 1.12 * k, '#ffffff');
    },
  },
  constellation: {
    prop: 'streak',
    litProp: true,
    bits: 'spangle',
    begin(d) {
      star(d, 0);
      d.P.burst(d.sx, d.sy + 1.1, d.sz, 14, 3, { life: 0.5, size: 0.24, color: '#ffffff', fadeTo: d.def.color, drag: 3 });
    },
    go(d) {
      const was = d.far - Math.hypot(d.x - d.sx, d.z - d.sz) * (d.dt / Math.max(d.dt, d.t));
      for (let j = 1; j < 5; j++) if (was < j * STEP && d.far >= j * STEP) star(d, j);
    },
    end(d) {
      d.P.burst(d.x, d.y + 1.1, d.z, 18, 3.6, { life: 0.55, size: 0.26, color: '#fff2c0', fadeTo: d.def.color, drag: 3 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        d.bit({ way: 'fall', color: i % 2 ? '#fff2c0' : '#cfd6ff', x: d.x, y: d.y + 1.1, z: d.z, vx: Math.cos(a) * 2.6, vy: 2.2, vz: Math.sin(a) * 2.6, life: 0.8, size: 0.26, spin: 6, gravity: 6, drag: 1.4 });
      }
    },
    put(d, _on, since) {
      // A line to each from the one before, and from the last to him. They stay up a little after.
      const dim = 1 - sm((since - 0.1) / 0.42);
      const last = Math.min(3, Math.max(0, Math.floor(d.far / STEP)));
      for (let j = 0; j <= last; j++) {
        const [a, b] = [starAt(d, j), j < last ? starAt(d, j + 1) : [d.x, d.y + 1.1, d.z]];
        const [x, y, z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const flat1 = Math.hypot(x, z);
        const long = Math.hypot(flat1, y);
        if (long < 0.05) continue;
        d.big(j, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(x, z), -Math.atan2(y, flat1), 0, 0.17 * dim, 0.17 * dim, long * 1.06, j % 2 ? '#8a9aff' : '#cfd6ff', dim);
      }
    },
  },
  longship: {
    prop: 'longship',
    begin(d) {
      d.P.ring(d.sx, d.sy + 0.12, d.sz, 14, 3, { life: 0.5, size: 0.6, grow: 1.7, color: '#ffffff', fadeTo: '#a9c8f0', alpha: 0.6, drag: 3, glow: false });
    },
    go(d) {
      d.every(0.34, (x, y, z, n) => {
        for (const s of [1, -1]) d.P.emit({ x: x + d.dx * 0.8 - d.dz * s * 0.45, y: y + 0.15, z: z + d.dz * 0.8 + d.dx * s * 0.45, vx: -d.dz * s * 2.4 + d.dx * 3, vy: 1.9, vz: d.dx * s * 2.4 + d.dz * 3, spread: 0.5, life: 0.55, size: 0.5, grow: 1.5, color: '#ffffff', fadeTo: '#a9c8f0', alpha: 0.6, gravity: 5, drag: 1.4, glow: false });
        if (n % 3 === 0) d.P.burst(x - d.dx * 0.2, y + 2.6, z - d.dz * 0.2, 4, 2.4, { life: 0.3, size: 0.2, color: '#ffffff', fadeTo: d.def.color });
      });
    },
    end(d) {
      d.P.ring(d.x, d.y + 0.12, d.z, 16, 3.4, { life: 0.55, size: 0.7, grow: 1.8, color: '#ffffff', fadeTo: '#a9c8f0', alpha: 0.6, drag: 3, glow: false });
    },
    put(d, _on, since) {
      if (d.back) return;
      const k = spring(d.t / 0.1) * Math.max(0.002, 1 - sm((since - 0.12) / 0.4));
      const f = since * 8;
      const [x, z] = [d.x + d.dx * f, d.z + d.dz * f];
      d.big(0, x, Math.max(d.ground(x, z), d.y - 0.6) + 0.02 + 0.06 * Math.sin(d.t * 22) - since * 1.6, z, d.yaw, -0.1 + 0.07 * Math.sin(d.t * 22 + 1) + since * 0.8, 0.05 * Math.sin(d.t * 15), 1.05 * k, 1.05 * k, 1.05 * k, '#ffffff');
    },
  },
  snowball: {
    prop: 'snowball',
    bits: 'clod',
    begin(d) {
      for (let i = 0; i < 10; i++) d.P.emit({ x: d.sx + rnd(0.4), y: d.sy + 0.3 + Math.random() * 1.4, z: d.sz + rnd(0.4), spread: 1, life: 0.55, size: 0.75, grow: 1.6, color: '#ffffff', fadeTo: '#cfe6f8', alpha: 0.6, drag: 2, glow: false });
    },
    go(d) {
      d.every(0.5, (x, y, z, n) => {
        d.bit({ way: 'lie', color: '#f4faff', x, y: d.ground(x, z) + 0.02, z, life: 0.9, size: 0.5 + 0.09 * Math.min(8, n), sy: 0.12, yaw: d.yaw });
        d.P.emit({ ...kick(d, x, y, z, n % 2 ? 1 : -1, 1.8, 1.8, 1), spread: 0.5, life: 0.5, size: 0.45, grow: 1.4, color: '#ffffff', fadeTo: '#cfe6f8', alpha: 0.7, gravity: 6, drag: 1.4, glow: false });
      });
    },
    end(d) {
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        d.bit({ way: 'fall', color: i % 3 ? '#ffffff' : '#bfdcf2', x: d.x + Math.cos(a) * 0.5, y: d.y + 0.4 + 0.5 * (i % 3), z: d.z + Math.sin(a) * 0.5, vx: Math.cos(a) * 3.6 + d.dx * 3, vy: 2.5 + Math.random() * 3, vz: Math.sin(a) * 3.6 + d.dz * 3, life: 0.75, size: 0.2 + Math.random() * 0.16, spin: 8, gravity: 14 });
      }
      d.P.ring(d.x, d.y + 0.2, d.z, 16, 3.8, { life: 0.6, size: 0.9, grow: 1.9, color: '#ffffff', fadeTo: '#cfe6f8', alpha: 0.6, drag: 3, glow: false });
    },
    put(d) {
      // The further it goes, the more of it there is.
      if (!d.on) return;
      const k = spring(d.t / 0.06) * (0.75 + 0.85 * Math.min(1, d.t / LONG));
      d.big(0, d.x, d.y + 0.6 * k, d.z, d.yaw, Math.max(0, d.far) / (0.62 * k), 0, k, k, k, '#ffffff');
    },
  },
  shatter: {
    bits: 'shard',
    begin(d) {
      d.leave(0, 0.3, 'burst', '#9fdcff', '#ffffff');
      for (let i = 0; i < 24; i++) {
        const fast = 20 + Math.random() * 20;
        d.bit({ way: 'home', color: i % 3 ? '#e4f7ff' : '#8fd8ff', x: d.sx + rnd(0.45), y: d.sy + 0.3 + Math.random() * 1.7, z: d.sz + rnd(0.45), vx: d.dx * fast + rnd(2.6), vy: rnd(1.6) + 1.2, vz: d.dz * fast + rnd(2.6), life: 0.38, size: 0.3 + Math.random() * 0.4, spin: 12 + rnd(6), gravity: 8, drag: 0.6 });
      }
    },
    go(d) {
      d.every(0.5, (x, y, z) => {
        d.P.emit({ x: x + rnd(0.4), y: y + 0.08, z: z + rnd(0.4), vy: 0.2, spread: 0.2, life: 1, size: 0.4, grow: 0.7, color: '#f2fbff', fadeTo: '#58c4ff', alpha: 0.8, drag: 2 });
        d.P.emit({ x: x + rnd(0.4), y: y + 0.6, z: z + rnd(0.4), spread: 0.4, life: 0.7, size: 0.9, grow: 1.6, color: '#e8f8ff', fadeTo: '#bfe6ff', alpha: 0.3, drag: 1.5, glow: false });
      });
    },
    end(d) {
      d.L.flash(d.x, d.y + 1, d.z, d.def.color, 12, 6, 0.3);
      d.P.emit({ x: d.x, y: d.y + 1.1, z: d.z, life: 0.2, size: 2.6, grow: 0.4, color: '#ffffff', fadeTo: d.def.color, alpha: 0.7 });
      d.P.ring(d.x, d.y + 0.12, d.z, 18, 4, { life: 0.5, size: 0.34, color: '#ffffff', fadeTo: d.def.color, drag: 3 });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        d.bit({ way: 'stand', color: '#e4f7ff', x: d.x + Math.cos(a) * 0.95, y: d.y + 0.05, z: d.z + Math.sin(a) * 0.95, life: 0.6, size: 0.6 + 0.25 * (i % 2), yaw: Math.PI / 2 - a, tilt: 0.45 });
      }
    },
  },
  jaws: {
    prop: 'jaw',
    begin(d) {
      mist(d, d.sx, d.sy, d.sz, 9, '#241038', '#0a0412');
    },
    go(d) {
      d.every(0.55, (x, y, z) => {
        d.P.emit({ x: x + rnd(0.3), y: y + 0.3 + Math.random() * 0.5, z: z + rnd(0.3), vx: d.dx * 2, vz: d.dz * 2, spread: 0.3, life: 0.55, size: 0.95, grow: 1.4, color: '#1e0d30', fadeTo: '#07030c', alpha: 0.6, drag: 1.5, glow: false });
        d.P.emit({ x: x + rnd(0.4), y: y + 0.5 + rnd(0.4), z: z + rnd(0.4), vx: d.dx * 6, vz: d.dz * 6, life: 0.3, size: 0.2, color: '#f0c8ff', fadeTo: d.def.color, drag: 2 });
      });
    },
    end(d) {
      mist(d, d.x, d.y, d.z, 10, '#241038', '#0a0412');
      d.P.burst(d.x, d.y + 1, d.z, 12, 4, { life: 0.4, size: 0.24, color: '#f0c8ff', fadeTo: d.def.color, drag: 3 });
    },
    put(d, _on, since) {
      // Shut on him; and, there, open again. (How far apart the halves are: a mouth as tall as he is.)
      const [x, y, z] = d.on ? [d.sx, d.sy, d.sz] : [d.x, d.y, d.z];
      const gape = d.on ? 1 - sm((d.t - 0.01) / 0.08) : sm(since / 0.1);
      const k = d.on ? 1 - sm((d.t - 0.12) / 0.1) : 1 - sm((since - 0.12) / 0.22);
      const tip = 0.42 * gape;
      const w = 1.15 * k;
      const open = 1.35 * gape;
      d.big(0, x, y + 0.35 - open * 0.35, z, d.yaw, tip, 0, w, w, w, '#ffffff');
      d.big(1, x, y + 1.25 + open * 0.95, z, d.yaw, -tip + Math.PI, Math.PI * 0, w, w, -w, '#ffffff');
    },
  },
  carpet: {
    bits: 'tile',
    begin(d) {
      d.bit({ way: 'lie', color: '#ffb52e', x: d.sx, y: d.sy + 0.04, z: d.sz, life: 0.9, size: 1.15, sz: 0.8, yaw: d.yaw });
    },
    go(d) {
      d.every(0.72, (x, y, z, n) => {
        // (Laid down in front of him as he comes, a plain length and a bright one.)
        d.bit({ way: 'lie', color: n % 2 ? '#c8261e' : '#ffc34a', x: x + d.dx * 0.8, y: d.ground(x + d.dx * 0.8, z + d.dz * 0.8) + 0.05, z: z + d.dz * 0.8, life: 0.75 + 0.03 * n, size: 1.15, sz: 0.66, yaw: d.yaw });
        for (const s of [1, -1]) d.P.emit({ x: x - d.dz * 0.62 * s, y: y + 0.1, z: z + d.dx * 0.62 * s, vy: 2.4, spread: 0.15, life: 0.55, size: 0.24, color: '#ffffff', fadeTo: d.def.color, drag: 1.6 });
      });
      for (let i = 0; i < 2; i++) d.P.emit({ x: d.x + rnd(0.5), y: d.y + 0.2 + Math.random() * 1.8, z: d.z + rnd(0.5), life: 0.45, size: 0.18, color: '#fff6d8', fadeTo: d.def.color });
    },
    end(d) {
      d.P.ring(d.x, d.y + 0.08, d.z, 20, 3, { life: 0.5, size: 0.24, color: '#fff6d8', fadeTo: d.def.color, drag: 3, vy: -0.2 });
    },
  },
  comet: {
    bits: 'star',
    lit: true,
    prop: 'comet',
    litProp: true,
    begin(d) {
      d.leave(0, 0.5, 'stars', '#2a2f8f', '#c4ccff');
      d.P.burst(d.sx, d.sy + 1.1, d.sz, 14, 3, { life: 0.6, size: 0.24, color: '#ffffff', fadeTo: d.def.color, drag: 3 });
    },
    go(d) {
      for (let i = 0; i < 4; i++) d.P.emit({ x: d.x - d.dx * i * 0.35 + rnd(0.2), y: d.y + 1.1 + rnd(0.2), z: d.z - d.dz * i * 0.35 + rnd(0.2), vx: -d.dx, vz: -d.dz, spread: 0.6, life: 0.5, size: 0.34, color: '#ffffff', fadeTo: d.def.color, drag: 1.5 });
      d.every(0.8, (x, y, z, n) => d.bit({ way: 'fall', color: n % 2 ? '#ffffff' : '#aab4ff', x: x + rnd(0.3), y: y + 1.1 + rnd(0.4), z: z + rnd(0.3), vx: d.dx * 2 + rnd(1), vy: 1.2, vz: d.dz * 2 + rnd(1), life: 0.8, size: 0.24, spin: 5, gravity: 5, drag: 1 }));
    },
    end(d) {
      d.P.emit({ x: d.x, y: d.y + 1.1, z: d.z, life: 0.22, size: 2.6, grow: 0.3, color: '#ffffff', fadeTo: d.def.color, alpha: 0.85 });
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        d.bit({ way: 'fall', color: i % 2 ? '#ffffff' : '#aab4ff', x: d.x, y: d.y + 1.1, z: d.z, vx: Math.cos(a) * 3.6, vy: 1.5 + Math.random() * 1.5, vz: Math.sin(a) * 3.6, life: 0.7, size: 0.26, spin: 6, gravity: 6, drag: 1.6 });
      }
    },
    put(d, on) {
      const long = Math.min(3.4, Math.max(0.6, d.far)) * (0.3 + 0.7 * on);
      const y = d.y + 1.1;
      d.big(0, d.x - d.dx * long * 0.42, y, d.z - d.dz * long * 0.42, d.yaw, 0, d.t * 5, 1.5 * on, 1.5 * on, long, d.def.color, on);
      if (d.on) d.big(1, d.x - d.dx * long * 0.2, y, d.z - d.dz * long * 0.2, d.yaw, 0, -d.t * 9, 0.8, 0.8, long * 0.55, '#ffffff');
    },
  },
  nearer: {
    begin(d) {
      // (There, and there, and there, all at once: and every one of them it's been.)
      for (let i = 0; i < 3; i++) d.leave(i, 0.6, 'fade', '#0c0610', i === 2 ? '#ffb03a' : '#ff5a10', 2.6 + i * 2.6);
      mist(d, d.sx, d.sy, d.sz, 8, '#170d1c', '#060308');
    },
    go(d) {
      const far = d.far;
      for (let i = 0; i < 3; i++) if (far > 2.1 + i * 2.6) d.let(i);
      d.every(0.5, (x, y, z) => {
        d.P.emit({ x: x + rnd(0.3), y: y + 0.4 + Math.random() * 1.2, z: z + rnd(0.3), spread: 0.3, life: 0.6, size: 0.9, grow: 1.6, color: '#170d1c', fadeTo: '#060308', alpha: 0.5, drag: 1.5, glow: false });
        d.P.emit({ x: x + rnd(0.4), y: y + 0.1 + Math.random() * 0.6, z: z + rnd(0.4), vy: 1.6, spread: 0.3, life: 0.7, size: 0.2, color: d.def.core, fadeTo: '#ff3b08', drag: 0.4 });
      });
    },
    end(d) {
      for (let i = 0; i < 3; i++) d.let(i);
      d.P.ring(d.x, d.y + 0.08, d.z, 18, 3.4, { life: 0.5, size: 0.28, color: '#ffc84a', fadeTo: '#d8300a', drag: 3, vy: -0.2 });
      mist(d, d.x, d.y, d.z, 6, '#170d1c', '#060308');
    },
  },
};

const LEAVES = ['#5fae35', '#8fcf4a', '#3f8a35', '#d9b23c', '#e07a2e'];
function whirl(d: Dashes, x: number, y: number, z: number, n: number, out: number) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 4;
    const h = 0.2 + (i / n) * 1.7;
    d.bit({ way: 'flutter', color: LEAVES[i % LEAVES.length], x: x + Math.cos(a) * 0.5, y: y + h, z: z + Math.sin(a) * 0.5, vx: -Math.sin(a) * out + Math.cos(a) * 1.2, vy: 1.3, vz: Math.cos(a) * out + Math.sin(a) * 1.2, life: 0.85, size: 0.5, spin: 6, gravity: 2, drag: 1.7 });
  }
  d.P.burst(x, y + 1, z, 10, 2.5, { life: 0.45, size: 0.24, color: d.def.core, fadeTo: d.def.color, drag: 3 });
}
function mist(d: Dashes, x: number, y: number, z: number, n: number, color = '#3a0a18', fadeTo = '#120308') {
  for (let i = 0; i < n; i++) d.P.emit({ x: x + rnd(0.35), y: y + 0.3 + Math.random() * 1.4, z: z + rnd(0.35), spread: 0.9, life: 0.55, size: 0.95, grow: 1.6, color, fadeTo, alpha: 0.5, drag: 2, glow: false });
}
function crackle(d: Dashes, x: number, y: number, z: number) {
  d.P.emit({ x, y: y + 1.1, z, life: 0.16, size: 2.6, grow: 0.3, color: '#ffffff', fadeTo: d.def.color, alpha: 0.85 });
  d.P.burst(x, y + 0.9, z, 16, 6, { life: 0.35, size: 0.24, color: '#ffffff', fadeTo: d.def.color, gravity: 5, drag: 3 });
}
function earth(d: Dashes, x: number, y: number, z: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    d.P.emit({ x: x + Math.cos(a) * 0.35, y: y + 0.1, z: z + Math.sin(a) * 0.35, vx: Math.cos(a) * 1.8, vy: 2.6 + Math.random() * 2, vz: Math.sin(a) * 1.8, spread: 0.4, life: 0.75, size: 0.4, grow: 0.6, color: '#6b4a2c', fadeTo: '#4a3320', alpha: 0.95, gravity: 11, glow: false });
  }
  d.P.ring(x, y + 0.15, z, 10, 2.2, { life: 0.6, size: 0.7, grow: 1.8, color: '#a58a66', fadeTo: '#d8c8ac', alpha: 0.45, drag: 3, glow: false });
}
function fire(d: Dashes, x: number, y: number, z: number, n: number) {
  for (let i = 0; i < n; i++) {
    const h = Math.random() * 2;
    if (i % 2) d.P.emit({ x: x + rnd(0.25), y: y + h, z: z + rnd(0.25), vx: rnd(1.6), vy: 1.6, vz: rnd(1.6), life: 0.5, size: 0.36, color: d.def.core, fadeTo: d.def.color, drag: 1.5 });
    else d.P.emit({ x: x + rnd(0.3), y: y + h, z: z + rnd(0.3), vx: rnd(1), vy: 1.2, vz: rnd(1), life: 0.65, size: 0.8, grow: 1.5, color: '#2a0810', fadeTo: '#0a0204', alpha: 0.6, drag: 1, glow: false });
  }
}
/** Every dash there's a script for. */
export const SCRIPTED = Object.keys(SCRIPTS) as DashId[];

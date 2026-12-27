/* Bim's Changing Room: a striped tent with its curtains tied back, and what she keeps in it. (It isn't clothes that she sells, it's
   shapes: so what's on show is who you could be.) And the odds and ends that stand about outside. All of it's in metres, facing +z;
   scenery.ts paints it and puts it up, as it does what's out of the packs. */
import * as THREE from 'three';

type Geo = THREE.BufferGeometry;
/** (scenery.ts's own: a shape in one colour, darker toward its foot.) */
type Shade = (g: Geo, color: string, low?: number) => Geo;
type P3 = readonly [number, number, number];

const PINK = '#d23c98';
const DEEP = '#94205f';
const CREAM = '#fff0d8';
const GOLD = '#eab23e';
const WOOD = '#7d4c2e';
const DARK = '#50301f';
const INK = '#2a1a2c';
const BONE = '#f4ead6';
const STEEL = '#9fb0c4';
const TAU = Math.PI * 2;

export function changing(shade: Shade) {
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, low = 1) => shade(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c, low);
  const rod = (r0: number, r1: number, h: number, x: number, y: number, z: number, c: string, n = 10, low = 1) => shade(new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), c, low);
  const ball = (r: number, x: number, y: number, z: number, c: string, sx = 1, sy = 1, sz = 1, n = 12) => shade(new THREE.SphereGeometry(r, n, Math.max(5, n - 4)).scale(sx, sy, sz).translate(x, y, z), c);
  /** From one place to another. */
  const bar = (a: P3, b: P3, r0: number, r1: number, c: string, n = 7) => {
    const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
    const way = to.clone().sub(from);
    const g = new THREE.CylinderGeometry(r1, r0, way.length(), n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
    return shade(g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c);
  };
  const raw = (at: number[], c: string, low = 1) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
    return shade(g, c, low);
  };
  /** Something made round the middle of nowhere, leaned, turned and set down. */
  const set = (g: Geo[], x: number, y: number, z: number, turn = 0, lean = 0, k = 1) => g.map((o) => o.scale(k, k, k).rotateZ(lean).rotateY(turn).translate(x, y, z));

  // ---- Who you could be: a head of each, about half a metre tall, its chin at nought.
  const knight = () => [rod(0.2, 0.23, 0.36, 0, 0, 0, STEEL, 12), ball(0.23, 0, 0.36, 0, STEEL, 1, 0.8), box(0.36, 0.05, 0.1, 0, 0.27, 0.17, INK), box(0.05, 0.3, 0.06, 0, 0.02, 0.21, GOLD), ...[0, 1, 2, 3].map((i) => ball(0.1 - i * 0.008, 0, 0.6 - i * 0.05, 0.04 - i * 0.12, '#d8433a', 0.7, 1.3, 1, 7))];
  const witch = () => [rod(0.48, 0.46, 0.05, 0, 0.12, 0, '#4b2f8c', 16), rod(0.25, 0.15, 0.26, 0, 0.16, 0, '#5a3aa6', 12), rod(0.15, 0.02, 0.34, 0.05, 0.4, -0.02, '#5a3aa6', 10), rod(0.26, 0.24, 0.07, 0, 0.17, 0, GOLD, 12)];
  const skull = () => [ball(0.25, 0, 0.29, 0, BONE), box(0.26, 0.14, 0.2, 0, 0, 0.08, BONE), ...[-1, 1].map((k) => ball(0.075, 0.095 * k, 0.27, 0.205, INK, 1, 1.15, 0.6, 8)), ball(0.03, 0, 0.17, 0.235, INK, 1, 1.3, 0.6, 6), ...[-1, 0, 1].map((k) => box(0.012, 0.08, 0.02, 0.06 * k, 0.02, 0.18, INK))];
  const orc = () => [ball(0.26, 0, 0.27, 0, '#5f9e4a', 1.05, 1, 0.95), box(0.34, 0.14, 0.2, 0, 0.02, 0.1, '#5f9e4a'), box(0.34, 0.05, 0.1, 0, 0.34, 0.19, '#47803a'), ...[-1, 1].flatMap((k) => [ball(0.035, 0.1 * k, 0.29, 0.235, '#ffe9a0', 1, 1, 0.6, 6), shade(new THREE.ConeGeometry(0.035, 0.13, 6).translate(0.12 * k, 0.18, 0.2), BONE), shade(new THREE.ConeGeometry(0.07, 0.26, 6).rotateZ(-1.9 * k).translate(0.36 * k, 0.32, 0), '#5f9e4a')])];
  // (She's always got one on the go like her own.)
  const wig = () => [ball(0.24, 0, 0.27, -0.02, '#ec7fa6'), ball(0.2, 0, 0.24, 0.1, CREAM, 0.95, 1, 0.75), ball(0.21, 0, 0.36, 0.05, '#ec7fa6', 1.1, 0.6, 1), ...[-1, 1].map((k) => ball(0.13, 0.23 * k, 0.48, -0.03, '#f39abb'))];
  const cat = () => [ball(0.25, 0, 0.27, 0, '#e08a3c', 1.05, 0.95, 0.95), ball(0.1, 0, 0.19, 0.2, CREAM, 1.3, 0.8, 0.8, 8), ball(0.03, 0, 0.23, 0.28, '#c0506a', 1.2, 0.8, 0.8, 6), ...[-1, 1].flatMap((k) => [ball(0.035, 0.1 * k, 0.31, 0.215, INK, 0.8, 1.2, 0.6, 6), shade(new THREE.ConeGeometry(0.1, 0.2, 4).rotateY(0.78).translate(0.15 * k, 0.53, 0), '#e08a3c')])];

  /** A dressmaker's dummy, and whoever's on it. */
  const form = (body: string, trim: string, skirt: number, head: Geo[]) => [
    ...[0, 1, 2].map((i) => bar([0, 0.3, 0], [0.34 * Math.sin((i / 3) * TAU + 0.5), 0.03, 0.34 * Math.cos((i / 3) * TAU + 0.5)], 0.04, 0.035, DARK, 6)),
    rod(0.045, 0.045, 0.6, 0, 0.2, 0, DARK, 7),
    rod(skirt, 0.24, 0.62, 0, 0.42, 0, body, 12, 0.7), rod(0.22, 0.34, 0.5, 0, 1.0, 0, body, 12), rod(0.25, 0.25, 0.09, 0, 0.98, 0, trim, 12),
    ...[-1, 1].map((k) => ball(0.17, 0.35 * k, 1.44, 0, trim, 1, 0.85, 1, 9)), rod(0.12, 0.1, 0.14, 0, 1.48, 0, CREAM, 8), ...set(head, 0, 1.58, 0),
  ];

  /** One side's curtain, tied back at the waist. */
  const curtain = (k: number) => {
    const out: Geo[] = [];
    for (let i = 0; i < 7; i++) {
      const c = i % 2 ? PINK : '#b52c80';
      const [top, tie, foot] = [3.25 - i * 0.27, 3.13 - i * 0.075, 3.2 - i * 0.14];
      const z = 1.98 + (i % 2) * 0.09;
      out.push(bar([k * top, 3.2, z], [k * tie, 1.42, z], 0.17, 0.1, c), bar([k * tie, 1.46, z], [k * foot, 0.3, z], 0.1, 0.17, c));
    }
    out.push(shade(new THREE.TorusGeometry(0.33, 0.07, 6, 14).rotateX(Math.PI / 2).scale(1.05, 1, 0.62).translate(k * 2.9, 1.44, 2.02), GOLD), ball(0.1, k * 2.6, 1.34, 2.2, GOLD), rod(0.03, 0.09, 0.3, k * 2.6, 1.0, 2.2, GOLD, 7));
    return out;
  };

  /** A mask to go over the door, laughing or not. */
  const mask = (c: string, glad: boolean) => [
    ball(0.52, 0, 0, 0, c, 0.92, 1.12, 0.36, 16),
    ...[-1, 1].flatMap((k) => [ball(0.115, 0.19 * k, 0.14, 0.155, INK, 1.1, glad ? 0.75 : 1.05, 0.5, 9), bar([0.08 * k, glad ? 0.33 : 0.38, 0.17], [0.32 * k, glad ? 0.33 : 0.27, 0.12], 0.03, 0.022, INK, 5), ball(0.075, 0.32 * k, -0.06, 0.12, '#ff9ec4', 1, 0.7, 0.5, 7)]),
    shade(new THREE.TorusGeometry(0.2, 0.05, 6, 14, Math.PI).rotateZ(glad ? Math.PI : 0).translate(0, glad ? -0.14 : -0.36, 0.165), INK),
  ];

  function room(): Geo[] {
    const out: Geo[] = [
      // What it stands on, and the step up.
      box(7.2, 0.26, 4.5, 0, 0, 0, '#a98a6c', 0.8), box(7.4, 0.08, 4.7, 0, 0.22, 0, WOOD), box(2.7, 0.14, 0.7, 0, 0, 2.55, '#a98a6c'), box(2.2, 0.03, 4.2, 0, 0.3, 0.1, DEEP), box(1.9, 0.035, 4.1, 0, 0.3, 0.12, PINK),
      // Round the back and the sides.
      box(6.6, 3, 0.18, 0, 0.3, -1.98, '#f0d3d8', 0.85), ...[-1, 1].flatMap((k) => [box(0.18, 3, 2.6, 3.3 * k, 0.3, -0.75, '#f0d3d8', 0.85), box(0.24, 0.24, 2.7, 3.3 * k, 1.7, -0.75, WOOD), box(0.26, 3, 0.26, 3.3 * k, 0.3, 0.6, WOOD)]),
      box(6.7, 0.2, 0.24, 0, 1.62, -1.98, WOOD),
      // The posts, and the beam across the front.
      ...[-1, 1].flatMap((k) => [-1, 1].flatMap((j) => [rod(0.17, 0.14, 3.2, 3.42 * k, 0.28, 2.1 * j, DARK, 9), rod(0.23, 0.23, 0.16, 3.42 * k, 0.28, 2.1 * j, GOLD, 9), ball(0.2, 3.42 * k, 3.5, 2.1 * j, GOLD)])),
      box(6.9, 0.26, 0.26, 0, 3.12, 2.1, WOOD), box(6.9, 0.07, 0.3, 0, 3.1, 2.1, GOLD),
      ...curtain(-1), ...curtain(1),
    ];
    // Swags along the front, over the curtains.
    for (let i = 0; i < 7; i++) {
      const x = (i - 3) * 0.94;
      out.push(shade(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 12, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.9, 1).translate(x, 3.14, 2.26), i % 2 ? CREAM : PINK), ball(0.075, x + 0.47, 3.06, 2.33, GOLD, 1, 1, 1, 7));
    }
    // The roof: a tent's, striped, dipping between its peak and its edge.
    const rings = [[1, 3.42], [0.62, 3.98], [0.3, 4.78], [0.05, 5.9]] as const;
    const round = 20;
    const rim = (i: number, k: number): [number, number] => {
      const a = (i / round) * TAU;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      return [Math.sign(c) * Math.abs(c) ** 0.62 * 4.05 * k, Math.sign(s) * Math.abs(s) ** 0.62 * 2.85 * k];
    };
    for (let i = 0; i < round; i++) {
      const c = i % 2 ? CREAM : PINK;
      const at: number[] = [];
      for (let j = 0; j < rings.length - 1; j++) {
        const [[k0, y0], [k1, y1]] = [rings[j], rings[j + 1]];
        const [a, b, d, e] = [rim(i, k0), rim(i + 1, k0), rim(i + 1, k1), rim(i, k1)];
        at.push(a[0], y0, a[1], d[0], y1, d[1], b[0], y0, b[1], a[0], y0, a[1], e[0], y1, e[1], d[0], y1, d[1]);
      }
      // (And a flap hanging off the edge of it, seen from under it too.)
      const [a, b] = [rim(i, 1), rim(i + 1, 1)];
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const flap = [[a[0], 3.42, a[1]], [b[0], 3.42, b[1]], [b[0], 3.2, b[1]], [m[0], 3.02, m[1]], [a[0], 3.2, a[1]]];
      for (const [p, q, r] of [[0, 1, 2], [0, 2, 3], [0, 3, 4]]) at.push(...flap[p], ...flap[q], ...flap[r], ...flap[r], ...flap[q], ...flap[p]);
      out.push(raw(at, c, 0.88));
    }
    out.push(ball(0.2, 0, 5.95, 0, GOLD), rod(0.04, 0.03, 0.8, 0, 6.0, 0, DARK, 6), raw([0, 6.75, 0, 0.75, 6.58, 0.05, 0, 6.38, 0, 0, 6.38, 0, 0.75, 6.58, 0.05, 0, 6.75, 0], PINK));
    // Two faces over the door.
    out.push(...set(mask(PINK, false), 0.5, 4.12, 2.12, 0.16, -0.2, 1.05), ...set(mask('#fffaf0', true), -0.42, 4.2, 2.34, -0.1, 0.16, 1.18));
    // The long glass at the back, and its frame.
    out.push(
      shade(new THREE.CylinderGeometry(0.72, 0.72, 0.08, 24).rotateX(Math.PI / 2).scale(1, 1.62, 1).translate(0, 1.75, -1.78), '#cfeaf6'),
      shade(new THREE.TorusGeometry(0.75, 0.09, 7, 26).scale(1, 1.6, 1).translate(0, 1.75, -1.76), GOLD), ball(0.16, 0, 3.0, -1.72, PINK), ...[-1, 1].map((k) => ball(0.1, 0.2 * k, 2.95, -1.72, GOLD)),
      raw([-0.42, 1.55, -1.73, 0.28, 2.62, -1.73, 0.05, 2.74, -1.73, -0.42, 1.55, -1.73, 0.05, 2.74, -1.73, -0.56, 1.9, -1.73], '#ffffff'),
    );
    // Two shelves of heads.
    const heads = [[knight, -2.75, 2.05], [cat, -1.75, 2.05], [witch, 1.72, 2.05], [skull, 2.72, 2.05], [wig, -2.7, 0.98], [orc, 2.7, 0.98]] as const;
    for (const k of [-1, 1]) out.push(box(2.1, 0.09, 0.62, 2.2 * k, 1.94, -1.6, WOOD), box(2.1, 0.09, 0.62, 2.2 * k, 0.87, -1.6, WOOD));
    for (const [who, x, y] of heads) out.push(...set(who(), x, y, -1.5, -0.12 * Math.sign(x), 0, 1.3));
    // (Pots of this and that, between them.)
    [['#7fd4ff', -1.75, 0.2], ['#ffd24a', -1.4, 0.14], ['#8f63e0', 1.75, 0.18], ['#3dc795', 1.4, 0.14]].forEach(([c, x, r]) => out.push(rod(r as number, (r as number) * 0.8, 0.3, x as number, 0.96, -1.5, c as string, 9), rod((r as number) * 0.5, (r as number) * 0.5, 0.08, x as number, 1.26, -1.5, WOOD, 7)));
    // Out in front, one each side: somebody you'd run to, and somebody you'd run from.
    out.push(...set(form('#7f92ab', '#c9d5e4', 0.32, knight()), -2.35, 0.3, 1.25, 0.3, 0, 1.12), ...set(form('#4b2f8c', GOLD, 0.5, witch()), 2.35, 0.3, 1.25, -0.3, 0, 1.12));
    return out;
  }

  /** To get changed behind; with somebody's robe thrown over it. */
  function folding(): Geo[] {
    const out: Geo[] = [];
    const panel = (x: number, z: number, turn: number, c: string) => {
      const g = [box(0.95, 1.75, 0.05, 0, 0.12, 0, c, 0.9), ...[-1, 1].map((k) => box(0.09, 1.98, 0.09, 0.48 * k, 0, 0, DARK)), box(1, 0.09, 0.08, 0, 1.86, 0, WOOD), box(1, 0.09, 0.08, 0, 0.1, 0, WOOD), ...[-1, 1].map((k) => shade(new THREE.TorusGeometry(0.22, 0.045, 6, 14, Math.PI * 1.25).rotateZ(0.9).translate(0, 1.15, 0.045 * k), GOLD))];
      out.push(...set(g, x, 0, z, turn));
    };
    panel(-0.9, 0, 0.42, PINK), panel(0, 0, -0.42, CREAM), panel(0.9, 0, 0.42, PINK);
    out.push(box(0.6, 0.05, 0.3, 0, 1.93, 0, '#3f7fd8'), box(0.58, 0.85, 0.05, 0.05, 1.1, 0.19, '#3f7fd8', 0.85), box(0.5, 0.5, 0.05, 0.02, 1.45, -0.15, '#3f7fd8', 0.85), box(0.58, 0.07, 0.06, 0.05, 1.12, 0.195, GOLD));
    return out;
  }
  /** A trunk that won't shut. */
  function trunk(): Geo[] {
    const lid = [shade(new THREE.CylinderGeometry(0.42, 0.42, 1.3, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 0.6, 1), '#7a3560'), ...[-0.45, 0.45].map((x) => box(0.1, 0.29, 0.88, x, -0.02, 0, GOLD))].map((g) => g.rotateX(-1.15).translate(0, 0.82, -0.44));
    return [
      box(1.3, 0.58, 0.84, 0, 0.04, 0, '#8a3f6c', 0.75), box(1.36, 0.07, 0.9, 0, 0.58, 0, DARK), ...[-0.45, 0.45].map((x) => box(0.1, 0.6, 0.9, x, 0.03, 0, GOLD)), ...lid,
      ball(0.3, -0.3, 0.66, 0.02, '#3f7fd8', 1.1, 0.6, 1, 9), ball(0.3, 0.22, 0.68, -0.05, '#ffd24a', 1.1, 0.7, 1, 9), ball(0.22, 0.02, 0.74, 0.16, '#3dc795', 1.2, 0.6, 1, 8),
      box(0.32, 0.5, 0.05, -0.34, 0.26, 0.46, '#3f7fd8', 0.85), box(0.24, 0.36, 0.05, 0.3, 0.38, 0.46, '#ffd24a', 0.85), ...set(cat(), 0.42, 0.7, 0.12, 0.3, -0.25),
    ];
  }
  /** Hats, for whoever's got the wrong one. */
  function hatstand(): Geo[] {
    const out = [rod(0.34, 0.3, 0.1, 0, 0, 0, DARK, 12), rod(0.06, 0.05, 2.1, 0, 0.08, 0, WOOD, 8), ball(0.1, 0, 2.22, 0, GOLD), ...set(witch(), 0, 2.08, 0, 0, 0.1)];
    for (const [i, c] of ['#d8433a', '#3dc795', '#3f7fd8'].entries()) {
      const a = (i / 3) * TAU + 0.4;
      const [x, z] = [Math.sin(a) * 0.4, Math.cos(a) * 0.4];
      out.push(bar([0, 1.45 + i * 0.12, 0], [x, 1.62 + i * 0.12, z], 0.03, 0.03, WOOD, 6), ...set([rod(0.28, 0.27, 0.04, 0, 0, 0, c, 14), rod(0.16, 0.13, 0.2, 0, 0.03, 0, c, 12), rod(0.165, 0.16, 0.05, 0, 0.04, 0, CREAM, 12)], x, 1.6 + i * 0.12, z, 0, -0.25 * Math.sign(x)));
    }
    return out;
  }
  return { room, folding, trunk, hatstand };
}

/* What only the nights between have to show (see night.ts): the pools of light the guards at the Record House walk in, the
   gold in the doorways, boxes (lying about, in your arms, and up on Venn's cart), and a light over the next stone to read. */
import * as THREE from 'three';
import type { Glow } from './lighting';
import type { Night, Spot } from './night';
import type { Obstacle } from './arena';
import { TOMB_RIM, tombLid } from './scenery';
import { LIT, stackAt } from './search';
import type { Sim } from './sim';

/** (As the scene's own takes it.) */
type EmitAt = (e: { x: number; y: number; z: number; vy?: number; spread?: number; life: number; size: number; grow?: number; color: string; fadeTo?: string; alpha?: number; drag?: number; gravity?: number; glow?: boolean }) => void;

const RINGS = 4;
const ROUND = 28;
/** A disc of light laid on the ground, over whatever shape it is: brightest inside, with an edge you can see. */
function pool(color: string): THREE.Mesh {
  const g = new THREE.BufferGeometry();
  const n = 1 + RINGS * ROUND;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const c = new Float32Array(n * 3);
  const tone = new THREE.Color(color);
  const at = [0.55, 0.5, 0.42, 0.62, 0.05];
  for (let i = 0; i < n; i++) tone.clone().multiplyScalar(at[i === 0 ? 0 : 1 + Math.floor((i - 1) / ROUND)]).toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const idx: number[] = [];
  for (let k = 0; k < ROUND; k++) {
    const next = (k + 1) % ROUND;
    idx.push(0, 1 + k, 1 + next);
    for (let r = 0; r + 1 < RINGS; r++) {
      const a = 1 + r * ROUND;
      const b = a + ROUND;
      idx.push(a + k, b + k, b + next, a + k, b + next, a + next);
    }
  }
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.frustumCulled = false;
  m.renderOrder = 2;
  return m;
}
const SPAN = [0.3, 0.62, 0.93, 1.06];

/** A shaft of gold light, to be seen from the far side of a yard: strongest at the ground, and gone by the top of it. */
function shaft(tall: number): THREE.Mesh {
  const g = new THREE.CylinderGeometry(0.5, 0.95, tall, 18, 6, true).translate(0, tall / 2, 0);
  const at = g.getAttribute('position');
  const c = new Float32Array(at.count * 3);
  const tone = new THREE.Color('#ffbe4a');
  for (let i = 0; i < at.count; i++) tone.clone().multiplyScalar(0.62 * (1 - at.getY(i) / tall) ** 1.6).toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
}

/** What's in one that's open: a row of papers standing on edge. */
const PAPERS: [number, number, number, number, number, number, string][] = Array.from({ length: 9 }, (_, i) => [0.72 + 0.04 * (i % 3), 0.5 + 0.05 * ((i * 5) % 4), 0.03, 0.02 * ((i * 7) % 3), 0.42 + 0.02 * ((i * 3) % 3), -0.24 + i * 0.06, i % 4 === 1 ? '#c9b27c' : i % 3 ? '#f3ead2' : '#e2d3ab']);
/** ...and the box itself, with the lid stood up against the side of it. */
const OPEN: [number, number, number, number, number, number, string][] = [
  [1, 0.1, 0.66, 0, 0.05, 0, '#5e3c22'],
  [1, 0.56, 0.07, 0, 0.28, 0.3, '#8a5a34'],
  [1, 0.56, 0.07, 0, 0.28, -0.3, '#8a5a34'],
  [0.07, 0.56, 0.66, 0.47, 0.28, 0, '#7c5030'],
  [0.07, 0.56, 0.66, -0.47, 0.28, 0, '#7c5030'],
  [0.1, 0.58, 0.72, -0.28, 0.29, 0, '#4a3a34'],
  [0.1, 0.58, 0.72, 0.28, 0.29, 0, '#4a3a34'],
  [0.1, 0.74, 1.02, 0.62, 0.37, 0, '#a06c3e'],
];
const SHUT: [number, number, number, number, number, number, string][] = [
  [1, 0.56, 0.66, 0, 0.28, 0, '#8a5a34'],
  [1.06, 0.12, 0.72, 0, 0.6, 0, '#a06c3e'],
  [0.1, 0.62, 0.72, -0.28, 0.3, 0, '#4a3a34'],
  [0.1, 0.62, 0.72, 0.28, 0.3, 0, '#4a3a34'],
  [0.18, 0.2, 0.06, 0, 0.44, 0.35, '#f2c14e'],
  [0.78, 0.05, 0.5, 0, 0.67, 0, '#f3ead2'],
];
/** A document box: planks, two straps and a brass corner or so, all in one mesh. */
function box(parts: [number, number, number, number, number, number, string][] = SHUT): THREE.Mesh {
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  for (const [w, h, d, x, y, z, color] of parts) {
    const g = new THREE.BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z);
    pos.push(...g.getAttribute('position').array);
    nor.push(...g.getAttribute('normal').array);
    const c = new THREE.Color(color);
    for (let i = 0; i < g.getAttribute('position').count; i++) col.push(c.r, c.g, c.b);
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 16, specular: '#241a10' }));
  m.castShadow = true;
  return m;
}

/** What holds a lid down till it's broken: a magic circle over it, with a star in it, and a line of light all round where
    it shuts. */
function seal(): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = [0.56, 0.47, 0.13].map((r) => new THREE.RingGeometry(r - 0.028, r, 40).rotateX(-Math.PI / 2).translate(0, 0.32, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    parts.push(new THREE.BoxGeometry(0.47 * Math.sqrt(3), 0.004, 0.026).translate(0, 0.32, 0.47 / 2).rotateY(a));
    parts.push(new THREE.CircleGeometry(0.04, 10).rotateX(-Math.PI / 2).translate(Math.sin(a) * 0.68, 0.32, Math.cos(a) * 0.68));
  }
  for (const k of [-1, 1]) parts.push(new THREE.BoxGeometry(0.03, 0.035, 2.56).translate(0.645 * k, 0, 0), new THREE.BoxGeometry(1.32, 0.035, 0.03).translate(0, 0, 1.265 * k));
  const pos = parts.flatMap((g) => [...g.toNonIndexed().getAttribute('position').array]);
  parts.forEach((g) => g.dispose());
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#b48cff', transparent: true, fog: false, side: THREE.DoubleSide }));
}
/** How long a lid takes to go, once the seal on it has. */
const SLIDES = 1.1;
const soft = (k: number) => k * k * (3 - 2 * k);
interface Lid {
  of: Obstacle;
  hung: THREE.Group;
  lid: THREE.Mesh;
  seal: THREE.Mesh;
  t: number;
}

export class NightView {
  private lids: Lid[] = [];
  private pools: THREE.Mesh[] = [];
  private boxes: THREE.Mesh[] = [];
  private shafts: THREE.Mesh[] = [];
  /** What's still in each of the boxes at the Record House. */
  private papers: THREE.Mesh[] = [];
  private cart: { x: number; z: number; rot: number } | null = null;
  private due = 0;

  constructor(private scene: THREE.Scene, sim: Sim, n: Night) {
    for (const q of n.things) this.shafts.push(this.add(shaft(n.kind === 'embers' ? 5 : 10), !q));
    if (n.kind === 'records') n.things.forEach((q, i) => {
      stackAt(q, n.faces[i]).forEach((b, k) => {
        const y = sim.arena.heightAt(b.x, b.z) + b.up;
        const m = this.add(box(k ? SHUT : OPEN), true);
        m.position.set(b.x, y, b.z);
        m.rotation.y = b.rot;
        if (k) return;
        const papers = this.add(box(PAPERS), true);
        papers.position.copy(m.position);
        papers.rotation.y = b.rot;
        this.papers.push(papers);
      });
    });
    if (n.kind === 'records') for (const g of n.guards) this.pools.push(this.add(pool('#ffb24a'), !!g));
    if (n.kind === 'tombs') {
      const all = sim.arena.obstacles.filter((o) => o.model === 'tomb');
      const g = tombLid();
      const stone = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 8, specular: '#1c1a18' });
      for (const q of n.things) {
        const of = all.reduce((a, b) => (Math.hypot(b.x - q.x, b.z - q.z) < Math.hypot(a.x - q.x, a.z - q.z) ? b : a));
        const lid = new THREE.Mesh(g, stone);
        lid.castShadow = lid.receiveShadow = true;
        lid.rotation.order = 'YZX';
        const hung = new THREE.Group();
        const s = seal();
        lid.add(s);
        hung.add(lid);
        hung.position.set(of.x, sim.arena.heightAt(of.x, of.z), of.z);
        hung.rotation.y = of.rot;
        hung.scale.setScalar((of.k ?? 1) * of.s);
        scene.add(hung);
        this.lids.push({ of, hung, lid, seal: s, t: 0 });
      }
    }
    if (n.kind === 'embers') {
      for (const q of n.things) this.boxes.push(this.add(box(), !!q));
      const near = sim.arena.obstacles.filter((o) => o.model === 'wagon').sort((a, b) => Math.hypot(a.x - n.cart.x, a.z - n.cart.z) - Math.hypot(b.x - n.cart.x, b.z - n.cart.z))[0];
      this.cart = near ?? { ...n.cart, rot: 0 };
    }
  }
  private add(m: THREE.Mesh, on: boolean) {
    m.visible = on;
    this.scene.add(m);
    return m;
  }

  update(sim: Sim, n: Night, dt: number, clock: number, glows: Glow[], emit: EmitAt) {
    const { arena, player: p } = sim;
    const tick = dt > 0 && clock > this.due;
    if (tick) this.due = clock + 0.06;
    if (n.kind === 'records') {
      n.guards.forEach((g, i) => {
        const m = this.pools[i];
        const d = Math.hypot(g.u.x - p.x, g.u.z - p.z);
        m.visible = d < 90;
        if (!m.visible) return;
        const at = m.geometry.getAttribute('position') as THREE.BufferAttribute;
        const { x, z } = g.light;
        at.setXYZ(0, x, arena.heightAt(x, z) + 0.12, z);
        for (let r = 0; r < RINGS; r++) {
          for (let k = 0; k < ROUND; k++) {
            const a = (k / ROUND) * Math.PI * 2;
            const px = x + Math.sin(a) * LIT * SPAN[r];
            const pz = z + Math.cos(a) * LIT * SPAN[r];
            at.setXYZ(1 + r * ROUND + k, px, arena.heightAt(px, pz) + 0.12, pz);
          }
        }
        at.needsUpdate = true;
        (m.material as THREE.MeshBasicMaterial).opacity = 0.62 + 0.06 * Math.sin(clock * 7 + i * 2);
        if (d < 46) glows.push({ x: g.u.x + Math.sin(g.yaw) * 1.6, y: g.u.y + 1.9, z: g.u.z + Math.cos(g.yaw) * 1.6, color: '#ffb858', power: 26, reach: 11 });
      });
    }
    // The lids: shut, till the stone's been read and the seal's gone; then off to the side, and down against it.
    this.lids.forEach((l, i) => {
      l.hung.visible = !l.of.broken;
      const m = l.seal.material as THREE.MeshBasicMaterial;
      if (n.things[i].is === 'there') {
        m.color.set('#b48cff').multiplyScalar(0.8 + 0.25 * Math.sin(clock * 2.4 + i));
        l.lid.position.set(0, TOMB_RIM, 0);
        return;
      }
      if (l.t === 0) {
        const { x, y, z } = l.hung.position;
        for (let k = 0; k < 34; k++) emit({ x: x + (Math.random() - 0.5) * 2.4, y: y + 1.3, z: z + (Math.random() - 0.5) * 2.4, vy: 1 + Math.random() * 3, spread: 2.4, life: 0.9, size: 0.34, color: '#ffffff', fadeTo: '#8f5cff', gravity: 3, drag: 1.5 });
      }
      l.t = Math.min(SLIDES, l.t + dt);
      const k = l.t / SLIDES;
      const [off, tip] = [soft(Math.min(1, k / 0.6)), Math.max(0, (k - 0.5) / 0.5) ** 2];
      l.lid.position.set(0.72 * off + 0.21 * tip, TOMB_RIM - 0.4 * tip, 0.1 * off);
      l.lid.rotation.set(0, 0.14 * off, -0.62 * tip);
      m.color.set('#ffffff');
      m.opacity = Math.max(0, 1 - l.t / 0.35);
      l.seal.visible = m.opacity > 0;
      if (l.seal.visible) glows.push({ x: l.hung.position.x, y: l.hung.position.y + 1.8, z: l.hung.position.z, color: '#b48cff', power: 40 * m.opacity, reach: 14 });
    });
    // (At the Record House you stand by the box, and the light's on the box.)
    const lies = (q: Spot, i: number) => (n.kind === 'records' ? stackAt(q, n.faces[i])[0] : q);
    n.things.forEach((q, i) => {
      const m = this.shafts[i];
      m.visible = q.is === 'there' && (n.kind !== 'tombs' || (q === n.things[n.read] && n.stage !== 'fight'));
      const o = lies(q, i);
      m.position.set(o.x, arena.heightAt(o.x, o.z), o.z);
      if (this.papers[i]) this.papers[i].visible = q.is === 'there';
      (m.material as THREE.MeshBasicMaterial).opacity = 0.8 + 0.12 * Math.sin(clock * 2.2 + i);
    });
    for (const [i, q] of n.things.entries()) {
      if (q.is !== 'there' || !tick) continue;
      const o = lies(q, i);
      // (Each stone's lit when it's the next one; a door, or a box, whenever there's still something there.)
      if (n.kind === 'tombs' && (q !== n.things[n.read] || n.stage === 'fight')) continue;
      const y = arena.heightAt(o.x, o.z);
      const tall = n.kind === 'embers' ? 6 : 11;
      for (let i = 0; i < 4; i++) emit({ x: o.x + (Math.random() - 0.5) * 1.1, y: y + 0.3 + Math.random() * Math.random() * tall, z: o.z + (Math.random() - 0.5) * 1.1, vy: 2.4, life: 0.95, size: 0.46, color: '#fff3c4', fadeTo: '#ffb02e', gravity: -1 });
    }
    for (const q of n.things) if (q.is === 'there' && (n.kind !== 'tombs' || q === n.things[n.read]) && Math.hypot(q.x - p.x, q.z - p.z) < 60) glows.push({ x: q.x, y: arena.heightAt(q.x, q.z) + 1.6, z: q.z, color: '#ffc45a', power: 20, reach: 9 });
    if (n.kind === 'embers' && this.cart) {
      let on = 0;
      n.things.forEach((q, i) => {
        const m = this.boxes[i];
        m.visible = q.is !== 'gone';
        if (q.is === 'there') {
          m.position.set(q.x, arena.heightAt(q.x, q.z), q.z);
          m.rotation.set(0, i * 1.7, 0);
        } else if (q.is === 'held') {
          // (On your back, where it can be seen from behind you.)
          m.position.set(p.x - Math.sin(p.yaw) * 0.62, p.y + 0.62, p.z - Math.cos(p.yaw) * 0.62);
          m.rotation.set(0, p.yaw, 0);
        } else if (on < n.saved) {
          const { x, z, rot } = this.cart!;
          const s = (on % 2) * 1.1 - 0.55;
          m.visible = true;
          m.position.set(x + Math.sin(rot) * s, arena.heightAt(x, z) + 1.25 + Math.floor(on / 2) * 0.7, z + Math.cos(rot) * s);
          m.rotation.set(0, rot + (on - 1.5) * 0.12, 0);
          on++;
        }
      });
    }
  }
}

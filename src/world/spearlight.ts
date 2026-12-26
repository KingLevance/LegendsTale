/* The light of Perrin's spear, laid over the snow in front of him while he's looking for you (see chase.ts): a fan of it,
   exactly as wide and as long as what he can see. */
import * as THREE from 'three';
import { BEAM, type Chase, WIDE } from './chase';
import type { Glow } from './lighting';
import type { Sim, Unit } from './sim';

const ROWS = 9;
const ACROSS = 14;
const CALM = new THREE.Color('#9a7cff');
const HOT = new THREE.Color('#ff6a4a');

export class SpearLight {
  private mesh: THREE.Mesh;
  private red = 0;

  constructor(scene: THREE.Scene) {
    const g = new THREE.BufferGeometry();
    const n = (ROWS + 1) * (ACROSS + 1);
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const tone = new Float32Array(n * 3);
    const idx: number[] = [];
    for (let r = 0; r <= ROWS; r++)
      for (let k = 0; k <= ACROSS; k++) {
        const i = r * (ACROSS + 1) + k;
        // (Its edges are the part that matters: bright, so you can see where they are.)
        const edge = k === 0 || k === ACROSS || r === ROWS ? 0.95 : 0.42;
        tone.fill(edge * (1 - 0.35 * (r / ROWS)), i * 3, i * 3 + 3);
        if (r < ROWS && k < ACROSS) idx.push(i, i + 1, i + ACROSS + 1, i + 1, i + ACROSS + 2, i + ACROSS + 1);
      }
    g.setAttribute('color', new THREE.BufferAttribute(tone, 3));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: CALM.clone(), vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    scene.add(this.mesh);
  }

  update(sim: Sim, c: Chase | null, u: Unit | null, dt: number, clock: number, glows: Glow[]) {
    const mat = this.mesh.material as THREE.MeshBasicMaterial;
    const on = !!c && !!u && c.stage === 'hunt';
    mat.opacity = on ? 0.5 + 0.04 * Math.sin(clock * 9) : 0;
    this.mesh.visible = on;
    if (!on) return;
    this.red += ((c.tell !== null || c.seen > 0.05 ? 1 : 0) - this.red) * (1 - Math.exp(-14 * dt));
    mat.color.copy(CALM).lerp(HOT, this.red);
    const at = this.mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let r = 0; r <= ROWS; r++)
      for (let k = 0; k <= ACROSS; k++) {
        const d = 0.8 + (BEAM - 0.8) * (r / ROWS);
        const a = u.yaw + (k / ACROSS - 0.5) * 2 * WIDE;
        const x = u.x + Math.sin(a) * d;
        const z = u.z + Math.cos(a) * d;
        at.setXYZ(r * (ACROSS + 1) + k, x, sim.arena.heightAt(x, z) + 0.14, z);
      }
    at.needsUpdate = true;
    glows.push({ x: u.x + Math.sin(u.yaw) * 1.4, y: u.y + 1.9, z: u.z + Math.cos(u.yaw) * 1.4, color: this.red > 0.5 ? '#ff7a5a' : '#a88cff', power: 30, reach: 14 });
  }
}

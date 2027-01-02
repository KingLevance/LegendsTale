/* When your picture's taken (see portrait.ts): each time you look like somebody new, as soon as you're standing about with nothing
   else going on. In the new look only. */
import type * as THREE from 'three';
import { isTaken, keepFace, keyOf, wearing } from '../ui/faces';
import { isTrying } from './newlook';
import type { WorldScene } from './scene';
import type { Sim } from './sim';

/** Dots across: as many as the largest it's shown has on a phone. */
const SIZE = 192;
/** Seconds of standing still first; and of walking about, if you won't. */
const STILL = 0.35;
const PATIENCE = 2.5;

export class Sitting {
  private key = '';
  private look: unknown = null;
  private still = 0;
  private waited = 0;
  private tried = '';
  private at: Generator<void, Uint8Array | null, void> | null = null;

  /** Each frame, when it's been drawn. */
  step(ws: WorldScene, renderer: THREE.WebGLRenderer, sim: Sim, dt: number) {
    if (!isTrying()) return;
    if (ws.wears !== this.look) {
      this.look = ws.wears;
      const key = keyOf(ws.wears);
      if (key !== this.key) {
        wearing(key, !this.key);
        this.key = key;
        this.at = null;
        this.still = this.waited = 0;
      }
    }
    if (!this.at) {
      if (this.tried === this.key || isTaken(this.key)) return;
      const rest = ws.atRest(sim);
      this.still = rest === 2 ? this.still + dt : 0;
      this.waited = rest ? this.waited + dt : 0;
      if (this.still < STILL && this.waited < PATIENCE) return;
      this.at = ws.sit(renderer, { size: SIZE, ring: true });
      this.tried = this.key; // (One go at it, however it goes.)
    }
    try {
      const { done, value } = this.at.next();
      if (!done) return;
      if (value) keepFace(this.key, value, SIZE);
    } catch {
      // (A phone that can't: the outfit's own picture does.)
    }
    this.at = null;
  }
}

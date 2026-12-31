/* A hill underfoot: his feet are on it as it runs, and so is he. */
import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { makeInput } from '../input';
import { Poser } from '../poser';
import { makeBattleSim, step } from '../sim';
import { REST } from '../stance';

/** The bones a stance moves, stood on two feet a third of a yard apart, one before the other. */
function figure(size: number) {
  const root = new THREE.Group();
  root.position.set(3, 1, -2);
  root.scale.setScalar(size);
  const all: Record<string, THREE.Object3D> = {};
  const bone = (name: string, on: THREE.Object3D, x: number, y: number, z: number) => {
    const b = (all[name] = new THREE.Bone());
    b.name = name;
    b.position.set(x, y, z);
    on.add(b);
    return b;
  };
  const hips = bone('hips', root, 0, 1, 0);
  const chest = bone('chest', bone('spine', hips, 0, 0.2, 0), 0, 0.3, 0);
  bone('head', chest, 0, 0.4, 0);
  for (const [s, side] of [['r', -1], ['l', 1]] as const) {
    bone(`hand${s}`, bone(`lowerarm${s}`, bone(`upperarm${s}`, chest, 0.25 * side, 0.3, 0), 0.05 * side, -0.35, 0), 0, -0.35, 0.03);
    bone(`foot${s}`, bone(`lowerleg${s}`, bone(`upperleg${s}`, hips, 0.15 * side, -0.05, 0), 0, -0.45, 0.02), 0, -0.45, -0.02);
  }
  const soles = new THREE.Object3D();
  soles.name = 'soles';
  soles.userData = { flat: 0.05, low: 0.02, tip: 0.05, balls: [0, 1].map(() => new THREE.Vector3(0, -0.03, 0.12)), fore: [0, 1].map(() => new THREE.Vector3(0, 0, 1)), square: [Math.PI / 2, Math.PI / 2] };
  root.add(soles);
  return { root, all };
}

describe('on the side of a hill', () => {
  for (const size of [1, 2.5])
    it(`puts each foot on it where it is, and tipped the way it's tipped (${size} times life size)`, () => {
      const at = new THREE.Vector3();
      const ball = (o: THREE.Object3D) => o.localToWorld(at.set(0, -0.03, 0.12)).clone();
      for (const [gx, gz] of [[0, 0.35], [0, -0.35], [0.35, 0], [0.2, -0.3]]) {
        const land = { heightAt: (x: number, z: number) => 1 + gx * (x - 3) + gz * (z + 2), slopeAt: (_x: number, _z: number, out: [number, number]) => ((out[0] = gx), (out[1] = gz), out) };
        const { root, all } = figure(size);
        const poser = new Poser(root, root);
        const s = { ...REST, drop: 0.05, rf: [-0.2, 0, 0.2] as [number, number, number], lf: [0.2, 0, -0.2] as [number, number, number] };
        for (let i = 0; i < 60; i++) {
          poser.undo();
          poser.apply(s);
          root.updateWorldMatrix(true, true);
          const was = [ball(all.footr), ball(all.footl)].map((b) => b.y - 1);
          poser.stand(1 / 60, land, true);
          root.updateWorldMatrix(true, true);
          if (i < 59) continue;
          [all.footr, all.footl].forEach((f, k) => {
            const b = ball(f);
            // (As far off the hill under it as it was off the flat.)
            expect(Math.abs(b.y - land.heightAt(b.x, b.z) - was[k])).toBeLessThan(0.02 * size);
          });
        }
      }
    });
});

describe('running down one', () => {
  it('stays on it all the way, and still falls off the edge of something', () => {
    const loadout: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['spark'] };
    const stats = battleStats({ level: 1, loadout });
    const sim = makeBattleSim('border', 5, stats);
    sim.units = [];
    sim.arena.obstacles.length = 0;
    const p = sim.player;
    Object.assign(p, { travel: null, safe: 99, x: 0, z: 0, vx: 0, vz: 0, vy: 0, onGround: true });
    const input = makeInput();
    let edge = -99;
    sim.arena.heightAt = (_x, z) => (z < edge ? -40 : 0.45 * z);
    p.y = 0;
    input.camYaw = 0;
    input.moveY = 1;
    let most = 0;
    let last = p.z;
    for (let i = 0; i < 90; i++) {
      step(sim, input, stats, loadout, 1 / 60);
      most = Math.max(most, p.y - sim.arena.heightAt(p.x, p.z));
    }
    expect(Math.abs(p.z - last)).toBeGreaterThan(5);
    expect(most).toBeLessThan(0.02);
    // (Over the edge: it takes him a while to get to the bottom.)
    edge = p.z - 0.5;
    last = p.y;
    for (let i = 0; i < 12; i++) step(sim, input, stats, loadout, 1 / 60);
    expect(p.y).toBeGreaterThan(sim.arena.heightAt(p.x, p.z) + 20);
    expect(p.y).toBeLessThan(last);
  });
});

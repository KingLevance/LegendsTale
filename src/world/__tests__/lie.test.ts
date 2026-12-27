/* What's drawn on the ground lies on it (see lie.ts), whatever's become of the ground since. */
import { describe, expect, it } from '@jest/globals';
import * as THREE from 'three';
import { battleStats } from '../../engine/game';
import type { Loadout } from '../../engine/types';
import { crater } from '../arena';
import { Drape, groundIs, liftOf, uneven } from '../lie';
import { makeBattleSim } from '../sim';

const loadout: Loadout = { staff: 'wand', outfit: 'wizard', spells: ['firebolt', 'frostnova', 'spark'] };
const stats = battleStats({ level: 1, loadout });
const field = () => makeBattleSim('border', 5, stats).arena;
/** How far off the ground each corner of a card's square is, there. */
function offs(arena: ReturnType<typeof field>, x: number, y: number, z: number, w: number, rot = 0) {
  const g = new Drape().over(x, y, z, w, w, rot);
  const at = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), rot)), new THREE.Vector3(w, w, 1));
  const p = g.getAttribute('position');
  return Array.from({ length: p.count }, (_, i) => {
    const v = new THREE.Vector3().fromBufferAttribute(p as THREE.BufferAttribute, i).applyMatrix4(at);
    return v.y - arena.heightAt(v.x, v.z);
  });
}

describe('circles on the ground', () => {
  it('follow it, however it slopes and however they’re turned', () => {
    const arena = field();
    groundIs(arena, null, 0);
    for (const [x, z] of [[10, 5], [-20, 18], [25, -30], [0, 0]]) for (const off of offs(arena, x, arena.heightAt(x, z) + 0.12, z, 12, 0.7)) expect(off).toBeCloseTo(0.12, 1);
  });

  it('come down with it when it’s blown out from under them', () => {
    const arena = field();
    const [x, z] = [0, 0];
    const y = arena.heightAt(x, z) + 0.1;
    groundIs(arena, 1, 0);
    expect(crater(arena, x, z, 9, [])).toBeGreaterThan(2);
    groundIs(arena, 1, 1);
    expect(liftOf(x, y, z)).toBeCloseTo(0.1, 2);
    expect(uneven(x, y, z, 6)).toBe(true);
    for (const off of offs(arena, x, y, z, 14)) expect(Math.abs(off)).toBeLessThan(0.2);
  });

  it('and one that’s meant to be up in the air stays up there, and level', () => {
    const arena = field();
    groundIs(arena, 2, 0);
    const y = arena.heightAt(0, 0) + 6;
    expect(uneven(0, y, 0, 8)).toBe(false);
    // (A belt of light at somebody's waist, down in a crater.)
    crater(arena, 0, 0, 9, []);
    groundIs(arena, 3, 5);
    expect(uneven(0, arena.heightAt(0, 0) + 1.6, 0, 4)).toBe(false);
  });
});
